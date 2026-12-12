import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { root, isRepositoryFile, isReservedName, loadCatalog, parseYaml, validateRequest, createGitHubClient } from './config.mjs';

export function collectChanges({ eventName, before, sha, cwd = root }) {
  if (eventName === 'push' && before && sha && !/^0+$/.test(before)) {
    const output = execFileSync(
      'git',
      ['diff', '--no-renames', '--name-status', before, sha, '--', 'repositories'],
      { cwd, encoding: 'utf8' },
    );
    const toEnsure = [];
    const rawDelete = [];
    for (const line of output.split('\n')) {
      if (!line.trim()) continue;
      const [status, file] = line.split('\t');
      if (!isRepositoryFile(file)) continue;
      const name = path.basename(file, '.yaml');
      if (status === 'D') rawDelete.push(name);
      else toEnsure.push(name);
    }
    const ensuredLower = new Set(toEnsure.map((name) => name.toLowerCase()));
    const toDelete = rawDelete.filter((name) => !ensuredLower.has(name.toLowerCase()));
    return { toEnsure, toDelete };
  }
  return null;
}

async function ensureRepository(client, policy, request) {
  let repo;
  let action;
  try {
    repo = (await client.rest.repos.get({ owner: policy.organization, repo: request.name })).data;
    action = 'ensured';
  } catch (error) {
    if (error.status !== 404) throw error;
    repo = (await client.rest.repos.createInOrg({
      org: policy.organization,
      name: request.name,
      description: request.description,
      private: request.visibility === 'private',
      auto_init: true,
    })).data;
    action = 'created';
  }

  const admins = [];
  for (const username of request.admins) {
    const res = await client.rest.repos.addCollaborator({
      owner: policy.organization,
      repo: request.name,
      username,
      permission: 'admin',
    });
    admins.push(res.status === 201 ? `${username} (invited)` : username);
  }
  return { action, name: request.name, url: repo.html_url, admins };
}

export async function deleteRepository(client, policy, name) {
  if (isReservedName(name, policy)) {
    throw new Error(`${name}: reserved repository name cannot be deleted`);
  }
  try {
    await client.rest.repos.delete({ owner: policy.organization, repo: name });
    return { action: 'deleted', name };
  } catch (error) {
    if (error.status === 404) return { action: 'already_deleted', name };
    throw error;
  }
}

function formatSummary(policy, results, sha) {
  const lines = results.map((item) => {
    if (item.action === 'created') return `- Created [${item.name}](${item.url}) (admins: ${item.admins.join(', ')})`;
    if (item.action === 'ensured') return `- Updated [${item.name}](${item.url}) (admins: ${item.admins.join(', ')})`;
    if (item.action === 'deleted') return `- Deleted \`${policy.organization}/${item.name}\``;
    return `- Already deleted \`${policy.organization}/${item.name}\``;
  });
  return `### Repository automation result\n\nCommit: \`${sha ?? 'manual'}\`\n\n${lines.join('\n')}`;
}

async function commentOnMergedPR(policy, sha, body) {
  if (!process.env.CONTROL_TOKEN || !sha) return;
  const control = createGitHubClient(process.env.CONTROL_TOKEN);
  const { data: prs } = await control.rest.repos.listPullRequestsAssociatedWithCommit({
    owner: policy.organization,
    repo: policy.management_repository,
    commit_sha: sha,
  });
  const pr = prs.find((item) => item.merged_at && item.base.ref === 'main');
  if (!pr) return;
  await control.rest.issues.createComment({
    owner: policy.organization,
    repo: policy.management_repository,
    issue_number: pr.number,
    body,
  });
}

async function main() {
  const { policy, catalog } = await loadCatalog();
  const event = process.env.GITHUB_EVENT_PATH
    ? JSON.parse(await fs.readFile(process.env.GITHUB_EVENT_PATH, 'utf8'))
    : {};
  const sha = process.env.GITHUB_SHA;
  const diff = collectChanges({
    eventName: process.env.GITHUB_EVENT_NAME,
    before: event.before,
    sha,
  });

  const toEnsure = diff ? diff.toEnsure : Object.keys(catalog);
  const toDelete = diff ? diff.toDelete : [];

  if (!toEnsure.length && !toDelete.length) {
    console.log('No repository changes to apply.');
    return;
  }

  const client = createGitHubClient();
  const results = [];

  for (const name of toEnsure) {
    const file = path.join(root, 'repositories', `${name}.yaml`);
    const request = await validateRequest(parseYaml(await fs.readFile(file, 'utf8'), `${name}.yaml`), policy, `${name}.yaml`);
    results.push(await ensureRepository(client, policy, request));
  }

  for (const name of toDelete) {
    results.push(await deleteRepository(client, policy, name));
  }

  const summary = formatSummary(policy, results, sha);
  console.log(summary);

  if (process.env.GITHUB_STEP_SUMMARY) {
    await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  }

  try {
    await commentOnMergedPR(policy, sha, summary);
  } catch (error) {
    console.warn(`Warning: failed to post PR comment: ${error.message}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

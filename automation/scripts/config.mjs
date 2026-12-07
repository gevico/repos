import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Ajv from 'ajv';
import { parseDocument, stringify } from 'yaml';
import { Octokit } from '@octokit/rest';
import { retry } from '@octokit/plugin-retry';

export const engine = path.resolve(import.meta.dirname, '..');
export const root = path.resolve(engine, '..');

const OctokitWithRetry = Octokit.plugin(retry);

export function isRepositoryFile(filename) {
  return /^repositories\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.yaml$/.test(filename);
}

export function parseYaml(text, label) {
  const document = parseDocument(text, { uniqueKeys: true, strict: true });
  if (document.errors.length || document.warnings.length) {
    throw new Error(`${label}: ${[...document.errors, ...document.warnings].map((error) => error.message).join('; ')}`);
  }
  return document.toJS({ maxAliasCount: 0 });
}

export async function loadPolicy(directory = engine) {
  return parseYaml(await fs.readFile(path.join(directory, 'policy.yml'), 'utf8'), 'policy.yml');
}

let compiledValidator;
async function getValidator() {
  if (!compiledValidator) {
    const schema = JSON.parse(await fs.readFile(path.join(engine, 'schema/repository.schema.json'), 'utf8'));
    compiledValidator = new Ajv({ allErrors: true, strict: true }).compile(schema);
  }
  return compiledValidator;
}

export async function validateRequest(request, policy, filename) {
  const validate = await getValidator();
  if (!validate(request)) {
    throw new Error(`${filename}: ${new Ajv().errorsText(validate.errors, { separator: '; ' })}`);
  }
  if (filename !== `${request.name}.yaml`) {
    throw new Error(`${filename}: filename must match ${request.name}.yaml`);
  }
  if (policy.reserved_names.includes(request.name)) {
    throw new Error(`${filename}: reserved repository name`);
  }
  const lowered = request.admins.map((user) => user.toLowerCase());
  if (new Set(lowered).size !== lowered.length) {
    throw new Error(`${filename}: duplicate GitHub admin username`);
  }
  return request;
}

export async function loadCatalog(directory = root, policyDirectory = engine) {
  const policy = await loadPolicy(policyDirectory);
  const catalog = {};
  let entries;
  try {
    entries = await fs.readdir(path.join(directory, 'repositories'), { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { policy, catalog };
    throw error;
  }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '.gitkeep' && entry.isFile()) continue;
    if (!entry.isFile() || !isRepositoryFile(`repositories/${entry.name}`)) {
      throw new Error(`repositories/${entry.name}: only ordinary <name>.yaml files are accepted`);
    }
    const text = await fs.readFile(path.join(directory, 'repositories', entry.name), 'utf8');
    const request = await validateRequest(parseYaml(text, entry.name), policy, entry.name);
    catalog[request.name] = request;
  }
  return { policy, catalog };
}

export function requestYaml(request) {
  return stringify(request, { lineWidth: 0, sortMapEntries: false });
}

export function createGitHubClient(token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN) {
  if (!token && !process.env.GITHUB_ACTIONS) {
    try {
      token = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    } catch {
      // Missing token is reported below.
    }
  }
  if (!token) throw new Error('GH_TOKEN or GITHUB_TOKEN is required for GitHub API access');
  return new OctokitWithRetry({ auth: token, userAgent: 'gevico-repos', retry: { retries: 3 } });
}

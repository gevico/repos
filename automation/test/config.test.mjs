import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { root, engine, loadPolicy, loadCatalog, parseYaml, validateRequest, requestYaml } from '../scripts/config.mjs';
import { collectChanges } from '../scripts/apply.mjs';

const execute = promisify(execFile);
const work = path.join(root, '.work');
const policy = await loadPolicy();

const sample = {
  name: 'coach',
  description: 'QEMU teaching and development resources',
  visibility: 'public',
  admins: ['zevorn'],
};

test('request CLI renders valid YAML declaration', async () => {
  const { stdout } = await execute(
    process.execPath,
    [path.join(engine, 'scripts/repos.mjs'), 'request', '--name', 'coach', '--description', sample.description, '--admin', 'zevorn'],
    { cwd: root },
  );
  const rendered = parseYaml(stdout, 'coach.yaml');
  assert.deepEqual(rendered, sample);
  await validateRequest(rendered, policy, 'coach.yaml');
});

test('validation rejects invalid declarations', async () => {
  await assert.rejects(validateRequest({ ...sample, name: 'repos' }, policy, 'repos.yaml'), /reserved/);
  await assert.rejects(validateRequest(sample, policy, 'other.yaml'), /filename/);
  await assert.rejects(validateRequest({ ...sample, admins: [] }, policy, 'coach.yaml'), /must NOT have fewer than 1 items/);
  await assert.rejects(validateRequest({ ...sample, admins: ['zevorn', 'Zevorn'] }, policy, 'coach.yaml'), /duplicate/);
  await assert.rejects(validateRequest({ ...sample, extra: true }, policy, 'coach.yaml'), /additional properties/);
});

test('catalog loading validates repository files and rejects non-yaml entries', async () => {
  await fs.mkdir(path.join(work, 'tests'), { recursive: true });
  const dir = await fs.mkdtemp(path.join(work, 'tests/catalog-'));
  await fs.mkdir(path.join(dir, 'repositories'));
  try {
    await fs.writeFile(path.join(dir, 'repositories/coach.yaml'), requestYaml(sample));
    await fs.writeFile(path.join(dir, 'repositories/.gitkeep'), '');
    const { catalog } = await loadCatalog(dir);
    assert.deepEqual(catalog.coach, sample);

    await fs.writeFile(path.join(dir, 'repositories/README.md'), '# docs\n');
    await assert.rejects(loadCatalog(dir), /ordinary/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('collectChanges detects added, modified, and deleted repository declarations from git diff', async () => {
  await fs.mkdir(path.join(work, 'tests'), { recursive: true });
  const dir = await fs.mkdtemp(path.join(work, 'tests/git-'));
  const git = (args) => execute('git', args, { cwd: dir });
  try {
    await git(['init', '-b', 'main']);
    await git(['config', 'user.name', 'Test']);
    await git(['config', 'user.email', 'test@example.com']);
    await fs.mkdir(path.join(dir, 'repositories'));
    await fs.writeFile(path.join(dir, 'repositories/old-repo.yaml'), requestYaml({ ...sample, name: 'old-repo' }));
    await fs.writeFile(path.join(dir, 'repositories/keep-repo.yaml'), requestYaml({ ...sample, name: 'keep-repo' }));
    await git(['add', '.']);
    await git(['commit', '-m', 'init']);
    const before = (await git(['rev-parse', 'HEAD'])).stdout.trim();

    await fs.unlink(path.join(dir, 'repositories/old-repo.yaml'));
    await fs.writeFile(path.join(dir, 'repositories/keep-repo.yaml'), requestYaml({ ...sample, name: 'keep-repo', admins: ['zevorn', 'alice'] }));
    await fs.writeFile(path.join(dir, 'repositories/new-repo.yaml'), requestYaml({ ...sample, name: 'new-repo' }));
    await git(['add', '-A']);
    await git(['commit', '-m', 'update']);
    const sha = (await git(['rev-parse', 'HEAD'])).stdout.trim();

    const changes = collectChanges({ eventName: 'push', before, sha, cwd: dir });
    assert.deepEqual(changes.toEnsure.sort(), ['keep-repo', 'new-repo']);
    assert.deepEqual(changes.toDelete, ['old-repo']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

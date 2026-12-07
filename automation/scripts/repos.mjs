import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { root, loadCatalog, loadPolicy, validateRequest, requestYaml, createGitHubClient } from './config.mjs';

async function main() {
  const [command = 'validate', ...args] = process.argv.slice(2);
  const { values } = parseArgs({
    args,
    options: {
      directory: { type: 'string' },
      online: { type: 'boolean', default: false },
      name: { type: 'string' },
      description: { type: 'string' },
      visibility: { type: 'string', default: 'public' },
      admin: { type: 'string', multiple: true, default: [] },
    },
  });

  if (command === 'request') {
    const policy = await loadPolicy();
    const request = {
      name: values.name,
      description: values.description,
      visibility: values.visibility,
      admins: values.admin,
    };
    await validateRequest(request, policy, `${request.name}.yaml`);
    try {
      await fs.access(path.join(root, 'repositories', `${request.name}.yaml`));
      throw new Error(`${request.name} already exists in repositories/`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    process.stdout.write(requestYaml(request));
    return;
  }

  if (command === 'validate') {
    const { catalog, policy } = await loadCatalog(values.directory ? path.resolve(root, values.directory) : root);
    if (values.online) {
      const client = createGitHubClient();
      const users = new Set(Object.values(catalog).flatMap((item) => item.admins));
      for (const username of users) {
        await client.rest.users.getByUsername({ username });
      }
    }
    console.log(`Validated ${Object.keys(catalog).length} repository declaration(s) for ${policy.organization}.`);
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

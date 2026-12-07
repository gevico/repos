# Repository instructions

Read `automation/docs/documentation-guidelines.md` before changing documentation, and read `automation/policy.yml` plus `automation/schema/repository.schema.json` before changing repository declarations.

The application runs in GitHub-hosted Actions. Repository creation, admin assignment, and deletion call the GitHub REST API directly via `@octokit/rest` using a GitHub App bot token. Request YAML is parsed with `yaml` and validated with Ajv. Repository permissions and settings after creation are managed directly on GitHub by the assigned `admins` users.

Repository skills live in `.agents/skills/`. The `repo-request` skill creates or removes local declarations and validates them. Publishing a PR requires the user's instruction to submit it.

Implementation files, dependencies, and documentation live in `automation/`. The `repositories/` directory contains only `<name>.yaml` repository declaration files. Keep `.github/` and `.agents/` at the checkout root for discovery. Commands in documentation run from the checkout root.

Use `npm --prefix automation run check` for local validation.

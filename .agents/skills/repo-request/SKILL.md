---
name: repo-request
description: Turn a natural-language request into a validated gevico repository YAML declaration. Use for creating or deleting a repository in a cloned gevico/repos checkout.
---

# Repository request

Use `automation/policy.yml`, `automation/schema/repository.schema.json`, and `automation/docs/requesting.md` from the checkout root. Run commands from the checkout root. Implementation and docs live in `automation/`; `repositories/` contains only `<name>.yaml` repository declarations.

For creating a repository:
- Extract `name`, `description`, `visibility` (`public` by default unless the user asks for `private`), and `admins` (GitHub usernames granted `admin` permission on the repository).
- When the requester should administer the repository, resolve their username with `gh api user --jq .login` if authenticated. Never invent usernames.
- Run `npm --prefix automation run request -- --name <name> --description "<desc>" --visibility <public|private> --admin <user>` (repeat `--admin` for multiple users). Write stdout to `repositories/<name>.yaml`.

For deleting a repository:
- Confirm the target repository name and delete `repositories/<name>.yaml`.

Run `npm --prefix automation run validate` (and `npm --prefix automation run validate -- --online` when GitHub auth is available).

If the user asks to submit, create a branch, commit with `git commit -s`, push, and open a PR to `gevico/repos`. Merging the PR triggers the bot to create or delete the repository. Repository permissions and settings after creation are managed directly by the assigned `admins` on GitHub.

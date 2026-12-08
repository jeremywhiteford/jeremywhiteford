# Contributing

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for pull request titles and local commits:

```text
<type>[optional scope][!]: <description>
```

Choose a lowercase type: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, or `revert`.

Examples:

```text
feat(hero): add a compact layout
fix: correct the contribution count
ci: check pull request titles
feat(platform)!: change the architecture format
```

Use `!` for a breaking change and explain the change in the PR body.

The Conventional Commits check validates the PR title when you open, edit, reopen, or update a PR. The Profile tests check runs all script tests. Both checks must pass before merge.

Use squash merge. GitHub uses the PR title as the default squash commit title. Keep that title when you merge so commits on `main` use the checked format. Intermediate branch commits do not block the PR.

Check a title locally:

```sh
node scripts/check-conventional-title.mjs 'feat(hero): add a compact layout'
node --test scripts/*.test.mjs
```

The repository protects `main` from direct pushes, force pushes, and deletion. It requires resolved review conversations, but no approving review. GitHub deletes PR branches after merge.

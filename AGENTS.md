# AGENTS.md

- Hand-written scripts live in `dist/` on purpose, because GitHub raw doesn't serve symlinks. The maintained ones have a symlink in `src/` so that ESLint sees them. Never move them or change their install URLs.
- Abandoned scripts in `dist/` are frozen as they were last released: don't edit, lint or reformat them.
- Don't bump `@version` in hand-written scripts. The maintainer does it manually.
- Every `pnpm build` changes `dist/blacklist2.*`, if only `@version`. Commit the rebuilt output together with source changes. To check that a build works without touching `dist/`, build with `--outDir` pointing elsewhere.
- Run ESLint as `CI=1 npx eslint <files>`: in an editor's terminal, the antfu config relaxes some rules unless `CI` is set. Lint and fix only the files you changed, never `eslint . --fix`.
- Untracked files are the maintainer's private scratch, including untracked files inside `src/` and `dist/`. Don't stage, commit, lint, fix or delete them.
- `danbooru/` is a gitignored upstream Danbooru checkout, for grepping only. Never lint, edit or commit anything in it. Its own `AGENTS.md` doesn't apply here.
- Commit or stage only when asked.

## Blacklist2

- When porting Danbooru search features to Blacklist2, include only what supported blacklist rules need, not a one-to-one copy of the backend.

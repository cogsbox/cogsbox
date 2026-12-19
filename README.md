# Cogsbox

The website, playground, Shape and State share one pnpm workspace. The libraries keep separate npm names and public entry points.

## Getting started

Use Node 24.24.0 and pnpm 12.30.1. The root manifest pins the workspace runtime and package manager. Run these commands from this directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the website](http://localhost:3010). For the SQLite example, run `pnpm playground` and open [the playground](http://127.0.0.1:5173). Its API listens on port 5174. Restarting it clears its database.

The apps and Vitest resolve library source through `tsconfig.source.json`. Local edits don't require a separate build. Only the release builds and installed-package checks need library `dist` folders. Keep shared dependency versions in `pnpm-workspace.yaml`.

## Running checks

Use **`pnpm check`** before sharing changes. It runs lint, TypeScript, Vitest, package builds and isolated installs, app builds and Playwright. The install checks can require registry access. Browser tests use Playwright Chromium if installed and otherwise try Chrome. Run `pnpm exec playwright install chromium` to install the bundled browser. Set `PLAYWRIGHT_CHANNEL` to select a different installed browser channel.

| Command | What it covers |
| --- | --- |
| `pnpm test` | All runtime suites in the workspace |
| `pnpm test --project database` | One Vitest project. Choose `shape`, `database`, `integration`, `state` or `playground` |
| `pnpm test:watch` | Rerun affected tests while editing |
| `pnpm test:shuffle --sequence.seed=214` | Repeatable randomized order for finding shared state |
| `pnpm test:types` | Compile type assertions, fixtures and the runtime suites |
| `pnpm typecheck` | Check both apps, both libraries and the tests |
| `pnpm test:packages` | Build and pack both libraries, install the tarballs in temporary projects and exercise public imports, declarations, SQLite, CLI and server rendering |
| `pnpm test:e2e` | Interact with the homepage at desktop and mobile widths on port 4311 |
| `pnpm build` | Build the two libraries and both apps |
| `pnpm lint` / `pnpm format` | Check with Oxlint or format with Oxfmt |

## Where a test belongs

- Put runtime cases in the owning package's `tests/<feature>/*.test.ts` or `*.test.tsx`. Shared builders live in `tests/fixtures`. Use the SQLite fixture for an independent in-memory database. Create new state per test and reset the plugin registry when testing registered plugins.
- Put compile-only cases in `tests/types/*.types.ts` or `*.types.tsx`. Use `expectTypeOf` or an explained `@ts-expect-error`. Runtime assertions belong in a runtime suite.
- Test the playground's HTTP handlers in [apps/playground/tests](apps/playground/tests). Browser journeys live in [tests/e2e](tests/e2e). Wait for UI changes using observable assertions and use fake timers to check a specific delay.
- Test installed artifacts in [tests/consumer](tests/consumer). These projects deliberately run outside the workspace so imports cannot resolve through source aliases. The matrix covers State on React 18 with Zod 3, both packages on React 19 with Zod 4, and the optional State adapter with tRPC 11.

## Packages

- [Shape](packages/cogsbox-shape) includes schema definitions, database adapters in `src/db` and the State integration in `src/state`. Use `cogsbox-shape/db`, `cogsbox-shape/db/sqlite`, `cogsbox-shape/db/cloudflare-d1` and `cogsbox-shape/state`. Shape requires Zod 4.
- [State](packages/cogsbox-state) supports React 18 and 19. Import tRPC links from `cogsbox-state/trpc` and install the optional tRPC client and server peers only for that integration.
- [Website](apps/website) contains the interactive examples. [Playground](apps/playground) runs a local Hono API and SQLite.

## Import baseline

| Original local repository | Local commit |
| --- | --- |
| cogsbox | `c94228b` |
| cogsbox-shape | `29b0a59` |
| cogsbox-state | `dde6160` |

The workspace excludes legacy examples, archived artwork and generated builds. Sync remains separate. The original repositories retain their histories. Deployment and npm publishing have not been switched over.

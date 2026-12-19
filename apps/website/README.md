# Cogsbox website

Run `pnpm dev` at the monorepo root to serve the site from library source at http://localhost:3010. Run `pnpm check` from the same directory before shipping.

The homepage is in `src/routes/index.tsx`. The walkthrough starts with Shape types, SQL, defaults and transforms. The standalone State steps share the directory in `src/example/directory.ts`. The combined steps use `src/example/schema.ts` and `src/example/setup.ts` for forms and validation. `src/walkthrough.ts` reads the working examples as source for the file tabs. The interactive AI comparisons live in `AgentGuide.tsx`.

The [examples page](http://localhost:3010/examples) uses a scrollable menu grouped by library and topic in `src/recipes.ts`. Each example has a direct link at `/examples?example=name`.

- [Schema Box relations](http://localhost:3010/examples?example=relations) starts with the team and member schemas beside their rows. Tasks, profiles and tags appear with the queries that use them. The dev and build scripts run `generate-relations.mts` against the files in `src/example/relations/teams`. Each stage adds its tables to a temporary SQLite database, loads its inserts and runs its queries. The generator writes the SQL and rows to `database.json` and the query results to `results.json`. Run `pnpm --filter cogsbox run generate:relations` to refresh the outputs after editing a query during development.
- For field examples, export `result` from a plain TypeScript module in `src/example/advanced/shape` and register it with `shape("Name", ...)`. The editable roster lives under Shape + State.
- For interactive examples, default-export a component from `src/example/advanced/<Name>.tsx` and add `recipe("Name", ...)` to the relevant group. Use distinct State keys and list supporting source files relative to `src/example`.
- Each plugin gets one entry in `plugins.items`. Add its examples to the plugin’s own `items` list. The page places these links inside the selected plugin.

[Shape → Plugins → Table plugin](http://localhost:3010/examples?example=register) starts with the implementation in `src/example/plugin.tsx`. The setup in `advanced/Register.tsx` validates rows with Shape and registers the array method with State. See `advanced/Columns.tsx` for drag and button controls, `advanced/Prices.tsx` for formatters and `advanced/Branches.tsx` for per-array settings.

The examples run in the visitor's browser. The website uses TanStack Start with the Cloudflare Vite plugin. No remote cache is required for local development.

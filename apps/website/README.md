# Cogsbox website

Run `pnpm dev` at the monorepo root to serve the site from library source at http://localhost:3010. Run `pnpm check` from the same directory before shipping.

The homepage is in `src/routes/index.tsx`. Its six examples use the workspace packages through `ShapeExamples.tsx` and `StateExamples.tsx`. Keep the matching snippets in `catalog.ts` current when changing the examples. The interactive AI comparisons live in `AgentGuide.tsx`.

The examples run in the visitor's browser. The website uses TanStack Start with the Cloudflare Vite plugin. No remote cache is required for local development.

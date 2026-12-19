# Shape playground

Run `pnpm playground` from the repository root. Open http://127.0.0.1:5173 to use the app with its in-memory SQLite API on port 5174. Run `pnpm test --project playground` to test the same handlers without opening a port.

The playground covers

- schema defaults
- `insert(...).ids()` followed by a read of the stored row
- partial `update(...).full()`
- server-side validation errors
- DB-backed derived fields
- optimistic client flows with TanStack Query

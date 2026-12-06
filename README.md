# DTR Frontend

React 19 + TypeScript + Vite client for the DTR Automation app.

## Repository locations

| Area | Path |
| --- | --- |
| Frontend (this repository) | `C:\Projects\React\DTR\frontend` |
| Active backend | `C:\Projects\NodeJs\DTR\DTR-Backend` |
| Separate local backend copy | `C:\Projects\React\DTR\backend` |

The active API is `C:\Projects\NodeJs\DTR\DTR-Backend`. The `backend/` folder next to this checkout is a separate local copy and is not the active backend used for workbook exports.

## Commands

Run from `C:\Projects\React\DTR\frontend`:

- `npm install` - install dependencies.
- `npm run dev` - Vite client; `/api` proxies to `http://localhost:3000`.
- `npm run check` - strict TypeScript check.
- `npm test` - Vitest suite.
- `npm run build` - production bundle in `dist/`.

## Related documentation

- Workspace map: `C:\Projects\React\DTR\README.md`
- Frontend agent rules: `AGENTS.md`
- Backend documentation: `C:\Projects\NodeJs\DTR\DTR-Backend\README.md`

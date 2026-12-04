# Recovered Replit workspace manifests

Reference only — nothing here is live config.

The Replit project was a pnpm workspace. `app/package.json` and the packages in
`lib/` therefore use `catalog:` version specifiers and `workspace:*` deps, which
only resolve against the monorepo root. That root was not part of the import, so
`app/` could not be installed or built as it stood.

These files are the root manifests, pulled back out of the original export
(`Capacitaciones-Dos-Buhos.zip`) on 2026-12-03:

| File | What it gives us |
|---|---|
| `pnpm-workspace.yaml` | The version catalog — the concrete version behind every `catalog:` in `app/package.json` and `lib/*` |
| `pnpm-lock.yaml` | The resolved tree as it built on Replit, if an exact reproduction is ever needed |
| `api-server.package.json` | The old Express server's deps: bcryptjs ^3.0.3, jsonwebtoken ^9.0.3, drizzle-orm, express 5 |
| `lib-db.package.json`, `lib-api-zod.package.json` | Deps of the two shared packages `app/` imports |

The lockfile does not match this folder's contents — the import left out
`artifacts/*` — so it cannot be used to install as-is. Use it to read exact
versions, not to restore.

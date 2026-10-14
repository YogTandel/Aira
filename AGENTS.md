# Repository Guidelines

## Project Overview

Aira is a full-stack Discord bot platform. `bot/` (Discord.js manager/worker music + moderation bot) is the main app; `dashboard/` (React 19 + Vite guild-settings site) and `cloudflare/` (Bun + Elysia webhook/OAuth proxy) support it. Other root dirs (`honeypot/`, `ihrz/`, `esmBot/`, `ghook/`, `musicard-src/`, etc.) are auxiliary/forked projects, not in root CI.

## Architecture & Data Flow

- Bot boot: `bot/src/index.ts` → `initSentry()` → `initDb()` (`bot/src/db/index.ts` → `bot/src/db/migrate.ts` auto-migrates) → `client.login(env.TOKEN)`. Branches on `BOT_ROLE` (`bot/src/config/botRole.ts`, `bot/src/config/env.ts`): manager = full handlers, worker = music-only (`Guilds` + `GuildVoiceStates`, only `commands/worker/info.ts`).
- Manager ingress: `messageCreate` fan-out → `security/honeypot/handleMessage` → `security/scamShield/handleMessage` → `music/handlers/panelMessage` → `social/embed/handler` → `handlers/prefixHandler.ts` + `mentionHandler.ts` + `afkHandler.ts`; `interactionCreate` → `handlers/interactionHandler.ts:createInteractionHandler(commands, client)` (buttons/selects/modals per feature).
- Commands: filesystem discovery via `handlers/commandHandler.ts:loadCommands()` + `deploy.ts` (REST global deploy). Contract `types/command.ts:Command` (`data`/`execute`/`executePrefix`/`aliases`/`autocomplete`/`skipSlashDeploy`). Convention `bot/src/commands/<domain>/<name>/index.ts` + `ui/` + `handlers/` (e.g. `commands/utility/afk/index.ts`, `.../afk/ui/AfkUI.ts`).
- Events: `events/index.ts:registerEvents(client)` wires `events/guild/*` + per-feature `register*Events` (e.g. `logger/register.ts`, `greeting/register.ts`, `rank/register.ts`).
- Feature-slice pattern: each domain owns `register.ts` + `listeners.ts` + `db.ts` + `ui/` + `handlers/` (e.g. `rank/`, `greeting/`, `logger/`, `ticket/`, `economy/db.ts`, `giveaway/manager.ts`).
- Music: `music/riffyClient.ts:setupRiffy(client)` attaches `client.riffy` (Riffy → NodeLink/Lavalink v4, `config/lavalink.ts`, `config/nodes.ts`); `music/events.ts`, `music/voiceMonitor.ts`; fleet split `music/fleet/{types,managerListener,workerListener,publish,guildLog}.ts`; voice packets via `client.on('raw')` → `riffy.updateVoiceState`.
- Persistence: Drizzle + libSQL/Turso, schema `bot/src/db/schema.ts` (`sqliteTable`, `jsonField<T>`/`textArray()` helpers); Redis optional with L1/memory fallback `lib/cache.ts` (`cacheGet/cacheSet/cacheDel`, 5s L1) over `lib/redis.ts` (`REDIS_URL` empty = in-memory only).
- Dashboard flow: `dashboard/src/lib/dashboardApi.ts` → `cloudflare/src/server.ts` (`:8787`, `discordRoutes.ts` + `discordAuth.ts`) → bot `dashboard/routes.ts:registerDashboardRoutes` (`GET/PUT /dashboard/api/guilds/:guildId`) → `dashboard/payload.ts` / `dashboard/save.ts` → Drizzle + cache invalidation.
- Social notify: `social/notify/poller.ts` interval (subscriptions → `fetchers/*` → alert embed) + `social/notify/webhook/server.ts` receiving Twitch/Kick EventSub forwarded by `cloudflare/src/handlers.ts`.

## Key Directories

- `bot/src/`: `index.ts`, `deploy.ts`, `commands/<domain>/<name>/`, `events/`, `handlers/`, `config/`, `db/`, `lib/`, `music/`, `dashboard/`, `social/`, `types/command.ts`, `types/client.ts`.
- `dashboard/src/`: `main.tsx` → `App.tsx` (`BrowserRouter` + `AuthProvider` + `SiteLayout`/`DashboardLayout`); `pages/dashboard/*`, `components/{dashboard,commands,layout,ui}`, `context/AuthContext.tsx`, `lib/{dashboardApi,commands,features}.ts`.
- `cloudflare/src/`: `server.ts`, `discordRoutes.ts`, `discordAuth.ts`, `handlers.ts`, `env.ts`.
- `bot/scripts/`: only active first-party helpers — `generate-tmp-cards.ts`, `post-topgg-commands.ts`, `setup-dozzle.sh`.
- Auxiliary (ignore for core work): `honeypot/`, `ihrz/`, `esmBot/`, `ghook/`, `musicard-src/`, `tmp-cards/`.

## Development Commands

Run from the target project dir; no root `package.json`, never root install.

```sh
# install (after dep changes)
cd bot && bun install --frozen-lockfile
cd dashboard && bun install --frozen-lockfile
cd cloudflare && bun install --frozen-lockfile

# bot
cd bot; bun run check      # tsc --noEmit (CI + pre-commit gate)
bun run dev                # nodemon -> bun run src/index.ts
bun run start              # bun run src/index.ts
bun run cmd                # bun run src/deploy.ts (all commands; SKIP_COMMAND_DEPLOY=1 = worker /info only)
bun run db:generate | bun run db:migrate  # versioned changes (preferred)
bun run db:push            # dev prototyping only
bun run db:check | bun run db:studio
bun run scripts/generate-tmp-cards.ts

# dashboard
cd dashboard; bun run lint   # oxlint
bun run build                # tsc -b && vite build (CI gate)
bun run dev | bun run preview

# webhooks
cd cloudflare; bun run check # tsc --noEmit (CI gate)
bun run dev                  # --watch src/server.ts
bun run start

# stack (from bot/)
docker compose up -d --build
docker compose logs -f <service>
```

CI equivalent (`.github/workflows/ci.yml`): `bot bun run check` + `cloudflare bun run check` + `dashboard bun run build`. Pre-commit (`bot/.husky/pre-commit`): `bun run --cwd bot check`.

## Code Conventions & Common Patterns

- Formatting truth is root `.prettierrc`: single quotes, semicolons, trailing commas `all`, width 100, tab 2, `jsxSingleQuote`.
- TypeScript strict + `noEmit` (`bot/tsconfig.json`, `cloudflare/tsconfig.json`); dashboard app config adds `noUnusedLocals/Params`, `react-jsx`, `erasableSyntaxOnly`. Alias `@/*` → `src/*` (bot + dashboard); use it, don't add relative deep imports.
- Commands: implement `Command` from `bot/src/types/command.ts`; place at `commands/<domain>/<name>/index.ts`, split embed builders into `ui/`, interaction logic into `handlers/`, queries into `db.ts`/`utils/`.
- Events/features: expose `register*Events(client)` + `listeners.ts`; wire once in `events/index.ts`.
- Error handling: bot validates env at startup (`config/env.ts`); Sentry via `lib/sentry.ts`; voice null-endpoint errors swallowed; dashboard save path invalidates guild caches (e.g. `invalidateGuildPrefixCache`).
- Async/state: poller intervals for social feeds; Redis L1-cache-aside (`lib/cache.ts` over `lib/redis.ts`); Drizzle for durable state, no direct SQL.
- `BOT_ROLE=manager|worker`; workers need `WORKER_ID`, music-only. Don't run `bun run cmd` casually against production Discord.

## Important Files

| Path | Purpose |
|---|---|
| `bot/src/index.ts` | Bot entrypoint, role branch, event wiring |
| `bot/src/deploy.ts` | Slash-command deploy |
| `bot/src/types/command.ts`, `types/client.ts` | Command contract, client augmentation |
| `bot/src/config/env.ts`, `botRole.ts`, `lavalink.ts`, `nodes.ts` | Env validation, role, audio nodes |
| `bot/src/db/schema.ts`, `db/index.ts`, `db/migrate.ts` | Drizzle schema, connect, auto-migrate |
| `bot/drizzle.config.ts` | Turso dialect, schema `./src/db/schema.ts`, out `./drizzle` |
| `bot/docker-compose.yml` | Full stack: redis, nodelink, manager, workers 1-2, webhooks `:8787`, ngrok, Arcane |
| `bot/Dockerfile` | `oven/bun:1`, frozen install, `bun run cmd && bun run start` |
| `bot/.env.example` | All required vars (Discord, Turso, Redis, Cloudinary, Lavalink, Spotify, Twitch, OAuth) |
| `dashboard/vite.config.ts`, `dashboard/components.json` | Vite + Tailwind + `@` alias, shadcn registry |
| `dashboard/.oxlintrc.json` | Oxlint react/typescript rules |
| `cloudflare/src/server.ts` | Elysia proxy `:8787` → manager `:3920` |
| `.github/workflows/ci.yml` | Root CI gates |
| `.prettierrc` | Format source of truth |
| `bot/DEPLOY.md`, `bot/k8s/README.md` | Docker deploy, K8s alternate |
| `cloudflare/README.md`, `bot/nodelink/README.md` | Webhook proxy routes, audio server ops |

## Runtime/Tooling Preferences

- Runtime is Bun (not Node) for `bot/`, `dashboard/`, `cloudflare/`; run via `bun run src/*.ts`, Docker base `oven/bun:1`, CI `oven-sh/setup-bun@v2`. Auxiliary dirs differ (`ghook/` = npm/Node, `esmBot/` = pnpm) — use their own toolchains.
- Package manager: Bun with per-project `bun.lock` + `--frozen-lockfile`; copy `<project>/.env.example` → `.env`, never commit secrets.
- Env: bot startup auto-migrates; prefer `db:generate` + `db:migrate`, `db:push` dev-only. Compose profiles `worker3` (off by default; fleet IDs `1`,`2` in `music/fleet/types.ts`), `warp`, `instagram-proxy`.

## Testing & QA

- No test framework or test script in `bot/`, `cloudflare/`, `dashboard/`, `honeypot/` — do not invent test commands for them. Only suite is `ghook/test/*.test.js` (9 files, Node built-in `node:test` + `node:assert/strict`); run `cd ghook && npm test` (`node --test`), CI `npm ci && npm test` on Node 20/22 (`ghook/.github/workflows/ci.yml`).
- QA gates: `cd bot && bun run check`, `cd cloudflare && bun run check` (`tsc --noEmit`); `cd dashboard && bun run lint` (oxlint) + `bun run build` (`tsc -b && vite build`). No coverage config or thresholds. `bot/instagram-proxy` Playwright is a scraping runtime dep, not a test runner.

# Aira Repository Guide

## Repository Layout

- This is a multi-project repository with independent Bun lockfiles; run commands from the project directory they target.
- `bot/` is the main Discord application. `src/index.ts` starts it, and `src/deploy.ts` deploys Discord commands.
- `dashboard/` is the React 19 + Vite frontend; `cloudflare/` is the Bun + Elysia webhook/OAuth proxy used by the Docker stack.
- Other root directories are separate/auxiliary projects and are not part of the CI jobs described below.

## Commands

- After dependency changes, install with `bun install --frozen-lockfile` in `bot/`, `dashboard/`, or `cloudflare/`; do not use a root install.
- Bot: `cd bot; bun run check` typechecks, `bun run dev` watches/restarts, `bun run start` runs, and `bun run cmd` deploys slash commands.
- Bot database commands are `bun run db:check`, `bun run db:generate`, `bun run db:push`, `bun run db:migrate`, and `bun run db:studio`; they require the Turso variables from `bot/.env`.
- Dashboard: `cd dashboard; bun run lint` runs Oxlint and `bun run build` runs TypeScript build mode followed by the Vite production build.
- Webhooks: `cd cloudflare; bun run check` typechecks, `bun run dev` watches, and `bun run start` runs the local server.
- The repository CI equivalent is: `bot` `bun run check`, `cloudflare` `bun run check`, and `dashboard` `bun run build`.
- The pre-commit hook runs `bun run --cwd bot check`; there are no package test scripts configured.

## Runtime And Environment

- Copy each project's `.env.example` to `.env`; secrets and local `.env` files must not be committed. The bot validates required variables at startup, including Discord, Turso, Cloudinary, developer IDs, and Sentry settings.
- The bot supports `BOT_ROLE=manager` and `BOT_ROLE=worker`; workers need `WORKER_ID` and use `SKIP_COMMAND_DEPLOY=1`. Only the manager loads the full command/event handlers; workers are music-only.
- `bun run cmd` deploys all manager commands, but with `SKIP_COMMAND_DEPLOY=1` it deploys only the worker `/info` command. Do not run deployment casually against a production Discord application.
- Bot startup runs pending database migrations automatically in `src/db/index.ts`; schema changes should be reflected in `src/db/schema.ts` and the migration implementation before deploying.
- For the integrated local/production-like stack, run from `bot/`: `docker compose up -d --build`. It starts Redis, NodeLink, the manager, workers, and the webhook proxy; inspect with `docker compose logs -f <service>`.
- Optional stack services use Compose profiles: `worker3`, `warp`, and `instagram-proxy`. The webhook server listens on port `8787` and forwards to the manager webhook on port `3920`.

## Style

- Root `.prettierrc` is the formatting source of truth: single quotes, semicolons, trailing commas, 100-column width, two-space indentation, and single-quoted JSX attributes.
- TypeScript uses strict/no-emit checks and the `@/*` alias to `src/*` in the bot and dashboard; follow the existing alias/import style.

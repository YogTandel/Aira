# Aira

Aira is a Discord bot platform with a music-player fleet, guild moderation and
utility features, a React dashboard, and a Bun webhook/OAuth service.

## Features

- Discord music playback with manager/worker bots, interactive controls, and
  customizable now-playing cards.
- Moderation, security, logging, social notifications, and other guild tools.
- A React dashboard for guild settings and a webhook service for OAuth and
  stream-event forwarding.

## Setup

The bot, dashboard, and webhook service use Bun. Configure credentials and
service URLs in each project's `.env` file; the `.env.example` files document
the available settings.

### Bot

Create a Discord application and configure a Turso database and Cloudinary
account. The bot requires `TOKEN`, `PREFIX`, `CLIENT_ID`, `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`, the `CLOUDINARY_*` values, `DEVS_IDS` (a JSON array), and
`SENTRY_DSN`.

```sh
cd bot
cp .env.example .env
# Fill in the required values in .env.
bun install --frozen-lockfile
bun run cmd
bun run start
```

`bun run cmd` deploys slash commands. The bot defaults to manager mode; worker
bots additionally require their own Discord credentials, `BOT_ROLE=worker`,
and `WORKER_ID`.

### Dashboard and webhook service

```sh
cd dashboard
cp .env.example .env
bun install --frozen-lockfile
bun run dev
```

The webhook service is optional for local bot development. Configure its
callback secrets and bot receiver URL as needed, then run:

```sh
cd cloudflare
cp .env.example .env
bun install --frozen-lockfile
bun run dev
```

For the Docker deployment, configure `bot/.env` and run this from `bot/`:

```sh
docker compose up -d --build
```

See the project-specific READMEs and `bot/docker-compose.yml` for deployment
details.

## License

Aira's original code is licensed under the MIT License; see [LICENSE](LICENSE).
Third-party code, assets, and fonts retain their own licenses and notices; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

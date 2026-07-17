# NodeLink (Aira audio server)

Self-hosted [PerformanC NodeLink](https://github.com/PerformanC/NodeLink) — Lavalink v4–compatible audio node.

Runs on the same VPS as the bot (Docker). No public domain or nginx proxy is required — NodeLink binds `127.0.0.1:2333` for host access and is reached as service `nodelink` on the compose network.

Prefer the bot-root stack:

```sh
cd ..
bun run nodelink:up
# or
docker compose up -d --build
```

Standalone:

```sh
docker compose up -d
docker logs -f aira-nodelink
```

Bot clients still use `LAVALINK_*` / `src/config/nodes.ts` for multi-node failover. Default Docker host is `nodelink`.

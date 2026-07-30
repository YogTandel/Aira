# Aira Kubernetes layout (alternate to Docker Compose)

Plain manifests mirroring [`bot/docker-compose.yml`](../docker-compose.yml): Redis, **NodeLink**, manager, workers 1–2, and webhooks.

Compose remains the supported day-to-day path on a single VPS. This folder is for when you run the same stack on a cluster.

**Not included:** Dozzle, ngrok, WARP/Instagram profiles, worker-3.

## Prerequisites

- `kubectl` pointed at a cluster with a default StorageClass (Redis PVC)
- Images built and pushable to a registry your cluster can pull

## Build images

From the repo root:

```bash
# Bot image (manager + workers) — Dockerfile runs `bun run cmd && bun run start`
docker build -t aira-bot:latest -f bot/Dockerfile bot/

# Webhooks (cloudflare service)
docker build -t aira-webhooks:latest -f cloudflare/Dockerfile cloudflare/
```

### k3s on the same VPS (local images, no registry)

```bash
docker save aira-bot:latest | sudo k3s ctr images import -
docker save aira-webhooks:latest | sudo k3s ctr images import -
sudo k3s ctr images ls | grep aira

# Manifests default to IfNotPresent, which still hits Docker Hub if the tag
# isn't found. For local imports, force Never:
sed -i \
  -e 's|IMAGE_AIRA_BOT|docker.io/library/aira-bot:latest|g' \
  -e 's|imagePullPolicy: IfNotPresent|imagePullPolicy: Never|g' \
  bot/k8s/30-manager.yaml bot/k8s/40-worker-1.yaml bot/k8s/41-worker-2.yaml
sed -i \
  -e 's|IMAGE_AIRA_WEBHOOKS|docker.io/library/aira-webhooks:latest|g' \
  -e 's|imagePullPolicy: IfNotPresent|imagePullPolicy: Never|g' \
  bot/k8s/50-webhooks.yaml
```

### Registry (GHCR / Docker Hub)

Tag / push, then replace `IMAGE_AIRA_*` (keep `IfNotPresent` or `Always`):

```bash
kubectl -n aira set image deploy/aira-manager aira-manager=ghcr.io/<org>/aira-bot:<tag>
kubectl -n aira set image deploy/aira-worker-1 aira-worker-1=ghcr.io/<org>/aira-bot:<tag>
kubectl -n aira set image deploy/aira-worker-2 aira-worker-2=ghcr.io/<org>/aira-bot:<tag>
kubectl -n aira set image deploy/aira-webhooks aira-webhooks=ghcr.io/<org>/aira-webhooks:<tag>
```

## Secrets

Do **not** commit `secrets.yaml`. Prefer creating the Secret from your existing Compose env:

```bash
kubectl apply -f bot/k8s/00-namespace.yaml

# Deduplicate keys first — kubectl rejects duplicate env names (e.g. SOCIAL_HTTP_PROXY twice).
python3 - <<'PY'
from pathlib import Path
vals, order = {}, []
for line in Path("bot/.env").read_text().splitlines():
    s = line.strip()
    if not s or s.startswith("#") or "=" not in s:
        continue
    k, _, v = s.partition("=")
    if k not in vals:
        order.append(k)
    vals[k] = v  # last wins
Path("/tmp/aira.env.dedup").write_text("\n".join(f"{k}={vals[k]}" for k in order) + "\n")
print(f"wrote {len(order)} keys")
PY

kubectl create secret generic aira-secrets \
  --from-env-file=/tmp/aira.env.dedup \
  -n aira \
  --dry-run=client -o yaml | kubectl apply -f -
```

Required keys used by these manifests (in addition to whatever else your bot `.env` already has):

| Key | Used by |
|-----|---------|
| `TOKEN`, `CLIENT_ID` | manager |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | manager / workers |
| `LAVALINK_PASSWORD` | manager, workers, NodeLink (`NODELINK_SERVER_PASSWORD`) |
| `WORKER_1_TOKEN`, `WORKER_1_CLIENT_ID`, `WORKER_1_BOT_ID` | worker-1 / manager |
| `WORKER_2_TOKEN`, `WORKER_2_CLIENT_ID`, `WORKER_2_BOT_ID` | worker-2 / manager |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | NodeLink + bot |
| `YOUTUBE_OAUTH_REFRESH_TOKEN` | NodeLink (optional) |

See [`01-secrets.example.yaml`](01-secrets.example.yaml) for a documented template (copy to `secrets.yaml` only if you must; that path is gitignored).

## Apply order

```bash
kubectl apply -f bot/k8s/00-namespace.yaml
# create aira-secrets (see above)
kubectl apply -f bot/k8s/02-configmap.yaml
kubectl apply -f bot/k8s/10-redis.yaml
kubectl apply -f bot/k8s/20-nodelink.yaml
kubectl apply -f bot/k8s/30-manager.yaml
kubectl apply -f bot/k8s/40-worker-1.yaml
kubectl apply -f bot/k8s/41-worker-2.yaml
kubectl apply -f bot/k8s/50-webhooks.yaml
```

## Networking notes

| In-cluster DNS | Port | Role |
|----------------|------|------|
| `redis` | 6379 | Redis |
| `nodelink` | 2333 | NodeLink (Lavalink v4 API) |
| `aira-manager` | 3920 | Bot webhook / Spotify callback / transcripts |
| `aira-webhooks` | 8787 | Public-facing OAuth / EventSub proxy |

Deployments force:

- `REDIS_URL=redis://redis:6379`
- `LAVALINK_HOST=nodelink` (Riffy still uses `LAVALINK_*` names)
- `AIRA_BOT_WEBHOOK_URL=http://aira-manager:3920/social/stream-events`

Expose `aira-webhooks` (and optionally manager) with Ingress / Cloudflare Tunnel / LoadBalancer instead of ngrok when you leave Compose.

## Sanity checks

```bash
kubectl -n aira get pods,svc,pvc
kubectl -n aira logs deploy/nodelink --tail=50
kubectl -n aira logs deploy/aira-manager --tail=80
```

Never scale a worker Deployment above `replicas: 1` with the same Discord token.

# Appwrite 1.9.6 (Fly.io) — Function builds fail. Verified diagnosis + manual PowerShell runbook

Everything below was measured against your live server on 2026-09-17, not assumed.

## 1. Verified facts

| Check | Result |
| --- | --- |
| `GET https://cloud.phoxtra.com/v1/health/version` | `1.9.6` |
| `health/queue/builds` | `{"size":0}` — nothing stuck |
| `health/queue/functions` | `{"size":0}` |
| Functions in project `adesua` | **20**, every one `"live": false`, `deploymentId: ""` |
| Latest deployment `paystack-health` (`6aaa6d087ccac3d84646`) | `status: failed`, `buildSize: 0`, `buildDuration: 1` |
| Build log, oldest failure | `URL rejected: No host part in the URL with status code 0` |
| Build log, later failures | `An internal error occurred while building.` |
| DNS `cloud.phoxtra.com` | `66.241.125.142` (Fly) — correct |
| DNS `functions.cloud.phoxtra.com` | NXDOMAIN — **not needed**, see §6 |

**Diagnosis (certain):** the build dies in 1 second having written 0 bytes. That message is emitted by Appwrite's
`worker-builds` when it calls the OpenRuntimes Executor and the endpoint string it holds has **no host** — i.e.
`_APP_EXECUTOR_HOST` is empty, or set without the `http://` scheme. curl rejects the URL before any network call.
No runtime container is ever created. The later "internal error" is the same failure after a partial config change.

**Second requirement:** even with the URL fixed, the executor builds each function inside a Docker container and
needs a real Docker daemon on `/var/run/docker.sock`. A standard Fly.io machine has none. So the executor must run
somewhere Docker exists.

---

## 2. Before you start (PowerShell)

```powershell
winget install --id=Fly.Flyctl -e     # if flyctl is missing
fly auth login
fly apps list
```

Note the exact app name of your Appwrite deployment. Everywhere below, replace `<APPWRITE_APP>` with it.

Check what the workers currently have:

```powershell
fly ssh console -a <APPWRITE_APP> -C "printenv" |
  Select-String "_APP_EXECUTOR|_APP_STORAGE|_APP_DOMAIN|_APP_FUNCTIONS"
```

You will see `_APP_EXECUTOR_HOST` missing or bare (e.g. `appwrite-executor`). That is the bug.

---

## 3. Choose where the executor runs

### Option A (recommended, reliable): a small Docker VPS

Any $5–10 box with Docker (Hetzner CX22, DigitalOcean, Contabo). Fly machines cannot give the executor a Docker
daemon without privileged mode, which is why builds have never worked.

On the VPS (SSH in, Ubuntu 22.04+):

```bash
curl -fsSL https://get.docker.com | sh
docker network create runtimes

# pick a long random secret and keep it — Appwrite must use the same one
EXEC_SECRET='paste-a-long-random-string'

docker run -d --name openruntimes-executor --restart unless-stopped \
  -p 3000:3000 \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /tmp:/tmp \
  -v appwrite-builds:/storage/builds \
  -v appwrite-functions:/storage/functions \
  -e OPR_EXECUTOR_ENV=production \
  -e OPR_EXECUTOR_SECRET="$EXEC_SECRET" \
  -e OPR_EXECUTOR_RUNTIMES=node-18.0,node-21.0,php-8.3,python-3.12 \
  -e OPR_EXECUTOR_NETWORK=runtimes \
  -e OPR_EXECUTOR_CONNECTION_STORAGE=file://localhost \
  -e OPR_EXECUTOR_STORAGE_DEVICE=s3 \
  -e OPR_EXECUTOR_STORAGE_S3_ACCESS_KEY=... \
  -e OPR_EXECUTOR_STORAGE_S3_SECRET=... \
  -e OPR_EXECUTOR_STORAGE_S3_REGION=... \
  -e OPR_EXECUTOR_STORAGE_S3_BUCKET=... \
  openruntimes/executor:0.25.4

docker logs -f openruntimes-executor   # must print that it is listening on 3000
```

Verify from PowerShell on your PC:

```powershell
curl.exe -s -H "authorization: Bearer <EXEC_SECRET>" http://<VPS_IP>:3000/v1/runtimes
```

An empty JSON array `[]` is a pass. A connection error means the port is closed — open 3000 to the Appwrite host
only (`ufw allow from <fly-egress-ip> to any port 3000`), or put the executor behind HTTPS.

### Option B: keep it on Fly (privileged machine with dockerd)

Only if you can run a privileged machine. Create `fly.executor.toml`:

```toml
app = "adesua-executor"
primary_region = "ams"          # same region as your Appwrite app

[build]
  image = "openruntimes/executor:0.25.4"

[env]
  OPR_EXECUTOR_ENV = "production"
  OPR_EXECUTOR_RUNTIMES = "node-18.0"
  OPR_EXECUTOR_NETWORK = "runtimes"
  OPR_EXECUTOR_CONNECTION_STORAGE = "file://localhost"
  OPR_EXECUTOR_STORAGE_DEVICE = "s3"

[[services]]
  internal_port = 3000
  protocol = "tcp"

[[vm]]
  size = "performance-2x"
  memory = "4gb"
```

```powershell
fly apps create adesua-executor
fly secrets set OPR_EXECUTOR_SECRET="<EXEC_SECRET>" OPR_EXECUTOR_STORAGE_S3_ACCESS_KEY="..." OPR_EXECUTOR_STORAGE_S3_SECRET="..." OPR_EXECUTOR_STORAGE_S3_REGION="..." OPR_EXECUTOR_STORAGE_S3_BUCKET="..." -a adesua-executor
fly deploy -c fly.executor.toml -a adesua-executor
fly ssh console -a adesua-executor -C "docker info"
```

If `docker info` errors, this option cannot work on your plan — use Option A.

---

## 4. Point Appwrite at the executor (PowerShell)

Option A (VPS):

```powershell
fly secrets set `
  _APP_EXECUTOR_HOST="http://<VPS_IP>:3000/v1" `
  _APP_EXECUTOR_SECRET="<EXEC_SECRET>" `
  -a <APPWRITE_APP>
```

Option B (Fly executor):

```powershell
fly secrets set `
  _APP_EXECUTOR_HOST="http://adesua-executor.internal:3000/v1" `
  _APP_EXECUTOR_SECRET="<EXEC_SECRET>" `
  -a <APPWRITE_APP>
```

The `http://` scheme and the trailing `/v1` are both mandatory. Dropping either reproduces
`URL rejected: No host part in the URL` exactly.

---

## 5. Shared storage (this is the usual second failure)

`worker-builds` writes the uploaded source tarball, the executor reads it back. On split hosts they must share S3.
Create a bucket (Backblaze B2, Cloudflare R2 with the S3 API, Wasabi, or AWS S3), then:

```powershell
fly secrets set `
  _APP_STORAGE_DEVICE="s3" `
  _APP_STORAGE_S3_ACCESS_KEY="..." `
  _APP_STORAGE_S3_SECRET="..." `
  _APP_STORAGE_S3_REGION="..." `
  _APP_STORAGE_S3_BUCKET="..." `
  -a <APPWRITE_APP>
```

Use the **same four values** on the executor. If you skip this, builds will start and then fail with
"source not found" instead of failing in 1 second.

Note: switching Appwrite to S3 moves where **new** uploads go. Existing files on the Fly volume stay there; copy
`/storage/uploads` out before switching if you have files in it.

---

## 6. Execution settings — and your missing subdomain

```powershell
fly secrets set `
  _APP_FUNCTIONS_RUNTIMES="node-18.0" `
  _APP_FUNCTIONS_TIMEOUT="900" `
  _APP_FUNCTIONS_BUILD_TIMEOUT="900" `
  _APP_FUNCTIONS_SIZE_LIMIT="30000000" `
  _APP_FUNCTIONS_CPUS="1" `
  _APP_FUNCTIONS_MEMORY="1024" `
  _APP_DOMAIN="cloud.phoxtra.com" `
  _APP_DOMAIN_TARGET="cloud.phoxtra.com" `
  -a <APPWRITE_APP>
```

**You do not need `functions.cloud.phoxtra.com`.** That subdomain only serves per-function public HTTP endpoints.
Adesua never uses them — it calls functions through the SDK at
`POST /v1/functions/{id}/executions` on `cloud.phoxtra.com`. Leave `_APP_DOMAIN_FUNCTIONS` unset. Only if you later
want public function URLs, add a wildcard `A` record for `*.cloud.phoxtra.com` → `66.241.125.142` and set it then.

---

## 7. Restart and redeploy

```powershell
fly apps restart <APPWRITE_APP>
fly ssh console -a <APPWRITE_APP> -C "printenv" | Select-String "_APP_EXECUTOR"
```

Confirm the value printed starts with `http://` and ends with `/v1`. Then deploy the functions:

```powershell
cd <your-project-folder>
bun run scripts/deploy-all-functions.ts
```

---

## 8. Proof it is actually fixed

```powershell
bun run scripts/validate-appwrite-functions.ts
```

It checks the API, the queues, creates a real deployment, waits for `status=ready`, executes the function and
prints the response. It only prints `PIPELINE HEALTHY` when a function genuinely built **and** ran. Anything else
is not fixed — the script prints the real build log at the point of failure, which tells you which step above is
still wrong:

| Build log you see | Step to revisit |
| --- | --- |
| `URL rejected: No host part in the URL` | §4 — scheme/`/v1` missing, or secret not applied to workers |
| `Connection refused` / `Could not resolve host` | §3 — executor not running or port not reachable from Fly |
| `Unauthorized` / `401` from executor | §4 — `_APP_EXECUTOR_SECRET` ≠ `OPR_EXECUTOR_SECRET` |
| `source not found` / `failed to download` | §5 — storage not shared |
| `Cannot connect to the Docker daemon` | §3 — no Docker daemon; use Option A |
| Build runs then times out | §6 — raise `_APP_FUNCTIONS_BUILD_TIMEOUT`, give the executor more RAM |

---

## 9. Meanwhile, the app stays up

`src/lib/edgeFn.ts` calls the managed Cloud functions first and only falls back to Appwrite Functions. Checkout,
publishing and approvals keep working. The live Paystack key is held by the Cloud function and verified healthy
(`configured: true, valid: true, mode: live`), so **no Paystack configuration is needed inside Appwrite**. Once
§8 prints `PIPELINE HEALTHY`, the Appwrite path starts serving automatically — no code change required.

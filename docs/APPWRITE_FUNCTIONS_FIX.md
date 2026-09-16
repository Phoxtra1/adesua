# Appwrite 1.9.6 on Fly.io — Function build failure: diagnosis and fix

## Symptom

Every function deployment fails within ~1 second with:

```
URL rejected: No host part in the URL with status code 0
```

`buildSize = 0`, `status = failed`, and `POST /functions/{id}/deployments` intermittently returns HTTP 500.

## Root cause

That message is emitted by the Appwrite **builds worker** (`appwrite-worker-builds`) when it tries to
call the **OpenRuntimes Executor** and the executor endpoint string it was given has no host —
i.e. `_APP_EXECUTOR_HOST` is empty, unset, or missing its scheme in the worker's environment.
The build therefore never reaches a runtime container: the request is rejected by curl before any
network call. Queue depth is 0 and `health/storage/local` passes, which rules out a stuck queue or
a broken volume.

Two things must be true for builds to work, and on Fly.io both are commonly missing:

1. **The builds/functions workers know where the executor is.**
   `_APP_EXECUTOR_HOST` must be a full URL with scheme, host and `/v1` path, and
   `_APP_EXECUTOR_SECRET` must match on both sides.
2. **The executor can actually create containers.**
   OpenRuntimes Executor 0.25.4 builds each function inside a Docker container. It needs a real
   Docker daemon at `/var/run/docker.sock`. Fly.io machines do **not** provide one, so an executor
   running as a plain Fly app has no daemon to talk to even once the URL is fixed.

## Fix

### Step 1 — Run the executor where Docker exists

On Fly, run the executor on a dedicated machine with a Docker daemon:

```toml
# fly.executor.toml
app = "adesua-executor"

[build]
  image = "openruntimes/executor:0.25.4"

[env]
  OPR_EXECUTOR_ENV = "production"
  OPR_EXECUTOR_RUNTIMES = "node-18.0,node-21.0,php-8.3,python-3.12"
  OPR_EXECUTOR_CONNECTION_STORAGE = "file://localhost"
  OPR_EXECUTOR_STORAGE_DEVICE = "local"
  OPR_EXECUTOR_NETWORK = "runtimes"
  OPR_EXECUTOR_DOCKER_HUB_USERNAME = ""
  OPR_EXECUTOR_DOCKER_HUB_PASSWORD = ""
  OPR_EXECUTOR_LOGGING_CONFIG = ""

[[mounts]]
  source = "appwrite_storage"
  destination = "/storage"

[[services]]
  internal_port = 3000
  protocol = "tcp"

[[vm]]
  size = "performance-2x"   # builds are memory hungry
  memory = "4gb"
```

Set the secret: `fly secrets set OPR_EXECUTOR_SECRET=<same-as-appwrite> -a adesua-executor`.

The machine must be started with Docker available. On Fly the supported pattern is a
**privileged machine running `dockerd` alongside the executor** (single image with both, or a
sidecar process in the same machine's `[processes]` block). If you cannot run a privileged
machine, host the executor on a small VPS/Hetzner box with Docker installed and expose it over the
Fly private network via WireGuard, or over HTTPS with the executor secret.

Verify Docker inside the executor machine:

```bash
fly ssh console -a adesua-executor -C "docker info"
fly ssh console -a adesua-executor -C "docker network ls | grep runtimes"
```

If `runtimes` is absent: `docker network create runtimes`.

### Step 2 — Point Appwrite at the executor

On the **Appwrite** app (API + all workers), set:

```bash
fly secrets set \
  _APP_EXECUTOR_HOST="http://adesua-executor.internal:3000/v1" \
  _APP_EXECUTOR_SECRET="<same value as OPR_EXECUTOR_SECRET>" \
  -a <appwrite-app>
```

Notes:
- The scheme (`http://`) and the trailing `/v1` are both required. Omitting the scheme reproduces
  the exact "No host part in the URL" error.
- `_APP_EXECUTOR_SECRET` must be byte-identical on both apps.
- These vars must be present in the **worker** processes, not only the API process. If your Fly app
  defines `[processes]` for `api`, `worker-builds`, `worker-functions`, Fly secrets apply to all
  processes — but a custom `env` block in `fly.toml` only applies where you declared it. Prefer
  secrets.

### Step 3 — Shared storage

The builds worker writes the source tarball to `/storage/builds` and the executor reads it back.
Both must see the same volume (or the same S3 bucket).

- Same machine/volume: mount the same Fly volume at `/storage` in both apps — **not possible across
  Fly apps**, so for a split deployment switch both to S3-compatible storage:

```bash
fly secrets set \
  _APP_STORAGE_DEVICE=s3 \
  _APP_STORAGE_S3_ACCESS_KEY=... \
  _APP_STORAGE_S3_SECRET=... \
  _APP_STORAGE_S3_REGION=... \
  _APP_STORAGE_S3_BUCKET=... \
  -a <appwrite-app>

fly secrets set \
  OPR_EXECUTOR_STORAGE_DEVICE=s3 \
  OPR_EXECUTOR_STORAGE_S3_ACCESS_KEY=... \
  OPR_EXECUTOR_STORAGE_S3_SECRET=... \
  OPR_EXECUTOR_STORAGE_S3_REGION=... \
  OPR_EXECUTOR_STORAGE_S3_BUCKET=... \
  -a adesua-executor
```

This is the most common second failure after the URL fix: build starts, then fails with
"source not found".

### Step 4 — Execution path

For invoking (not building) functions, also confirm on the Appwrite app:

```bash
_APP_FUNCTIONS_TIMEOUT=900
_APP_FUNCTIONS_BUILD_TIMEOUT=900
_APP_FUNCTIONS_SIZE_LIMIT=30000000
_APP_FUNCTIONS_CPUS=1
_APP_FUNCTIONS_MEMORY=1024
_APP_FUNCTIONS_RUNTIMES=node-18.0
_APP_DOMAIN=cloud.phoxtra.com
_APP_DOMAIN_FUNCTIONS=functions.cloud.phoxtra.com
```

`_APP_DOMAIN_FUNCTIONS` must resolve, otherwise function domains 404 even when builds succeed.

### Step 5 — Restart and redeploy

```bash
fly apps restart <appwrite-app>
fly apps restart adesua-executor
bun run scripts/deploy-all-functions.ts
```

## End-to-end validation

Run the validation script (checks executor reachability, builds one function, waits for
`status=ready`, then executes it):

```bash
bun run scripts/validate-appwrite-functions.ts
```

It is only "fixed" when that script prints `READY` **and** `EXECUTED` for `paystack-health`.

## Fallback already in place

Until the self-host executor is healthy, the app calls the managed Cloud functions first and only
falls back to Appwrite Functions (`src/lib/edgeFn.ts`). Payments therefore keep working: the live
Paystack secret sits in the Cloud function and verified healthy
(`{"configured":true,"valid":true,"mode":"live"}`). No Paystack key is needed in Appwrite.

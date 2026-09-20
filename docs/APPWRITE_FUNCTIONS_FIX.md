# Appwrite Functions — Recovery Runbook (rewritten from your working setup)

This replaces the earlier version. Every value below comes from the session where
your executor actually reached `Executor is ready.` and pulled a runtime image —
not from guesswork.

## What was wrong in my earlier document

| Earlier (wrong) | Correct (proven in your run) |
| --- | --- |
| `openruntimes/executor:0.25.4` | **`openruntimes/executor:0.29.0`** |
| Executor port `3000`, host `http://<ip>:3000/v1` | Executor port **`8082`**, host `http://<host>:8082/v1` |
| Executor joins `appwrite_runtimes` | Executor joins its **own** network (`executor_control`); it creates/uses `appwrite_runtimes` itself for function containers |
| No mention of container naming | `--name` **and** `--hostname` must both be `exc1` — the executor finds itself by hostname and dies with `Own container not found` otherwise |
| Nothing about image pre-pull | An empty `OPR_EXECUTOR_IMAGES=` line causes `Failed to pull image` — the line must be **deleted** |

---

## 0. Strategy — restore, don't rebuild

Your code is fine. The failures are server-side. So:

1. Restore `phoxtra-cloud` from the **known-good GitLab export** into a clean folder.
2. Bring the Appwrite container up (database first — see section 4).
3. Bring the executor up (section 2).
4. Point Appwrite at the executor (section 3).
5. Only then upload the function packages manually.

Do **not** delete the Appwrite project. Your accounts, data, careers, books and
institutions live in its database; deleting it loses them, and none of these
steps touch that data. Your existing self-host login keeps working throughout.

---

## 1. Executor host requirements

The executor needs a **real Docker daemon**. A plain Fly machine has none, which
is why the in-image executor path never worked. Use either:

- the Ubuntu/WSL Docker host you already used (fine for testing), or
- a small always-on Ubuntu 22.04/24.04 VPS with Docker (required for production,
  because Fly must reach it over the public internet).

Working directory on that host:

```bash
sudo mkdir -p /opt/appwrite-executor/storage/{builds,functions,sites}
sudo chown -R "$USER":"$USER" /opt/appwrite-executor
cd /opt/appwrite-executor
```

## 2. Executor environment and start command

`/opt/appwrite-executor/.env`:

```dotenv
OPR_EXECUTOR_SECRET=<generate with: openssl rand -hex 32>
OPR_EXECUTOR_ENV=production
OPR_EXECUTOR_RUNTIMES=node-18.0,node-20.0,php-8.3
OPR_EXECUTOR_NETWORK=appwrite_runtimes
OPR_EXECUTOR_INACTIVE_THRESHOLD=60
OPR_EXECUTOR_MAINTENANCE_INTERVAL=3600
OPR_EXECUTOR_STORAGE_DEVICE=local
OPR_EXECUTOR_LOGGING_CONFIG=
```

Two rules learned the hard way:

```bash
# there must be NO empty image list, or every start logs "Failed to pull image"
sed -i '/^OPR_EXECUTOR_IMAGES=/d' /opt/appwrite-executor/.env
# the misspelled key is silently ignored
sed -i 's/OPR_EXECUTOR_INACTIVE_TRESHOLD/OPR_EXECUTOR_INACTIVE_THRESHOLD/' /opt/appwrite-executor/.env
```

Create the executor's own control network (separate from the runtime network):

```bash
docker network create executor_control 2>/dev/null || true
```

Clean any stale endpoint from previous attempts:

```bash
docker rm -f exc1 appwrite-executor appwrite-executor-test 2>/dev/null || true
docker network disconnect -f appwrite_runtimes exc1 2>/dev/null || true
```

Start it (foreground first, to read the logs):

```bash
docker run --rm \
  --name exc1 --hostname exc1 \
  --network executor_control \
  --env-file /opt/appwrite-executor/.env \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /opt/appwrite-executor/storage/builds:/storage/builds \
  -v /opt/appwrite-executor/storage/functions:/storage/functions \
  -v /opt/appwrite-executor/storage/sites:/storage/sites \
  -v /tmp:/tmp \
  -e PORT=8082 -p 8082:8082 \
  openruntimes/executor:0.29.0
```

Success looks like:

```text
[Network] Network appwrite_runtimes already exists
[Maintenance] Started task on interval 3600 seconds.
Executor is ready.
[ImagePuller] Pulled 1/1 images.
```

Verify from a second terminal:

```bash
set -a; source /opt/appwrite-executor/.env; set +a
curl -i -H "Authorization: Bearer $OPR_EXECUTOR_SECRET" http://127.0.0.1:8082/v1/health
```

Then make it permanent — same command with `-d --restart unless-stopped`
instead of `--rm`.

### Failure-log table

| Log line | Cause | Fix |
| --- | --- | --- |
| `Own container not found` | `--name` and `--hostname` differ | set both to `exc1` |
| `endpoint with name exc1 already exists` | stale network endpoint | `docker network disconnect -f appwrite_runtimes exc1` |
| `Failed to pull image` (no name) | empty `OPR_EXECUTOR_IMAGES=` | delete that line |
| `URL rejected: No host part in the URL` | `_APP_EXECUTOR_HOST` unset/bare on Appwrite | section 3 |
| build starts then `Internal server error` in 1–5 s | Appwrite reaches the executor but they don't share build storage | section 3, storage note |

## 3. Point Appwrite at the executor

On the Fly app (or in the Appwrite container env):

```powershell
fly secrets set `
  "_APP_EXECUTOR_HOST=http://<executor-host>:8082/v1" `
  "_APP_EXECUTOR_SECRET=<same value as OPR_EXECUTOR_SECRET>" `
  "_APP_EXECUTOR_LOCAL=false" `
  -a phoxtra-cloud
```

Non-negotiables: the scheme (`http://` or `https://`) **and** the trailing `/v1`
must both be present, the port is `8082`, and the two secrets must match exactly.

**Storage:** Appwrite writes the uploaded function source and the executor reads
it back. On a single Docker host they share the bind mounts above. With Appwrite
on Fly and the executor on a VPS they are separate filesystems, so both sides
must use the same S3-compatible bucket (`_APP_STORAGE_DEVICE=s3` plus the S3
keys on Appwrite, `OPR_EXECUTOR_STORAGE_DEVICE=s3` plus the same keys on the
executor). Skipping this is what produces the 1-second `Internal server error`
builds.

## 4. The current blocker before any of this: the database

Your latest Fly logs show the container starting Redis, workers, Caddy and the
HTTP server correctly, then:

```text
Pool 'logs' is empty
Failed to connect to database
```

That is not the executor. The Appwrite app is missing its database connection
strings. Set them as Fly secrets (never in the Dockerfile or Git):

```powershell
fly secrets set `
  "_APP_CONNECTIONS_DATABASE=db_main=mariadb://appwrite:<password>@<db-host>:3306/appwrite" `
  "_APP_CONNECTIONS_DB_LOGS=logs=mariadb://appwrite:<password>@<db-host>:3306/appwrite" `
  "_APP_DB_PASS=<password>" `
  -a phoxtra-cloud
fly machine restart <machine-id> -a phoxtra-cloud
```

Then confirm:

```powershell
curl -I https://cloud.phoxtra.com/
curl -I https://cloud.phoxtra.com/v1/health
```

`/` must redirect to `/console/` and `/v1/health` must answer from Appwrite,
not Caddy.

## 5. Domain values (cause of "Invalid `domain` param")

These must be bare hostnames — no scheme, no port — and the console/API ones
must not be blank:

```dotenv
_APP_DOMAIN=cloud.phoxtra.com
_APP_DOMAIN_TARGET=cloud.phoxtra.com
_APP_DOMAIN_TARGET_CNAME=cloud.phoxtra.com
_APP_DOMAIN_CONSOLE=cloud.phoxtra.com
_APP_DOMAIN_API=cloud.phoxtra.com
_APP_CONSOLE_HOSTNAMES=cloud.phoxtra.com,localhost,127.0.0.1
```

Leave `_APP_DOMAIN_FUNCTIONS` unset — Adesua calls functions through the API on
`cloud.phoxtra.com`, so no `functions.` subdomain is needed.

## 6. Validate before migrating anything

```bash
bun run scripts/validate-appwrite-functions.ts
```

It prints `PIPELINE HEALTHY` only when a function truly builds **and** executes.
Anything else prints the real build log. Do not start the manual function
uploads until you see that line.

## 7. Then migrate the functions manually

Follow `docs/MANUAL_APPWRITE_FUNCTION_DEPLOYMENT.md` with the packages in
`adesua-appwrite-functions.zip`: create the function, upload the `.tar.gz`,
set variables only for the ones that need an API key, activate, execute.

Until the pipeline is healthy, Adesua keeps using the Cloud functions
automatically, so checkout, publishing and approvals stay up.

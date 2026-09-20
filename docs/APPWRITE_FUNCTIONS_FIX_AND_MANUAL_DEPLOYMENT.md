# Appwrite Functions — Complete Manual Runbook

This single document contains:

1. How to fix the Appwrite executor / function build pipeline on your Fly.io setup.
2. How to manually migrate every Adesua function into your self-hosted Appwrite once the pipeline is healthy.

Everything below is based on the actual values measured from your live server (`cloud.phoxtra.com`, Appwrite `1.9.6`, executor image `openruntimes/executor:0.29.0`, executor port `8082`).

---

## PART A — FIX THE EXECUTOR / BUILD PIPELINE

### What was wrong in my earlier document

| Earlier (wrong) | Correct (proven in your run) |
| --- | --- |
| `openruntimes/executor:0.25.4` | **`openruntimes/executor:0.29.0`** |
| Executor port `3000`, host `http://<ip>:3000/v1` | Executor port **`8082`**, host `http://<host>:8082/v1` |
| Executor joins `appwrite_runtimes` | Executor joins its **own** network (`executor_control`); it creates/uses `appwrite_runtimes` itself for function containers |
| No mention of container naming | `--name` **and** `--hostname` must both be `exc1` — the executor finds itself by hostname and dies with `Own container not found` otherwise |
| Nothing about image pre-pull | An empty `OPR_EXECUTOR_IMAGES=` line causes `Failed to pull image` — the line must be **deleted** |

---

### A.0 Strategy — restore, don't rebuild

Your code is fine. The failures are server-side. So:

1. Restore `phoxtra-cloud` from the **known-good GitLab export** into a clean folder.
2. Bring the Appwrite container up (database first — see section A.4).
3. Bring the executor up (section A.2).
4. Point Appwrite at the executor (section A.3).
5. Only then upload the function packages manually (Part B).

Do **not** delete the Appwrite project. Your accounts, data, careers, books and institutions live in its database; deleting it loses them, and none of these steps touch that data. Your existing self-host login keeps working throughout.

---

### A.1 Executor host requirements

The executor needs a **real Docker daemon**. A plain Fly machine has none, which is why the in-image executor path never worked. Use either:

- the Ubuntu/WSL Docker host you already used (fine for testing), or
- a small always-on Ubuntu 22.04/24.04 VPS with Docker (required for production, because Fly must reach it over the public internet).

Working directory on that host:

```bash
sudo mkdir -p /opt/appwrite-executor/storage/{builds,functions,sites}
sudo chown -R "$USER":"$USER" /opt/appwrite-executor
cd /opt/appwrite-executor
```

---

### A.2 Executor environment and start command

Create `/opt/appwrite-executor/.env`:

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

Start it in the foreground first, so you can read the logs:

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

Then make it permanent — same command with `-d --restart unless-stopped` instead of `--rm`.

#### Failure-log table

| Log line | Cause | Fix |
| --- | --- | --- |
| `Own container not found` | `--name` and `--hostname` differ | set both to `exc1` |
| `endpoint with name exc1 already exists` | stale network endpoint | `docker network disconnect -f appwrite_runtimes exc1` |
| `Failed to pull image` (no name) | empty `OPR_EXECUTOR_IMAGES=` | delete that line |
| `URL rejected: No host part in the URL` | `_APP_EXECUTOR_HOST` unset/bare on Appwrite | section A.3 |
| build starts then `Internal server error` in 1–5 s | Appwrite reaches the executor but they don't share build storage | section A.3 storage note |

---

### A.3 Point Appwrite at the executor

On the Fly app (or in the Appwrite container env):

```powershell
fly secrets set `
  "_APP_EXECUTOR_HOST=http://<executor-host>:8082/v1" `
  "_APP_EXECUTOR_SECRET=<same value as OPR_EXECUTOR_SECRET>" `
  "_APP_EXECUTOR_LOCAL=false" `
  -a phoxtra-cloud
```

Non-negotiables: the scheme (`http://` or `https://`) **and** the trailing `/v1` must both be present, the port is `8082`, and the two secrets must match exactly.

**Storage:** Appwrite writes the uploaded function source and the executor reads it back. On a single Docker host they share the bind mounts above. With Appwrite on Fly and the executor on a VPS they are separate filesystems, so both sides must use the same S3-compatible bucket (`_APP_STORAGE_DEVICE=s3` plus the S3 keys on Appwrite, `OPR_EXECUTOR_STORAGE_DEVICE=s3` plus the same keys on the executor). Skipping this is what produces the 1-second `Internal server error` builds.

---

### A.4 The current blocker before any of this: the database

Your latest Fly logs show the container starting Redis, workers, Caddy and the HTTP server correctly, then:

```text
Pool 'logs' is empty
Failed to connect to database
```

That is not the executor. The Appwrite app is missing its database connection strings. Set them as Fly secrets (never in the Dockerfile or Git):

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

`/` must redirect to `/console/` and `/v1/health` must answer from Appwrite, not Caddy.

---

### A.5 Domain values (cause of "Invalid `domain` param")

These must be bare hostnames — no scheme, no port — and the console/API ones must not be blank:

```dotenv
_APP_DOMAIN=cloud.phoxtra.com
_APP_DOMAIN_TARGET=cloud.phoxtra.com
_APP_DOMAIN_TARGET_CNAME=cloud.phoxtra.com
_APP_DOMAIN_CONSOLE=cloud.phoxtra.com
_APP_DOMAIN_API=cloud.phoxtra.com
_APP_CONSOLE_HOSTNAMES=cloud.phoxtra.com,localhost,127.0.0.1
```

Leave `_APP_DOMAIN_FUNCTIONS` unset — Adesua calls functions through the API on `cloud.phoxtra.com`, so no `functions.` subdomain is needed.

---

### A.6 Validate before migrating anything

```bash
bun run scripts/validate-appwrite-functions.ts
```

It prints `PIPELINE HEALTHY` only when a function truly builds **and** executes. Anything else prints the real build log. Do not start the manual function uploads until you see that line.

---

## PART B — MANUALLY MIGRATE THE FUNCTIONS

Once the pipeline prints `PIPELINE HEALTHY`, migrate the functions manually through the Appwrite Console.

---

### B.0 What you need before you start

1. Appwrite Console access for `https://cloud.phoxtra.com/console`.
2. Your Appwrite project ID: `adesua`.
3. An API key with these scopes (create/update in Console → API Keys):
   - `functions.read`, `functions.write`
   - `deployments.read`, `deployments.write`
   - `users.read`, `users.write`
   - `teams.read`, `teams.write` (only if functions manage teams)
   - `public` (optional but useful; the build/runtime list needs it)
4. The function packages downloaded from this project (`*.tar.gz` files inside the downloaded transport archive).

---

### B.1 How functions with and without API keys differ

| Function needs API key? | What you do |
| --- | --- |
| **Yes** (e.g. Paystack, AI, external email) | Create the function, upload the code, then add the secret as an **Environment Variable** inside Appwrite Console. |
| **No** (e.g. admin-data, approve-user, reset-pin) | Create the function, upload the code, done. No extra secrets required. |

Functions that need **no external API** still need Appwrite connection details so they can read/write your database. Those are passed automatically by Appwrite at runtime:

- `APPWRITE_FUNCTION_API_ENDPOINT` → `https://cloud.phoxtra.com/v1`
- `APPWRITE_FUNCTION_API_KEY` → API key you assign to the function
- `APPWRITE_FUNCTION_PROJECT_ID` → `adesua`
- `APPWRITE_FUNCTION_ID` → the function's ID

So even "no API key" functions need an API key **scoped to Appwrite itself** — but that is one shared key you create once, not a Paystack/AI key.

---

### B.2 Download and unpack the function packages

1. Download `adesua-appwrite-functions-tar.zip` from the project's Files area. This zip is only a transport container.
2. Extract it. You will see one **`.tar.gz`** per function, for example:
   - `admin-data.tar.gz`
   - `sikasem-checkout.tar.gz`
   - `dipa-chat.tar.gz`
   - etc.

Appwrite Console's **Manual** deployment accepts `.tar.gz`, not `.zip`. Upload each `.tar.gz` individually.

Each `.tar.gz` contains only what Appwrite needs:

```
package.json
src/main.js
```

---

### B.3 Create the function in Appwrite Console

1. Go to `https://cloud.phoxtra.com/console`.
2. Select project `adesua`.
3. Open **Functions** in the left menu.
4. Click **Create Function**.
5. Fill in:
   - **Function ID**: use the exact folder name from the table in section B.6 (e.g. `admin-data`).
   - **Name**: same value is fine (e.g. `admin-data`).
   - **Runtime**: `node-18.0`.
   - **Entrypoint**: leave blank or enter `src/main.js`.
   - **Timeout**: `900` seconds.
   - **Execute permissions**: choose **Any** (the app calls these from the browser).
6. Click **Create**.

---

### B.4 Upload the code package

1. Open the function you just created.
2. Click the **Deploy** tab.
3. Click **Create Deployment**.
4. Choose **Manual**.
5. Click the file picker and select the matching `.tar.gz` file you downloaded.
   - Example: for function `admin-data`, upload `admin-data.tar.gz`.
6. Set **Entrypoint** to `src/main.js` if it is not already set.
7. Click **Create**.

Appwrite will show the build status. If the build fails, read the build log and match it to the failure table in section A.2.

---

### B.5 Set environment variables (only for functions that need them)

After the deployment is created (it can still be building), open the function and go to the **Variables** tab.

Add variables only for the functions listed below. Functions **not** in this table need no extra variables.

| Function ID | Variables to add | Why |
| --- | --- | --- |
| `sikasem-checkout` | `PAYSTACK_SECRET_KEY` = your live/test Paystack secret key | Calls Paystack to initialize/verify payments |
| `paystack-webhook` | `PAYSTACK_SECRET_KEY` = your live/test Paystack secret key | Validates Paystack webhook signatures |
| `paystack-health` | `PAYSTACK_SECRET_KEY` = your live/test Paystack secret key | Checks Paystack key validity |
| `dipa-chat` | `LOVABLE_API_KEY` = your Lovable API key, or `GEMINI_API_KEY` = your Gemini key | AI chat completions |
| `dipa-structure` | `LOVABLE_API_KEY` or `GEMINI_API_KEY` | AI content structuring |
| `admin-notify` | `LOVABLE_API_KEY` or `GEMINI_API_KEY` | AI-assisted notifications |
| `admin-publish` | `LOVABLE_API_KEY` or `GEMINI_API_KEY` | AI-assisted publishing |
| `broadcast-announcement` | none (uses Appwrite only) | Sends announcements |
| `migrate-to-appwrite` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_DATABASE_ID`, `APPWRITE_API_KEY` | Copies legacy Supabase data |

For **all other functions**, no variables are required beyond the default Appwrite runtime variables.

#### How to add a variable

1. In the function's **Variables** tab, click **Create Variable**.
2. **Key**: exact name from the table (case-sensitive).
3. **Value**: the secret or value.
4. Click **Create**.
5. **Important:** after changing variables, create a **new deployment** (or click **Redeploy**) so the running function picks them up.

---

### B.6 Full list of functions to deploy

Deploy them in this order. Functions earlier in the list are needed by functions later.

| # | Function ID | Package file | Needs API key? | Notes |
| --- | --- | --- | --- | --- |
| 1 | `admin-data` | `admin-data.tar.gz` | No | Reads/writes admin data |
| 2 | `admin-notify` | `admin-notify.tar.gz` | Optional AI | Notifications |
| 3 | `admin-publish` | `admin-publish.tar.gz` | Optional AI | Publishes learning materials |
| 4 | `admin-storage` | `admin-storage.tar.gz` | No | Storage helpers |
| 5 | `approve-user` | `approve-user.tar.gz` | No | Approves/rejects learners |
| 6 | `appwrite-admin` | `appwrite-admin.tar.gz` | No | Admin helpers |
| 7 | `broadcast-announcement` | `broadcast-announcement.tar.gz` | No | Announcements |
| 8 | `dipa-chat` | `dipa-chat.tar.gz` | Optional AI | Dipa AI chat |
| 9 | `dipa-structure` | `dipa-structure.tar.gz` | Optional AI | Dipa content structuring |
| 10 | `institution-admin` | `institution-admin.tar.gz` | No | Institution portal |
| 11 | `migrate-to-appwrite` | `migrate-to-appwrite.tar.gz` | Supabase service role + Appwrite key | One-shot migration helper |
| 12 | `paystack-health` | `paystack-health.tar.gz` | Paystack secret | Health check |
| 13 | `paystack-webhook` | `paystack-webhook.tar.gz` | Paystack secret | Webhook receiver |
| 14 | `referral-admin` | `referral-admin.tar.gz` | No | Referral management |
| 15 | `referral-api` | `referral-api.tar.gz` | No | Referral lookup/creation |
| 16 | `reset-pin` | `reset-pin.tar.gz` | No | PIN reset flow |
| 17 | `sikasem-checkout` | `sikasem-checkout.tar.gz` | Paystack secret | Main checkout function |
| 18 | `subscription-manage` | `subscription-manage.tar.gz` | No | Subscription lifecycle |

---

### B.7 Activate the function

1. After the build shows **Ready**, go to the function's **Overview** tab.
2. Under **Active Deployment**, select the latest successful deployment.
3. Click **Activate** if it is not already active.
4. The function is now callable from the app.

---

### B.8 Test a function after deploying

1. In Appwrite Console, open the function.
2. Go to the **Execute** tab.
3. Click **Execute Now**.
4. Leave the body empty or enter `{}` for functions that do not need input.
5. Check the **Logs** tab for output.

A successful execution means the function is live. If you see errors about missing environment variables, go back to section B.5.

---

### B.9 Tell the frontend to use Appwrite functions

The app currently falls back to Cloud functions if Appwrite functions fail. Once all Appwrite functions are deployed and tested, open `src/lib/edgeFn.ts` and make sure `appwrite.functions.createExecution` is tried **before** the Cloud fallback, or remove the Cloud fallback entirely.

For now, leave the fallback in place until every function is verified.

---

## PART C — COMMON PROBLEMS AND WHAT TO SEND ME

### C.1 Common problems

| Symptom | Cause | Fix |
| --- | --- | --- |
| Build status `failed` in 1 second, log says "No host part in the URL" | `_APP_EXECUTOR_HOST` is empty or missing `http://` | section A.3 |
| Build runs then says "source not found" | Appwrite worker and executor do not share storage | section A.3 storage note |
| Execution says "Unauthorized" | `_APP_EXECUTOR_SECRET` does not match `OPR_EXECUTOR_SECRET` | section A.3 |
| Function executes but returns "API key missing" | Environment variable not set or deployment not reloaded | section B.5 |
| Function executes but returns "Please sign in" | Execute permissions not set to **Any** | Edit function → Settings → Execute Access → Any |

### C.2 What to send me if a function still fails

1. The exact function ID.
2. The full build log (copy-paste from Console → Functions → [function] → Build log).
3. The full execution log (Console → Functions → [function] → Logs → latest entry).
4. What step you were on when it failed.

---

## Summary checklist

- [ ] Database connection secrets set on Fly and Appwrite health endpoint answers.
- [ ] Executor `.env` created, no empty `OPR_EXECUTOR_IMAGES=` line, `--name exc1 --hostname exc1`.
- [ ] Executor health returns 200 with `Executor is ready.`
- [ ] Fly secrets `_APP_EXECUTOR_HOST` and `_APP_EXECUTOR_SECRET` set; Appwrite restarted.
- [ ] `bun run scripts/validate-appwrite-functions.ts` prints `PIPELINE HEALTHY`.
- [ ] Extracted `adesua-appwrite-functions-tar.zip` and have the individual `.tar.gz` files ready.
- [ ] Created all 18 functions in Appwrite Console with runtime `node-18.0` and execute access `Any`.
- [ ] Uploaded matching `.tar.gz` to each function.
- [ ] Added environment variables only to the functions in section B.5.
- [ ] Activated each successful deployment.
- [ ] Tested at least `sikasem-checkout` and `admin-publish` with **Execute Now**.

Until the pipeline is healthy, Adesua keeps using the working Cloud functions automatically, so checkout, publishing and approvals stay up.

---

## Part D — Keeping the executor alive (don't run it on your laptop)

**The rule:** the executor must live on a machine that is always on and always connected — not on your personal computer.

### If the executor runs in Docker Desktop on your PC

- Closing Docker Desktop, sleeping the laptop, shutting down, or losing internet = **all function builds and executions stop immediately**.
- Your Appwrite server on Fly.io stays up and the website still loads, but every function call (checkout, publishing, approvals, Dipa) fails until the executor is back.
- Docker Desktop auto-start helps for reboots but does nothing for sleep, shutdown, or hardware failure.

### The fix: move the executor to an always-on machine

1. **Rent a small VPS** (Hetzner, Contabo, DigitalOcean — ~$5/month, 2 vCPU / 4 GB RAM / Ubuntu 22.04+). This is what Section 2 "Option A" assumes.
2. **Install Docker on it:**
   ```bash
   curl -fsSL https://get.docker.com | sh
   systemctl enable --now docker
   ```
   `systemctl enable` means Docker starts automatically every time the machine boots — no manual action needed.
3. **Start the executor with a restart policy** (notice `-d --restart unless-stopped`):
   ```bash
   docker run -d --restart unless-stopped \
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
   `--restart unless-stopped` means: if the executor crashes or the VPS reboots, it comes back by itself.
4. **Point Fly at the VPS** (Section 3): `_APP_EXECUTOR_HOST=http://<VPS-IP>:8082/v1`.
5. **Back up two things from the VPS** so a broken machine costs you minutes, not days:
   - `/opt/appwrite-executor/.env` (contains `OPR_EXECUTOR_SECRET`)
   - A note of the exact `docker run` command above
   - The function source code is already safe — it's in your GitLab export and the `.tar.gz` packages.

### If the VPS ever dies or is replaced

1. Provision a new Ubuntu VPS, install Docker (step 2 above).
2. Copy back `/opt/appwrite-executor/.env`, run the same `docker run` command (step 3).
3. Update the IP in Fly secrets: `fly secrets set _APP_EXECUTOR_HOST=http://<new-IP>:8082/v1 -a <your-appwrite-app>`.
4. Run `bun run scripts/validate-appwrite-functions.ts` — wait for `PIPELINE HEALTHY`.

No data is lost: user accounts, content and function code all live in Appwrite/GitLab, not in the executor. The executor is just the build-and-run engine and is fully replaceable.

### Optional safety net

While you set up the VPS, the app already falls back to the working Cloud functions automatically, so checkout and publishing keep working even if the self-host executor is down. You can take your time.

---

## Part E — Run the executor on Fly.io (no second provider, replaces Part D Option A)

Yes — the executor can run as a second app inside your existing Fly.io account, built from a Dockerfile in your repo. Everything stays on your one Fly bill (a small machine, a few dollars a month). The files are ready in this repo under `deploy/executor/` (copy that folder into your GitLab repo if you prefer to deploy from there):

- `deploy/executor/Dockerfile` — starts a real Docker daemon inside the Fly machine, then launches the executor
- `deploy/executor/start.sh` — startup script (daemon first, then the executor as the main process, so Fly auto-restarts it on any crash)
- `deploy/executor/fly.toml` — machine size and persistent volumes

### Why this works

A Fly machine is a real virtual machine, not a plain container — so Docker can run inside it. The executor gets its Docker daemon from the machine itself, and the machine never sleeps, closes, or breaks like a laptop. If anything crashes, Fly restarts the machine and `start.sh` brings the executor back automatically.

### Setup (PowerShell)

1. Edit `deploy/executor/fly.toml`: set `primary_region` to the **same region as your Appwrite app** (find it with `fly status -a <your-appwrite-app>`).
2. From the `deploy/executor` folder:
   ```powershell
   fly apps create adesua-executor
   fly secrets set OPR_EXECUTOR_SECRET=<the same hex secret from Part A> -a adesua-executor
   fly deploy
   ```
3. Point your Appwrite app at it over Fly's private network (both apps are in your Fly org, so this address only works between them — nothing public):
   ```powershell
   fly secrets set `
     _APP_EXECUTOR_HOST=http://adesua-executor.internal:8082/v1 `
     _APP_EXECUTOR_SECRET=<same secret> `
     _APP_EXECUTOR_LOCAL=false `
     -a <your-appwrite-app>
   ```
   Note the required `http://` prefix and `/v1` suffix.
4. Validate (Section 6): `bun run scripts/validate-appwrite-functions.ts` — wait for `PIPELINE HEALTHY`.

### If the executor machine ever dies or needs replacing

1. `fly apps destroy adesua-executor`, then repeat steps 1–3 above with the same secret.
2. Nothing is lost — accounts, content and function code live in Appwrite/GitLab, not in the executor.

### About "Docker was off yesterday and it worked"

If builds ran while Docker Desktop was closed, the executor was never on your laptop — it was running somewhere else already (possibly an earlier Fly setup from your GitLab template). Either way, this Part E makes the setup explicit, repeatable, and independent of any personal computer.

### If the Fly machine refuses to start Docker

Rare, but if `fly logs -a adesua-executor` shows `dockerd` permission errors, Fly has restricted nested Docker on your machine type — then fall back to the small VPS in Part D. Everything else in this guide is unchanged.

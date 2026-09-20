# Manual Appwrite Function Deployment Guide

This guide shows how to deploy each Adesua server function to your self-hosted Appwrite (`https://cloud.phoxtra.com/v1`, project `adesua`) **without using the automatic deployer**. You can do everything through the Appwrite Console web UI.

---

## What you need before you start

1. Appwrite Console access for `https://cloud.phoxtra.com/v1`.
2. Your Appwrite project ID: `adesua`.
3. An API key with these scopes (create/update in Console → API Keys):
   - `functions.read`, `functions.write`
   - `deployments.read`, `deployments.write`
   - `users.read`, `users.write`
   - `teams.read`, `teams.write` (only if functions manage teams)
   - `public` (optional but useful; the build/runtime list needs it)
4. The function packages downloaded from this project (`*.tar.gz` files).

**Important:** Functions will not build until the Fly.io executor problem is fixed first (`docs/APPWRITE_FUNCTIONS_FIX.md`). Fix that, then return here.

---

## How functions with and without API keys differ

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

## Step 1: Download the function packages

Each function is already packed as a `.tar.gz` containing only what Appwrite needs:

```
package.json
src/main.js
```

Download these files from the project's Files area. You will upload each one individually.

---

## Step 2: Create the function in Appwrite Console

1. Go to `https://cloud.phoxtra.com/console`.
2. Select project `adesua`.
3. Open **Functions** in the left menu.
4. Click **Create Function**.
5. Fill in:
   - **Function ID**: use the exact folder name from the table below (e.g. `admin-data`).
   - **Name**: same value is fine (e.g. `admin-data`).
   - **Runtime**: `node-18.0`.
   - **Entrypoint**: leave blank or enter `src/main.js`.
   - **Timeout**: `900` seconds.
   - **Execute permissions**: choose **Any** (the app calls these from the browser).
6. Click **Create**.

---

## Step 3: Upload the code package

1. Open the function you just created.
2. Click the **Deploy** tab.
3. Click **Create Deployment**.
4. Choose **Manual**.
5. Click the file picker and select the matching `.tar.gz` file you downloaded.
   - Example: for function `admin-data`, upload `admin-data.tar.gz`.
6. Set **Entrypoint** to `src/main.js` if it is not already set.
7. Click **Create**.

Appwrite will show the build status. If the build fails, read the build log and match it to the failure table in `docs/APPWRITE_FUNCTIONS_FIX.md`.

---

## Step 4: Set environment variables (only for functions that need them)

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

### How to add a variable

1. In the function's **Variables** tab, click **Create Variable**.
2. **Key**: exact name from the table (case-sensitive).
3. **Value**: the secret or value.
4. Click **Create**.
5. **Important:** after changing variables, create a **new deployment** (or click **Redeploy**) so the running function picks them up.

---

## Step 5: Activate the function

1. After the build shows **Ready**, go to the function's **Overview** tab.
2. Under **Active Deployment**, select the latest successful deployment.
3. Click **Activate** if it is not already active.
4. The function is now callable from the app.

---

## Full list of functions to deploy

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

## Step 6: Test a function after deploying

1. In Appwrite Console, open the function.
2. Go to the **Execute** tab.
3. Click **Execute Now**.
4. Leave the body empty or enter `{}` for functions that do not need input.
5. Check the **Logs** tab for output.

A successful execution means the function is live. If you see errors about missing environment variables, go back to Step 4.

---

## Step 7: Tell the frontend to use Appwrite functions

The app currently falls back to Cloud functions if Appwrite functions fail. Once all Appwrite functions are deployed and tested, open `src/lib/edgeFn.ts` and make sure `appwrite.functions.createExecution` is tried **before** the Cloud fallback, or remove the Cloud fallback entirely.

For now, leave the fallback in place until every function is verified.

---

## Common problems and fixes

| Symptom | Cause | Fix |
| --- | --- | --- |
| Build status `failed` in 1 second, log says "No host part in the URL" | `_APP_EXECUTOR_HOST` is empty or missing `http://` | Follow `docs/APPWRITE_FUNCTIONS_FIX.md` §4 |
| Build runs then says "source not found" | Appwrite worker and executor do not share storage | Follow `docs/APPWRITE_FUNCTIONS_FIX.md` §5 |
| Execution says "Unauthorized" | `_APP_EXECUTOR_SECRET` does not match `OPR_EXECUTOR_SECRET` | Follow `docs/APPWRITE_FUNCTIONS_FIX.md` §4 |
| Function executes but returns "API key missing" | Environment variable not set or deployment not reloaded | Add variable, then redeploy |
| Function executes but returns "Please sign in" | Execute permissions not set to **Any** | Edit function → Settings → Execute Access → Any |

---

## What to send me if a function still fails

1. The exact function ID.
2. The full build log (copy-paste from Console → Functions → [function] → Build log).
3. The full execution log (Console → Functions → [function] → Logs → latest entry).
4. What step you were on when it failed.

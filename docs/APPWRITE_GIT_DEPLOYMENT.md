# Automatic function deployment from GitHub (Appwrite self-host)

Once this is set up, every push to `main` rebuilds and re-activates your functions.
No more `.tar.gz` uploads.

## Before you start

The build pipeline (executor) must be working. Run:

```powershell
bun run scripts/validate-appwrite-functions.ts
```

It must print `PIPELINE HEALTHY`. Git deployment uses the exact same build
pipeline as a manual upload, so if the executor is broken, Git builds fail the
same way.

## One-time: authorise GitHub

1. Appwrite Console -> project **adesua** -> **Functions**
2. Open any function -> **Settings** -> **Git**
3. Click **Connect Git repository** -> **GitHub** -> authorise the Appwrite GitHub App
4. Choose the repository holding this project, then choose branch **main**

You only do this once. Every other function reuses the same installation.

## Per function settings

For each function: Settings -> Git -> select repo + branch `main`, then set:

| Function | Root directory | Entrypoint |
| --- | --- | --- |
| Admin Data | `functions/admin-data` | `src/main.js` |
| Admin Notify | `functions/admin-notify` | `src/main.js` |
| Admin Publish | `functions/admin-publish` | `src/main.js` |
| Admin Storage | `functions/admin-storage` | `src/main.js` |
| Approve User | `functions/approve-user` | `src/main.js` |
| Appwrite Admin | `functions/appwrite-admin` | `src/main.js` |
| Broadcast Announcement | `functions/broadcast-announcement` | `src/main.js` |
| Dipa Chat | `functions/dipa-chat` | `src/main.js` |
| Dipa Structure | `functions/dipa-structure` | `src/main.js` |
| Institution Admin | `functions/institution-admin` | `src/main.js` |
| Paystack Health | `functions/paystack-health` | `src/main.js` |
| Paystack Webhook | `functions/paystack-webhook` | `src/main.js` |
| Referral Admin | `functions/referral-admin` | `src/main.js` |
| Referral API | `functions/referral-api` | `src/main.js` |
| Reset PIN | `functions/reset-pin` | `src/main.js` |
| Sikasem Checkout | `functions/sikasem-checkout` | `src/main.js` |
| Subscription Manage | `functions/subscription-manage` | `src/main.js` |

Runtime: **Node.js 18.0**. Build command: leave empty (or `npm install`).
Execute access: **Any**.

## Variables (Git does not carry these)

Set these in each function's **Settings -> Variables**:

Every function:

```
APPWRITE_ENDPOINT   = https://cloud.phoxtra.com/v1
APPWRITE_PROJECT_ID = adesua
APPWRITE_DATABASE_ID= adesua-db
APPWRITE_API_KEY    = <your server API key>
```

Additionally:

- Sikasem Checkout, Paystack Webhook, Paystack Health, Subscription Manage:
  `PAYSTACK_SECRET_KEY = <your live Paystack secret key>`
- Dipa Chat, Dipa Structure: `LOVABLE_API_KEY = <your Lovable API key>`

## Checking it worked

Push any change, then in the Console open the function -> **Deployments**.
A new deployment appears with status **ready** and is activated automatically.
If it says **failed**, open the build logs — that is a pipeline problem, not a
code problem; see `APPWRITE_FUNCTIONS_FIX_AND_MANUAL_DEPLOYMENT.md` Part A.

## Note on the Console templates

Do not use the Console's "create function from a template" button on this
repository. It pushes a starter template that overwrites `package.json`,
`.gitignore` and `README.md`. Always create the function **empty**, then
connect Git.

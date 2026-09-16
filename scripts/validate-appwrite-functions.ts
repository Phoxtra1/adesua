/**
 * End-to-end validation of the Appwrite self-host Function pipeline.
 *
 * Checks, in order:
 *  1. API reachable + version
 *  2. build/function queues drained
 *  3. creates a fresh deployment for a probe function
 *  4. polls until the build is `ready` (or prints the real build log on failure)
 *  5. executes the function and prints the response
 *
 * Usage: bun run scripts/validate-appwrite-functions.ts [functionId]
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const envPath = path.resolve(__dirname, '../.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!process.env[k]) process.env[k] = v;
  }
}
loadEnv();

const ENDPOINT = process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
const PROJECT = process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
const API_KEY = process.env.VITE_APPWRITE_API_KEY || '';
const FN = process.argv[2] || 'paystack-health';

const H = {
  'X-Appwrite-Project': PROJECT,
  'X-Appwrite-Key': API_KEY,
};

async function api(p: string, init: RequestInit = {}) {
  const res = await fetch(`${ENDPOINT}${p}`, { ...init, headers: { ...H, ...(init.headers ?? {}) } });
  const text = await res.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { ok: res.ok, status: res.status, body };
}

async function main() {
  console.log(`[validate] endpoint=${ENDPOINT} project=${PROJECT} function=${FN}`);

  const version = await (await fetch(`${ENDPOINT}/health/version`)).text();
  console.log(`[1/5] version: ${version}`);

  for (const q of ['queue/builds', 'queue/functions', 'storage/local']) {
    const r = await api(`/health/${q}`);
    console.log(`[2/5] ${q}: ${JSON.stringify(r.body)}`);
  }

  const dir = path.resolve(__dirname, `../functions/${FN}`);
  if (!fs.existsSync(dir)) throw new Error(`missing function source: ${dir}`);
  const scratch = path.resolve(__dirname, '../scratch');
  fs.mkdirSync(scratch, { recursive: true });
  const tar = path.resolve(scratch, `${FN}-validate.tar.gz`);
  if (fs.existsSync(tar)) fs.unlinkSync(tar);
  execSync(`tar -czf "${tar}" -C "${dir}" package.json src`, { stdio: 'inherit' });

  const form = new FormData();
  form.append('activate', 'true');
  form.append('entrypoint', 'src/main.js');
  form.append('code', new Blob([fs.readFileSync(tar)]), 'code.tar.gz');

  const created = await api(`/functions/${FN}/deployments`, { method: 'POST', body: form as any });
  if (!created.ok) {
    console.error(`[3/5] FAILED to create deployment (${created.status}):`, created.body);
    process.exit(1);
  }
  const depId = created.body.$id;
  console.log(`[3/5] deployment created: ${depId}`);

  let status = created.body.status;
  const started = Date.now();
  while (['waiting', 'processing', 'building'].includes(status) && Date.now() - started < 300_000) {
    await new Promise((r) => setTimeout(r, 4000));
    const d = await api(`/functions/${FN}/deployments/${depId}`);
    status = d.body?.status;
    process.stdout.write(`\r[4/5] build status: ${status}   `);
    if (status === 'failed') {
      console.log('\n[4/5] BUILD FAILED — logs follow:\n');
      console.log(d.body?.buildLogs || '(no logs)');
      process.exit(1);
    }
  }
  console.log(`\n[4/5] READY (${status})`);
  if (status !== 'ready') process.exit(1);

  const exec = await api(`/functions/${FN}/executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: JSON.stringify({}), async: false, path: '/', method: 'POST' }),
  });
  if (!exec.ok) {
    console.error('[5/5] EXECUTION REQUEST FAILED:', exec.status, exec.body);
    process.exit(1);
  }
  console.log(`[5/5] EXECUTED status=${exec.body.status} code=${exec.body.responseStatusCode}`);
  console.log('response:', String(exec.body.responseBody || '').slice(0, 500));
  console.log('errors:', String(exec.body.errors || '').slice(0, 500));
  if (exec.body.status !== 'completed') process.exit(1);
  console.log('\n[validate] PIPELINE HEALTHY');
}

main().catch((e) => {
  console.error('[validate] fatal:', e?.message || e);
  process.exit(1);
});

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client, Functions } from 'node-appwrite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadEnv() {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) process.env[key] = val;
      }
    }
  }
}
loadEnv();

const ENDPOINT = process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
const PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
const API_KEY = process.env.VITE_APPWRITE_API_KEY || '';

async function main() {
  console.log(`[Diagnostic] Connecting to ${ENDPOINT} (Project: ${PROJECT_ID})...`);

  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);

  try {
    const fn = await functions.get('sikasem-checkout');
    console.log('\n--- Function Details ---');
    console.log(JSON.stringify(fn, null, 2));

    const deployments = await functions.listDeployments('sikasem-checkout');
    console.log(`\n--- Deployments List (Total: ${deployments.total}) ---`);
    for (const dep of deployments.deployments) {
      console.log(`Deployment ID: ${dep.$id}`);
      console.log(`Status: ${dep.status}`);
      console.log(`Entrypoint: ${dep.entrypoint}`);
      console.log(`Created At: ${dep.$createdAt}`);
      console.log(`Build Time: ${dep.buildTime}s`);
      console.log(`Build Log:\n${dep.buildLogs || '(empty)'}`);
      console.log('--------------------------------------------------');
    }

    const executions = await functions.listExecutions('sikasem-checkout');
    console.log(`\n--- Executions List (Total: ${executions.total}) ---`);
    for (const exec of executions.executions.slice(0, 5)) {
      console.log(`Execution ID: ${exec.$id}`);
      console.log(`Status: ${exec.status}`);
      console.log(`Response Status Code: ${exec.responseStatusCode}`);
      console.log(`Response Body:\n${exec.responseBody}`);
      console.log(`Logs:\n${exec.logs}`);
      console.log(`Errors:\n${exec.errors}`);
      console.log('--------------------------------------------------');
    }

  } catch (err: any) {
    console.error('Diagnostic error:', err);
  }
}

main();

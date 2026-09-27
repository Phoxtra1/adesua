const fs = require('fs');
const path = require('path');
const { Client, Functions } = require('node-appwrite');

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
  console.log(`Checking functions on Appwrite server (${ENDPOINT})...`);
  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);
  try {
    const res = await functions.list();
    console.log(`Total functions deployed: ${res.total}`);
    for (const fn of res.functions) {
      console.log(`- ID: ${fn.$id} | Name: ${fn.name} | Deployment: ${fn.deployment || 'none'} | Status: ${fn.enabled ? 'enabled' : 'disabled'}`);
    }
  } catch (e) {
    console.error("Error listing functions:", e.message);
  }
}

main();

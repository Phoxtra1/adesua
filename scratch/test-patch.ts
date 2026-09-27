import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

const endpoint = process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
const project = process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
const apiKey = process.env.VITE_APPWRITE_API_KEY || '';

async function testPatch() {
  const headers = {
    'X-Appwrite-Project': project,
    'X-Appwrite-Key': apiKey,
    'Content-Type': 'application/json',
  };

  const res = await fetch(`${endpoint}/functions/sikasem-checkout/deployments/6aa4f53660ba59b05128`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({}),
  });
  console.log('Status:', res.status);
  const data = await res.json();
  console.log('Response:', data);
}

testPatch();

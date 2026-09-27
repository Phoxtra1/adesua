import { Client, Functions } from 'node-appwrite';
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

const ENDPOINT = process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
const PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
const API_KEY = process.env.VITE_APPWRITE_API_KEY || '';

async function testActions() {
  console.log('--- Testing sikasem-checkout Appwrite Function ---');
  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);

  // 1. Test quote
  console.log('[Test 1] Testing quote action...');
  const quoteRes = await functions.createExecution(
    'sikasem-checkout',
    JSON.stringify({ action: 'quote', amount_usd: 6.99, country: 'GH' })
  );
  console.log('Quote execution status:', quoteRes.status);
  console.log('Quote execution body:', quoteRes.responseBody);
  const quoteData = JSON.parse(quoteRes.responseBody);
  if (quoteData.currency === 'GHS' && quoteData.amount_usd === 6.99 && quoteData.plan_quotes?.basic) {
    console.log('✓ Quote action verified successfully!');
  } else {
    console.error('✗ Quote action response unexpected:', quoteData);
  }

  // 2. Test banks
  console.log('\n[Test 2] Testing banks action...');
  const banksRes = await functions.createExecution(
    'sikasem-checkout',
    JSON.stringify({ action: 'banks', country: 'ghana' })
  );
  console.log('Banks execution status:', banksRes.status);
  console.log('Banks execution body length:', banksRes.responseBody.length);
  const banksData = JSON.parse(banksRes.responseBody);
  if (Array.isArray(banksData.banks) && banksData.banks.length > 0) {
    console.log(`✓ Banks action verified successfully! Returned ${banksData.banks.length} banks.`);
  } else {
    console.error('✗ Banks action response unexpected:', banksData);
  }
}

testActions().catch((err) => {
  console.error('Test error:', err);
});

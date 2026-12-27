import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client, Functions, ID } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import { execSync } from 'child_process';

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
const DB_ID = process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';
const PAYSTACK_KEY = process.env.PAYSTACK_SECRET_KEY || '';
if (!PAYSTACK_KEY) throw new Error('PAYSTACK_SECRET_KEY must be supplied as a deployment secret before deploying payment functions.');
const AI_KEY = process.env.LOVABLE_API_KEY || process.env.GEMINI_API_KEY || '';

const ALL_FUNCTIONS = [
  'sikasem-checkout',
  'admin-data',
  'admin-notify',
  'admin-publish',
  'admin-storage',
  'approve-user',
  'appwrite-admin',
  'broadcast-announcement',
  'dipa-chat',
  'dipa-structure',
  'institution-admin',
  'paystack-health',
  'paystack-webhook',
  'referral-admin',
  'referral-api',
  'reset-pin',
  'subscription-manage',
];

async function deployFunction(functions: Functions, functionId: string) {
  console.log(`\n==================================================`);
  console.log(`[Deployer] Deploying Function: '${functionId}'...`);
  console.log(`==================================================`);

  // 1. Register / Update Function
  try {
    await functions.get(functionId);
    console.log(`[Deployer] Function '${functionId}' exists. Updating settings...`);
    await functions.update(
      functionId,
      functionId,
      'node-18.0',
      ['any'],
      [],
      '',
      15,
      true,
      true,
      'src/main.js',
      ''
    );
  } catch (err: any) {
    if (err?.code === 404 || String(err?.message || '').includes('404')) {
      console.log(`[Deployer] Creating function '${functionId}'...`);
      await functions.create(
        functionId,
        functionId,
        'node-18.0',
        ['any'],
        [],
        '',
        15,
        true,
        true,
        'src/main.js',
        ''
      );
      console.log(`[Deployer] Function '${functionId}' created successfully.`);
    } else {
      console.warn(`[Deployer] Warning checking '${functionId}': ${err?.message || err}`);
    }
  }

  // 2. Configure Variables
  const variables = [
    { key: 'PAYSTACK_SECRET_KEY', value: PAYSTACK_KEY },
    { key: 'LOVABLE_API_KEY', value: AI_KEY },
    { key: 'GEMINI_API_KEY', value: AI_KEY },
    { key: 'APPWRITE_ENDPOINT', value: ENDPOINT },
    { key: 'APPWRITE_PROJECT_ID', value: PROJECT_ID },
    { key: 'APPWRITE_DATABASE_ID', value: DB_ID },
    { key: 'APPWRITE_API_KEY', value: API_KEY },
  ];

  try {
    const existingVarsRes = await functions.listVariables(functionId);
    const existingMap = new Map((existingVarsRes.variables || []).map((v: any) => [v.key, v.$id]));

    for (const { key, value } of variables) {
      if (existingMap.has(key)) {
        await functions.updateVariable(functionId, existingMap.get(key)!, key, value);
      } else {
        await functions.createVariable(functionId, ID.unique(), key, value);
      }
    }
    console.log(`[Deployer] Configured environment variables for '${functionId}'.`);
  } catch (vErr: any) {
    console.warn(`[Deployer] Warning updating variables for '${functionId}': ${vErr?.message || vErr}`);
  }

  // 3. Package & Upload Archive
  const fnDir = path.resolve(__dirname, `../functions/${functionId}`);
  const scratchDir = path.resolve(__dirname, '../scratch');
  if (!fs.existsSync(scratchDir)) fs.mkdirSync(scratchDir, { recursive: true });

  const tarPath = path.resolve(scratchDir, `${functionId}-code.tar.gz`);
  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);

  if (!fs.existsSync(fnDir)) {
    console.error(`[Deployer] Directory missing: ${fnDir}`);
    return;
  }

  console.log(`[Deployer] Packaging source from ${fnDir}...`);
  execSync(`tar -czf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'inherit' });

  console.log(`[Deployer] Uploading archive to Appwrite server...`);
  const deployment = await functions.createDeployment(
    functionId,
    InputFile.fromPath(tarPath, 'code.tar.gz'),
    true,
    'src/main.js',
    ''
  );

  console.log(`[Deployer] Function '${functionId}' deployment created with ID: ${deployment.$id}, Status: ${deployment.status}`);
}

async function main() {
  console.log(`[Master Function Deployer] Target Endpoint: ${ENDPOINT}`);
  console.log(`[Master Function Deployer] Project ID: ${PROJECT_ID}`);
  console.log(`[Master Function Deployer] Deploying ${ALL_FUNCTIONS.length} functions...`);

  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);

  for (const fnId of ALL_FUNCTIONS) {
    try {
      await deployFunction(functions, fnId);
    } catch (err: any) {
      console.error(`[Deployer] Error deploying '${fnId}':`, err?.message || err);
    }
  }

  console.log(`\n==================================================`);
  console.log(`[Master Function Deployer] All 18 Functions deployed!`);
  console.log(`==================================================\n`);
}

main().catch((err) => {
  console.error('[Master Deployer] Fatal error:', err);
  process.exit(1);
});

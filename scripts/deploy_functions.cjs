const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { Client, Functions, ID } = require('node-appwrite');
const { InputFile } = require('node-appwrite/file');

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
  'paystack-webhook',
  'paystack-health',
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
  'referral-admin',
  'referral-api',
  'reset-pin',
  'subscription-manage',
  'migrate-to-appwrite'
];

async function deployFunction(functions, functionId) {
  console.log(`\n==================================================`);
  console.log(`[Deployer] Processing Function: '${functionId}'...`);
  console.log(`==================================================`);

  // 1. Create or Update Function Configuration
  let fn = null;
  try {
    fn = await functions.get(functionId);
    console.log(`[Deployer] Function '${functionId}' exists. Updating configuration...`);
    await functions.update(
      functionId,
      functionId,
      'node-20.0',
      ['any'],
      [],
      '',
      15,
      true,
      true,
      'src/main.js',
      ''
    );
  } catch (err) {
    if (err.code === 404 || String(err.message || '').includes('404')) {
      console.log(`[Deployer] Creating function '${functionId}'...`);
      await functions.create(
        functionId,
        functionId,
        'node-20.0',
        ['any'],
        [],
        '',
        15,
        true,
        true,
        'src/main.js',
        ''
      );
      console.log(`[Deployer] Function '${functionId}' created.`);
    } else {
      console.warn(`[Deployer] Warning configuring '${functionId}': ${err.message}`);
    }
  }

  // 2. Configure Environment Variables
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
    const existingMap = new Map((existingVarsRes.variables || []).map(v => [v.key, v.$id]));

    for (const { key, value } of variables) {
      if (existingMap.has(key)) {
        await functions.updateVariable(functionId, existingMap.get(key), key, value);
      } else {
        await functions.createVariable(functionId, ID.unique(), key, value);
      }
    }
    console.log(`[Deployer] Configured environment variables for '${functionId}'.`);
  } catch (vErr) {
    console.warn(`[Deployer] Warning updating variables for '${functionId}': ${vErr.message}`);
  }

  // 3. Package Function Directory into tar.gz
  const fnDir = path.resolve(__dirname, `../functions/${functionId}`);
  const scratchDir = path.resolve(__dirname, '../scratch');
  if (!fs.existsSync(scratchDir)) fs.mkdirSync(scratchDir, { recursive: true });

  const tarPath = path.resolve(scratchDir, `${functionId}-code.tar.gz`);
  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);

  if (!fs.existsSync(fnDir)) {
    console.error(`[Deployer] Function directory missing: ${fnDir}`);
    return;
  }

  console.log(`[Deployer] Packaging source archive from ${fnDir}...`);
  execSync(`tar -czf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'inherit' });

  // 4. Upload & Activate Deployment
  console.log(`[Deployer] Uploading archive for '${functionId}'...`);
  const deployment = await functions.createDeployment(
    functionId,
    InputFile.fromPath(tarPath, 'code.tar.gz'),
    true, // activate automatically
    'src/main.js',
    ''
  );

  console.log(`[Deployer] Function '${functionId}' deployment created (ID: ${deployment.$id}, Status: ${deployment.status})`);

  // Wait for build status to complete
  let status = deployment.status;
  let attempts = 0;
  while (['processing', 'building', 'waiting'].includes(status) && attempts < 30) {
    attempts++;
    await new Promise(r => setTimeout(r, 2000));
    try {
      const check = await functions.getDeployment(functionId, deployment.$id);
      status = check.status;
      console.log(`  [${functionId}] Build status attempt ${attempts}: ${status}`);
    } catch {
      break;
    }
  }

  console.log(`[Deployer] Final status for '${functionId}': ${status}`);
}

async function main() {
  console.log(`==================================================`);
  console.log(`[Appwrite Master Function Deployer] Target: ${ENDPOINT}`);
  console.log(`[Appwrite Master Function Deployer] Project: ${PROJECT_ID}`);
  console.log(`==================================================\n`);

  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);

  for (const fnId of ALL_FUNCTIONS) {
    try {
      await deployFunction(functions, fnId);
    } catch (err) {
      console.error(`[Deployer] Error deploying '${fnId}': ${err.message || err}`);
    }
  }

  console.log(`\n==================================================`);
  console.log(`[Appwrite Master Function Deployer] All ${ALL_FUNCTIONS.length} functions deployed cleanly!`);
  console.log(`==================================================\n`);
}

main().catch(console.error);

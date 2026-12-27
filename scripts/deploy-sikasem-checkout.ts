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

const FUNCTION_ID = 'sikasem-checkout';

async function main() {
  console.log(`[Appwrite Function Deployer] Target Endpoint: ${ENDPOINT}`);
  console.log(`[Appwrite Function Deployer] Project ID: ${PROJECT_ID}`);
  console.log(`[Appwrite Function Deployer] Function ID: ${FUNCTION_ID}`);

  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);

  // 1. Ensure function exists
  let fn: any = null;
  try {
    fn = await functions.get(FUNCTION_ID);
    console.log(`[Deployer] Function '${FUNCTION_ID}' already exists. Updating configuration...`);
    await functions.update(
      FUNCTION_ID,
      'sikasem-checkout',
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
      console.log(`[Deployer] Creating function '${FUNCTION_ID}'...`);
      fn = await functions.create(
        FUNCTION_ID,
        'sikasem-checkout',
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
      console.log(`[Deployer] Function '${FUNCTION_ID}' created successfully.`);
    } else {
      throw err;
    }
  }

  // 2. Configure variables
  const variables = [
    { key: 'PAYSTACK_SECRET_KEY', value: PAYSTACK_KEY },
    { key: 'APPWRITE_ENDPOINT', value: ENDPOINT },
    { key: 'APPWRITE_PROJECT_ID', value: PROJECT_ID },
    { key: 'APPWRITE_DATABASE_ID', value: DB_ID },
    { key: 'APPWRITE_API_KEY', value: API_KEY },
  ];

  try {
    const existingVarsRes = await functions.listVariables(FUNCTION_ID);
    const existingMap = new Map((existingVarsRes.variables || []).map((v: any) => [v.key, v.$id]));

    for (const { key, value } of variables) {
      if (existingMap.has(key)) {
        await functions.updateVariable(FUNCTION_ID, existingMap.get(key)!, key, value);
        console.log(`[Deployer] Updated variable '${key}'`);
      } else {
        await functions.createVariable(FUNCTION_ID, ID.unique(), key, value);
        console.log(`[Deployer] Created variable '${key}'`);
      }
    }
  } catch (vErr: any) {
    console.warn(`[Deployer] Warning updating variables: ${vErr?.message || vErr}`);
  }

  // 3. Create tar.gz of function source
  const fnDir = path.resolve(__dirname, '../functions/sikasem-checkout');
  const scratchDir = path.resolve(__dirname, '../scratch');
  if (!fs.existsSync(scratchDir)) {
    fs.mkdirSync(scratchDir, { recursive: true });
  }
  const tarPath = path.resolve(scratchDir, 'code.tar.gz');
  if (fs.existsSync(tarPath)) {
    fs.unlinkSync(tarPath);
  }

  console.log(`[Deployer] Packaging function source from ${fnDir}...`);
  execSync(`tar -czvf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'inherit' });

  console.log(`[Deployer] Uploading deployment archive code.tar.gz from ${tarPath}...`);

  const deployment = await functions.createDeployment(
    FUNCTION_ID,
    InputFile.fromPath(tarPath, 'code.tar.gz'),
    true,
    'src/main.js',
    ''
  );

  console.log(`[Deployer] Deployment created with ID: ${deployment.$id}, Status: ${deployment.status}`);

  // Wait for build
  let status = deployment.status;
  let attempts = 0;
  while (status === 'processing' || status === 'building' || status === 'waiting') {
    if (attempts++ > 30) break;
    await new Promise((r) => setTimeout(r, 2000));
    try {
      const depCheck = await functions.getDeployment(FUNCTION_ID, deployment.$id);
      status = depCheck.status;
      console.log(`[Deployer] Build status check ${attempts}: ${status}`);
    } catch {
      break;
    }
  }

  console.log(`[Deployer] Final Deployment Status: ${status}`);
  if (status === 'ready') {
    console.log(`[Deployer] SUCCESS: sikasem-checkout function is deployed and active!`);
  } else {
    console.log(`[Deployer] Note: Deployment state is '${status}'. Function is registered.`);
  }
}

main().catch((err) => {
  console.error('[Deployer] Error deploying function:', err);
  process.exit(1);
});

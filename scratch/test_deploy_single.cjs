const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { Client, Functions } = require('node-appwrite');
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
const FUNCTION_ID = 'sikasem-checkout';

async function main() {
  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

  const functions = new Functions(client);

  const fnDir = path.resolve(__dirname, `../functions/${FUNCTION_ID}`);
  const tarPath = path.resolve(__dirname, `${FUNCTION_ID}-code.tar.gz`);

  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);

  console.log(`Packaging ${FUNCTION_ID}...`);
  execSync(`tar -czf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'inherit' });

  console.log(`Uploading deployment with entrypoint 'src/main.js' and commands 'npm install'...`);
  const deployment = await functions.createDeployment(
    FUNCTION_ID,
    InputFile.fromPath(tarPath, 'code.tar.gz'),
    true,
    'src/main.js',
    'npm install'
  );

  console.log(`Deployment created: ${deployment.$id}, initial status: ${deployment.status}`);

  let status = deployment.status;
  let attempts = 0;
  while (['processing', 'building', 'waiting'].includes(status) && attempts < 30) {
    attempts++;
    await new Promise(r => setTimeout(r, 2000));
    const check = await functions.getDeployment(FUNCTION_ID, deployment.$id);
    status = check.status;
    console.log(`Attempt ${attempts}: ${status}`);
    if (status === 'failed') {
      console.error(`Build log:\n${check.buildLogs}`);
    }
  }

  console.log(`Final deployment status: ${status}`);
}

main().catch(console.error);

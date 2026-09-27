const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync } = require('child_process');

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

function apiRequest(method, apiPath, bodyData = null, isMultipart = false, boundary = '') {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(`${ENDPOINT}${apiPath}`);
    const headers = {
      'X-Appwrite-Project': PROJECT_ID,
      'X-Appwrite-Key': API_KEY,
    };
    if (isMultipart) {
      headers['Content-Type'] = `multipart/form-data; boundary=${boundary}`;
    } else if (bodyData) {
      headers['Content-Type'] = 'application/json';
    }

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: headers,
      rejectUnauthorized: false
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (bodyData) {
      if (Buffer.isBuffer(bodyData)) req.write(bodyData);
      else req.write(typeof bodyData === 'string' ? bodyData : JSON.stringify(bodyData));
    }
    req.end();
  });
}

async function testDeploy(entrypointVal, commandsVal) {
  console.log(`\n--------------------------------------------------`);
  console.log(`Testing entrypoint='${entrypointVal}', commands='${commandsVal}'...`);

  // 1. Update Function configuration
  const fnPayload = {
    name: 'sikasem-checkout',
    runtime: 'node-18.0',
    execute: ['any'],
    entrypoint: entrypointVal,
    commands: commandsVal,
    timeout: 15,
    enabled: true,
    logging: true
  };

  const fnRes = await apiRequest('PUT', `/functions/${FUNCTION_ID}`, fnPayload);
  console.log(`Function update status: ${fnRes.status}`);

  // 2. Package source tar.gz
  const fnDir = path.resolve(__dirname, `../functions/${FUNCTION_ID}`);
  const tarPath = path.resolve(__dirname, `${FUNCTION_ID}-code.tar.gz`);
  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);
  execSync(`tar -czf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'ignore' });
  const fileBuffer = fs.readFileSync(tarPath);

  // 3. Create multipart deployment
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const bodyParts = [];

  // code file
  bodyParts.push(Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="code"; filename="code.tar.gz"\r\n` +
    `Content-Type: application/gzip\r\n\r\n`
  ));
  bodyParts.push(fileBuffer);
  bodyParts.push(Buffer.from('\r\n'));

  // activate
  bodyParts.push(Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="activate"\r\n\r\n` +
    `true\r\n`
  ));

  // entrypoint
  if (entrypointVal !== null) {
    bodyParts.push(Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="entrypoint"\r\n\r\n` +
      `${entrypointVal}\r\n`
    ));
  }

  // commands
  if (commandsVal !== null) {
    bodyParts.push(Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="commands"\r\n\r\n` +
      `${commandsVal}\r\n`
    ));
  }

  bodyParts.push(Buffer.from(`--${boundary}--\r\n`));
  const multipartBody = Buffer.concat(bodyParts);

  const depRes = await apiRequest('POST', `/functions/${FUNCTION_ID}/deployments`, multipartBody, true, boundary);
  console.log(`Deployment create status: ${depRes.status}, ID: ${depRes.data?.$id}, Status: ${depRes.data?.status}`);

  if (depRes.data?.$id) {
    const depId = depRes.data.$id;
    let buildStatus = depRes.data.status;
    let attempts = 0;
    while (['processing', 'building', 'waiting'].includes(buildStatus) && attempts < 30) {
      attempts++;
      await new Promise(r => setTimeout(r, 2000));
      const checkRes = await apiRequest('GET', `/functions/${FUNCTION_ID}/deployments/${depId}`);
      buildStatus = checkRes.data?.status;
      console.log(`Build check ${attempts}: ${buildStatus}`);
      if (buildStatus === 'failed') {
        console.log(`Build Log: ${checkRes.data?.buildLogs}`);
        break;
      }
    }
    console.log(`Final build status: ${buildStatus}`);
  }
}

async function main() {
  await testDeploy('src/main.js', 'npm install');
  await testDeploy('src/main.js', '');
  await testDeploy('src/main.js', null);
}

main().catch(console.error);

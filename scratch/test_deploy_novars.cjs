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

async function main() {
  console.log("1. Fetching current variables...");
  const varsRes = await apiRequest('GET', `/functions/${FUNCTION_ID}/variables`);
  console.log(`Found ${varsRes.data?.total || 0} variables.`);

  // Delete all variables to test clean build
  if (varsRes.data?.variables) {
    for (const v of varsRes.data.variables) {
      console.log(`Deleting variable ${v.key} (${v.$id})...`);
      await apiRequest('DELETE', `/functions/${FUNCTION_ID}/variables/${v.$id}`);
    }
  }

  // 2. Set actual real variables
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY || '';
  if (!paystackSecret) throw new Error('Set PAYSTACK_SECRET_KEY in an untracked local environment before running this diagnostic.');
  console.log("Adding valid PAYSTACK_SECRET_KEY variable...");
  await apiRequest('POST', `/functions/${FUNCTION_ID}/variables`, {
    key: 'PAYSTACK_SECRET_KEY',
    value: paystackSecret
  });

  // 3. Package source
  const fnDir = path.resolve(__dirname, `../functions/${FUNCTION_ID}`);
  const tarPath = path.resolve(__dirname, `${FUNCTION_ID}-code.tar.gz`);
  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);
  execSync(`tar -czf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'ignore' });
  const fileBuffer = fs.readFileSync(tarPath);

  // 4. Create deployment
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const bodyParts = [];

  bodyParts.push(Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="code"; filename="code.tar.gz"\r\n` +
    `Content-Type: application/gzip\r\n\r\n`
  ));
  bodyParts.push(fileBuffer);
  bodyParts.push(Buffer.from('\r\n'));

  bodyParts.push(Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="activate"\r\n\r\n` +
    `true\r\n`
  ));

  bodyParts.push(Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="entrypoint"\r\n\r\n` +
    `src/main.js\r\n`
  ));

  bodyParts.push(Buffer.from(`--${boundary}--\r\n`));
  const multipartBody = Buffer.concat(bodyParts);

  console.log("Triggering deployment...");
  const depRes = await apiRequest('POST', `/functions/${FUNCTION_ID}/deployments`, multipartBody, true, boundary);
  console.log(`Deployment create status: ${depRes.status}, ID: ${depRes.data?.$id}`);

  if (depRes.data?.$id) {
    const depId = depRes.data.$id;
    let buildStatus = depRes.data.status;
    let attempts = 0;
    while (['processing', 'building', 'waiting'].includes(buildStatus) && attempts < 20) {
      attempts++;
      await new Promise(r => setTimeout(r, 2000));
      const checkRes = await apiRequest('GET', `/functions/${FUNCTION_ID}/deployments/${depId}`);
      buildStatus = checkRes.data?.status;
      console.log(`Attempt ${attempts}: ${buildStatus}`);
      if (buildStatus === 'ready') {
        console.log(`🎉🎉🎉 SUCCESS! BUILD IS READY!`);
        break;
      }
      if (buildStatus === 'failed') {
        console.log(`Build Log:\n${checkRes.data?.buildLogs}`);
        break;
      }
    }
  }
}

main().catch(console.error);

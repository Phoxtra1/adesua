const https = require('https');

const key = process.env.PAYSTACK_SECRET_KEY || '';
if (!key) throw new Error('Set PAYSTACK_SECRET_KEY in an untracked local environment before running this diagnostic.');

async function testInit(channels) {
  return new Promise((resolve) => {
    const data = JSON.stringify({
      email: 'test@example.com',
      amount: 1000,
      currency: 'GHS',
      channels: channels,
    });

    const req = https.request('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Content-Length': data.length,
      },
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(body);
        }
      });
    });

    req.write(data);
    req.end();
  });
}

async function run() {
  console.log("Testing with channels: ['card', 'mobile_money']");
  const r1 = await testInit(['card', 'mobile_money']);
  console.log("Result 1:", JSON.stringify(r1, null, 2));

  console.log("\nTesting with channels: ['card']");
  const r2 = await testInit(['card']);
  console.log("Result 2:", JSON.stringify(r2, null, 2));

  console.log("\nTesting without channels");
  const r3 = await testInit(undefined);
  console.log("Result 3:", JSON.stringify(r3, null, 2));
}

run();

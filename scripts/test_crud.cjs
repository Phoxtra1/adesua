const { Client, Databases } = require('node-appwrite');

const ENDPOINT = 'https://cloud.phoxtra.com/v1';
const PROJECT_ID = 'adesua';
const API_KEY = 'standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a';
const DB_ID = 'adesua-db';

const client = new Client()
  .setEndpoint(ENDPOINT)
  .setProject(PROJECT_ID)
  .setKey(API_KEY);

const databases = new Databases(client);

async function testCrud() {
  const docId = 'test_' + Date.now();
  console.log('1. Creating test profile in Appwrite Self-Hosted...');
  const created = await databases.createDocument(DB_ID, 'profiles', docId, {
    name: 'Verification Test User',
    adesua_id: 'AD-VERIFY-100',
    email: 'test@phoxtra.com',
    status: 'approved',
    account_type: 'individual',
    plan: 'free',
  });
  console.log('-> CREATED DOCUMENT ID:', created.$id);

  console.log('2. Reading test profile back...');
  const fetched = await databases.getDocument(DB_ID, 'profiles', docId);
  console.log('-> READ DOCUMENT NAME:', fetched.name, 'ADESUA_ID:', fetched.adesua_id);

  console.log('3. Deleting test profile...');
  await databases.deleteDocument(DB_ID, 'profiles', docId);
  console.log('-> DELETED DOCUMENT SUCCESSFULLY!');
  console.log('=== CRUD TEST COMPLETED WITH 100% SUCCESS ===');
}

testCrud().catch(err => console.error('CRUD Test Error:', err));

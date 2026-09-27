const fs = require('fs');
const path = require('path');
const https = require('https');

const supabaseUrl = "oktygrjgcipplasmxxzp.supabase.co";
const supabaseKey = "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_";

const appwriteEndpoint = "cloud.phoxtra.com";
const projectId = "adesua";
const databaseId = "adesua-db";
const apiKey = "standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a";

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function fetchSupabaseBooks() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: supabaseUrl,
      path: '/rest/v1/books?select=*',
      method: 'GET',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.end();
  });
}

function getAppwriteAttributes() {
  return new Promise((resolve) => {
    const options = {
      hostname: appwriteEndpoint,
      path: `/v1/databases/${databaseId}/collections/books/attributes`,
      method: 'GET',
      headers: {
        'X-Appwrite-Project': projectId,
        'X-Appwrite-Key': apiKey
      },
      rejectUnauthorized: false
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const attrs = new Set((parsed.attributes || []).map(a => a.key));
          resolve(attrs);
        } catch (e) { resolve(new Set()); }
      });
    });
    req.on('error', () => resolve(new Set()));
    req.end();
  });
}

function sanitizeString(str, maxLen = 95000) {
  if (typeof str !== 'string') return str;
  if (str.length <= maxLen) return str;
  console.warn(`  [Sanitize] Truncating string from length ${str.length} to ${maxLen}`);
  return str.slice(0, maxLen - 20) + "... [truncated]";
}

function sanitizeLessonsJson(lessons, maxLen = 95000) {
  let str = typeof lessons === 'object' ? JSON.stringify(lessons) : String(lessons || '');
  if (str.length <= maxLen) return str;

  console.warn(`  [Sanitize] lessons_json length is ${str.length}, trimming individual lesson content...`);
  if (Array.isArray(lessons)) {
    const copy = JSON.parse(JSON.stringify(lessons));
    for (const l of copy) {
      if (l.content && typeof l.content === 'string' && l.content.length > 3000) {
        l.content = l.content.slice(0, 3000) + "... [truncated]";
      }
      if (l.sections && Array.isArray(l.sections)) {
        for (const sec of l.sections) {
          if (sec.content && typeof sec.content === 'string' && sec.content.length > 3000) {
            sec.content = sec.content.slice(0, 3000) + "... [truncated]";
          }
        }
      }
    }
    str = JSON.stringify(copy);
  }
  
  if (str.length > maxLen) {
    str = str.slice(0, maxLen - 20) + '... [truncated]';
  }
  return str;
}

function upsertAppwriteDoc(docId, payloadData, attempt = 1) {
  return new Promise((resolve) => {
    const bodyStr = JSON.stringify({
      documentId: docId,
      data: payloadData,
      permissions: ['read("any")', 'write("any")']
    });

    const options = {
      hostname: appwriteEndpoint,
      path: `/v1/databases/${databaseId}/collections/books/documents/${docId}`,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Appwrite-Project': projectId,
        'X-Appwrite-Key': apiKey,
        'Connection': 'close'
      },
      rejectUnauthorized: false
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true, action: 'updated' });
        } else if (res.statusCode === 404 || res.statusCode === 400) {
          // Create document
          const createOptions = {
            hostname: appwriteEndpoint,
            path: `/v1/databases/${databaseId}/collections/books/documents`,
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Appwrite-Project': projectId,
              'X-Appwrite-Key': apiKey,
              'Connection': 'close'
            },
            rejectUnauthorized: false
          };
          const createReq = https.request(createOptions, (cRes) => {
            let cData = '';
            cRes.on('data', cChunk => cData += cChunk);
            cRes.on('end', () => {
              if (cRes.statusCode >= 200 && cRes.statusCode < 300) {
                resolve({ success: true, action: 'created' });
              } else {
                resolve({ success: false, status: cRes.statusCode, body: cData });
              }
            });
          });
          createReq.on('error', async (err) => {
            if (attempt < 3) {
              await delay(500);
              resolve(upsertAppwriteDoc(docId, payloadData, attempt + 1));
            } else {
              resolve({ success: false, error: err.message });
            }
          });
          createReq.write(bodyStr);
          createReq.end();
        } else {
          resolve({ success: false, status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', async (err) => {
      if (attempt < 3) {
        await delay(500);
        resolve(upsertAppwriteDoc(docId, payloadData, attempt + 1));
      } else {
        resolve({ success: false, error: err.message });
      }
    });
    req.write(JSON.stringify({ data: payloadData, permissions: ['read("any")', 'write("any")'] }));
    req.end();
  });
}

async function main() {
  console.log("Fetching books from Supabase...");
  const sbBooks = await fetchSupabaseBooks();
  console.log(`Fetched ${sbBooks.length} books from Supabase.`);

  const allowedAttrs = await getAppwriteAttributes();
  console.log(`Appwrite books attributes allowed: ${allowedAttrs.size} attributes.`);

  let successCount = 0;
  for (let i = 0; i < sbBooks.length; i++) {
    const b = sbBooks[i];
    const docId = b.id;
    const title = b.title;

    const transformed = { ...b };
    
    // Handle JSON attributes
    if ('lessons' in transformed && allowedAttrs.has('lessons_json')) {
      const lessonsVal = transformed['lessons'];
      delete transformed['lessons'];
      transformed['lessons_json'] = sanitizeLessonsJson(lessonsVal);
    }
    if ('versions' in transformed && allowedAttrs.has('versions_json')) {
      const vVal = transformed['versions'];
      delete transformed['versions'];
      transformed['versions_json'] = sanitizeString(JSON.stringify(vVal));
    }
    if ('lesson_source' in transformed && allowedAttrs.has('lesson_source_json')) {
      const lsVal = transformed['lesson_source'];
      delete transformed['lesson_source'];
      transformed['lesson_source_json'] = sanitizeString(JSON.stringify(lsVal));
    }
    if ('manifest' in transformed && allowedAttrs.has('manifest_json')) {
      const mVal = transformed['manifest'];
      delete transformed['manifest'];
      transformed['manifest_json'] = sanitizeString(JSON.stringify(mVal));
    }
    if ('source_sections' in transformed && allowedAttrs.has('source_sections_json')) {
      const ssVal = transformed['source_sections'];
      delete transformed['source_sections'];
      transformed['source_sections_json'] = sanitizeString(JSON.stringify(ssVal));
    }

    const payloadData = {};
    for (const [k, v] of Object.entries(transformed)) {
      if (['id', '$id', '$createdAt', '$updatedAt', '$permissions', '$collectionId', '$databaseId'].includes(k)) continue;
      if (v === null || v === undefined) continue;
      if (allowedAttrs.size > 0 && !allowedAttrs.has(k)) continue;
      payloadData[k] = sanitizeString(v);
    }

    const res = await upsertAppwriteDoc(docId, payloadData);
    if (res.success) {
      successCount++;
      console.log(`[${i+1}/${sbBooks.length}] SUCCESS (${res.action}): '${title}' (${docId})`);
    } else {
      console.error(`[${i+1}/${sbBooks.length}] FAILED: '${title}' (${docId}) - Status: ${res.status || res.error}`, res.body || '');
    }
    await delay(300);
  }

  console.log(`\nSync finished. ${successCount}/${sbBooks.length} books successfully in Appwrite!`);
}

main().catch(console.error);

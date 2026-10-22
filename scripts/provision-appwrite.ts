import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client, Databases, Storage, Permission, Role, IndexType } from 'node-appwrite';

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

const isBackup = process.argv.includes('--target=backup');
const ENDPOINT = isBackup
  ? (process.env.VITE_APPWRITE_BACKUP_ENDPOINT || 'https://fra.cloud.appwrite.io/v1')
  : (process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1');
const PROJECT_ID = isBackup
  ? (process.env.VITE_APPWRITE_BACKUP_PROJECT_ID || 'adesua')
  : (process.env.VITE_APPWRITE_PROJECT_ID || 'adesua');
const API_KEY = isBackup
  ? (process.env.VITE_APPWRITE_BACKUP_API_KEY || '')
  : (process.env.VITE_APPWRITE_API_KEY || '');
const DB_ID = isBackup
  ? (process.env.VITE_APPWRITE_BACKUP_DATABASE_ID || 'adesua-db')
  : (process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db');

console.log(`[Provisioning] Target: ${isBackup ? 'Appwrite Cloud (Backup)' : 'Appwrite Self-Hosted (Primary)'}`);
console.log(`[Provisioning] Endpoint: ${ENDPOINT}`);
console.log(`[Provisioning] Project ID: ${PROJECT_ID}`);
console.log(`[Provisioning] Database ID: ${DB_ID}`);

const client = new Client()
  .setEndpoint(ENDPOINT)
  .setProject(PROJECT_ID)
  .setKey(API_KEY);

const databases = new Databases(client);
const storage = new Storage(client);

async function delay(ms = 100) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function safeCreateDatabase() {
  try {
    await databases.get(DB_ID);
    console.log(`Database '${DB_ID}' already exists.`);
  } catch (err: any) {
    if (err.code === 404) {
      console.log(`Creating database '${DB_ID}'...`);
      await databases.create(DB_ID, 'Adesua Database');
      console.log(`Database '${DB_ID}' created.`);
    } else {
      console.error('Error fetching database:', err.message);
    }
  }
}

async function safeCreateBucket(bucketId: string, name: string, permissions: string[], fileSecurity = false) {
  const maximumFileSize = 200 * 1024 * 1024;
  try {
    const existing = await storage.getBucket(bucketId);
    const samePermissions =
      JSON.stringify([...(existing.permissions || [])].sort()) === JSON.stringify([...permissions].sort());
    if (existing.name !== name || existing.fileSecurity !== fileSecurity || !samePermissions ||
        Number(existing.maximumFileSize) < maximumFileSize) {
      await storage.updateBucket(bucketId, name, permissions, fileSecurity, existing.enabled, maximumFileSize);
      console.log(`Bucket '${bucketId}' permissions/settings updated.`);
    } else {
      console.log(`Bucket '${bucketId}' already exists with expected settings.`);
    }
  } catch (err: any) {
    if (err.code === 404) {
      console.log(`Creating bucket '${bucketId}'...`);
      try {
        await storage.createBucket(bucketId, name, permissions, fileSecurity, true, maximumFileSize);
        console.log(`Bucket '${bucketId}' created.`);
      } catch (bErr: any) {
        console.warn(`Warning creating bucket '${bucketId}':`, bErr.message);
      }
    } else {
      console.warn(`Error checking/updating bucket '${bucketId}':`, err.message);
    }
  }
}

async function safeCreateCollection(collectionId: string, name: string, permissions: string[] = []) {
  try {
    await databases.getCollection(DB_ID, collectionId);
    console.log(`Collection '${collectionId}' already exists.`);
  } catch (err: any) {
    if (err.code === 404) {
      console.log(`Creating collection '${collectionId}'...`);
      await databases.createCollection(DB_ID, collectionId, name, permissions);
      console.log(`Collection '${collectionId}' created.`);
    } else {
      console.error(`Error checking collection '${collectionId}':`, err.message);
    }
  }
}

// Attribute creation helpers
async function safeCreateStringAttr(collectionId: string, key: string, size = 255, required = false, defaultVal: string | null = null, array = false) {
  try {
    await databases.createStringAttribute(DB_ID, collectionId, key, size, required, defaultVal || undefined, array);
    console.log(`  + String attr '${key}' added to '${collectionId}'`);
    await delay(200);
  } catch (err: any) {
    if (err.code !== 409) {
      console.error(`  - Failed string attr '${key}' in '${collectionId}':`, err.message);
    }
  }
}

async function safeCreateTextAttr(collectionId: string, key: string, required = false, defaultVal: string | null = null, array = false) {
  return safeCreateStringAttr(collectionId, key, 100000, required, defaultVal, array);
}

async function safeCreateBoolAttr(collectionId: string, key: string, required = false, defaultVal: boolean | null = null, array = false) {
  try {
    await databases.createBooleanAttribute(DB_ID, collectionId, key, required, defaultVal !== null ? defaultVal : undefined, array);
    console.log(`  + Bool attr '${key}' added to '${collectionId}'`);
    await delay(200);
  } catch (err: any) {
    if (err.code !== 409) {
      console.error(`  - Failed bool attr '${key}' in '${collectionId}':`, err.message);
    }
  }
}

async function safeCreateFloatAttr(collectionId: string, key: string, required = false, defaultVal: number | null = null, array = false) {
  try {
    await databases.createFloatAttribute(DB_ID, collectionId, key, required, undefined, undefined, defaultVal !== null ? defaultVal : undefined, array);
    console.log(`  + Float attr '${key}' added to '${collectionId}'`);
    await delay(200);
  } catch (err: any) {
    if (err.code !== 409) {
      console.error(`  - Failed float attr '${key}' in '${collectionId}':`, err.message);
    }
  }
}

async function safeCreateIntAttr(collectionId: string, key: string, required = false, defaultVal: number | null = null, array = false) {
  try {
    await databases.createIntegerAttribute(DB_ID, collectionId, key, required, undefined, undefined, defaultVal !== null ? defaultVal : undefined, array);
    console.log(`  + Int attr '${key}' added to '${collectionId}'`);
    await delay(200);
  } catch (err: any) {
    if (err.code !== 409) {
      console.error(`  - Failed int attr '${key}' in '${collectionId}':`, err.message);
    }
  }
}

async function safeCreateIndex(collectionId: string, key: string, type: 'key' | 'unique' | 'fulltext', attributes: string[], orders: string[] = ['ASC']) {
  try {
    await databases.createIndex(DB_ID, collectionId, key, type as IndexType, attributes, orders);
    console.log(`  + Index '${key}' added to '${collectionId}'`);
    await delay(200);
  } catch (err: any) {
    if (err.code !== 409) {
      console.warn(`  - Note on index '${key}' in '${collectionId}':`, err.message);
    }
  }
}

interface AttrDef {
  type: 'str' | 'text' | 'bool' | 'int' | 'float';
  key: string;
  size?: number;
  required?: boolean;
  defaultVal?: any;
  array?: boolean;
}

interface IndexDef {
  key: string;
  type: 'key' | 'unique' | 'fulltext';
  attributes: string[];
  orders?: string[];
}

interface CollectionDef {
  id: string;
  name: string;
  attrs: AttrDef[];
  indexes?: IndexDef[];
}

async function main() {
  console.log('=== Starting Appwrite Provisioning for Adesua ===');
  await safeCreateDatabase();

  // Buckets
  await safeCreateBucket('covers', 'Covers', [Permission.read(Role.any()), Permission.create(Role.users()), Permission.update(Role.users()), Permission.delete(Role.users())], false);
  await safeCreateBucket('materials', 'Materials', [Permission.read(Role.any()), Permission.create(Role.users()), Permission.update(Role.users()), Permission.delete(Role.users())], true);
  await safeCreateBucket('verification', 'Verification Docs', [Permission.read(Role.users())], true);

  // Collections schema definition
  const collections: CollectionDef[] = [
    {
      id: 'admin_credentials',
      name: 'Admin Credentials',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'adesua_id', size: 255 },
        { type: 'str', key: 'email', size: 255 },
        { type: 'str', key: 'pin_hash', size: 255 },
        { type: 'str', key: 'role', size: 100, defaultVal: 'admin' },
        { type: 'str', key: 'status', size: 100, defaultVal: 'active' },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_adesua_id', type: 'key', attributes: ['adesua_id'] },
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] },
        { key: 'idx_email', type: 'key', attributes: ['email'] }
      ]
    },
    {
      id: 'profiles',
      name: 'User Profiles',
      attrs: [
        { type: 'str', key: 'adesua_id', size: 255 },
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'email', size: 255 },
        { type: 'str', key: 'institution_name', size: 255 },
        { type: 'str', key: 'level', size: 100 },
        { type: 'str', key: 'account_type', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'text', key: 'photo_url' },
        { type: 'text', key: 'bio' },
        { type: 'str', key: 'language', size: 50 },
        { type: 'str', key: 'recovery_code', size: 255 },
        { type: 'bool', key: 'online', defaultVal: false },
        { type: 'str', key: 'last_seen', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 },
        { type: 'text', key: 'skills_json' },
        { type: 'text', key: 'goals_json' },
        { type: 'text', key: 'career_interests_json' }
      ],
      indexes: [
        { key: 'idx_adesua_id', type: 'key', attributes: ['adesua_id'] },
        { key: 'idx_email', type: 'key', attributes: ['email'] },
        { key: 'idx_recovery_code', type: 'key', attributes: ['recovery_code'] }
      ]
    },
    {
      id: 'user_roles',
      name: 'User Roles',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'role', size: 100 },
        { type: 'str', key: 'created_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] }
      ]
    },
    {
      id: 'verification_docs',
      name: 'Verification Documents',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'file_name', size: 255 },
        { type: 'text', key: 'file_path' },
        { type: 'str', key: 'uploaded_at', size: 255 }
      ]
    },
    {
      id: 'books',
      name: 'Books & Learning Materials',
      attrs: [
        { type: 'str', key: 'title', size: 255 },
        { type: 'str', key: 'author', size: 255 },
        { type: 'str', key: 'kind', size: 100 },
        { type: 'str', key: 'category', size: 255 },
        { type: 'str', key: 'subject_tag', size: 255 },
        { type: 'str', key: 'level', size: 100 },
        { type: 'str', key: 'access', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'float', key: 'price', defaultVal: 0 },
        { type: 'text', key: 'description' },
        { type: 'text', key: 'objectives' },
        { type: 'text', key: 'raw_content' },
        { type: 'text', key: 'cover_url' },
        { type: 'text', key: 'external_url' },
        { type: 'text', key: 'file_path' },
        { type: 'text', key: 'dipa_notes' },
        { type: 'text', key: 'custom_apply_solve' },
        { type: 'text', key: 'custom_reflection' },
        { type: 'text', key: 'custom_leadership_scenario' },
        { type: 'text', key: 'lessons_json' },
        { type: 'text', key: 'versions_json' },
        { type: 'text', key: 'lesson_source_json' },
        { type: 'text', key: 'manifest_json' },
        { type: 'text', key: 'source_sections_json' },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'careers',
      name: 'Career Pathways',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'category', size: 255 },
        { type: 'bool', key: 'published', defaultVal: true },
        { type: 'text', key: 'description' },
        { type: 'text', key: 'income' },
        { type: 'text', key: 'training' },
        { type: 'text', key: 'focus_programs' },
        { type: 'text', key: 'opportunities' },
        { type: 'text', key: 'part_time' },
        { type: 'text', key: 'apprenticeships' },
        { type: 'text', key: 'benefits' },
        { type: 'text', key: 'challenges' },
        { type: 'text', key: 'risks' },
        { type: 'text', key: 'jurisdictions' },
        { type: 'text', key: 'custom_think_deeper' },
        { type: 'text', key: 'cover_url' },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'institutions',
      name: 'Institutions',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'type', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'int', key: 'license_seats', defaultVal: 0 },
        { type: 'str', key: 'license_expires_at', size: 255 },
        { type: 'str', key: 'country', size: 255 },
        { type: 'str', key: 'region', size: 255 },
        { type: 'str', key: 'address', size: 255 },
        { type: 'str', key: 'contact_email', size: 255 },
        { type: 'str', key: 'contact_phone', size: 255 },
        { type: 'text', key: 'website' },
        { type: 'text', key: 'logo_url' },
        { type: 'str', key: 'brand_primary', size: 50 },
        { type: 'str', key: 'brand_secondary', size: 50 },
        { type: 'text', key: 'ai_config_json' },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'institution_campuses',
      name: 'Institution Campuses',
      attrs: [
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'location', size: 255 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'institution_departments',
      name: 'Institution Departments',
      attrs: [
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'campus_id', size: 255 },
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'institution_cohorts',
      name: 'Institution Cohorts',
      attrs: [
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'department_id', size: 255 },
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'academic_year', size: 100 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'institution_members',
      name: 'Institution Members',
      attrs: [
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'role', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'campus_id', size: 255 },
        { type: 'str', key: 'department_id', size: 255 },
        { type: 'str', key: 'cohort_id', size: 255 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'institution_assignments',
      name: 'Institution Assignments',
      attrs: [
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'cohort_id', size: 255 },
        { type: 'str', key: 'book_id', size: 255 },
        { type: 'str', key: 'title', size: 255 },
        { type: 'text', key: 'instructions' },
        { type: 'str', key: 'due_at', size: 255 },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'institution_invitations',
      name: 'Institution Invitations',
      attrs: [
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'cohort_id', size: 255 },
        { type: 'str', key: 'email', size: 255 },
        { type: 'str', key: 'role', size: 100 },
        { type: 'str', key: 'token', size: 255 },
        { type: 'str', key: 'expires_at', size: 255 },
        { type: 'str', key: 'accepted_at', size: 255 },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'scholarships',
      name: 'Scholarships',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'category', size: 255 },
        { type: 'str', key: 'location', size: 255 },
        { type: 'bool', key: 'published', defaultVal: true },
        { type: 'text', key: 'description' },
        { type: 'text', key: 'funding' },
        { type: 'text', key: 'eligibility' },
        { type: 'text', key: 'duration' },
        { type: 'text', key: 'programs_covered' },
        { type: 'text', key: 'website' },
        { type: 'text', key: 'cover_url' },
        { type: 'str', key: 'opening_at', size: 255 },
        { type: 'str', key: 'closing_at', size: 255 },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'schools',
      name: 'Schools Catalog',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'category', size: 255 },
        { type: 'str', key: 'location', size: 255 },
        { type: 'bool', key: 'published', defaultVal: true },
        { type: 'text', key: 'description' },
        { type: 'text', key: 'fees' },
        { type: 'text', key: 'programs' },
        { type: 'text', key: 'requirements' },
        { type: 'text', key: 'website' },
        { type: 'text', key: 'cover_url' },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'opportunities',
      name: 'Opportunities',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'provider', size: 255 },
        { type: 'str', key: 'category', size: 255 },
        { type: 'str', key: 'country', size: 255 },
        { type: 'str', key: 'location', size: 255 },
        { type: 'str', key: 'location_mode', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'bool', key: 'published', defaultVal: true },
        { type: 'text', key: 'description' },
        { type: 'text', key: 'funding' },
        { type: 'text', key: 'eligibility' },
        { type: 'text', key: 'duration' },
        { type: 'text', key: 'required_skills' },
        { type: 'text', key: 'requirements' },
        { type: 'text', key: 'career_relevance' },
        { type: 'text', key: 'official_website' },
        { type: 'text', key: 'official_application_url' },
        { type: 'text', key: 'source_url' },
        { type: 'str', key: 'contact_email', size: 255 },
        { type: 'text', key: 'contact_page' },
        { type: 'text', key: 'cover_url' },
        { type: 'str', key: 'deadline', size: 255 },
        { type: 'str', key: 'date_discovered', size: 255 },
        { type: 'str', key: 'last_verified_date', size: 255 },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'announcements',
      name: 'Announcements',
      attrs: [
        { type: 'str', key: 'title', size: 255 },
        { type: 'text', key: 'body' },
        { type: 'str', key: 'audience', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'scheduled_for', size: 255 },
        { type: 'str', key: 'created_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'notifications',
      name: 'Notifications',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'from_user_id', size: 255 },
        { type: 'bool', key: 'to_admin', defaultVal: false },
        { type: 'str', key: 'kind', size: 100 },
        { type: 'str', key: 'title', size: 255 },
        { type: 'text', key: 'body' },
        { type: 'bool', key: 'read', defaultVal: false },
        { type: 'bool', key: 'needs_response', defaultVal: false },
        { type: 'text', key: 'response_json' },
        { type: 'str', key: 'created_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] }
      ]
    },
    {
      id: 'progress',
      name: 'User Progress',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'int', key: 'streak', defaultVal: 0 },
        { type: 'int', key: 'completed_lessons', defaultVal: 0 },
        { type: 'text', key: 'reading_json' },
        { type: 'text', key: 'answers_json' },
        { type: 'text', key: 'achievements_json' },
        { type: 'str', key: 'last_active_date', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] }
      ]
    },
    {
      id: 'assessments',
      name: 'User Assessments',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'section', size: 255 },
        { type: 'float', key: 'score', defaultVal: 0 },
        { type: 'float', key: 'total', defaultVal: 0 },
        { type: 'text', key: 'answers_json' },
        { type: 'str', key: 'completed_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] }
      ]
    },
    {
      id: 'saved_items',
      name: 'Saved Items',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'item_type', size: 100 },
        { type: 'str', key: 'item_id', size: 255 },
        { type: 'str', key: 'created_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] }
      ]
    },
    {
      id: 'audit_log',
      name: 'Audit Log',
      attrs: [
        { type: 'str', key: 'actor_id', size: 255 },
        { type: 'str', key: 'action', size: 255 },
        { type: 'str', key: 'target', size: 255 },
        { type: 'text', key: 'metadata_json' },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'subscriptions',
      name: 'Subscriptions',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'institution_id', size: 255 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'provider', size: 100 },
        { type: 'str', key: 'provider_ref', size: 255 },
        { type: 'int', key: 'seats', defaultVal: 1 },
        { type: 'str', key: 'period_start', size: 255 },
        { type: 'str', key: 'period_end', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] }
      ]
    },
    {
      id: 'payments',
      name: 'Payments & Transactions',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'reference', size: 255 },
        { type: 'str', key: 'provider', size: 100 },
        { type: 'str', key: 'purchase_type', size: 100 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'str', key: 'item_type', size: 100 },
        { type: 'str', key: 'item_id', size: 255 },
        { type: 'str', key: 'item_title', size: 255 },
        { type: 'float', key: 'amount_local', defaultVal: 0 },
        { type: 'float', key: 'amount_usd', defaultVal: 0 },
        { type: 'str', key: 'currency', size: 50 },
        { type: 'float', key: 'fx_rate', defaultVal: 1 },
        { type: 'str', key: 'country', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'raw_json' },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_user_id', type: 'key', attributes: ['user_id'] },
        { key: 'idx_reference', type: 'key', attributes: ['reference'] }
      ]
    },
    {
      id: 'paystack_webhook_events',
      name: 'Paystack Webhook Events',
      attrs: [
        { type: 'str', key: 'reference', size: 255 },
        { type: 'str', key: 'event_type', size: 100 },
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'float', key: 'amount_local', defaultVal: 0 },
        { type: 'str', key: 'currency', size: 50 },
        { type: 'str', key: 'payment_status', size: 100 },
        { type: 'bool', key: 'signature_valid', defaultVal: false },
        { type: 'bool', key: 'subscription_updated', defaultVal: false },
        { type: 'str', key: 'outcome', size: 255 },
        { type: 'text', key: 'payload_json' },
        { type: 'str', key: 'created_at', size: 255 }
      ],
      indexes: [
        { key: 'idx_reference', type: 'key', attributes: ['reference'] }
      ]
    },
    {
      id: 'platform_settings',
      name: 'Platform Global Settings',
      attrs: [
        { type: 'str', key: 'platform_name', size: 255 },
        { type: 'str', key: 'support_email', size: 255 },
        { type: 'bool', key: 'payments_enabled', defaultVal: true },
        { type: 'bool', key: 'dipa_enabled', defaultVal: true },
        { type: 'bool', key: 'test_mode', defaultVal: false },
        { type: 'bool', key: 'pwa_prompt', defaultVal: true },
        { type: 'bool', key: 'demo_video_enabled', defaultVal: false },
        { type: 'str', key: 'demo_video_title', size: 255 },
        { type: 'str', key: 'demo_video_provider', size: 100 },
        { type: 'text', key: 'demo_video_url' },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'portfolio_items',
      name: 'Portfolio Items',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'title', size: 255 },
        { type: 'str', key: 'kind', size: 100 },
        { type: 'text', key: 'description' },
        { type: 'text', key: 'file_path' },
        { type: 'text', key: 'link' },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'dipa_messages',
      name: 'Dipa AI Chat Messages',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'thread_id', size: 255 },
        { type: 'str', key: 'book_id', size: 255 },
        { type: 'str', key: 'role', size: 100 },
        { type: 'text', key: 'content' },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'activity_submissions',
      name: 'Activity Submissions',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'book_id', size: 255 },
        { type: 'str', key: 'activity_type', size: 100 },
        { type: 'str', key: 'category', size: 255 },
        { type: 'str', key: 'category_label', size: 255 },
        { type: 'str', key: 'topic', size: 255 },
        { type: 'str', key: 'level', size: 100 },
        { type: 'text', key: 'case_incident' },
        { type: 'text', key: 'response' },
        { type: 'text', key: 'evaluation' },
        { type: 'float', key: 'score', defaultVal: 0 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'referrals',
      name: 'Referrals',
      attrs: [
        { type: 'str', key: 'learner_id', size: 255 },
        { type: 'str', key: 'referrer_id', size: 255 },
        { type: 'str', key: 'referral_code_used', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'referrers',
      name: 'Referrers',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'full_name', size: 255 },
        { type: 'str', key: 'phone_number', size: 100 },
        { type: 'str', key: 'referral_code', size: 100 },
        { type: 'text', key: 'referral_link' },
        { type: 'str', key: 'password_hash', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'float', key: 'available_balance', defaultVal: 0 },
        { type: 'float', key: 'pending_balance', defaultVal: 0 },
        { type: 'float', key: 'reserved_balance', defaultVal: 0 },
        { type: 'float', key: 'total_earned', defaultVal: 0 },
        { type: 'float', key: 'total_paid_out', defaultVal: 0 },
        { type: 'str', key: 'passkey_credential_id', size: 255 },
        { type: 'text', key: 'passkey_public_key' },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'referral_commissions',
      name: 'Referral Commissions',
      attrs: [
        { type: 'str', key: 'referrer_id', size: 255 },
        { type: 'str', key: 'learner_id', size: 255 },
        { type: 'str', key: 'subscription_plan', size: 100 },
        { type: 'float', key: 'qualifying_amount', defaultVal: 0 },
        { type: 'float', key: 'commission_rate', defaultVal: 0 },
        { type: 'float', key: 'commission_amount', defaultVal: 0 },
        { type: 'str', key: 'currency', size: 50 },
        { type: 'str', key: 'payment_reference', size: 255 },
        { type: 'str', key: 'payment_date', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'settled_at', size: 255 }
      ]
    },
    {
      id: 'referral_withdrawals',
      name: 'Referral Withdrawals',
      attrs: [
        { type: 'str', key: 'referrer_id', size: 255 },
        { type: 'str', key: 'withdrawal_reference', size: 255 },
        { type: 'float', key: 'amount', defaultVal: 0 },
        { type: 'str', key: 'currency', size: 50 },
        { type: 'str', key: 'payout_type', size: 100 },
        { type: 'str', key: 'bank_or_network_name', size: 255 },
        { type: 'str', key: 'account_number', size: 255 },
        { type: 'str', key: 'account_name', size: 255 },
        { type: 'str', key: 'paystack_recipient_code', size: 255 },
        { type: 'str', key: 'paystack_transfer_code', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'failure_reason' },
        { type: 'str', key: 'requested_at', size: 255 },
        { type: 'str', key: 'completed_at', size: 255 }
      ]
    },
    {
      id: 'referrer_payout_details',
      name: 'Referrer Payout Details',
      attrs: [
        { type: 'str', key: 'referrer_id', size: 255 },
        { type: 'str', key: 'payout_type', size: 100 },
        { type: 'str', key: 'bank_or_network_code', size: 100 },
        { type: 'str', key: 'bank_or_network_name', size: 255 },
        { type: 'str', key: 'account_number', size: 255 },
        { type: 'str', key: 'account_name', size: 255 },
        { type: 'str', key: 'paystack_recipient_code', size: 255 },
        { type: 'bool', key: 'is_verified', defaultVal: true },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'user_feedback',
      name: 'User Feedback',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'user_name', size: 255 },
        { type: 'str', key: 'user_email', size: 255 },
        { type: 'str', key: 'user_institution', size: 255 },
        { type: 'str', key: 'user_level', size: 100 },
        { type: 'str', key: 'category', size: 100 },
        { type: 'str', key: 'subject', size: 255 },
        { type: 'text', key: 'message' },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'admin_notes' },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'active_sessions',
      name: 'Active User Sessions',
      attrs: [
        { type: 'str', key: 'user_id', size: 255 },
        { type: 'str', key: 'session_id', size: 255 },
        { type: 'str', key: 'device', size: 255 },
        { type: 'str', key: 'last_seen', size: 255 }
      ]
    },
    {
      id: 'examiner_users',
      name: 'Examiner Users',
      attrs: [
        { type: 'str', key: 'examinerId', size: 255 },
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'email', size: 255 },
        { type: 'str', key: 'role', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'pin', size: 255 },
        { type: 'str', key: 'recoveryCode', size: 255 },
        { type: 'str', key: 'organizationId', size: 255 },
        { type: 'str', key: 'organizationName', size: 255 },
        { type: 'str', key: 'createdAt', size: 255 },
        { type: 'str', key: 'updatedAt', size: 255 }
      ]
    },
    {
      id: 'examiner_organizations',
      name: 'Examiner Organizations',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'code', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'int', key: 'license_seats', defaultVal: 10 },
        { type: 'str', key: 'period_end', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 },
        { type: 'text', key: 'data_json' }
      ]
    },
    {
      id: 'examiner_examinations',
      name: 'Examiner Examinations',
      attrs: [
        { type: 'str', key: 'name', size: 255 },
        { type: 'str', key: 'code', size: 100 },
        { type: 'str', key: 'organization_id', size: 255 },
        { type: 'str', key: 'academic_year', size: 100 },
        { type: 'str', key: 'subject', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'questions_json' },
        { type: 'text', key: 'candidates_json' },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'str', key: 'updated_at', size: 255 },
        { type: 'text', key: 'data_json' }
      ]
    },
    {
      id: 'examiner_capture_sessions',
      name: 'Examiner Capture Sessions',
      attrs: [
        { type: 'str', key: 'session_id', size: 255 },
        { type: 'text', key: 'data_json' },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'examiner_submissions',
      name: 'Examiner Submissions',
      attrs: [
        { type: 'str', key: 'exam_id', size: 255 },
        { type: 'str', key: 'candidate_id', size: 255 },
        { type: 'text', key: 'pages_json' },
        { type: 'float', key: 'total_score', defaultVal: 0 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'marked_by', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'text', key: 'data_json' }
      ]
    },
    {
      id: 'examiner_marking_items',
      name: 'Examiner Marking Items',
      attrs: [
        { type: 'str', key: 'organization_id', size: 255 },
        { type: 'str', key: 'exam_id', size: 255 },
        { type: 'str', key: 'script_id', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'data_json' },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'examiner_marking_claims',
      name: 'Examiner Marking Claims',
      attrs: [
        { type: 'str', key: 'item_id', size: 255 },
        { type: 'str', key: 'examiner_id', size: 255 },
        { type: 'str', key: 'claimed_at', size: 255 }
      ]
    },
    {
      id: 'examiner_moderations',
      name: 'Examiner Moderations',
      attrs: [
        { type: 'str', key: 'organization_id', size: 255 },
        { type: 'str', key: 'exam_id', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'data_json' },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'examiner_results',
      name: 'Examiner Results',
      attrs: [
        { type: 'str', key: 'organization_id', size: 255 },
        { type: 'str', key: 'exam_id', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'data_json' },
        { type: 'str', key: 'updated_at', size: 255 }
      ]
    },
    {
      id: 'examiner_audit_logs',
      name: 'Examiner Audit Logs',
      attrs: [
        { type: 'str', key: 'organization_id', size: 255 },
        { type: 'str', key: 'exam_id', size: 255 },
        { type: 'str', key: 'action', size: 255 },
        { type: 'text', key: 'data_json' },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'examiner_feedback',
      name: 'Examiner Feedback',
      attrs: [
        { type: 'str', key: 'examiner_id', size: 255 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'text', key: 'data_json' },
        { type: 'str', key: 'created_at', size: 255 }
      ]
    },
    {
      id: 'examiner_subscriptions',
      name: 'Examiner Subscriptions',
      attrs: [
        { type: 'str', key: 'organization_id', size: 255 },
        { type: 'str', key: 'plan', size: 100 },
        { type: 'str', key: 'status', size: 100 },
        { type: 'str', key: 'payment_ref', size: 255 },
        { type: 'str', key: 'period_start', size: 255 },
        { type: 'str', key: 'period_end', size: 255 },
        { type: 'str', key: 'created_at', size: 255 },
        { type: 'float', key: 'amount_usd', defaultVal: 0 }
      ]
    }
  ];

  for (const col of collections) {
    await safeCreateCollection(col.id, col.name, [
      Permission.read(Role.any()),
      Permission.create(Role.any()),
      Permission.update(Role.any()),
      Permission.delete(Role.any())
    ]);

    for (const attr of col.attrs) {
      if (attr.type === 'str') {
        await safeCreateStringAttr(col.id, attr.key, attr.size || 255, attr.required || false, attr.defaultVal || null);
      } else if (attr.type === 'text') {
        await safeCreateTextAttr(col.id, attr.key, attr.required || false, attr.defaultVal || null);
      } else if (attr.type === 'bool') {
        await safeCreateBoolAttr(col.id, attr.key, attr.required || false, attr.defaultVal ?? false);
      } else if (attr.type === 'int') {
        await safeCreateIntAttr(col.id, attr.key, attr.required || false, attr.defaultVal ?? 0);
      } else if (attr.type === 'float') {
        await safeCreateFloatAttr(col.id, attr.key, attr.required || false, attr.defaultVal ?? 0);
      }
    }

    if (col.indexes) {
      for (const idx of col.indexes) {
        await safeCreateIndex(col.id, idx.key, idx.type, idx.attributes, idx.orders || ['ASC']);
      }
    }
  }

  // Attempt Web Platform Provisioning (as.amineva.com)
  try {
    const res = await fetch(`${ENDPOINT}/projects/${PROJECT_ID}/platforms`, {
      method: 'POST',
      headers: {
        'X-Appwrite-Project': PROJECT_ID,
        'X-Appwrite-Key': API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        platformId: 'adesua-web',
        type: 'web',
        name: 'Adesua Web (as.amineva.com)',
        key: 'as.amineva.com',
        hostname: 'as.amineva.com',
      }),
    });
    const pData = await res.json().catch(() => null);
    if (res.ok) {
      console.log(`[Platform] Successfully registered Web Platform 'as.amineva.com'`);
    } else if (pData?.code === 409) {
      console.log(`[Platform] Web Platform 'as.amineva.com' already configured.`);
    } else {
      console.log(`[Platform Info] Appwrite platform registration status ${res.status}:`, pData?.message || 'Note: Add as.amineva.com via Appwrite Console Settings -> Platforms.');
    }
  } catch (pErr: any) {
    console.log(`[Platform Info] Web platform setup note:`, pErr.message);
  }

  console.log('=== Provisioning Complete! ===');
}

main().catch((err) => {
  console.error('Fatal Error during provisioning:', err);
});

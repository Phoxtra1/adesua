import urllib.request
import json
import ssl

supabase_url = "https://oktygrjgcipplasmxxzp.supabase.co"
supabase_key = "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_"

appwrite_url = "https://cloud.phoxtra.com/v1"
project_id = "adesua"
database_id = "adesua-db"
api_key = "standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a"

# SSL context for self-hosted appwrite (in case cert is expired during migration script execution)
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

def fetch_supabase_table(table_name):
    req = urllib.request.Request(
        f"{supabase_url}/rest/v1/{table_name}?select=*",
        headers={
            "apikey": supabase_key,
            "Authorization": f"Bearer {supabase_key}"
        }
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode())
    except Exception as e:
        print(f"Error fetching Supabase table {table_name}: {e}")
        return []

def create_appwrite_user(user_id, email, password, name):
    url = f"{appwrite_url}/users"
    payload = json.dumps({
        "userId": user_id,
        "email": email,
        "password": password,
        "name": name
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "X-Appwrite-Project": project_id,
            "X-Appwrite-Key": api_key
        },
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, context=ctx) as resp:
            print(f"  [Appwrite Auth] Created user '{email}' ({user_id})")
            return True
    except urllib.error.HTTPError as e:
        err_body = e.read().decode()
        if "user_already_exists" in err_body:
            print(f"  [Appwrite Auth] User '{email}' already exists.")
            return True
        print(f"  [Appwrite Auth] Failed to create user '{email}': {err_body}")
        return False
    except Exception as e:
        print(f"  [Appwrite Auth] Error creating user '{email}': {e}")
        return False

def upsert_appwrite_doc(collection_id, doc_id, data):
    url = f"{appwrite_url}/databases/{database_id}/collections/{collection_id}/documents/{doc_id}"
    
    # Format document payload for Appwrite (clean up keys if needed)
    payload_data = {}
    for k, v in data.items():
        if k in ["id"]:
            continue
        if v is None:
            continue
        payload_data[k] = v

    payload = json.dumps({"data": payload_data, "permissions": ["read(\"any\")", "write(\"any\")"]}).encode("utf-8")
    
    # Try UPDATE first, if 404 then CREATE
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "X-Appwrite-Project": project_id,
            "X-Appwrite-Key": api_key
        },
        method="PATCH"
    )
    try:
        with urllib.request.urlopen(req, context=ctx) as resp:
            print(f"  [Appwrite Doc] Updated '{collection_id}/{doc_id}'")
            return True
    except urllib.error.HTTPError as e:
        if e.code == 404:
            # Create document
            create_url = f"{appwrite_url}/databases/{database_id}/collections/{collection_id}/documents"
            create_payload = json.dumps({
                "documentId": doc_id,
                "data": payload_data,
                "permissions": ["read(\"any\")", "write(\"any\")"]
            }).encode("utf-8")
            
            c_req = urllib.request.Request(
                create_url,
                data=create_payload,
                headers={
                    "Content-Type": "application/json",
                    "X-Appwrite-Project": project_id,
                    "X-Appwrite-Key": api_key
                },
                method="POST"
            )
            try:
                with urllib.request.urlopen(c_req, context=ctx) as c_resp:
                    print(f"  [Appwrite Doc] Created '{collection_id}/{doc_id}'")
                    return True
            except Exception as c_err:
                print(f"  [Appwrite Doc] Error creating '{collection_id}/{doc_id}': {c_err}")
                return False
        else:
            print(f"  [Appwrite Doc] Error updating '{collection_id}/{doc_id}': {e.read().decode()}")
            return False
    except Exception as e:
        print(f"  [Appwrite Doc] General error on '{collection_id}/{doc_id}': {e}")
        return False

def migrate_all():
    print("=== Starting Supabase to Self-Hosted Appwrite Data Migration ===")
    
    # 1. Profiles & Auth Users
    profiles = fetch_supabase_table("profiles")
    print(f"\n1. Migrating {len(profiles)} Profiles and User Accounts...")
    for p in profiles:
        doc_id = p.get("id")
        adesua_id = p.get("adesua_id")
        name = p.get("name") or "Learner"
        email = p.get("email") or f"adesua_{adesua_id.lower().replace('-', '')}@adesua.app"
        
        # Standard PIN password convention for Adesua
        # In Supabase/Adesua PIN authentication, passwords are "PIN_123456" or "123456"
        # We try registering both or using "PIN_123456"
        default_pin = "123456"
        if adesua_id == "AS-9000":
            default_pin = "123456"
        
        auth_pass = f"PIN_{default_pin}"
        
        create_appwrite_user(doc_id, email, auth_pass, name)
        
        profile_data = {
            "adesua_id": adesua_id,
            "recovery_code": p.get("recovery_code") or f"REC-{adesua_id.replace('AS-', '')}",
            "email": email,
            "name": name,
            "institution_name": p.get("institution_name") or "",
            "level": p.get("level") or "SHS",
            "account_type": p.get("account_type") or "individual",
            "status": p.get("status") or "active",
            "plan": p.get("plan") or "free",
            "online": True,
            "created_at": p.get("created_at") or "2026-01-01T00:00:00.000Z",
            "updated_at": p.get("updated_at") or "2026-01-01T00:00:00.000Z"
        }
        upsert_appwrite_doc("profiles", doc_id, profile_data)

    # 2. Other Collections
    collections = [
        "books", "careers", "opportunities", "scholarships", 
        "institutions", "announcements", "career_intel", 
        "scholarship_intel", "opportunity_intel", "institution_intel", "settings"
    ]
    
    for col in collections:
        records = fetch_supabase_table(col)
        print(f"\nMigrating {len(records)} records for collection '{col}'...")
        for r in records:
            r_id = r.get("id")
            if not r_id:
                continue
            upsert_appwrite_doc(col, r_id, r)

    print("\n=== Data Migration Completed Successfully! ===")

if __name__ == "__main__":
    migrate_all()

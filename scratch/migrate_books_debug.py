import urllib.request
import json
import ssl

supabase_url = "https://oktygrjgcipplasmxxzp.supabase.co"
supabase_key = "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_"

appwrite_url = "https://cloud.phoxtra.com/v1"
project_id = "adesua"
database_id = "adesua-db"
api_key = "standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# Fetch Appwrite allowed attributes for 'books'
req_attr = urllib.request.Request(
    f"{appwrite_url}/databases/{database_id}/collections/books/attributes",
    headers={"X-Appwrite-Project": project_id, "X-Appwrite-Key": api_key}
)
with urllib.request.urlopen(req_attr, context=ctx) as resp:
    attr_data = json.loads(resp.read().decode())
    allowed_attrs = set(a.get("key") for a in attr_data.get("attributes", []))

# Fetch Supabase books
req = urllib.request.Request(
    f"{supabase_url}/rest/v1/books?select=*",
    headers={"apikey": supabase_key, "Authorization": f"Bearer {supabase_key}"}
)
with urllib.request.urlopen(req) as resp:
    sb_books = json.loads(resp.read().decode())

print(f"Migrating {len(sb_books)} books to Appwrite...")

json_mappings = {
    "lessons": "lessons_json",
    "versions": "versions_json",
    "lesson_source": "lesson_source_json",
    "manifest": "manifest_json",
    "source_sections": "source_sections_json"
}

for i, b in enumerate(sb_books, 1):
    doc_id = b.get("id")
    title = b.get("title")
    
    transformed = dict(b)
    for src_key, target_key in json_mappings.items():
        if src_key in transformed and target_key in allowed_attrs:
            val = transformed.pop(src_key)
            transformed[target_key] = json.dumps(val) if isinstance(val, (list, dict)) else str(val or "")
            
    payload_data = {}
    for k, v in transformed.items():
        if k in ["id", "$id", "$createdAt", "$updatedAt", "$permissions", "$collectionId", "$databaseId"]:
            continue
        if v is None:
            continue
        if allowed_attrs and k not in allowed_attrs:
            continue
        payload_data[k] = v

    url = f"{appwrite_url}/databases/{database_id}/collections/books/documents/{doc_id}"
    payload = json.dumps({"data": payload_data, "permissions": ["read(\"any\")", "write(\"any\")"]}).encode("utf-8")
    
    req_put = urllib.request.Request(
        url, data=payload,
        headers={"Content-Type": "application/json", "X-Appwrite-Project": project_id, "X-Appwrite-Key": api_key},
        method="PATCH"
    )
    try:
        with urllib.request.urlopen(req_put, context=ctx) as resp:
            print(f"[{i}/{len(sb_books)}] Updated book '{title}' ({doc_id})")
    except urllib.error.HTTPError as e:
        if e.code in [404, 400]:
            create_url = f"{appwrite_url}/databases/{database_id}/collections/books/documents"
            create_payload = json.dumps({"documentId": doc_id, "data": payload_data, "permissions": ["read(\"any\")", "write(\"any\")"]}).encode("utf-8")
            c_req = urllib.request.Request(
                create_url, data=create_payload,
                headers={"Content-Type": "application/json", "X-Appwrite-Project": project_id, "X-Appwrite-Key": api_key},
                method="POST"
            )
            try:
                with urllib.request.urlopen(c_req, context=ctx) as c_resp:
                    print(f"[{i}/{len(sb_books)}] Created book '{title}' ({doc_id})")
            except urllib.error.HTTPError as c_e:
                print(f"[{i}/{len(sb_books)}] ERROR creating book '{title}' ({doc_id}): {c_e.read().decode()}")
            except Exception as c_err:
                print(f"[{i}/{len(sb_books)}] Exception creating book '{title}' ({doc_id}): {c_err}")
        else:
            print(f"[{i}/{len(sb_books)}] ERROR updating book '{title}' ({doc_id}): {e.read().decode()}")
    except Exception as e:
        print(f"[{i}/{len(sb_books)}] Exception on book '{title}' ({doc_id}): {e}")

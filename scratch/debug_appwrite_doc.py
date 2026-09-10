import urllib.request
import json
import ssl

appwrite_url = "https://cloud.phoxtra.com/v1"
project_id = "adesua"
database_id = "adesua-db"
api_key = "standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# 1. Fetch collection attributes
def get_attributes(collection_id):
    url = f"{appwrite_url}/databases/{database_id}/collections/{collection_id}/attributes"
    req = urllib.request.Request(
        url,
        headers={
            "X-Appwrite-Project": project_id,
            "X-Appwrite-Key": api_key
        }
    )
    try:
        with urllib.request.urlopen(req, context=ctx) as resp:
            data = json.loads(resp.read().decode())
            attrs = [a.get("key") for a in data.get("attributes", [])]
            print(f"Collection '{collection_id}' attributes: {attrs}")
            return set(attrs)
    except Exception as e:
        print(f"Error fetching attributes for {collection_id}: {e}")
        return set()

# 2. Try creating a document and capture exact 400 error body
def test_create_doc(collection_id):
    allowed_attrs = get_attributes(collection_id)
    supabase_url = "https://oktygrjgcipplasmxxzp.supabase.co"
    supabase_key = "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_"
    
    req = urllib.request.Request(
        f"{supabase_url}/rest/v1/{collection_id}?select=*&limit=1",
        headers={"apikey": supabase_key, "Authorization": f"Bearer {supabase_key}"}
    )
    with urllib.request.urlopen(req) as resp:
        records = json.loads(resp.read().decode())
    
    if not records:
        print(f"No records in Supabase for {collection_id}")
        return
        
    r = records[0]
    r_id = r.get("id")
    print(f"Sample Supabase record keys for {collection_id}: {list(r.keys())}")
    
    # Filter payload data to allowed attributes
    payload_data = {}
    for k, v in r.items():
        if k in ["id", "created_at", "updated_at"] and k not in allowed_attrs:
            continue
        if v is None:
            continue
        if k in allowed_attrs:
            payload_data[k] = v
        else:
            print(f"  [Skipping unknown attribute] '{k}'")
            
    create_url = f"{appwrite_url}/databases/{database_id}/collections/{collection_id}/documents"
    create_payload = json.dumps({
        "documentId": r_id.replace("-", "_") if False else r_id,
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
            print(f" SUCCESS creating document in '{collection_id}'!")
    except urllib.error.HTTPError as e:
        print(f" HTTPError {e.code}: {e.read().decode()}")

if __name__ == "__main__":
    test_create_doc("books")

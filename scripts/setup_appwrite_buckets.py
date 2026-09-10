import urllib.request
import json
import ssl

appwrite_url = "https://cloud.phoxtra.com/v1"
project_id = "adesua"
api_key = "standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

buckets = [
    {"id": "covers", "name": "Covers & Thumbnails"},
    {"id": "materials", "name": "Learning Materials & Books"},
    {"id": "verification", "name": "Verification Documents"},
    {"id": "avatars", "name": "User Avatars & Photos"},
    {"id": "portfolio", "name": "Learner Portfolio Files"},
    {"id": "branding", "name": "Platform Branding Assets"},
]

def create_bucket(b):
    url = f"{appwrite_url}/storage/buckets"
    payload = json.dumps({
        "bucketId": b["id"],
        "name": b["name"],
        "permissions": ["read(\"any\")", "write(\"any\")"],
        "fileSecurity": False,
        "enabled": True,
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
            print(f" Successfully created bucket '{b['id']}' ({b['name']})")
            return True
    except urllib.error.HTTPError as e:
        err = e.read().decode()
        if "storage_bucket_already_exists" in err or "already exists" in err:
            print(f" Bucket '{b['id']}' already exists.")
            return True
        print(f" Failed to create bucket '{b['id']}': {err}")
        return False
    except Exception as e:
        print(f" Error creating bucket '{b['id']}': {e}")
        return False

def setup_all_buckets():
    print("=== Provisioning Appwrite Storage Buckets ===")
    for b in buckets:
        create_bucket(b)
    print("\n=== Storage Bucket Provisioning Completed ===")

if __name__ == "__main__":
    setup_all_buckets()

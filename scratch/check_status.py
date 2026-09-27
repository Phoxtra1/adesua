import urllib.request
import json
import ssl

url = 'https://cloud.phoxtra.com/v1'
project = 'adesua'
db_id = 'adesua-db'
api_key = 'standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a'

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

cols = ['books', 'careers', 'opportunities', 'scholarships', 'institutions', 'schools', 'profiles', 'platform_settings']

for c in cols:
    req = urllib.request.Request(
        f"{url}/databases/{db_id}/collections/{c}/documents",
        headers={
            "X-Appwrite-Project": project,
            "X-Appwrite-Key": api_key
        }
    )
    try:
        with urllib.request.urlopen(req, context=ctx) as resp:
            data = json.loads(resp.read().decode())
            print(f"Collection '{c}': {data.get('total', 0)} documents")
    except urllib.error.HTTPError as e:
        print(f"Collection '{c}': HTTP {e.code}")
    except Exception as e:
        print(f"Collection '{c}': Error {e}")

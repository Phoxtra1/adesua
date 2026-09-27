import urllib.request
import json

supabase_url = "https://oktygrjgcipplasmxxzp.supabase.co"
supabase_key = "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_"

appwrite_url = "https://cloud.phoxtra.com/v1"
project_id = "adesua"
database_id = "adesua-db"
api_key = "standard_93732d0b1ad8159f7655d2f3c1e975f77244519a771f2ab4478cec4d14d878046439e77149dce86b20bdf0e7c3f82726f216f1ce8d403ea4bcbc11e87c262ac9062b07a43aea52c7223691fc2e31e54f7240710a34a31d480e4b06e24abf501ee3e232d8ee16ed996896ffe8381f397f7b0757f075a827acb71acb45151b790a"

# Fetch Supabase books
req = urllib.request.Request(
    f"{supabase_url}/rest/v1/books?select=*",
    headers={"apikey": supabase_key, "Authorization": f"Bearer {supabase_key}"}
)
with urllib.request.urlopen(req) as resp:
    sb_books = json.loads(resp.read().decode())

print(f"Supabase Total Books: {len(sb_books)}")
for b in sb_books:
    title = b.get("title")
    b_id = b.get("id")
    print(f"ID: {b_id} | Title: {title}")

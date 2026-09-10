import urllib.request
import json

supabase_url = "https://oktygrjgcipplasmxxzp.supabase.co"
supabase_key = "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_"

tables = [
    "profiles", "users", "books", "careers", "opportunities", "scholarships", 
    "institutions", "schools", "announcements", "saved_items", "progress", 
    "notifications", "assessments", "settings", "platform_settings"
]

for t in tables:
    req = urllib.request.Request(
        f"{supabase_url}/rest/v1/{t}?select=count",
        headers={"apikey": supabase_key, "Authorization": f"Bearer {supabase_key}", "Prefer": "count=exact"}
    )
    try:
        with urllib.request.urlopen(req) as resp:
            cr = resp.headers.get("Content-Range")
            print(f"Supabase table '{t}': Count = {cr}")
    except Exception as e:
        print(f"Supabase table '{t}': Error = {e}")

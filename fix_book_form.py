import re

with open("src/components/admin/BookForm.tsx", "r") as f:
    content = f.read()

# Add level
content = re.sub(
    r'kind: "third_party",',
    'kind: "third_party",\n        level: "General",',
    content
)

# Replace 'is_published: true' with 'status: "published"'
content = re.sub(
    r'is_published: true,',
    'status: "published",',
    content
)

with open("src/components/admin/BookForm.tsx", "w") as f:
    f.write(content)

import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# Filter LIBRARY_CATEGORIES in rendering
content = re.sub(
    r'\{LIBRARY_CATEGORIES\.map\(\(c\) => \(',
    '{LIBRARY_CATEGORIES.filter(c => !["novels", "poems", "drama", "stories", "general"].includes(c.key)).map((c) => (',
    content
)

# Also fix the Content Type options
content = re.sub(
    r'<SelectItem value="adesua">Adesua Original</SelectItem>\s*<SelectItem value="third_party">Third Party Publication</SelectItem>\s*<SelectItem value="external">External Source</SelectItem>',
    '<SelectItem value="adesua">Adesua Original</SelectItem>\n                      <SelectItem value="external">External Source</SelectItem>',
    content
)

with open("src/pages/admin/Materials.tsx", "w") as f:
    f.write(content)

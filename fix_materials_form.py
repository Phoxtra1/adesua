import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# 1. Update Content Type options
# Change <SelectItem value="third_party">Third Party Publication</SelectItem> and set kind to "adesua" or "external"
content = re.sub(
    r'<SelectItem value="adesua">Adesua Original</SelectItem>\s*<SelectItem value="third_party">Third Party Publication</SelectItem>\s*<SelectItem value="external">External Source</SelectItem>',
    '<SelectItem value="adesua">Adesua Original</SelectItem>\n                      <SelectItem value="external">External Source</SelectItem>',
    content
)

# 2. Remove Single Purchase Price
content = re.sub(
    r'\{kind === "third_party" && \([\s\S]*?\}',
    '',
    content
)
# Wait, let's just use regex more precisely.

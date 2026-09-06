import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# Remove Single Purchase Price block
content = re.sub(
    r'<div className="space-y-1">\s*<Label htmlFor="m-price" className="font-bold">Single-Purchase Price \(USD\)</Label>\s*<Input id="m-price" type="number" min=\{0\} value=\{price\} onChange=\{\(e\) => setPrice\(e\.target\.value\)\} className="h-10 text-xs" placeholder="0 for Free" />\s*\{kind === "third_party" && \(\s*<p className="text-\[10px\] text-muted-foreground">Purchased directly via Paystack checkout\.</p>\s*\)\}\s*</div>',
    '',
    content
)

with open("src/pages/admin/Materials.tsx", "w") as f:
    f.write(content)

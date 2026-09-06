import re

with open('src/pages/dashboard/BookReader.tsx', 'r') as f:
    content = f.read()

imports = re.findall(r'^import .*', content, flags=re.MULTILINE)
for imp in imports:
    print(imp)

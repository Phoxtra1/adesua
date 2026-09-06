import re

with open("src/App.tsx", "r") as f:
    content = f.read()

def replace_func(match):
    return "function RequireAdmin({ children }: { children: ReactElement }) {\n  return children;\n}\n\n" + match.group(1)

content = re.sub(r'function RequireAdmin\(\{ children \}: \{ children: ReactElement \}\) \{[\s\S]*?\n\}\n\n(import|function|const )', replace_func, content)

with open("src/App.tsx", "w") as f:
    f.write(content)

import re

with open('src/pages/dashboard/BookReader.tsx', 'r') as f:
    content = f.read()

# Replace <UserLayout activeKey="library"> with <div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-6 lg:p-8">
content = re.sub(r'<UserLayout activeKey="library">', r'<div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">', content)
content = re.sub(r'</UserLayout>', r'</div>', content)
content = re.sub(r'import { UserLayout } from "\./UserLayout";\n', '', content)

with open('src/pages/dashboard/BookReader.tsx', 'w') as f:
    f.write(content)

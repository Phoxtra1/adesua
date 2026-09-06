import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# Add import statement
content = re.sub(r'import \{ splitIntoLessons \} from "@/lib/contentFormat";', 'import { splitIntoLessons } from "@/lib/contentFormat";\nimport { BookForm } from "@/components/admin/BookForm";', content)

# Add the component at the end
content = re.sub(r'(</AdminLayout>\s*\);\s*\})', r'  <BookForm open={bookFormOpen} onOpenChange={setBookFormOpen} />\n    \1', content)

with open("src/pages/admin/Materials.tsx", "w") as f:
    f.write(content)

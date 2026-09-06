import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# Add bookFormOpen state variable
content = re.sub(r'const \[open, setOpen\] = useState\(false\);', 'const [open, setOpen] = useState(false);\n  const [bookFormOpen, setBookFormOpen] = useState(false);', content)

# Add Book button next to Add New Material
book_button = """          <Button onClick={() => setBookFormOpen(true)} className="font-bold text-xs px-4 border-blue-200 text-[#2563EB] bg-blue-50 hover:bg-blue-100" variant="outline">
            <Plus className="h-4 w-4 mr-1.5" /> Book
          </Button>"""

content = re.sub(r'<Button onClick=\{\(\) => handleOpenForm\(\)\} className="action-bg font-bold text-xs px-4">\s*<Plus className="h-4 w-4 mr-1\.5" /> Add New Material\s*</Button>', f'{book_button}\n          <Button onClick={{() => handleOpenForm()}} className="action-bg font-bold text-xs px-4">\n            <Plus className="h-4 w-4 mr-1.5" /> Add New Material\n          </Button>', content)

with open("src/pages/admin/Materials.tsx", "w") as f:
    f.write(content)

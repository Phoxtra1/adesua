import re

with open("src/pages/dashboard/BookReader.tsx", "r") as f:
    content = f.read()

# Only allow download if documentUrl is PDF or EPUB. Do not show download button if it's DOCX (or any other unsupported format).
replacement = """
              {(!documentUrl.toLowerCase().endswith('.docx') && !documentUrl.toLowerCase().endswith('.doc')) && (
                <a href={documentUrl} target="_blank" rel="noopener noreferrer" download>
                  <Button variant="outline" size="sm" className="text-xs gap-1.5 font-bold">
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </a>
              )}
"""

content = re.sub(
    r'<a href=\{documentUrl\} target="_blank" rel="noopener noreferrer" download>[\s\S]*?</a>',
    replacement.strip(),
    content
)

with open("src/pages/dashboard/BookReader.tsx", "w") as f:
    f.write(content)

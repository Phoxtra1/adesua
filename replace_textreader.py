import re

with open('src/pages/dashboard/BookReader.tsx', 'r') as f:
    content = f.read()

# 1. Remove viewMode state
content = re.sub(r'  const \[viewMode, setViewMode\] = useState<"pdf" \| "text">\([^)]*\);\n', '', content)

# 2. Remove the "Document View" and "Text Reader" buttons block.
# It starts at `{documentUrl && (` and ends at `)}` right before `<ListenButton`
content = re.sub(
    r'\{documentUrl && \(\s*<div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border">.*?<BookOpen className="h-3\.5 w-3\.5 mr-1" /> Text Reader\s*</Button>\s*</div>\s*\)}',
    '',
    content,
    flags=re.DOTALL
)

# 3. Simplify the rendering logic for the book content.
# Right now we have:
# {viewMode === "pdf" && documentUrl ? ( ...pdf stuff... ) : ( ...text stuff... )}
# We want to replace this to just:
# {documentUrl ? ( ...pdf stuff... ) : ( <EmptyState title="Book file missing" description="This book has no uploaded document file." /> )}
# Wait, let's actually just remove the text block first.

# We will just write a script to rewrite BookReader.tsx completely since there are many things to remove.

import re

with open('src/lib/types.ts', 'r') as f:
    content = f.read()

# Revert assessments in SavedState back to string[] to avoid compilation/logic errors, because we use progress.assessments now
content = content.replace("  assessments: { id: string; careerId: string; report: any }[];", "  assessments: string[];")

with open('src/lib/types.ts', 'w') as f:
    f.write(content)

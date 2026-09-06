import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# Remove state variables
content = re.sub(r'const \[caseBuilderOpen, setCaseBuilderOpen\] = useState\(false\);\n\s*const \[caseTargetBook, setCaseTargetBook\] = useState<Book \| null>\(null\);\n', '', content)

# Remove button
content = re.sub(r'<Button\s*variant="outline"\s*onClick=\{\(\) => \{\s*setCaseTargetBook\(null\);\s*setCaseBuilderOpen\(true\);\s*\}\}\s*className="font-bold text-xs px-4 border-purple-200 text-\[\#5B3E96\] bg-purple-50 hover:bg-purple-100"\s*>\s*<Sparkles className="h-4 w-4 mr-1\.5" /> No-Code Case Activity Builder\s*</Button>', '', content)

# Remove component usage
content = re.sub(r'<CaseStudyBuilderDialog\s*open=\{caseBuilderOpen\}\s*onOpenChange=\{setCaseBuilderOpen\}\s*defaultValues=\{caseTargetBook \? \{[^\}]*\} : undefined\}\s*/>', '', content)

with open("src/pages/admin/Materials.tsx", "w") as f:
    f.write(content)

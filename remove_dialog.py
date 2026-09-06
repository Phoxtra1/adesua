import re

with open("src/pages/admin/Materials.tsx", "r") as f:
    content = f.read()

# Remove the component usage which spans multiple lines
content = re.sub(r'<CaseStudyBuilderDialog[^>]*/>', '', content)
content = re.sub(r'omponents/admin/CaseStudyBuilderDialog";/d', '', content)
content = re.sub(r'import \{ CaseStudyBuilderDialog \} from "@/components/admin/CaseStudyBuilderDialog";', '', content)

# I saw another CaseStudyBuilderDialog usage at line 982. Let's make sure it's removed
content = re.sub(r'<CaseStudyBuilderDialog[\s\S]*?/>', '', content)


with open("src/pages/admin/Materials.tsx", "w") as f:
    f.write(content)

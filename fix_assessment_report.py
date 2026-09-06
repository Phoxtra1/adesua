import re

with open('src/lib/types.ts', 'r') as f:
    content = f.read()

# Replace string[] with an object array
content = content.replace("  assessments: string[];", "  assessments: { id: string; careerId: string; report: any }[];")

with open('src/lib/types.ts', 'w') as f:
    f.write(content)

with open('src/lib/store.ts', 'r') as f:
    content = f.read()

# Now we need to define `saveAssessmentReport` in the store instead of using `toggleSaved` for assessments.
new_interface = """  toggleSaved: (kind: keyof Omit<SavedState, "assessments">, id: string) => Promise<void>;
  saveAssessmentReport: (careerId: string, report: any) => Promise<void>;"""
content = re.sub(r'  toggleSaved: \(kind: keyof SavedState, id: string\) => Promise<void>;', new_interface, content)

new_impl = """  toggleSaved: async (kind, id) => {
    const userId = get().currentUserId;
    if (!userId) return;
    const current = get().saved[userId] ?? emptySaved;
    const itemType = savedKindToType[kind as keyof typeof savedKindToType];
    if ((current[kind] as string[]).includes(id)) {
      await supabase
        .from("saved_items")
        .delete()
        .eq("user_id", userId)
        .eq("item_type", itemType)
        .eq("item_id", id);
    } else {
      await supabase
        .from("saved_items")
        .insert({ user_id: userId, item_type: itemType, item_id: id });
    }
    await get().refresh();
  },

  saveAssessmentReport: async (careerId, report) => {
    const userId = get().currentUserId;
    if (!userId) return;

    // Convert report to JSON string and store in saved_items metadata (if possible) or assessments.
    // Wait, we can use the `assessments` table for this!
    // `recordAssessment` already writes to `assessments` table.
    // "await supabase.from('assessments').insert({ user_id: userId, section, score, total, answers });"
    // Let's use `assessments` table and serialize report into `answers` JSON.
    await supabase.from("assessments").insert({
      user_id: userId,
      section: "Dipa Career Assessment: " + careerId,
      score: report.suitabilityScore || 0,
      total: 100,
      answers: report
    });
    await get().refresh();
  },"""
content = re.sub(r'  toggleSaved: async \(kind, id\) => \{.*?\n  \},', new_impl, content, flags=re.DOTALL)

with open('src/lib/store.ts', 'w') as f:
    f.write(content)

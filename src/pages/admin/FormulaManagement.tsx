import { useState, useMemo } from "react";
import { AdminLayout } from "@/pages/admin/AdminLayout";
import {
  getAllFormulas,
  saveCustomFormula,
  deleteCustomFormula,
  saveCustomCategory,
  getStoredCategories,
  deleteStoredCategory,
  getStoredSubjects,
  saveCustomSubject,
  deleteStoredSubject,
  filterFormulas,
  getTopicsForSubject,
  getEffectiveContentType,
  resolveDefaultContentType,
  type FormulaItem,
  type EducationLevel,
  type QuestionDifficulty,
  type ContentType,
} from "@/lib/formulaData";
import { askDipa } from "@/services/dipaChatService";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Plus,
  Search,
  BookOpen,
  Pencil,
  Trash2,
  Sparkles,
  Layers,
  GraduationCap,
  FolderPlus,
  Book,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";

export default function FormulaManagement() {
  const [formulas, setFormulas] = useState<FormulaItem[]>(() => getAllFormulas());
  const [categories, setCategories] = useState<string[]>(() => getStoredCategories());
  const [subjects, setSubjects] = useState<string[]>(() => getStoredSubjects());
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");

  // Category & Subject Management Modal States
  const [manageCatModalOpen, setManageCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const [manageSubjModalOpen, setManageSubjModalOpen] = useState(false);
  const [newSubjName, setNewSubjName] = useState("");

  // Formula Editor Modal State
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingFormula, setEditingFormula] = useState<Partial<FormulaItem>>({
    id: "",
    title: "",
    category: "Physics",
    subject: "Physics",
    level: "JHS",
    topic: "",
    summary: "",
    formulaDisplay: "",
    description: "",
    contentType: undefined,
    ruleOrPrinciple: "",
    frameworkSteps: [""],
    modelExample: "",
    meaningOfSymbols: [{ symbol: "x", meaning: "Variable x", unit: "" }],
    units: "",
    whenToUse: [""],
    conditions: [""],
    stepByStepGuide: [""],
    isNonMathMethod: false,
    workedExamples: [{ title: "Worked Example (Easy)", difficulty: "Easy", problem: "", solutionSteps: [""], finalAnswer: "" }],
    practiceQuestions: [{ id: "q1", question: "", difficulty: "Easy", options: ["", "", "", ""], correctAnswer: "", explanation: "" }],
    realWorldApplication: "",
    status: "published",
  });

  const [hasUnsavedManualEdits, setHasUnsavedManualEdits] = useState(false);
  const [isGeneratingDipa, setIsGeneratingDipa] = useState(false);
  const [activeDifficulty, setActiveDifficulty] = useState<QuestionDifficulty>("Easy");

  const availableTopics = useMemo(() => {
    return getTopicsForSubject(editingFormula.subject || "");
  }, [editingFormula.subject]);

  const effectiveContentType = useMemo(() => {
    return getEffectiveContentType({
      subject: editingFormula.subject,
      topic: editingFormula.topic,
      contentType: editingFormula.contentType,
      isNonMathMethod: editingFormula.isNonMathMethod,
    });
  }, [editingFormula.subject, editingFormula.topic, editingFormula.contentType, editingFormula.isNonMathMethod]);

  const refreshList = () => {
    setFormulas(getAllFormulas());
    setCategories(getStoredCategories());
    setSubjects(getStoredSubjects());
  };

  const filteredFormulas = useMemo(() => {
    return filterFormulas(formulas, {
      subject: subjectFilter,
      level: levelFilter,
      category: categoryFilter,
      searchQuery,
    });
  }, [formulas, searchQuery, subjectFilter, categoryFilter, levelFilter]);

  const handleAddCategory = () => {
    if (!newCatName.trim()) {
      toast.error("Please enter a valid category name.");
      return;
    }
    const updated = saveCustomCategory(newCatName.trim());
    setCategories(updated);
    setCategoryFilter(newCatName.trim());
    setNewCatName("");
    toast.success(`Category '${newCatName.trim()}' added successfully.`);
  };

  const handleDeleteCategory = (catName: string) => {
    if (confirm(`Are you sure you want to remove category '${catName}'?`)) {
      const updated = deleteStoredCategory(catName);
      setCategories(updated);
      if (categoryFilter === catName) {
        setCategoryFilter("All");
      }
      toast.success(`Category '${catName}' removed successfully.`);
    }
  };

  const handleAddSubject = () => {
    if (!newSubjName.trim()) {
      toast.error("Please enter a valid subject name.");
      return;
    }
    const updated = saveCustomSubject(newSubjName.trim());
    setSubjects(updated);
    setSubjectFilter(newSubjName.trim());
    setNewSubjName("");
    toast.success(`Subject '${newSubjName.trim()}' added successfully.`);
  };

  const handleDeleteSubject = (subjName: string) => {
    if (confirm(`Are you sure you want to remove subject '${subjName}'?`)) {
      const updated = deleteStoredSubject(subjName);
      setSubjects(updated);
      if (subjectFilter === subjName) {
        setSubjectFilter("All");
      }
      toast.success(`Subject '${subjName}' removed successfully.`);
    }
  };

  const handleOpenCreateModal = () => {
    const newId = `custom-formula-${Date.now()}`;
    const initialSubject = subjects[0] || "Physics";
    const topics = getTopicsForSubject(initialSubject);
    const initialTopic = topics[0]?.name || "";
    const defaultType = resolveDefaultContentType(initialSubject, initialTopic);

    setEditingFormula({
      id: newId,
      title: "",
      category: categories[0] || "Physics",
      subject: initialSubject,
      level: "JHS",
      topic: initialTopic,
      contentType: defaultType,
      ruleOrPrinciple: "",
      frameworkSteps: [""],
      modelExample: "",
      summary: "",
      formulaDisplay: "",
      description: "",
      meaningOfSymbols: [{ symbol: "x", meaning: "Variable x", unit: "" }],
      units: "",
      whenToUse: [""],
      conditions: [""],
      stepByStepGuide: [""],
      isNonMathMethod: defaultType === "non-calculative",
      workedExamples: [{ title: "Worked Example (Easy)", difficulty: "Easy", problem: "", solutionSteps: [""], finalAnswer: "" }],
      practiceQuestions: [{ id: `q-${Date.now()}`, question: "", difficulty: "Easy", options: ["", "", "", ""], correctAnswer: "", explanation: "" }],
      realWorldApplication: "",
      status: "published",
    });
    setActiveDifficulty("Easy");
    setHasUnsavedManualEdits(false);
    setEditorModalOpen(true);
  };

  const handleOpenEditModal = (item: FormulaItem) => {
    setEditingFormula({ ...item });
    const effective = getEffectiveContentType(item);
    setEditingFormula((p) => ({
      ...p,
      contentType: item.contentType || effective,
    }));
    setActiveDifficulty("Easy");
    setHasUnsavedManualEdits(false);
    setEditorModalOpen(true);
  };

  const handleDeleteFormula = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete formula '${title}'?`)) {
      deleteCustomFormula(id);
      refreshList();
      toast.success(`Formula '${title}' deleted.`);
    }
  };

  const generateDipaExamples = async (difficulty: QuestionDifficulty, targetFormula?: Partial<FormulaItem>) => {
    const activeItem = targetFormula || editingFormula;
    const currentSubject = activeItem.subject || "Mathematics";
    const currentTopic = activeItem.topic || "General";
    const currentLevel = activeItem.level || "JHS";
    const currentTitle = activeItem.title || "Formula / Framework";
    const currentType = getEffectiveContentType({
      subject: currentSubject,
      topic: currentTopic,
      contentType: activeItem.contentType,
      isNonMathMethod: activeItem.isNonMathMethod,
    });

    setIsGeneratingDipa(true);
    try {
      const isCalculative = currentType === "calculative" || currentType === "hybrid";
      const isNonCalculative = currentType === "non-calculative" || currentType === "hybrid";

      const prompt = `You are Dipa, Adesua's AI Education Engine. Generate a worked example and a practical question for:
Subject: ${currentSubject}
Topic: ${currentTopic}
Title/Framework: ${currentTitle}
Content Type: ${currentType}
Education Level: ${currentLevel}
Difficulty Level: ${difficulty}

${isCalculative ? "For calculative topics, provide realistic numerical values, step-by-step equations, and final answers appropriate for " + currentLevel + " (" + difficulty + ")." : ""}
${isNonCalculative ? "For non-calculative topics, provide an engaging real-world scenario, structured rule/principle reasoning, sample answer guidance, and assessment working." : ""}

Return ONLY raw JSON matching this structure (no markdown fences):
{
  "exampleTitle": "Worked Example (${difficulty})",
  "problem": "Problem statement or scenario",
  "solutionSteps": ["Step 1...", "Step 2...", "Step 3..."],
  "finalAnswer": "Final answer or solution summary",
  "question": "Practical practice question prompt",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctAnswer": "Option A",
  "explanation": "Detailed solution or assessment guidance"
}`;

      const res = await askDipa({
        messages: [{ role: "user", content: prompt }],
        prompt,
        user_level: currentLevel,
        activity_topic: currentTopic,
      });

      let parsed: any = null;
      try {
        const cleanReply = res.reply.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
        parsed = JSON.parse(cleanReply);
      } catch {
        // Fallback generator if AI output is non-JSON
        parsed = {
          exampleTitle: `${currentTitle} - ${difficulty} Worked Example`,
          problem: isCalculative
            ? `Apply ${currentTitle} to solve a ${difficulty} level problem for a ${currentLevel} student in ${currentTopic}.`
            : `Explain how ${currentTitle} applies to a ${difficulty} level scenario in ${currentTopic} for ${currentLevel} students.`,
          solutionSteps: [
            `Step 1: Identify given conditions for ${currentTopic} at ${currentLevel} (${difficulty}).`,
            `Step 2: Apply the ${currentTitle} rules and calculations step by step.`,
            `Step 3: Verify the outcome with assessment guidance.`,
          ],
          finalAnswer: isCalculative ? `Calculated Result (${difficulty})` : `Core Framework Conclusion (${difficulty})`,
          question: `Practice Question (${difficulty}): Analyze ${currentTitle} in ${currentTopic}. Which statement or value is correct?`,
          options: [
            `Option A: Standard ${difficulty} application of ${currentTitle}`,
            `Option B: Secondary alternative perspective`,
            `Option C: Incomplete formulation`,
            `Option D: Non-applicable statement`,
          ],
          correctAnswer: `Option A: Standard ${difficulty} application of ${currentTitle}`,
          explanation: `Guidance: Apply the step-by-step ${currentTitle} framework for ${difficulty} level expectations at ${currentLevel}.`,
        };
      }

      setEditingFormula((prev) => {
        const updatedExamples = [...(prev.workedExamples || [])];
        const newExample = {
          title: parsed.exampleTitle || `Worked Example (${difficulty})`,
          subject: currentSubject,
          level: currentLevel as EducationLevel,
          topic: currentTopic,
          difficulty,
          problem: parsed.problem || "",
          solutionSteps: Array.isArray(parsed.solutionSteps) ? parsed.solutionSteps : [parsed.solutionSteps || ""],
          finalAnswer: parsed.finalAnswer || "",
        };

        const existingExIdx = updatedExamples.findIndex((ex) => ex.difficulty === difficulty);
        if (existingExIdx >= 0) {
          updatedExamples[existingExIdx] = newExample;
        } else {
          updatedExamples.push(newExample);
        }

        const updatedQuestions = [...(prev.practiceQuestions || [])];
        const newQuestion = {
          id: `q-${Date.now()}-${difficulty}`,
          question: parsed.question || "",
          subject: currentSubject,
          level: currentLevel as EducationLevel,
          topic: currentTopic,
          difficulty,
          options: Array.isArray(parsed.options) && parsed.options.length === 4 ? parsed.options : ["Option A", "Option B", "Option C", "Option D"],
          correctAnswer: parsed.correctAnswer || "Option A",
          explanation: parsed.explanation || "",
        };

        const existingQIdx = updatedQuestions.findIndex((q) => q.difficulty === difficulty);
        if (existingQIdx >= 0) {
          updatedQuestions[existingQIdx] = newQuestion;
        } else {
          updatedQuestions.push(newQuestion);
        }

        return {
          ...prev,
          workedExamples: updatedExamples,
          practiceQuestions: updatedQuestions,
        };
      });

      setHasUnsavedManualEdits(false);
      toast.success(`Dipa generated ${difficulty} worked example and practice question.`);
    } catch (err: any) {
      toast.error(`Dipa generation failed: ${err?.message || "Unknown error"}`);
    } finally {
      setIsGeneratingDipa(false);
    }
  };

  const handleDifficultyChange = (newLevel: QuestionDifficulty) => {
    setActiveDifficulty(newLevel);
    if (hasUnsavedManualEdits) {
      if (!confirm("You have unsaved manual edits. Switch difficulty level and refresh generated worked example and question with Dipa?")) {
        return;
      }
    }
    generateDipaExamples(newLevel);
  };

  const handleSaveFormula = () => {
    const effectiveType = getEffectiveContentType({
      subject: editingFormula.subject,
      topic: editingFormula.topic,
      contentType: editingFormula.contentType,
      isNonMathMethod: editingFormula.isNonMathMethod,
    });

    if (!editingFormula.title || !editingFormula.subject || !editingFormula.level || !editingFormula.topic || !editingFormula.summary) {
      toast.error("Please fill in mandatory fields: Subject, Educational Level, Topic, Name, and Summary.");
      return;
    }

    if ((effectiveType === "calculative" || effectiveType === "hybrid") && !editingFormula.formulaDisplay) {
      toast.error("Formula Notation / Display is required for Calculative and Hybrid content types.");
      return;
    }

    if ((effectiveType === "non-calculative" || effectiveType === "hybrid") && (!editingFormula.ruleOrPrinciple && !editingFormula.description)) {
      toast.error("Rule / Principle or Detailed Explanation is required for Non-calculative and Hybrid content types.");
      return;
    }

    // Enforce Adesua Principle Subject = Mathematics, Topic = Holistic Learning and Progression
    let finalSubject = editingFormula.subject;
    let finalTopic = editingFormula.topic;
    if (editingFormula.title?.toLowerCase().includes("adesua principle")) {
      finalSubject = "Mathematics";
      finalTopic = "Holistic Learning and Progression";
    }

    const itemToSave: FormulaItem = {
      id: editingFormula.id || `custom-formula-${Date.now()}`,
      title: editingFormula.title,
      category: editingFormula.category || "Mathematics",
      subject: finalSubject,
      applicableSubjects: [finalSubject],
      level: (editingFormula.level as EducationLevel) || "JHS",
      applicableLevels: editingFormula.applicableLevels || [editingFormula.level as EducationLevel],
      topic: finalTopic,
      contentType: effectiveType,
      ruleOrPrinciple: editingFormula.ruleOrPrinciple || "",
      frameworkSteps: (editingFormula.frameworkSteps || []).filter((s) => s.trim() !== ""),
      modelExample: editingFormula.modelExample || "",
      summary: editingFormula.summary,
      formulaDisplay: editingFormula.formulaDisplay || (effectiveType === "non-calculative" ? `${editingFormula.title} Framework` : ""),
      description: editingFormula.description || editingFormula.summary,
      meaningOfSymbols: (editingFormula.meaningOfSymbols || []).filter((s) => s.symbol.trim() !== ""),
      units: editingFormula.units || "",
      whenToUse: (editingFormula.whenToUse || []).filter((w) => w.trim() !== ""),
      conditions: (editingFormula.conditions || []).filter((c) => c.trim() !== ""),
      stepByStepGuide: (editingFormula.stepByStepGuide || []).filter((st) => st.trim() !== ""),
      isNonMathMethod: effectiveType === "non-calculative",
      workedExamples: (editingFormula.workedExamples || []).map((ex) => ({
        title: ex.title || "Worked Example",
        subject: finalSubject,
        level: editingFormula.level as EducationLevel,
        topic: finalTopic,
        difficulty: ex.difficulty || "Easy",
        problem: ex.problem || "Sample Problem",
        solutionSteps: (ex.solutionSteps || []).filter((s) => s.trim() !== ""),
        finalAnswer: ex.finalAnswer || "",
      })),
      practiceQuestions: (editingFormula.practiceQuestions || []).map((q) => ({
        id: q.id || `q-${Math.random()}`,
        question: q.question || "Practice Question",
        subject: finalSubject,
        level: editingFormula.level as EducationLevel,
        topic: finalTopic,
        difficulty: q.difficulty || "Easy",
        options: (q.options || []).filter((o) => o.trim() !== ""),
        correctAnswer: q.correctAnswer || "",
        explanation: q.explanation || "",
      })),
      realWorldApplication: editingFormula.realWorldApplication || "Academic and real-world problem solving.",
      status: (editingFormula.status as "published" | "draft" | "archived") || "published",
      principleDetail: editingFormula.principleDetail,
    };

    saveCustomFormula(itemToSave);
    refreshList();
    setHasUnsavedManualEdits(false);
    setEditorModalOpen(false);
    toast.success(`Formula '${itemToSave.title}' saved with Subject: ${itemToSave.subject} (${itemToSave.level}).`);
  };

  return (
    <AdminLayout activeKey="formula">
      <div className="space-y-6 pb-12">
        {/* Admin Header Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#5B3E96] via-[#4A327A] to-[#2E1952] p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Mandatory Subject & Level Metadata Enforced
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Formula & Method System Content Management
            </h1>
            <p className="text-sm text-purple-100 leading-relaxed">
              Manage educational formula content. Every entry requires exact Subject, Educational Level, and Topic metadata to ensure strict filtering across learner workspaces.
            </p>
          </div>
        </div>

        {/* Action Controls & Filters */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-4 rounded-xl border border-border shadow-xs">
          <div className="flex flex-1 flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search formulas or topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger className="w-full sm:w-44 text-xs">
                <Book className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Subjects</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-full sm:w-36 text-xs">
                <GraduationCap className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Levels</SelectItem>
                <SelectItem value="JHS">JHS / Basic</SelectItem>
                <SelectItem value="SHS">SHS</SelectItem>
                <SelectItem value="Tertiary">Tertiary</SelectItem>
                <SelectItem value="Advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-40 text-xs">
                <Layers className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  className="bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs font-semibold gap-1.5 shadow-sm"
                >
                  <Plus className="h-4 w-4" /> Management Actions <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 text-xs">
                <DropdownMenuLabel className="text-[11px] text-muted-foreground uppercase font-bold">
                  Management Actions
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleOpenCreateModal} className="cursor-pointer gap-2 py-2">
                  <Plus className="h-3.5 w-3.5 text-[#5B3E96]" />
                  <span>Add Formula</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setManageSubjModalOpen(true)} className="cursor-pointer gap-2 py-2">
                  <Book className="h-3.5 w-3.5 text-[#5B3E96]" />
                  <span>Manage Subjects</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setManageCatModalOpen(true)} className="cursor-pointer gap-2 py-2">
                  <FolderPlus className="h-3.5 w-3.5 text-[#5B3E96]" />
                  <span>Manage Categories</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Formulas Catalog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFormulas.length === 0 ? (
            <div className="col-span-full p-12 text-center border rounded-xl bg-card space-y-3">
              <BookOpen className="h-10 w-10 mx-auto text-muted-foreground opacity-40" />
              <p className="text-sm font-semibold text-muted-foreground">No formulas found matching your filters.</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setSubjectFilter("All");
                  setCategoryFilter("All");
                  setLevelFilter("All");
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            filteredFormulas.map((f) => (
              <Card key={f.id} className="border-border hover:border-purple-300 transition-all flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-100 text-[#5B3E96] dark:bg-purple-950 dark:text-purple-300">
                      {f.subject}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {f.level}
                      </Badge>
                      <Badge className={f.status === "draft" ? "bg-amber-500" : "bg-emerald-600"}>
                        {f.status || "published"}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle className="text-base font-bold truncate">{f.title}</CardTitle>
                  <CardDescription className="text-xs line-clamp-1">{f.topic}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 flex-1">
                  <div className="p-2.5 rounded bg-slate-900 text-amber-300 font-mono text-xs font-bold truncate">
                    {f.formulaDisplay}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{f.summary}</p>

                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1 border-t">
                    <span>{f.workedExamples?.length || 0} Worked Examples</span>
                    <span>•</span>
                    <span>{f.practiceQuestions?.length || 0} Practice Qs</span>
                  </div>
                </CardContent>

                <div className="p-3 border-t bg-muted/20 flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEditModal(f)}
                    className="text-xs font-semibold text-[#5B3E96] dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1" /> Edit Details
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteFormula(f.id, f.title)}
                    className="text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* MODAL 1: MANAGE CATEGORIES */}
        <Dialog open={manageCatModalOpen} onOpenChange={setManageCatModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Manage Formula Categories</DialogTitle>
              <DialogDescription className="text-xs">
                Add new categories or manually remove unwanted categories. Deletions persist permanently.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="flex gap-2 items-center">
                <Input
                  placeholder="New Category Name (e.g. Elective Mathematics)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="text-xs"
                />
                <Button size="sm" onClick={handleAddCategory} className="bg-[#5B3E96] text-white text-xs shrink-0">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add
                </Button>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                <Label className="text-xs font-bold text-muted-foreground uppercase">Current Active Categories</Label>
                {categories.map((cat) => (
                  <div key={cat} className="flex items-center justify-between p-2 rounded bg-muted/40 border text-xs">
                    <span className="font-semibold text-foreground">{cat}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteCategory(cat)}
                      className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button size="sm" onClick={() => setManageCatModalOpen(false)} className="bg-[#5B3E96] hover:bg-[#4A327A] text-white">
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 1B: MANAGE SUBJECTS */}
        <Dialog open={manageSubjModalOpen} onOpenChange={setManageSubjModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Manage Formula Subjects</DialogTitle>
              <DialogDescription className="text-xs">
                Add new subjects or manually remove unwanted subjects. Deletions persist permanently across the entire system.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="flex gap-2 items-center">
                <Input
                  placeholder="New Subject Name (e.g. Agricultural Science)"
                  value={newSubjName}
                  onChange={(e) => setNewSubjName(e.target.value)}
                  className="text-xs"
                />
                <Button size="sm" onClick={handleAddSubject} className="bg-[#5B3E96] text-white text-xs shrink-0">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add
                </Button>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                <Label className="text-xs font-bold text-muted-foreground uppercase">Current Active Subjects</Label>
                {subjects.map((subj) => (
                  <div key={subj} className="flex items-center justify-between p-2 rounded bg-muted/40 border text-xs">
                    <span className="font-semibold text-foreground">{subj}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteSubject(subj)}
                      className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button size="sm" onClick={() => setManageSubjModalOpen(false)} className="bg-[#5B3E96] hover:bg-[#4A327A] text-white">
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 2: FORMULA EDITOR */}
        <Dialog open={editorModalOpen} onOpenChange={setEditorModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                {editingFormula.id ? "Edit Formula / Method" : "Add New Formula / Method"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Mandatory metadata: Subject, Educational Level, and Topic.
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="basic" className="w-full space-y-4">
              <TabsList className="grid grid-cols-5 text-xs">
                <TabsTrigger value="basic">1. Overview & Metadata</TabsTrigger>
                <TabsTrigger value="symbols">2. Symbols & Steps</TabsTrigger>
                <TabsTrigger value="principle">3. Framework</TabsTrigger>
                <TabsTrigger value="examples">4. Worked Examples</TabsTrigger>
                <TabsTrigger value="practice">5. Practice Questions</TabsTrigger>
              </TabsList>

              {/* TAB 1: BASIC OVERVIEW & METADATA */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-[#5B3E96]">Subject *</Label>
                    <Select
                      value={editingFormula.subject || "Physics"}
                      onValueChange={(val) => {
                        const newTopics = getTopicsForSubject(val);
                        const firstTopic = newTopics[0]?.name || "";
                        const newDefaultType = resolveDefaultContentType(val, firstTopic);
                        setEditingFormula((p) => ({
                          ...p,
                          subject: val,
                          topic: firstTopic,
                          contentType: newDefaultType,
                          isNonMathMethod: newDefaultType === "non-calculative",
                        }));
                      }}
                    >
                      <SelectTrigger className="text-xs bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((sub) => (
                          <SelectItem key={sub} value={sub}>
                            {sub}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-[#5B3E96]">Educational Level *</Label>
                    <Select
                      value={editingFormula.level || "JHS"}
                      onValueChange={(val: EducationLevel) => setEditingFormula((p) => ({ ...p, level: val }))}
                    >
                      <SelectTrigger className="text-xs bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="JHS">JHS / Basic</SelectItem>
                        <SelectItem value="SHS">SHS</SelectItem>
                        <SelectItem value="Tertiary">Tertiary</SelectItem>
                        <SelectItem value="Advanced">Advanced</SelectItem>
                        <SelectItem value="Both">Both (JHS & SHS)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-[#5B3E96]">Topic *</Label>
                    <Select
                      value={editingFormula.topic || ""}
                      onValueChange={(val) => {
                        const newDefaultType = resolveDefaultContentType(editingFormula.subject || "", val);
                        setEditingFormula((p) => ({
                          ...p,
                          topic: val,
                          contentType: newDefaultType,
                          isNonMathMethod: newDefaultType === "non-calculative",
                        }));
                      }}
                    >
                      <SelectTrigger className="text-xs bg-background">
                        <SelectValue placeholder="Select or type topic..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTopics.map((t) => (
                          <SelectItem key={t.name} value={t.name}>
                            {t.name} ({t.defaultContentType})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 rounded-lg border bg-purple-50/50 dark:bg-purple-950/20">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-[#5B3E96]">Content Type Override</Label>
                    <Select
                      value={effectiveContentType}
                      onValueChange={(val: ContentType) => {
                        setEditingFormula((p) => ({
                          ...p,
                          contentType: val,
                          isNonMathMethod: val === "non-calculative",
                        }));
                      }}
                    >
                      <SelectTrigger className="text-xs bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="calculative">Calculative (Math, formulas, units, steps)</SelectItem>
                        <SelectItem value="non-calculative">Non-calculative (Rules, principles, models)</SelectItem>
                        <SelectItem value="hybrid">Hybrid (Calculations & theoretical explanation)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground">
                      Default for current topic: <span className="font-semibold">{resolveDefaultContentType(editingFormula.subject || "", editingFormula.topic || "")}</span>
                    </p>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-[#5B3E96]">Active Content Type Status</Label>
                    <div className="p-2 rounded bg-background border text-xs flex items-center gap-2">
                      <Badge variant="outline" className="uppercase text-[10px] bg-purple-100 text-[#5B3E96] dark:bg-purple-900 dark:text-purple-200">
                        {effectiveContentType}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {effectiveContentType === "calculative" && "Calculative fields active."}
                        {effectiveContentType === "non-calculative" && "Non-calculative fields active."}
                        {effectiveContentType === "hybrid" && "Both calculative and non-calculative fields active."}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Formula Name *</Label>
                    <Input
                      placeholder="e.g. Density Formula"
                      value={editingFormula.title || ""}
                      onChange={(e) => setEditingFormula((p) => ({ ...p, title: e.target.value }))}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Category Bucket</Label>
                    <Select
                      value={editingFormula.category || categories[0]}
                      onValueChange={(val) => setEditingFormula((p) => ({ ...p, category: val }))}
                    >
                      <SelectTrigger className="text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {(effectiveContentType === "calculative" || effectiveContentType === "hybrid") && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Formula Notation / Display *</Label>
                    <Input
                      placeholder="e.g. Density (ρ) = Mass (m) / Volume (V)"
                      value={editingFormula.formulaDisplay || ""}
                      onChange={(e) => {
                        setHasUnsavedManualEdits(true);
                        setEditingFormula((p) => ({ ...p, formulaDisplay: e.target.value }));
                      }}
                      className="font-mono text-xs"
                    />
                  </div>
                )}

                {(effectiveContentType === "non-calculative" || effectiveContentType === "hybrid") && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Rule, Principle or Framework *</Label>
                    <Textarea
                      placeholder="e.g. WAEC formal letter 2-address rule, or Principle of Conservation of Energy..."
                      value={editingFormula.ruleOrPrinciple || ""}
                      onChange={(e) => {
                        setHasUnsavedManualEdits(true);
                        setEditingFormula((p) => ({ ...p, ruleOrPrinciple: e.target.value }));
                      }}
                      rows={2}
                      className="text-xs"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Short Summary / What is it? *</Label>
                  <Input
                    placeholder="e.g. Calculates mass per unit volume or outlines formal letter rules."
                    value={editingFormula.summary || ""}
                    onChange={(e) => {
                      setHasUnsavedManualEdits(true);
                      setEditingFormula((p) => ({ ...p, summary: e.target.value }));
                    }}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    {effectiveContentType === "non-calculative" ? "Detailed Explanation & Context *" : "Detailed Teaching Explanation"}
                  </Label>
                  <Textarea
                    placeholder="Explain the concept in simple, level-appropriate terms..."
                    value={editingFormula.description || ""}
                    onChange={(e) => {
                      setHasUnsavedManualEdits(true);
                      setEditingFormula((p) => ({ ...p, description: e.target.value }));
                    }}
                    rows={3}
                    className="text-xs"
                  />
                </div>

                {(effectiveContentType === "non-calculative" || effectiveContentType === "hybrid") && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Model Example / Standard Sample</Label>
                    <Textarea
                      placeholder="Provide a standard model example or template response..."
                      value={editingFormula.modelExample || ""}
                      onChange={(e) => {
                        setHasUnsavedManualEdits(true);
                        setEditingFormula((p) => ({ ...p, modelExample: e.target.value }));
                      }}
                      rows={3}
                      className="text-xs font-mono"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Real-World / Career Application</Label>
                  <Textarea
                    placeholder="Where is this formula applied in real life or career fields?"
                    value={editingFormula.realWorldApplication || ""}
                    onChange={(e) => setEditingFormula((p) => ({ ...p, realWorldApplication: e.target.value }))}
                    rows={2}
                    className="text-xs"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-2 border-t">
                  <Switch
                    id="non-math-toggle"
                    checked={editingFormula.isNonMathMethod || false}
                    onCheckedChange={(chk) => {
                      setEditingFormula((p) => ({
                        ...p,
                        isNonMathMethod: chk,
                        contentType: chk ? "non-calculative" : "calculative",
                      }));
                    }}
                  />
                  <Label htmlFor="non-math-toggle" className="text-xs font-medium cursor-pointer">
                    Treat as Non-Mathematical Method Framework (e.g. English formal letter, Social Studies essay)
                  </Label>
                </div>
              </TabsContent>

              {/* TAB 2: SYMBOLS, UNITS & RULES */}
              <TabsContent value="symbols" className="space-y-4">
                {(effectiveContentType === "calculative" || effectiveContentType === "hybrid") && (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold">Meaning of Symbols & Variables</Label>
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={() => {
                            setHasUnsavedManualEdits(true);
                            setEditingFormula((p) => ({
                              ...p,
                              meaningOfSymbols: [...(p.meaningOfSymbols || []), { symbol: "", meaning: "", unit: "" }],
                            }));
                          }}
                          className="text-xs"
                        >
                          + Add Symbol
                        </Button>
                      </div>

                      {(editingFormula.meaningOfSymbols || []).map((sym, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <Input
                            placeholder="Symbol (e.g. ρ)"
                            value={sym.symbol}
                            onChange={(e) => {
                              setHasUnsavedManualEdits(true);
                              const updated = [...(editingFormula.meaningOfSymbols || [])];
                              updated[idx].symbol = e.target.value;
                              setEditingFormula((p) => ({ ...p, meaningOfSymbols: updated }));
                            }}
                            className="w-24 text-xs font-mono"
                          />
                          <Input
                            placeholder="Meaning (e.g. Density)"
                            value={sym.meaning}
                            onChange={(e) => {
                              setHasUnsavedManualEdits(true);
                              const updated = [...(editingFormula.meaningOfSymbols || [])];
                              updated[idx].meaning = e.target.value;
                              setEditingFormula((p) => ({ ...p, meaningOfSymbols: updated }));
                            }}
                            className="flex-1 text-xs"
                          />
                          <Input
                            placeholder="Unit (e.g. g/cm³)"
                            value={sym.unit || ""}
                            onChange={(e) => {
                              setHasUnsavedManualEdits(true);
                              const updated = [...(editingFormula.meaningOfSymbols || [])];
                              updated[idx].unit = e.target.value;
                              setEditingFormula((p) => ({ ...p, meaningOfSymbols: updated }));
                            }}
                            className="w-28 text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Applicable Units</Label>
                      <Input
                        placeholder="e.g. g/cm³, kg/m³, Pa, Joules (J)"
                        value={editingFormula.units || ""}
                        onChange={(e) => {
                          setHasUnsavedManualEdits(true);
                          setEditingFormula((p) => ({ ...p, units: e.target.value }));
                        }}
                        className="text-xs"
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    {effectiveContentType === "non-calculative" ? "Framework Execution Steps (One per line)" : "Step-by-step How to Use (One per line)"}
                  </Label>
                  <Textarea
                    placeholder={
                      effectiveContentType === "non-calculative"
                        ? "Step 1: Top-right sender address and date&#10;Step 2: Recipient title and address..."
                        : "Step 1: Identify given variables&#10;Step 2: Substitute into equation"
                    }
                    value={(editingFormula.stepByStepGuide || []).join("\n")}
                    onChange={(e) => {
                      setHasUnsavedManualEdits(true);
                      setEditingFormula((p) => ({ ...p, stepByStepGuide: e.target.value.split("\n") }));
                    }}
                    rows={4}
                    className="text-xs font-mono"
                  />
                </div>
              </TabsContent>

              {/* TAB 3: PRINCIPLE FRAMEWORK */}
              <TabsContent value="principle" className="space-y-4">
                <div className="p-3.5 rounded-lg border bg-purple-50/50 dark:bg-purple-950/20 space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Framework Version Info</Label>
                    <Input
                      placeholder="e.g. Adesua Principle Framework v1.0"
                      value={editingFormula.principleDetail?.versionInfo || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingFormula((p) => ({
                          ...p,
                          principleDetail: { ...(p.principleDetail || {}), versionInfo: val },
                        }));
                      }}
                      className="text-xs"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* TAB 4: WORKED EXAMPLES */}
              <TabsContent value="examples" className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-lg border bg-purple-50/50 dark:bg-purple-950/20">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-[#5B3E96]">Dipa AI Dynamic Worked Example Generator</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Switch difficulty to automatically generate appropriately challenging examples for {editingFormula.subject} ({editingFormula.level}).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {(["Easy", "Medium", "Advanced"] as QuestionDifficulty[]).map((level) => (
                      <Button
                        key={level}
                        type="button"
                        size="sm"
                        variant={activeDifficulty === level ? "default" : "outline"}
                        onClick={() => handleDifficultyChange(level)}
                        disabled={isGeneratingDipa}
                        className={`text-xs ${activeDifficulty === level ? "bg-[#5B3E96] text-white" : ""}`}
                      >
                        {level} {level === "Easy" ? "(Basic/JHS)" : level === "Medium" ? "(SHS)" : "(Tertiary)"}
                      </Button>
                    ))}
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => generateDipaExamples(activeDifficulty)}
                      disabled={isGeneratingDipa}
                      className="bg-purple-700 text-white text-xs gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      {isGeneratingDipa ? "Generating..." : "Refresh with Dipa"}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Label className="text-xs font-bold">Worked Examples List</Label>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => {
                      setHasUnsavedManualEdits(true);
                      setEditingFormula((p) => ({
                        ...p,
                        workedExamples: [
                          ...(p.workedExamples || []),
                          { title: `Worked Example (${activeDifficulty})`, difficulty: activeDifficulty, problem: "", solutionSteps: [""], finalAnswer: "" },
                        ],
                      }));
                    }}
                    className="text-xs"
                  >
                    + Add Worked Example
                  </Button>
                </div>

                {(editingFormula.workedExamples || []).map((ex, idx) => (
                  <Card key={idx} className="p-3 border-border space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        placeholder="Example Title"
                        value={ex.title || ""}
                        onChange={(e) => {
                          setHasUnsavedManualEdits(true);
                          const updated = [...(editingFormula.workedExamples || [])];
                          updated[idx].title = e.target.value;
                          setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                        }}
                        className="text-xs font-semibold"
                      />
                      <Select
                        value={ex.difficulty || "Easy"}
                        onValueChange={(val: QuestionDifficulty) => {
                          setHasUnsavedManualEdits(true);
                          const updated = [...(editingFormula.workedExamples || [])];
                          updated[idx].difficulty = val;
                          setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                        }}
                      >
                        <SelectTrigger className="w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Advanced">Advanced</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Input
                      placeholder="Problem statement or scenario..."
                      value={ex.problem}
                      onChange={(e) => {
                        setHasUnsavedManualEdits(true);
                        const updated = [...(editingFormula.workedExamples || [])];
                        updated[idx].problem = e.target.value;
                        setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                      }}
                      className="text-xs"
                    />

                    <Textarea
                      placeholder="Solution or explanation steps (One step per line)"
                      value={(ex.solutionSteps || []).join("\n")}
                      onChange={(e) => {
                        setHasUnsavedManualEdits(true);
                        const updated = [...(editingFormula.workedExamples || [])];
                        updated[idx].solutionSteps = e.target.value.split("\n");
                        setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                      }}
                      rows={3}
                      className="text-xs font-mono"
                    />

                    <Input
                      placeholder="Final answer or solution conclusion..."
                      value={ex.finalAnswer}
                      onChange={(e) => {
                        setHasUnsavedManualEdits(true);
                        const updated = [...(editingFormula.workedExamples || [])];
                        updated[idx].finalAnswer = e.target.value;
                        setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                      }}
                      className="text-xs font-bold text-[#5B3E96]"
                    />
                  </Card>
                ))}
              </TabsContent>

              {/* TAB 5: PRACTICE QUESTIONS */}
              <TabsContent value="practice" className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Interactive Practice Questions</Label>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => {
                      setHasUnsavedManualEdits(true);
                      setEditingFormula((p) => ({
                        ...p,
                        practiceQuestions: [
                          ...(p.practiceQuestions || []),
                          {
                            id: `q-${Date.now()}`,
                            question: "",
                            difficulty: activeDifficulty,
                            options: ["", "", "", ""],
                            correctAnswer: "",
                            explanation: "",
                          },
                        ],
                      }));
                    }}
                    className="text-xs"
                  >
                    + Add Practice Question
                  </Button>
                </div>

                {(editingFormula.practiceQuestions || []).map((q, idx) => (
                  <Card key={idx} className="p-3 border-border space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        placeholder="Question prompt..."
                        value={q.question}
                        onChange={(e) => {
                          setHasUnsavedManualEdits(true);
                          const updated = [...(editingFormula.practiceQuestions || [])];
                          updated[idx].question = e.target.value;
                          setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                        }}
                        className="text-xs font-medium"
                      />
                      <Select
                        value={q.difficulty || "Easy"}
                        onValueChange={(val: QuestionDifficulty) => {
                          setHasUnsavedManualEdits(true);
                          const updated = [...(editingFormula.practiceQuestions || [])];
                          updated[idx].difficulty = val;
                          setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                        }}
                      >
                        <SelectTrigger className="w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Advanced">Advanced</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[0, 1, 2, 3].map((optIdx) => (
                        <Input
                          key={optIdx}
                          placeholder={`Option ${optIdx + 1}`}
                          value={q.options?.[optIdx] || ""}
                          onChange={(e) => {
                            setHasUnsavedManualEdits(true);
                            const updated = [...(editingFormula.practiceQuestions || [])];
                            const opts = [...(updated[idx].options || ["", "", "", ""])];
                            opts[optIdx] = e.target.value;
                            updated[idx].options = opts;
                            setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                          }}
                          className="text-xs"
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        placeholder="Exact Correct Answer string..."
                        value={q.correctAnswer}
                        onChange={(e) => {
                          setHasUnsavedManualEdits(true);
                          const updated = [...(editingFormula.practiceQuestions || [])];
                          updated[idx].correctAnswer = e.target.value;
                          setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                        }}
                        className="text-xs font-bold text-emerald-600"
                      />
                      <Input
                        placeholder="Solution Explanation or Assessment Working..."
                        value={q.explanation}
                        onChange={(e) => {
                          setHasUnsavedManualEdits(true);
                          const updated = [...(editingFormula.practiceQuestions || [])];
                          updated[idx].explanation = e.target.value;
                          setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                        }}
                        className="text-xs"
                      />
                    </div>
                  </Card>
                ))}
              </TabsContent>
            </Tabs>

            <DialogFooter className="pt-4 border-t">
              <Button variant="outline" size="sm" onClick={() => setEditorModalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSaveFormula} className="bg-[#5B3E96] hover:bg-[#4A327A] text-white">
                Save Formula System Record
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}

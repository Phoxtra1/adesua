import { useState, useMemo } from "react";
import { AdminLayout } from "@/pages/admin/AdminLayout";
import {
  getAllFormulas,
  saveCustomFormula,
  deleteCustomFormula,
  saveCustomCategory,
  getStoredCategories,
  type FormulaItem,
  type EducationLevel,
  type QuestionDifficulty,
} from "@/lib/formulaData";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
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
  Eye,
  CheckCircle2,
  HelpCircle,
  FolderPlus,
  ArrowRight,
  ListOrdered,
} from "lucide-react";
import { toast } from "sonner";

export default function FormulaManagement() {
  const [formulas, setFormulas] = useState<FormulaItem[]>(() => getAllFormulas());
  const [categories, setCategories] = useState<string[]>(() => getStoredCategories());
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");

  // New Category Modal State
  const [newCatModalOpen, setNewCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  // Formula Editor Modal State
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingFormula, setEditingFormula] = useState<Partial<FormulaItem>>({
    id: "",
    title: "",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "",
    summary: "",
    formulaDisplay: "",
    description: "",
    meaningOfSymbols: [{ symbol: "x", meaning: "Variable x", unit: "" }],
    units: "",
    whenToUse: [""],
    conditions: [""],
    stepByStepGuide: [""],
    isNonMathMethod: false,
    workedExamples: [{ title: "Example 1", difficulty: "Easy", problem: "", solutionSteps: [""], finalAnswer: "" }],
    practiceQuestions: [{ id: "q1", question: "", difficulty: "Easy", options: ["", "", "", ""], correctAnswer: "", explanation: "" }],
    realWorldApplication: "",
    status: "published",
  });

  const refreshList = () => {
    setFormulas(getAllFormulas());
    setCategories(getStoredCategories());
  };

  const filteredFormulas = useMemo(() => {
    return formulas.filter((item) => {
      const matchSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.summary.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = categoryFilter === "All" || item.category === categoryFilter;
      const matchLevel =
        levelFilter === "All" || item.level === "Both" || item.level === levelFilter;

      return matchSearch && matchCategory && matchLevel;
    });
  }, [formulas, searchQuery, categoryFilter, levelFilter]);

  const handleAddCategory = () => {
    if (!newCatName.trim()) {
      toast.error("Please enter a valid category name.");
      return;
    }
    const updated = saveCustomCategory(newCatName.trim());
    setCategories(updated);
    setCategoryFilter(newCatName.trim());
    setNewCatName("");
    setNewCatModalOpen(false);
    toast.success(`Category '${newCatName.trim()}' added successfully.`);
  };

  const handleOpenCreateModal = () => {
    const newId = `custom-formula-${Date.now()}`;
    setEditingFormula({
      id: newId,
      title: "",
      category: categories[0] || "Mathematics",
      subject: "Mathematics",
      level: "JHS",
      topic: "",
      summary: "",
      formulaDisplay: "",
      description: "",
      meaningOfSymbols: [{ symbol: "x", meaning: "Variable x", unit: "" }],
      units: "",
      whenToUse: [""],
      conditions: [""],
      stepByStepGuide: [""],
      isNonMathMethod: false,
      workedExamples: [{ title: "Worked Example 1", difficulty: "Easy", problem: "", solutionSteps: [""], finalAnswer: "" }],
      practiceQuestions: [{ id: `q-${Date.now()}`, question: "", difficulty: "Easy", options: ["", "", "", ""], correctAnswer: "", explanation: "" }],
      realWorldApplication: "",
      status: "published",
    });
    setEditorModalOpen(true);
  };

  const handleOpenEditModal = (item: FormulaItem) => {
    setEditingFormula({ ...item });
    setEditorModalOpen(true);
  };

  const handleDeleteFormula = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete formula '${title}'?`)) {
      deleteCustomFormula(id);
      refreshList();
      toast.success(`Formula '${title}' deleted.`);
    }
  };

  const handleSaveFormula = () => {
    if (!editingFormula.title || !editingFormula.formulaDisplay || !editingFormula.summary) {
      toast.error("Please provide Formula Title, Notation, and Short Summary.");
      return;
    }

    const itemToSave: FormulaItem = {
      id: editingFormula.id || `custom-formula-${Date.now()}`,
      title: editingFormula.title,
      category: editingFormula.category || "Mathematics",
      subject: editingFormula.subject || "Mathematics",
      level: (editingFormula.level as EducationLevel) || "JHS",
      topic: editingFormula.topic || "General",
      summary: editingFormula.summary,
      formulaDisplay: editingFormula.formulaDisplay,
      description: editingFormula.description || editingFormula.summary,
      meaningOfSymbols: (editingFormula.meaningOfSymbols || []).filter((s) => s.symbol.trim() !== ""),
      units: editingFormula.units || "",
      whenToUse: (editingFormula.whenToUse || []).filter((w) => w.trim() !== ""),
      conditions: (editingFormula.conditions || []).filter((c) => c.trim() !== ""),
      stepByStepGuide: (editingFormula.stepByStepGuide || []).filter((st) => st.trim() !== ""),
      isNonMathMethod: !!editingFormula.isNonMathMethod,
      workedExamples: (editingFormula.workedExamples || []).map((ex) => ({
        title: ex.title || "Worked Example",
        difficulty: ex.difficulty || "Easy",
        problem: ex.problem || "Sample Problem",
        solutionSteps: (ex.solutionSteps || []).filter((s) => s.trim() !== ""),
        finalAnswer: ex.finalAnswer || "",
      })),
      practiceQuestions: (editingFormula.practiceQuestions || []).map((q) => ({
        id: q.id || `q-${Math.random()}`,
        question: q.question || "Practice Question",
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
    setEditorModalOpen(false);
    toast.success(`Formula '${itemToSave.title}' saved successfully.`);
  };

  return (
    <AdminLayout activeKey="formula">
      <div className="space-y-6 pb-12">
        {/* Admin Header Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#5B3E96] via-[#4A327A] to-[#2E1952] p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Platform Formula & Learning System Management
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Formula & Problem-Solving Method Management
            </h1>
            <p className="text-sm text-purple-100 leading-relaxed">
              Add, update, and manage formulas, categories, educational levels, worked examples, step-by-step guides, and interactive practice items across Adesua.
            </p>
          </div>
        </div>

        {/* Action Controls & Filters */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-4 rounded-xl border border-border shadow-xs">
          <div className="flex flex-1 flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search formulas or topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-48 text-xs">
                <Layers className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories ({categories.length})</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-full sm:w-44 text-xs">
                <GraduationCap className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Levels</SelectItem>
                <SelectItem value="JHS">JHS</SelectItem>
                <SelectItem value="SHS">SHS</SelectItem>
                <SelectItem value="Tertiary">Tertiary</SelectItem>
                <SelectItem value="Advanced">Advanced</SelectItem>
                <SelectItem value="Both">Both (JHS & SHS)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNewCatModalOpen(true)}
              className="text-xs font-semibold gap-1.5"
            >
              <FolderPlus className="h-4 w-4" /> Add Category
            </Button>
            <Button
              size="sm"
              onClick={handleOpenCreateModal}
              className="bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs font-semibold gap-1.5 shadow-sm"
            >
              <Plus className="h-4 w-4" /> Add Formula
            </Button>
          </div>
        </div>

        {/* Formulas Catalog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFormulas.length === 0 ? (
            <div className="col-span-full p-12 text-center border rounded-xl bg-card space-y-3">
              <BookOpen className="h-10 w-10 mx-auto text-muted-foreground opacity-40" />
              <p className="text-sm font-semibold text-muted-foreground">No formulas found matching your filters.</p>
              <Button size="sm" variant="outline" onClick={() => { setSearchQuery(""); setCategoryFilter("All"); setLevelFilter("All"); }}>
                Reset Filters
              </Button>
            </div>
          ) : (
            filteredFormulas.map((f) => (
              <Card key={f.id} className="border-border hover:border-purple-300 transition-all flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-100 text-[#5B3E96] dark:bg-purple-950 dark:text-purple-300">
                      {f.category}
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

        {/* MODAL 1: ADD CUSTOM CATEGORY */}
        <Dialog open={newCatModalOpen} onOpenChange={setNewCatModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Add Custom Formula Category</DialogTitle>
              <DialogDescription className="text-xs">
                Create new subject/category buckets (e.g. "Advanced Calculus", "Economics", "Elective Maths").
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Category Name</Label>
                <Input
                  placeholder="e.g. Elective Mathematics"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setNewCatModalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleAddCategory} className="bg-[#5B3E96] hover:bg-[#4A327A] text-white">
                Save Category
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
                Configure comprehensive educational detail, symbols, worked examples, and practice questions.
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="basic" className="w-full space-y-4">
              <TabsList className="grid grid-cols-5 text-xs">
                <TabsTrigger value="basic">1. Overview & Notation</TabsTrigger>
                <TabsTrigger value="symbols">2. Symbols & Rules</TabsTrigger>
                <TabsTrigger value="principle">3. Principle Framework</TabsTrigger>
                <TabsTrigger value="examples">4. Worked Examples</TabsTrigger>
                <TabsTrigger value="practice">5. Practice Questions</TabsTrigger>
              </TabsList>

              {/* TAB 1: BASIC OVERVIEW & NOTATION */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Formula Name *</Label>
                    <Input
                      placeholder="e.g. Quadratic Formula"
                      value={editingFormula.title || ""}
                      onChange={(e) => setEditingFormula((p) => ({ ...p, title: e.target.value }))}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Category *</Label>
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

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Educational Level *</Label>
                    <Select
                      value={editingFormula.level || "JHS"}
                      onValueChange={(val: EducationLevel) => setEditingFormula((p) => ({ ...p, level: val }))}
                    >
                      <SelectTrigger className="text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="JHS">Basic School / JHS</SelectItem>
                        <SelectItem value="SHS">Senior High School / SHS</SelectItem>
                        <SelectItem value="Tertiary">Tertiary</SelectItem>
                        <SelectItem value="Advanced">Advanced</SelectItem>
                        <SelectItem value="Both">Both (JHS & SHS)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Topic *</Label>
                    <Input
                      placeholder="e.g. Algebra & Polynomials"
                      value={editingFormula.topic || ""}
                      onChange={(e) => setEditingFormula((p) => ({ ...p, topic: e.target.value }))}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Formula Notation / Display *</Label>
                  <Input
                    placeholder="e.g. x = (-b ± √(b² - 4ac)) / (2a)"
                    value={editingFormula.formulaDisplay || ""}
                    onChange={(e) => setEditingFormula((p) => ({ ...p, formulaDisplay: e.target.value }))}
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Short Summary / What is it? *</Label>
                  <Input
                    placeholder="e.g. Solves quadratic equations of the form ax² + bx + c = 0."
                    value={editingFormula.summary || ""}
                    onChange={(e) => setEditingFormula((p) => ({ ...p, summary: e.target.value }))}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Detailed Teaching Explanation</Label>
                  <Textarea
                    placeholder="Explain the concept in simple, level-appropriate terms..."
                    value={editingFormula.description || ""}
                    onChange={(e) => setEditingFormula((p) => ({ ...p, description: e.target.value }))}
                    rows={3}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Real-World / Subject Application</Label>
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
                    onCheckedChange={(chk) => setEditingFormula((p) => ({ ...p, isNonMathMethod: chk }))}
                  />
                  <Label htmlFor="non-math-toggle" className="text-xs font-medium cursor-pointer">
                    This is a Non-Mathematical Method Framework (e.g. English formal letter, Social Studies essay)
                  </Label>
                </div>
              </TabsContent>

              {/* TAB 3: PRINCIPLE FRAMEWORK & EXTENSIBILITY */}
              <TabsContent value="principle" className="space-y-4">
                <div className="p-3.5 rounded-lg border bg-purple-50/50 dark:bg-purple-950/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#5B3E96] uppercase">
                      Principle Version & Conceptual Learning Objectives
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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

                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Learning Objectives (One per line)</Label>
                      <Textarea
                        placeholder="e.g. Master Knowledge, Understanding, Application, and Reflection progression"
                        value={(editingFormula.principleDetail?.learningObjectives || []).join("\n")}
                        onChange={(e) => {
                          const lines = e.target.value.split("\n");
                          setEditingFormula((p) => ({
                            ...p,
                            principleDetail: { ...(p.principleDetail || {}), learningObjectives: lines },
                          }));
                        }}
                        rows={3}
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Conceptual Explanation</Label>
                    <Textarea
                      placeholder="Detailed conceptual explanation of the principle or framework..."
                      value={editingFormula.principleDetail?.conceptualExplanation || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingFormula((p) => ({
                          ...p,
                          principleDetail: { ...(p.principleDetail || {}), conceptualExplanation: val },
                        }));
                      }}
                      rows={3}
                      className="text-xs"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* TAB 2: SYMBOLS, UNITS & RULES */}
              <TabsContent value="symbols" className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold">Meaning of Symbols & Variables</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      onClick={() =>
                        setEditingFormula((p) => ({
                          ...p,
                          meaningOfSymbols: [...(p.meaningOfSymbols || []), { symbol: "", meaning: "", unit: "" }],
                        }))
                      }
                      className="text-xs"
                    >
                      + Add Symbol
                    </Button>
                  </div>

                  {(editingFormula.meaningOfSymbols || []).map((sym, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <Input
                        placeholder="Symbol (e.g. r)"
                        value={sym.symbol}
                        onChange={(e) => {
                          const updated = [...(editingFormula.meaningOfSymbols || [])];
                          updated[idx].symbol = e.target.value;
                          setEditingFormula((p) => ({ ...p, meaningOfSymbols: updated }));
                        }}
                        className="w-24 text-xs font-mono"
                      />
                      <Input
                        placeholder="Meaning (e.g. Radius of circle)"
                        value={sym.meaning}
                        onChange={(e) => {
                          const updated = [...(editingFormula.meaningOfSymbols || [])];
                          updated[idx].meaning = e.target.value;
                          setEditingFormula((p) => ({ ...p, meaningOfSymbols: updated }));
                        }}
                        className="flex-1 text-xs"
                      />
                      <Input
                        placeholder="Unit (e.g. cm)"
                        value={sym.unit || ""}
                        onChange={(e) => {
                          const updated = [...(editingFormula.meaningOfSymbols || [])];
                          updated[idx].unit = e.target.value;
                          setEditingFormula((p) => ({ ...p, meaningOfSymbols: updated }));
                        }}
                        className="w-24 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Applicable Units</Label>
                  <Input
                    placeholder="e.g. cm², Joules (J), Volts (V), %"
                    value={editingFormula.units || ""}
                    onChange={(e) => setEditingFormula((p) => ({ ...p, units: e.target.value }))}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Step-by-step How to Use (One per line)</Label>
                  <Textarea
                    placeholder="Step 1: Identify given variables&#10;Step 2: Substitute into equation&#10;Step 3: Solve for target variable"
                    value={(editingFormula.stepByStepGuide || []).join("\n")}
                    onChange={(e) =>
                      setEditingFormula((p) => ({ ...p, stepByStepGuide: e.target.value.split("\n") }))
                    }
                    rows={4}
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Conditions & Rules (One per line)</Label>
                  <Textarea
                    placeholder="e.g. Coefficient a cannot be zero&#10;Angle must be in degrees"
                    value={(editingFormula.conditions || []).join("\n")}
                    onChange={(e) =>
                      setEditingFormula((p) => ({ ...p, conditions: e.target.value.split("\n") }))
                    }
                    rows={3}
                    className="text-xs"
                  />
                </div>
              </TabsContent>

              {/* TAB 3: WORKED EXAMPLES */}
              <TabsContent value="examples" className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Worked Examples</Label>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() =>
                      setEditingFormula((p) => ({
                        ...p,
                        workedExamples: [
                          ...(p.workedExamples || []),
                          { title: "Worked Example", difficulty: "Easy", problem: "", solutionSteps: [""], finalAnswer: "" },
                        ],
                      }))
                    }
                    className="text-xs"
                  >
                    + Add Worked Example
                  </Button>
                </div>

                {(editingFormula.workedExamples || []).map((ex, idx) => (
                  <Card key={idx} className="p-3 border-border space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        placeholder="Example Title (e.g. Introductory Evaluation)"
                        value={ex.title || ""}
                        onChange={(e) => {
                          const updated = [...(editingFormula.workedExamples || [])];
                          updated[idx].title = e.target.value;
                          setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                        }}
                        className="text-xs font-semibold"
                      />
                      <Select
                        value={ex.difficulty || "Easy"}
                        onValueChange={(val: QuestionDifficulty) => {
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
                      placeholder="Problem statement (e.g. Solve x² - 5x + 6 = 0)"
                      value={ex.problem}
                      onChange={(e) => {
                        const updated = [...(editingFormula.workedExamples || [])];
                        updated[idx].problem = e.target.value;
                        setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                      }}
                      className="text-xs"
                    />

                    <Textarea
                      placeholder="Solution steps (One step per line)"
                      value={(ex.solutionSteps || []).join("\n")}
                      onChange={(e) => {
                        const updated = [...(editingFormula.workedExamples || [])];
                        updated[idx].solutionSteps = e.target.value.split("\n");
                        setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                      }}
                      rows={3}
                      className="text-xs font-mono"
                    />

                    <Input
                      placeholder="Final answer string (e.g. x = 3 or x = 2)"
                      value={ex.finalAnswer}
                      onChange={(e) => {
                        const updated = [...(editingFormula.workedExamples || [])];
                        updated[idx].finalAnswer = e.target.value;
                        setEditingFormula((p) => ({ ...p, workedExamples: updated }));
                      }}
                      className="text-xs font-bold text-[#5B3E96]"
                    />
                  </Card>
                ))}
              </TabsContent>

              {/* TAB 4: PRACTICE QUESTIONS */}
              <TabsContent value="practice" className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Interactive Practice Questions</Label>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() =>
                      setEditingFormula((p) => ({
                        ...p,
                        practiceQuestions: [
                          ...(p.practiceQuestions || []),
                          {
                            id: `q-${Date.now()}`,
                            question: "",
                            difficulty: "Easy",
                            options: ["", "", "", ""],
                            correctAnswer: "",
                            explanation: "",
                          },
                        ],
                      }))
                    }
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
                          const updated = [...(editingFormula.practiceQuestions || [])];
                          updated[idx].question = e.target.value;
                          setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                        }}
                        className="text-xs font-medium"
                      />
                      <Select
                        value={q.difficulty || "Easy"}
                        onValueChange={(val: QuestionDifficulty) => {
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
                          const updated = [...(editingFormula.practiceQuestions || [])];
                          updated[idx].correctAnswer = e.target.value;
                          setEditingFormula((p) => ({ ...p, practiceQuestions: updated }));
                        }}
                        className="text-xs font-bold text-emerald-600"
                      />
                      <Input
                        placeholder="Solution Explanation..."
                        value={q.explanation}
                        onChange={(e) => {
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

import { useState, useMemo, useEffect } from "react";
import { UserLayout } from "@/pages/dashboard/UserLayout";
import {
  getAllFormulas,
  getStoredCategories,
  DEFAULT_SUBJECTS,
  filterFormulas,
  isFormulaMatchingFilter,
  type FormulaItem,
  type QuestionDifficulty,
  type PracticeQuestion,
  type DynamicGeneratedPractice,
} from "@/lib/formulaData";
import { ScientificCalculator } from "@/components/formula/ScientificCalculator";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Search,
  Calculator,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Layers,
  GraduationCap,
  ListOrdered,
  XCircle,
  RefreshCw,
  Lightbulb,
  Info,
  Compass,
  FileText,
  Link as LinkIcon,
  AlertCircle,
  Zap,
  Globe,
  FilterX,
  Book,
} from "lucide-react";
import { toast } from "sonner";

export default function FormulaWorkspace() {
  const [allFormulas] = useState<FormulaItem[]>(() => getAllFormulas());
  const [categories] = useState<string[]>(() => getStoredCategories());

  // Mandatory Context Filter States
  const [selectedSubject, setSelectedCategorySubject] = useState<string>("Physics");
  const [selectedLevel, setSelectedLevel] = useState<string>("JHS");
  const [selectedTopic, setSelectedTopic] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Toggle between filtered context view and global search view
  const [isGlobalSearchMode, setIsGlobalSearchMode] = useState<boolean>(false);

  // Available topics dynamically derived from the selected Subject + Level
  const availableTopics = useMemo(() => {
    const matching = filterFormulas(allFormulas, {
      subject: selectedSubject,
      level: selectedLevel,
    });
    const topicSet = new Set<string>();
    matching.forEach((item) => {
      if (item.topic) topicSet.add(item.topic);
    });
    return Array.from(topicSet);
  }, [allFormulas, selectedSubject, selectedLevel]);

  // Reset topic filter when subject or level changes
  useEffect(() => {
    setSelectedTopic("All");
  }, [selectedSubject, selectedLevel]);

  // Primary filtered formula dataset using STRICT AND logic
  const filteredFormulas = useMemo(() => {
    if (isGlobalSearchMode) {
      return filterFormulas(allFormulas, {
        searchQuery,
      });
    }
    return filterFormulas(allFormulas, {
      subject: selectedSubject,
      level: selectedLevel,
      topic: selectedTopic,
      category: selectedCategory,
      searchQuery,
    });
  }, [allFormulas, selectedSubject, selectedLevel, selectedTopic, selectedCategory, searchQuery, isGlobalSearchMode]);

  // Active formula selection state
  const [activeFormula, setActiveFormula] = useState<FormulaItem | null>(() => filteredFormulas[0] || null);

  // Ensure activeFormula stays synchronized with filtered dataset
  useEffect(() => {
    if (filteredFormulas.length > 0) {
      if (!activeFormula || !filteredFormulas.some((f) => f.id === activeFormula.id)) {
        setActiveFormula(filteredFormulas[0]);
      }
    } else {
      setActiveFormula(null);
    }
  }, [filteredFormulas, activeFormula]);

  // Dynamic variable inputs for calculation solver
  const [variableInputs, setVariableInputs] = useState<Record<string, number>>({});

  useEffect(() => {
    if (activeFormula) {
      const init: Record<string, number> = {};
      activeFormula.variables?.forEach((v) => {
        init[v.symbol] = v.defaultValue ?? 0;
      });
      setVariableInputs(init);
    } else {
      setVariableInputs({});
    }
  }, [activeFormula]);

  // Practice question state
  const [practiceDifficulty, setPracticeDifficulty] = useState<QuestionDifficulty>("Easy");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});

  // Dynamic practice question state
  const [dynamicQuestion, setDynamicQuestion] = useState<DynamicGeneratedPractice | null>(null);
  const [dynamicUserAnswer, setDynamicUserAnswer] = useState<string>("");
  const [dynamicSubmitted, setDynamicSubmitted] = useState<boolean>(false);

  // Select formula handler
  const handleSelectFormula = (item: FormulaItem) => {
    setActiveFormula(item);
    const init: Record<string, number> = {};
    item.variables?.forEach((v) => {
      init[v.symbol] = v.defaultValue ?? 0;
    });
    setVariableInputs(init);
    setQuizAnswers({});
    setQuizSubmitted({});

    if (item.generateDynamicPractice) {
      setDynamicQuestion(item.generateDynamicPractice(practiceDifficulty));
    } else {
      setDynamicQuestion(null);
    }
    setDynamicUserAnswer("");
    setDynamicSubmitted(false);
  };

  // Compute calculation result for active formula
  const calculationResult = useMemo(() => {
    if (!activeFormula || !activeFormula.calculate) return null;
    return activeFormula.calculate(variableInputs);
  }, [activeFormula, variableInputs]);

  // Handle dynamic question regeneration
  const handleRegenerateDynamicQuestion = () => {
    if (activeFormula && activeFormula.generateDynamicPractice) {
      setDynamicQuestion(activeFormula.generateDynamicPractice(practiceDifficulty));
      setDynamicUserAnswer("");
      setDynamicSubmitted(false);
    }
  };

  const handleVerifyQuizOption = (qId: string) => {
    setQuizSubmitted((prev) => ({ ...prev, [qId]: true }));
  };

  return (
    <UserLayout activeKey="formulas">
      <div className="space-y-6 pb-12">
        {/* Workspace Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#5B3E96] via-[#4A327A] to-[#3B2563] p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Exact Context Learning: Selected Subject + Level = Strict Content
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Adesua Level & Subject-Aware Formula System
            </h1>
            <p className="text-sm text-purple-100 leading-relaxed">
              Select a Subject and Educational Level. Content, explanations, worked examples, practice questions, and solvers strictly match your chosen learning context.
            </p>
          </div>
        </div>

        {/* Primary Control Bar: Strict Context Filters (Subject + Level + Topic + Search) */}
        <div className="bg-card p-4 rounded-xl border border-border shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {/* 1. SUBJECT FILTER */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                <Book className="h-3.5 w-3.5 text-[#5B3E96]" /> 1. Subject *
              </label>
              <Select
                value={selectedSubject}
                onValueChange={(val) => {
                  setSelectedCategorySubject(val);
                  setIsGlobalSearchMode(false);
                }}
              >
                <SelectTrigger className="text-xs font-semibold bg-background">
                  <SelectValue placeholder="Select Subject" />
                </SelectTrigger>
                <SelectContent>
                  {DEFAULT_SUBJECTS.map((sub) => (
                    <SelectItem key={sub} value={sub}>
                      {sub}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 2. EDUCATIONAL LEVEL FILTER */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                <GraduationCap className="h-3.5 w-3.5 text-[#5B3E96]" /> 2. Educational Level *
              </label>
              <Select
                value={selectedLevel}
                onValueChange={(val) => {
                  setSelectedLevel(val);
                  setIsGlobalSearchMode(false);
                }}
              >
                <SelectTrigger className="text-xs font-semibold bg-background">
                  <SelectValue placeholder="Select Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="JHS">Basic / JHS</SelectItem>
                  <SelectItem value="SHS">Senior High School (SHS)</SelectItem>
                  <SelectItem value="Tertiary">Tertiary</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 3. TOPIC FILTER */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                <Layers className="h-3.5 w-3.5 text-[#5B3E96]" /> 3. Topic
              </label>
              <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                <SelectTrigger className="text-xs bg-background">
                  <SelectValue placeholder="All Topics" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Topics ({availableTopics.length})</SelectItem>
                  {availableTopics.map((top) => (
                    <SelectItem key={top} value={top}>
                      {top}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 4. CONTEXTUAL SEARCH INPUT */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                <Search className="h-3.5 w-3.5 text-[#5B3E96]" /> 4. Search in View
              </label>
              <div className="relative">
                <Input
                  placeholder={
                    isGlobalSearchMode
                      ? "Global library search..."
                      : `Search in ${selectedSubject} (${selectedLevel})...`
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="text-xs pr-8 bg-background"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Active Context Status Indicator Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-muted-foreground">Active Context:</span>
              <Badge className="bg-[#5B3E96] text-white font-bold">{selectedSubject}</Badge>
              <Badge variant="secondary" className="font-bold">{selectedLevel} Level</Badge>
              {selectedTopic !== "All" && <Badge variant="outline">{selectedTopic}</Badge>}
              {isGlobalSearchMode && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <Globe className="h-3 w-3" /> Global Search Override Active
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isGlobalSearchMode ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsGlobalSearchMode(true)}
                  className="text-xs text-[#5B3E96] dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950 gap-1.5"
                >
                  <Globe className="h-3.5 w-3.5" /> Search Entire Library
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setIsGlobalSearchMode(false);
                    setSearchQuery("");
                  }}
                  className="text-xs gap-1.5"
                >
                  <FilterX className="h-3.5 w-3.5" /> Back to Filtered Context View
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Matching Formula Catalog (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Matching Content ({filteredFormulas.length})
              </span>
            </div>

            <div className="space-y-2 max-h-[750px] overflow-y-auto pr-1 custom-scrollbar">
              {filteredFormulas.length === 0 ? (
                <Card className="p-6 text-center border-dashed space-y-3 bg-muted/20">
                  <AlertCircle className="h-10 w-10 mx-auto text-amber-500 opacity-80" />
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-foreground">No formulas available</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      No formula is currently available for{" "}
                      <strong>{selectedSubject} ({selectedLevel})</strong>
                      {selectedTopic !== "All" ? ` under topic "${selectedTopic}"` : ""}.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedTopic("All");
                        setSearchQuery("");
                        setIsGlobalSearchMode(false);
                      }}
                      className="text-xs"
                    >
                      Reset Topic & Search Filters
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setIsGlobalSearchMode(true)}
                      className="text-xs bg-[#5B3E96] text-white"
                    >
                      Browse Entire Library
                    </Button>
                  </div>
                </Card>
              ) : (
                filteredFormulas.map((item) => {
                  const isSelected = activeFormula?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectFormula(item)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? "bg-[#5B3E96] text-white border-[#5B3E96] shadow-md"
                          : "bg-card hover:bg-muted/60 border-border text-foreground"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-purple-100 text-[#5B3E96] dark:bg-purple-950 dark:text-purple-300"
                          }`}
                        >
                          {item.subject}
                        </span>
                        <Badge
                          variant="outline"
                          className={isSelected ? "border-white/30 text-white" : ""}
                        >
                          {item.level}
                        </Badge>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold truncate">{item.title}</h4>
                        <p
                          className={`text-xs line-clamp-1 ${
                            isSelected ? "text-purple-100" : "text-muted-foreground"
                          }`}
                        >
                          {item.topic}
                        </p>
                      </div>

                      <div
                        className={`text-xs font-mono p-1.5 rounded truncate ${
                          isSelected ? "bg-white/10 text-amber-200" : "bg-muted text-foreground"
                        }`}
                      >
                        {item.formulaDisplay}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Complete Teaching & Interactive Workspace (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {!activeFormula ? (
              <Card className="p-12 text-center border-dashed space-y-3 bg-card">
                <Info className="h-12 w-10 mx-auto text-muted-foreground opacity-40" />
                <h3 className="text-base font-bold text-foreground">No Formula Selected</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Select a subject, level, or search term to load matching formula content, explanations, worked examples, and solvers.
                </p>
              </Card>
            ) : (
              <Tabs defaultValue="teach" className="w-full">
                <TabsList className="grid grid-cols-2 w-full mb-4">
                  <TabsTrigger value="teach" className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" /> 1. Concept Learning & Step-by-Step Solver
                  </TabsTrigger>
                  <TabsTrigger value="calculator" className="flex items-center gap-2">
                    <Calculator className="h-4 w-4" /> 2. Scientific Calculator
                  </TabsTrigger>
                </TabsList>

                {/* TAB 1: CONCEPT LEARNING & STEP-BY-STEP SOLVER */}
                <TabsContent value="teach" className="space-y-6">
                  <Card className="border-purple-100 dark:border-purple-900 shadow-sm">
                    <CardHeader className="pb-3 border-b">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className="bg-[#5B3E96]">{activeFormula.subject}</Badge>
                            <Badge variant="secondary">{activeFormula.level} Level</Badge>
                            <span className="text-xs text-muted-foreground font-medium">
                              • {activeFormula.topic}
                            </span>
                          </div>
                          <CardTitle className="text-2xl font-extrabold text-foreground">
                            {activeFormula.title}
                          </CardTitle>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-6 pt-5">
                      {/* SECTION 1: WHAT IS IT? */}
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Info className="h-4 w-4 text-[#5B3E96]" /> What is it?
                        </h3>
                        <p className="text-sm text-foreground leading-relaxed font-medium">
                          {activeFormula.summary}
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {activeFormula.description}
                        </p>
                      </div>

                      {/* SECTION 2: FORMULA NOTATION DISPLAY */}
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-[#5B3E96]" /> Formula Notation
                        </h3>
                        <div className="p-4 rounded-xl bg-slate-900 text-amber-300 font-mono text-center text-lg md:text-xl font-bold tracking-wide shadow-inner">
                          {activeFormula.formulaDisplay}
                        </div>
                      </div>

                      {/* SECTION 3: SYMBOLS AND UNITS */}
                      {((activeFormula.meaningOfSymbols && activeFormula.meaningOfSymbols.length > 0) ||
                        activeFormula.units) && (
                        <div className="space-y-2 p-4 rounded-xl bg-muted/40 border border-border">
                          <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Lightbulb className="h-4 w-4 text-[#5B3E96]" /> Variable Symbols & Units
                          </h3>

                          {activeFormula.meaningOfSymbols && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {activeFormula.meaningOfSymbols.map((sym, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-2 p-2 rounded bg-card border border-border"
                                >
                                  <span className="font-mono font-bold text-[#5B3E96] dark:text-purple-300 w-12 text-center bg-purple-50 dark:bg-purple-950 p-1 rounded">
                                    {sym.symbol}
                                  </span>
                                  <span className="text-foreground flex-1">{sym.meaning}</span>
                                  {sym.unit && (
                                    <Badge variant="outline" className="text-[10px]">
                                      {sym.unit}
                                    </Badge>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {activeFormula.units && (
                            <div className="text-xs text-muted-foreground pt-1">
                              <strong>Applicable Units:</strong> {activeFormula.units}
                            </div>
                          )}
                        </div>
                      )}

                      {/* SECTION 4: PRINCIPLE BREAKDOWN (IF ADESUA PRINCIPLE) */}
                      {activeFormula.principleDetail?.mathematicalExplanation && (
                        <div className="space-y-3 p-4 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/30 dark:bg-purple-950/10">
                          <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4 text-[#5B3E96]" /> Mathematical Foundations Behind The Principle
                          </h3>

                          <Accordion type="single" collapsible className="w-full text-xs">
                            <AccordionItem value="item-1">
                              <AccordionTrigger className="font-semibold text-xs py-2">
                                1. Percentages & Decimal Conversion
                              </AccordionTrigger>
                              <AccordionContent className="text-muted-foreground space-y-1">
                                <p>{activeFormula.principleDetail.mathematicalExplanation.percentages}</p>
                                <p className="font-mono text-[11px] bg-background p-2 rounded border">
                                  {activeFormula.principleDetail.mathematicalExplanation.decimalConversion}
                                </p>
                              </AccordionContent>
                            </AccordionItem>

                            <AccordionItem value="item-2">
                              <AccordionTrigger className="font-semibold text-xs py-2">
                                2. Fourth Root & Geometric Mean Rationale
                              </AccordionTrigger>
                              <AccordionContent className="text-muted-foreground space-y-1">
                                <p>{activeFormula.principleDetail.mathematicalExplanation.fourthRoots}</p>
                                <p>{activeFormula.principleDetail.mathematicalExplanation.whyFourthRoot}</p>
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        </div>
                      )}

                      {/* SECTION 5: WHEN DO I USE IT & CONDITIONS */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {activeFormula.whenToUse && activeFormula.whenToUse.length > 0 && (
                          <div className="space-y-2 p-3.5 rounded-xl border bg-purple-50/40 dark:bg-purple-950/20">
                            <h4 className="text-xs font-bold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1">
                              <Compass className="h-3.5 w-3.5 text-[#5B3E96]" /> When do I use it?
                            </h4>
                            <ul className="list-disc list-inside text-xs space-y-1 text-muted-foreground">
                              {activeFormula.whenToUse.map((w, idx) => (
                                <li key={idx}>{w}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {activeFormula.conditions && activeFormula.conditions.length > 0 && (
                          <div className="space-y-2 p-3.5 rounded-xl border bg-amber-50/40 dark:bg-amber-950/20">
                            <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                              <AlertCircle className="h-3.5 w-3.5 text-amber-600" /> Conditions & Rules
                            </h4>
                            <ul className="list-disc list-inside text-xs space-y-1 text-muted-foreground">
                              {activeFormula.conditions.map((c, idx) => (
                                <li key={idx}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* SECTION 6: HOW DOES IT WORK / STEP-BY-STEP SOLVER */}
                      <div className="space-y-3">
                        <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <ListOrdered className="h-4 w-4 text-[#5B3E96]" /> How does it work? (Process & Guide)
                        </h3>

                        {activeFormula.stepByStepGuide && activeFormula.stepByStepGuide.length > 0 && (
                          <div className="space-y-2">
                            {activeFormula.stepByStepGuide.map((step, idx) => (
                              <div key={idx} className="flex gap-2.5 p-2.5 rounded-lg bg-card border text-xs">
                                <span className="h-5 w-5 rounded-full bg-[#5B3E96] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="text-foreground leading-normal">{step}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Interactive Computational Solver */}
                        {activeFormula.calculate && activeFormula.variables && (
                          <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/20 space-y-4 mt-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#5B3E96] dark:text-purple-300 uppercase">
                              <Calculator className="h-4 w-4" /> Live Interactive Solver
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                              {activeFormula.variables.map((v) => (
                                <div key={v.symbol} className="space-y-1">
                                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                                    <span>
                                      {v.name} ({v.symbol})
                                    </span>
                                    {v.unit && (
                                      <span className="text-[10px] text-muted-foreground">
                                        [{v.unit}]
                                      </span>
                                    )}
                                  </label>
                                  <Input
                                    type="number"
                                    value={variableInputs[v.symbol] ?? ""}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      setVariableInputs((prev) => ({
                                        ...prev,
                                        [v.symbol]: isNaN(val) ? 0 : val,
                                      }));
                                    }}
                                    className="bg-background font-mono text-xs"
                                  />
                                </div>
                              ))}
                            </div>

                            {/* Calculated Result Output */}
                            {calculationResult && (
                              <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                                <div className="flex items-center justify-between border-b pb-2">
                                  <span className="text-xs font-bold text-muted-foreground uppercase">
                                    Calculated Result ({activeFormula.targetVariable || "Target"})
                                  </span>
                                  <span className="text-lg font-extrabold text-[#5B3E96] dark:text-purple-300 font-mono">
                                    {calculationResult.result} {calculationResult.unit}
                                  </span>
                                </div>

                                <div className="space-y-1">
                                  <span className="text-xs font-bold text-foreground">
                                    Calculation Steps:
                                  </span>
                                  <ol className="list-decimal list-inside text-xs space-y-1 text-muted-foreground font-mono bg-muted/50 p-2.5 rounded-lg">
                                    {calculationResult.steps.map((st, idx) => (
                                      <li key={idx}>{st}</li>
                                    ))}
                                  </ol>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* SECTION 7: WORKED EXAMPLES */}
                      {activeFormula.workedExamples && activeFormula.workedExamples.length > 0 && (
                        <div className="space-y-3 border-t pt-4">
                          <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Worked Examples ({activeFormula.workedExamples.length})
                          </h3>

                          <div className="space-y-3">
                            {activeFormula.workedExamples.map((ex, idx) => (
                              <Card key={idx} className="bg-muted/30 border-muted">
                                <CardContent className="p-3.5 space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-foreground">
                                      {ex.title || `Worked Example ${idx + 1}`}: {ex.problem}
                                    </span>
                                    {ex.difficulty && (
                                      <Badge variant="outline" className="text-[10px]">
                                        {ex.difficulty}
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-xs space-y-1 text-muted-foreground font-mono bg-background p-2.5 rounded border">
                                    {ex.solutionSteps.map((s, sIdx) => (
                                      <div key={sIdx}>• {s}</div>
                                    ))}
                                    <div className="text-[#5B3E96] dark:text-purple-300 font-bold pt-1">
                                      Final Answer: {ex.finalAnswer}
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* SECTION 8: INTERACTIVE PRACTICE & QUESTION GENERATOR */}
                      <div className="space-y-4 border-t pt-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                          <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                            <HelpCircle className="h-4 w-4 text-[#5B3E96]" /> Practice Questions & Generator
                          </h3>

                          <div className="flex items-center gap-2">
                            <Select
                              value={practiceDifficulty}
                              onValueChange={(val: QuestionDifficulty) => {
                                setPracticeDifficulty(val);
                                if (activeFormula.generateDynamicPractice) {
                                  setDynamicQuestion(activeFormula.generateDynamicPractice(val));
                                  setDynamicUserAnswer("");
                                  setDynamicSubmitted(false);
                                }
                              }}
                            >
                              <SelectTrigger className="w-32 h-8 text-xs">
                                <SelectValue placeholder="Difficulty" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Easy">Easy</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Advanced">Advanced</SelectItem>
                              </SelectContent>
                            </Select>

                            {activeFormula.generateDynamicPractice && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleRegenerateDynamicQuestion}
                                className="h-8 text-xs gap-1.5"
                              >
                                <RefreshCw className="h-3.5 w-3.5" /> Generate New Question
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* DYNAMIC GENERATED QUESTION */}
                        {dynamicQuestion && (
                          <Card className="border-purple-200 dark:border-purple-800 bg-purple-50/30 dark:bg-purple-950/10">
                            <CardContent className="p-4 space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <Badge className="bg-[#5B3E96]">Context Question Generator</Badge>
                                  <Badge variant="outline" className="text-[10px]">
                                    {activeFormula.subject} ({activeFormula.level})
                                  </Badge>
                                </div>
                                <Badge variant="outline" className="text-[10px]">
                                  {dynamicQuestion.difficulty}
                                </Badge>
                              </div>

                              <p className="text-xs font-semibold text-foreground leading-relaxed">
                                {dynamicQuestion.question}
                              </p>

                              <div className="flex items-center gap-2 pt-1">
                                <Input
                                  placeholder="Enter your answer..."
                                  value={dynamicUserAnswer}
                                  onChange={(e) => setDynamicUserAnswer(e.target.value)}
                                  disabled={dynamicSubmitted}
                                  className="text-xs max-w-sm"
                                />
                                <Button
                                  size="sm"
                                  onClick={() => setDynamicSubmitted(true)}
                                  disabled={!dynamicUserAnswer.trim() || dynamicSubmitted}
                                  className="bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs"
                                >
                                  Check Answer
                                </Button>
                              </div>

                              {dynamicSubmitted && (
                                <div className="space-y-2 p-3 rounded bg-card border text-xs">
                                  <div className="flex items-center gap-2 font-bold">
                                    {dynamicUserAnswer.trim().toLowerCase() ===
                                    dynamicQuestion.correctAnswer.toLowerCase() ? (
                                      <span className="text-emerald-600 flex items-center gap-1">
                                        <CheckCircle2 className="h-4 w-4" /> Correct! Excellent work!
                                      </span>
                                    ) : (
                                      <span className="text-amber-600 flex items-center gap-1">
                                        <Info className="h-4 w-4" /> Solution comparison below
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-muted-foreground">
                                    <strong>Correct Answer:</strong> {dynamicQuestion.correctAnswer}
                                  </div>
                                  <div className="font-mono text-muted-foreground bg-muted p-2 rounded text-[11px] space-y-0.5">
                                    {dynamicQuestion.solutionSteps.map((s, idx) => (
                                      <div key={idx}>• {s}</div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )}

                        {/* STATIC CURATED PRACTICE QUESTIONS */}
                        {activeFormula.practiceQuestions && activeFormula.practiceQuestions.length > 0 && (
                          <div className="space-y-3">
                            {activeFormula.practiceQuestions.map((q) => {
                              const isSubmitted = quizSubmitted[q.id];
                              const selected = quizAnswers[q.id];
                              const isCorrect = selected === q.correctAnswer;

                              return (
                                <Card key={q.id} className="border-border">
                                  <CardContent className="p-4 space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-xs font-semibold text-foreground leading-relaxed flex-1">
                                        {q.question}
                                      </p>
                                      {q.difficulty && (
                                        <Badge variant="outline" className="text-[10px]">
                                          {q.difficulty}
                                        </Badge>
                                      )}
                                    </div>

                                    {q.options && (
                                      <RadioGroup
                                        value={selected}
                                        onValueChange={(val) =>
                                          setQuizAnswers((p) => ({ ...p, [q.id]: val }))
                                        }
                                        disabled={isSubmitted}
                                        className="space-y-1.5"
                                      >
                                        {q.options.map((opt) => (
                                          <div key={opt} className="flex items-center space-x-2">
                                            <RadioGroupItem value={opt} id={`${q.id}-${opt}`} />
                                            <Label
                                              htmlFor={`${q.id}-${opt}`}
                                              className="text-xs cursor-pointer"
                                            >
                                              {opt}
                                            </Label>
                                          </div>
                                        ))}
                                      </RadioGroup>
                                    )}

                                    <div className="flex items-center justify-between pt-2">
                                      <Button
                                        size="sm"
                                        disabled={!selected || isSubmitted}
                                        onClick={() => handleVerifyQuizOption(q.id)}
                                        className="bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs"
                                      >
                                        Check Answer
                                      </Button>

                                      {isSubmitted && (
                                        <div className="flex items-center gap-1 text-xs font-bold">
                                          {isCorrect ? (
                                            <span className="text-emerald-600 flex items-center gap-1">
                                              <CheckCircle2 className="h-4 w-4" /> Correct!
                                            </span>
                                          ) : (
                                            <span className="text-rose-600 flex items-center gap-1">
                                              <XCircle className="h-4 w-4" /> Incorrect
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>

                                    {isSubmitted && (
                                      <div className="p-2.5 rounded bg-muted text-xs text-muted-foreground leading-relaxed space-y-1">
                                        <div>
                                          <strong>Explanation:</strong> {q.explanation}
                                        </div>
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* SECTION 9: REAL-WORLD APPLICATION */}
                      {activeFormula.realWorldApplication && (
                        <div className="space-y-1.5 p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900">
                          <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Zap className="h-4 w-4 text-[#5B3E96]" /> Real-World & Subject Application
                          </h3>
                          <p className="text-xs text-foreground leading-relaxed">
                            {activeFormula.realWorldApplication}
                          </p>
                        </div>
                      )}

                      {/* SECTION 10: CONTEXT-AWARE RELATED FORMULAS LINKING */}
                      {(activeFormula.prerequisiteIds || activeFormula.relatedFormulaIds) && (
                        <div className="space-y-2 border-t pt-4">
                          <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                            <LinkIcon className="h-4 w-4 text-[#5B3E96]" /> Related Formulas in this Learning Context
                          </h3>

                          <div className="flex flex-wrap gap-2">
                            {activeFormula.prerequisiteIds?.map((preId) => {
                              const pre = allFormulas.find((f) => f.id === preId);
                              if (!pre) return null;
                              // Check if prerequisite matches current context
                              const matchesContext = isFormulaMatchingFilter(pre, {
                                subject: selectedSubject,
                                level: selectedLevel,
                              });
                              return (
                                <Button
                                  key={preId}
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (!matchesContext) {
                                      // If prerequisite belongs to another subject/level, ask user
                                      if (
                                        confirm(
                                          `Prerequisite "${pre.title}" belongs to ${pre.subject} (${pre.level}). Switch context to ${pre.subject} (${pre.level})?`
                                        )
                                      ) {
                                        setSelectedCategorySubject(pre.subject);
                                        setSelectedLevel(pre.level);
                                        handleSelectFormula(pre);
                                      }
                                    } else {
                                      handleSelectFormula(pre);
                                    }
                                  }}
                                  className={`text-xs gap-1.5 ${
                                    matchesContext
                                      ? "bg-amber-50/50 dark:bg-amber-950/20"
                                      : "opacity-75"
                                  }`}
                                >
                                  <span className="font-bold text-amber-700">Prerequisite:</span>{" "}
                                  {pre.title} {!matchesContext && `(${pre.subject} ${pre.level})`}
                                </Button>
                              );
                            })}

                            {activeFormula.relatedFormulaIds?.map((relId) => {
                              const rel = allFormulas.find((f) => f.id === relId);
                              if (!rel) return null;
                              const matchesContext = isFormulaMatchingFilter(rel, {
                                subject: selectedSubject,
                                level: selectedLevel,
                              });
                              return (
                                <Button
                                  key={relId}
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (!matchesContext) {
                                      if (
                                        confirm(
                                          `Related item "${rel.title}" belongs to ${rel.subject} (${rel.level}). Switch context to ${rel.subject} (${rel.level})?`
                                        )
                                      ) {
                                        setSelectedCategorySubject(rel.subject);
                                        setSelectedLevel(rel.level);
                                        handleSelectFormula(rel);
                                      }
                                    } else {
                                      handleSelectFormula(rel);
                                    }
                                  }}
                                  className="text-xs gap-1.5"
                                >
                                  <span className="font-bold text-[#5B3E96]">Related:</span>{" "}
                                  {rel.title} {!matchesContext && `(${rel.subject} ${rel.level})`}
                                </Button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* TAB 2: SCIENTIFIC CALCULATOR */}
                <TabsContent value="calculator">
                  <ScientificCalculator />
                </TabsContent>
              </Tabs>
            )}
          </div>
        </div>
      </div>
    </UserLayout>
  );
}

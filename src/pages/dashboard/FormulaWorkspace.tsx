import { useState, useMemo } from "react";
import { UserLayout } from "@/pages/dashboard/UserLayout";
import {
  getAllFormulas,
  getStoredCategories,
  type FormulaItem,
  type EducationLevel,
  type QuestionDifficulty,
  type PracticeQuestion,
  type DynamicGeneratedPractice,
} from "@/lib/formulaData";
import { ScientificCalculator } from "@/components/formula/ScientificCalculator";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  ArrowRight,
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
  Check,
  AlertCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

export default function FormulaWorkspace() {
  const [allFormulas, setAllFormulas] = useState<FormulaItem[]>(() => getAllFormulas());
  const [categories, setCategories] = useState<string[]>(() => getStoredCategories());
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedLevel, setSelectedLevel] = useState<string>("All");

  const [activeFormula, setActiveFormula] = useState<FormulaItem>(() => allFormulas[0] || getAllFormulas()[0]);

  // Dynamic variable inputs for calculation
  const [variableInputs, setVariableInputs] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    activeFormula?.variables?.forEach((v) => {
      init[v.symbol] = v.defaultValue ?? 0;
    });
    return init;
  });

  // Practice question state
  const [practiceDifficulty, setPracticeDifficulty] = useState<QuestionDifficulty>("Easy");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});
  const [userNumberAnswer, setUserNumberAnswer] = useState<string>("");

  // Dynamic practice question generated on demand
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
    setUserNumberAnswer("");

    // Reset dynamic practice
    if (item.generateDynamicPractice) {
      setDynamicQuestion(item.generateDynamicPractice(practiceDifficulty));
    } else {
      setDynamicQuestion(null);
    }
    setDynamicUserAnswer("");
    setDynamicSubmitted(false);
  };

  // Filter formulas by search query, subject/category, educational level, topic, keywords
  const filteredFormulas = useMemo(() => {
    return allFormulas.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        (item.subject && item.subject.toLowerCase().includes(q)) ||
        item.description.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.formulaDisplay.toLowerCase().includes(q) ||
        (item.meaningOfSymbols && item.meaningOfSymbols.some((s) => s.meaning.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q)));

      const matchCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      const matchLevel =
        selectedLevel === "All" ||
        item.level === "Both" ||
        item.level === selectedLevel;

      return matchSearch && matchCategory && matchLevel;
    });
  }, [allFormulas, searchQuery, selectedCategory, selectedLevel]);

  // Compute calculation result for active formula
  const calculationResult = useMemo(() => {
    if (!activeFormula.calculate) return null;
    return activeFormula.calculate(variableInputs);
  }, [activeFormula, variableInputs]);

  // Handle dynamic question generation
  const handleRegenerateDynamicQuestion = () => {
    if (activeFormula.generateDynamicPractice) {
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
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> JHS, SHS, Tertiary & Advanced Learning & Practice System
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Adesua Level-Aware Formula & Method System
            </h1>
            <p className="text-sm text-purple-100 leading-relaxed">
              Master core concepts, understand mathematical & scientific relationships, practice step-by-step problem solving, and generate dynamic questions.
            </p>
          </div>
        </div>

        {/* Top Control Bar: Search & Category/Level Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-card p-4 rounded-xl border border-border shadow-xs">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search formulas, subjects, topics, or symbols (e.g. Quadratic, Ohm's Law, BODMAS)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="text-xs">
                <Layers className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories ({categories.length})</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select value={selectedLevel} onValueChange={setSelectedLevel}>
              <SelectTrigger className="text-xs">
                <GraduationCap className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Education Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Levels (JHS to Advanced)</SelectItem>
                <SelectItem value="JHS">Basic School / JHS</SelectItem>
                <SelectItem value="SHS">Senior High School / SHS</SelectItem>
                <SelectItem value="Tertiary">Tertiary</SelectItem>
                <SelectItem value="Advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Formula List Catalog (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Matching Formulas ({filteredFormulas.length})
              </span>
            </div>

            <div className="space-y-2 max-h-[750px] overflow-y-auto pr-1 custom-scrollbar">
              {filteredFormulas.length === 0 ? (
                <div className="p-6 text-center border rounded-xl bg-muted/40 space-y-2">
                  <HelpCircle className="h-8 w-8 mx-auto text-muted-foreground opacity-50" />
                  <p className="text-sm text-muted-foreground font-medium">No matching formulas found.</p>
                  <Button size="sm" variant="outline" onClick={() => { setSearchQuery(""); setSelectedCategory("All"); setSelectedLevel("All"); }}>
                    Reset Filters
                  </Button>
                </div>
              ) : (
                filteredFormulas.map((item) => {
                  const isSelected = activeFormula.id === item.id;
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
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isSelected ? "bg-white/20 text-white" : "bg-purple-100 text-[#5B3E96] dark:bg-purple-950 dark:text-purple-300"}`}>
                          {item.category}
                        </span>
                        <Badge variant="outline" className={isSelected ? "border-white/30 text-white" : ""}>
                          {item.level}
                        </Badge>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold truncate">{item.title}</h4>
                        <p className={`text-xs line-clamp-1 ${isSelected ? "text-purple-100" : "text-muted-foreground"}`}>
                          {item.topic}
                        </p>
                      </div>

                      <div className={`text-xs font-mono p-1.5 rounded truncate ${isSelected ? "bg-white/10 text-amber-200" : "bg-muted text-foreground"}`}>
                        {item.formulaDisplay}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Complete 14-Point Teaching & Interactive Workspace (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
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
                          <Badge className="bg-[#5B3E96]">{activeFormula.category}</Badge>
                          <Badge variant="secondary">{activeFormula.level} Level</Badge>
                          <span className="text-xs text-muted-foreground font-medium">• {activeFormula.topic}</span>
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
                        <FileText className="h-4 w-4 text-[#5B3E96]" /> Formula
                      </h3>
                      <div className="p-4 rounded-xl bg-slate-900 text-amber-300 font-mono text-center text-lg md:text-xl font-bold tracking-wide shadow-inner">
                        {activeFormula.formulaDisplay}
                      </div>
                    </div>

                    {/* SECTION 3: SYMBOLS AND UNITS */}
                    {((activeFormula.meaningOfSymbols && activeFormula.meaningOfSymbols.length > 0) || activeFormula.units) && (
                      <div className="space-y-2 p-4 rounded-xl bg-muted/40 border border-border">
                        <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Lightbulb className="h-4 w-4 text-[#5B3E96]" /> What do the symbols mean & Units?
                        </h3>

                        {activeFormula.meaningOfSymbols && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {activeFormula.meaningOfSymbols.map((sym, idx) => (
                              <div key={idx} className="flex items-center gap-2 p-2 rounded bg-card border border-border">
                                <span className="font-mono font-bold text-[#5B3E96] dark:text-purple-300 w-12 text-center bg-purple-50 dark:bg-purple-950 p-1 rounded">
                                  {sym.symbol}
                                </span>
                                <span className="text-foreground flex-1">{sym.meaning}</span>
                                {sym.unit && <Badge variant="outline" className="text-[10px]">{sym.unit}</Badge>}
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

                    {/* SECTION 4: PRINCIPLE DETAILED MATHEMATICAL & CONCEPTUAL BREAKDOWN (IF ADESUA PRINCIPLE) */}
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
                              2. Conceptual Order & Multiplication
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground space-y-1">
                              <p>The four dimensions must strictly maintain conceptual progression: Knowledge (K) → Understanding (U) → Application (A) → Reflection (R).</p>
                              <p className="font-mono text-[11px] bg-background p-2 rounded border">
                                {activeFormula.principleDetail.mathematicalExplanation.multiplication}
                              </p>
                            </AccordionContent>
                          </AccordionItem>

                          <AccordionItem value="item-3">
                            <AccordionTrigger className="font-semibold text-xs py-2">
                              3. Exponents & Fourth Roots Notation
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground space-y-1">
                              <p>{activeFormula.principleDetail.mathematicalExplanation.exponents}</p>
                              <p>{activeFormula.principleDetail.mathematicalExplanation.fourthRoots}</p>
                            </AccordionContent>
                          </AccordionItem>

                          <AccordionItem value="item-4">
                            <AccordionTrigger className="font-semibold text-xs py-2">
                              4. Why the Fourth Root Appears in the Equation
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground space-y-1">
                              <p>{activeFormula.principleDetail.mathematicalExplanation.whyFourthRoot}</p>
                            </AccordionContent>
                          </AccordionItem>

                          <AccordionItem value="item-5">
                            <AccordionTrigger className="font-semibold text-xs py-2">
                              5. Substitution, Calculation & Interpretation
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground space-y-1">
                              <p><strong>Substitution:</strong> {activeFormula.principleDetail.mathematicalExplanation.substitution}</p>
                              <p><strong>Calculation:</strong> {activeFormula.principleDetail.mathematicalExplanation.calculation}</p>
                              <p><strong>Interpretation:</strong> {activeFormula.principleDetail.mathematicalExplanation.interpretation}</p>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      </div>
                    )}

                    {/* SECTION 4B: PRACTICAL EDUCATIONAL SCENARIOS */}
                    {activeFormula.principleDetail?.practicalScenarios && (
                      <div className="space-y-3 p-4 rounded-xl border border-border bg-card">
                        <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Zap className="h-4 w-4 text-[#5B3E96]" /> Practical Educational Scenarios & Domain Applications
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {activeFormula.principleDetail.practicalScenarios.map((sc, idx) => (
                            <div key={idx} className="p-3 rounded-lg border bg-muted/20 space-y-1.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-foreground">{sc.title}</span>
                                <Badge variant="outline" className="text-[10px] bg-purple-50 text-[#5B3E96]">
                                  {sc.domain}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground text-[11px]">{sc.description}</p>
                              <div className="space-y-0.5 font-mono text-[11px] pt-1 border-t border-border">
                                <div className="text-slate-700 dark:text-slate-300">• {sc.kExample}</div>
                                <div className="text-slate-700 dark:text-slate-300">• {sc.uExample}</div>
                                <div className="text-slate-700 dark:text-slate-300">• {sc.aExample}</div>
                                <div className="text-slate-700 dark:text-slate-300">• {sc.rExample}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SECTION 4C: WHEN DO I USE IT & CONDITIONS */}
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

                    {/* SECTION 5: HOW DOES IT WORK / STEP-BY-STEP SOLVER */}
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
                            <Calculator className="h-4 w-4" /> Live Interactive Parameter Calculation
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {activeFormula.variables.map((v) => (
                              <div key={v.symbol} className="space-y-1">
                                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                                  <span>{v.name} ({v.symbol})</span>
                                  {v.unit && <span className="text-[10px] text-muted-foreground">[{v.unit}]</span>}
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
                                <span className="text-xs font-bold text-foreground">Calculation Steps:</span>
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

                    {/* SECTION 6: WORKED EXAMPLES */}
                    {activeFormula.workedExamples && activeFormula.workedExamples.length > 0 && (
                      <div className="space-y-3 border-t pt-4">
                        <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Worked Examples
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

                    {/* SECTION 7: INTERACTIVE PRACTICE (TRY IT YOURSELF & DYNAMIC PRACTICE) */}
                    <div className="space-y-4 border-t pt-4">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <HelpCircle className="h-4 w-4 text-[#5B3E96]" /> Interactive Practice & Question Generator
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
                              <RefreshCw className="h-3.5 w-3.5" /> Generate New Numbers
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* DYNAMIC GENERATED QUESTION */}
                      {dynamicQuestion && (
                        <Card className="border-purple-200 dark:border-purple-800 bg-purple-50/30 dark:bg-purple-950/10">
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <Badge className="bg-[#5B3E96]">Auto-Generated Practice</Badge>
                              <Badge variant="outline" className="text-[10px]">
                                {dynamicQuestion.difficulty}
                              </Badge>
                            </div>

                            <p className="text-xs font-semibold text-foreground leading-relaxed">
                              {dynamicQuestion.question}
                            </p>

                            <div className="flex items-center gap-2 pt-1">
                              <Input
                                placeholder="Enter your answer (e.g. 10 cm or 25%)..."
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
                                  {dynamicUserAnswer.trim().toLowerCase() === dynamicQuestion.correctAnswer.toLowerCase() ? (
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
                                      onValueChange={(val) => setQuizAnswers((p) => ({ ...p, [q.id]: val }))}
                                      disabled={isSubmitted}
                                      className="space-y-1.5"
                                    >
                                      {q.options.map((opt) => (
                                        <div key={opt} className="flex items-center space-x-2">
                                          <RadioGroupItem value={opt} id={`${q.id}-${opt}`} />
                                          <Label htmlFor={`${q.id}-${opt}`} className="text-xs cursor-pointer">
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
                                      <div><strong>Explanation:</strong> {q.explanation}</div>
                                      {q.solutionSteps && (
                                        <div className="font-mono text-[11px] pt-1">
                                          {q.solutionSteps.map((s, idx) => (
                                            <div key={idx}>• {s}</div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* SECTION 8: REAL-WORLD APPLICATION */}
                    {activeFormula.realWorldApplication && (
                      <div className="space-y-1.5 p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900">
                        <h3 className="text-xs font-extrabold text-[#5B3E96] dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Zap className="h-4 w-4 text-[#5B3E96]" /> Real-World & Career Application
                        </h3>
                        <p className="text-xs text-foreground leading-relaxed">
                          {activeFormula.realWorldApplication}
                        </p>
                      </div>
                    )}

                    {/* SECTION 9: PREREQUISITE & RELATED FORMULAS LINKING */}
                    {(activeFormula.prerequisiteIds || activeFormula.relatedFormulaIds) && (
                      <div className="space-y-2 border-t pt-4">
                        <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <LinkIcon className="h-4 w-4 text-[#5B3E96]" /> Prerequisite & Related Formula Links
                        </h3>

                        <div className="flex flex-wrap gap-2">
                          {activeFormula.prerequisiteIds?.map((preId) => {
                            const pre = allFormulas.find((f) => f.id === preId);
                            if (!pre) return null;
                            return (
                              <Button
                                key={preId}
                                variant="outline"
                                size="sm"
                                onClick={() => handleSelectFormula(pre)}
                                className="text-xs gap-1.5 bg-amber-50/50 dark:bg-amber-950/20"
                              >
                                <span className="font-bold text-amber-700">Prerequisite:</span> {pre.title}
                              </Button>
                            );
                          })}

                          {activeFormula.relatedFormulaIds?.map((relId) => {
                            const rel = allFormulas.find((f) => f.id === relId);
                            if (!rel) return null;
                            return (
                              <Button
                                key={relId}
                                variant="outline"
                                size="sm"
                                onClick={() => handleSelectFormula(rel)}
                                className="text-xs gap-1.5"
                              >
                                <span className="font-bold text-[#5B3E96]">Related:</span> {rel.title}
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
          </div>
        </div>
      </div>
    </UserLayout>
  );
}

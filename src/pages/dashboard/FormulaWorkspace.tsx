import { useState, useMemo } from "react";
import { UserLayout } from "@/pages/dashboard/UserLayout";
import {
  FORMULAS_DATA,
  FORMULA_CATEGORIES,
  type FormulaItem,
  type FormulaCategory,
  type EducationLevel,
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
} from "lucide-react";
import { toast } from "sonner";

export default function FormulaWorkspace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedLevel, setSelectedLevel] = useState<string>("All");
  const [activeFormula, setActiveFormula] = useState<FormulaItem>(FORMULAS_DATA[0]);

  // Dynamic variable inputs for calculation
  const [variableInputs, setVariableInputs] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    FORMULAS_DATA[0].variables?.forEach((v) => {
      init[v.symbol] = v.defaultValue ?? 0;
    });
    return init;
  });

  // Practice question state: itemId -> selectedAnswer
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});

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
  };

  // Filter formulas
  const filteredFormulas = useMemo(() => {
    return FORMULAS_DATA.filter((item) => {
      const matchSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.summary.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      const matchLevel =
        selectedLevel === "All" ||
        item.level === "Both" ||
        item.level === selectedLevel;

      return matchSearch && matchCategory && matchLevel;
    });
  }, [searchQuery, selectedCategory, selectedLevel]);

  // Compute calculation result for active formula
  const calculationResult = useMemo(() => {
    if (!activeFormula.calculate) return null;
    return activeFormula.calculate(variableInputs);
  }, [activeFormula, variableInputs]);

  const handleQuizOptionSelect = (qId: string, answer: string) => {
    setQuizAnswers((prev) => ({ ...prev, [qId]: answer }));
  };

  const handleVerifyQuiz = (qId: string) => {
    setQuizSubmitted((prev) => ({ ...prev, [qId]: true }));
  };

  return (
    <UserLayout activeKey="formulas">
      <div className="space-y-6 pb-12">
        {/* Workspace Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#5B3E96] via-[#4A327A] to-[#3B2563] p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> JHS & SHS Academic Reference & Solver
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Adesua Formula & Problem-Solving Workspace
            </h1>
            <p className="text-sm text-purple-100 leading-relaxed">
              Real-time mathematical formulas, scientific solvers, step-by-step solutions, essay frameworks, and built-in scientific calculator.
            </p>
          </div>
        </div>

        {/* Top Control Bar: Search & Category/Level Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-card p-4 rounded-xl border border-border shadow-xs">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search formulas, subjects, or topics (e.g. Quadratic, Ohm's Law, Formal Letter)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <Layers className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories ({FORMULAS_DATA.length})</SelectItem>
                {FORMULA_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select value={selectedLevel} onValueChange={setSelectedLevel}>
              <SelectTrigger>
                <GraduationCap className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Education Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Levels (JHS & SHS)</SelectItem>
                <SelectItem value="JHS">Basic School / JHS</SelectItem>
                <SelectItem value="SHS">Senior High School / SHS</SelectItem>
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

            <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1 custom-scrollbar">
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

          {/* Right Column: Interactive Formula Workspace & Scientific Calculator (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            <Tabs defaultValue="solver" className="w-full">
              <TabsList className="grid grid-cols-2 w-full mb-4">
                <TabsTrigger value="solver" className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> Formula Solver & Method Guide
                </TabsTrigger>
                <TabsTrigger value="calculator" className="flex items-center gap-2">
                  <Calculator className="h-4 w-4" /> Scientific Calculator
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: FORMULA SOLVER & METHOD GUIDE */}
              <TabsContent value="solver" className="space-y-6">
                {/* Formula Header Card */}
                <Card className="border-purple-100 dark:border-purple-900 shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className="bg-[#5B3E96]">{activeFormula.category}</Badge>
                          <Badge variant="secondary">{activeFormula.level}</Badge>
                          <span className="text-xs text-muted-foreground font-medium">• {activeFormula.topic}</span>
                        </div>
                        <CardTitle className="text-xl font-bold text-foreground">
                          {activeFormula.title}
                        </CardTitle>
                      </div>
                    </div>
                    <CardDescription className="text-xs text-muted-foreground">
                      {activeFormula.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Display Formula Box */}
                    <div className="p-4 rounded-xl bg-slate-900 text-amber-300 font-mono text-center text-lg md:text-xl font-bold tracking-wide shadow-inner">
                      {activeFormula.formulaDisplay}
                    </div>

                    {/* INTERACTIVE SOLVER (FOR COMPUTATIONAL FORMULAS) */}
                    {activeFormula.calculate && activeFormula.variables && (
                      <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/20 space-y-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#5B3E96] dark:text-purple-300">
                          <Calculator className="h-4 w-4" /> Interactive Parameter Inputs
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
                                className="bg-background font-mono text-sm"
                              />
                            </div>
                          ))}
                        </div>

                        {/* Calculated Result Output */}
                        {calculationResult && (
                          <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                            <div className="flex items-center justify-between border-b pb-2">
                              <span className="text-xs font-bold text-muted-foreground uppercase">
                                Calculated Result ({activeFormula.targetVariable})
                              </span>
                              <span className="text-lg font-extrabold text-[#5B3E96] dark:text-purple-300 font-mono">
                                {calculationResult.result} {calculationResult.unit}
                              </span>
                            </div>

                            {/* Step-by-Step Breakdown */}
                            <div className="space-y-1.5">
                              <span className="text-xs font-bold text-foreground flex items-center gap-1">
                                <ListOrdered className="h-3.5 w-3.5 text-[#5B3E96]" /> Step-by-Step Solution:
                              </span>
                              <ol className="list-decimal list-inside text-xs space-y-1 text-muted-foreground font-mono bg-muted/50 p-2.5 rounded-lg">
                                {calculationResult.steps.map((st, idx) => (
                                  <li key={idx} className="leading-relaxed">
                                    {st}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* STRUCTURED METHOD GUIDE (FOR ESSAYS / SOCIAL STUDIES) */}
                    {activeFormula.structuredGuide && (
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
                          <h4 className="text-xs font-bold text-[#5B3E96] dark:text-purple-300 uppercase">
                            Method Overview & Examination Rules
                          </h4>
                          <p className="text-xs text-foreground leading-relaxed">
                            {activeFormula.structuredGuide.overview}
                          </p>
                          <ul className="list-disc list-inside text-xs space-y-1 text-muted-foreground pt-1">
                            {activeFormula.structuredGuide.keyRules.map((rule, idx) => (
                              <li key={idx}>{rule}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-bold text-foreground uppercase">
                            Step-by-Step Method Framework
                          </h4>
                          <div className="space-y-2">
                            {activeFormula.structuredGuide.frameworkSteps.map((step, idx) => (
                              <div key={idx} className="flex gap-2.5 p-2.5 rounded-lg bg-card border border-border text-xs">
                                <span className="h-5 w-5 rounded-full bg-[#5B3E96] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="text-foreground leading-normal">{step}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* WORKED EXAMPLES */}
                    {activeFormula.workedExamples.length > 0 && (
                      <div className="space-y-3 border-t border-border pt-4">
                        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Worked Academic Examples
                        </h4>

                        <div className="space-y-3">
                          {activeFormula.workedExamples.map((ex, idx) => (
                            <Card key={idx} className="bg-muted/30 border-muted">
                              <CardContent className="p-3.5 space-y-2">
                                <div className="text-xs font-semibold text-foreground">
                                  Example {idx + 1}: {ex.problem}
                                </div>
                                <div className="text-xs space-y-1 text-muted-foreground font-mono bg-background p-2 rounded border">
                                  {ex.solutionSteps.map((s, sIdx) => (
                                    <div key={sIdx}>• {s}</div>
                                  ))}
                                  <div className="text-[#5B3E96] dark:text-purple-300 font-bold pt-1">
                                    Answer: {ex.finalAnswer}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* PRACTICE QUESTIONS */}
                    {activeFormula.practiceQuestions.length > 0 && (
                      <div className="space-y-3 border-t border-border pt-4">
                        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <HelpCircle className="h-4 w-4 text-[#5B3E96]" /> Interactive Practice Questions
                        </h4>

                        <div className="space-y-4">
                          {activeFormula.practiceQuestions.map((q) => {
                            const isSubmitted = quizSubmitted[q.id];
                            const selected = quizAnswers[q.id];
                            const isCorrect = selected === q.correctAnswer;

                            return (
                              <Card key={q.id} className="border-border">
                                <CardContent className="p-4 space-y-3">
                                  <p className="text-xs font-semibold text-foreground leading-relaxed">
                                    {q.question}
                                  </p>

                                  {q.options && (
                                    <RadioGroup
                                      value={selected}
                                      onValueChange={(val) => handleQuizOptionSelect(q.id, val)}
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
                                      onClick={() => handleVerifyQuiz(q.id)}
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
                                    <div className="p-2.5 rounded bg-muted text-xs text-muted-foreground leading-relaxed">
                                      <strong>Explanation:</strong> {q.explanation}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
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

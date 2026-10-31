import { askDipa } from "@/services/dipaChatService";
import type { FormulaItem, EducationLevel } from "@/lib/formulaData";

export type FormulaLessonMode = "formula" | "worked_example" | "essay" | "timeline" | "concept" | "mixed";

export interface FormulaLessonStage {
  id: string;
  title: string;
  explanation: string;
  display?: string;
  date?: string;
  annotations?: Array<{ label: string; meaning: string }>;
}

export interface FormulaLesson {
  title: string;
  subject: string;
  level: string;
  mode: FormulaLessonMode;
  overview: string;
  stages: FormulaLessonStage[];
  formula?: string;
  symbols?: Array<{ symbol: string; meaning: string; unit?: string }>;
  keyPoints: string[];
  examples: Array<{ title: string; prompt: string; walkthrough: string[]; answer: string }>;
  practiceQuestions: Array<{ question: string; expectedSkill: string; expectedAnswer?: string; markingPoints?: string[] }>;
  practicalPrompt?: string;
  finalSummary: string;
}

const validModes = new Set<FormulaLessonMode>(["formula", "worked_example", "essay", "timeline", "concept", "mixed"]);

function parseLesson(reply: string): FormulaLesson {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The lesson service did not return structured lesson data.");
  const raw = JSON.parse(reply.slice(start, end + 1));
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.stages)) {
    throw new Error("The lesson response is incomplete. Please try the request again.");
  }
  const text = (value: unknown, fallback = "") =>
    typeof value === "string" ? value.trim().slice(0, 4000) : fallback;
  const stages = raw.stages.slice(0, 24).map((stage: any, index: number) => ({
    id: text(stage?.id, `stage-${index + 1}`).slice(0, 80) || `stage-${index + 1}`,
    title: text(stage?.title, `Stage ${index + 1}`).slice(0, 140),
    explanation: text(stage?.explanation),
    display: text(stage?.display),
    date: text(stage?.date),
    annotations: Array.isArray(stage?.annotations)
      ? stage.annotations.slice(0, 16).map((item: any) => ({
          label: text(item?.label, "Component").slice(0, 100),
          meaning: text(item?.meaning).slice(0, 400),
        })).filter((item: any) => item.meaning)
      : [],
  })).filter((stage: FormulaLessonStage) => stage.title && stage.explanation);
  if (stages.length < 3) throw new Error("The lesson needs at least three meaningful teaching stages. Please try again.");
  const examples = Array.isArray(raw.examples) ? raw.examples.slice(0, 8).map((example: any) => ({
    title: text(example?.title, "Worked example").slice(0, 140),
    prompt: text(example?.prompt),
    walkthrough: Array.isArray(example?.walkthrough) ? example.walkthrough.slice(0, 16).map((item: unknown) => text(item)).filter(Boolean) : [],
    answer: text(example?.answer),
  })).filter((example: any) => example.prompt || example.walkthrough.length) : [];
  const lesson: FormulaLesson = {
    title: text(raw.title, "Your lesson").slice(0, 180),
    subject: text(raw.subject, "General"),
    level: text(raw.level, "General"),
    mode: validModes.has(raw.mode) ? raw.mode : "mixed",
    overview: text(raw.overview),
    stages,
    formula: text(raw.formula) || undefined,
    symbols: Array.isArray(raw.symbols) ? raw.symbols.slice(0, 20).map((item: any) => ({
      symbol: text(item?.symbol).slice(0, 80),
      meaning: text(item?.meaning).slice(0, 300),
      unit: text(item?.unit).slice(0, 40) || undefined,
    })).filter((item: any) => item.symbol && item.meaning) : [],
    keyPoints: Array.isArray(raw.keyPoints) ? raw.keyPoints.slice(0, 12).map((item: unknown) => text(item)).filter(Boolean) : [],
    examples,
    practiceQuestions: Array.isArray(raw.practiceQuestions) ? raw.practiceQuestions.slice(0, 8).map((item: any) => ({
      question: text(item?.question),
      expectedSkill: text(item?.expectedSkill),
      expectedAnswer: text(item?.expectedAnswer),
      markingPoints: Array.isArray(item?.markingPoints) ? item.markingPoints.slice(0, 12).map((point: unknown) => text(point)).filter(Boolean) : [],
    })).filter((item: any) => item.question) : [],
    practicalPrompt: text(raw.practicalPrompt).slice(0, 500) || undefined,
    finalSummary: text(raw.finalSummary),
  };
  if (!lesson.title || !lesson.overview || !lesson.finalSummary) {
    throw new Error("The lesson response is missing its title, overview, or summary.");
  }
  return lesson;
}

export async function generateFormulaLesson(
  query: string,
  context: { level: EducationLevel | string; subject: string },
  knownFormula?: FormulaItem | null,
): Promise<FormulaLesson> {
  const curatedContext = knownFormula && knownFormula.id !== "clarification-needed" ? {
    title: knownFormula.title,
    subject: knownFormula.subject,
    formula: knownFormula.formulaDisplay,
    summary: knownFormula.summary,
    description: knownFormula.description,
    symbols: knownFormula.meaningOfSymbols || [],
    derivation: knownFormula.derivation || knownFormula.stepByStepGuide,
    examples: knownFormula.workedExamples || [],
    ruleOrPrinciple: knownFormula.ruleOrPrinciple,
    frameworkSteps: knownFormula.frameworkSteps,
    modelExample: knownFormula.modelExample,
  } : null;

  const schema = {
    title: "lesson title",
    subject: "subject",
    level: "learner level",
    mode: "formula | worked_example | essay | timeline | concept | mixed",
    overview: "short but meaningful introduction",
    formula: "optional exact formula or central expression; empty when not applicable",
    symbols: [{ symbol: "symbol", meaning: "accurate meaning", unit: "optional unit" }],
    stages: [{
      id: "stage-1",
      title: "what is being taught or constructed now",
      explanation: "clear learner-facing explanation",
      display: "optional equation, paragraph structure, timeline event, or text to reveal at this stage",
      date: "optional date or period for historical lessons",
      annotations: [{ label: "component", meaning: "explanation" }],
    }],
    keyPoints: ["important facts, rules or dates"],
    examples: [{ title: "example title", prompt: "question or example context", walkthrough: ["one operation at a time"], answer: "complete answer" }],
    practiceQuestions: [{ question: "learner task", expectedSkill: "what it tests", expectedAnswer: "private answer guidance for the evaluator", markingPoints: ["criteria used to evaluate the learner response"] }],
    practicalPrompt: "optional exact prompt for an associated visual practical; empty if no drawing or simulation is useful",
    finalSummary: "accurate lesson recap",
  };

  const prompt = [
    "Teach the learner the requested topic as a complete, progressive lesson, not as a short chat answer.",
    "Return ONLY one valid JSON object matching this schema. Do not wrap it in markdown.",
    "Select the teaching mode based on the actual request. Mathematical formulas must be revealed and explained component by component, including valid derivation where appropriate. Essay writing must teach structure and demonstrate a complete example. History must use a chronological sequence with accurate dates, events and examples. Scientific concepts should include labelled visual/practical guidance when useful. Do not force every topic into a numerical formula.",
    "Provide at least 4 and preferably 5-10 meaningful stages. Each stage must teach one real step, not repeat the overview. Use display to progressively reveal the exact formula term, essay section, historical event/date, or key concept.",
    "Use the supplied curated formula data as the preferred authority when present. Preserve its mathematical notation and established knowledge; enrich the teaching sequence without silently changing the formula.",
    "Never invent dates, laws, scientific facts, dimensions, historical attributions or formula derivations. If a detail is uncertain or disputed, state that clearly. Do not invent citations or pretend to have checked sources.",
    "Use learner-friendly language and adapt depth to the requested level. Include at least one worked example for topics where examples are meaningful and at least two practice questions. Give each practice question private expectedAnswer guidance and markingPoints so Adesua can evaluate the learner's own written response after submission; do not reveal the answer key before the learner attempts it.",
    "For mathematical display strings, use readable Unicode mathematical notation (for example x², √, ±, ÷) rather than raw TeX commands or code. Reveal a formula progressively across stages and explain every symbol and operation.",
    "A practicalPrompt should only be supplied when a real drawing, diagram, graph or physical simulation will materially help the lesson. Write it as a direct prompt suitable for Adesua Practical Studio.",
    `Learner request: ${query}`,
    `Learner level: ${context.level}`,
    `Selected subject context: ${context.subject} (use as a hint only; when the learner's wording clearly belongs to another subject, identify and teach the actual subject instead of forcing this filter)`,
    curatedContext ? `Existing curated Formula System information (preserve and build on it): ${JSON.stringify(curatedContext)}` : "No exact curated formula record matched; build a careful subject-specific lesson rather than fabricating a formula.",
    `Required JSON schema: ${JSON.stringify(schema)}`,
  ].join("\n\n");

  const response = await askDipa({
    mode: "formula_lesson",
    user_level: String(context.level),
    category: context.subject,
    lesson_title: query,
    messages: [{ role: "user", content: prompt }],
  });
  if (!response.reply || response.error) throw new Error(response.error || "The lesson service is unavailable.");
  return parseLesson(response.reply);
}

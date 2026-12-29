import { careerPrompt } from "./research.ts";

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

Deno.test("researches the learner's complete specialist ambition instead of a preset career", () => {
  const ambition = "I want to build backends, manage databases and run my own cloud-based business";
  const prompt = careerPrompt(ambition, "SHS", "Ghana");
  assert(prompt.includes(ambition), "The complete learner request must reach research.");
  assert(prompt.includes("never choose from a preset career list"), "Research must not use a preset catalogue.");
  assert(prompt.includes("Preserve the learner's specialisms and goals"), "Specialist goals must guide the response.");
});

Deno.test("supports trade and apprenticeship ambitions without requiring a degree", () => {
  const prompt = careerPrompt("I want an apprenticeship repairing refrigeration systems", "JHS", "Ghana");
  assert(prompt.includes("a vocational trade, an apprenticeship"), "Vocational ambitions must be supported.");
  assert(prompt.includes("Do not force a university degree"), "Trades must retain vocational pathways.");
  assert(prompt.includes("relevant school subjects, courses"), "Student pathways must identify preparation.");
});

Deno.test("covers business and innovation while distinguishing income and verified opportunities", () => {
  const prompt = careerPrompt("Database services business", "SHS", "Ghana");
  assert(prompt.includes("business models and innovation in overview and roles"), "Business possibilities must appear in existing reader sections.");
  assert(prompt.includes("Distinguish employee annual salary from business revenue, costs and profit"), "Business revenue must not be presented as salary.");
  assert(prompt.includes("startup or small-business funding in funding only when verified"), "Funding must be evidence-backed.");
  assert(prompt.includes("never promise income or commercial success"), "Business guidance must not guarantee success.");
});
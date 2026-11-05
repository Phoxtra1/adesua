import { describe, expect, it, vi, beforeEach } from "vitest";

const { askDipaMock } = vi.hoisted(() => ({ askDipaMock: vi.fn<(args: Record<string, any>) => Promise<any>>() }));
vi.mock("@/services/dipaChatService", () => ({
  askDipa: (args: Record<string, any>) => askDipaMock(args),
}));

import { solvePracticalTaskWithDipa } from "@/lib/adesua-studio/dipaPracticalEngine";
import { generateFormulaLesson } from "@/lib/formulaLessonEngine";

describe("Universal AI-Driven Generalization & Intelligence Proof", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("1. Practical Studio Dynamic Unseen Domain Generalization", () => {
    it("dynamically generates an interactive practical scene for Marine Biology (Coral Reef Ecosystem)", async () => {
      askDipaMock.mockResolvedValueOnce({
        reply: JSON.stringify({
          title: "Coral Reef Zonation & Biodiversity Ecosystem",
          discipline: "marine_biology",
          renderMode: "2d",
          sceneKind: "diagram",
          objective: "Investigate light penetration, wave action, and organism adaptation across coral reef zones.",
          instructions: [
            "Observe the reef crest, reef flat, and outer reef slope zones.",
            "Drag each marine organism into its adapted depth zone.",
            "Test ecosystem balance under variable sea temperatures.",
          ],
          objects: [
            { id: "obj-water-surface", name: "Sea Surface", shape: "layer", x: 5, y: 10, width: 90, height: 12, color: "#0284C7", label: "Surface" },
            { id: "obj-reef-crest", name: "Reef Crest Zone", shape: "roundRect", x: 15, y: 35, width: 25, height: 18, color: "#F59E0B", label: "Reef Crest" },
            { id: "obj-deep-slope", name: "Outer Reef Slope", shape: "triangle", x: 55, y: 55, width: 35, height: 35, color: "#1E3A8A", label: "Deep Slope" },
          ],
          components: [
            { id: "comp-branching-coral", name: "Acropora Branching Coral", shape: "plant", category: "Reef Builders", color: "#F43F5E", description: "High-light dependent calcifying coral", targetId: "target-crest" },
            { id: "comp-deep-sponge", name: "Barrel Sponge", shape: "cylinder", category: "Filter Feeders", color: "#EAB308", description: "Low-light adapted filter feeder", targetId: "target-deep" },
          ],
          targets: [
            { id: "target-crest", name: "High-Light Shallow Target", label: "Shallow Reef Crest (0-5m)", x: 27, y: 44, width: 15, height: 10, expectedPartId: "comp-branching-coral" },
            { id: "target-deep", name: "Mesophotic Target", label: "Outer Slope (20-40m)", x: 72, y: 72, width: 15, height: 10, expectedPartId: "comp-deep-sponge" },
          ],
          constructionSteps: [
            { id: "step-1", title: "Establish bathymetric depth zones", explanation: "Sunlight and wave energy attenuate with depth, forming distinct ecological niches.", objectIds: ["obj-water-surface", "obj-reef-crest", "obj-deep-slope"] },
            { id: "step-2", title: "Colonize high-energy reef crest", explanation: "Fast-growing branching corals require maximum photosynthetically active radiation.", partIds: ["comp-branching-coral"] },
            { id: "step-3", title: "Inhabit mesophotic outer slope", explanation: "Sponges and soft corals thrive in deeper waters where zooxanthellae light is limited.", partIds: ["comp-deep-sponge"] },
          ],
        }),
      });

      const solution = await solvePracticalTaskWithDipa("Construct a 2d interactive coral reef ecosystem zonation practical with organisms and depth zones", "Tertiary");

      expect(solution.taskType).toBe("generated_scene");
      expect(["marine-biology", "science"]).toContain(solution.matchedDiscipline);
      expect(solution.scene?.title).toContain("Coral Reef");
      expect(solution.scene?.objects.length).toBe(3);
      expect(solution.parts.length).toBe(2);
      expect(solution.scene?.constructionSteps?.length).toBe(3);
      expect(solution.parts[0].shape).toBe("plant");
      expect(solution.canDisassemble).toBe(true);
    });

    it("dynamically generates an interactive 3D assembly practical for Automotive Hydraulic Braking System", async () => {
      askDipaMock.mockResolvedValueOnce({
        reply: JSON.stringify({
          title: "Dual-Circuit Hydraulic Disc Brake Assembly",
          discipline: "automotive",
          renderMode: "3d",
          sceneKind: "assembly",
          objective: "Assemble and verify master cylinder hydraulic pressure transfer to brake caliper pistons.",
          instructions: [
            "Mount the brake rotor onto the wheel spindle.",
            "Install floating brake caliper with hydraulic piston.",
            "Bleed hydraulic fluid lines and measure clamping force.",
          ],
          objects: [
            { id: "obj-spindle", name: "Wheel Hub Spindle", shape: "cylinder", x: 20, y: 30, width: 15, height: 25, color: "#64748B", label: "Hub Spindle" },
            { id: "obj-brake-line", name: "Rigid Steel Brake Line", shape: "line", x: 45, y: 20, width: 40, height: 5, color: "#38BDF8", label: "Fluid Line" },
          ],
          components: [
            { id: "comp-rotor", name: "Ventilated Cast Iron Brake Rotor", shape: "cylinder", category: "Friction", color: "#94A3B8", description: "Dissipates rotational kinetic energy as heat", targetId: "target-rotor" },
            { id: "comp-caliper", name: "Twin-Piston Floating Caliper", shape: "cube", category: "Actuation", color: "#EF4444", description: "Converts hydraulic pressure into mechanical clamping force", targetId: "target-caliper" },
          ],
          targets: [
            { id: "target-rotor", name: "Hub Mount Target", label: "Rotor Flange", x: 27, y: 42, width: 16, height: 12, expectedPartId: "comp-rotor" },
            { id: "target-caliper", name: "Caliper Bracket Target", label: "Steering Knuckle Mount", x: 50, y: 42, width: 16, height: 12, expectedPartId: "comp-caliper" },
          ],
          constructionSteps: [
            { id: "step-1", title: "Mount brake rotor", explanation: "Slide ventilated rotor onto wheel studs and check runout with dial indicator.", objectIds: ["obj-spindle"], partIds: ["comp-rotor"] },
            { id: "step-2", title: "Install floating caliper", explanation: "Torque caliper guide pins and verify pad clearance against rotor face.", partIds: ["comp-caliper"] },
          ],
        }),
      });

      const solution = await solvePracticalTaskWithDipa("3d interactive demonstration of assembling a car hydraulic disc brake system", "SHS");

      expect(solution.taskType).toBe("generated_scene");
      expect(solution.scene?.renderMode).toBe("3d");
      expect(solution.parts.length).toBe(2);
      expect(solution.scene?.constructionSteps?.length).toBe(2);
      expect(solution.parts[1].shape).toBe("cube");
    });
  });

  describe("2. Formula System Dynamic Non-Mathematical & Cross-Disciplinary Instruction", () => {
    it("dynamically generates an Economics lesson with structured stages without forcing numerical calculations", async () => {
      askDipaMock.mockResolvedValueOnce({
        reply: JSON.stringify({
          title: "Law of Diminishing Marginal Utility",
          subject: "Economics",
          level: "SHS",
          mode: "concept",
          overview: "Understand why each additional unit of a good consumed provides progressively less satisfaction.",
          stages: [
            { id: "stage-1", title: "Concept of Total Utility vs Marginal Utility", explanation: "Total utility is cumulative satisfaction; marginal utility is the incremental addition from consuming one more unit.", display: "MU = ΔTU / ΔQ" },
            { id: "stage-2", title: "The Satiation Threshold", explanation: "As successive units are consumed within a given time period, the consumer approaches satiation.", display: "When MU = 0, TU reaches maximum" },
            { id: "stage-3", title: "Negative Utility (Disutility)", explanation: "Consuming beyond the satiation point causes discomfort or negative marginal utility.", display: "MU < 0 implies decreasing TU" },
            { id: "stage-4", title: "Downwards-Sloping Demand Curve Derivation", explanation: "Because consumers value additional units less, they are only willing to purchase more at lower prices.", display: "P = MU → Downward Sloping Demand" },
          ],
          keyPoints: [
            "Time period must be continuous without intervals.",
            "Units consumed must be homogeneous.",
            "Consumer preferences and income remain constant.",
          ],
          examples: [
            {
              title: "Drinking Glasses of Water After a Marathon",
              prompt: "A runner drinks 4 glasses of cold water.",
              walkthrough: [
                "1st glass: Extreme satisfaction (TU = 50, MU = 50)",
                "2nd glass: Highly refreshing (TU = 80, MU = 30)",
                "3rd glass: Satisfied (TU = 90, MU = 10)",
                "4th glass: Full, slight discomfort (TU = 85, MU = -5)",
              ],
              answer: "Marginal utility declines from 50 to 30, then 10, then -5.",
            },
          ],
          practiceQuestions: [
            {
              question: "Explain why consumer surplus exists using the concept of diminishing marginal utility.",
              expectedSkill: "Economic Analysis",
              expectedAnswer: "Consumers pay the market price determined by the marginal utility of the last unit, capturing surplus on all earlier inframarginal units.",
              markingPoints: ["Definition of consumer surplus", "Role of inframarginal units", "Price determination at margin"],
            },
            {
              question: "What happens to consumer demand if goods are consumed in discontinuous intervals?",
              expectedSkill: "Assumption Testing",
              expectedAnswer: "The law assumes continuous consumption; intervals reset utility and violate the ceteris paribus assumption.",
              markingPoints: ["Violation of continuity assumption", "Resetting of marginal utility"],
            },
          ],
          practicalPrompt: "Plot a total utility curve and marginal utility line graph showing the satiation inflection point.",
          finalSummary: "The Law of Diminishing Marginal Utility forms the microeconomic foundation of downward-sloping consumer demand.",
        }),
      });

      const lesson = await generateFormulaLesson("Teach me the law of diminishing marginal utility", { level: "SHS", subject: "Economics" });

      expect(lesson.title).toContain("Diminishing Marginal Utility");
      expect(lesson.subject).toBe("Economics");
      expect(lesson.mode).toBe("concept");
      expect(lesson.stages.length).toBe(4);
      expect(lesson.practiceQuestions.length).toBe(2);
      expect(lesson.practiceQuestions[0].markingPoints?.length).toBeGreaterThan(0);
      expect(lesson.practicalPrompt).toContain("utility");
      expect(askDipaMock).toHaveBeenCalledWith(expect.objectContaining({
        mode: "formula_lesson",
        category: "Economics",
      }));
    });

    it("dynamically generates a Literature lesson on Dramatic Irony with structure and rubric evaluation", async () => {
      askDipaMock.mockResolvedValueOnce({
        reply: JSON.stringify({
          title: "Dramatic Irony in Dramatic Literature",
          subject: "Literature",
          level: "SHS",
          mode: "essay",
          overview: "Analyze dramatic irony where the audience possesses critical knowledge unknown to characters on stage.",
          stages: [
            { id: "stage-1", title: "Definition and Tripartite Structure", explanation: "Dramatic irony requires three elements: the dramatist, the audience, and the unaware protagonist.", display: "Author + Audience Awareness > Character Knowledge" },
            { id: "stage-2", title: "Installation of Dramatic Tension", explanation: "The audience anticipates the moment when the protagonist will discover the hidden reality.", display: "Suspense = Knowledge Gap × Imminent Revelation" },
            { id: "stage-3", title: "Catharsis and Tragic Climax", explanation: "The inevitable discovery leads to dramatic recognition (anagnorisis) and reversal (peripeteia).", display: "Anagnorisis (Discovery) → Peripeteia (Reversal)" },
          ],
          keyPoints: [
            "Creates emotional suspense rather than mere surprise",
            "Heightens audience empathy for doomed characters",
          ],
          examples: [
            {
              title: "Sophocles' Oedipus Rex",
              prompt: "Oedipus vows to curse and exile the murderer of Laius.",
              walkthrough: [
                "Audience knows Oedipus is himself the murderer of his father Laius",
                "Oedipus pronounces curses upon his own head in front of the chorus",
                "Every proclamation builds unbearable tragic tension until Tiresias speaks",
              ],
              answer: "The audience experiences deep tragic irony because Oedipus is pursuing himself.",
            },
          ],
          practiceQuestions: [
            {
              question: "Contrast dramatic irony with situational irony using an example from West African drama.",
              expectedSkill: "Comparative Literary Analysis",
              expectedAnswer: "Dramatic irony involves knowledge disparity between audience and character; situational irony is an outcome contradicting reasonable expectations.",
              markingPoints: ["Accurate distinction of knowledge vs outcome", "Relevant drama textual evidence", "Coherent critical prose"],
            },
          ],
          finalSummary: "Dramatic irony transforms passive observation into intense psychological engagement.",
        }),
      });

      const lesson = await generateFormulaLesson("Explain dramatic irony with examples", { level: "SHS", subject: "Literature" });

      expect(lesson.mode).toBe("essay");
      expect(lesson.stages.length).toBe(3);
      expect(lesson.examples[0].title).toContain("Oedipus");
      expect(lesson.practiceQuestions[0].expectedSkill).toBe("Comparative Literary Analysis");
    });
  });

  describe("3. Error Handling, Malformed Response Rejection, and Safety", () => {
    it("safely rejects truncated JSON responses from Dipa and communicates error without fake fallback", async () => {
      askDipaMock.mockResolvedValueOnce({ reply: '{"title": "Broken response' });

      await expect(generateFormulaLesson("Quantum Entanglement", { level: "Tertiary", subject: "Physics" }))
        .rejects.toThrow("structured lesson data");
    });

    it("safely rejects responses missing mandatory teaching stages", async () => {
      askDipaMock.mockResolvedValueOnce({
        reply: JSON.stringify({
          title: "Incomplete Lesson",
          overview: "Missing stages",
          stages: [{ id: "1", title: "Only one stage", explanation: "Too short" }],
          finalSummary: "Summary",
        }),
      });

      await expect(generateFormulaLesson("Thermodynamics", { level: "SHS", subject: "Physics" }))
        .rejects.toThrow("at least three meaningful teaching stages");
    });
  });
});

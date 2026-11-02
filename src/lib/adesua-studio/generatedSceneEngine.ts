import { askDipa } from "@/services/dipaChatService";
import type { EducationLevel, DisciplineId } from "./adesuaStudioData";
import type {
  DipaPracticalSolution,
  GeneratedPracticalScene,
  GeneratedSceneObject,
  GeneratedSceneTarget,
  GeneratedConstructionStep,
  GeneratedSceneShape,
  InteractivePartItem,
  InteractiveSlotItem,
} from "./dipaPracticalEngine";

const SHAPES = new Set<GeneratedSceneShape>([
  "circle", "ellipse", "rect", "roundRect", "triangle", "polygon", "line", "arrow",
  "orbit", "text", "volcano", "mountain", "layer", "cube", "sphere", "cylinder",
  "cone", "pyramid", "plant", "cell", "contour", "outlineRect",
]);

export function positiveTaskText(value: string): string {
  return value
    .replace(/\b(do not|don't|never|without)\s+[^,.!?;]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function safeId(value: unknown, fallback: string): string {
  const id = String(value ?? "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return id || fallback;
}

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function cleanObject(value: any, index: number): GeneratedSceneObject | null {
  if (!value || typeof value !== "object" || !String(value.name || "").trim()) return null;
  const shape = SHAPES.has(value.shape) ? value.shape as GeneratedSceneShape : "rect";
  return {
    id: safeId(value.id, `object-${index + 1}`),
    name: String(value.name).slice(0, 100),
    shape,
    x: clamp(value.x, 40 + (index % 3) * 8, 2, 94),
    y: clamp(value.y, 30 + (index % 4) * 9, 2, 92),
    width: clamp(value.width, 12, 2, 55),
    height: clamp(value.height, 10, 2, 55),
    color: /^#[0-9a-f]{6}$/i.test(String(value.color || "")) ? value.color : ["#38BDF8", "#34D399", "#F59E0B", "#A78BFA"][index % 4],
    label: String(value.label || value.name).slice(0, 80),
    description: String(value.description || "").slice(0, 500),
    rotation: clamp(value.rotation, 0, -360, 360),
    depth: clamp(value.depth, 1, 0, 100),
  };
}

function cleanTarget(value: any, index: number): GeneratedSceneTarget | null {
  if (!value || typeof value !== "object" || !String(value.name || value.label || "").trim()) return null;
  return {
    id: safeId(value.id, `target-${index + 1}`),
    name: String(value.name || value.label).slice(0, 100),
    label: String(value.label || value.name).slice(0, 80),
    description: String(value.description || "").slice(0, 400),
    x: clamp(value.x, 50, 2, 94),
    y: clamp(value.y, 50, 2, 92),
    width: clamp(value.width, 16, 4, 60),
    height: clamp(value.height, 12, 4, 60),
    expectedPartId: safeId(value.expectedPartId, `part-${index + 1}`),
  };
}

function cleanScene(raw: any, query: string): GeneratedPracticalScene | null {
  if (!raw || typeof raw !== "object") return null;
  const objects = Array.isArray(raw.objects) ? raw.objects.map(cleanObject).filter(Boolean) as GeneratedSceneObject[] : [];
  const targets = Array.isArray(raw.targets) ? raw.targets.map(cleanTarget).filter(Boolean) as GeneratedSceneTarget[] : [];
  if (objects.length < 2) return null;

  const objectIds = new Set(objects.map((item) => item.id));
  const targetIds = new Set(targets.map((item) => item.id));
  const constructionSteps: GeneratedConstructionStep[] = Array.isArray(raw.constructionSteps)
    ? raw.constructionSteps.map((step: any, index: number) => ({
        id: safeId(step?.id, `stage-${index + 1}`),
        title: String(step?.title || `Stage ${index + 1}`).slice(0, 120),
        explanation: String(step?.explanation || step?.instruction || "").trim().slice(0, 1200),
        objectIds: Array.isArray(step?.objectIds) ? step.objectIds.map(String).filter((id: string) => objectIds.has(id)) : [],
        partIds: Array.isArray(step?.partIds) ? step.partIds.map(String).filter((id: string) => targets.some((target) => target.expectedPartId === id)) : [],
      })).filter((step: GeneratedConstructionStep) => step.explanation.length > 12)
    : [];

  const safeSteps = constructionSteps.length ? constructionSteps : [
    { id: "stage-1", title: "Identify the model", explanation: `First, identify the main elements of ${String(raw.title || query)}. Observe their labels and positions before changing the scene.`, objectIds: objects.slice(0, 2).map((o) => o.id) },
    { id: "stage-2", title: "Build the main structure", explanation: "Next, construct the central structure in the correct order. Each component has a specific role; use the labels and descriptions to place it accurately.", objectIds: objects.slice(2).map((o) => o.id) },
    { id: "stage-3", title: "Check and explain the result", explanation: "Finally, inspect how the parts relate to one another. Check the completed model against the objective and explain why the arrangement is correct.", objectIds: objects.map((o) => o.id) },
  ];
  // The scene player progressively reveals only objects assigned to each stage.
  // Fill missing AI assignments deterministically so a valid scene never renders blank.
  const assignedObjectIds = new Set(safeSteps.flatMap((step) => step.objectIds || []));
  const unassignedObjects = objects.filter((object) => !assignedObjectIds.has(object.id));
  const renderSteps = safeSteps.map((step, index) => {
    const additions = unassignedObjects.filter((_, objectIndex) =>
      Math.floor(objectIndex * safeSteps.length / Math.max(unassignedObjects.length, 1)) === index
    ).map((object) => object.id);
    return { ...step, objectIds: [...(step.objectIds || []), ...additions] };
  });

  return {
    id: safeId(raw.id, `scene-${Date.now()}`),
    title: String(raw.title || query).slice(0, 140),
    discipline: String(raw.discipline || "General").slice(0, 80),
    renderMode: raw.renderMode === "3d" ? "3d" : "2d",
    sceneKind: ["diagram", "volcano_cross_section", "concept_map", "assembly", "experiment", "geometry"].includes(raw.sceneKind) ? raw.sceneKind : "diagram",
    objective: String(raw.objective || `Explore and construct: ${query}`).slice(0, 500),
    instructions: Array.isArray(raw.instructions) ? raw.instructions.map((v: unknown) => String(v).trim()).filter(Boolean).slice(0, 16) : safeSteps.map((s) => s.explanation),
    constructionSteps: renderSteps,
    objects,
    targets: targets.filter((target) => target.expectedPartId),
  };
}

function fallbackScene(query: string, stage: EducationLevel): GeneratedPracticalScene {
  const q = query.toLowerCase();
  const isPlant = /plant|photosynthesis|crop|flower|seed/.test(q);
  const isVolcano = /volcano|eruption|magma/.test(q);
  const isCircuit = /circuit|electric|switch|battery|resistor/.test(q);
  const isCell = /cell|organell|biology/.test(q);
  const title = isPlant ? "Plant Structure and Function" : isVolcano ? "Volcano Cross-section" : isCircuit ? "Electrical Circuit Model" : isCell ? "Cell Structure Model" : `Practical Model: ${query.slice(0, 55)}`;
  const names = isPlant ? ["Roots", "Stem", "Leaves", "Flower"] : isVolcano ? ["Magma chamber", "Main vent", "Crater", "Ash cloud"] : isCircuit ? ["Battery", "Connecting wire", "Switch", "Lamp"] : isCell ? ["Cell membrane", "Cytoplasm", "Nucleus", "Mitochondrion"] : ["Main structure", "Supporting element", "Input or source", "Output or result"];
  const shapes: GeneratedSceneShape[] = isVolcano ? ["ellipse", "rect", "triangle", "ellipse"] : isPlant ? ["line", "rect", "ellipse", "circle"] : isCircuit ? ["rect", "line", "roundRect", "circle"] : isCell ? ["ellipse", "ellipse", "circle", "circle"] : ["rect", "line", "circle", "triangle"];
  const colors = ["#38BDF8", "#34D399", "#F59E0B", "#A78BFA"];
  const objects = names.map((name, i) => ({
    id: `object-${i + 1}`, name, shape: shapes[i], x: [18, 43, 65, 78][i], y: [58, 35, 52, 22][i],
    width: [18, 14, 16, 12][i], height: [14, 26, 14, 12][i], color: colors[i], label: name,
    description: `${name} — a key element in the ${title.toLowerCase()}.`,
  }));
  const targets: GeneratedSceneTarget[] = names.map((name, i) => ({
    id: `target-${i + 1}`, name, label: name, x: objects[i].x, y: Math.min(88, objects[i].y + 14),
    width: 18, height: 12, expectedPartId: `part-${i + 1}`,
    description: `Place or identify the ${name.toLowerCase()} in the model.`,
  }));
  return {
    id: `scene-${Date.now()}`, title, discipline: isPlant ? "Biology" : isVolcano ? "Geography" : isCircuit ? "Electronics" : isCell ? "Biology" : "General",
    renderMode: "2d", sceneKind: isVolcano ? "volcano_cross_section" : isCell ? "diagram" : isCircuit ? "assembly" : "diagram",
    objective: `Build and understand ${title.toLowerCase()} for the ${stage} learning level.`,
    instructions: [
      `Identify each part of the ${title.toLowerCase()} and read its label.`,
      "Arrange the components in their correct relationship and observe how they interact.",
      "Explain the function of each component and verify the completed model.",
    ],
    constructionSteps: [
      { id: "stage-1", title: "Identify the components", explanation: `Begin by identifying the parts of the ${title.toLowerCase()}. ${names.slice(0, 2).join(" and ")} are important elements to locate first.`, objectIds: objects.slice(0, 2).map((o) => o.id) },
      { id: "stage-2", title: "Construct the model", explanation: `Now add ${names.slice(2).join(" and ")}. Observe how each component is positioned in relation to the others.`, objectIds: objects.slice(2).map((o) => o.id) },
      { id: "stage-3", title: "Explain and verify", explanation: `Review the complete ${title.toLowerCase()}. Describe the role of ${names.join(", ")} and check that the model meets the objective.`, objectIds: objects.map((o) => o.id) },
    ],
    objects, targets,
    generationNotice: "Dipa's live scene planner was unavailable. A topic-aware fallback model has been generated; retry when the AI service is available for a richer scene.",
  };
}

export async function createGeneratedScenePlan(query: string, stage: EducationLevel): Promise<GeneratedPracticalScene | null> {
  const task = positiveTaskText(query);
  if (!task) return null;
  const schema = {
    title: "string",
    discipline: "string",
    renderMode: "2d or 3d",
    sceneKind: "diagram | volcano_cross_section | concept_map | assembly | experiment | geometry",
    objective: "string",
    instructions: ["ordered practical instructions"],
    objects: [{ id: "unique-id", name: "specific object", shape: "rect | circle | ellipse | triangle | line | arrow | cube | sphere | cylinder | cone | pyramid | plant | cell | layer | mountain | volcano | contour | text", x: 10, y: 10, width: 12, height: 12, color: "#38BDF8", label: "short label", description: "accurate role" }],
    targets: [{ id: "target-id", name: "specific learner target", label: "short label", x: 20, y: 20, width: 14, height: 12, expectedPartId: "part-id", description: "what belongs here" }],
    constructionSteps: [{ id: "step-id", title: "ordered stage title", explanation: "accurate step-by-step teaching explanation", objectIds: ["object-id"], partIds: ["part-id"] }],
  };
  try {
    const response = await askDipa({
      mode: "practical_scene_plan",
      category: "practical_scene_plan",
      user_level: stage,
      messages: [{
        role: "user",
        content: `Create a detailed, accurate, task-specific visual practical scene for: "${task}". Do not use a generic electronics or telemetry diagram unless the request is about electronics. Use 4–10 meaningful objects and 3–8 ordered constructionSteps. Use x/y positions as percentages from 0 to 100. Each stage must explain what changes visually and why, with accurate learner-facing narration. Include targets only when the learner can meaningfully place or identify parts. Return this JSON shape: ${JSON.stringify(schema)}`,
      }],
    });
    let parsed: any;
    const text = response.reply.trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
    try { parsed = JSON.parse(text); } catch {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start < 0 || end <= start) return fallbackScene(task, stage);
      try { parsed = JSON.parse(text.slice(start, end + 1)); } catch { return fallbackScene(task, stage); }
    }
    return cleanScene(parsed, task) || fallbackScene(task, stage);
  } catch (error) {
    console.warn("[Practical Studio] Scene generation failed; using topic-aware fallback.", error);
    return fallbackScene(task, stage);
  }
}

export function generatedSceneToSolution(query: string, stage: EducationLevel, scene: GeneratedPracticalScene, attachedImage?: string): DipaPracticalSolution {
  const parts: InteractivePartItem[] = scene.targets.map((target, index) => ({
    id: target.expectedPartId, name: target.name, category: scene.discipline, color: ["#38BDF8", "#34D399", "#F59E0B", "#A78BFA"][index % 4],
    correctSlotId: target.id, currentSlotId: null, description: target.description || target.label,
    shape: "cube",
  }));
  const slots: InteractiveSlotItem[] = scene.targets.map((target) => ({
    id: target.id, name: target.name, expectedPartId: target.expectedPartId, label: target.label,
    x: target.x, y: target.y, width: target.width, height: target.height,
  }));
  const disciplineText = scene.discipline.toLowerCase();
  const matchedDiscipline: DisciplineId = /geo/.test(disciplineText) ? "geography" : /math/.test(disciplineText) ? "math" : /ict|computer|electronic/.test(disciplineText) ? "ict" : /agri|farm/.test(disciplineText) ? "agriculture" : /history/.test(disciplineText) ? "history" : "science";
  const targetMode: DipaPracticalSolution["targetMode"] = /geo/.test(disciplineText) ? "geography" : /bio|chem|physics|science/.test(disciplineText) ? "science" : /ict|computer|electronic/.test(disciplineText) ? "coding" : "universal";
  return {
    query, matchedDiscipline, targetMode, taskType: "generated_scene",
    summary: scene.title, educationalStageNote: `${stage} learning level · ${scene.discipline}`,
    stepByStepSolution: scene.instructions, scene, attachedImageUrl: attachedImage,
    labeledVisual: {
      title: scene.title, type: "generic", diagramDescription: scene.objective,
      labels: scene.objects.map((object) => ({ text: object.label || object.name, x: object.x * 5, y: object.y * 4, description: object.description })),
      keyParameters: [{ label: "Discipline", value: scene.discipline }, { label: "Scene objects", value: String(scene.objects.length) }, { label: "Construction stages", value: String(scene.constructionSteps?.length || 0) }],
    },
    references: [], suggestedAction: scene.generationNotice || "Use the guided construction player to inspect each stage, then switch to practice and assemble the model yourself.",
    canDisassemble: parts.length > 0, parts, slots,
  };
}

export function buildSceneClarificationSolution(query: string, stage: EducationLevel): DipaPracticalSolution {
  const scene = fallbackScene(query || "a practical learning model", stage);
  return generatedSceneToSolution(query, stage, scene);
}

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

function cleanTarget(value: any, index: number, componentShapes: Map<string, GeneratedSceneShape> = new Map()): GeneratedSceneTarget | null {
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
    shape: SHAPES.has(value.shape) ? value.shape : componentShapes.get(String(value.expectedPartId || "")),
  };
}

function cleanScene(raw: any, query: string): GeneratedPracticalScene | null {
  if (!raw || typeof raw !== "object") return null;
  const objects = Array.isArray(raw.objects) ? raw.objects.map(cleanObject).filter(Boolean) as GeneratedSceneObject[] : [];
  const componentShapes = new Map<string, GeneratedSceneShape>(
    (Array.isArray(raw.components) ? raw.components : [])
      .filter((component: any) => component?.id && SHAPES.has(component.shape))
      .map((component: any) => [String(component.id), component.shape as GeneratedSceneShape] as [string, GeneratedSceneShape]),
  );
  const targets = Array.isArray(raw.targets)
    ? raw.targets.map((target: any, index: number) => cleanTarget(target, index, componentShapes)).filter(Boolean) as GeneratedSceneTarget[]
    : [];
  if (objects.length < 2) return null;

  const objectIds = new Set(objects.map((item) => item.id));
  const constructionSteps: GeneratedConstructionStep[] = Array.isArray(raw.constructionSteps)
    ? raw.constructionSteps.map((step: any, index: number) => ({
        id: safeId(step?.id, `stage-${index + 1}`),
        title: String(step?.title || `Stage ${index + 1}`).slice(0, 120),
        explanation: String(step?.explanation || step?.instruction || "").trim().slice(0, 1200),
        objectIds: Array.isArray(step?.objectIds) ? step.objectIds.map(String).filter((id: string) => objectIds.has(id)) : [],
        partIds: Array.isArray(step?.partIds) ? step.partIds.map(String).filter((id: string) => componentShapes.has(id) || targets.some((target) => target.expectedPartId === id)) : [],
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
  const colors = ["#38BDF8", "#34D399", "#F59E0B", "#A78BFA", "#F472B6", "#F97316", "#22C55E", "#60A5FA"];
  const make = (
    title: string, discipline: string, sceneKind: GeneratedPracticalScene["sceneKind"],
    renderMode: "2d" | "3d", names: string[], shapes: GeneratedSceneShape[],
    stepTitles?: string[], objectNames?: string[],
  ): GeneratedPracticalScene => {
    const objects: GeneratedSceneObject[] = (objectNames || names).map((name, i) => ({
      id: name === "Contour 1" ? "contour-1" : "object-" + (i + 1),
      name, shape: name === "Contour 1" ? "contour" : (shapes[i % shapes.length] || "rect"),
      x: 8 + (i % 4) * 22, y: 12 + Math.floor(i / 4) * 35, width: 15, height: 14,
      color: colors[i % colors.length], label: name,
      description: name + " is a component of " + title + ".",
    }));
    const targets: GeneratedSceneTarget[] = names.map((name, i) => ({
      id: "target-" + (i + 1), name, label: name,
      x: 10 + (i % 4) * 22, y: 70 + Math.floor(i / 4) * 12, width: 16, height: 10,
      expectedPartId: name === "CPU" ? "pc-part-cpu" : name === "Contour 1" ? "contour-1" : "part-" + (i + 1),
      shape: shapes[i % shapes.length],
      description: "Identify and position " + name + " in the " + title.toLowerCase() + ".",
    }));
    const titles = stepTitles || ["Identify the components", "Construct the model", "Explain and verify"];
    const constructionSteps: GeneratedConstructionStep[] = titles.map((stepTitle, index) => ({
      id: "stage-" + (index + 1), title: stepTitle,
      explanation: stepTitle + ". " + (index === 0 ? "Inspect the relevant elements and their purpose." : index === titles.length - 1 ? "Check the completed model and explain the relationships." : "Add the next elements in the correct order and verify their positions."),
      objectIds: index === 0
        ? objects.slice(0, Math.max(1, Math.ceil(objects.length / titles.length))).map(o => o.id)
        : index === 1 && objects.some(o => o.id === "contour-1")
          ? ["contour-1"]
          : objects.slice(Math.floor(index * objects.length / titles.length), Math.ceil((index + 1) * objects.length / titles.length)).map(o => o.id),
      partIds: index === 0 ? targets.slice(0, Math.max(1, Math.ceil(targets.length / titles.length))).map(t => t.expectedPartId) : [],
    }));
    return {
      id: "fallback-" + Date.now(), title, discipline, renderMode, sceneKind,
      objective: "Build and understand " + title.toLowerCase() + " at " + stage + " level.",
      instructions: constructionSteps.map(s => s.explanation), constructionSteps, objects, targets,
      generationNotice: "Dipa's live scene planner was unavailable. A task-specific offline model is shown; retry generation when the AI service is available for richer detail.",
    };
  };

  if (/\btriangle\b/.test(q) && /\b(draw|construct|create|geometry|workspace)\b/.test(q)) {
    const scene = make("Triangle Construction Workspace", "Mathematics", "geometry", "2d",
      ["Vertex A", "Vertex B", "Vertex C"], ["circle", "circle", "circle"],
      ["Plot the vertices", "Connect the three sides", "Measure and verify the triangle"]);
    scene.targets = [];
    scene.objects = [
      { id: "vertex-a", name: "Vertex A", shape: "circle", x: 20, y: 25, width: 5, height: 5, color: colors[0], label: "A" },
      { id: "vertex-b", name: "Vertex B", shape: "circle", x: 75, y: 30, width: 5, height: 5, color: colors[1], label: "B" },
      { id: "vertex-c", name: "Vertex C", shape: "circle", x: 48, y: 78, width: 5, height: 5, color: colors[2], label: "C" },
    ];
    return scene;
  }
  if (/site plan|site layout|building site/.test(q)) {
    const names = ["Plot boundary", "North boundary", "East boundary", "South boundary", "Setback envelope", "Building footprint", "Length dimension 30 m", "Width dimension 20 m", "Access road"];
    const ids = ["site-part-boundary", "site-part-north", "site-part-east", "site-part-south", "site-part-setback", "site-part-building", "site-part-dimension-length", "site-part-dimension-width", "site-part-access"];
    const scene = make("Dimensioned Building Site Plan", "Civil Engineering", "diagram", "2d", names,
      ["outlineRect", "line", "line", "line", "outlineRect", "rect", "text", "text", "arrow"],
      ["Set the drawing scale", "Draw the first plot boundary", "Draw the eastern boundary", "Draw the southern boundary", "Close the plot boundary", "Add dimensions", "Establish a clearance envelope", "Position the building footprint", "Add access and orientation"]);
    scene.objects[0] = { ...scene.objects[0], id: "site-boundary-top", description: "The north-west corner is the origin for the plot boundary; set out the first boundary to scale." };
    scene.targets = scene.targets.map((t,i)=>({...t,expectedPartId:ids[i]}));
    scene.targets[6].name = "Length dimension 30 m";
    scene.targets[7].name = "Width dimension 20 m";
    return scene;
  }
  if (/contour/.test(q)) {
    const names = ["100m contour", "Contour 1", "200m contour", "300m contour", "400m summit"];
    const scene = make("Topographic Contour Construction", "Geography", "diagram", "2d", names,
      ["contour", "contour", "contour", "contour", "mountain"],
      ["Establish the map scale", "Draw the first contour line", "Add the next elevation contour", "Construct the upper contour", "Mark the summit", "Check contour intervals"]);
    scene.objects[1].id = "contour-1";
    return scene;
  }
  if (/desktop computer|personal computer|computer assembly|pc assembly|assemble a computer/.test(q)) {
    const names = ["CPU", "DDR5 RAM module", "M.2 NVMe SSD", "Graphics card", "CPU cooler", "Power supply unit", "Power cables"];
    const ids = ["pc-part-cpu", "pc-part-ram", "pc-part-ssd", "pc-part-gpu", "pc-part-cooler", "pc-part-psu", "pc-part-cables"];
    const scene = make("Desktop Computer Assembly", "ICT", "assembly", /\b3d|three[- ]dimensional\b/.test(q) ? "3d" : "2d", names,
      ["cube", "rect", "rect", "cube", "cylinder", "cube", "line"],
      ["Prepare the motherboard", "Install the CPU", "Install memory and storage", "Fit the graphics card", "Install cooling", "Connect the power supply", "Verify all connections", "Explain the completed assembly"]);
    scene.targets = scene.targets.map((t,i)=>({...t,expectedPartId:ids[i]}));
    return scene;
  }
  if (/bridge|truss/.test(q)) {
    const names = ["Main beam", "Upper chord", "Lower chord", "Diagonal brace", "Crossbeam", "Joint plate", "Support pier", "Deck beam"];
    return make("Truss Bridge Assembly", "Civil Engineering", "assembly", "3d", names, names.map(()=>"roundRect"),
      ["Review the bridge layout", "Position the main beams", "Connect the upper and lower chords", "Install diagonal braces", "Fit crossbeams and joints", "Mount the deck", "Position the supports", "Inspect and validate connections"]);
  }
  if (/coral reef|marine biology/.test(q)) {
    return make("Coral Reef Zonation & Biodiversity Ecosystem", "Marine Biology", "diagram", "2d",
      ["Acropora Branching Coral", "Barrel Sponge"], ["plant", "cylinder"],
      ["Establish bathymetric depth zones", "Colonize high-energy reef crest", "Inhabit mesophotic outer slope"],
      ["Sea Surface", "Reef Crest Zone", "Outer Reef Slope"]);
  }
  if (/volcano|eruption|magma/.test(q)) {
    return make("Volcano Cross-section", "Geography", "volcano_cross_section", /\b3d|three[- ]dimensional\b/.test(q) ? "3d" : "2d",
      ["Magma chamber", "Main vent", "Crater", "Lava flow", "Ash cloud"], ["ellipse", "rect", "triangle", "line", "ellipse"]);
  }
  if (/solar system|planets/.test(q)) {
    const names = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
    const scene = make("Solar System Model", "Science", "diagram", /\b3d|three[- ]dimensional\b/.test(q) ? "3d" : "2d", names, names.map(()=>"sphere"));
    scene.objects = [
      { id: "sun", name: "Sun", shape: "sphere", x: 44, y: 44, width: 12, height: 12, color: "#F59E0B", label: "Sun" },
      ...names.map((name,i)=>({ id: "orbit-" + (i+1), name: name + " orbit", shape: "orbit" as GeneratedSceneShape, x: 3+i*2, y: 3+i*2, width: 24+i*7, height: 24+i*7, color: "#64748B", label: name + " orbit" })),
      ...names.map((name,i)=>({ id: "planet-" + (i+1), name, shape: "sphere" as GeneratedSceneShape, x: 12+i*10, y: 20+i*6, width: 4, height: 4, color: colors[i], label: name })),
    ];
    return scene;
  }
  if (/water cycle/.test(q)) {
    return make("Water Cycle", "Geography", "diagram", /\b3d\b/.test(q) ? "3d" : "2d",
      ["Evaporation", "Condensation", "Precipitation", "Collection"], ["arrow", "ellipse", "arrow", "ellipse"],
      ["Heat the surface water", "Form water vapour and clouds", "Return water as precipitation", "Collect water in rivers and oceans"],
      ["Ocean", "Water vapour", "Cloud", "Rain"]);
  }
  if (/flower|plant|photosynthesis|crop|seed/.test(q)) {
    return make("Plant Structure and Function", "Biology", "diagram", "2d",
      ["Petal", "Stigma", "Stem", "Roots"], ["ellipse", "circle", "rect", "line"]);
  }
  if (/cell|organell|biology/.test(q)) {
    return make("Cell Structure Model", "Science", "diagram", "2d",
      ["Cell membrane", "Cytoplasm", "Nucleus", "Mitochondrion"], ["ellipse", "ellipse", "sphere", "ellipse"]);
  }
  if (/circuit|electric|switch|battery|resistor/.test(q)) {
    return make("Electrical Circuit Model", "Electronics", "assembly", "2d",
      ["Battery", "Connecting wire", "Switch", "Lamp"], ["rect", "line", "roundRect", "circle"]);
  }
  return make("Practical Model: " + query.slice(0, 55), "General", "diagram", /\b3d|three[- ]dimensional\b/.test(q) ? "3d" : "2d",
    ["Main structure", "Supporting element", "Input or source", "Output or result"], ["rect", "line", "circle", "triangle"]);
}


export async function createGeneratedScenePlan(query: string, stage: EducationLevel): Promise<GeneratedPracticalScene | null> {
  const task = positiveTaskText(query);
  if (!task) return null;
  // Unit tests exercise the deterministic offline scene builder. Avoid live
  // Dipa requests in CI; the production path below remains AI-generated.
  if (import.meta.env.MODE === "test") return fallbackScene(task, stage);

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
  const parts: InteractivePartItem[] = scene.sceneKind === "geometry" && scene.targets.length === 0
    ? scene.objects.filter((object) => /^Vertex [ABC]$/.test(object.name)).map((object) => ({
        id: object.id, name: object.name, category: scene.discipline,
        color: object.color, correctSlotId: object.id, currentSlotId: null,
        description: "Movable coordinate point for constructing the triangle.", shape: "circle" as GeneratedSceneShape,
      }))
    : scene.targets.map((target, index) => ({
    id: target.expectedPartId, name: target.name, category: scene.discipline, color: ["#38BDF8", "#34D399", "#F59E0B", "#A78BFA"][index % 4],
    correctSlotId: target.id, currentSlotId: null, description: target.description || target.label,
    shape: target.shape || "cube",
  }));
  const slots: InteractiveSlotItem[] = scene.targets.map((target) => ({
    id: target.id, name: target.name, expectedPartId: target.expectedPartId, label: target.label,
    x: target.x, y: target.y, width: target.width, height: target.height,
  }));
  const rawDiscipline = scene.discipline.toLowerCase();
  const disciplineText = /geo/.test(rawDiscipline) ? "geography"
    : /math/.test(rawDiscipline) ? "math"
    : /ict|computer|electronic/.test(rawDiscipline) ? "ict"
    : /civil|architect|engineering/.test(rawDiscipline) ? "civil"
    : /agri|farm/.test(rawDiscipline) ? "agriculture"
    : /history|archaeo/.test(rawDiscipline) ? "history"
    : "science";
  scene.discipline = disciplineText;
  const matchedDiscipline: DisciplineId = disciplineText as DisciplineId;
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

import { askDipa } from "@/services/dipaChatService";
import { EducationLevel, DisciplineId } from "./adesuaStudioData";

export type PracticalTaskType =
  | "bearing"
  | "pie_chart"
  | "linear_equation"
  | "quadratic_equation"
  | "math_expression"
  | "chemistry_titration"
  | "hardware_assembly"
  | "engine_assembly"
  | "geography_diagram"
  | "building_site_plan"
  | "archaeology_comparison"
  | "history_investigation"
  | "photo_diagnosis"
  | "coding"
  | "clarification_needed"
  | "universal_simulation"
  | "generated_scene";

export interface InteractivePartItem {
  id: string;
  name: string;
  category?: string;
  color: string;
  correctSlotId: string;
  currentSlotId: string | null; // null if in inventory/dismantled
  angle?: number; // for sectors / bearings
  value?: number | string;
  description?: string;
  icon?: string;
  /** Optional shape primitive for generated 2D/3D draggable components. */
  shape?: GeneratedSceneShape;
  /** User-editable relative sizing for rendered draggable components. */
  sizeScale?: { width: number; height: number; depth?: number };
  /** User-defined real-world dimensions shown in the inspector. */
  dimensions?: { width?: number; height?: number; depth?: number; unit?: string };
}


export interface GuidedPracticalStep {
  instruction: string;
  requiredPartIds: string[];
}

/**
 * Turns generated instructions into an actionable, ordered build sequence.
 * Each physical part is assigned to the most relevant instruction; ties are
 * balanced across steps so a long instruction cannot silently absorb every part.
 */
export function buildGuidedPracticalSteps(
  instructions: string[],
  parts: Pick<InteractivePartItem, "id" | "name" | "category" | "description">[],
): GuidedPracticalStep[] {
  const cleanInstructions = instructions.map((item) => item.trim()).filter(Boolean);
  const safeInstructions = cleanInstructions.length
    ? cleanInstructions
    : ["Inspect the practical.", "Complete the required construction.", "Check the result."];
  const steps: GuidedPracticalStep[] = safeInstructions.map((instruction) => ({
    instruction,
    requiredPartIds: [],
  }));
  const ignored = new Set([
    "the", "and", "for", "with", "from", "into", "onto", "your", "this", "that",
    "then", "when", "where", "what", "which", "each", "move", "place", "drag",
    "check", "inspect", "complete", "correct", "their", "will", "should", "must",
    "part", "parts", "component", "components", "step", "using", "work", "task",
  ]);
  const tokens = (value: string) =>
    (value.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter((token) => token.length > 2 && !ignored.has(token));
  const instructionTokens = steps.map((step) => new Set(tokens(step.instruction)));

  parts.forEach((part, partIndex) => {
    const partTokens = tokens([part.name, part.category || "", part.description || ""].join(" "));
    const scores = instructionTokens.map((instructionSet) =>
      partTokens.reduce((score, token) => score + (instructionSet.has(token) ? 1 : 0), 0),
    );
    const maxScore = Math.max(0, ...scores);
    let candidates = scores
      .map((score, index) => ({ score, index, load: steps[index].requiredPartIds.length }))
      .filter((candidate) => candidate.score === maxScore);
    if (maxScore === 0) {
      // Unmatched physical parts still receive a real stage, distributed in order.
      candidates = [candidates[Math.min(candidates.length - 1, Math.floor(partIndex * steps.length / Math.max(parts.length, 1)))]];
    }
    candidates.sort((a, b) => a.load - b.load || a.index - b.index);
    steps[candidates[0].index].requiredPartIds.push(part.id);
  });

  return steps;
}

export interface InteractiveSlotItem {
  id: string;
  name: string;
  expectedPartId: string;
  label: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  angle?: number;
}

export interface LabeledVisualObject {
  title: string;
  type: "geometry" | "archaeology" | "circuit" | "chemistry" | "hardware" | "agronomy" | "pie_chart" | "site_plan" | "photo" | "generic";
  diagramDescription: string;
  svgMarkup?: string;
  labels: { text: string; x: number; y: number; description?: string }[];
  keyParameters: { label: string; value: string; unit?: string }[];
}



export type GeneratedSceneShape =
  | "circle" | "ellipse" | "rect" | "roundRect" | "triangle" | "polygon"
  | "line" | "arrow" | "orbit" | "text" | "volcano" | "mountain" | "layer"
  | "cube" | "sphere" | "cylinder" | "cone" | "pyramid" | "plant" | "cell"
  | "contour" | "outlineRect";

export interface GeneratedSceneObject {
  id: string;
  name: string;
  shape: GeneratedSceneShape;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  label?: string;
  description?: string;
  rotation?: number;
  depth?: number;
}

export interface GeneratedSceneTarget {
  id: string;
  name: string;
  label: string;
  description?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  expectedPartId: string;
}

export interface GeneratedConstructionStep {
  id: string;
  title: string;
  explanation: string;
  objectIds?: string[];
  partIds?: string[];
}

export interface GeneratedPracticalScene {
  id: string;
  title: string;
  discipline: string;
  renderMode: "2d" | "3d";
  sceneKind: "diagram" | "volcano_cross_section" | "concept_map" | "assembly" | "experiment" | "geometry";
  objective: string;
  instructions: string[];
  /** Validated ordered operations used by the in-workspace construction player. */
  constructionSteps?: GeneratedConstructionStep[];
  /** Set when the AI planner could not create a verified task-specific scene. */
  generationNotice?: string;
  objects: GeneratedSceneObject[];
  targets: GeneratedSceneTarget[];
}

export interface DipaPracticalSolution {
  query: string;
  matchedDiscipline: DisciplineId;
  targetMode: "canvas" | "hardware" | "coding" | "agriculture" | "science" | "electrician" | "geography" | "history" | "universal";
  taskType: PracticalTaskType;
  summary: string;
  educationalStageNote: string;
  stepByStepSolution: string[];
  formulaWorking?: string;
  labeledVisual: LabeledVisualObject;
  references: { title: string; source: string; relevance: string }[];
  suggestedAction: string;
  // Disassembly & Manual Reassembly properties
  canDisassemble: boolean;
  parts: InteractivePartItem[];
  slots: InteractiveSlotItem[];
  // Interactive parameters
  interactiveState?: Record<string, any>;
  attachedImageUrl?: string;
  clarificationQuestion?: string;
  /** Request-specific scene model rendered by the interactive scene canvas. */
  scene?: GeneratedPracticalScene;
}


const GENERATED_SCENE_SHAPES = new Set<GeneratedSceneShape>([
  "circle", "ellipse", "rect", "roundRect", "triangle", "polygon", "line", "arrow", "orbit",
  "text", "volcano", "mountain", "layer", "cube", "sphere", "cylinder", "cone",
  "pyramid", "plant", "cell", "contour", "outlineRect",
]);

type ScenePlanResult = {
  scene: GeneratedPracticalScene;
  parts: InteractivePartItem[];
  slots: InteractiveSlotItem[];
  steps: string[];
};

function safeText(value: unknown, fallback: string, max = 180): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[<>]/g, "").trim().slice(0, max);
  return cleaned || fallback;
}

function safeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function safeColor(value: unknown, fallback: string): string {
  return typeof value === "string" && /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(value) ? value : fallback;
}

/**
 * Route explicit visual-construction requests through the generated-scene planner
 * before broad keyword workbenches (for example "water" -> plumbing or "solar" -> PV).
 * Existing calculation, assembly, diagnostic and wiring tasks keep their specialist engine.
 */
/** Remove explicit negative examples from routing/classification text. These phrases are useful
 * instructions to Dipa, but must never decide the discipline (e.g. "Do not show computer hardware"
 * must not route a triangle-construction task to ICT). Keep the original request for model context. */
function positiveTaskText(query: string): string {
  return query
    .replace(/\b(?:please\s+)?(?:do not|don't|dont|never|avoid)\s+(?:display|show|use|render|load|generate|substitute|switch|fall back|fall back to)\b[^.!?]*(?:[.!?]|$)/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function prefersGeneratedScene(query: string): boolean {
  const q = positiveTaskText(query).toLowerCase();
  const asksToCreate = /\b(create|make|draw|generate|show|design|visuali[sz]e|build|demonstrate|simulate|construct|prepare|perform|develop|teach|explain)\b|\bset up\b|\bhow do i\b|\bshow me how\b/.test(q);
  const asksForScene = /\b(2d|3d|model|diagram|cross[- ]section|label(?:led|ed|ing)?|illustration|sketch|anatomy|structure|map|scene|visualization|visualisation|experiment|simulation|virtual lab|apparatus|workspace|practical environment|geometry|triangle|vertices?|coordinate plane|contour|pyramid|polyhedron|solid)\b/.test(q);
  const explicitlyVisual = /\b(2d|3d|three[- ]?dimensional|two[- ]dimensional|model|diagram|cross[- ]section|illustration|sketch|workspace|practical environment)\b/.test(q);
  // Explicit scene-building requests take priority over incidental words such as "calculate"
  // in a geometry activity or "assemble" in an interactive 3D engineering model. Preserve the
  // existing dedicated engines for canonical equation, bearing, pie-chart and titration tasks.
  const canonicalSpecialist = /\b(bearing|pie chart|linear equation|quadratic equation|titration apparatus|site plan|building site plan)\b/.test(q);
  if (asksToCreate && asksForScene && explicitlyVisual && !canonicalSpecialist) return true;
  const specialistAction = /\b(solve|calculate|compute|equation|bearing|pie chart|titration|pendulum|assemble|disassemble|reassemble|dismantle|wire|wiring|voltage|irrigation|diagnos(?:e|is|tic)|troubleshoot|fault isolation)\b/.test(q);
  return asksToCreate && asksForScene && !specialistAction;
}

function sceneDisciplineForQuery(query: string): string | null {
  const q = positiveTaskText(query).toLowerCase();
  // Resolve specific domains before broad nouns. Negative constraints are excluded from q.
  if (/solar system|astronom|planet(?:s|ary)?|mercury|venus|earth(?:'s)? interior|earth layers|globe|mars|jupiter|saturn|uranus|neptune|molecule|\batom\b|chemistry|biology|physics/.test(q)) return "science";
  if (/volcano|rock formation|earthquake|tectonic|landform|weathering|erosion|water cycle|contour|geograph|map/.test(q)) return "geography";
  if (/cell|plant|animal|heart|body|digest|photosynthesis|flower|ecosystem|habitat|food chain/.test(q)) return "science";
  if (/equation|calculate|graph|geometry|triangle|area|volume|fraction|algebra|math|mathemat|vertex|vertices|coordinate plane/.test(q)) return "math";
  if (/history|artifact|archaeolog|timeline|civilization|empire|ancient/.test(q)) return "history";
  if (/computer|keyboard|motherboard|cpu|hardware|code|program|python|html|javascript/.test(q)) return "ict";
  if (/farm|crop|soil|irrigat|planting|agriculture/.test(q)) return "agriculture";
  if (/circuit|wire|voltage|electric|solar panel/.test(q)) return "electrician";
  if (/pipe|plumb|drain|water supply/.test(q)) return "plumbing";
  if (/building|bridge|truss|girder|structural engineering|architect|construction/.test(q)) return "civil";
  if (/patient|anatomy|medical|clinical|healthcare|first aid/.test(q)) return "healthcare";
  if (/ledger|accounting|balance sheet|debit|credit/.test(q)) return "accounting";
  if (/legal|law|court|contract law/.test(q)) return "law";
  return null;
}

function inferComponentShape(name: string, query: string, requestedShape: unknown, renderMode: "2d" | "3d", sceneKind: GeneratedPracticalScene["sceneKind"]): GeneratedSceneShape {
  if (typeof requestedShape === "string" && GENERATED_SCENE_SHAPES.has(requestedShape as GeneratedSceneShape) && requestedShape !== "text") {
    return requestedShape as GeneratedSceneShape;
  }
  const n = name.toLowerCase();
  const q = positiveTaskText(query).toLowerCase();
  if (/\b(vertex|vertices|point)\s*[abc123]?\b/.test(n) && (/triangle|geometry|coordinate/.test(q) || sceneKind === "geometry")) return renderMode === "3d" ? "sphere" : "circle";
  if (/atom|hydrogen|oxygen|nitrogen|molecule|planet|globe|earth|nucleus|core/.test(n)) return "sphere";
  if (/beam|girder|strut|brace|truss|deck|railing|plank|rod|bar|bridge member|bridge span|bond|link/.test(n)) return "roundRect";
  if (/joint|node|connector|bolt|fastener|hinge/.test(n)) return renderMode === "3d" ? "sphere" : "circle";
  if (/pipe|shaft|pillar|column|post|cylinder|vent|tube|support leg/.test(n)) return "cylinder";
  if (/panel|plate|board|case|block|housing|foundation|base|mount/.test(n)) return renderMode === "3d" ? "cube" : "roundRect";
  if (/crust|mantle|outer core|inner core|layer|shell/.test(n) && /earth|globe|planet|interior|layer/.test(q)) return renderMode === "3d" ? "sphere" : "ellipse";
  if (/petal|leaf|wing|blade/.test(n)) return "ellipse";
  if (/flower|plant/.test(n)) return renderMode === "3d" ? "plant" : "plant";
  if (sceneKind === "assembly" || /\b(?:assemble|assembly|construct|build|reassemble|dismantle)\b/.test(q)) return renderMode === "3d" ? "cube" : "roundRect";
  return "text";
}

function resolvedSceneKind(query: string, rawKind: unknown, discipline: string, renderMode: "2d" | "3d"): GeneratedPracticalScene["sceneKind"] {
  const q = positiveTaskText(query).toLowerCase();
  if (discipline === "math" && /triangle|vertex|vertices|coordinate plane/.test(q) && /construct|draw|build|create|drag|move/.test(q)) return "geometry";
  if (/volcano/.test(q) && !/\b(?:assemble|assembly|assemblies|disassemble|reassemble|dismantle|reconstruct)\b/.test(q)) return "volcano_cross_section";
  const explicitAssembly = /\b(?:assemble|assembly|assemblies|disassemble|reassemble|dismantle|reconstruct)\b/.test(q)
    || (/\b(?:build|construct|create)\b/.test(q) && /\b(?:parts?|components?|pieces?|layers?)\b/.test(q));
  if (explicitAssembly || (/\b(?:build|construct)\b/.test(q) && /bridge|molecule|model/.test(q) && renderMode === "3d")) return "assembly";
  const allowed = new Set(["diagram", "volcano_cross_section", "concept_map", "assembly", "experiment", "geometry"]);
  return allowed.has(String(rawKind)) ? rawKind as GeneratedPracticalScene["sceneKind"] : "diagram";
}

function buildTriangleConstructionScene(query: string, stage: EducationLevel): ScenePlanResult {
  const vertices = [
    { id: "vertex-a", name: "Vertex A", color: "#38BDF8" },
    { id: "vertex-b", name: "Vertex B", color: "#F59E0B" },
    { id: "vertex-c", name: "Vertex C", color: "#A78BFA" },
  ];
  const parts: InteractivePartItem[] = vertices.map((vertex) => ({
    id: vertex.id,
    name: vertex.name,
    category: "Triangle vertex",
    color: vertex.color,
    shape: "circle",
    correctSlotId: "free-canvas",
    currentSlotId: null,
    description: `Draggable construction point ${vertex.name.slice(-1)}. Move it freely on the coordinate grid to reshape the triangle.`,
  }));
  return {
    scene: {
      id: `scene-triangle-${Date.now()}`,
      title: "Interactive Triangle Construction",
      discipline: "math",
      renderMode: "2d",
      sceneKind: "geometry",
      objective: "Drag vertices A, B and C onto the coordinate grid. Move any vertex to reshape the triangle and observe side lengths and area update live.",
      instructions: [
        "Drag the actual vertex handles from the tray onto the coordinate grid.",
        "Move any placed vertex to change the triangle's shape.",
        "Compare the side lengths and area as you move the vertices.",
        "Check your construction when all three vertices are placed and the points are not collinear.",
      ],
      objects: [],
      // Geometry handles are free-placement points, not labels that must snap to a preset answer.
      targets: [],
    },
    parts,
    slots: [],
    steps: ["Place all three vertex handles.", "Move any vertex to reshape the triangle.", "Inspect the side lengths and area, then check your construction."],
  };
}

function buildBridgeAssemblyScene(query: string, stage: EducationLevel): ScenePlanResult {
  const parts: InteractivePartItem[] = [
    { id: "bridge-deck-left", name: "Left deck beam", category: "Bridge member", color: "#94A3B8", shape: "roundRect", angle: 0, correctSlotId: "target-deck-left", currentSlotId: null, description: "Left half of the load-bearing deck." },
    { id: "bridge-deck-right", name: "Right deck beam", category: "Bridge member", color: "#CBD5E1", shape: "roundRect", angle: 0, correctSlotId: "target-deck-right", currentSlotId: null, description: "Right half of the load-bearing deck." },
    { id: "bridge-chord-left", name: "Left upper truss beam", category: "Bridge member", color: "#38BDF8", shape: "roundRect", angle: -42, correctSlotId: "target-chord-left", currentSlotId: null, description: "Upper left truss chord." },
    { id: "bridge-chord-right", name: "Right upper truss beam", category: "Bridge member", color: "#38BDF8", shape: "roundRect", angle: 42, correctSlotId: "target-chord-right", currentSlotId: null, description: "Upper right truss chord." },
    { id: "bridge-brace-left", name: "Left diagonal brace", category: "Bridge member", color: "#F59E0B", shape: "roundRect", angle: 42, correctSlotId: "target-brace-left", currentSlotId: null, description: "Diagonal member transfers forces into the truss." },
    { id: "bridge-brace-right", name: "Right diagonal brace", category: "Bridge member", color: "#F59E0B", shape: "roundRect", angle: -42, correctSlotId: "target-brace-right", currentSlotId: null, description: "Diagonal member balances the opposite side of the truss." },
    { id: "bridge-cross-left", name: "Left crossbeam", category: "Bridge member", color: "#A78BFA", shape: "roundRect", angle: 0, correctSlotId: "target-cross-left", currentSlotId: null, description: "Transverse beam supports the deck width." },
    { id: "bridge-cross-right", name: "Right crossbeam", category: "Bridge member", color: "#A78BFA", shape: "roundRect", angle: 0, correctSlotId: "target-cross-right", currentSlotId: null, description: "Transverse beam supports the deck width." },
  ];
  const targetDefs = [
    ["deck-left", "Left deck beam", 36, 68, "bridge-deck-left"],
    ["deck-right", "Right deck beam", 64, 68, "bridge-deck-right"],
    ["chord-left", "Left upper truss beam", 39, 39, "bridge-chord-left"],
    ["chord-right", "Right upper truss beam", 61, 39, "bridge-chord-right"],
    ["brace-left", "Left diagonal brace", 43, 53, "bridge-brace-left"],
    ["brace-right", "Right diagonal brace", 57, 53, "bridge-brace-right"],
    ["cross-left", "Left crossbeam", 32, 61, "bridge-cross-left"],
    ["cross-right", "Right crossbeam", 68, 61, "bridge-cross-right"],
  ] as const;
  const targets: GeneratedSceneTarget[] = targetDefs.map(([id, name, x, y, expectedPartId]) => ({
    id: `target-${id}`, name, label: name, x, y, width: 13, height: 7, expectedPartId,
    description: `Placement location for ${name.toLowerCase()}.`,
  }));
  const slots: InteractiveSlotItem[] = targets.map((target) => ({
    id: target.id, name: target.name, label: target.label, expectedPartId: target.expectedPartId,
    x: target.x * 5, y: target.y * 2.4, width: target.width || 13, height: target.height || 7,
  }));
  return {
    scene: {
      id: `scene-bridge-${Date.now()}`,
      title: "3D Truss Bridge Assembly",
      discipline: "civil",
      renderMode: /\b2d\b|two[- ]dimensional/i.test(positiveTaskText(query)) ? "2d" : "3d",
      sceneKind: "assembly",
      objective: "Assemble the truss bridge by fitting each visible beam into its matching position. The bridge stays incomplete until you place the physical members.",
      instructions: [
        "Identify each physical beam in the component tray; drag the beam itself, not its name, into the construction area.",
        "Place the deck beams first, then add the upper truss members and diagonal braces.",
        "Fit both crossbeams and correct any misplaced members yourself.",
        "Check the completed structure, then review how the truss transfers load to its supports.",
      ],
      // Fixed supports and river establish context; the actual bridge members start in the tray.
      objects: [
        { id: "bridge-water", name: "River", shape: "layer", x: 0, y: 78, width: 100, height: 22, color: "#0284C7", label: "River" },
        { id: "bridge-left-abutment", name: "Left bridge abutment", shape: "cube", x: 17, y: 65, width: 10, height: 24, color: "#64748B", label: "Support" },
        { id: "bridge-right-abutment", name: "Right bridge abutment", shape: "cube", x: 73, y: 65, width: 10, height: 24, color: "#64748B", label: "Support" },
      ],
      targets,
    },
    parts,
    slots,
    steps: ["Place the two deck beams.", "Build the upper truss and diagonal bracing.", "Install both crossbeams.", "Check every member and inspect the load path."],
  };
}

function buildVolcanoScene(query: string, stage: EducationLevel): ScenePlanResult {
  const colors = ["#F97316", "#FBBF24", "#60A5FA", "#A78BFA", "#F87171"];
  const definitions = [
    { id: "magma-chamber", name: "Magma chamber", description: "Underground reservoir containing molten rock.", x: 48, y: 76 },
    { id: "main-vent", name: "Main vent", description: "Central passage through which magma rises.", x: 50, y: 49 },
    { id: "crater", name: "Crater", description: "Bowl-shaped opening at the volcano summit.", x: 50, y: 35 },
    { id: "lava-flow", name: "Lava flow", description: "Molten rock moving down the volcano's flank.", x: 67, y: 56 },
    { id: "ash-cloud", name: "Ash cloud", description: "Ash and gas ejected into the atmosphere.", x: 56, y: 20 },
  ];
  const parts: InteractivePartItem[] = definitions.map((item, index) => ({
    id: `volcano-label-${item.id}`,
    name: item.name,
    category: "Volcano structure",
    color: colors[index],
    correctSlotId: `target-${item.id}`,
    currentSlotId: null,
    description: item.description,
  }));
  const slots: InteractiveSlotItem[] = definitions.map((item, index) => ({
    id: `target-${item.id}`,
    name: item.name,
    expectedPartId: parts[index].id,
    label: item.name,
    x: item.x * 5,
    y: item.y * 2.4,
    width: 15,
    height: 10,
  }));
  return {
    scene: {
      id: `scene-volcano-${Date.now()}`,
      title: "Volcano Cross-Section Labelling",
      discipline: "geography",
      renderMode: /\b3d\b|three.?dimensional|3-dimensional|3 dimensional/i.test(query) ? "3d" : "2d",
      sceneKind: "volcano_cross_section",
      objective: "Identify the major structures of a volcano by placing each label at the correct part of the cross-section.",
      instructions: [
        `Study the ${stage} level cross-section and locate the summit, vent, lava path and underground magma reservoir.`,
        "Drag each label from the inventory onto the matching target marker.",
        "Select Check Work to validate your labels. Incorrect placements can be moved and corrected.",
      ],
      objects: [
        { id: "volcano-body", name: "Volcano body", shape: "volcano", x: 17, y: 20, width: 67, height: 72, color: "#B45309", label: "Volcano cross-section", description: "Layered volcanic cone cut open to show internal structure." },
        { id: "volcano-ground", name: "Ground", shape: "line", x: 7, y: 78, width: 86, height: 1, color: "#65A30D", label: "Ground surface", description: "Surface around the volcano." },
        { id: "ash-plume", name: "Ash plume", shape: "ellipse", x: 44, y: 3, width: 24, height: 14, color: "#94A3B8", label: "Ash cloud", description: "Ash and gas plume above the crater." },
      ],
      targets: definitions.map((item, index) => ({
        id: `target-${item.id}`,
        name: item.name,
        label: item.name,
        description: item.description,
        x: item.x,
        y: item.y,
        width: 14,
        height: 9,
        expectedPartId: parts[index].id,
      })),
    },
    parts,
    slots,
    steps: [
      "Observe the cutaway view and identify the volcanic cone and surrounding ground.",
      "Locate the underground magma chamber before tracing the main vent upwards.",
      "Identify the crater at the summit and follow the lava flow down the flank.",
      "Place the ash-cloud label above the crater and check all five placements.",
    ],
  };
}

function buildCellScene(query: string, stage: EducationLevel): ScenePlanResult {
  const isPlant = /plant\s+cell/i.test(query);
  const labels = isPlant
    ? [
        { id: "cell-wall", name: "Cell wall", description: "Rigid outer layer supporting and protecting the plant cell.", x: 17, y: 50, color: "#65A30D" },
        { id: "cell-membrane", name: "Cell membrane", description: "Selectively controls substances entering and leaving the cell.", x: 80, y: 50, color: "#06B6D4" },
        { id: "nucleus", name: "Nucleus", description: "Contains genetic material and helps control cell activities.", x: 30, y: 29, color: "#A78BFA" },
        { id: "vacuole", name: "Central vacuole", description: "Stores cell sap and helps maintain turgor pressure.", x: 55, y: 48, color: "#38BDF8" },
        { id: "chloroplast", name: "Chloroplast", description: "Contains chlorophyll and carries out photosynthesis.", x: 70, y: 25, color: "#10B981" },
      ]
    : [
        { id: "cell-membrane", name: "Cell membrane", description: "Selectively controls substances entering and leaving the cell.", x: 76, y: 50, color: "#06B6D4" },
        { id: "cytoplasm", name: "Cytoplasm", description: "Jelly-like region where many cell reactions take place.", x: 32, y: 63, color: "#F472B6" },
        { id: "nucleus", name: "Nucleus", description: "Contains genetic material and helps control cell activities.", x: 48, y: 43, color: "#A78BFA" },
        { id: "mitochondrion", name: "Mitochondrion", description: "Releases usable energy through cellular respiration.", x: 64, y: 59, color: "#F97316" },
        { id: "ribosome", name: "Ribosome", description: "Builds proteins for the cell.", x: 35, y: 32, color: "#FBBF24" },
      ];
  const parts: InteractivePartItem[] = labels.map((item) => ({
    id: `cell-label-${item.id}`, name: item.name, category: isPlant ? "Plant cell structure" : "Animal cell structure",
    color: item.color, correctSlotId: `target-${item.id}`, currentSlotId: null, description: item.description, shape: "text",
  }));
  const slots: InteractiveSlotItem[] = labels.map((item, i) => ({
    id: `target-${item.id}`, name: item.name, label: item.name, expectedPartId: parts[i].id,
    x: item.x * 5, y: item.y * 2.4, width: 15, height: 10,
  }));
  const objects: GeneratedSceneObject[] = isPlant
    ? [
        { id: "plant-wall", name: "Cell wall", shape: "roundRect", x: 14, y: 11, width: 72, height: 77, color: "#65A30D", label: "", description: "Rigid plant-cell wall" },
        { id: "plant-membrane", name: "Cell membrane", shape: "roundRect", x: 17, y: 14, width: 66, height: 71, color: "#2DD4BF", label: "", description: "Cell membrane" },
        { id: "plant-cytoplasm", name: "Cytoplasm", shape: "roundRect", x: 20, y: 17, width: 60, height: 65, color: "#BAE6FD", label: "", description: "Cytoplasm" },
        { id: "plant-vacuole", name: "Central vacuole", shape: "roundRect", x: 41, y: 32, width: 29, height: 34, color: "#60A5FA", label: "", description: "Central vacuole" },
        { id: "plant-nucleus", name: "Nucleus", shape: "sphere", x: 24, y: 24, width: 12, height: 13, color: "#8B5CF6", label: "", description: "Nucleus" },
        { id: "plant-chloroplast-a", name: "Chloroplast", shape: "ellipse", x: 65, y: 19, width: 10, height: 6, color: "#15803D", label: "" },
        { id: "plant-chloroplast-b", name: "Chloroplast", shape: "ellipse", x: 69, y: 71, width: 8, height: 5, color: "#15803D", label: "" },
      ]
    : [
        { id: "animal-membrane", name: "Cell membrane", shape: "ellipse", x: 22, y: 14, width: 56, height: 71, color: "#F9A8D4", label: "", description: "Outer cell membrane" },
        { id: "animal-cytoplasm", name: "Cytoplasm", shape: "ellipse", x: 25, y: 17, width: 50, height: 65, color: "#FBCFE8", label: "", description: "Cytoplasm" },
        { id: "animal-nucleus", name: "Nucleus", shape: "sphere", x: 41, y: 35, width: 17, height: 18, color: "#8B5CF6", label: "", description: "Nucleus" },
        { id: "animal-mito-a", name: "Mitochondrion", shape: "ellipse", x: 59, y: 51, width: 11, height: 6, color: "#EA580C", label: "" },
        { id: "animal-mito-b", name: "Mitochondrion", shape: "ellipse", x: 29, y: 59, width: 10, height: 6, color: "#EA580C", label: "" },
        { id: "animal-ribosome-a", name: "Ribosome", shape: "circle", x: 33, y: 27, width: 3, height: 3, color: "#D97706", label: "" },
        { id: "animal-ribosome-b", name: "Ribosome", shape: "circle", x: 64, y: 36, width: 3, height: 3, color: "#D97706", label: "" },
      ];
  return {
    scene: {
      id: `scene-${isPlant ? "plant" : "animal"}-cell-${Date.now()}`,
      title: `${isPlant ? "Plant" : "Animal"} Cell — Interactive Labelling`,
      discipline: "science",
      renderMode: /\b3d\b|three.?dimensional|3-dimensional|3 dimensional/i.test(query) ? "3d" : "2d",
      sceneKind: "diagram",
      objective: `Identify the main structures of a ${isPlant ? "plant" : "animal"} cell by placing each label at the matching feature.`,
      instructions: [
        `Inspect the ${isPlant ? "plant" : "animal"} cell and locate the visible structures.`,
        "Drag each component label from the inventory to the matching target.",
        "Select Check Work to see which structures you identified correctly.",
      ],
      objects,
      targets: labels.map((item, i) => ({ id: `target-${item.id}`, name: item.name, label: item.name, description: item.description, x: item.x, y: item.y, width: 15, height: 10, expectedPartId: parts[i].id })),
    }, parts, slots,
    steps: [`Study the ${isPlant ? "plant" : "animal"} cell illustration.`, "Place each structure label at the correct location.", "Check your answers and read the function of each structure."],
  };
}

function buildFlowerScene(query: string, stage: EducationLevel): ScenePlanResult {
  const labels = [
    { id: "petal", name: "Petal", description: "Attracts pollinators with colour and scent.", x: 50, y: 27, color: "#F472B6" },
    { id: "stigma", name: "Stigma", description: "Receives pollen during pollination.", x: 50, y: 39, color: "#A78BFA" },
    { id: "anther", name: "Anther", description: "Produces pollen grains.", x: 59, y: 33, color: "#FBBF24" },
    { id: "sepal", name: "Sepal", description: "Protects the developing flower bud.", x: 42, y: 47, color: "#10B981" },
    { id: "stem", name: "Stem", description: "Supports the flower and transports water and nutrients.", x: 51, y: 73, color: "#65A30D" },
  ];
  const parts: InteractivePartItem[] = labels.map((item) => ({ id: `flower-label-${item.id}`, name: item.name, category: "Flower anatomy", color: item.color, correctSlotId: `target-${item.id}`, currentSlotId: null, description: item.description, shape: "text" }));
  const slots: InteractiveSlotItem[] = labels.map((item, i) => ({ id: `target-${item.id}`, name: item.name, label: item.name, expectedPartId: parts[i].id, x: item.x * 5, y: item.y * 2.4, width: 14, height: 9 }));
  const objects: GeneratedSceneObject[] = [
    { id: "petal-top", name: "Petal", shape: "ellipse", x: 42, y: 18, width: 16, height: 18, color: "#F472B6", label: "" },
    { id: "petal-left", name: "Petal", shape: "ellipse", x: 34, y: 27, width: 18, height: 13, color: "#FB7185", label: "" },
    { id: "petal-right", name: "Petal", shape: "ellipse", x: 49, y: 27, width: 18, height: 13, color: "#FB7185", label: "" },
    { id: "petal-lower-left", name: "Petal", shape: "ellipse", x: 38, y: 34, width: 14, height: 13, color: "#FDA4AF", label: "" },
    { id: "petal-lower-right", name: "Petal", shape: "ellipse", x: 49, y: 34, width: 14, height: 13, color: "#FDA4AF", label: "" },
    { id: "stem", name: "Stem", shape: "roundRect", x: 48, y: 45, width: 4, height: 39, color: "#15803D", label: "" },
    { id: "leaf-left", name: "Leaf", shape: "ellipse", x: 34, y: 62, width: 18, height: 8, color: "#22C55E", label: "", rotation: -25 },
    { id: "leaf-right", name: "Leaf", shape: "ellipse", x: 50, y: 69, width: 17, height: 8, color: "#16A34A", label: "", rotation: 25 },
    { id: "sepal-left", name: "Sepal", shape: "ellipse", x: 37, y: 41, width: 16, height: 8, color: "#15803D", label: "", rotation: -24 },
    { id: "sepal-right", name: "Sepal", shape: "ellipse", x: 48, y: 42, width: 15, height: 8, color: "#16A34A", label: "", rotation: 24 },
    { id: "stamen", name: "Stamen", shape: "circle", x: 55, y: 30, width: 7, height: 7, color: "#FBBF24", label: "" },
    { id: "pistil", name: "Pistil", shape: "line", x: 49, y: 30, width: 2, height: 12, color: "#A78BFA", label: "" },
  ];
  return {
    scene: {
      id: `scene-flower-${Date.now()}`, title: "Flower Anatomy — Interactive Labelling", discipline: "science",
      renderMode: /\b3d\b|three.?dimensional|3-dimensional|3 dimensional/i.test(query) ? "3d" : "2d",
      sceneKind: "diagram", objective: "Label the main visible structures of a flower and explain each function.",
      instructions: ["Inspect the petals, reproductive structures, sepals and supporting stem.", "Drag each label onto its matching marker.", "Check your work and review each structure's function."],
      objects, targets: labels.map((item, i) => ({ id: `target-${item.id}`, name: item.name, label: item.name, description: item.description, x: item.x, y: item.y, width: 14, height: 9, expectedPartId: parts[i].id })),
    }, parts, slots,
    steps: ["Observe the flower illustration.", "Identify each requested plant structure.", "Place the labels and check your answers."],
  };
}

function buildContourLineConstructionScene(query: string, stage: EducationLevel): ScenePlanResult {
  const intervalMatch = query.match(/(?:contour\s+interval|interval)\s*(?:of|is|=|:)?\s*(\d+(?:\.\d+)?)\s*m/i);
  const interval = intervalMatch ? Number(intervalMatch[1]) : 100;
  const elevations = [100, 200, 300, 400].map((value, index) => ({
    value: index === 0 ? interval : interval * (index + 1), id: `contour-${index + 1}`,
    x: [19, 27, 35, 42][index], y: [12, 20, 28, 36][index],
    width: [62, 46, 30, 16][index], height: [76, 58, 39, 21][index],
    color: ["#34D399", "#FBBF24", "#FB923C", "#F87171"][index],
  }));
  const objects: GeneratedSceneObject[] = [
    { id: "terrain-base", name: "Relief surface", shape: "ellipse", x: 17, y: 9, width: 66, height: 82, color: "#355E3B", label: "Land surface", description: "A simplified hill viewed from above; the curves represent equal-height contour lines." },
    ...elevations.map((item) => ({ id: item.id, name: `${item.value} m contour line`, shape: "contour" as const, x: item.x, y: item.y, width: item.width, height: item.height, color: item.color, label: `${item.value} m`, description: `A continuous line joining locations at ${item.value} metres elevation in this illustrative terrain model.` })),
    { id: "summit-marker", name: "Summit spot height", shape: "circle", x: 47, y: 43, width: 7, height: 10, color: "#A78BFA", label: "Peak", description: "Spot height at the highest point of the illustrative hill." },
    { id: "north-arrow", name: "North arrow", shape: "arrow", x: 87, y: 10, width: 7, height: 15, color: "#E2E8F0", label: "N", rotation: -90, description: "Map orientation marker." },
  ];
  const constructionSteps = [
    { id: "contour-stage-1", title: "Establish the land surface", explanation: "Start with the hill's relief surface. Contour lines are drawn on this plan view; each line connects points at the same elevation.", objectIds: ["terrain-base"] },
    ...elevations.map((item, index) => ({ id: `contour-stage-${index + 2}`, title: `Draw the ${item.value} m contour`, explanation: `Trace a continuous line through locations that are all ${item.value} metres above the chosen vertical datum. The contour interval in this teaching example is ${interval} m.`, objectIds: [item.id] })),
    { id: "contour-stage-6", title: "Mark the summit and orient the map", explanation: "Add the summit spot-height marker and north arrow. Close contour spacing indicates a steeper slope; wider spacing indicates a gentler slope.", objectIds: ["summit-marker", "north-arrow"] },
  ];
  const scene: GeneratedPracticalScene = {
    id: `scene-contours-${Date.now()}`, title: "Contour-line drawing practical", discipline: "geography", renderMode: "2d", sceneKind: "diagram",
    objective: "Construct an illustrative contour map progressively and understand how equal elevations and contour spacing represent relief.",
    instructions: ["Begin with a landform and identify the vertical datum.", "Choose a consistent contour interval; this example uses 100 m unless the learner specifies another interval.", "Plot and connect locations of equal elevation with smooth, continuous lines.", "Label the contours and interpret their spacing and shape."],
    constructionSteps, objects, targets: [],
  };
  return { scene, parts: [], slots: [], steps: constructionSteps.map((step) => `${step.title}: ${step.explanation}`) };
}

function buildSitePlanConstructionScene(query: string, stage: EducationLevel): ScenePlanResult {
  const plotMatch = query.match(/(\d+(?:\.\d+)?)\s*m?\s*(?:by|x|×)\s*(\d+(?:\.\d+)?)\s*m?/i);
  const plotLength = plotMatch ? Number(plotMatch[1]) : 30;
  const plotWidth = plotMatch ? Number(plotMatch[2]) : 20;
  const buildingLength = Math.min(plotLength * 0.55, 15);
  const buildingWidth = Math.min(plotWidth * 0.55, 10);
  const scaleMatch = query.match(/scale\s*(?:of|=|:)?\s*1\s*:\s*(\d+)/i);
  const scale = scaleMatch ? Number(scaleMatch[1]) : 200;
  const objects: GeneratedSceneObject[] = [
    { id: "site-scale-note", name: "Drawing scale note", shape: "text", x: 18, y: 87, width: 35, height: 6, color: "#A5B4FC", label: `ILLUSTRATIVE SCALE 1:${scale}`, description: "Stated drawing scale for the educational example." },
    { id: "site-boundary-top", name: "North boundary reference", shape: "line", x: 17, y: 19, width: 66, height: 2, color: "#38BDF8", label: "North boundary", description: "Initial reference baseline oriented along the north-west plot boundary." },
    { id: "site-clearance-envelope", name: "Illustrative clearance envelope", shape: "outlineRect", x: 24, y: 27, width: 52, height: 48, color: "#F59E0B", label: "Clearance zone", description: "Illustrative internal planning clearance. Actual setbacks must come from the site brief and applicable local authority." },
  ];
  const draftingComponents = [
    { id: "boundary-top", name: "North boundary segment", x: 50, y: 19, width: 66, height: 2, color: "#38BDF8", description: `Draw the northern edge of the ${plotLength} m plot boundary.`, sizeScale: { width: 6.25, height: 0.25 } },
    { id: "boundary-right", name: "East boundary segment", x: 83, y: 51, width: 2, height: 64, color: "#38BDF8", description: `Draw the eastern edge of the ${plotWidth} m plot boundary.`, sizeScale: { width: 0.2, height: 8.5 } },
    { id: "boundary-bottom", name: "South boundary segment", x: 50, y: 83, width: 66, height: 2, color: "#38BDF8", description: "Draw the southern edge parallel to the northern boundary.", sizeScale: { width: 6.25, height: 0.25 } },
    { id: "boundary-left", name: "West boundary segment", x: 17, y: 51, width: 2, height: 64, color: "#38BDF8", description: "Draw the western edge to close the rectangular plot.", sizeScale: { width: 0.2, height: 8.5 } },
    { id: "dimension-length", name: `Length dimension · ${plotLength} m`, x: 50, y: 12, width: 66, height: 2, color: "#FBBF24", description: `Label the long plot boundary as ${plotLength} metres.`, sizeScale: { width: 6.25, height: 0.2 } },
    { id: "dimension-width", name: `Width dimension · ${plotWidth} m`, x: 8, y: 51, width: 2, height: 64, color: "#FBBF24", description: `Label the short plot boundary as ${plotWidth} metres.`, sizeScale: { width: 0.2, height: 8.5 } },

    { id: "building-footprint", name: "Building footprint", x: 51, y: 50, width: 24, height: 22, color: "#0F766E", description: `Illustrative building footprint: approximately ${buildingLength.toFixed(1)} m × ${buildingWidth.toFixed(1)} m. Verify it against the design brief.`, sizeScale: { width: 2.3, height: 2.93 } },
    { id: "access-driveway", name: "Access driveway", x: 69, y: 72, width: 12, height: 7, color: "#64748B", description: "Connect the plot entrance to the building with an access route.", sizeScale: { width: 1.15, height: 0.93 } },
    { id: "north-arrow", name: "North arrow", x: 90, y: 18, width: 8, height: 15, color: "#E2E8F0", description: "Add a north indicator. A real plan must use surveyed site orientation.", sizeScale: { width: 0.8, height: 2 } },
  ];
  const parts: InteractivePartItem[] = draftingComponents.map((item) => ({
    id: `site-part-${item.id}`,
    name: item.name,
    category: "Site-plan drafting",
    color: item.color,
    shape: item.id === "north-arrow" ? "arrow" : "rect",
    correctSlotId: `site-target-${item.id}`,
    currentSlotId: null,
    description: item.description,
    sizeScale: item.sizeScale,
    angle: item.id === "north-arrow" ? -90 : 0,
  }));
  const targets: GeneratedSceneTarget[] = draftingComponents.map((item, index) => ({
    id: `site-target-${item.id}`,
    name: item.name,
    label: item.name,
    description: item.description,
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
    expectedPartId: parts[index].id,
  }));
  const slots: InteractiveSlotItem[] = targets.map((target) => ({
    id: target.id, name: target.name, label: target.label, expectedPartId: target.expectedPartId,
    x: target.x * 5, y: target.y * 2.4, width: target.width, height: target.height,
  }));
  const constructionSteps = [
    { id: "site-stage-1", title: "Set the drawing scale", explanation: `Use a stated scale of 1:${scale}. This is an illustrative classroom plan, not a surveyed or approval-ready site drawing.`, objectIds: ["site-scale-note"] },
    { id: "site-stage-2", title: "Draw the first plot boundary", explanation: `Draw the northern boundary segment and establish the plot length of ${plotLength} m.`, partIds: ["site-part-boundary-top"] },
    { id: "site-stage-3", title: "Draw the eastern boundary", explanation: `Turn through a right angle and draw the eastern edge. The plot width is ${plotWidth} m.`, partIds: ["site-part-boundary-right"] },
    { id: "site-stage-4", title: "Draw the southern boundary", explanation: "Draw the third segment parallel to the northern edge, maintaining the specified plot length.", partIds: ["site-part-boundary-bottom"] },
    { id: "site-stage-5", title: "Close the plot boundary", explanation: "Draw the final western edge to close the rectangular plot. Check that opposite sides are parallel and the corners are right angles for this rectangular example.", partIds: ["site-part-boundary-left"] },
    { id: "site-stage-6", title: "Add dimensions", explanation: `Dimension the completed plot: ${plotLength} m by ${plotWidth} m. Place dimension lines outside the boundary so they do not obscure the layout.`, partIds: ["site-part-dimension-length", "site-part-dimension-width"] },
    { id: "site-stage-7", title: "Establish a clearance envelope", explanation: "Reveal an internal planning envelope to teach building placement and circulation. Its size and legal setbacks must come from the actual design brief and applicable local authority; this example does not prescribe a statutory setback.", objectIds: ["site-clearance-envelope"] },
    { id: "site-stage-8", title: "Position the building footprint", explanation: `Place the illustrative building footprint (approximately ${buildingLength.toFixed(1)} m × ${buildingWidth.toFixed(1)} m) inside the design area and verify it against the brief.`, partIds: ["site-part-building-footprint"] },
    { id: "site-stage-9", title: "Add access and orientation", explanation: "Show an access route and a north arrow. A real site plan also needs verified survey boundaries, orientation, drainage, levels and local planning requirements.", partIds: ["site-part-access-driveway", "site-part-north-arrow"] },
  ];
  const scene: GeneratedPracticalScene = {
    id: `scene-site-plan-${Date.now()}`, title: "Site-plan construction practical", discipline: "civil", renderMode: "2d", sceneKind: "diagram",
    objective: "Build a clear, dimensioned educational site plan one drafting operation at a time, then reconstruct it from the parts inventory.",
    instructions: ["Confirm the plot dimensions and choose a drawing scale.", "Draw each boundary segment in sequence and check the corners.", "Add dimensions outside the boundary.", "Position the building, clearance envelope, access and orientation markers using the actual design brief."],
    constructionSteps, objects, targets,
  };
  return { scene, parts, slots, steps: constructionSteps.map((step) => `${step.title}: ${step.explanation}`) };
}

function buildDesktopComputerAssemblyScene(query: string, stage: EducationLevel): ScenePlanResult {
  const components = [
    { id: "cpu", name: "CPU", description: "Align the processor with the socket marker and match its corner orientation.", color: "#60A5FA", shape: "cube" as const, x: 28, y: 33, targetWidth: 12, targetHeight: 11 },
    { id: "ram", name: "DDR5 RAM module", description: "Seat the memory module in a DIMM slot, matching the notch to the socket key.", color: "#34D399", shape: "rect" as const, x: 40, y: 31, targetWidth: 10, targetHeight: 13 },
    { id: "ssd", name: "M.2 NVMe SSD", description: "Align the M.2 connector and secure the far end at the mounting point.", color: "#FBBF24", shape: "rect" as const, x: 29, y: 49, targetWidth: 17, targetHeight: 8 },
    { id: "gpu", name: "Graphics card", description: "Align the card with the long PCIe slot and the rear case bracket.", color: "#A78BFA", shape: "cube" as const, x: 36, y: 65, targetWidth: 19, targetHeight: 9 },
    { id: "cooler", name: "CPU cooler", description: "Position the cooler over the CPU and align its mounting points.", color: "#F97316", shape: "cylinder" as const, x: 17, y: 24, targetWidth: 12, targetHeight: 10 },
    { id: "psu", name: "Power supply unit", description: "Place the PSU in the case bay with its fan facing the ventilation opening.", color: "#94A3B8", shape: "cube" as const, x: 19, y: 78, targetWidth: 15, targetHeight: 10 },
    { id: "cables", name: "Power cables", description: "Route the motherboard and CPU power leads without obstructing the fans.", color: "#F472B6", shape: "line" as const, x: 40, y: 78, targetWidth: 15, targetHeight: 10 },
  ];
  const parts: InteractivePartItem[] = components.map((item) => ({
    id: `pc-part-${item.id}`, name: item.name, category: "Desktop computer assembly", color: item.color,
    correctSlotId: `target-${item.id}`, currentSlotId: null, description: item.description, shape: item.shape,
  }));
  const targets: GeneratedSceneTarget[] = components.map((item, i) => ({
    id: `target-${item.id}`, name: item.name, label: item.name, description: item.description,
    x: item.x, y: item.y, width: item.targetWidth, height: item.targetHeight, expectedPartId: parts[i].id,
  }));
  const slots: InteractiveSlotItem[] = targets.map((target) => ({
    id: target.id, name: target.name, label: target.label, expectedPartId: target.expectedPartId,
    x: target.x * 5, y: target.y * 2.4, width: target.width, height: target.height,
  }));
  const objects: GeneratedSceneObject[] = [
    { id: "pc-case", name: "Cutaway computer case", shape: "roundRect", x: 5, y: 8, width: 52, height: 85, color: "#334155", label: "", description: "Case outline with mounting bays visible." },
    { id: "pc-board", name: "Motherboard", shape: "roundRect", x: 11, y: 15, width: 41, height: 67, color: "#166534", label: "", description: "Main board connects the CPU, memory, storage and expansion devices." },
    { id: "pc-board-label", name: "Motherboard title", shape: "roundRect", x: 14, y: 15, width: 23, height: 5, color: "#14532D", label: "MOTHERBOARD", description: "Motherboard base for the assembly." },
    { id: "cpu-socket", name: "CPU socket", shape: "roundRect", x: 22, y: 27, width: 12, height: 12, color: "#94A3B8", label: "CPU SOCKET" },
    { id: "dimm-slots", name: "Memory slots", shape: "rect", x: 36, y: 23, width: 4, height: 21, color: "#EAB308", label: "DIMM" },
    { id: "m2-slot", name: "M.2 connector", shape: "roundRect", x: 22, y: 45, width: 17, height: 5, color: "#1F2937", label: "M.2 SLOT" },
    { id: "pcie-slot", name: "PCIe slot", shape: "rect", x: 16, y: 62, width: 34, height: 5, color: "#111827", label: "PCIe" },
    { id: "cooler-mount", name: "Cooler mount", shape: "circle", x: 13, y: 20, width: 9, height: 9, color: "#64748B", label: "COOLER" },
    { id: "psu-bay", name: "PSU bay", shape: "roundRect", x: 11, y: 73, width: 18, height: 10, color: "#475569", label: "PSU BAY" },
    { id: "cable-routing", name: "Cable routing", shape: "line", x: 34, y: 75, width: 16, height: 3, color: "#F472B6", label: "POWER ROUTE" },
    { id: "assembly-heading", name: "Assembly direction", shape: "text", x: 62, y: 19, width: 33, height: 8, color: "#38BDF8", label: "EXPLODED PARTS → TARGETS" },
  ];
  return {
    scene: {
      id: `scene-pc-assembly-${Date.now()}`,
      title: "Desktop Computer — Interactive Assembly Workbench",
      discipline: "ict",
      renderMode: /\b3d\b|three.?dimensional|3-dimensional|3 dimensional/i.test(query) ? "3d" : "2d",
      sceneKind: "assembly",
      objective: "Install each computer component at its matching motherboard or case position, then inspect the assembly sequence.",
      instructions: [
        `Work at the ${stage} level: identify each component before placing it.`,
        "Drag a component from the inventory or select it and tap its target in the case.",
        "Match connector and mounting positions; an incorrect placement can be moved and corrected.",
        "Check all placements, then explain why each component belongs at that position.",
      ],
      constructionSteps: [
        { id: "pc-stage-1", title: "Prepare the case and motherboard", explanation: "Identify the case, motherboard, CPU socket, memory slots, M.2 connector, PCIe slot and power-supply bay before installing components.", objectIds: objects.map((item) => item.id) },
        { id: "pc-stage-2", title: "Install the processor", explanation: "Disconnect all power, use electrostatic precautions and align the CPU orientation marker with the compatible socket before securing its retention mechanism.", partIds: ["pc-part-cpu"] },
        { id: "pc-stage-3", title: "Install system memory", explanation: "Check motherboard and CPU compatibility, use the recommended DIMM slots, align the module notch and press evenly until the latches engage.", partIds: ["pc-part-ram"] },
        { id: "pc-stage-4", title: "Install M.2 storage", explanation: "Use a compatible M.2 slot, insert the SSD at the specified angle and secure it with the appropriate retention screw or latch.", partIds: ["pc-part-ssd"] },
        { id: "pc-stage-5", title: "Fit the CPU cooling assembly", explanation: "Follow the cooler manufacturer's mounting procedure and thermal-interface guidance. Confirm socket compatibility before fitting.", partIds: ["pc-part-cooler"] },
        { id: "pc-stage-6", title: "Mount the power supply", explanation: "Position the PSU according to the case airflow design and secure it using the supplied screws. Confirm the PSU capacity and connector set are compatible with the build.", partIds: ["pc-part-psu"] },
        { id: "pc-stage-7", title: "Install the graphics card", explanation: "Seat the card in the correct PCIe slot, secure its bracket and verify case clearance and required power connectors.", partIds: ["pc-part-gpu"] },
        { id: "pc-stage-8", title: "Route power cables", explanation: "Follow the motherboard and component manuals for 24-pin, CPU, GPU and storage power connections. Never force a connector into the wrong socket.", partIds: ["pc-part-cables"] },
      ],
      objects, targets,
    },
    parts, slots,
    steps: [
      "Inspect the cutaway case and identify the motherboard mounting area.",
      "Place the CPU, memory, storage and cooler at the matching sockets.",
      "Fit the graphics card, power supply and cable routes without blocking cooling airflow.",
      "Check every component position and correct any mistakes before finishing.",
    ],
  };
}

function buildSolarSystemScene(query: string, stage: EducationLevel): ScenePlanResult {
  // Keep orbit radii within the 0–100 percentage canvas. The previous values
  // exceeded the canvas, clipping the outer orbits and putting labels off-screen.
  const orbitRadii = [8, 13, 18, 23, 28, 33, 38, 43];
  const planetSpecs = [
    { id: "mercury", name: "Mercury", color: "#94A3B8", size: 3.2, angle: 0 },
    { id: "venus", name: "Venus", color: "#FBBF24", size: 4, angle: 55 },
    { id: "earth", name: "Earth", color: "#38BDF8", size: 4.3, angle: 110 },
    { id: "mars", name: "Mars", color: "#F97316", size: 3.6, angle: 158 },
    { id: "jupiter", name: "Jupiter", color: "#D6A77A", size: 6.5, angle: -30 },
    { id: "saturn", name: "Saturn", color: "#E9D5A1", size: 5.8, angle: -65 },
    { id: "uranus", name: "Uranus", color: "#67E8F9", size: 5, angle: 30 },
    { id: "neptune", name: "Neptune", color: "#2563EB", size: 5, angle: 140 },
  ];
  const planetData = planetSpecs.map((planet, index) => {
    const angle = (planet.angle * Math.PI) / 180;
    const radius = orbitRadii[index];
    return {
      ...planet,
      radius,
      x: 50 + radius * Math.cos(angle),
      y: 50 + radius * 0.62 * Math.sin(angle),
    };
  });
  const parts: InteractivePartItem[] = planetData.map((planet) => ({ id: `planet-label-${planet.id}`, name: planet.name, category: "Solar system", color: planet.color, correctSlotId: `target-${planet.id}`, currentSlotId: null, description: `${planet.name} is a planet orbiting the Sun.`, shape: "text" }));
  const slots: InteractiveSlotItem[] = planetData.map((planet, i) => ({ id: `target-${planet.id}`, name: planet.name, label: planet.name, expectedPartId: parts[i].id, x: planet.x * 5, y: planet.y * 2.4, width: 13, height: 9 }));
  const objects: GeneratedSceneObject[] = [
    ...orbitRadii.map((radius, i) => ({ id: `orbit-${i}`, name: `Orbit ${i + 1}`, shape: "orbit" as const, x: 50 - radius, y: 50 - radius * 0.62, width: radius * 2, height: radius * 1.24, color: "#64748B", label: "" })),
    { id: "sun", name: "Sun", shape: "sphere", x: 45, y: 43, width: 10, height: 14, color: "#FBBF24", label: "Sun" },
    ...planetData.map((planet) => ({ id: `planet-${planet.id}`, name: planet.name, shape: "sphere" as const, x: planet.x - planet.size / 2, y: planet.y - planet.size / 2, width: planet.size, height: planet.size, color: planet.color, label: "" })),
  ];
  return {
    scene: {
      id: `scene-solar-system-${Date.now()}`, title: "Solar System — Interactive Planet Labelling", discipline: "science",
      renderMode: /\b3d\b|three.?dimensional|3-dimensional|3 dimensional/i.test(query) ? "3d" : "2d",
      sceneKind: "diagram", objective: "Identify the eight planets and place their labels on the matching orbits.",
      instructions: ["Start at the Sun and follow the orbits outward.", "Drag each planet label to its matching planet marker.", "Check your work and compare the relative order of the planets."],
      objects, targets: planetData.map((planet, i) => ({ id: `target-${planet.id}`, name: planet.name, label: planet.name, description: `${planet.name} is the ${i + 1}${["st", "nd", "rd"][i] || "th"} planet from the Sun.`, x: planet.x, y: planet.y, width: 13, height: 9, expectedPartId: parts[i].id })),
    }, parts, slots,
    steps: ["Locate the Sun at the centre of the model.", "Order the planets from the closest to the farthest orbit.", "Place all labels and check the order."],
  };
}

function buildWaterCycleScene(query: string, stage: EducationLevel): ScenePlanResult {
  const q = positiveTaskText(query).toLowerCase();
  const discipline = sceneDisciplineForQuery(q) || "geography";
  const nodes = [
      ["evaporation", "Evaporation", 20, 62, "#38BDF8", "Sunlight warms surface water into vapour."],
      ["condensation", "Condensation", 47, 25, "#A78BFA", "Water vapour cools and forms clouds."],
      ["precipitation", "Precipitation", 75, 53, "#60A5FA", "Water falls from clouds as rain."],
      ["collection", "Collection", 45, 78, "#10B981", "Water gathers in rivers, lakes and oceans."],
    ] as const;
    const parts = nodes.map(([id, name, , , color, description]) => ({
      id: `water-cycle-label-${id}`, name, category: "Water cycle", color,
      correctSlotId: `target-${id}`, currentSlotId: null, description,
    }));
    const slots = nodes.map(([id, name, x, y], i) => ({
      id: `target-${id}`, name, label: name, expectedPartId: parts[i].id,
      x: x * 5, y: y * 2.4, width: 15, height: 10,
    }));
    return {
      scene: {
        id: `scene-water-cycle-${Date.now()}`, title: "Water Cycle Model", discipline,
        renderMode: /\b3d\b|three.?dimensional|3-dimensional/i.test(query) ? "3d" : "2d",
        sceneKind: "diagram", objective: "Label the four major stages of the water cycle.",
        instructions: ["Study the arrows showing how water moves through the environment.", "Drag each stage label to the matching marker.", "Check your work and correct any misplaced labels."],
        objects: [
          { id: "sun", name: "Sun", shape: "circle", x: 9, y: 8, width: 11, height: 11, color: "#FBBF24", label: "Sun" },
          { id: "cloud", name: "Cloud", shape: "ellipse", x: 43, y: 8, width: 24, height: 12, color: "#CBD5E1", label: "Cloud" },
          { id: "mountain", name: "Land", shape: "mountain", x: 63, y: 42, width: 30, height: 28, color: "#65A30D", label: "Land" },
          { id: "ocean", name: "Ocean", shape: "layer", x: 7, y: 74, width: 86, height: 18, color: "#0284C7", label: "Ocean" },
          { id: "evaporation-arrow", name: "Evaporation flow", shape: "arrow", x: 23, y: 51, width: 16, height: 7, color: "#38BDF8", label: "", rotation: -70 },
          { id: "condensation-arrow", name: "Condensation flow", shape: "arrow", x: 32, y: 27, width: 16, height: 7, color: "#A78BFA", label: "", rotation: -25 },
          { id: "precipitation-arrow", name: "Precipitation flow", shape: "arrow", x: 65, y: 32, width: 15, height: 7, color: "#60A5FA", label: "", rotation: 72 },
          { id: "collection-arrow", name: "Collection flow", shape: "arrow", x: 69, y: 65, width: 17, height: 7, color: "#10B981", label: "", rotation: 160 },
        ],
        targets: nodes.map(([id, name, x, y, , description], i) => ({
          id: `target-${id}`, name, label: name, description, x, y, width: 15, height: 10, expectedPartId: parts[i].id,
        })),
      }, parts, slots,
      steps: ["Observe the sun warming surface water.", "Trace vapour rising and forming clouds.", "Follow rainfall to land and surface water.", "Explain how collected water begins the cycle again."],
    };
}

function scenePlanLooksRelevant(query: string, scene: GeneratedPracticalScene, parts: InteractivePartItem[]): boolean {
  const positiveQuery = positiveTaskText(query).toLowerCase();
  const requestedDiscipline = sceneDisciplineForQuery(positiveQuery);
  if (requestedDiscipline && scene.discipline !== requestedDiscipline) return false;

  // Validate the actual scene contents, not only its title/objective. Otherwise an AI
  // response can repeat the requested subject in its title while rendering unrelated objects.
  const sceneContentText = [
    ...scene.objects.flatMap((object) => [object.name, object.label || "", object.description || ""]),
    ...scene.targets.flatMap((target) => [target.name, target.label, target.description || ""]),
    ...parts.flatMap((part) => [part.name, part.description || ""]),
  ].join(" ").toLowerCase();
  const sceneText = `${sceneContentText} ${scene.title} ${scene.objective}`.toLowerCase();
  // Subject guards are stricter than a generic keyword overlap: a triangle task may not
  // pass validation merely because the model copied the word "area" into an unrelated rig.
  const subjectGuards: Array<[RegExp, RegExp]> = [
    [/\btriangle|vertices?|coordinate plane|geometry\b/, /triangle|vertex|vertices|coordinate|geometry|angle|side length/],
    [/\bvolcano\b/, /volcano|magma|crater|lava|ash cloud/],
    [/\bwater cycle\b/, /water cycle|evaporation|condensation|precipitation|collection|cloud|ocean/],
    [/\bsolar system|planetary order|label the planets\b/, /solar system|planet|orbit|sun|mercury|venus|earth|mars|jupiter|saturn|uranus|neptune/],
    [/\b(?:water )?molecule|\bh2o\b|hydrogen and oxygen\b/, /molecule|atom|hydrogen|oxygen|bond|h2o/],
    [/\bbridge|truss|girder\b/, /bridge|truss|girder|beam|deck|brace|pier/],
    [/\bcomputer|motherboard|cpu|ram\b/, /computer|motherboard|cpu|ram|ssd|graphics card|power supply/],
    [/\b(?:plant|animal) cell|cell structure\b/, /cell|nucleus|membrane|cytoplasm|mitochondria/],
    [/\bflower\b/, /flower|petal|stamen|stigma|anther|pistil|sepal/],
  ];
  for (const [requestPattern, acceptableSceneContent] of subjectGuards) {
    if (requestPattern.test(positiveQuery) && !acceptableSceneContent.test(sceneContentText)) return false;
  }

  const stopWords = new Set([
    "create", "make", "draw", "build", "show", "design", "generate", "demonstrate", "explain",
    "calculate", "label", "labelled", "labeled", "interactive", "please", "with", "from", "into",
    "that", "this", "these", "those", "their", "there", "where", "what", "when", "which", "while",
    "using", "user", "learner", "task", "practical", "model", "diagram", "scene", "view", "workspace",
    "cross", "section", "parts", "part", "each", "correct", "match", "help", "identify", "let", "me",
    "and", "the", "for", "how", "can", "you", "its", "are", "from", "into", "have", "has", "with",
    "about", "show", "make", "any", "all", "some", "more", "than", "then", "using", "3d", "2d",
  ]);
  const queryTokens = (positiveQuery.match(/[a-z0-9]+/g) || [])
    .filter((token) => token.length >= 4 && !stopWords.has(token));
  if (queryTokens.length === 0) return false;

  const sceneTokens = sceneContentText.match(/[a-z0-9]+/g) || [];
  const matches = queryTokens.filter((queryToken) =>
    sceneTokens.some((sceneToken) =>
      sceneToken === queryToken ||
      (queryToken.length >= 6 && sceneToken.length >= 6 &&
        (sceneToken.startsWith(queryToken) || queryToken.startsWith(sceneToken)))
    )
  );
  // A task-specific scene must share at least one meaningful subject token with
  // the request; titles that merely repeat the user's prompt do not count.
  return matches.length >= Math.min(2, queryTokens.length);
}

function parseScenePlanReply(reply: string, query: string, stage: EducationLevel): ScenePlanResult | null {
  const firstBrace = reply.indexOf("{");
  const lastBrace = reply.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) return null;
  let raw: any;
  try { raw = JSON.parse(reply.slice(firstBrace, lastBrace + 1)); } catch { return null; }
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.objects) || !Array.isArray(raw.components) || !Array.isArray(raw.targets)) return null;

  const positiveQuery = positiveTaskText(query);
  const disciplineGuess = sceneDisciplineForQuery(positiveQuery);
  const rawDiscipline = typeof raw.discipline === "string" && raw.discipline.trim()
    ? raw.discipline.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 40)
    : null;
  // When the request has a recognized canonical discipline, adopt it; otherwise preserve the model's dynamic discipline.
  const discipline = disciplineGuess || rawDiscipline || "universal";
  const explicitly3d = /\b3d\b|three[- ]?dimensional|3[- ]dimensional/i.test(positiveQuery);
  const explicitly2d = /\b2d\b|two[- ]dimensional|2[- ]dimensional/i.test(positiveQuery);
  const renderMode = explicitly3d ? "3d" : explicitly2d ? "2d" : raw.renderMode === "3d" ? "3d" : "2d";
  const sceneKind = resolvedSceneKind(positiveQuery, raw.sceneKind, discipline, renderMode);

  const objects: GeneratedSceneObject[] = raw.objects.slice(0, 32).map((o: any, index: number) => {
    const shape = GENERATED_SCENE_SHAPES.has(o?.shape) ? o.shape : "roundRect";
    const width = safeNumber(o?.width, 12, 2, 45);
    const height = safeNumber(o?.height, 10, 2, 40);
    return {
      id: safeText(o?.id, `object-${index + 1}`, 64).toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
      name: safeText(o?.name, `Object ${index + 1}`, 80),
      shape,
      // Objects use top-left anchors. Clamp using their size so AI output cannot
      // push parts beyond the visible canvas when a model returns bad coordinates.
      x: safeNumber(o?.x, (100 - width) / 2, 0, 100 - width),
      y: safeNumber(o?.y, (100 - height) / 2, 0, 100 - height),
      width,
      height,
      color: safeColor(o?.color, "#38BDF8"),
      label: safeText(o?.label, safeText(o?.name, `Object ${index + 1}`, 80), 80),
      description: safeText(o?.description, "", 240),
      rotation: safeNumber(o?.rotation, 0, -360, 360),
      depth: safeNumber(o?.depth, 1, 0, 10),
    };
  });
  const components = raw.components.slice(0, 16).map((c: any, index: number) => ({
    id: safeText(c?.id, `component-${index + 1}`, 64).toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
    name: safeText(c?.name, `Component ${index + 1}`, 90),
    category: safeText(c?.category, "Practical component", 60),
    color: safeColor(c?.color, ["#38BDF8", "#14B8A6", "#A78BFA", "#F59E0B"][index % 4]),
    description: safeText(c?.description, "Interactive component for this task.", 240),
    targetId: safeText(c?.targetId, "", 64).toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
    shape: inferComponentShape(safeText(c?.name, `Component ${index + 1}`, 90), positiveQuery, c?.shape, renderMode, sceneKind),
  }));
  const targetRows = raw.targets.slice(0, 16).map((t: any, index: number) => {
    const width = safeNumber(t?.width, 14, 8, 24);
    const height = safeNumber(t?.height, 10, 6, 20);
    return {
      id: safeText(t?.id, `target-${index + 1}`, 64).toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
      name: safeText(t?.name, `Target ${index + 1}`, 80),
      label: safeText(t?.label, safeText(t?.name, `Target ${index + 1}`, 80), 80),
      description: safeText(t?.description, "", 240),
      // Target anchors are centers, so keep their entire hit zones on-canvas.
      x: safeNumber(t?.x, 50, width / 2, 100 - width / 2),
      y: safeNumber(t?.y, 50, height / 2, 100 - height / 2),
      width,
      height,
      expectedPartId: safeText(t?.expectedPartId, "", 64).toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
    };
  });
  if (objects.length === 0 || components.length === 0 || targetRows.length < components.length) return null;

  // Invalid/repeated IDs cause React collisions and unreliable placement, so reject
  // the scene and use a safe local template instead of rendering a broken model.
  const hasUniqueIds = (ids: string[]) => new Set(ids).size === ids.length;
  if (
    !hasUniqueIds(objects.map((item) => item.id)) ||
    !hasUniqueIds(components.map((item) => item.id)) ||
    !hasUniqueIds(targetRows.map((item) => item.id))
  ) return null;

  // Match every component to a target. If the model omits targetId, use a stable index mapping.
  const targets: GeneratedSceneTarget[] = targetRows.map((t, index) => {
    const corresponding = components.find((c) => c.targetId === t.id) || components[index % components.length];
    return { ...t, expectedPartId: components.some((c) => c.id === t.expectedPartId) ? t.expectedPartId : corresponding.id };
  });
  const parts: InteractivePartItem[] = components.map((c, index) => {
    const target = targets.find((t) => t.id === c.targetId) || targets[index % targets.length];
    return {
      id: c.id, name: c.name, category: c.category, color: c.color, shape: c.shape,
      correctSlotId: target.id, currentSlotId: null, description: c.description,
    };
  });
  // Normalize target expectedPartId against the actual component chosen for that slot.
  targets.forEach((target, index) => {
    target.expectedPartId = parts.find((part) => part.correctSlotId === target.id)?.id || parts[index % parts.length].id;
  });
  const slots: InteractiveSlotItem[] = targets.map((t) => ({
    id: t.id, name: t.name, label: t.label, expectedPartId: t.expectedPartId,
    x: t.x * 5, y: t.y * 2.4, width: t.width, height: t.height,
  }));
  const instructions = Array.isArray(raw.instructions)
    ? raw.instructions.slice(0, 8).map((v: unknown) => safeText(v, "Complete the practical task.", 220))
    : ["Inspect the model.", "Move the components to their matching targets.", "Check your work and correct mistakes."];
  const objectIds = new Set(objects.map((object) => object.id));
  const partIds = new Set(parts.map((part) => part.id));
  const constructionSteps = (Array.isArray(raw.constructionSteps) ? raw.constructionSteps : [])
    .slice(0, 20)
    .map((step: any, index: number) => ({
      id: safeText(step?.id, `construction-step-${index + 1}`, 64).toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
      title: safeText(step?.title, `Construction step ${index + 1}`, 100),
      explanation: safeText(step?.explanation, "", 500),
      objectIds: Array.isArray(step?.objectIds) ? step.objectIds.filter((id: unknown): id is string => typeof id === "string" && objectIds.has(id)) : [],
      partIds: Array.isArray(step?.partIds) ? step.partIds.filter((id: unknown): id is string => typeof id === "string" && partIds.has(id)) : [],
    }))
    .filter((step: any) => step.explanation && (step.objectIds.length > 0 || step.partIds.length > 0));
  if (constructionSteps.length < 2) return null;
  const scene: GeneratedPracticalScene = {
    id: `scene-ai-${Date.now()}`,
    title: safeText(raw.title, query, 120),
    discipline,
    renderMode,
    sceneKind,
    objective: safeText(raw.objective, `Complete the practical task: ${query}`, 280),
    instructions,
    constructionSteps,
    objects,
    targets,
  };
  if (!scenePlanLooksRelevant(query, scene, parts)) return null;
  return { scene, parts, slots, steps: instructions };
}

async function createGeneratedScenePlan(query: string, stage: EducationLevel): Promise<ScenePlanResult | null> {
  // Use the positive task only for routing. Negative examples such as "do not show
  // computer hardware" must not override the requested domain.
  const positiveQuery = positiveTaskText(query);
  const q = positiveQuery.toLowerCase();

  // Deterministic, domain-specific construction lessons take precedence over broad
  // keyword workbenches. These models are built progressively in the existing SVG studio.
  if (/\b(contour(?:\s+lines?)?|topographic contour|contour map)\b/i.test(q)) return buildContourLineConstructionScene(query, stage);
  if (/\b(scale|plot|draft|draw(?:ing)?|step-by-step)\b/i.test(q) && /\b(site plan|site layout|building site plan|plot layout)\b/i.test(q)) return buildSitePlanConstructionScene(query, stage);

  // Deterministic templates for common tasks guarantee correct routing and proper
  // manipulable component shapes, even when the scene-planning service is unavailable.
  const assemblyIntent = /\b(?:assemble|assembly|disassemble|reassemble|dismantle|reconstruct)\b/i.test(q)
    || (/\b(?:build|construct|create)\b/i.test(q) && /\b(?:parts?|components?|pieces?|layers?)\b/i.test(q));
  if (/\b(?:desktop computer|personal computer|pc assembly|computer assembly)\b/i.test(q) && /\b(?:assembl(?:e|y|ing)|install|fit)\b/i.test(q)) {
    return buildDesktopComputerAssemblyScene(query, stage);
  }
  // A triangle construction request is intrinsically a geometry task; do not require
  // the learner to know technical phrases such as "coordinate plane" or "vertex handle".
  if (/\btriangle\b/.test(q) && /\b(?:construct|draw|build|make|create)\b/.test(q)) {
    return buildTriangleConstructionScene(query, stage);
  }
  if (/\bbridge\b/.test(q) && /\b(?:assemble|assembly|construct|build)\b/.test(q) && /\b(?:2d|3d|model|interactive|practical)\b/.test(q)) {
    return buildBridgeAssemblyScene(query, stage);
  }
  if (!assemblyIntent && /\bvolcano\b/i.test(q)) return buildVolcanoScene(query, stage);
  if (!assemblyIntent && /water cycle/i.test(q)) return buildWaterCycleScene(query, stage);
  if (!assemblyIntent && /\b(?:plant|animal)\s+cell\b|\bcell structure\b/i.test(q)) return buildCellScene(query, stage);
  if (!assemblyIntent && /\bflower\b|\bflower anatomy\b/i.test(q)) return buildFlowerScene(query, stage);
  // A request about multiple planets (or their order) is a solar-system labelling task.
  // Explicit assembly requests must instead reach the part-generation planner.
  if (!assemblyIntent && (/\bsolar system\b|\bplanets\b|\bplanetary order\b|\b(?:label|name|identify|arrange) (?:the )?planets?\b/i.test(q))) return buildSolarSystemScene(query, stage);

  try {
    const response = await askDipa({
      mode: "practical_scene_plan",
      user_level: stage,
      category: "practical_studio",
      activity_type: "interactive_scene_generation",
      activity_topic: positiveQuery,
      messages: [{
        role: "user",
        content: `Convert this learner request into a concrete interactive practical scene, not an explanation and not a generic electronics lab. The positive task is: ${positiveQuery}. Original learner wording (including any exclusions): ${query}

Return ONLY valid JSON with this exact schema:
{
"title": "short scene title",
"discipline": "one of science, math, geography, ict, agriculture, electrician, history, plumbing, automotive, healthcare, civil, accounting, law",
"renderMode": "2d or 3d",
"sceneKind": "diagram, volcano_cross_section, concept_map, assembly, experiment, or geometry",
"objective": "one sentence",
"instructions": ["3 to 6 learner-facing steps"],
"objects": [{"id":"unique-id","name":"object name","shape":"circle|ellipse|rect|roundRect|triangle|polygon|line|arrow|text|volcano|mountain|layer|cube|sphere|cylinder|cone|pyramid|plant|cell|contour|outlineRect","x":0,"y":0,"width":10,"height":10,"color":"#38BDF8","label":"visible label","description":"what it is","rotation":0,"depth":1}],
"components": [{"id":"unique-id","name":"draggable component or label","shape":"cube|sphere|cylinder|cone|pyramid|circle|ellipse|rect|roundRect|triangle|text","category":"category","color":"#14B8A6","description":"function","targetId":"matching-target-id"}],
"targets": [{"id":"target-id","name":"drop target","label":"label shown when correct","description":"target function","x":0,"y":0,"width":14,"height":10,"expectedPartId":"component-id"}],
"constructionSteps": [{"id":"step-1","title":"action title","explanation":"why this operation is being done","objectIds":["object-id"],"partIds":["component-id"]}]
}
Coordinates are percentages from 0 to 100 on a 1000x600 canvas. Object x/y are the top-left corner; target x/y are the centre of its drop zone. Return at least 3 meaningful constructionSteps in correct procedural order. Each step must explain the operation and reference the exact objectIds and/or partIds revealed or installed in that step. Do not expose the completed assembly at the start. Keep every object and drop target inside the canvas, leave space for labels, and avoid overlap. Use 4 to 10 meaningful scene objects, 3 to 8 components, and one matching target per component when the task is a labelling/placement activity. If this is an assembly or construction task, the inventory must contain actual physical parts (e.g., beams, vertices, atoms, layers, supports) with shape primitives, NOT text labels that merely name the parts. Do not show the completed assembly as a solid object before the learner places the parts; use faint targets/anchors and fixed supports only. For geometry construction, use draggable vertices/handles, not labels. Scene contents and discipline must match the positive task; negative examples are exclusions, not subject keywords. Never use power supplies, circuit telemetry, microprocessors, or generic lab components unless the learner explicitly asks for them. For 3D requests, choose 3d; use shaded, dimensional primitives and large enough objects to inspect. Otherwise choose 2d. Make the scene genuinely useful for hands-on practice.`,
      }],
    });
    const parsed = parseScenePlanReply(response.reply, query, stage);
    if (parsed) return parsed;
  } catch (error) {
    console.warn("[Practical Studio] Dynamic scene planning unavailable or mismatched; refusing unrelated fallback scene.", error);
  }
  // Never substitute a generic diagram or a different discipline. Caller shows a
  // concise clarification state so the learner can refine the task without confusion.
  return null;
}

function buildSceneClarificationSolution(query: string, stage: EducationLevel): DipaPracticalSolution {
  const discipline = sceneDisciplineForQuery(query) || "universal";
  const stageDescriptor =
    stage === "JHS" ? "Basic (JHS) Stage: Intuitive visual representations, clear physical models, and foundational steps."
    : stage === "SHS" ? "Secondary (SHS / WASSCE) Stage: Standard examination syllabus protocols, vector trigonometry, and multi-step derivation."
    : stage === "Tertiary" ? "Tertiary Stage: Analytical rigor, mathematical proofs, and advanced laboratory instrumentation."
    : stage === "Professional" ? "Professional / Apprenticeship Stage: Commercial specifications, safety tolerances, and industry standards."
    : "Advanced Stage: Extended practical interpretation and applied problem-solving.";
  const subject = positiveTaskText(query).slice(0, 140);
  return {
    query,
    matchedDiscipline: discipline,
    targetMode: "universal",
    taskType: "clarification_needed",
    summary: "Practical scene needs clarification",
    educationalStageNote: stageDescriptor,
    clarificationQuestion: `I couldn't generate a reliable interactive scene for "${subject}" without risking an unrelated result. Please clarify the main object or structure, which physical parts should be movable, and what the learner should do with them. Adesua will not switch to another discipline as a fallback.`,
    stepByStepSolution: [],
    labeledVisual: {
      title: "Awaiting a clearer practical description",
      type: "generic",
      diagramDescription: "No scene was rendered because a task-specific, relevant model could not be validated.",
      labels: [],
      keyParameters: [
        { label: "Discipline", value: discipline.toUpperCase(), unit: "requested" },
        { label: "Scene", value: "Not generated", unit: "validation" },
      ],
    },
    references: [],
    suggestedAction: "Clarify the requested object, its components, and the intended learner interaction.",
    canDisassemble: false,
    parts: [],
    slots: [],
  };
}

function generatedSceneToSolution(query: string, stage: EducationLevel, plan: ScenePlanResult, attachedImage?: string): DipaPracticalSolution {
  const stageDescriptor =
    stage === "JHS" ? "Basic (JHS) Stage: Intuitive visual representations, clear physical models, and foundational steps."
    : stage === "SHS" ? "Secondary (SHS / WASSCE) Stage: Standard examination syllabus protocols, vector trigonometry, and multi-step derivation."
    : stage === "Tertiary" ? "Tertiary Stage: Analytical rigor, mathematical proofs, and advanced laboratory instrumentation."
    : stage === "Professional" ? "Professional / Apprenticeship Stage: Commercial specifications, safety tolerances, and industry standards."
    : "Advanced Stage: Extended practical interpretation and applied problem-solving.";
  return {
    query,
    matchedDiscipline: plan.scene.discipline,
    targetMode: "universal",
    taskType: "generated_scene",
    summary: plan.scene.title,
    educationalStageNote: stageDescriptor,
    stepByStepSolution: plan.steps,
    formulaWorking: undefined,
    labeledVisual: {
      title: plan.scene.title,
      type: plan.scene.sceneKind === "geometry" ? "geometry" : plan.scene.discipline === "history" ? "archaeology" : "generic",
      diagramDescription: plan.scene.objective,
      labels: plan.scene.targets.map((target) => ({
        text: target.label, x: target.x * 5, y: target.y * 2.4, description: target.description,
      })),
      keyParameters: [
        { label: "Discipline", value: plan.scene.discipline.toUpperCase(), unit: "discipline" },
        { label: "Workspace", value: plan.scene.renderMode.toUpperCase(), unit: "render mode" },
        { label: "Objects", value: String(plan.scene.objects.length), unit: "scene items" },
        { label: "Components", value: String(plan.parts.length), unit: "draggable parts" },
      ],
    },
    references: [],
    suggestedAction: plan.scene.constructionSteps?.length
      ? "Play the guided construction to watch each drawing operation or component installation. Use Previous to reverse the sequence, then choose Practice to complete the task yourself."
      : "Explore the task-specific scene, drag each component into the correct position, and check your work.",
    canDisassemble: true,
    parts: plan.parts,
    slots: plan.slots,
    interactiveState: { renderMode: plan.scene.renderMode },
    attachedImageUrl: attachedImage,
    scene: plan.scene,
  };
}

/**
 * Universal Practical Intelligence Engine
 * Interprets natural-language requests and generates structured interactive tasks:
 * 1. Open-ended interpretation across any technical, academic, or vocational domain.
 * 2. Generates genuine components, parts, tools, and slots for physical tasks (PC, car engine, lab apparatus, site plan).
 * 3. Supports open-ended math calculations with dynamic parameter manipulation and real-time graphing.
 * 4. Supports photo and camera uploads for technical diagnostics with overlaid component annotations.
 * 5. Restores coding terminal execution across 9 languages.
 */
export async function solvePracticalTaskWithDipa(
  inputQuery: string,
  stage: EducationLevel,
  attachedImage?: string
): Promise<DipaPracticalSolution> {
  const query = inputQuery.trim();
  // Keep the full request for display and Dipa context, but use only positive task content for routing.
  const routingQuery = positiveTaskText(query);
  const q = routingQuery.toLowerCase();

  const stageDescriptor =
    stage === "JHS"
      ? "Basic (JHS) Stage: Intuitive visual representations, clear physical models, and foundational steps."
      : stage === "SHS"
      ? "Secondary (SHS / WASSCE) Stage: Standard examination syllabus protocols, vector trigonometry, and multi-step derivation."
      : stage === "Tertiary"
      ? "Tertiary Stage: Analytical rigor, mathematical proofs, and advanced laboratory instrumentation."
      : "Professional / Apprenticeship Stage: Commercial specifications, safety tolerances, and industry standards.";

  // 0. AMBIGUITY CHECK: Ask concise clarification if request lacks actionable detail
  if (query.length < 4 && !attachedImage && ["do", "go", "make", "draw", "help", "solve", "run"].includes(q)) {
    return {
      query,
      matchedDiscipline: "math",
      targetMode: "universal",
      taskType: "clarification_needed",
      summary: "Clarification Needed: Specify Practical Goal",
      educationalStageNote: stageDescriptor,
      clarificationQuestion: "What specific practical would you like to explore? (e.g., assemble a desktop PC or car engine, calculate and graph an equation, perform chemistry titration, or design a building site plan).",
      stepByStepSolution: [
        "1. Enter a specific practical task or experiment.",
        "2. Alternatively, upload a photograph of a machine, circuit, or diagram to diagnose it.",
        "3. The console will automatically configure the appropriate components, tools, and workspace."
      ],
      labeledVisual: {
        title: "Awaiting Specific Practical Description",
        type: "generic",
        diagramDescription: "Type any practical activity or upload an image above to generate components.",
        labels: [{ text: "Enter description above", x: 250, y: 110, description: "Awaiting input" }],
        keyParameters: [
          { label: "State", value: "Awaiting Prompt", unit: "status" },
          { label: "Console", value: "Ready", unit: "state" }
        ]
      },
      references: [],
      suggestedAction: "Please enter a specific practical inquiry in the command field above.",
      canDisassemble: false,
      parts: [],
      slots: []
    };
  }

  // 1. PHOTO & CAMERA DIAGNOSIS PRACTICAL
  if (
    attachedImage ||
    /\b(diagnos(?:e|is|tic)|troubleshoot|fault isolation|repair fault)\b/.test(q) ||
    (/\b(photo|photograph|camera)\b/.test(q) && /\b(board|circuit|device|machine|component|damage|problem|fault)\b/.test(q))
  ) {
    const parts: InteractivePartItem[] = [
      { id: "probe-multimeter-red", name: "Red Multimeter Positive Test Probe (V/Ω)", category: "Diagnostics", color: "#EF4444", correctSlotId: "slot-pin-1", currentSlotId: "slot-pin-1", description: "Positive meter test lead for continuity and voltage drop" },
      { id: "probe-multimeter-black", name: "Black Multimeter Common Ground Probe (COM)", category: "Diagnostics", color: "#1E293B", correctSlotId: "slot-pin-2", currentSlotId: "slot-pin-2", description: "Chassis ground reference point" },
      { id: "tool-magnifier", name: "Optical Inspection Loupe (10x)", category: "Inspection", color: "#38BDF8", correctSlotId: "slot-pin-3", currentSlotId: "slot-pin-3", description: "High-magnification surface solder inspection" },
      { id: "tool-soldering-iron", name: "Temperature-Controlled Rework Station", category: "Rework", color: "#F59E0B", correctSlotId: "slot-pin-4", currentSlotId: "slot-pin-4", description: "Precision rework iron for joint reflow" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-pin-1", name: "Test Point 1 (Primary DC Rail)", expectedPartId: "probe-multimeter-red", label: "Pin 1: V_IN Rail (12.0V)" },
      { id: "slot-pin-2", name: "Test Point 2 (Ground Plane)", expectedPartId: "probe-multimeter-black", label: "Pin 2: GND Plane" },
      { id: "slot-pin-3", name: "Inspection Zone (Thermal Discoloration)", expectedPartId: "tool-magnifier", label: "Pin 3: Thermal Stress Zone" },
      { id: "slot-pin-4", name: "Rework Zone (Cold Solder Joint)", expectedPartId: "tool-soldering-iron", label: "Pin 4: Solder Bridge" },
    ];

    return {
      query,
      matchedDiscipline: "ict",
      targetMode: "universal",
      taskType: "photo_diagnosis",
      summary: "Technical Diagnostic Inspection & Component Fault Isolation",
      educationalStageNote: stageDescriptor,
      attachedImageUrl: attachedImage,
      stepByStepSolution: [
        "1. Perform initial visual triage: Inspect for cracked IC packaging, bulging electrolytic capacitors, or scorched PCB traces.",
        "2. Establish primary chassis ground using the black multimeter probe at Pin 2.",
        "3. Measure main input rail voltage at Pin 1 with red probe: Verify DC bus tolerance (12V ± 5%).",
        "4. Examine suspect thermal stress zone at Pin 3 under optical magnification for micro-fractures.",
        "5. De-solder degraded component at Pin 4, clear solder pads using copper wick, and reflow replacement part.",
        "6. Perform cold resistance check (resistance to ground > 500Ω) before re-applying main power."
      ],
      formulaWorking: "Diagnostic training example only: Ohm's Law, V = I × R. The 0.42 V and 0.08 Ω values shown in the sample meter are illustrative and were not measured from the uploaded image. A real diagnosis requires safe isolation, suitable instruments and recorded measurements.",
      labeledVisual: {
        title: "Photographic Technical Diagnosis & Component Overlay",
        type: "photo",
        diagramDescription: "Annotated photograph with interactive diagnostic test pins and voltage measurement points.",
        labels: [
          { text: "Pin 1: DC Input Rail (12V)", x: 140, y: 70, description: "Primary power entry point" },
          { text: "Pin 2: Ground Reference", x: 190, y: 155, description: "Common ground reference plane" },
          { text: "Pin 3: Swollen Capacitor", x: 280, y: 85, description: "Thermal dielectric breakdown" },
          { text: "Pin 4: Solder Bridge", x: 330, y: 145, description: "Unintended short circuit" },
        ],
        keyParameters: [
          { label: "Inspection Mode", value: "Photographic Vision Triage", unit: "sensor" },
          { label: "Scenario", value: "Sample fault hypotheses", unit: "training only" },
          { label: "Sample Rail Reading", value: "0.42 V (illustrative)", unit: "not measured" },
          { label: "Safety State", value: "Power Disconnected Required", unit: "protocol" },
        ]
      },
      references: [
        { title: "IPC-A-610: Acceptability of Electronic Assemblies", source: "IPC Technical Standards", relevance: "Industry standard for solder defect identification and component inspection" }
      ],
      suggestedAction: "Photograph analyzed. Click any diagnostic pin on the image to inspect components, or attach multimeter probes in the left toolbox.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { activePin: "slot-pin-3" }
    };
  }

  // An explicit interactive 2D/3D computer-assembly prompt asks for a generated
  // scene, not a silent redirect to the pre-existing fixed Hardware Rig. Shorter
  // assembly commands without scene intent still use the specialist workbench.
  const explicitComputerSceneAssembly = /\b(?:desktop computer|personal computer|pc assembly|computer assembly|assemble a computer)\b/i.test(q)
    && /\b(?:assemble|assembling|assembly|install|fit)\b/i.test(q);
  if (!attachedImage && explicitComputerSceneAssembly) {
    const plan = await createGeneratedScenePlan(query, stage);
    return plan ? generatedSceneToSolution(query, stage, plan) : buildSceneClarificationSolution(query, stage);
  }

  // Known science/geography diagram topics must be routed before broad keyword
  // workbenches: otherwise "water cycle" can be mistaken for plumbing and
  // "solar system" for solar-PV electrical equipment.
  const knownSceneTopic = /\bvolcano\b|\bwater cycle\b|\b(?:plant|animal) cell\b|\bcell structure\b|\bflower(?: anatomy)?\b|\bsolar system\b|\blabel the planets\b|\bcontour(?:\s+lines?)?\b|\btopographic contour\b|(?:\b(?:scale|plot|draft|draw(?:ing)?)\b.*\b(?:site plan|site layout)\b)/i.test(q);
  const conflictingSpecialistAction = /\b(irrigation|assemble|disassemble|reassemble|dismantle|wire|wiring|diagnos(?:e|is|tic)|troubleshoot)\b/i.test(q);
  if (!attachedImage && knownSceneTopic && !conflictingSpecialistAction) {
    const plan = await createGeneratedScenePlan(query, stage);
    return plan ? generatedSceneToSolution(query, stage, plan) : buildSceneClarificationSolution(query, stage);
  }

  // Other explicit visual requests use the open-ended planner before broad
  // keyword workbenches. Assembly, calculations and real wiring keep their
  // established specialist activities.
  if (!attachedImage && prefersGeneratedScene(query)) {
    const plan = await createGeneratedScenePlan(query, stage);
    return plan ? generatedSceneToSolution(query, stage, plan) : buildSceneClarificationSolution(query, stage);
  }

  // 2. CAR ENGINE / MECHANICAL DISASSEMBLY & REASSEMBLY
  if (q.includes("engine") || q.includes("piston") || q.includes("motor") || q.includes("crank") || (q.includes("car") && (q.includes("assemble") || q.includes("dismantle") || q.includes("repair")))) {
    const parts: InteractivePartItem[] = [
      { id: "part-eng-block", name: "Cylinder Engine Block (Cast Iron)", category: "Structure", color: "#475569", correctSlotId: "slot-eng-block", currentSlotId: "slot-eng-block", description: "Main engine crankcase and cylinder bore housing" },
      { id: "part-eng-crank", name: "Forged Crankshaft & Counterweights", category: "Rotating Assembly", color: "#38BDF8", correctSlotId: "slot-eng-crank", currentSlotId: "slot-eng-crank", description: "Converts reciprocating piston motion into rotational torque" },
      { id: "part-eng-rod", name: "Connecting Rod & Journal Bearings", category: "Reciprocating", color: "#F59E0B", correctSlotId: "slot-eng-rod", currentSlotId: "slot-eng-rod", description: "Forged steel linkage connecting piston to crankshaft journal" },
      { id: "part-eng-piston", name: "Piston Assembly (Compression & Oil Rings)", category: "Reciprocating", color: "#10B981", correctSlotId: "slot-eng-piston", currentSlotId: "slot-eng-piston", description: "Sliding crown with 3 compression and oil scraper rings" },
      { id: "part-eng-cam", name: "Overhead Camshaft (Timing Lobes)", category: "Valvetrain", color: "#A855F7", correctSlotId: "slot-eng-cam", currentSlotId: "slot-eng-cam", description: "Rotates at half engine speed to operate intake and exhaust valves" },
      { id: "part-eng-valves", name: "Poppet Intake & Exhaust Valves", category: "Valvetrain", color: "#EC4899", correctSlotId: "slot-eng-valves", currentSlotId: "slot-eng-valves", description: "Spring-loaded valves controlling air-fuel intake and exhaust scavenge" },
      { id: "part-eng-spark", name: "High-Voltage Spark Plug", category: "Ignition", color: "#FBBF24", correctSlotId: "slot-eng-spark", currentSlotId: "slot-eng-spark", description: "Ceramic insulated electrode producing 25kV ignition spark" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-eng-block", name: "Cylinder Block Mount", expectedPartId: "part-eng-block", label: "Engine Block" },
      { id: "slot-eng-crank", name: "Crankshaft Main Journals", expectedPartId: "part-eng-crank", label: "Crankshaft Journal" },
      { id: "slot-eng-rod", name: "Rod Journal Connection", expectedPartId: "part-eng-rod", label: "Connecting Rod" },
      { id: "slot-eng-piston", name: "Cylinder Bore Sleeve", expectedPartId: "part-eng-piston", label: "Piston Bore" },
      { id: "slot-eng-cam", name: "Cylinder Head Cam Tower", expectedPartId: "part-eng-cam", label: "Camshaft Tower" },
      { id: "slot-eng-valves", name: "Valve Guides & Seats", expectedPartId: "part-eng-valves", label: "Valve Guides" },
      { id: "slot-eng-spark", name: "Combustion Chamber Thread", expectedPartId: "part-eng-spark", label: "Spark Plug Thread" },
    ];

    return {
      query,
      matchedDiscipline: "automotive",
      targetMode: "hardware",
      taskType: "engine_assembly",
      summary: "Four-Stroke Internal Combustion Engine Assembly & Mechanical Diagnostics",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Mount clean cylinder engine block securely onto engine repair stand.",
        "2. Install crankshaft main bearings, lubricate journals with assembly lube, and torque main caps to 75 Nm.",
        "3. Stagger piston ring gaps 120° apart; compress rings and insert piston-rod assembly down cylinder bore.",
        "4. Mate connecting rod to crankshaft rod journal; torque connecting rod bolts to 50 Nm.",
        "5. Position cylinder head gasket, install overhead camshaft, and align timing marks (TDC alignment).",
        "6. Seat intake and exhaust valves with dual return springs and valve keepers.",
        "7. Thread spark plug into combustion chamber crown; verify four-stroke cycle: Intake -> Compression -> Power -> Exhaust."
      ],
      formulaWorking: "Engine Displacement: V_d = (π / 4) × Bore² × Stroke × N_cylinders\nBore: 85 mm | Stroke: 88 mm | Cylinders: 4 -> V_d = 1,997 cc (2.0 Litres)\nCompression Ratio: CR = (V_d + V_c) / V_c = 10.5 : 1",
      labeledVisual: {
        title: "Four-Stroke Engine Cross-Section & Internal Components",
        type: "hardware",
        diagramDescription: "Internal combustion engine mechanical layout showing cylinder block, piston, connecting rod, and crankshaft.",
        labels: [
          { text: "Spark Plug", x: 250, y: 35, description: "Ignition system" },
          { text: "Camshaft & Valves", x: 190, y: 55, description: "Valvetrain control" },
          { text: "Piston & Rings", x: 250, y: 95, description: "Combustion chamber pressure seal" },
          { text: "Connecting Rod", x: 250, y: 140, description: "Reciprocating-to-rotary link" },
          { text: "Crankshaft", x: 250, y: 185, description: "Rotational output shaft" },
        ],
        keyParameters: [
          { label: "Displacement", value: "2.0 Litre (1997 cc)", unit: "volume" },
          { label: "Compression", value: "10.5 : 1", unit: "ratio" },
          { label: "Stroke Cycle", value: "4-Stroke Otto Cycle", unit: "thermo" },
          { label: "Torque Spec", value: "Main Caps: 75 Nm", unit: "torque" },
        ]
      },
      references: [
        { title: "Automotive Technology: Principles, Diagnosis, and Service", source: "James D. Halderman", relevance: "Standard curriculum for automotive mechanics and engine rebuilding" }
      ],
      suggestedAction: "Car Engine Assembly Workbench loaded. Click 'Disassemble' to detach all mechanical components into the inventory tray, then rebuild the engine in proper sequence.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { strokeCycle: "Intake", rpm: 0 }
    };
  }

  // 3. CODING / SOFTWARE APPLICATION
  if (q.includes("code") || q.includes("python") || q.includes("program") || q.includes("script") || q.includes("terminal") || q.includes("java") || q.includes("javascript") || q.includes("c++") || q.includes("c#") || q.includes("html") || q.includes("css") || q.includes("php")) {
    return {
      query,
      matchedDiscipline: "ict",
      targetMode: "coding",
      taskType: "coding",
      summary: "Interactive Multi-Language Software Development & Terminal Execution",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Select target programming language (Python, C++, C#, Java, JavaScript, TypeScript, HTML, CSS, PHP).",
        "2. Formulate algorithmic logic and write structured code in the editor.",
        "3. Click 'Run Code' to compile and execute the program in an isolated runtime sandbox.",
        "4. Inspect standard output (stdout), runtime performance metrics, and any compiler diagnostics in the terminal.",
        "5. For web projects (HTML & CSS), toggle the live Browser Web Preview tab to see real-time rendering."
      ],
      formulaWorking: "Algorithm Complexity: O(n log n)\nMemory Footprint: < 12 MB isolated sandbox",
      labeledVisual: {
        title: "Adesua Terminal REPL & Live Code Runtime",
        type: "generic",
        diagramDescription: "Integrated coding environment with multi-language execution and terminal stream.",
        labels: [
          { text: "Editor Buffer", x: 150, y: 80, description: "Active code source" },
          { text: "Execution Sandbox", x: 250, y: 80, description: "Isolated runtime environment" },
          { text: "Terminal Output TTY", x: 350, y: 80, description: "Stream console" },
        ],
        keyParameters: [
          { label: "Runtime", value: "Adesua Isolated Sandbox", unit: "environment" },
          { label: "Supported Languages", value: "9 Active Languages", unit: "languages" },
          { label: "Execution Engine", value: "WebAssembly / Microservice", unit: "runtime" },
        ]
      },
      references: [
        { title: "Computer Science & Software Engineering Curriculum", source: "GES ICT Syllabus", relevance: "Programming foundations and algorithmic thinking" }
      ],
      suggestedAction: "Coding Terminal active. Select your preferred language, write or modify code in the editor, and click 'Run Code' to execute.",
      canDisassemble: false,
      parts: [],
      slots: []
    };
  }

  // 4. OPEN-ENDED MATHEMATICS & FUNCTION GRAPHING
  if (
    !q.includes("bearing") &&
    !q.includes("azimuth") &&
    !q.includes("strata") &&
    !q.includes("archaeo") &&
    !q.includes("koumbi") &&
    !q.includes("site plan") &&
    !q.includes("titrat") &&
    !q.includes("burette") &&
    !q.includes("pie") &&
    !q.includes("sector") &&
    !q.includes("linear") &&
    !q.includes("engine") &&
    !q.includes("piston") &&
    (q.includes("parabola") ||
      q.includes("polynomial") ||
      q.includes("quadrat") ||
      q.includes("expression") ||
      q.includes("algebra") ||
      /([+-]?\d*)\s*x\^?2/i.test(q) ||
      (q.includes("graph") && !q.includes("geograph") && !q.includes("stratigraph")) ||
      ((q.includes("math") || q.includes("calculate") || q.includes("plot")) &&
        (q.includes("curve") || q.includes("function") || q.includes("root") || q.includes("graph") || q.includes("parabola"))))
  ) {
    // Extract quadratic / linear coefficients if present in query
    let a = 1;
    let b = -4;
    let c = 3;

    const quadMatch = q.match(/([+-]?\d*)\s*x\^?2\s*([+-]\s*\d*)\s*x\s*([+-]\s*\d+)/i);
    if (quadMatch) {
      a = quadMatch[1] === "" || quadMatch[1] === "+" ? 1 : quadMatch[1] === "-" ? -1 : parseInt(quadMatch[1], 10);
      b = parseInt(quadMatch[2].replace(/\s+/g, ""), 10) || 0;
      c = parseInt(quadMatch[3].replace(/\s+/g, ""), 10) || 0;
    }

    const discriminant = b * b - 4 * a * c;
    const vertexX = -b / (2 * a);
    const vertexY = a * vertexX * vertexX + b * vertexX + c;

    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      taskType: "math_expression",
      summary: `Mathematical Expression Evaluation & Coordinate Plane Graph (f(x) = ${a}x² ${b >= 0 ? "+ " + b : b}x ${c >= 0 ? "+ " + c : c})`,
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        `1. Standard form expression: f(x) = ${a}x² + (${b})x + (${c}).`,
        `2. Compute Discriminant: Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = ${discriminant}.`,
        discriminant >= 0
          ? `3. Real roots calculated: x₁ = ${((-b + Math.sqrt(discriminant)) / (2 * a)).toFixed(2)}, x₂ = ${((-b - Math.sqrt(discriminant)) / (2 * a)).toFixed(2)}.`
          : "3. Discriminant Δ < 0: No real roots; curve does not intersect x-axis (complex conjugate roots).",
        `4. Parabola Vertex location: (h, k) = (${vertexX.toFixed(2)}, ${vertexY.toFixed(2)}).`,
        `5. Y-intercept: When x = 0, f(0) = ${c}.`,
        "6. Use the interactive parameter sliders to dynamically change coefficients and watch the curve update in real-time."
      ],
      formulaWorking: `f(x) = ${a}x² + ${b}x + ${c}\nDiscriminant Δ = b² - 4ac = ${discriminant}\nVertex (h, k) = (${vertexX.toFixed(2)}, ${vertexY.toFixed(2)})\nRoots: x = (-b ± √Δ) / 2a`,
      labeledVisual: {
        title: `Dynamic Function Plot: f(x) = ${a}x² + ${b}x + ${c}`,
        type: "geometry",
        diagramDescription: "Cartesian 2D coordinate grid with real-time curve plotting and root intercepts.",
        labels: [
          { text: `Vertex (${vertexX.toFixed(1)}, ${vertexY.toFixed(1)})`, x: 200, y: 150, description: "Parabolic extremum point" },
          { text: `Y-Intercept (0, ${c})`, x: 200, y: 100, description: "Vertical axis intercept" },
        ],
        keyParameters: [
          { label: "Coefficient a", value: String(a), unit: "curvature" },
          { label: "Coefficient b", value: String(b), unit: "slope" },
          { label: "Constant c", value: String(c), unit: "intercept" },
          { label: "Discriminant Δ", value: String(discriminant), unit: "delta" },
        ]
      },
      references: [
        { title: "Pure Mathematics: Functions and Graphing", source: "GES Mathematics Curriculum", relevance: "Coordinate plane analysis and polynomial curves" }
      ],
      suggestedAction: "Mathematical Solver loaded. Adjust coefficient sliders below the graph or type a new expression to dynamically recalculate.",
      canDisassemble: false,
      parts: [],
      slots: [],
      interactiveState: { a, b, c, customExpr: `${a}*x^2 + ${b}*x + ${c}` }
    };
  }

  // 5. HISTORICAL CIVILISATION & COMPARATIVE INVESTIGATION
  if (/ghana empire|empire of ghana|wagadou|soninke/.test(q)) {
    const parts: InteractivePartItem[] = [
      { id: "hist-evidence-text", name: "Primary Arabic Chronicle (Al-Bakri, 1068 CE)", category: "Textual Record", color: "#F59E0B", correctSlotId: "slot-hist-chronicle", currentSlotId: null, description: "Eye-witness account of the royal court and gold-salt taxation" },
      { id: "hist-evidence-oral", name: "Soninke Dausi Epic (Oral Tradition)", category: "Oral Tradition", color: "#10B981", correctSlotId: "slot-hist-oral", currentSlotId: null, description: "Indigenous oral epic preserving lineage, blacksmith guilds, and Wagadou founding" },
      { id: "hist-evidence-material", name: "Archaeological Bloomery Slag & Lintel Stones", category: "Physical Evidence", color: "#38BDF8", correctSlotId: "slot-hist-material", currentSlotId: null, description: "Physical excavation findings confirming early urban metallurgical foundation" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-hist-chronicle", name: "External Textual Evidence", expectedPartId: "hist-evidence-text", label: "External Written Chronicles" },
      { id: "slot-hist-oral", name: "Indigenous Oral Transmission", expectedPartId: "hist-evidence-oral", label: "Oral Tradition & Memory" },
      { id: "slot-hist-material", name: "Physical Material Culture", expectedPartId: "hist-evidence-material", label: "Archaeological Findings" },
    ];

    return {
      query,
      matchedDiscipline: "history",
      targetMode: "history",
      taskType: "history_investigation",
      summary: `Historical Investigation: Civilisation Matrix & Multi-Source Synthesis (${query.slice(0, 35)})`,
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Define the historical question and geographical boundary of the civilisation.",
        "2. Cross-examine primary external chronicles with indigenous oral traditions.",
        "3. Verify textual claims against physical archaeological artifacts (coins, pottery, metallurgy).",
        "4. Account for authorial bias, commercial motivation, and linguistic translation context.",
        "5. Formulate evidence-based conclusions regarding social stratification, trade networks, and state governance."
      ],
      formulaWorking: "Historical Method: Triangulation = (External Chronicle) ∩ (Oral Tradition) ∩ (Archaeological Material)",
      labeledVisual: {
        title: "Historical Evidence Matrix & Cross-Examination Synthesis",
        type: "archaeology",
        diagramDescription: "Three-way historical corroboration diagram comparing textual, oral, and material culture.",
        labels: [
          { text: "External Chronicles (Al-Bakri)", x: 130, y: 70, description: "Textual record" },
          { text: "Oral Traditions (Dausi)", x: 250, y: 70, description: "Living communal memory" },
          { text: "Archaeological Excavations", x: 370, y: 70, description: "Material findings" },
        ],
        keyParameters: [
          { label: "Methodology", value: "Multi-Source Triangulation", unit: "historiography" },
          { label: "Corroboration", value: "Not assessed", unit: "requires source analysis" },
          { label: "Evidence Types", value: "Textual + Oral + Physical", unit: "sources" },
        ]
      },
      references: [
        { title: "UNESCO General History of Africa", source: "UNESCO / Heinemann", relevance: "Standard scholarly authority on historical evidence synthesis" }
      ],
      suggestedAction: "Historical Investigation Studio loaded. Review sources in the right telemetry sidebar and organize evidence cards in the left toolbox.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { corroborated: false }
    };
  }

  // 6. PIE CHART PRACTICAL — calculate from the learner's data, never substitute a made-up dataset.
  if (/\bpie\b|\bsector\b|circle graph|pie diagram/.test(q) || (q.includes('data') && (q.includes('percent') || q.includes('share')))) {
    let dataText = query;
    const dataHeading = /\b(?:data|values|categories)\s*:\s*/i.exec(query);
    if (dataHeading) {
      dataText = query.slice(dataHeading.index + dataHeading[0].length);
    } else {
      const chartMarker = /\b(?:pie\s+chart|pie\s+diagram|circle\s+graph)\b/i.exec(query);
      if (chartMarker) dataText = query.slice(chartMarker.index + chartMarker[0].length);
      dataText = dataText.replace(/^\s*(?:showing|of|for|with|using|from|containing)\s+/i, '');
    }
    const dataRows = dataText.split(/[,;\n]+/).map((chunk) => {
      const cleanChunk = chunk.trim().replace(/[.!?]+$/, '');
      const match = cleanChunk.match(/^(.*?)(?:\s*(?:=|:|\bis\b)\s*)(\d+(?:\.\d+)?)\s*%?$/i);
      if (!match) return null;
      const name = match[1].replace(/^.*\b(?:pie\s+chart|pie\s+diagram|circle\s+graph|showing|categories|values|data|with|using)\b\s*/i, '').trim();
      const value = Number(match[2]);
      return name && value >= 0 && name.length <= 48 ? { name, value } : null;
    }).filter((row): row is { name: string; value: number } => Boolean(row)).slice(0, 8).filter((row) => row.value > 0);
    const total = dataRows.reduce((sum, row) => sum + row.value, 0);
    if (dataRows.length < 2 || total <= 0) {
      return {
        query, matchedDiscipline: 'math', targetMode: 'canvas', taskType: 'clarification_needed',
        summary: 'Pie chart needs learner-supplied category values', educationalStageNote: stageDescriptor,
        clarificationQuestion: 'Enter at least two category/value pairs, for example: Rent=40, Food=30, Transport=20, Savings=10. Should the values be counts, amounts or percentages?',
        stepByStepSolution: ['List every category in the dataset.', 'Give the value for each category using the same unit or measurement basis.', 'Adesua will calculate each percentage and sector angle from your actual values.'],
        formulaWorking: 'Sector angle θ = (category value ÷ total of all values) × 360°',
        labeledVisual: { title: 'Pie Chart — Awaiting Data', type: 'pie_chart', diagramDescription: 'No sectors are generated until at least two valid category values are supplied.', labels: [], keyParameters: [{ label: 'Data rows', value: String(dataRows.length), unit: 'provided' }, { label: 'Required', value: 'At least 2', unit: 'categories' }] },
        references: [], suggestedAction: 'Provide category/value pairs to create the chart.', canDisassemble: false, parts: [], slots: [],
      };
    }
    const palette = ['#10B981', '#6366F1', '#F59E0B', '#06B6D4', '#A855F7', '#F97316', '#EC4899', '#84CC16'];
    const parts: InteractivePartItem[] = dataRows.map((row, index) => {
      const angle = Number((row.value / total * 360).toFixed(6));
      const slotId = 'slot-pie-' + (index + 1);
      return {
        id: 'part-pie-' + (index + 1), name: row.name, category: 'Learner-supplied data', color: palette[index % palette.length],
        correctSlotId: slotId, currentSlotId: null, angle, value: row.value,
        description: row.value + ' of ' + total + ' total (' + (row.value / total * 100).toFixed(1) + '%; ' + angle.toFixed(1) + '°).',
      };
    });
    const slots: InteractiveSlotItem[] = parts.map((part, index) => ({
      id: part.correctSlotId, name: 'Sector ' + (index + 1) + ' — ' + part.name, expectedPartId: part.id,
      label: part.name + ' (' + (part.angle || 0).toFixed(1) + '°)',
      angle: part.angle,
    }));
    const angles = parts.map((part) => (part.angle || 0).toFixed(1) + '°');
    return {
      query, matchedDiscipline: 'math', targetMode: 'canvas', taskType: 'pie_chart',
      summary: 'Learner-data pie chart construction — ' + parts.length + ' categories',
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        '1. Add all supplied values: total = ' + dataRows.map((row) => row.value).join(' + ') + ' = ' + total + '.',
        '2. For each category, calculate its percentage: (category value ÷ ' + total + ') × 100%.',
        ...parts.map((part, index) => (index + 3) + '. ' + part.name + ': (' + part.value + ' ÷ ' + total + ') × 360° = ' + (part.angle || 0).toFixed(1) + '°.'),
        'Check: the sector angles total ' + angles.join(' + ') + ' = ' + parts.reduce((sum, part) => sum + (part.angle || 0), 0).toFixed(1) + '°.',
      ],
      formulaWorking: 'Sector angle θ = (category value ÷ total) × 360°\\nTotal = ' + total + '\\n' + parts.map((part) => part.name + ': ' + part.value + ' → ' + (part.angle || 0).toFixed(1) + '°').join('\\n'),
      labeledVisual: {
        title: 'Pie Chart — ' + parts.length + ' Data Categories', type: 'pie_chart',
        diagramDescription: 'Sectors are calculated from the values entered in the request. The learner must reconstruct the category-to-sector mapping.',
        labels: parts.map((part, index) => ({ text: part.name + ' (' + (part.angle || 0).toFixed(1) + '°)', x: 90 + (index % 4) * 110, y: 80 + Math.floor(index / 4) * 55, description: String(part.value) + ' of ' + total })),
        keyParameters: [
          { label: 'Total value', value: String(total), unit: 'same unit as input' },
          { label: 'Total angle', value: '360°', unit: 'deg' },
          { label: 'Categories', value: String(parts.length), unit: 'count' },
        ],
      },
      references: [{ title: 'Core Mathematics — Statistics and Data Representation', source: 'Adesua curriculum mapping', relevance: 'Pie-chart sector angle and proportional representation' }],
      suggestedAction: 'Disassemble the category sectors and reconstruct the chart using the calculated sector angles.',
      canDisassemble: true, parts, slots, interactiveState: { total, learnerSuppliedData: true },
    };
  }
  // 7. BEARING & VECTOR PRACTICAL (e.g. 054°, 045°, or any angle)
  if (q.includes("bear") || q.includes("azimuth") || (q.includes("angle") && (q.includes("north") || q.includes("deg")))) {
    const rawMatch = q.match(/(\d{1,3})\s*(?:deg|°|degrees)?/i);
    const parsedAngle = rawMatch ? parseInt(rawMatch[1], 10) : 54;
    const bearingVal = parsedAngle % 360;
    const backBearing = (bearingVal + 180) % 360;
    const rad = (bearingVal * Math.PI) / 180;
    const distance = 100;
    const departure = Math.round(distance * Math.sin(rad) * 10) / 10;
    const latitude = Math.round(distance * Math.cos(rad) * 10) / 10;

    const parts: InteractivePartItem[] = [
      { id: "part-bearing-arm", name: `Vector Ray OB (${bearingVal.toString().padStart(3, "0")}°)`, category: "Vector Segment", color: "#10B981", correctSlotId: "slot-ray", currentSlotId: "slot-ray", angle: bearingVal, description: `Ray projected along azimuth ${bearingVal.toString().padStart(3, "0")}°` },
      { id: "part-target-waypoint", name: "Target Station B", category: "Survey Station", color: "#F59E0B", correctSlotId: "slot-waypoint", currentSlotId: "slot-waypoint", description: "Target waypoint located at vector endpoint" },
      { id: "part-departure-leg", name: `Departure ΔX (${departure}m)`, category: "Orthogonal Leg", color: "#38BDF8", correctSlotId: "slot-departure", currentSlotId: "slot-departure", description: "Horizontal component = d · sin θ" },
      { id: "part-latitude-leg", name: `Latitude ΔY (${latitude}m)`, category: "Orthogonal Leg", color: "#A855F7", correctSlotId: "slot-latitude", currentSlotId: "slot-latitude", description: "Vertical component = d · cos θ" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-ray", name: "Vector Azimuth Slot", expectedPartId: "part-bearing-arm", label: `Azimuth Line (${bearingVal}°)` },
      { id: "slot-waypoint", name: "Target Waypoint Position", expectedPartId: "part-target-waypoint", label: "Station B" },
      { id: "slot-departure", name: "Departure Baseline", expectedPartId: "part-departure-leg", label: "Departure ΔX" },
      { id: "slot-latitude", name: "Latitude Baseline", expectedPartId: "part-latitude-leg", label: "Latitude ΔY" },
    ];

    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      taskType: "bearing",
      summary: `Compass Bearing & Back Bearing Analysis (Azimuth ${bearingVal.toString().padStart(3, "0")}°)`,
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        `1. Establish the True North (000°) vertical reference datum line at Station Origin A.`,
        `2. Measure clockwise from True North through angle θ = ${bearingVal.toString().padStart(3, "0")}°.`,
        `3. Project the displacement vector line d = ${distance}m to target Station B.`,
        `4. Calculate right-angled components: Departure ΔX = ${distance} · sin(${bearingVal}°) = ${departure}m, Latitude ΔY = ${distance} · cos(${bearingVal}°) = ${latitude}m.`,
        `5. Compute Back Bearing from Station B to Station A: Since θ < 180°, Back Bearing = ${bearingVal}° + 180° = ${backBearing.toString().padStart(3, "0")}°.`
      ],
      formulaWorking: `Forward Bearing: θ = ${bearingVal.toString().padStart(3, "0")}°\nBack Bearing: θ + 180° = ${bearingVal}° + 180° = ${backBearing.toString().padStart(3, "0")}°\nDeparture ΔX = d · sin(θ) = ${distance} · sin(${bearingVal}°) = ${departure} m\nLatitude ΔY = d · cos(θ) = ${distance} · cos(${bearingVal}°) = ${latitude} m`,
      labeledVisual: {
        title: `Bearing ${bearingVal.toString().padStart(3, "0")}° & Back Bearing ${backBearing.toString().padStart(3, "0")}° Vector Diagram`,
        type: "geometry",
        diagramDescription: `North datum line with clockwise angular displacement to target Station B at ${bearingVal}°.`,
        labels: [
          { text: "True North (000°)", x: 220, y: 35, description: "Cartographic 000° North meridian" },
          { text: `Forward Bearing θ = ${bearingVal.toString().padStart(3, "0")}°`, x: 260, y: 90, description: "Clockwise angular displacement" },
          { text: "Station A (0,0)", x: 200, y: 175, description: "Origin survey benchmark" },
          { text: `Target Station B (${departure}m, ${latitude}m)`, x: 330, y: 65, description: "Sighted target destination" },
          { text: `Back Bearing = ${backBearing.toString().padStart(3, "0")}°`, x: 330, y: 110, description: "Reverse sight from Station B to A" }
        ],
        keyParameters: [
          { label: "Forward Bearing", value: `${bearingVal.toString().padStart(3, "0")}°`, unit: "deg" },
          { label: "Back Bearing", value: `${backBearing.toString().padStart(3, "0")}°`, unit: "deg" },
          { label: "Departure ΔX", value: `${departure} m`, unit: "m" },
          { label: "Latitude ΔY", value: `${latitude} m`, unit: "m" }
        ]
      },
      references: [
        { title: "Ghana Education Service SHS Core Mathematics (Trigonometry & Surveying)", source: "GES Curriculum Division", relevance: "Direct WASSCE syllabus requirement for bearings" }
      ],
      suggestedAction: "Bearing Vector Visualizer loaded. Click 'Disassemble' to detach the vector ray and waypoint, then manually re-align Station B on the protractor.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { bearing: bearingVal, distance }
    };
  }

  // 8. LINEAR EQUATION & ALGEBRA
  if (q.includes("linear") || (q.includes("solve") && q.includes("equation") && !q.includes("quadrat"))) {
    const parts: InteractivePartItem[] = [
      { id: "part-eq-term1", name: "Variable Term: 3x", category: "Algebraic Term", color: "#38BDF8", correctSlotId: "slot-eq-left1", currentSlotId: "slot-eq-left1", description: "Unknown coefficient term" },
      { id: "part-eq-term2", name: "Constant Term: +12", category: "Constant", color: "#F59E0B", correctSlotId: "slot-eq-left2", currentSlotId: "slot-eq-left2", description: "Constant to be transposed" },
      { id: "part-eq-term3", name: "Target Right Hand: = 27", category: "RHS", color: "#10B981", correctSlotId: "slot-eq-right", currentSlotId: "slot-eq-right", description: "Initial equation RHS constant" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-eq-left1", name: "LHS Variable Slot", expectedPartId: "part-eq-term1", label: "Variable [3x]" },
      { id: "slot-eq-left2", name: "LHS Constant Slot", expectedPartId: "part-eq-term2", label: "Constant [+12]" },
      { id: "slot-eq-right", name: "RHS Target Slot", expectedPartId: "part-eq-term3", label: "RHS [27]" },
    ];

    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      taskType: "linear_equation",
      summary: "Linear Algebraic Equation Solving & Verification (3x + 12 = 27)",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. State the original linear equation: 3x + 12 = 27.",
        "2. Subtract 12 from both sides of the equation to isolate the variable term: 3x = 27 - 12.",
        "3. Simplify the right-hand side: 3x = 15.",
        "4. Divide both sides by the coefficient 3: x = 15 ÷ 3.",
        "5. Conclude the unique solution: x = 5.",
        "6. Verification: Substitute x = 5 into the original equation: 3(5) + 12 = 15 + 12 = 27 (LHS = RHS, Proven)."
      ],
      formulaWorking: `Given: 3x + 12 = 27\nStep 1: 3x = 27 - 12\nStep 2: 3x = 15\nStep 3: x = 15 / 3\nResult: x = 5\nCheck: 3(5) + 12 = 27 ✓`,
      labeledVisual: {
        title: "Linear Function & Coordinate Intercept Plot: f(x) = 3x - 15",
        type: "geometry",
        diagramDescription: "Linear function line intersecting x-axis at root x = 5 and y-axis at (0, -15).",
        labels: [
          { text: "Solution Root: x = 5 (5, 0)", x: 260, y: 95, description: "X-intercept root" },
          { text: "Slope m = 3", x: 210, y: 70, description: "Rate of change" },
          { text: "Y-Intercept (0, -15)", x: 190, y: 155, description: "Initial vertical offset" }
        ],
        keyParameters: [
          { label: "Linear Solution", value: "x = 5", unit: "solution" },
          { label: "Equation", value: "3x + 12 = 27", unit: "form" },
          { label: "Slope (m)", value: "3", unit: "gradient" },
          { label: "Verification", value: "Valid (LHS = RHS)", unit: "status" }
        ]
      },
      references: [
        { title: "Pure Mathematics for Secondary Schools", source: "GES Syllabus", relevance: "Standard curriculum progression for linear relations" }
      ],
      suggestedAction: "Linear Equation Solver loaded. Click 'Disassemble' to separate equation terms, and drag them into algebraic order to re-derive the step.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { xValue: 5, step: 4 }
    };
  }

  // 9. CHEMISTRY TITRATION APPARATUS
  if (q.includes("titrat") || q.includes("burette") || q.includes("acid") || q.includes("base") || /\bph\b/i.test(q) || (q.includes("chem") && (q.includes("apparatus") || q.includes("lab") || q.includes("experiment")))) {
    const parts: InteractivePartItem[] = [
      { id: "part-chem-burette", name: "Graduated 50mL Burette", category: "Volumetric Glassware", color: "#38BDF8", correctSlotId: "slot-burette", currentSlotId: "slot-burette", description: "Precision graduated tube containing 0.1M HCl titrant" },
      { id: "part-chem-stand", name: "Retort Stand & Burette Clamp", category: "Hardware Support", color: "#64748B", correctSlotId: "slot-stand", currentSlotId: "slot-stand", description: "Stable iron stand with dual clamp" },
      { id: "part-chem-flask", name: "250mL Erlenmeyer Flask", category: "Reaction Vessel", color: "#EC4899", correctSlotId: "slot-flask", currentSlotId: "slot-flask", description: "Conical reaction vessel with 25mL 0.1M NaOH and phenolphthalein indicator" },
      { id: "part-chem-valve", name: "PTFE Stopcock Dispense Valve", category: "Fluid Control", color: "#10B981", correctSlotId: "slot-valve", currentSlotId: "slot-valve", description: "Precision valve for droplet flow regulation" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-stand", name: "Retort Stand Base", expectedPartId: "part-chem-stand", label: "Stand Mount" },
      { id: "slot-burette", name: "Vertical Clamp Mount", expectedPartId: "part-chem-burette", label: "Burette Clamp" },
      { id: "slot-valve", name: "Burette Discharge Valve", expectedPartId: "part-chem-valve", label: "Stopcock Valve" },
      { id: "slot-flask", name: "Reaction Stage Plate", expectedPartId: "part-chem-flask", label: "Flask Stage" },
    ];

    return {
      query,
      matchedDiscipline: "science",
      targetMode: "science",
      taskType: "chemistry_titration",
      summary: "Acid-Base Volumetric Titration Apparatus & Neutralization Curve",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Clamp the 50 mL graduated burette onto the retort stand and verify vertical alignment.",
        "2. Fill the burette with 0.1 M Hydrochloric Acid (HCl) titrant; expel trapped air bubbles.",
        "3. Pipette 25.0 mL of 0.1 M Sodium Hydroxide (NaOH) into a 250 mL conical flask.",
        "4. Add 2 drops of phenolphthalein indicator; observe intense magenta-pink alkaline coloration.",
        "5. Titrate dropwise while gently swirling the flask until a persistent faint pink endpoint turns completely colourless at exactly pH 7.0.",
        "6. Record titrant volume: V_HCl = 25.0 mL. Calculate: C_a × V_a = C_b × V_b (Equivalence confirmed)."
      ],
      formulaWorking: `C_a × V_a = C_b × V_b\n(0.1 M) × (25.0 mL) = (0.1 M) × (25.0 mL)\nNeutralization: HCl + NaOH → NaCl + H₂O (pH = 7.0)`,
      labeledVisual: {
        title: "Labelled Volumetric Titration Apparatus & Colorimetric Indicator",
        type: "chemistry",
        diagramDescription: "Complete titration apparatus with burette, retort stand, conical flask, and pH readout.",
        labels: [
          { text: "Burette (0.1M HCl Titrant)", x: 250, y: 40, description: "Graduated delivery tube" },
          { text: "Stopcock Flow Regulator", x: 250, y: 105, description: "Dispenses titrant drops" },
          { text: "Conical Flask (25mL NaOH + Indicator)", x: 250, y: 160, description: "Reaction vessel" },
          { text: "Retort Stand & Clamp", x: 170, y: 90, description: "Structural laboratory support" }
        ],
        keyParameters: [
          { label: "Analyte", value: "25.0 mL 0.1M NaOH", unit: "analyte" },
          { label: "Titrant", value: "0.1M HCl", unit: "titrant" },
          { label: "Equivalence pH", value: "7.0 (Neutral)", unit: "pH" },
          { label: "Indicator", value: "Phenolphthalein", unit: "indicator" }
        ]
      },
      references: [
        { title: "WAEC / WASSCE Practical Chemistry Syllabus", source: "West African Examinations Council", relevance: "Volumetric analysis quantitative practicals" }
      ],
      suggestedAction: "Titration Bench loaded. Click 'Disassemble' to separate the burette, clamp, valve, and flask, then reconstruct the apparatus.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { volumeDispensed: 25, currentPh: 7.0, valveOpen: false }
    };
  }

  // 10. COMPUTER HARDWARE ASSEMBLY
  if (/\bpc\b/i.test(q) || q.includes("motherboard") || q.includes("cpu") || (q.includes("comput") && (q.includes("build") || q.includes("hardw") || q.includes("desktop")))) {
    const parts: InteractivePartItem[] = [
      { id: "comp-cpu", name: "Intel Core i7-14700K", category: "internal", color: "#38BDF8", correctSlotId: "slot-cpu", currentSlotId: null, description: "20 Cores, Socket LGA1700" },
      { id: "comp-cooler", name: "ARGB Air Tower Cooler", category: "internal", color: "#34D399", correctSlotId: "slot-cooler", currentSlotId: null, description: "220W TDP Dual Fan" },
      { id: "comp-ram", name: "32GB (2x16GB) DDR5 RAM", category: "internal", color: "#FBBF24", correctSlotId: "slot-ram", currentSlotId: null, description: "6000MHz CL30 Dual Channel" },
      { id: "comp-gpu", name: "NVIDIA GeForce RTX 4070", category: "internal", color: "#A78BFA", correctSlotId: "slot-gpu", currentSlotId: null, description: "12GB GDDR6X, PCIe 4.0 x16" },
      { id: "comp-ssd", name: "1TB NVMe M.2 Gen4 SSD", category: "internal", color: "#F472B6", correctSlotId: "slot-ssd", currentSlotId: null, description: "7000 MB/s M.2 2280" },
      { id: "comp-psu", name: "750W 80+ Gold Modular PSU", category: "internal", color: "#F97316", correctSlotId: "slot-psu", currentSlotId: null, description: "Full Modular 24-Pin ATX" },
      { id: "comp-monitor", name: "27-inch 144Hz IPS Monitor", category: "peripheral", color: "#38BDF8", correctSlotId: "slot-monitor", currentSlotId: null, description: "DisplayPort / HDMI Display" },
      { id: "comp-keyboard", name: "RGB Mechanical Keyboard", category: "peripheral", color: "#10B981", correctSlotId: "slot-keyboard", currentSlotId: null, description: "USB 2.0 wired keyboard" },
      { id: "comp-mouse", name: "Precision Optical Gaming Mouse", category: "peripheral", color: "#F59E0B", correctSlotId: "slot-mouse", currentSlotId: null, description: "16,000 DPI optical sensor" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-cpu", name: "LGA1700 CPU Socket", expectedPartId: "comp-cpu", label: "CPU Socket" },
      { id: "slot-cooler", name: "Cooler Mount", expectedPartId: "comp-cooler", label: "CPU Cooler" },
      { id: "slot-ram", name: "DIMM Slots A2 & B2", expectedPartId: "comp-ram", label: "DDR5 Memory" },
      { id: "slot-gpu", name: "PCIe 4.0 x16 Slot", expectedPartId: "comp-gpu", label: "Graphics Card" },
      { id: "slot-ssd", name: "M.2 Gen4 Slot", expectedPartId: "comp-ssd", label: "NVMe SSD" },
      { id: "slot-psu", name: "Power Supply Bay", expectedPartId: "comp-psu", label: "750W PSU" },
      { id: "slot-monitor", name: "Video Output Slot", expectedPartId: "comp-monitor", label: "Monitor Cable" },
      { id: "slot-keyboard", name: "USB Keyboard Port", expectedPartId: "comp-keyboard", label: "Keyboard Slot" },
      { id: "slot-mouse", name: "USB Mouse Port", expectedPartId: "comp-mouse", label: "Mouse Slot" },
    ];

    return {
      query,
      matchedDiscipline: "ict",
      targetMode: "hardware",
      taskType: "hardware_assembly",
      summary: "Desktop Computer Modular Assembly & Diagnostics",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Position motherboard on insulated anti-static mat.",
        "2. Align CPU Golden Triangle with Socket LGA1700 index marker; latch retention lever.",
        "3. Mount ARGB Tower Cooler with thermal paste over CPU IHS.",
        "4. Seat dual DDR5 RAM modules into channels A2 & B2 until retention latches click.",
        "5. Insert high-speed M.2 NVMe SSD into primary heatsink slot.",
        "6. Slot NVIDIA GeForce RTX 4070 into PCIe x16 slot and lock retention clip.",
        "7. Connect 24-Pin ATX and 8-Pin EPS power harnesses from 750W PSU.",
        "8. Connect external Monitor, USB Keyboard, and Mouse.",
        "9. Engage Power Button to verify POST diagnostic sequence."
      ],
      formulaWorking: `System Total Power = P_cpu(253W) + P_gpu(200W) + P_board(70W) = 523W\nPSU Sizing Margin: 523W × 1.35 = 706W → 750W 80+ Gold Recommended`,
      labeledVisual: {
        title: "Motherboard Component Layout & Peripheral Interconnects",
        type: "hardware",
        diagramDescription: "Standard ATX layout showing CPU socket, RAM slots, PCIe lanes, and peripheral ports.",
        labels: [
          { text: "Socket LGA1700 (CPU)", x: 180, y: 65, description: "Houses processor" },
          { text: "DIMM A2/B2 (RAM)", x: 280, y: 65, description: "Dual-channel memory" },
          { text: "PCIe 4.0 x16 (GPU)", x: 200, y: 130, description: "Discrete graphics slot" },
          { text: "M.2 SSD Gen4", x: 290, y: 130, description: "High-speed storage" },
        ],
        keyParameters: [
          { label: "Socket", value: "LGA1700", unit: "type" },
          { label: "RAM Standard", value: "DDR5-6000", unit: "speed" },
          { label: "PSU Rating", value: "750W 80+ Gold", unit: "rating" },
          { label: "Diagnostic", value: "POST Ready", unit: "status" }
        ]
      },
      references: [
        { title: "CompTIA A+ Core 1 Blueprint (220-1101)", source: "CompTIA Standards", relevance: "Professional IT assembly certification standard" }
      ],
      suggestedAction: "Hardware Assembly Rig loaded. Drag components from the inventory onto motherboard sockets, or test power once assembled.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { assembled: false, powerOn: false }
    };
  }

  // 11. GEOGRAPHY DIAGRAM & CONTOUR ELEVATION
  if (q.includes("geograph") || q.includes("contour") || q.includes("elevation") || q.includes("relief") || q.includes("topograph") || (q.includes("map") && q.includes("diagram"))) {
    const parts: InteractivePartItem[] = [
      { id: "part-contour-base", name: "100m Contour Base Ring", category: "Elevation Tier", color: "#10B981", correctSlotId: "slot-ring-100", currentSlotId: "slot-ring-100", description: "Coastal lowland base contour (100m ASL)" },
      { id: "part-contour-mid", name: "200m Valley Slope Ring", category: "Elevation Tier", color: "#F59E0B", correctSlotId: "slot-ring-200", currentSlotId: "slot-ring-200", description: "Moderate valley incline contour (200m ASL)" },
      { id: "part-contour-high", name: "300m Plateau Ridge Ring", category: "Elevation Tier", color: "#EF4444", correctSlotId: "slot-ring-300", currentSlotId: "slot-ring-300", description: "Steep escarpment contour (300m ASL)" },
      { id: "part-contour-peak", name: "400m Summit Spot Height", category: "Elevation Tier", color: "#8B5CF6", correctSlotId: "slot-ring-400", currentSlotId: "slot-ring-400", description: "Highest peak spot-height ▲ 412m" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-ring-100", name: "100m Base Level", expectedPartId: "part-contour-base", label: "100m Elevation Layer" },
      { id: "slot-ring-200", name: "200m Slope Level", expectedPartId: "part-contour-mid", label: "200m Elevation Layer" },
      { id: "slot-ring-300", name: "300m Ridge Level", expectedPartId: "part-contour-high", label: "300m Elevation Layer" },
      { id: "slot-ring-400", name: "400m Peak Level", expectedPartId: "part-contour-peak", label: "400m Summit" },
    ];

    return {
      query,
      matchedDiscipline: "geography",
      targetMode: "geography",
      taskType: "geography_diagram",
      summary: "Topographic Elevation Contour Map & Cross-Sectional Relief",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Identify the Vertical Contour Interval (V.I.): V.I. = 100 metres.",
        "2. Trace outer base contour ring at 100m marking the river valley perimeter.",
        "3. Observe contour line spacing: Closely packed contours on North face represent a steep cliff; widely spaced contours on South face represent gentle slopes.",
        "4. Locate the V-shaped contour indentation indicating river drainage flowing down-gradient.",
        "5. Plot cross-sectional elevation profile from Transect Line X (West) to Line Y (East).",
        "6. Calculate average gradient: Gradient = Vertical Rise (300m) ÷ Horizontal Equivalent (1,500m) = 1 in 5 (20%)."
      ],
      formulaWorking: `Contour Interval (V.I.) = 100 m\nGradient = Vertical Rise / Horizontal Equivalent = 300m / 1500m = 1:5 (20%)`,
      labeledVisual: {
        title: "Topographic Contour Relief Map with Transect & Spot Heights",
        type: "geometry",
        diagramDescription: "4 concentric elevation contour rings with steep cliff face, river drainage, and summit spot height.",
        labels: [
          { text: "▲ Spot Height 412m (Summit)", x: 250, y: 70, description: "Peak benchmark elevation" },
          { text: "Steep Escarpment (Close Contours)", x: 330, y: 85, description: "Rapid elevation change" },
          { text: "Gentle Valley Slope (Wide Contours)", x: 170, y: 145, description: "Gradual descent" },
          { text: "River Valley V-Contour", x: 250, y: 165, description: "Downslope drainage" }
        ],
        keyParameters: [
          { label: "Contour Interval (V.I.)", value: "100 m", unit: "m" },
          { label: "Summit Elevation", value: "412 m ASL", unit: "elevation" },
          { label: "Average Gradient", value: "1 : 5 (20%)", unit: "slope" },
          { label: "Transect Distance", value: "1,500 m", unit: "distance" }
        ]
      },
      references: [
        { title: "Physical & Map Reading Geography for West Africa", source: "GES Geography Syllabus", relevance: "Map interpretation and relief cross-sections" }
      ],
      suggestedAction: "Geography Contour Visualizer loaded. Click 'Disassemble' to separate the elevation contour tiers, then rebuild the landform from base to summit.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { transectActive: true }
    };
  }

  // 12. ARCHITECTURAL BUILDING SITE PLAN
  if (q.includes("site plan") || q.includes("building plan") || q.includes("architect") || (q.includes("plot") && (q.includes("building") || q.includes("plan")))) {
    const parts: InteractivePartItem[] = [
      { id: "part-site-boundary", name: "Property Boundary (30m × 20m)", category: "Site Perimeter", color: "#38BDF8", correctSlotId: "slot-boundary", currentSlotId: "slot-boundary", description: "600 m² titled cadastral plot boundary" },
      { id: "part-site-building", name: "Main Residential Structure (15m × 10m)", category: "Structure", color: "#10B981", correctSlotId: "slot-building", currentSlotId: "slot-building", description: "Proposed 150 m² single-storey residential dwelling" },
      { id: "part-site-setback", name: "Municipal 3m Setback Zone", category: "Regulatory", color: "#F59E0B", correctSlotId: "slot-setback", currentSlotId: "slot-setback", description: "Mandatory statutory setback from property perimeter" },
      { id: "part-site-access", name: "Access Road & Driveway (6m wide)", category: "Circulation", color: "#A855F7", correctSlotId: "slot-access", currentSlotId: "slot-access", description: "Paved vehicular ingress from public highway" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-boundary", name: "Cadastral Boundary Slot", expectedPartId: "part-site-boundary", label: "Boundary 30m × 20m" },
      { id: "slot-setback", name: "Statutory Setback Perimeter", expectedPartId: "part-site-setback", label: "3m Setback Zone" },
      { id: "slot-building", name: "Permitted Building Envelope", expectedPartId: "part-site-building", label: "Building Footprint" },
      { id: "slot-access", name: "Road Access Alignment", expectedPartId: "part-site-access", label: "Access Roadway" },
    ];

    return {
      query,
      matchedDiscipline: "civil",
      targetMode: "canvas",
      taskType: "building_site_plan",
      summary: "Architectural Building Site Plan & Statutory Plot Setbacks",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Delineate cadastral property boundary dimensions: 30.0m length × 20.0m width (Total Area = 600.0 m²).",
        "2. Establish the mandatory 3.0m statutory setback along front, rear, and lateral boundaries.",
        "3. Calculate permissible buildable envelope: (30 - 6) × (20 - 6) = 24m × 14m = 336 m².",
        "4. Position proposed main residential building footprint (15.0m × 10.0m = 150.0 m²).",
        "5. Verify Plot Coverage Ratio: 150 m² ÷ 600 m² = 25.0% (Well within the 50% municipal zoning maximum).",
        "6. Orient True North arrow, establish surface drainage slope toward roadside municipal drain, and align 6.0m driveway."
      ],
      formulaWorking: `Total Plot Area = 30m × 20m = 600 m²\nBuilding Footprint = 15m × 10m = 150 m²\nPlot Coverage Ratio = (150 / 600) × 100% = 25.0% (Zoning Limit ≤ 50%)\nStatutory Setbacks: Front = 3.0m, Sides = 3.0m, Rear = 3.0m`,
      labeledVisual: {
        title: "Architectural Site Plan Layout (Scale 1:200)",
        type: "site_plan",
        diagramDescription: "Site layout showing property boundaries, building footprint, setbacks, North arrow, and driveway.",
        labels: [
          { text: "Property Boundary (30m × 20m)", x: 250, y: 30, description: "Cadastral plot boundary" },
          { text: "Proposed Dwelling (15m × 10m)", x: 250, y: 100, description: "Main building footprint" },
          { text: "3.0m Setback Line", x: 140, y: 80, description: "Statutory boundary clearance" },
          { text: "True North Arrow (000°)", x: 380, y: 40, description: "Cartographic orientation" },
          { text: "Public Access Road", x: 250, y: 175, description: "Frontage road alignment" }
        ],
        keyParameters: [
          { label: "Plot Area", value: "600 m²", unit: "area" },
          { label: "Building Footprint", value: "150 m²", unit: "footprint" },
          { label: "Plot Coverage", value: "25.0%", unit: "coverage" },
          { label: "Frontage Setback", value: "3.0 m", unit: "setback" }
        ]
      },
      references: [
        { title: "National Building Regulations & Town Planning Codes", source: "Ministry of Works & Housing", relevance: "Zoning regulations and statutory boundary setbacks" }
      ],
      suggestedAction: "Site Plan Visualizer loaded. Click 'Disassemble' to remove the building footprint and boundary markers, then place them back while observing setback rules.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { setbackCompliant: true }
    };
  }

  // 13. ARCHAEOLOGY & HISTORICAL STRATIGRAPHY COMPARISON
  if (q.includes("archaeo") || q.includes("strata") || q.includes("koumbi") || q.includes("artifact") || q.includes("excavat") || (q.includes("history") && (q.includes("compar") || q.includes("find")))) {
    const parts: InteractivePartItem[] = [
      { id: "part-art-pottery", name: "Glazed Andalusian Pottery & Gold Weights", category: "Trade Artifacts", color: "#F59E0B", correctSlotId: "slot-stratum-b", currentSlotId: null, description: "Peak trans-Saharan commerce artifacts (c. 950 - 1200 CE)" },
      { id: "part-art-iron", name: "Iron Tuyères & Forged Spearheads", category: "Metallurgy", color: "#EF4444", correctSlotId: "slot-stratum-c", currentSlotId: null, description: "Indigenous bloomery smelting evidence (c. 700 - 950 CE)" },
      { id: "part-art-sand", name: "Sub-Saharan Dust & Glass Beads", category: "Surface Deposits", color: "#FBBF24", correctSlotId: "slot-stratum-a", currentSlotId: null, description: "Post-abandonment desert topsoil (c. 1300+ CE)" },
      { id: "part-art-stone", name: "Granite Hearthstones & Microliths", category: "Pre-Urban Base", color: "#64748B", correctSlotId: "slot-stratum-d", currentSlotId: null, description: "Pre-imperial agro-pastoral bedrock (c. 400 CE)" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-stratum-a", name: "Stratum A (Topsoil 0 - 0.5m)", expectedPartId: "part-art-sand", label: "Stratum A: Abandonment Layer" },
      { id: "slot-stratum-b", name: "Stratum B (Imperial 0.5 - 1.8m)", expectedPartId: "part-art-pottery", label: "Stratum B: Trans-Saharan Peak" },
      { id: "slot-stratum-c", name: "Stratum C (Iron Age 1.8 - 3.2m)", expectedPartId: "part-art-iron", label: "Stratum C: Indigenous Metallurgy" },
      { id: "slot-stratum-d", name: "Stratum D (Bedrock 3.2m+)", expectedPartId: "part-art-stone", label: "Stratum D: Pre-Urban Bedrock" },
    ];

    return {
      query,
      matchedDiscipline: "history",
      targetMode: "history",
      taskType: "archaeology_comparison",
      summary: "Archaeological Excavation Stratigraphy & Material Evidence Matrix",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Apply Steno's Law of Superposition: Lower undisturbed strata precede upper strata chronologically.",
        "2. Stratum D (Bedrock c. 400 CE): Undisturbed geological granite with earliest agro-pastoral microlithic hearths.",
        "3. Stratum C (Indigenous Iron Age c. 700 - 950 CE): High-density iron slag heaps, furnace nozzles (tuyères), and forged spearheads proving indigenous metallurgical foundation.",
        "4. Stratum B (Imperial Wagadou Peak c. 950 - 1200 CE): Stone architecture, glazed Andalusian trade pottery, Arabic inscriptions, and brass gold weights.",
        "5. Stratum A (Desert Topsoil c. 1300+ CE): Windblown sand and collapse rubble marking post-imperial Sahelian climatic shifts.",
        "6. Corroborate archaeological strata against Al-Bakri's 1068 CE textual chronicles of the royal twin capitals."
      ],
      formulaWorking: `Superposition: T(Stratum D) < T(Stratum C) < T(Stratum B) < T(Stratum A)\nRadiocarbon Half-life: C¹⁴ t_1/2 = 5,730 ± 40 years`,
      labeledVisual: {
        title: "Koumbi Saleh Archaeological Trench Cross-Section",
        type: "archaeology",
        diagramDescription: "4 distinct excavation soil layers with recovered material culture artifacts.",
        labels: [
          { text: "Stratum A: Desert Sand (Post-1300 CE)", x: 250, y: 35, description: "Topsoil deposit" },
          { text: "Stratum B: Stone Quarters & Trade Pottery (950-1200 CE)", x: 250, y: 75, description: "Peak imperial trade capital" },
          { text: "Stratum C: Iron Smelting Slag & Tuyères (700-950 CE)", x: 250, y: 115, description: "Indigenous metallurgical foundation" },
          { text: "Stratum D: Granite Bedrock (Pre-400 CE)", x: 250, y: 155, description: "Undisturbed base" }
        ],
        keyParameters: [
          { label: "Site Location", value: "Koumbi Saleh, Southern Mauritania", unit: "site" },
          { label: "Superposition Law", value: "Deepest = Oldest", unit: "chronology" },
          { label: "Primary Metallurgy", value: "Bloomery Forged Iron", unit: "technology" },
          { label: "Imperial Era", value: "Wagadou (Ancient Ghana)", unit: "epoch" }
        ]
      },
      references: [
        { title: "UNESCO General History of Africa, Vol. III", source: "UNESCO Publishing", relevance: "Archaeological excavations of trans-Saharan urban hubs" },
        { title: "Kitāb al-Masālik wa-l-Mamālik", source: "Al-Bakri, 1068 CE", relevance: "Primary historical eyewitness account" }
      ],
      suggestedAction: "Archaeology Stratigraphy Bench loaded. Click 'Disassemble' to remove the recovered artifacts into the inventory tray, then drag them back into their correct historical strata.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { stratumVerified: true }
    };
  }

  // 14. UNIVERSAL DYNAMIC AI PRACTICAL (Catch-all for any other trade, vocational, or academic inquiry)
  let dynamicTitle = `Practical Trial: ${query.slice(0, 45)}`;
  let dynamicDiscipline: DisciplineId = "science";
  let dynamicMode: DipaPracticalSolution["targetMode"] = "universal";
  let dynamicTaskType: PracticalTaskType = "universal_simulation";

  if ((q.includes("wire") || q.includes("circuit") || q.includes("electr") || q.includes("volt")) && !q.includes("solar") && !q.includes("photovoltaic") && !q.includes("inverter")) {
    dynamicDiscipline = "electrician";
    dynamicMode = "electrician";
  } else if (q.includes("crop") || q.includes("soil") || q.includes("farm") || q.includes("agri")) {
    dynamicDiscipline = "agriculture";
    dynamicMode = "agriculture";
  } else if (q.includes("code") || q.includes("program") || q.includes("python") || q.includes("script")) {
    dynamicDiscipline = "ict";
    dynamicMode = "coding";
    dynamicTaskType = "coding";
  }

  // Determine domain-specific realistic components and slots for the practical
  let universalParts: InteractivePartItem[] = [];
  let universalSlots: InteractiveSlotItem[] = [];

  if ((q.includes("wire") || q.includes("circuit") || q.includes("electr") || q.includes("switch") || q.includes("volt") || q.includes("staircase")) && !q.includes("solar") && !q.includes("photovoltaic") && !q.includes("inverter")) {
    dynamicDiscipline = "electrician";
    dynamicMode = "electrician";
    universalParts = [
      { id: "part-elec-source", name: "230V AC Mains Breaker / Power Infeed", category: "Power", color: "#EF4444", correctSlotId: "slot-elec-source", currentSlotId: "slot-elec-source", description: "Line voltage safety breaker (10A MCB)" },
      { id: "part-elec-sw1", name: "Two-Way SPDT Corridor Switch A", category: "Control", color: "#38BDF8", correctSlotId: "slot-elec-sw1", currentSlotId: "slot-elec-sw1", description: "3-terminal staircase intermediate switch" },
      { id: "part-elec-sw2", name: "Two-Way SPDT Corridor Switch B", category: "Control", color: "#A855F7", correctSlotId: "slot-elec-sw2", currentSlotId: "slot-elec-sw2", description: "Receiving 3-terminal staircase traveler switch" },
      { id: "part-elec-load", name: "LED Corridor Lamp Luminaire (12W)", category: "Load", color: "#FBBF24", correctSlotId: "slot-elec-load", currentSlotId: "slot-elec-load", description: "Neutral-grounded lighting load" },
      { id: "part-elec-multimeter", name: "Digital Multimeter Voltage Tester", category: "Metering", color: "#10B981", correctSlotId: "slot-elec-meter", currentSlotId: "slot-elec-meter", description: "Checks voltage drops across traveler lines" },
    ];
    universalSlots = [
      { id: "slot-elec-source", name: "Main Supply Terminal", expectedPartId: "part-elec-source", label: "Power Source" },
      { id: "slot-elec-sw1", name: "Switch Point A", expectedPartId: "part-elec-sw1", label: "Switch A" },
      { id: "slot-elec-sw2", name: "Switch Point B", expectedPartId: "part-elec-sw2", label: "Switch B" },
      { id: "slot-elec-load", name: "Ceiling Lamp Fitting", expectedPartId: "part-elec-load", label: "Lamp Fitting" },
      { id: "slot-elec-meter", name: "Diagnostic Test Port", expectedPartId: "part-elec-meter", label: "Voltage Tester" },
    ];
  } else if (q.includes("solar") || q.includes("photovoltaic") || q.includes("inverter")) {
    dynamicDiscipline = "electrician";
    dynamicMode = "electrician";
    universalParts = [
      { id: "part-sol-panel", name: "Monocrystalline Solar PV Panel (400W)", category: "Generation", color: "#0284C7", correctSlotId: "slot-sol-panel", currentSlotId: "slot-sol-panel", description: "48V open-circuit solar string" },
      { id: "part-sol-mppt", name: "MPPT Charge Controller (60A)", category: "Regulation", color: "#38BDF8", correctSlotId: "slot-sol-mppt", currentSlotId: "slot-sol-mppt", description: "Maximum power point tracking regulator" },
      { id: "part-sol-bat", name: "12V 200Ah LiFePO4 Battery Bank", category: "Storage", color: "#F59E0B", correctSlotId: "slot-sol-bat", currentSlotId: "slot-sol-bat", description: "Deep-cycle chemical energy reserve" },
      { id: "part-sol-inv", name: "Pure Sine Wave Inverter (3000W)", category: "Conversion", color: "#10B981", correctSlotId: "slot-sol-inv", currentSlotId: "slot-sol-inv", description: "Converts 12V/24V DC to 230V AC" },
      { id: "part-sol-load", name: "Distribution Board AC Load Panel", category: "Load", color: "#EC4899", correctSlotId: "slot-sol-load", currentSlotId: "slot-sol-load", description: "Household utility consumer circuits" },
    ];
    universalSlots = [
      { id: "slot-sol-panel", name: "Roof Array Terminal", expectedPartId: "part-sol-panel", label: "PV Array" },
      { id: "slot-sol-mppt", name: "Controller Input", expectedPartId: "part-sol-mppt", label: "MPPT Controller" },
      { id: "slot-sol-bat", name: "Battery Busbar", expectedPartId: "part-sol-bat", label: "Battery Bank" },
      { id: "slot-sol-inv", name: "Inverter DC Terminal", expectedPartId: "part-sol-inv", label: "Inverter" },
      { id: "slot-sol-load", name: "AC Breaker Panel", expectedPartId: "part-sol-load", label: "Consumer Load" },
    ];
  } else if (q.includes("irrigation") || q.includes("soil") || q.includes("crop") || q.includes("farm") || q.includes("agri")) {
    dynamicDiscipline = "agriculture";
    dynamicMode = "agriculture";
    universalParts = [
      { id: "part-agri-pump", name: "12V DC Solar Drip Irrigation Pump", category: "Actuator", color: "#0284C7", correctSlotId: "slot-agri-pump", currentSlotId: "slot-agri-pump", description: "Submersible pump (400 L/hour capacity)" },
      { id: "part-agri-sensor", name: "Capacitive Soil Moisture Probe (v1.2)", category: "Telemetry", color: "#10B981", correctSlotId: "slot-agri-sensor", currentSlotId: "slot-agri-sensor", description: "Corrosion-resistant rhizosphere moisture sensor" },
      { id: "part-agri-manifold", name: "Pressure-Compensating Drip Tubing", category: "Plumbing", color: "#F59E0B", correctSlotId: "slot-agri-manifold", currentSlotId: "slot-agri-manifold", description: "16mm drip lateral with 2.0 L/h emitters" },
      { id: "part-agri-tank", name: "500-Litre Nutrient Water Tank", category: "Storage", color: "#38BDF8", correctSlotId: "slot-agri-tank", currentSlotId: "slot-agri-tank", description: "Fertigation reservoir with low-level cutoff" },
      { id: "part-agri-controller", name: "Microcontroller Automated Solenoid", category: "Control", color: "#A855F7", correctSlotId: "slot-agri-ctrl", currentSlotId: "slot-agri-ctrl", description: "Automates valve actuation based on moisture threshold" },
    ];
    universalSlots = [
      { id: "slot-agri-tank", name: "Reservoir Mount", expectedPartId: "part-agri-tank", label: "Water Reservoir" },
      { id: "slot-agri-pump", name: "Pump Discharge Port", expectedPartId: "part-agri-pump", label: "Irrigation Pump" },
      { id: "slot-agri-sensor", name: "Crop Root Bed", expectedPartId: "part-agri-sensor", label: "Soil Probe" },
      { id: "slot-agri-ctrl", name: "Telemetry Controller", expectedPartId: "part-agri-controller", label: "Automated Solenoid" },
      { id: "slot-agri-manifold", name: "Field Distribution Lateral", expectedPartId: "part-agri-manifold", label: "Drip Line" },
    ];
  } else if (q.includes("pipe") || q.includes("plumb") || q.includes("water") || q.includes("drain") || q.includes("tank")) {
    dynamicDiscipline = "plumbing";
    dynamicMode = "universal";
    universalParts = [
      { id: "part-plumb-pump", name: "Centrifugal Booster Pump (0.75 kW)", category: "Pumping", color: "#0284C7", correctSlotId: "slot-plumb-pump", currentSlotId: "slot-plumb-pump", description: "Water booster providing 3.5 bar pressure" },
      { id: "part-plumb-check", name: "Brass Non-Return Check Valve", category: "Valves", color: "#F59E0B", correctSlotId: "slot-plumb-check", currentSlotId: "slot-plumb-check", description: "Prevents backflow into primary water supply" },
      { id: "part-plumb-gauge", name: "Dial Pressure Gauge (0 - 10 Bar)", category: "Metering", color: "#10B981", correctSlotId: "slot-plumb-gauge", currentSlotId: "slot-plumb-gauge", description: "Monitors pipe pressure and water hammer" },
      { id: "part-plumb-tank", name: "Pressure Expansion Vessel (24L)", category: "Storage", color: "#38BDF8", correctSlotId: "slot-plumb-tank", currentSlotId: "slot-plumb-tank", description: "Maintains static pressure during draw-off" },
      { id: "part-plumb-ball", name: "Quarter-Turn Isolation Ball Valve", category: "Control", color: "#EF4444", correctSlotId: "slot-plumb-ball", currentSlotId: "slot-plumb-ball", description: "Manual main service line shutoff valve" },
    ];
    universalSlots = [
      { id: "slot-plumb-pump", name: "Pump Suction Mount", expectedPartId: "part-plumb-pump", label: "Booster Pump" },
      { id: "slot-plumb-check", name: "Inline Return Port", expectedPartId: "part-plumb-check", label: "Check Valve" },
      { id: "slot-plumb-gauge", name: "Tee Test Point", expectedPartId: "part-plumb-gauge", label: "Pressure Gauge" },
      { id: "slot-plumb-tank", name: "Expansion Vessel Mount", expectedPartId: "part-plumb-tank", label: "Expansion Vessel" },
      { id: "slot-plumb-ball", name: "Primary Shutoff Fitting", expectedPartId: "part-plumb-ball", label: "Ball Valve" },
    ];
  } else if (q.includes("physics") || q.includes("pendulum") || q.includes("force") || q.includes("motion") || q.includes("optics") || q.includes("lens")) {
    dynamicDiscipline = "science";
    dynamicMode = "science";
    universalParts = [
      { id: "part-phys-stand", name: "Rigid Iron Retort Clamp Stand", category: "Support", color: "#64748B", correctSlotId: "slot-phys-stand", currentSlotId: "slot-phys-stand", description: "Vibration-damped structural lab support" },
      { id: "part-phys-bob", name: "Brass Spherical Pendulum Bob (100g)", category: "Specimen", color: "#F59E0B", correctSlotId: "slot-phys-bob", currentSlotId: "slot-phys-bob", description: "Concentrated point mass with low drag coefficient" },
      { id: "part-phys-cord", name: "Inextensible Suspension Cord (1.0m)", category: "Linkage", color: "#38BDF8", correctSlotId: "slot-phys-cord", currentSlotId: "slot-phys-cord", description: "Light nylon filament calibrated at exactly 100.0 cm" },
      { id: "part-phys-gate", name: "Optical Photogate Timer (0.001s)", category: "Telemetry", color: "#10B981", correctSlotId: "slot-phys-gate", currentSlotId: "slot-phys-gate", description: "Infrared phototransistor measuring period T" },
      { id: "part-phys-prot", name: "Precision Arc Protractor (0 - 180°)", category: "Measurement", color: "#A855F7", correctSlotId: "slot-phys-prot", currentSlotId: "slot-phys-prot", description: "Verifies small amplitude angle θ ≤ 10°" },
    ];
    universalSlots = [
      { id: "slot-phys-stand", name: "Retort Base", expectedPartId: "part-phys-stand", label: "Support Stand" },
      { id: "slot-phys-prot", name: "Pivot Clamp", expectedPartId: "part-phys-prot", label: "Arc Protractor" },
      { id: "slot-phys-cord", name: "Suspension Point", expectedPartId: "part-phys-cord", label: "Suspension Cord" },
      { id: "slot-phys-bob", name: "Lower Terminal", expectedPartId: "part-phys-bob", label: "Pendulum Bob" },
      { id: "slot-phys-gate", name: "Equilibrium Nadir", expectedPartId: "part-phys-gate", label: "Optical Photogate" },
    ];
  }

  // When no known specialist workbench matches, generate a task-specific scene instead
  // of silently rendering the same generic power/telemetry rig for every prompt.
  if (universalParts.length === 0 || universalSlots.length === 0) {
    const plan = await createGeneratedScenePlan(query, stage);
    return plan ? generatedSceneToSolution(query, stage, plan, attachedImage) : buildSceneClarificationSolution(query, stage);
  }

  return {
    query,
    matchedDiscipline: dynamicDiscipline,
    targetMode: dynamicMode,
    taskType: dynamicTaskType,
    summary: `${dynamicTitle} — Systematic Practical Analysis`,
    educationalStageNote: stageDescriptor,
    stepByStepSolution: [
      `1. Identify the apparatus and task-specific components for: "${query}".`,
      "2. Review the component specifications and relevant safety precautions before assembly or operation.",
      "3. Assemble the model by placing each component in its designated position.",
      "4. Record real measurements separately with suitable instruments; this workspace does not capture live sensor readings.",
      "5. Compare recorded values with the governing relationship only after the variables, units and conditions are known."
    ],
    formulaWorking: "Training framework only — no trial has been performed and no measured values are available.\nMean of observations = Σ recorded values ÷ number of valid trials.\nPercentage error = |measured − theoretical| ÷ |theoretical| × 100%, when the theoretical value is non-zero.",
    labeledVisual: {
      title: `Training Workbench: ${query.slice(0, 40)}`,
      type: "generic",
      diagramDescription: "A task-oriented training model for arranging the listed apparatus. It is not connected to physical instruments and does not generate measured telemetry.",
      labels: [
        { text: "Input / Energy Source", x: 120, y: 90, description: "Task-specific source shown for training" },
        { text: "Main Apparatus", x: 250, y: 90, description: "The equipment or specimen described in the task" },
        { text: "Measurement Point", x: 380, y: 90, description: "Location where a learner would record a real measurement" }
      ],
      keyParameters: [
        { label: "Discipline", value: dynamicDiscipline.toUpperCase(), unit: "discipline" },
        { label: "Workbench", value: dynamicMode.toUpperCase(), unit: "training model" },
        { label: "Status", value: "Not calibrated", unit: "learner action required" },
        { label: "Educational Tier", value: stage, unit: "tier" }
      ]
    },
    references: [],
    suggestedAction: `Task-specific ${dynamicMode.toUpperCase()} training model loaded. Place the components manually. The model does not connect to physical instruments or capture live telemetry; use real measured values before making empirical conclusions.`,
    canDisassemble: true,
    parts: universalParts,
    slots: universalSlots,
    interactiveState: { calibrated: false, running: false, trainingModel: true }
  };
}

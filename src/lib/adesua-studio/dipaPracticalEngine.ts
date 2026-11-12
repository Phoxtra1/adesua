import { askDipa } from "@/services/dipaChatService";
import { EducationLevel, DisciplineId } from "./adesuaStudioData";
import { createGeneratedScenePlan, generatedSceneToSolution, buildSceneClarificationSolution, positiveTaskText } from "./generatedSceneEngine";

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

export interface PracticalDemoStep {
  stepNumber: number;
  title: string;
  operation: string;
  visualAction: string;
  narration: string;
  measurement?: string;
  highlightPartId?: string;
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
  shape?: GeneratedSceneShape;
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
  /** Draggable components that may exist without placement targets (for example, geometry vertices). */
  components?: GeneratedSceneComponent[];
}

export interface DipaPracticalSolution {
  scene?: GeneratedPracticalScene;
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
  // Progressive demonstration & learner practice
  demonstrationSteps?: PracticalDemoStep[];
  learnerChecklist?: string[];
  practicalPrinciples?: string[];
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
function prefersGeneratedScene(query: string): boolean {
  const q = positiveTaskText(query).toLowerCase();
  const asksToCreate = /\b(create|make|draw|generate|show|design|visuali[sz]e|build|demonstrate|simulate|construct|prepare|perform|develop|teach|explain)\b|\bset up\b|\bhow do i\b|\bshow me how\b/.test(q);
  const asksForScene = /\b(2d|3d|model|diagram|cross[- ]section|label(?:led|ed|ing)?|illustration|sketch|anatomy|structure|map|scene|visualization|visualisation|experiment|simulation|virtual lab|apparatus|workspace|practical environment|geometry|triangle|vertices?|coordinate plane|contour|site plan|site layout|pyramid|polyhedron|solid)\b/.test(q);
  const explicitlyVisual = /\b(2d|3d|three[- ]?dimensional|two[- ]dimensional|model|diagram|cross[- ]section|illustration|sketch|workspace|practical environment)\b/.test(q);
  const canonicalSpecialist = /\b(bearing|pie chart|linear equation|quadratic equation|titration apparatus|site plan|building site plan)\b/.test(q);
  // A simple request to create a site plan belongs to the specialist site-plan
  // workbench; explicit drawing/drafting lessons use the progressive scene player.
  if (canonicalSpecialist && /\bsite plan\b/.test(q) && !/\b(draw|draft|construct|scale)\b/.test(q)) return false;
  if (asksToCreate && asksForScene && explicitlyVisual && !canonicalSpecialist) return true;
  const specialistAction = /\b(solve|calculate|compute|equation|bearing|pie chart|titration|pendulum|assemble|disassemble|reassemble|dismantle|wire|wiring|voltage|irrigation|diagnos(?:e|is|tic)|troubleshoot|fault isolation)\b/.test(q);
  return asksToCreate && asksForScene && !specialistAction && !canonicalSpecialist;
}

async function internalSolvePracticalTaskWithDipa(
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
  const knownSceneTopic = /\bvolcano\b|\bwater cycle\b|\b(?:plant|animal) cell\b|\bcell structure\b|\bflower(?: anatomy)?\b|\bsolar system\b|\blabel the planets\b|\bcontour(?:\s+lines?)?\b|\btopographic contour\b|\btriangle\b|\bbridge\b|\btruss\b|(?:\b(?:scale|plot|draft|draw(?:ing)?)\b.*\b(?:site plan|site layout)\b)/i.test(q);
  const conflictingSpecialistAction = /\b(irrigation|wire|wiring|diagnos(?:e|is|tic)|troubleshoot)\b/i.test(q);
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

/**
 * Universal Practical Intelligence Entry Point
 * Synthesizes comprehensive practical learning experiences dynamically with
 * progressive demonstration steps, learner practice checklists, and audio narration.
 */
export async function solvePracticalTaskWithDipa(
  inputQuery: string,
  stage: EducationLevel,
  attachedImage?: string
): Promise<DipaPracticalSolution> {
  let sol: DipaPracticalSolution;
  try {
    sol = await internalSolvePracticalTaskWithDipa(inputQuery, stage, attachedImage);
  } catch (error) {
    console.error("[Practical Studio] Synthesis failed; returning a topic-aware scene instead.", error);
    sol = buildSceneClarificationSolution(inputQuery, stage);
    sol.attachedImageUrl = attachedImage;
    if (sol.scene) {
      sol.scene.generationNotice = "Dipa's live synthesis service was unavailable. A topic-aware practical scene is shown so the learner can continue.";
    }
    sol.suggestedAction = "A topic-aware fallback model is ready. Review the scene and retry generation when Dipa is available.";
  }
  sol.demonstrationSteps = ensureDemonstrationSteps(sol);
  if (!sol.learnerChecklist || sol.learnerChecklist.length === 0) {
    sol.learnerChecklist = [
      "Assemble and position all required components into their target slots.",
      "Calibrate apparatus zero-point and verify connection tolerances.",
      "Perform hands-on operation and record empirical observations.",
      "Verify completed practical results against curriculum standards."
    ];
  }
  if (!sol.practicalPrinciples || sol.practicalPrinciples.length === 0) {
    sol.practicalPrinciples = [
      "Maintain systematic calibration and align all components according to tolerance specifications.",
      "Observe conservation principles and statutory/safety guidelines throughout the procedure.",
      "Verify empirical outputs against mathematical and physical models before final sign-off."
    ];
  }
  return sol;
}

/**
 * Generates progressive demonstration steps for any practical solution.
 * Shows operations step by step as they happen, accompanied by spoken audio narration.
 */
export function ensureDemonstrationSteps(sol: DipaPracticalSolution): PracticalDemoStep[] {
  if (sol.demonstrationSteps && sol.demonstrationSteps.length > 0) {
    return sol.demonstrationSteps;
  }

  const { taskType, query } = sol;

  if (taskType === "bearing") {
    return [
      {
        stepNumber: 1,
        title: "Establish Benchmark Station A and True North Meridian",
        operation: "Draw True North vertical datum line at 000° from observation point",
        visualAction: "Plot Station A coordinate origin and extend vertical North axis with red arrow",
        narration: "First, we establish our fixed observation post, Station A, and draw the True North reference line pointing upwards at zero degrees.",
        measurement: "Datum: 000° True North",
        highlightPartId: "slot-station-a"
      },
      {
        stepNumber: 2,
        title: "Center 360° Circular Protractor on Station A",
        operation: "Align protractor zero-degree index with North meridian line",
        visualAction: "Overlay calibrated circular angle guide centered on Station A",
        narration: "Next, we position our protractor directly over Station A, making sure its zero-degree mark aligns perfectly with True North.",
        measurement: "Origin: (x=160, y=140)"
      },
      {
        stepNumber: 3,
        title: "Measure Clockwise Azimuth Angle to Desired Heading",
        operation: "Sweep clockwise rotation angle from 000° to target azimuth",
        visualAction: "Render illuminated radial sector sweeping clockwise from North to 054°",
        narration: "We sweep clockwise from True North to our desired bearing of 054 degrees. In surveying and navigation, bearings are always measured clockwise from North.",
        measurement: "Forward Bearing = 054°",
        highlightPartId: "part-ray-vector"
      },
      {
        stepNumber: 4,
        title: "Plot Target Station B along Azimuth Ray",
        operation: "Draw displacement vector terminating at Destination Station B",
        visualAction: "Draw vector ray of designated length and mark Station B destination",
        narration: "Now we draw the displacement vector ray along the 054 degree azimuth to locate Station B.",
        measurement: "Vector Heading: 054°, Distance: 100m",
        highlightPartId: "part-station-b"
      },
      {
        stepNumber: 5,
        title: "Calculate and Verify Reverse Heading (Back Bearing)",
        operation: "Apply Back Bearing theorem: When forward bearing θ < 180°, add 180°",
        visualAction: "Draw local North line at Station B and reverse angular arc of 234° back to Station A",
        narration: "To determine the direction from Station B back to Station A, we compute the back bearing. Since 054 degrees is less than 180 degrees, we add 180 degrees: 054 plus 180 equals 234 degrees.",
        measurement: "Back Bearing = 054° + 180° = 234°"
      }
    ];
  }

  if (taskType === "pie_chart") {
    return [
      {
        stepNumber: 1,
        title: "Calculate Total Dataset Sum and Degree Multiplier",
        operation: "Sum all category frequencies and verify total equals 100% (360°)",
        visualAction: "Render circular outline guideline and raw data table",
        narration: "We begin by calculating the total sum of all values. A complete circle comprises 360 degrees, so each percentage point equals 3.6 degrees.",
        measurement: "Total: 100% = 360°"
      },
      {
        stepNumber: 2,
        title: "Compute and Plot Primary Sector (Agriculture 35%)",
        operation: "Calculate 35% × 3.6° = 126° and plot initial sector from baseline radius",
        visualAction: "Draw horizontal baseline radius and sweep 126° emerald sector",
        narration: "We calculate the first sector: 35 percent multiplied by 3.6 degrees gives 126 degrees. We sweep this sector clockwise from our initial baseline radius.",
        measurement: "Agriculture: 126° (35%)",
        highlightPartId: "part-pie-agri"
      },
      {
        stepNumber: 3,
        title: "Plot Adjacent Industry Sector (25%)",
        operation: "Calculate 25% × 3.6° = 90° from the previous sector boundary",
        visualAction: "Render 90° sky-blue sector adjacent to agriculture sector",
        narration: "From the edge of the first sector, we construct the next sector for Industry: 25 percent equals 90 degrees.",
        measurement: "Industry: 90° (25%)",
        highlightPartId: "part-pie-ind"
      },
      {
        stepNumber: 4,
        title: "Plot Services and Trade Sectors",
        operation: "Plot remaining 20% (72°) and 20% (72°) sectors",
        visualAction: "Render purple and amber sectors completing the circular disc",
        narration: "We plot the Services and Trade sectors at 72 degrees each, fitting seamlessly into the circle.",
        measurement: "Services & Trade: 72° each"
      },
      {
        stepNumber: 5,
        title: "Verify Complete 360° Circular Closure and Apply Labels",
        operation: "Verify 126° + 90° + 72° + 72° = 360° and display titles and percentages",
        visualAction: "Add percentage callouts and category legend",
        narration: "Finally, we verify that all four sectors sum exactly to 360 degrees with no overlap or gaps, and we apply clear category labels.",
        measurement: "Sum: 360° Verified"
      }
    ];
  }

  if (taskType === "chemistry_titration") {
    return [
      {
        stepNumber: 1,
        title: "Pipette 25.0 mL Acid Analyte into Erlenmeyer Flask",
        operation: "Transfer precisely measured acid and add 2 drops phenolphthalein indicator",
        visualAction: "Conical flask rendered with clear liquid on magnetic stir plate",
        narration: "First, we pipette exactly 25.0 mL of our hydrochloric acid solution into a clean conical flask and add two drops of phenolphthalein indicator, which remains colorless in acidic medium.",
        measurement: "Volume = 25.0 mL, Initial pH = 1.0"
      },
      {
        stepNumber: 2,
        title: "Fill and Zero the 50 mL Glass Burette with Titrant",
        operation: "Fill burette with 0.100 M NaOH standard solution and eliminate air bubbles",
        visualAction: "Calibrated burette rendered above flask, fluid level aligned with 0.00 mL line",
        narration: "Next, we fill the 50 mL burette with standard sodium hydroxide solution, checking that the burette tip is free of air bubbles and aligning the bottom of the meniscus with the zero mark.",
        measurement: "Burette Meniscus: 0.00 mL"
      },
      {
        stepNumber: 3,
        title: "Dispense Titrant with Continuous Swirling",
        operation: "Open burette stopcock valve to deliver sodium hydroxide into analyte",
        visualAction: "Droplets fall into flask with transient pink clouds dissipating upon mixing",
        narration: "We open the stopcock to dispense titrant while continuously swirling the flask. Notice transient pink clouds appearing where base enters, but dissolving rapidly as acid neutralizes it.",
        measurement: "Dispensed: 18.0 mL, pH: 2.8"
      },
      {
        stepNumber: 4,
        title: "Approach Equivalence Drop-by-Drop to Pale Pink Endpoint",
        operation: "Slow to single drops until a permanent faint pink tint persists for 30 seconds",
        visualAction: "Solution turns to uniform permanent faint pink color",
        narration: "As we near equivalence, we add titrant drop by drop. A single final drop turns the entire solution to a permanent faint pink tint that persists for at least 30 seconds, signaling neutralization.",
        measurement: "Endpoint V = 25.0 mL, pH = 7.0"
      },
      {
        stepNumber: 5,
        title: "Calculate Unknown Concentration via Stoichiometric Equivalence",
        operation: "Apply C_a × V_a = C_b × V_b calculation to determine unknown molarity",
        visualAction: "Display balanced stoichiometric formula and calculated analyte molarity",
        narration: "Using the molar relationship C_a times V_a equals C_b times V_b, we divide the base moles by acid volume to find the exact concentration of 0.100 moles per litre.",
        measurement: "C_a = 0.100 mol/L"
      }
    ];
  }

  if (taskType === "engine_assembly") {
    return [
      {
        stepNumber: 1,
        title: "Mount Engine Cylinder Block and Inspect Main Journals",
        operation: "Position cast iron cylinder block and clean all bearing saddles",
        visualAction: "Cylinder block positioned on engine stand with 4 cylinder sleeves visible",
        narration: "We begin by mounting the clean cylinder block on the engine assembly stand and inspecting the crankshaft bearing saddles.",
        measurement: "Bore: 85 mm, 4 In-line Cylinders"
      },
      {
        stepNumber: 2,
        title: "Install Crankshaft and Torque Main Bearing Caps",
        operation: "Lubricate journal bearings, position crankshaft, and torque main bolts to 75 Nm",
        visualAction: "Forged crankshaft seated in block with lower bearing caps torqued",
        narration: "We coat the main bearings with assembly lubricant, seat the forged crankshaft, and torque the main bearing caps to 75 Newton meters.",
        measurement: "Torque: 75 Nm"
      },
      {
        stepNumber: 3,
        title: "Stagger Piston Rings and Insert Piston-Rod Assemblies",
        operation: "Stagger ring gaps 120° apart; compress rings and slide into cylinder bores",
        visualAction: "Pistons and connecting rods inserted down cylinder bores",
        narration: "Piston ring gaps must be staggered 120 degrees apart to prevent combustion gas blow-by. We compress the rings and carefully guide each piston down its cylinder bore.",
        measurement: "Gap Stagger: 120°"
      },
      {
        stepNumber: 4,
        title: "Mate Connecting Rods to Crankshaft Throws",
        operation: "Attach connecting rod caps and torque rod bolts to 50 Nm",
        visualAction: "Connecting rod lower journals bolted to crankshaft offset throws",
        narration: "Each connecting rod is coupled to its corresponding crankshaft journal and torqued to 50 Newton meters.",
        measurement: "Torque: 50 Nm"
      },
      {
        stepNumber: 5,
        title: "Mount Cylinder Head, Camshaft, and Valvetrain",
        operation: "Install cylinder head gasket, overhead camshaft, and spring-loaded poppet valves",
        visualAction: "Overhead camshaft and valves positioned above combustion chamber",
        narration: "We fit the cylinder head gasket, install the overhead camshaft, and seat the intake and exhaust valves, aligning the timing belt at Top Dead Center.",
        measurement: "Timing: TDC Aligned"
      },
      {
        stepNumber: 6,
        title: "Verify Four-Stroke Otto Combustion Cycle",
        operation: "Cycle engine through Intake, Compression, Power, and Exhaust strokes",
        visualAction: "Animated strokes showing reciprocating piston, valve actuation, and spark ignition",
        narration: "Finally, we rotate the engine through all four strokes: Intake draws air and fuel, Compression pressurizes the mixture, Power fires the spark plug driving the piston down, and Exhaust expels burnt gases.",
        measurement: "Displacement: 1,997 cc (2.0 L)"
      }
    ];
  }

  if (taskType === "building_site_plan") {
    return [
      {
        stepNumber: 1,
        title: "Delineate Cadastral Boundary Dimensions",
        operation: "Survey and plot 30.0m frontage by 20.0m depth property boundary",
        visualAction: "Plot perimeter rectangle of 30m x 20m rendered with dimension callouts",
        narration: "First, we survey and lay out the legal property boundary: 30 metres frontage by 20 metres depth, giving a total plot area of 600 square metres.",
        measurement: "Plot Area: 600 m² (30m × 20m)"
      },
      {
        stepNumber: 2,
        title: "Establish Mandatory Statutory 3.0m Boundary Setbacks",
        operation: "Offset 3.0m setback perimeter inside all plot boundaries",
        visualAction: "Dotted amber boundary offset 3.0m inside plot perimeter",
        narration: "According to municipal building regulations, we establish a mandatory 3.0-metre setback on all boundaries. This creates a permissible building envelope of 336 square metres.",
        measurement: "Permissible Envelope: 24m × 14m = 336 m²"
      },
      {
        stepNumber: 3,
        title: "Position Residential Building Footprint Within Envelope",
        operation: "Place 15.0m × 10.0m structure observing all setback clearances",
        visualAction: "Green building footprint positioned centrally inside the amber setback line",
        narration: "We position our proposed 15 by 10 metre residential dwelling strictly within the permissible envelope, maintaining at least 3 metres clearance from every property boundary.",
        measurement: "Footprint = 150 m², Plot Coverage = 25%"
      },
      {
        stepNumber: 4,
        title: "Align Driveway Access and Cartographic North Orientation",
        operation: "Plot 6.0m vehicular ingress from public road and True North cartographic arrow",
        visualAction: "Driveway access road rendered at bottom and red North arrow rendered at top right",
        narration: "Finally, we orient the site plan with a True North arrow and connect a 6-metre paved driveway to the public access road.",
        measurement: "Access: 6.0m Roadway, Orientation: 000° North"
      }
    ];
  }

  // Generic dynamic fallback for any other experiment or construction
  const steps = sol.stepByStepSolution || [];
  return [
    {
      stepNumber: 1,
      title: "Equipment Inspection & Baseline Zero-Point Calibration",
      operation: steps[0] || `Inspect apparatus and calibrate baseline parameters for "${query}".`,
      visualAction: "Render structural apparatus framework and baseline instruments",
      narration: `We begin by inspecting our apparatus, verifying safety protocols, and setting our baseline reference point for ${query}.`,
      measurement: "Zero-Point Calibrated"
    },
    {
      stepNumber: 2,
      title: "Assembly & Primary Component Interconnection",
      operation: steps[1] || "Mount core operational specimens and connect signal or material feeds.",
      visualAction: "Seat primary components and establish structural or electrical connections",
      narration: "Next, we mount the core operational components, making sure all connections and mounting fixtures are secure.",
      measurement: "Assembly Integrity: 100%"
    },
    {
      stepNumber: 3,
      title: "Stimulus Application & Controlled Operation",
      operation: steps[2] || "Apply controlled input and observe system response.",
      visualAction: "Activate operational cycle and display dynamic response indicators",
      narration: "We apply our controlled stimulus and monitor the system response in real time as the operation proceeds.",
      measurement: "Active Operational State"
    },
    {
      stepNumber: 4,
      title: "Empirical Telemetry Capture & Precision Measurement",
      operation: steps[3] || "Record experimental measurements and telemetry data.",
      visualAction: "Display digital telemetry readings and measurement parameter readouts",
      narration: "We capture high-precision empirical measurements and compare our observed telemetry against theoretical standards.",
      measurement: sol.formulaWorking ? sol.formulaWorking.split("\n")[0] : "Empirical Telemetry OK"
    },
    {
      stepNumber: 5,
      title: "Verification & Principle Validation",
      operation: steps[4] || "Validate results against standard curriculum benchmarks and secure apparatus.",
      visualAction: "Display verification seal and final summary conclusions",
      narration: "Finally, we verify that the observed findings conform to the underlying scientific principles, and we document our experimental conclusions.",
      measurement: "Verification: Complete"
    }
  ];
}

/**
 * Context-aware learner assistance for questions asked during practical activities.
 * Connects to Dipa behind the scenes to provide instant, specific guidance.
 */
export async function answerPracticalQuestion(
  solution: DipaPracticalSolution,
  userQuestion: string,
  context?: { activeStep?: number; placedPartsCount?: number; totalPartsCount?: number }
): Promise<string> {
  const q = userQuestion.trim();
  if (!q) return "Please ask a question about this practical activity, experiment, or procedure.";

  // 1. Try Dipa chat client
  try {
    const isTest = (typeof process !== "undefined" && process.env?.NODE_ENV === "test") || (typeof import.meta !== "undefined" && (import.meta as any).env?.MODE === "test");
    if (!isTest) {
      const askPromise = askDipa({
        messages: [
          {
            role: "system",
            content: `You are Dipa, providing context-aware guidance inside the Adesua Practical Studio.
Active Practical: "${solution.summary}"
Discipline: ${solution.matchedDiscipline}
Task Type: ${solution.taskType}
Stage: ${solution.educationalStageNote}
Active Demonstration Step: Step ${((context?.activeStep ?? 0) + 1)}
Parts Status: ${context?.placedPartsCount ?? 0}/${context?.totalPartsCount ?? (solution.parts?.length || 0)} placed.
Write concise, accurate, and practically instructive responses. Explain the scientific, mathematical, or vocational rationale clearly.`
          },
          {
            role: "user",
            content: q
          }
        ],
        activity_topic: solution.summary,
        activity_type: solution.taskType,
        prompt: q,
      });

      const timeoutPromise = new Promise<{ reply: string }>((_, reject) =>
        setTimeout(() => reject(new Error("askDipa practical timeout")), 2000)
      );

      const res = await Promise.race([askPromise, timeoutPromise]);

      if (res?.reply && res.reply.trim()) {
        return res.reply.trim();
      }
    }
  } catch (err) {
    console.warn("[Practical Intelligence] askDipa request notice:", err);
  }

  // 2. Offline contextual intelligence
  const qLower = q.toLowerCase();

  if (qLower.includes("why") && (qLower.includes("ground") || qLower.includes("earth"))) {
    return "Earthing or connecting ground first provides a zero-volt potential reference plane and dissipates static charges, protecting sensitive electronic components from electrostatic discharge (ESD) and preventing electrical shock.";
  }

  if (qLower.includes("back bearing") || (qLower.includes("reverse") && qLower.includes("bearing"))) {
    return `In navigation and surveying, the back bearing is the reverse angle from destination to origin. If your forward bearing is θ < 180°, Back Bearing = θ + 180°. If forward bearing is θ ≥ 180°, Back Bearing = θ - 180°. For 054°, Back Bearing = 054° + 180° = 234°.`;
  }

  if (qLower.includes("ring") || qLower.includes("stagger") || qLower.includes("piston")) {
    return "Piston ring gaps are staggered 120° apart around the piston circumference to prevent combustion blow-by gases and engine oil from escaping into the crankcase through aligned gaps.";
  }

  if (qLower.includes("setback") || qLower.includes("boundary") || qLower.includes("statutory")) {
    return "Statutory 3.0m building setbacks are required by town planning codes to ensure fire separation distances between buildings, allow vehicular and pedestrian emergency access, provide natural light and ventilation, and maintain room for underground municipal utilities.";
  }

  if (qLower.includes("indicator") || qLower.includes("phenolphthalein") || qLower.includes("color") || qLower.includes("colour")) {
    return "Phenolphthalein is an acid-base indicator with a pH transition range between 8.2 and 10.0. It is colorless in acidic solutions and turns pale pink at the exact equivalence endpoint where the acid has been completely neutralized by base.";
  }

  if (qLower.includes("step") || qLower.includes("next") || qLower.includes("how to") || qLower.includes("what should i do")) {
    const steps = solution.stepByStepSolution || [];
    return `For this activity (${solution.summary}), here is the recommended sequence:\n${steps.slice(0, 4).join("\n")}`;
  }

  if (qLower.includes("formula") || qLower.includes("calculate") || qLower.includes("equation")) {
    return `Governing relationship for this practical:\n${solution.formulaWorking || "Refer to the formula working panel in the telemetry sidebar."}`;
  }

  return `Regarding "${q}" in ${solution.summary}: The primary principle is to maintain systematic calibration, follow proper assembly sequence, and verify each measurement against standard tolerances (${solution.formulaWorking ? solution.formulaWorking.split("\n")[0] : "as detailed in the steps"}).`;
}

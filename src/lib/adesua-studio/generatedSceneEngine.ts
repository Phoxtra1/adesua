import { askDipa } from "@/services/dipaChatService";
import type { EducationLevel, DisciplineId } from "./adesuaStudioData";
import type {
  DipaPracticalSolution,
  GeneratedPracticalScene,
  GeneratedSceneObject,
  GeneratedSceneTarget,
  GeneratedSceneComponent,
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
  const targetIds = new Set(targets.map((item) => item.id));
  const constructionSteps: GeneratedConstructionStep[] = Array.isArray(raw.constructionSteps)
    ? raw.constructionSteps.map((step: any, index: number) => ({
        id: safeId(step?.id, `stage-${index + 1}`),
        title: String(step?.title || `Stage ${index + 1}`).slice(0, 120),
        explanation: String(step?.explanation || step?.instruction || "").trim().slice(0, 1200),
        objectIds: Array.isArray(step?.objectIds) ? step.objectIds.map(String).filter((id: string) => objectIds.has(id)) : [],
        partIds: Array.isArray(step?.partIds) ? step.partIds.map(String).filter((id: string) => components.some((component) => component.id === id) || targets.some((target) => target.expectedPartId === id)) : [],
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
    components,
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

  // Dimensioned site-plan fallback retains the ordered drafting workflow and learner-supplied plot dimensions.
  if (/\bsite plan\b|\bsite layout\b/.test(q)) {
    const dimensions = q.match(/(\d+(?:\.\d+)?)\s*m\s*(?:by|x|×)\s*(\d+(?:\.\d+)?)\s*m/);
    const length = dimensions ? dimensions[1] : "30";
    const width = dimensions ? dimensions[2] : "20";
    const names = [
      "North plot boundary", "East plot boundary", "South plot boundary", "West plot boundary",
      "Length dimension: " + length + " m", "Width dimension: " + width + " m",
      "Setback clearance envelope", "Building footprint", "Access road and north arrow",
    ];
    const ids = [
      "site-part-boundary-north", "site-part-boundary-east", "site-part-boundary-south", "site-part-boundary-west",
      "site-part-dimension-length", "site-part-dimension-width", "site-part-clearance", "site-part-building", "site-part-access",
    ];
    const components = names.map((name, index) => component(ids[index], name, index < 4 ? "roundRect" : "rect", name, "Civil drafting"));
    const objects = [
      object("site-boundary-top", "Northern plot boundary", "line", 12, 16, 76, 3, "The first boundary starts at the north-west corner of the plot."),
      object("site-boundary-east", "Eastern plot boundary", "line", 88, 16, 3, 66),
      object("site-boundary-south", "Southern plot boundary", "line", 12, 82, 76, 3),
      object("site-boundary-west", "Western plot boundary", "line", 12, 16, 3, 66),
      object("site-dimension-length", "Length dimension", "arrow", 22, 8, 56, 4, length + " m"),
      object("site-dimension-width", "Width dimension", "arrow", 91, 25, 4, 48, width + " m"),
      object("site-clearance-envelope", "Setback clearance envelope", "outlineRect", 27, 31, 46, 38),
      object("site-building-footprint", "Building footprint", "rect", 38, 40, 24, 20),
      object("site-access-road", "Access road and north arrow", "arrow", 5, 48, 16, 8),
    ];
    const steps: StepSpec[] = [
      { title: "Set the drawing scale", explanation: "Convert the real plot dimensions to drawing dimensions using the stated scale before drawing any boundary.", objectIds: ["site-dimension-length", "site-dimension-width"] },
      { title: "Draw the first plot boundary", explanation: "Start at the north-west corner and draw the northern boundary to scale.", objectIds: ["site-boundary-top"] },
      { title: "Draw the eastern boundary", explanation: "From the north-east corner, draw the eastern boundary perpendicular to the first boundary.", objectIds: ["site-boundary-east"] },
      { title: "Draw the southern boundary", explanation: "Draw the southern boundary parallel to the northern boundary, keeping the correct plot width.", objectIds: ["site-boundary-south"] },
      { title: "Close the plot boundary", explanation: "Draw the western boundary and confirm that all four corners connect.", objectIds: ["site-boundary-west"] },
      { title: "Add dimensions", explanation: "Label the plot length as " + length + " m and the plot width as " + width + " m.", objectIds: ["site-dimension-length", "site-dimension-width"], partIds: ["site-part-dimension-length", "site-part-dimension-width"] },
      { title: "Establish a clearance envelope", explanation: "Apply the relevant local authority setback requirements before positioning a building.", objectIds: ["site-clearance-envelope"], partIds: ["site-part-clearance"] },
      { title: "Position the building footprint", explanation: "Place the building footprint within the compliant clearance envelope.", objectIds: ["site-building-footprint"], partIds: ["site-part-building"] },
      { title: "Add access and orientation", explanation: "Show the access route and north arrow, then review the completed site plan.", objectIds: ["site-access-road"], partIds: ["site-part-access"] },
    ];
    return makeScene({ title: "Dimensioned Building Site Plan", discipline: "civil", sceneKind: "diagram", components, objects, steps, objective: "Draft a " + length + " m by " + width + " m site plan at the requested scale, with dimensions, a building footprint and a clearance envelope." });
  }

  if (/\bcontour(?:\s+lines?)?\b/.test(q)) {
    const components = [
      component("geo-part-index-contour", "Index contour", "contour", "A labelled contour at a regular index interval.", "Geography"),
      component("geo-part-intermediate", "Intermediate contour", "contour", "A line between index contours.", "Geography"),
      component("geo-part-height", "Spot height", "circle", "A measured elevation point.", "Geography"),
    ];
    const objects = [
      object("hill-profile", "Hill profile", "mountain", 10, 12, 80, 65),
      object("contour-1", "First contour line", "contour", 18, 60, 60, 5, "A closed contour line joining points of equal elevation."),
      object("contour-2", "Second contour line", "contour", 27, 50, 44, 5),
      object("contour-3", "Third contour line", "contour", 36, 40, 28, 5),
      object("contour-index-label", "Index contour label", "text", 42, 34, 20, 8),
      object("spot-height", "Spot height", "circle", 49, 46, 4, 4),
    ];
    const steps: StepSpec[] = [
      { title: "Read the elevation data", explanation: "Identify the contour interval and note the elevation values that must be represented.", objectIds: ["hill-profile"] },
      { title: "Draw the first contour", explanation: "Join points of equal elevation with a smooth closed line; do not allow the line to cross itself.", objectIds: ["contour-1"] },
      { title: "Add intermediate contours", explanation: "Draw the intermediate contour lines at the correct vertical interval.", objectIds: ["contour-2", "contour-3"], partIds: ["geo-part-intermediate"] },
      { title: "Mark the index contour", explanation: "Emphasise and label each index contour so the elevation pattern is easy to read.", objectIds: ["contour-index-label"], partIds: ["geo-part-index-contour"] },
      { title: "Add spot heights", explanation: "Place spot heights only where a measured elevation is supplied.", objectIds: ["spot-height"], partIds: ["geo-part-height"] },
      { title: "Check the landform", explanation: "Check contour spacing, closed lines and the resulting slope pattern against the elevation data.", objectIds: ["hill-profile", "contour-1", "contour-2", "contour-3", "contour-index-label", "spot-height"], partIds: ["geo-part-index-contour", "geo-part-intermediate", "geo-part-height"] },
    ];
    return makeScene({ title: "Contour-Line Construction", discipline: "geography", sceneKind: "diagram", components, objects, steps });
  }

  if (/\btriangle\b|\bvertices?\b|coordinate grid/.test(q)) {
    const components = [
      component("vertex-a", "Vertex A", "circle", "First draggable vertex of the triangle.", "Mathematics"),
      component("vertex-b", "Vertex B", "circle", "Second draggable vertex of the triangle.", "Mathematics"),
      component("vertex-c", "Vertex C", "circle", "Third draggable vertex of the triangle.", "Mathematics"),
    ];
    const objects = [
      object("coordinate-grid", "Coordinate grid", "contour", 5, 5, 90, 90, "Cartesian coordinate grid for constructing a triangle."),
      object("triangle-outline", "Triangle outline", "polygon", 25, 25, 50, 48, "The triangle updates as the learner moves its three vertices."),
    ];
    const steps: StepSpec[] = [
      { title: "Place the first vertex", explanation: "Place vertex A at a coordinate point and read its x and y values.", objectIds: ["coordinate-grid"], partIds: ["vertex-a"] },
      { title: "Place the second vertex", explanation: "Place vertex B at a different coordinate point to form the first side.", partIds: ["vertex-b"] },
      { title: "Place the third vertex", explanation: "Place vertex C away from the first two points to complete the triangle.", objectIds: ["triangle-outline"], partIds: ["vertex-c"] },
      { title: "Measure the sides and angles", explanation: "Calculate all three side lengths and interior angles from the vertex coordinates.", objectIds: ["triangle-outline"] },
      { title: "Calculate the area", explanation: "Use the coordinate-area formula or base times perpendicular height divided by two.", objectIds: ["coordinate-grid"] },
    ];
    return makeScene({ title: "Interactive Triangle Construction", discipline: "math", sceneKind: "geometry", components, objects, steps, noTargets: true, objective: "Construct a triangle by moving three vertices on a coordinate grid and observe its measurements and area update." });
  }

  if (/\btruss bridge\b|\bbridge assembly\b|\bbuilding a small bridge\b/.test(q)) {
    const names = ["Main lower beam", "Upper beam", "Left diagonal brace", "Right diagonal brace", "Crossbeam", "Deck beam", "Left support", "Right support", "Joint connector"];
    const ids = ["bridge-part-lower-beam", "bridge-part-upper-beam", "bridge-part-left-brace", "bridge-part-right-brace", "bridge-part-crossbeam", "bridge-part-deck-beam", "bridge-part-left-support", "bridge-part-right-support", "bridge-part-joint"];
    const components = names.map((name, index) => component(ids[index], name, "roundRect", "Draggable structural member: " + name, "Civil engineering"));
    const objects = [
      object("bridge-span", "Bridge span", "line", 10, 55, 80, 5),
      object("bridge-left-support", "Left abutment", "rect", 12, 62, 8, 23),
      object("bridge-right-support", "Right abutment", "rect", 80, 62, 8, 23),
      object("bridge-truss", "Truss frame", "polygon", 20, 20, 60, 42),
      object("bridge-joints", "Connection joints", "circle", 24, 28, 52, 38),
    ];
    const steps: StepSpec[] = names.map((name, index) => ({
      title: ["Prepare the supports", "Install the lower beam", "Fit the upper beam", "Connect the diagonal braces", "Install the crossbeam", "Fit the bridge deck", "Secure the left support", "Secure the right support", "Inspect each joint"][index],
      explanation: "Install " + name.toLowerCase() + " in the correct location. Keep each connection aligned and verify the joint before proceeding.",
      objectIds: index === 0 ? ["bridge-left-support", "bridge-right-support"] : index < 4 ? ["bridge-truss"] : ["bridge-span", "bridge-joints"],
      partIds: [ids[index]],
    }));
    return makeScene({ title: "Interactive Truss Bridge Assembly", discipline: "civil", sceneKind: "assembly", components, objects, steps, renderMode: "3d", objective: "Assemble a truss bridge from separate beams, braces, joints and supports. The learner places and connects each component." });
  }

  if (/desktop computer|personal computer|pc assembly|computer assembly|assemble a computer/.test(q)) {
    const names = ["CPU", "DDR5 RAM module", "M.2 NVMe SSD", "Graphics card", "CPU cooler", "Power supply unit", "Power cables"];
    const ids = ["pc-part-cpu", "pc-part-ram", "pc-part-ssd", "pc-part-gpu", "pc-part-cooler", "pc-part-psu", "pc-part-cables"];
    const shapes: GeneratedSceneShape[] = ["cube", "rect", "rect", "cube", "cylinder", "cube", "line"];
    const components = names.map((name, index) => component(ids[index], name, shapes[index], "Computer component: " + name, "ICT hardware"));
    const objects = [
      object("pc-motherboard", "Motherboard", "rect", 20, 26, 60, 50),
      object("pc-case", "Computer case", "roundRect", 8, 8, 84, 84),
      object("pc-cpu-socket", "CPU socket", "rect", 38, 40, 15, 14),
      object("pc-memory-slots", "Memory slots", "rect", 57, 38, 8, 26),
      object("pc-storage-slot", "M.2 storage slot", "line", 34, 68, 30, 3),
    ];
    const steps: StepSpec[] = [
      { title: "Prepare the case and motherboard", explanation: "Check the case, mounting points and motherboard standoffs before installing components.", objectIds: ["pc-case", "pc-motherboard"] },
      { title: "Install the CPU", explanation: "Align the CPU with the socket marker, lower it without force and secure the retention mechanism.", objectIds: ["pc-cpu-socket"], partIds: ["pc-part-cpu"] },
      { title: "Install the memory", explanation: "Open the DIMM latches, align the RAM notch and press evenly until both latches engage.", objectIds: ["pc-memory-slots"], partIds: ["pc-part-ram"] },
      { title: "Install the SSD", explanation: "Insert the M.2 SSD at the specified angle and secure it with the correct retaining screw.", objectIds: ["pc-storage-slot"], partIds: ["pc-part-ssd"] },
      { title: "Install the graphics card", explanation: "Fit the graphics card into the correct PCIe slot and secure its bracket.", objectIds: ["pc-motherboard"], partIds: ["pc-part-gpu"] },
      { title: "Mount the CPU cooler", explanation: "Apply the cooler manufacturer's thermal interface instructions and tighten the cooler evenly.", objectIds: ["pc-motherboard"], partIds: ["pc-part-cooler"] },
      { title: "Install the power supply", explanation: "Mount the PSU securely and route its cables without obstructing airflow.", objectIds: ["pc-case"], partIds: ["pc-part-psu"] },
      { title: "Connect and verify power", explanation: "Connect the required power cables, inspect clearances and complete a safe first-boot check.", objectIds: ["pc-case", "pc-motherboard"], partIds: ["pc-part-cables"] },
    ];
    return makeScene({ title: "Desktop Computer Assembly", discipline: "ict", sceneKind: "assembly", components, objects, steps, objective: "Install computer components in sequence and verify the assembly safely." });
  }

  if (/volcano|eruption|magma/.test(q)) {
    const names = ["Magma chamber", "Main vent", "Crater", "Lava flow", "Ash cloud"];
    const ids = ["volcano-part-magma", "volcano-part-vent", "volcano-part-crater", "volcano-part-lava", "volcano-part-ash"];
    const shapes: GeneratedSceneShape[] = ["ellipse", "line", "ellipse", "arrow", "ellipse"];
    const components = names.map((name, index) => component(ids[index], name, shapes[index], "Volcanic structure: " + name, "Geography"));
    const objects = [
      object("volcano-cone", "Volcanic cone", "volcano", 18, 22, 64, 66),
      object("volcano-magma", "Magma chamber", "ellipse", 42, 73, 18, 13),
      object("volcano-main-vent", "Main vent", "line", 48, 34, 4, 42),
      object("volcano-crater", "Crater", "ellipse", 43, 20, 14, 8),
      object("volcano-lava", "Lava flow", "arrow", 68, 38, 20, 6),
      object("volcano-ash", "Ash cloud", "ellipse", 48, 5, 26, 12),
    ];
    const steps = genericSteps("volcano cross-section", objects.map((item) => item.id), ids);
    return makeScene({ title: "Volcano Cross-section", discipline: "geography", sceneKind: "volcano_cross_section", components, objects, steps });
  }

  if (/flower/.test(q)) {
    const names = ["Petal", "Sepal", "Stigma", "Anther", "Filament", "Style", "Ovary"];
    const ids = names.map((_, index) => "flower-part-" + (index + 1));
    const components = names.map((name, index) => component(ids[index], name, "ellipse", "Flower structure: " + name, "Biology"));
    const objects = names.map((name, index) => object("flower-object-" + (index + 1), name, index < 2 ? "ellipse" : "circle", 15 + index * 10, 25 + (index % 3) * 12, 12, 12));
    const steps = genericSteps("flower anatomy", objects.map((item) => item.id), ids);
    return makeScene({ title: "Flower Structure and Reproductive Parts", discipline: "science", sceneKind: "diagram", components, objects, steps });
  }

  if (/solar system|planets/.test(q)) {
    const names = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
    const ids = names.map((_, index) => "solar-part-" + (index + 1));
    const components = names.map((name, index) => component(ids[index], name, "sphere", "Planet in the Solar System: " + name, "Astronomy"));
    const objects: GeneratedSceneObject[] = [
      object("sun", "Sun", "sphere", 45, 45, 10, 10),
      ...names.map((name, index) => object("planet-orbit-" + (index + 1), name + " orbit", "orbit", 8 + index * 8, 8 + index * 8, 18 + index * 2, 18 + index * 2)),
    ];
    const steps = genericSteps("solar system", objects.map((item) => item.id), ids);
    return makeScene({ title: "Solar System Model", discipline: "science", sceneKind: "diagram", components, objects, steps, renderMode: "3d" });
  }

  if (/water cycle/.test(q)) {
    const names = ["Evaporation", "Condensation", "Precipitation", "Collection"];
    const ids = ["water-part-evaporation", "water-part-condensation", "water-part-precipitation", "water-part-collection"];
    const components = names.map((name, index) => component(ids[index], name, "arrow", "Water-cycle process: " + name, "Geography"));
    const objects = [
      object("ocean", "Ocean", "layer", 5, 65, 90, 25),
      object("clouds", "Clouds", "ellipse", 42, 18, 34, 16),
      object("rain", "Rainfall", "line", 70, 37, 6, 24),
      object("vapour", "Water vapour", "arrow", 25, 37, 7, 24),
    ];
    const steps = genericSteps("water cycle", objects.map((item) => item.id), ids);
    return makeScene({ title: "Water Cycle", discipline: "science", sceneKind: "diagram", components, objects, steps });
  }

  if (/animal cell|plant cell|cell structure|organell|biology|\bcell\b/.test(q)) {
    const names = ["Cell membrane", "Cytoplasm", "Nucleus", "Mitochondrion"];
    const ids = ["cell-part-membrane", "cell-part-cytoplasm", "cell-part-nucleus", "cell-part-mitochondrion"];
    const components = names.map((name, index) => component(ids[index], name, "ellipse", "Animal-cell structure: " + name, "Biology"));
    const objects = names.map((name, index) => object("cell-object-" + (index + 1), name, "ellipse", 15 + index * 18, 30 + (index % 2) * 20, 18, 16));
    const steps = genericSteps("animal cell", objects.map((item) => item.id), ids);
    return makeScene({ title: "Animal Cell Structure", discipline: "science", sceneKind: "diagram", components, objects, steps });
  }

  if (/plant|photosynthesis|crop|seed/.test(q)) {
    const names = ["Roots", "Stem", "Leaves", "Flower"];
    const ids = ["plant-part-roots", "plant-part-stem", "plant-part-leaves", "plant-part-flower"];
    const components = names.map((name, index) => component(ids[index], name, index === 0 ? "line" : "plant", "Plant structure: " + name, "Biology"));
    const objects = names.map((name, index) => object("plant-object-" + (index + 1), name, "plant", 15 + index * 18, 25 + (index % 2) * 22, 16, 22));
    return makeScene({ title: "Plant Structure and Function", discipline: "science", sceneKind: "diagram", components, objects, steps: genericSteps("plant structure", objects.map((item) => item.id), ids) });
  }

  if (/circuit|electric|switch|battery|resistor/.test(q)) {
    const names = ["Battery", "Connecting wire", "Switch", "Lamp"];
    const ids = ["circuit-part-battery", "circuit-part-wire", "circuit-part-switch", "circuit-part-lamp"];
    const components = names.map((name, index) => component(ids[index], name, "rect", "Circuit component: " + name, "ICT"));
    const objects = names.map((name, index) => object("circuit-object-" + (index + 1), name, "rect", 15 + index * 18, 40, 16, 16));
    return makeScene({ title: "Electrical Circuit Model", discipline: "ict", sceneKind: "assembly", components, objects, steps: genericSteps("electrical circuit", objects.map((item) => item.id), ids) });
  }

  const components = [component("fallback-part-main", "Main structure", "cube"), component("fallback-part-support", "Supporting element", "rect")];
  const objects = [object("fallback-main", "Main structure", "rect", 22, 25, 26, 30), object("fallback-support", "Supporting element", "line", 58, 42, 22, 4)];
  return makeScene({ title: "Practical Model: " + query.slice(0, 55), discipline: "science", sceneKind: "diagram", components, objects, steps: genericSteps("the practical model", objects.map((item) => item.id), components.map((item) => item.id)) });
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

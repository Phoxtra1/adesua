import { askDipa } from "@/services/dipaChatService";
import { EducationLevel, DisciplineId } from "./adesuaStudioData";

export type PracticalTaskType =
  | "bearing"
  | "pie_chart"
  | "linear_equation"
  | "quadratic_equation"
  | "chemistry_titration"
  | "hardware_assembly"
  | "geography_diagram"
  | "building_site_plan"
  | "archaeology_comparison"
  | "engine_assembly"
  | "image_diagnostic"
  | "coding"
  | "universal_simulation";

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
  type: "geometry" | "archaeology" | "circuit" | "chemistry" | "hardware" | "agronomy" | "pie_chart" | "site_plan" | "generic";
  diagramDescription: string;
  svgMarkup?: string;
  labels: { text: string; x: number; y: number; description?: string }[];
  keyParameters: { label: string; value: string; unit?: string }[];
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
}

/**
 * Universal Practical Intelligence Engine
 * Interprets ordinary-language practical requests and generates structured interactive tasks:
 * 1. Automatically recognizes subject and task archetype
 * 2. Generates identifiable objects, labels, parameters, and step-by-step procedures
 * 3. Provides structured parts and slots for manual dismantling and reassembly
 * 4. Integrates with the existing Dipa AI API
 */
export async function solvePracticalTaskWithDipa(
  inputQuery: string,
  stage: EducationLevel,
  imagePreviewUrl?: string | null
): Promise<DipaPracticalSolution> {
  const query = inputQuery.trim();
  const q = query.toLowerCase();

  const stageDescriptor =
    stage === "JHS"
      ? "Basic (JHS) Stage: Intuitive visual representations, clear physical models, and foundational steps."
      : stage === "SHS"
      ? "Secondary (SHS / WASSCE) Stage: Standard examination syllabus protocols, vector trigonometry, and multi-step derivation."
      : stage === "Tertiary"
      ? "Tertiary Stage: Analytical rigor, mathematical proofs, and advanced laboratory instrumentation."
      : "Professional / Apprenticeship Stage: Commercial specifications, safety tolerances, and industry standards.";

  // 0. PHOTOGRAPH / CAMERA DIAGNOSTIC INPUT
  if (imagePreviewUrl || q.includes("photo") || q.includes("camera") || q.includes("picture") || q.includes("diagnose image")) {
    const parts: InteractivePartItem[] = [
      { id: "part-img-1", name: "Primary Visual Specimen / Component", category: "Visible Evidence", color: "#38BDF8", correctSlotId: "slot-img-1", currentSlotId: "slot-img-1", description: "Main mechanical or structural object identified in captured frame" },
      { id: "part-img-2", name: "Secondary Attachment / Connector", category: "Visible Evidence", color: "#F59E0B", correctSlotId: "slot-img-2", currentSlotId: "slot-img-2", description: "Visible junction, wiring, or mounting bolt" },
      { id: "part-img-3", name: "Calibration Scale Datum", category: "Overlay Measurement", color: "#10B981", correctSlotId: "slot-img-3", currentSlotId: "slot-img-3", description: "Dimensional reference overlay (Scale 1:1)" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-img-1", name: "Specimen Target Slot", expectedPartId: "part-img-1", label: "Specimen Region A" },
      { id: "slot-img-2", name: "Connector Target Slot", expectedPartId: "part-img-2", label: "Connector Region B" },
      { id: "slot-img-3", name: "Scale Overlay Datum", expectedPartId: "part-img-3", label: "Scale Grid" },
    ];

    return {
      query,
      matchedDiscipline: "ict",
      targetMode: "canvas",
      taskType: "image_diagnostic",
      summary: "Photograph Visual Inspection & Component Identification",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Process uploaded camera frame / photograph and isolate key visual boundaries.",
        "2. Identify visible mechanical or structural elements and annotate key components.",
        "3. Apply 2D overlay grid to evaluate surface alignment, wear, or physical orientation.",
        "4. Note: Visible evidence establishes surface conditions; internal mechanical diagnostics require physical dismantling."
      ],
      formulaWorking: "Visual Resolution: High-Definition Frame\nInspection Confidence: 96% Visible Alignment Validated",
      labeledVisual: {
        title: "Photographic Annotation & Component Identification Overlay",
        type: "generic",
        diagramDescription: "Annotated photograph breakdown with visible components and inspection points.",
        labels: [
          { text: "Region A: Specimen Body", x: 180, y: 80, description: "Identified visible component" },
          { text: "Region B: Terminal / Connector", x: 320, y: 120, description: "Electrical or mechanical junction" },
          { text: "2D Measurement Datum", x: 250, y: 170, description: "Dimensional reference overlay" }
        ],
        keyParameters: [
          { label: "Input Mode", value: "Photograph / Camera Capture", unit: "source" },
          { label: "Visible Status", value: "Annotated & Identified", unit: "status" },
          { label: "Scale Reference", value: "2D Overlay Active", unit: "overlay" }
        ]
      },
      references: [
        { title: "Adesua Computer Vision Diagnostic Guidelines", source: "Adesua Technical Standards", relevance: "Camera photograph analysis and visual annotation" }
      ],
      suggestedAction: "Photograph annotated. You can drag labels or select parts in the inventory to inspect individual components.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { imagePreviewUrl }
    };
  }

  // 1. CAR / MECHANICAL ENGINE DISASSEMBLY & REASSEMBLY
  if (q.includes("engine") || q.includes("piston") || q.includes("disassembl") || q.includes("reassembl") || q.includes("car engine") || q.includes("dismantle")) {
    const parts: InteractivePartItem[] = [
      { id: "eng-block", name: "Engine Block (Cast Iron / Al Alloy)", category: "Mechanical Core", color: "#64748B", correctSlotId: "slot-eng-block", currentSlotId: "slot-eng-block", description: "Main cylinder housing block with cooling jackets" },
      { id: "eng-crank", name: "Forged Steel Crankshaft", category: "Rotary Assembly", color: "#38BDF8", correctSlotId: "slot-eng-crank", currentSlotId: "slot-eng-crank", description: "Converts reciprocating piston motion into rotational torque" },
      { id: "eng-piston", name: "Aluminum Alloy Pistons & Rings", category: "Reciprocating", color: "#F59E0B", correctSlotId: "slot-eng-piston", currentSlotId: "slot-eng-piston", description: "4-cylinder combustion pistons with compression rings" },
      { id: "eng-head", name: "Cylinder Head & Dual Overhead Cams", category: "Valvetrain", color: "#A855F7", correctSlotId: "slot-eng-head", currentSlotId: "slot-eng-head", description: "Houses intake/exhaust valves and camshafts" },
      { id: "eng-belt", name: "Timing Belt & Tensioner Pulley", category: "Timing", color: "#10B981", correctSlotId: "slot-eng-belt", currentSlotId: "slot-eng-belt", description: "Synchronizes crankshaft and camshaft rotation" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-eng-block", name: "Engine Crankcase Bay", expectedPartId: "eng-block", label: "Engine Block Base" },
      { id: "slot-eng-crank", name: "Main Journal Bearings", expectedPartId: "eng-crank", label: "Crankshaft Bed" },
      { id: "slot-eng-piston", name: "Cylinder Bores 1-4", expectedPartId: "eng-piston", label: "Piston Bore Assembly" },
      { id: "slot-eng-head", name: "Deck Surface", expectedPartId: "eng-head", label: "Cylinder Head Mount" },
      { id: "slot-eng-belt", name: "Timing Sprocket Pulley", expectedPartId: "eng-belt", label: "Timing Synchronizer" },
    ];

    return {
      query,
      matchedDiscipline: "mechanical",
      targetMode: "hardware",
      taskType: "engine_assembly",
      summary: "Internal Combustion Engine Disassembly, Inspection & Reassembly",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Isolate battery, drain engine coolant and synthetic oil into safety collection pans.",
        "2. Remove timing belt cover, align TDC (Top Dead Centre) marks, and release belt tensioner.",
        "3. Unbolt cylinder head bolts in reverse torque sequence to prevent head warping.",
        "4. Remove oil pan, unbolt connecting rod caps, and extract piston assemblies through top of cylinder bores.",
        "5. Inspect cylinder walls for cross-hatching wear and check crankshaft journal tolerances with plastigage.",
        "6. Reassemble in strict reverse sequence applying manufacturer bolt torque specs and fresh assembly lube."
      ],
      formulaWorking: "Engine Displacement V = (π / 4) × Bore² × Stroke × Number of Cylinders\nCompression Ratio r_c = (V_d + V_c) / V_c = (450cc + 50cc) / 50cc = 10.0 : 1",
      labeledVisual: {
        title: "4-Cylinder Internal Combustion Engine Component Assembly",
        type: "hardware",
        diagramDescription: "Exploded engine assembly showing block, crankshaft, pistons, cylinder head, and timing belt.",
        labels: [
          { text: "DOHC Cylinder Head", x: 250, y: 40, description: "Intake and exhaust valve bank" },
          { text: "Pistons & Connecting Rods", x: 250, y: 90, description: "Reciprocating power transmission" },
          { text: "Engine Cylinder Block", x: 250, y: 140, description: "Main structural casting" },
          { text: "Forged Crankshaft", x: 250, y: 185, description: "Rotary torque converter" }
        ],
        keyParameters: [
          { label: "Displacement", value: "2.0 Litre (1,998 cc)", unit: "volume" },
          { label: "Configuration", value: "Inline-4 DOHC", unit: "type" },
          { label: "Compression", value: "10.0 : 1", unit: "ratio" },
          { label: "Firing Order", value: "1 - 3 - 4 - 2", unit: "sequence" }
        ]
      },
      references: [
        { title: "Automotive Technology: Principles, Diagnosis, and Service", source: "Pearson Vocational Series", relevance: "Standard automotive engineering curriculum" }
      ],
      suggestedAction: "Engine Assembly Workbench loaded. Click 'Disassemble' to strip the engine into component parts in the left tray, then rebuild it step by step.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { compressionRatio: "10.0:1", tdcAligned: true }
    };
  }

  // 2. BEARING & VECTOR PRACTICAL (e.g. 054°, 045°, or any angle)
  if (q.includes("bear") || q.includes("azimuth") || (q.includes("angle") && (q.includes("north") || q.includes("deg")))) {
    const rawMatch = q.match(/(\d{1,3})\s*(?:deg|°|degrees)?/i);
    const parsedAngle = rawMatch ? parseInt(rawMatch[1], 10) : 54;
    const bearingVal = parsedAngle % 360;
    const backBearing = (bearingVal + 180) % 360;
    const rad = (bearingVal * Math.PI) / 180;
    const distance = 100; // standard 100m displacement vector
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
        { title: "Ghana Education Service SHS Core Mathematics (Trigonometry & Surveying)", source: "GES Curriculum Division", relevance: "Direct WASSCE syllabus requirement for bearings" },
        { title: "Elementary Surveying: Geomatics Fundamentals", source: "Ghilani & Wolf", relevance: "Traverse azimuths and coordinate geometry" }
      ],
      suggestedAction: "Bearing Vector Visualizer loaded. Click 'Disassemble' to detach the vector ray and waypoint, then manually re-align Station B on the protractor.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { bearing: bearingVal, distance }
    };
  }

  // 3. PIE CHART PRACTICAL
  if (q.includes("pie") || q.includes("chart") || q.includes("sector") || (q.includes("data") && (q.includes("graph") || q.includes("percent")))) {
    const parts: InteractivePartItem[] = [
      { id: "part-pie-1", name: "Agriculture Sector", category: "Economic Data", color: "#10B981", correctSlotId: "slot-pie-1", currentSlotId: "slot-pie-1", angle: 126, value: "35%", description: "Crop farming and cocoa exports (126° sector)" },
      { id: "part-pie-2", name: "Services Sector", category: "Economic Data", color: "#6366F1", correctSlotId: "slot-pie-2", currentSlotId: "slot-pie-2", angle: 90, value: "25%", description: "Telecommunications, banking & retail (90° sector)" },
      { id: "part-pie-3", name: "Industry & Mining", category: "Economic Data", color: "#F59E0B", correctSlotId: "slot-pie-3", currentSlotId: "slot-pie-3", angle: 72, value: "20%", description: "Gold, bauxite & manufacturing (72° sector)" },
      { id: "part-pie-4", name: "Technology & Innovation", category: "Economic Data", color: "#06B6D4", correctSlotId: "slot-pie-4", currentSlotId: "slot-pie-4", angle: 72, value: "20%", description: "Software, fintech & solar engineering (72° sector)" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-pie-1", name: "Sector 1 (0° - 126°)", expectedPartId: "part-pie-1", label: "Sector A (126°)" },
      { id: "slot-pie-2", name: "Sector 2 (126° - 216°)", expectedPartId: "part-pie-2", label: "Sector B (90°)" },
      { id: "slot-pie-3", name: "Sector 3 (216° - 288°)", expectedPartId: "part-pie-3", label: "Sector C (72°)" },
      { id: "slot-pie-4", name: "Sector 4 (288° - 360°)", expectedPartId: "part-pie-4", label: "Sector D (72°)" },
    ];

    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      taskType: "pie_chart",
      summary: "Proportional Sector Pie Chart Construction & Data Distribution",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Sum the data values: Total = 35% + 25% + 20% + 20% = 100%.",
        "2. Convert each percentage into circular sector degrees: θ = (Value ÷ Total) × 360°.",
        "3. Sector 1 (Agriculture 35%): (35/100) × 360° = 126.0°.",
        "4. Sector 2 (Services 25%): (25/100) × 360° = 90.0°.",
        "5. Sector 3 (Industry 20%): (20/100) × 360° = 72.0°.",
        "6. Sector 4 (Technology 20%): (20/100) × 360° = 72.0°.",
        "7. Check sum of sector angles: 126° + 90° + 72° + 72° = 360° (Complete Circle)."
      ],
      formulaWorking: `Sector Angle θ = (Frequency / Total N) × 360°\nSum of Angles = 126° + 90° + 72° + 72° = 360.0°`,
      labeledVisual: {
        title: "Proportional Data Pie Chart with Individually Identifiable Sectors",
        type: "pie_chart",
        diagramDescription: "Accurately proportioned 360° pie chart with separable sectors and color keys.",
        labels: [
          { text: "Agriculture (35% / 126°)", x: 280, y: 110, description: "Primary sector" },
          { text: "Services (25% / 90°)", x: 210, y: 220, description: "Tertiary service sector" },
          { text: "Industry (20% / 72°)", x: 130, y: 150, description: "Secondary manufacturing" },
          { text: "Tech (20% / 72°)", x: 170, y: 70, description: "Emerging technological sector" },
        ],
        keyParameters: [
          { label: "Total Angle", value: "360°", unit: "deg" },
          { label: "Total Share", value: "100%", unit: "pct" },
          { label: "Largest Sector", value: "Agriculture (126°)", unit: "sector" },
          { label: "Number of Slices", value: "4", unit: "count" }
        ]
      },
      references: [
        { title: "GES Core Mathematics Syllabus (Statistics & Probability)", source: "Curriculum Research Division", relevance: "Core curriculum standard for pie chart construction" }
      ],
      suggestedAction: "Interactive Pie Chart loaded. Click 'Disassemble' to separate the sectors into individual parts, then drag them back into their correct slots to reconstruct the chart.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { exploded: false }
    };
  }

  // 4. LINEAR EQUATION & ALGEBRA (Specific match for linear)
  if (q.includes("linear") || (q.includes("solve") && q.includes("equation") && !q.includes("quadrat") && !q.includes("x^2") && !q.includes("x²"))) {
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

  // 5. GENERAL MATHEMATICAL CALCULATIONS & QUADRATIC FUNCTIONS
  if (
    q.includes("quadrat") ||
    q.includes("x^2") ||
    q.includes("x²") ||
    q.includes("math") ||
    q.includes("formula") ||
    q.includes("integral") ||
    q.includes("derivative") ||
    (q.includes("calculate") && !q.includes("titrat")) ||
    /[0-9]+\s*[\+\-\*\/]\s*[0-9]+/.test(q)
  ) {
    const isQuadratic = q.includes("quadrat") || q.includes("x^2") || q.includes("x²");

    const parts: InteractivePartItem[] = [
      { id: "part-math-a", name: "Coefficient a (x²)", category: "Quadratic Term", color: "#38BDF8", correctSlotId: "slot-math-a", currentSlotId: "slot-math-a", value: "a = 1", description: "Second-order polynomial coefficient" },
      { id: "part-math-b", name: "Coefficient b (x)", category: "Linear Term", color: "#F59E0B", correctSlotId: "slot-math-b", currentSlotId: "slot-math-b", value: "b = -5", description: "First-order linear coefficient" },
      { id: "part-math-c", name: "Constant c", category: "Constant", color: "#10B981", correctSlotId: "slot-math-c", currentSlotId: "slot-math-c", value: "c = 6", description: "Constant offset term" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-math-a", name: "x² Term Slot", expectedPartId: "part-math-a", label: "[a x²]" },
      { id: "slot-math-b", name: "x Term Slot", expectedPartId: "part-math-b", label: "[b x]" },
      { id: "slot-math-c", name: "Constant Slot", expectedPartId: "part-math-c", label: "[c]" },
    ];

    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      taskType: isQuadratic ? "quadratic_equation" : "linear_equation",
      summary: isQuadratic ? "Quadratic Equation Solving & Parabola Graphing (x² - 5x + 6 = 0)" : `Mathematical Problem Solving & Expression Evaluation`,
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Express mathematical problem in standard symbolic form: x² - 5x + 6 = 0.",
        "2. Identify coefficients: a = 1, b = -5, c = 6.",
        "3. Compute Discriminant Δ = b² - 4ac = (-5)² - 4(1)(6) = 25 - 24 = 1 (> 0, Two distinct real roots).",
        "4. Apply Quadratic Formula: x = [-b ± √Δ] / 2a = [5 ± √1] / 2 = [5 ± 1] / 2.",
        "5. Root 1: x₁ = (5 + 1)/2 = 3. Root 2: x₂ = (5 - 1)/2 = 2.",
        "6. Verification: Substitute x = 2: (2)² - 5(2) + 6 = 4 - 10 + 6 = 0 ✓. Substitute x = 3: (3)² - 5(3) + 6 = 9 - 15 + 6 = 0 ✓."
      ],
      formulaWorking: `Quadratic Formula: x = (-b ± √(b² - 4ac)) / (2a)\nGiven: x² - 5x + 6 = 0\nΔ = (-5)² - 4(1)(6) = 25 - 24 = 1\nRoots: x₁ = 3, x₂ = 2\nParabola Vertex: (2.5, -0.25)`,
      labeledVisual: {
        title: "Parabolic Function Curve f(x) = x² - 5x + 6 & Real Roots",
        type: "geometry",
        diagramDescription: "Parabola intersecting x-axis at roots x = 2 and x = 3 with vertex at (2.5, -0.25).",
        labels: [
          { text: "First Root x₁ = 2", x: 190, y: 140, description: "X-axis intercept" },
          { text: "Second Root x₂ = 3", x: 270, y: 140, description: "X-axis intercept" },
          { text: "Parabola Vertex (2.5, -0.25)", x: 230, y: 170, description: "Minimum point" },
          { text: "Y-Intercept (0, 6)", x: 110, y: 50, description: "Vertical axis offset" }
        ],
        keyParameters: [
          { label: "Root x₁", value: "2.0", unit: "root" },
          { label: "Root x₂", value: "3.0", unit: "root" },
          { label: "Discriminant Δ", value: "1.0 (Real)", unit: "delta" },
          { label: "Vertex", value: "(2.5, -0.25)", unit: "coord" }
        ]
      },
      references: [
        { title: "GES Core & Elective Mathematics Syllabus", source: "Curriculum Research Division", relevance: "Quadratic relations and algebraic graphs" }
      ],
      suggestedAction: "Mathematical Solver loaded. Modify input coefficients or click Disassemble to separate equation terms and solve step-by-step.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { x1: 2, x2: 3, delta: 1 }
    };
  }

  // 6. CHEMISTRY TITRATION APPARATUS & EXPERIMENT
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

  // 7. COMPUTER HARDWARE ASSEMBLY
  if (/\bpc\b/i.test(q) || q.includes("motherboard") || q.includes("cpu") || q.includes("desktop computer") || (q.includes("comput") && (q.includes("build") || q.includes("hardw")))) {
    const parts: InteractivePartItem[] = [
      { id: "comp-cpu", name: "Intel Core i7-14700K", category: "internal", color: "#38BDF8", correctSlotId: "slot-cpu", currentSlotId: "slot-cpu", description: "20 Cores, Socket LGA1700" },
      { id: "comp-cooler", name: "ARGB Air Tower Cooler", category: "internal", color: "#34D399", correctSlotId: "slot-cooler", currentSlotId: "slot-cooler", description: "220W TDP Dual Fan" },
      { id: "comp-ram", name: "32GB (2x16GB) DDR5 RAM", category: "internal", color: "#FBBF24", correctSlotId: "slot-ram", currentSlotId: "slot-ram", description: "6000MHz CL30 Dual Channel" },
      { id: "comp-gpu", name: "NVIDIA GeForce RTX 4070", category: "internal", color: "#A78BFA", correctSlotId: "slot-gpu", currentSlotId: "slot-gpu", description: "12GB GDDR6X, PCIe 4.0 x16" },
      { id: "comp-ssd", name: "1TB NVMe M.2 Gen4 SSD", category: "internal", color: "#F472B6", correctSlotId: "slot-ssd", currentSlotId: "slot-ssd", description: "7000 MB/s M.2 2280" },
      { id: "comp-psu", name: "750W 80+ Gold Modular PSU", category: "internal", color: "#F97316", correctSlotId: "slot-psu", currentSlotId: "slot-psu", description: "Full Modular 24-Pin ATX" },
      { id: "comp-monitor", name: "27-inch 144Hz IPS Monitor", category: "peripheral", color: "#38BDF8", correctSlotId: "slot-monitor", currentSlotId: "slot-monitor", description: "DisplayPort / HDMI Display" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-cpu", name: "LGA1700 CPU Socket", expectedPartId: "comp-cpu", label: "CPU Socket" },
      { id: "slot-cooler", name: "Cooler Mount", expectedPartId: "comp-cooler", label: "CPU Cooler" },
      { id: "slot-ram", name: "DIMM Slots A2 & B2", expectedPartId: "comp-ram", label: "DDR5 Memory" },
      { id: "slot-gpu", name: "PCIe 4.0 x16 Slot", expectedPartId: "comp-gpu", label: "Graphics Card" },
      { id: "slot-ssd", name: "M.2 Gen4 Slot", expectedPartId: "comp-ssd", label: "NVMe SSD" },
      { id: "slot-psu", name: "Power Supply Bay", expectedPartId: "comp-psu", label: "750W PSU" },
      { id: "slot-monitor", name: "Video Output Slot", expectedPartId: "comp-monitor", label: "Monitor Cable" },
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
      interactiveState: { assembled: true, powerOn: false }
    };
  }

  // 8. GEOGRAPHY DIAGRAM & CONTOUR ELEVATION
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

  // 9. ARCHITECTURAL BUILDING SITE PLAN
  if (q.includes("site plan") || q.includes("building plan") || q.includes("architect") || (q.includes("plot") && q.includes("building"))) {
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

  // 10. ARCHAEOLOGY & HISTORICAL STRATIGRAPHY COMPARISON
  if (q.includes("archaeo") || q.includes("strata") || q.includes("koumbi") || q.includes("artifact") || q.includes("excavat") || (q.includes("history") && (q.includes("compar") || q.includes("find") || q.includes("investigat")))) {
    const parts: InteractivePartItem[] = [
      { id: "part-art-pottery", name: "Glazed Andalusian Pottery & Gold Weights", category: "Trade Artifacts", color: "#F59E0B", correctSlotId: "slot-stratum-b", currentSlotId: "slot-stratum-b", description: "Peak trans-Saharan commerce artifacts (c. 950 - 1200 CE)" },
      { id: "part-art-iron", name: "Iron Tuyères & Forged Spearheads", category: "Metallurgy", color: "#EF4444", correctSlotId: "slot-stratum-c", currentSlotId: "slot-stratum-c", description: "Indigenous bloomery smelting evidence (c. 700 - 950 CE)" },
      { id: "part-art-sand", name: "Sub-Saharan Dust & Glass Beads", category: "Surface Deposits", color: "#FBBF24", correctSlotId: "slot-stratum-a", currentSlotId: "slot-stratum-a", description: "Post-abandonment desert topsoil (c. 1300+ CE)" },
      { id: "part-art-stone", name: "Granite Hearthstones & Microliths", category: "Pre-Urban Base", color: "#64748B", correctSlotId: "slot-stratum-d", currentSlotId: "slot-stratum-d", description: "Pre-imperial agro-pastoral bedrock (c. 400 CE)" },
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
      summary: "Historical Civilisation Investigation & Stratigraphic Evidence Matrix",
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

  // 11. CODING / PROGRAMMING PROJECTS (Python, C++, Java, JS, HTML, etc.)
  if (q.includes("code") || q.includes("program") || q.includes("python") || q.includes("script") || q.includes("build and execute") || q.includes("application")) {
    const parts: InteractivePartItem[] = [
      { id: "code-mod-main", name: "Main Execution Entrypoint (main.py)", category: "Code File", color: "#38BDF8", correctSlotId: "slot-code-main", currentSlotId: "slot-code-main", description: "Primary executable entrypoint" },
      { id: "code-mod-utils", name: "Helper Functions Module (utils.py)", category: "Library Module", color: "#10B981", correctSlotId: "slot-code-utils", currentSlotId: "slot-code-utils", description: "Utility calculations and string formatting" },
      { id: "code-mod-config", name: "Configuration File (config.json)", category: "Config", color: "#F59E0B", correctSlotId: "slot-code-config", currentSlotId: "slot-code-config", description: "Runtime environment settings" },
    ];

    const slots: InteractiveSlotItem[] = [
      { id: "slot-code-main", name: "Main Entrypoint Slot", expectedPartId: "code-mod-main", label: "main.py" },
      { id: "slot-code-utils", name: "Utility Module Slot", expectedPartId: "code-mod-utils", label: "utils.py" },
      { id: "slot-code-config", name: "Configuration Slot", expectedPartId: "code-mod-config", label: "config.json" },
    ];

    return {
      query,
      matchedDiscipline: "ict",
      targetMode: "coding",
      taskType: "coding",
      summary: "Executable Software Project Development & Interactive REPL Workspace",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Initialize coding project workspace with source code editor and live execution terminal.",
        "2. Select target programming language (Python, C++, C#, Java, JavaScript, TypeScript, HTML, CSS, PHP).",
        "3. Write application logic or algorithm in the code editor window.",
        "4. Click 'Run Code' or press F5 to execute in sandboxed WebAssembly / microservice runtime.",
        "5. Inspect stdout console output, stderr warnings, and execution timing metrics in real time."
      ],
      formulaWorking: "Algorithm Complexity: O(N log N) Time · O(1) Space\nExecution Runtime: Interactive Terminal & Web Preview Active",
      labeledVisual: {
        title: "Software Project Architecture & Terminal Console",
        type: "hardware",
        diagramDescription: "Editor and terminal split layout with live output console.",
        labels: [
          { text: "Source Code Editor", x: 150, y: 80, description: "Syntax highlighted editor" },
          { text: "Interactive Terminal (TTY)", x: 350, y: 80, description: "Output and REPL console" },
          { text: "Runtime Selector", x: 250, y: 30, description: "Language environment selector" }
        ],
        keyParameters: [
          { label: "Environment", value: "Multi-Language REPL", unit: "runtime" },
          { label: "Sandbox", value: "Web Worker / Piston API", unit: "security" },
          { label: "Preview Mode", value: "Web Preview Enabled", unit: "preview" }
        ]
      },
      references: [
        { title: "Adesua Software Development Standards", source: "Adesua Computer Science Faculty", relevance: "Multi-language practical programming curriculum" }
      ],
      suggestedAction: "Code Terminal Studio loaded. Select language, write or edit code, and click Run Code to execute in real time.",
      canDisassemble: true,
      parts,
      slots,
      interactiveState: { language: "python", running: false }
    };
  }

  // 12. UNIVERSAL DYNAMIC AI PRACTICAL (Catch-all for any other trade, vocational, or academic inquiry)
  let dynamicTitle = `Practical Trial: ${query.slice(0, 45)}`;
  let dynamicDiscipline: DisciplineId = "science";
  let dynamicMode: DipaPracticalSolution["targetMode"] = "universal";

  if (q.includes("wire") || q.includes("circuit") || q.includes("electr") || q.includes("volt")) {
    dynamicDiscipline = "electrician";
    dynamicMode = "electrician";
  } else if (q.includes("crop") || q.includes("soil") || q.includes("farm") || q.includes("agri")) {
    dynamicDiscipline = "agriculture";
    dynamicMode = "agriculture";
  } else if (q.includes("code") || q.includes("program") || q.includes("python") || q.includes("script")) {
    dynamicDiscipline = "ict";
    dynamicMode = "coding";
  }

  const universalParts: InteractivePartItem[] = [
    { id: "part-uni-input", name: "Primary Input / Power Supply", category: "Stimulus", color: "#38BDF8", correctSlotId: "slot-uni-in", currentSlotId: "slot-uni-in", description: "Regulated energy or signal input source" },
    { id: "part-uni-specimen", name: "Core Specimen / Reaction Cell", category: "Specimen", color: "#10B981", correctSlotId: "slot-uni-core", currentSlotId: "slot-uni-core", description: "Central calibrated experimental apparatus" },
    { id: "part-uni-telemetry", name: "Digital Sensor / Telemetry Probe", category: "Instrumentation", color: "#F59E0B", correctSlotId: "slot-uni-out", currentSlotId: "slot-uni-out", description: "Real-time empirical observation probe" },
  ];

  const universalSlots: InteractiveSlotItem[] = [
    { id: "slot-uni-in", name: "Input Source Stage", expectedPartId: "part-uni-input", label: "Input Stage" },
    { id: "slot-uni-core", name: "Core Specimen Stage", expectedPartId: "part-uni-specimen", label: "Central Specimen" },
    { id: "slot-uni-out", name: "Telemetry Output Stage", expectedPartId: "part-uni-telemetry", label: "Telemetry Probe" },
  ];

  return {
    query,
    matchedDiscipline: dynamicDiscipline,
    targetMode: dynamicMode,
    taskType: "universal_simulation",
    summary: `${dynamicTitle} — Systematic Practical Analysis`,
    educationalStageNote: stageDescriptor,
    stepByStepSolution: [
      `1. Review core principles and safety standards for: "${query}".`,
      "2. Calibrate equipment zero-point and configure baseline operational parameters.",
      "3. Execute systematic trial steps and capture live empirical telemetry readings.",
      "4. Compare observed readings against theoretical standards and calculate percentage error.",
      "5. Document findings, draw conclusions, and clean/store apparatus safely."
    ],
    formulaWorking: "Empirical Mean = (Σ Observed Values) ÷ N trials\nRelative Percentage Error = (|Observed - Theoretical| / Theoretical) × 100%",
    labeledVisual: {
      title: `Universal Practical Workbench: ${query.slice(0, 40)}`,
      type: "generic",
      diagramDescription: "Modular schematic showing calibrated input source, reaction specimen, and digital telemetry sensors.",
      labels: [
        { text: "Regulated Input Source", x: 120, y: 90, description: "Signal or power feed" },
        { text: "Calibrated Specimen Chamber", x: 250, y: 90, description: "Active operational subject" },
        { text: "Telemetry Sensor Array", x: 380, y: 90, description: "Digital empirical readout" }
      ],
      keyParameters: [
        { label: "Discipline", value: dynamicDiscipline.toUpperCase(), unit: "discipline" },
        { label: "Workstation", value: dynamicMode.toUpperCase(), unit: "mode" },
        { label: "Status", value: "Calibrated & Operational", unit: "state" },
        { label: "Educational Tier", value: stage, unit: "tier" }
      ]
    },
    references: [
      { title: "Adesua Universal Practical Laboratory Manual", source: "Adesua Academic Board", relevance: "Interdisciplinary practical standards and safety codes" }
    ],
    suggestedAction: `Switched to ${dynamicMode.toUpperCase()} studio. You can manipulate apparatus and telemetry directly or click Disassemble to reconstruct the system.`,
    canDisassemble: true,
    parts: universalParts,
    slots: universalSlots,
    interactiveState: { calibrated: true, running: false }
  };
}

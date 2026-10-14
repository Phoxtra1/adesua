import { askDipa } from "@/services/dipaChatService";
import { EducationLevel, DisciplineId } from "./adesuaStudioData";

export interface LabeledVisualObject {
  title: string;
  type: "geometry" | "archaeology" | "circuit" | "chemistry" | "hardware" | "agronomy" | "generic";
  diagramDescription: string;
  svgMarkup?: string;
  labels: { text: string; x: number; y: number; description?: string }[];
  keyParameters: { label: string; value: string; unit?: string }[];
}

export interface DipaPracticalSolution {
  query: string;
  matchedDiscipline: DisciplineId;
  targetMode: "canvas" | "hardware" | "coding" | "agriculture" | "science" | "electrician" | "geography" | "history" | "universal";
  summary: string;
  educationalStageNote: string;
  stepByStepSolution: string[];
  formulaWorking?: string;
  labeledVisual: LabeledVisualObject;
  references: { title: string; source: string; relevance: string }[];
  suggestedAction: string;
}

/**
 * Universal Dipa AI Practical Problem & Assignment Solver Engine
 * Analyzes homework, classwork, or practice queries and generates:
 * 1. Matching discipline and workstation mode
 * 2. Visual labeled object/diagram
 * 3. Step-by-step practical method
 * 4. Academic references and stage-calibrated guidance (JHS, SHS, Tertiary, Professional)
 */
export async function solvePracticalTaskWithDipa(
  inputQuery: string,
  stage: EducationLevel
): Promise<DipaPracticalSolution> {
  const query = inputQuery.trim();
  const q = query.toLowerCase();

  // 1. Detect domain archetype & matching studio mode
  let matchedDiscipline: DisciplineId = "math";
  let targetMode: DipaPracticalSolution["targetMode"] = "canvas";

  if (q.includes("bear") || q.includes("deg") || q.includes("angle") || q.includes("triang") || q.includes("geom") || q.includes("math") || q.includes("sqrt") || q.includes("root") || q.includes("algebra") || q.includes("calcul") || q.includes("draw")) {
    matchedDiscipline = "math";
    targetMode = "canvas";
  } else if (q.includes("pc") || q.includes("comput") || q.includes("assembl") || q.includes("motherboard") || q.includes("cpu") || q.includes("ram") || q.includes("gpu") || q.includes("hardw") || q.includes("monitor") || q.includes("mouse") || q.includes("keyboard")) {
    matchedDiscipline = "ict";
    targetMode = "hardware";
  } else if (q.includes("code") || q.includes("python") || q.includes("program") || q.includes("script") || q.includes("javascript") || q.includes("function") || q.includes("loop") || q.includes("terminal")) {
    matchedDiscipline = "ict";
    targetMode = "coding";
  } else if (q.includes("ph") || q.includes("acid") || q.includes("base") || q.includes("titrat") || q.includes("chem") || q.includes("react") || q.includes("heat") || q.includes("beaker") || q.includes("sci")) {
    matchedDiscipline = "science";
    targetMode = "science";
  } else if (q.includes("soil") || q.includes("crop") || q.includes("farm") || q.includes("agri") || q.includes("npk") || q.includes("moist") || q.includes("cassava") || q.includes("fertig")) {
    matchedDiscipline = "agriculture";
    targetMode = "agriculture";
  } else if (q.includes("wire") || q.includes("switch") || q.includes("stair") || q.includes("breaker") || q.includes("mcb") || q.includes("rcd") || q.includes("electr") || q.includes("volt") || q.includes("current")) {
    matchedDiscipline = "electrician";
    targetMode = "electrician";
  } else if (q.includes("contour") || q.includes("theodolit") || q.includes("elevation") || q.includes("azimuth") || q.includes("map") || q.includes("geo")) {
    matchedDiscipline = "geography";
    targetMode = "geography";
  } else if (q.includes("archaeo") || q.includes("strata") || q.includes("koumbi") || q.includes("ghana") || q.includes("history") || q.includes("ancient") || q.includes("mali") || q.includes("evidence") || q.includes("artifact")) {
    matchedDiscipline = "history";
    targetMode = "history";
  } else if (q.includes("pipe") || q.includes("plumb") || q.includes("valve") || q.includes("water") || q.includes("drain")) {
    matchedDiscipline = "plumbing";
    targetMode = "universal";
  } else if (q.includes("auto") || q.includes("engine") || q.includes("mechanic") || q.includes("brake") || q.includes("torque")) {
    matchedDiscipline = "automotive";
    targetMode = "universal";
  } else if (q.includes("vital") || q.includes("patient") || q.includes("blood pressure") || q.includes("ecg") || q.includes("nurse") || q.includes("health")) {
    matchedDiscipline = "healthcare";
    targetMode = "universal";
  }

  // 2. Synthesize deep stage-calibrated practical guidance
  const stageDescriptor =
    stage === "JHS"
      ? "Basic (JHS) Stage: Focus on clear physical models, intuitive visual representations, and step-by-step arithmetic."
      : stage === "SHS"
      ? "Secondary (SHS / WASSCE) Stage: Standard examination procedures, multi-step proofs, and empirical lab protocols."
      : stage === "Tertiary"
      ? "Tertiary Stage: Higher analytical rigor, mathematical proofs, and multidisciplinary contextual synthesis."
      : "Professional / Apprenticeship Stage: Industrial engineering tolerance, safety code compliance, and commercial specifications.";

  // 3. Domain-specific synthesized labeled objects
  if (q.includes("bear") || q.includes("angle") || q.includes("triang") || (matchedDiscipline === "math" && !q.includes("sqrt"))) {
    // Bearing / Trigonometry Case
    const bearingVal = q.match(/(\d{1,3})\s*(?:deg|°|degrees)/i)?.[1] || "045";
    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      summary: `Compass Bearing & Trigonometric Vector Construction (Bearing ${bearingVal}°)`,
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        `1. Establish the True North reference baseline at coordinate origin Point A (0, 0).`,
        `2. Measure clockwise from True North (000°) to the required bearing angle θ = ${bearingVal}°.`,
        `3. Project the displacement vector to target destination Point B (x = d · sin θ, y = d · cos θ).`,
        `4. Calculate right-angled components: Departure = d · sin(${bearingVal}°), Latitude = d · cos(${bearingVal}°).`,
        `5. Verify the back bearing: Back Bearing = ${bearingVal}° + 180° = ${(parseInt(bearingVal, 10) + 180) % 360}°.`
      ],
      formulaWorking: `Vector Coordinates: x = d · sin(${bearingVal}°), y = d · cos(${bearingVal}°)\nBack Bearing = θ + 180° = ${(parseInt(bearingVal, 10) + 180) % 360}°`,
      labeledVisual: {
        title: `Bearing ${bearingVal}° Vector Diagram & Coordinate Triangulation`,
        type: "geometry",
        diagramDescription: `North reference line with clockwise angular displacement arc to target mast at ${bearingVal}°.`,
        labels: [
          { text: "True North (000°)", x: 200, y: 30, description: "Standard cartographic 000° datum" },
          { text: `Bearing Angle θ = ${bearingVal}°`, x: 230, y: 70, description: "Clockwise angular displacement from North" },
          { text: "Origin Station A (0,0)", x: 190, y: 155, description: "Instrument setup benchmark" },
          { text: "Target Mast B", x: 310, y: 65, description: "Sighted destination waypoint" },
          { text: "Departure ΔX", x: 250, y: 165, description: "Horizontal component = d · sin(θ)" }
        ],
        keyParameters: [
          { label: "Azimuth Bearing", value: `${bearingVal}°`, unit: "deg" },
          { label: "Back Bearing", value: `${(parseInt(bearingVal, 10) + 180) % 360}°`, unit: "deg" },
          { label: "Quadrantal Direction", value: "North-East", unit: "quadrant" },
          { label: "Target Workspace", value: "Freehand Pen/Touch Math Canvas", unit: "mode" }
        ]
      },
      references: [
        { title: "Ghana Education Service SHS Core Mathematics Syllabus (Trigonometry & Bearings)", source: "GES Curriculum Research", relevance: "Direct exam requirement for bearing calculations" },
        { title: "Elementary Surveying: An Introduction to Geomatics", source: "Ghilani & Wolf", relevance: "Traverse surveying and azimuth coordinate geometry" }
      ],
      suggestedAction: "Switched to Freehand Touch/Pen Math Canvas. Use the Ruler or Pen tool to draw vector coordinates on the Cartesian grid."
    };
  }

  if (q.includes("sqrt") || q.includes("root") || q.includes("quadrat") || q.includes("equation") || q.includes("factor")) {
    // Square Root / Algebra Case
    return {
      query,
      matchedDiscipline: "math",
      targetMode: "canvas",
      summary: "Quadratic Roots & Square Root Radical Decomposition",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Write the standard quadratic equation: ax² + bx + c = 0.",
        "2. Calculate the Discriminant: Δ = b² - 4ac.",
        "3. Evaluate roots using quadratic formula: x = (-b ± √Δ) / (2a).",
        "4. If Δ > 0: Two distinct real roots; if Δ = 0: One repeated root; if Δ < 0: Complex conjugate roots.",
        "5. Plot the vertex of the parabola at x_v = -b / (2a), y_v = f(x_v) on the coordinate plane."
      ],
      formulaWorking: `x = (-b ± √(b² - 4ac)) / (2a)\nDiscriminant: Δ = b² - 4ac`,
      labeledVisual: {
        title: "Parabolic Curve & Root Intercepts Diagram",
        type: "geometry",
        diagramDescription: "Parabola f(x) intersecting x-axis at real root locations x₁ and x₂ with symmetry line at vertex.",
        labels: [
          { text: "Root x₁ (Intercept)", x: 120, y: 110, description: "First solution where f(x) = 0" },
          { text: "Root x₂ (Intercept)", x: 280, y: 110, description: "Second solution where f(x) = 0" },
          { text: "Vertex (h, k)", x: 200, y: 160, description: "Extremum minimum/maximum point" },
          { text: "Axis of Symmetry", x: 200, y: 30, description: "x = -b / (2a)" }
        ],
        keyParameters: [
          { label: "Formula", value: "x = (-b ± √Δ) / 2a", unit: "formula" },
          { label: "Vertex Form", value: "y = a(x - h)² + k", unit: "form" },
          { label: "Canvas Grid", value: "Active Cartesian Grid", unit: "state" }
        ]
      },
      references: [
        { title: "Pure Mathematics: An Integrated Approach", source: "Bostock & Chandler", relevance: "Roots of quadratics and polynomial functions" }
      ],
      suggestedAction: "Switched to Math Canvas. You can use the Formula Evaluator bar at the bottom to calculate square roots and plot curves."
    };
  }

  if (q.includes("archaeo") || q.includes("strata") || q.includes("koumbi") || q.includes("ghana") || q.includes("artifact") || matchedDiscipline === "history") {
    // Archaeology / Koumbi Saleh Stratum Case
    return {
      query,
      matchedDiscipline: "history",
      targetMode: "history",
      summary: "Archaeological Stratigraphy & Koumbi Saleh Excavation Evidence Matrix",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Apply Steno's Law of Superposition: In undeformed sedimentary/habitation layers, lower strata precede upper strata chronologically.",
        "2. Identify Stratum Layer D (Bedrock / Base): Original pre-urban savannah settlement layers (c. 300 - 600 CE).",
        "3. Examine Stratum Layer C (Indigenous Metallurgy): High-density iron slag heaps, furnace nozzles (tuyères), and iron spearheads proving military advantage.",
        "4. Examine Stratum Layer B (Imperial Trans-Saharan Peak c. 900 - 1100 CE): Stone-built twin town quarters, Andalusian glazed ceramic shards, glass trade beads, and Arabic epigraphy.",
        "5. Contrast external Muslim chronicles (Al-Bakri, 1068 CE) with indigenous Soninke Dausi oral traditions to verify multi-source corroboration."
      ],
      formulaWorking: `Superposition Principle: T(Layer D) < T(Layer C) < T(Layer B) < T(Layer A)\nRadiocarbon Calibration: C¹⁴ half-life t₁/₂ = 5,730 ± 40 years`,
      labeledVisual: {
        title: "Koumbi Saleh Archaeological Stratigraphy Cross-Section",
        type: "archaeology",
        diagramDescription: "Excavation trench showing 4 distinct soil strata layers with recovered material artifacts.",
        labels: [
          { text: "Stratum A: Topsoil & Windblown Dust (c. 1300+ CE)", x: 200, y: 35, description: "Post-abandonment sub-Saharan sahelian deposits" },
          { text: "Stratum B: Stone Quarters & Glazed Ceramics (c. 950 - 1200 CE)", x: 200, y: 75, description: "Peak trans-Saharan merchant trade and royal capital" },
          { text: "Stratum C: Iron Smelting Slag & Weaponry (c. 700 - 950 CE)", x: 200, y: 115, description: "Indigenous metallurgical foundation of Wagadou empire" },
          { text: "Stratum D: Bedrock & Pre-Imperial Settlement (c. 400 CE)", x: 200, y: 155, description: "Early agro-pastoral Sahelian settlements" }
        ],
        keyParameters: [
          { label: "Key Archaeological Site", value: "Koumbi Saleh, Southern Mauritania", unit: "site" },
          { label: "Excavation Directors", value: "Thomassey, Mauny & Devisse", unit: "scholars" },
          { label: "Material Evidence", value: "Iron Tuyères, Islamic Pottery, Cisterns", unit: "findings" },
          { label: "Historical Epoch", value: "Wagadou (Ancient Ghana) Empire", unit: "civilization" }
        ]
      },
      references: [
        { title: "General History of Africa, Vol. III: Africa from the Seventh to the Eleventh Century", source: "UNESCO / Heinemann", relevance: "Excavation reports on Wagadou iron and trans-Saharan commerce" },
        { title: "Kitāb al-Masālik wa-l-Mamālik (Book of Routes and Realms)", source: "Al-Bakri, Cordoba (1068 CE)", relevance: "Primary textual chronicle of the royal court and salt-gold tariffs" }
      ],
      suggestedAction: "Switched to History & Theory Studio. The source matrix and cross-examination rubric are loaded."
    };
  }

  if (q.includes("pc") || q.includes("motherboard") || q.includes("cpu") || q.includes("ram") || q.includes("gpu") || q.includes("assembl") || matchedDiscipline === "ict" && !q.includes("code")) {
    // Computer Hardware Assembly Case
    return {
      query,
      matchedDiscipline: "ict",
      targetMode: "hardware",
      summary: "Computer System Motherboard Assembly & Peripheral Setup",
      educationalStageNote: stageDescriptor,
      stepByStepSolution: [
        "1. Place motherboard on non-conductive anti-static mat.",
        "2. Open CPU socket retention arm; align pin 1 golden triangle on Intel Core i7 with socket index marker.",
        "3. Mount ARGB Tower Cooler with thermal interface compound over the CPU heat spreader.",
        "4. Seat dual DDR5 RAM modules into memory channels A2 & B2 until retention latches click.",
        "5. Insert high-speed NVMe M.2 SSD into primary slot M2_1; lock with heatsink.",
        "6. Insert PCIe 4.0 x16 graphics card (RTX 4070) into top PCIe slot.",
        "7. Connect 24-Pin ATX Main Power and 8-Pin CPU EPS cables from 750W modular PSU.",
        "8. Connect external Monitor via HDMI/DisplayPort cable, and connect USB Keyboard & Mouse.",
        "9. Press Main Power Button to initiate POST diagnostic test."
      ],
      formulaWorking: `Total System Power Load: P_total = P_cpu(253W) + P_gpu(200W) + P_sys(70W) ≈ 523W\nRecommended PSU = 523W × 1.35 margin = 706W → 750W 80+ Gold Recommended`,
      labeledVisual: {
        title: "Desktop Workstation & ATX Motherboard Blueprint",
        type: "hardware",
        diagramDescription: "Motherboard layout with designated sockets, PCIe slots, and external peripheral connections.",
        labels: [
          { text: "Socket LGA1700 (CPU)", x: 130, y: 60, description: "Houses 20-core processor" },
          { text: "DIMM_A2 & B2 (DDR5 RAM)", x: 260, y: 60, description: "Dual-channel 6000MHz memory" },
          { text: "PCIe 4.0 x16 (GPU)", x: 180, y: 125, description: "High-speed graphics bus" },
          { text: "M.2_1 NVMe SSD", x: 280, y: 125, description: "Gen4 7000 MB/s storage" },
          { text: "Monitor HDMI Port", x: 420, y: 45, description: "External display video output" },
          { text: "USB Peripheral Ports", x: 420, y: 110, description: "Keyboard & Optical Mouse USB links" }
        ],
        keyParameters: [
          { label: "Motherboard Form Factor", value: "Standard ATX", unit: "spec" },
          { label: "Socket Type", value: "LGA1700", unit: "socket" },
          { label: "Memory Type", value: "DDR5 6000MHz", unit: "ram" },
          { label: "POST LEDs", value: "CPU -> DRAM -> VGA -> BOOT", unit: "diagnostic" }
        ]
      },
      references: [
        { title: "Upgrading and Repairing PCs (22nd Edition)", source: "Scott Mueller", relevance: "Industry standard hardware assembly and POST diagnostics" },
        { title: "CompTIA A+ Core 1 (220-1101) Hardware Blueprint", source: "CompTIA Technical Standards", relevance: "Professional computer technician certification guidelines" }
      ],
      suggestedAction: "Switched to Hardware Assembly Workbench. Drag CPU, RAM, GPU, PSU, and Monitor from the inventory tray onto the designated slots."
    };
  }

  // Generic / Applied Science Case
  return {
    query,
    matchedDiscipline,
    targetMode,
    summary: `Practical Intelligence Inquiry: ${query}`,
    educationalStageNote: stageDescriptor,
    stepByStepSolution: [
      `1. Review core principles and objectives related to: "${query}".`,
      `2. Equip appropriate protective safety apparatus or configure instrument calibration.`,
      `3. Execute systematic trial steps and record observational parameters.`,
      `4. Verify empirical data against standard theoretical models and safety tolerances.`,
      `5. Conclude practical trial with analytical findings and error analysis.`
    ],
    formulaWorking: "Empirical System Metric = Σ(Observed) ÷ N_trials",
    labeledVisual: {
      title: `Interactive Practical System: ${query}`,
      type: "generic",
      diagramDescription: "System schematic illustrating active input, central specimen processing, and telemetry output.",
      labels: [
        { text: "System Input", x: 80, y: 80, description: "Regulated energy or material source" },
        { text: "Central Practical Specimen", x: 200, y: 80, description: "Core operational specimen" },
        { text: "Telemetry Output", x: 320, y: 80, description: "Real-time empirical sensor readings" }
      ],
      keyParameters: [
        { label: "Discipline", value: matchedDiscipline.toUpperCase(), unit: "sector" },
        { label: "Workstation Mode", value: targetMode.toUpperCase(), unit: "workspace" },
        { label: "Level Calibration", value: stage, unit: "tier" }
      ]
    },
    references: [
      { title: "Adesua Universal Practical Curriculum Standards", source: "Adesua Academic Board", relevance: "Cross-disciplinary vocational and STEM competencies" }
    ],
    suggestedAction: `Switched to ${targetMode.toUpperCase()} workspace. You can now manipulate interactive apparatus and telemetry controls directly.`
  };
}

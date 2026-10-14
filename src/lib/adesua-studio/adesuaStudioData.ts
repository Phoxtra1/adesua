export type StandardDisciplineId =
  | "science"
  | "math"
  | "geography"
  | "ict"
  | "agriculture"
  | "electrician"
  | "history"
  | "plumbing"
  | "automotive"
  | "healthcare"
  | "civil"
  | "accounting"
  | "law";

export type DisciplineId = StandardDisciplineId | (string & {});

export type EducationLevel = "JHS" | "SHS" | "Tertiary" | "Advanced" | "Professional";

export interface PracticalScenario {
  id: string;
  title: string;
  level: EducationLevel;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  objective: string;
  instructions: string[];
  hints: string[];
  skillsGained: string[];
  testMetrics?: { label: string; target: string; unit: string }[];
}

export interface WorkbenchToolItem {
  id: string;
  name: string;
  type: string;
  description: string;
  iconName: string;
}

export interface WorkbenchParameter {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  defaultValue: number;
  step?: number;
}

export interface DisciplineDefinition {
  id: DisciplineId;
  name: string;
  category: string;
  badge: string;
  description: string;
  iconName: string;
  accentColor: string;
  scenarios: PracticalScenario[];
  isCustom?: boolean;
  workbenchTools?: WorkbenchToolItem[];
  parameters?: WorkbenchParameter[];
}

export const EDUCATION_LEVELS: { id: EducationLevel; label: string; desc: string }[] = [
  { id: "JHS", label: "Basic (JHS)", desc: "Junior High & Foundational Hands-on Basics" },
  { id: "SHS", label: "Secondary (SHS)", desc: "Senior High Comprehensive Practicals" },
  { id: "Tertiary", label: "Tertiary", desc: "Polytechnic, Technical Institute & University Level" },
  { id: "Advanced", label: "Advanced", desc: "Specialist & Engineering Deep-Dives" },
  { id: "Professional", label: "Professional", desc: "Master Craftsman, Apprenticeship & Industry Standard" },
];

export const DISCIPLINE_CATALOG: DisciplineDefinition[] = [
  {
    id: "science",
    name: "Natural Sciences & Virtual Lab",
    category: "Physical & Biological Sciences",
    badge: "Chemistry • Physics • Biology",
    description: "Conduct chemical titrations, thermal equilibrium trials, pH balance measurements, and thermodynamic lab experiments with authentic laboratory safety protocols.",
    iconName: "FlaskConical",
    accentColor: "#06B6D4",
    scenarios: [
      {
        id: "sci-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Acids, Bases & Universal pH Scale",
        objective: "Calibrate beaker solution, equip protective PPE gloves and goggles, and titrate neutralizing solution until neutral pH 7 is reached.",
        instructions: [
          "Wear protective safety goggles and nitrile gloves before handling glassware.",
          "Fill the reaction beaker with 100 mL of neutral water.",
          "Add acidic reagent dropwise and monitor pH telemetry.",
          "Titrate with alkaline neutralizer until the pH sensor registers exactly 7.0."
        ],
        hints: ["Always wear safety goggles first", "Use the hot plate or cold bath if temperature rises"],
        skillsGained: ["Laboratory Safety", "pH Scale Interpretation", "Volumetric Titration"]
      },
      {
        id: "sci-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Thermal Reaction Kinetics & Hot Plate Stirrer",
        objective: "Investigate temperature effects on rate of reaction by activating magnetic stirrer and heated hot plate up to 65°C.",
        instructions: [
          "Turn on the hot plate and adjust temperature knob to 65°C.",
          "Activate magnetic stirrer at 400 RPM for homogenous thermal diffusion.",
          "Observe reaction oscillation curve on digital display."
        ],
        hints: ["Ensure beaker is properly centered on ceramic plate before heating"],
        skillsGained: ["Thermodynamics", "Reaction Kinetics", "Laboratory Equipment Calibration"]
      },
      {
        id: "sci-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Spectrophotometric Solution Assay & Buffer Index",
        objective: "Synthesize specialized phosphate buffer solution at pH 7.40 under regulated isobaric equilibrium.",
        instructions: [
          "Maintain strict temperature stabilization within ±0.2°C tolerance.",
          "Measure ionic conductance and calibrate digital probe against known NIST standards."
        ],
        hints: ["Calibrate standard probe offset prior to baseline reading"],
        skillsGained: ["Spectrophotometry", "Analytical Assays", "ISO Standards Compliance"]
      }
    ]
  },
  {
    id: "math",
    name: "Mathematics & Technical Geometry",
    category: "Mathematical Sciences",
    badge: "Coordinate Plane • 3D Solids • Trigonometry",
    description: "Interactive Cartesian coordinate plane: plot dynamic geometric vertices, test Pythagorean 90° right angles, compute distance and area formulas, and examine 3D solid isometric projections.",
    iconName: "Ruler",
    accentColor: "#3B82F6",
    scenarios: [
      {
        id: "math-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Cartesian Coordinates & Triangle Construction",
        objective: "Position vertices A, B, and C on grid points to formulate a right-angled triangle with base = 6 units and height = 8 units.",
        instructions: [
          "Drag vertex A to point (0, 0).",
          "Drag vertex B to point (6, 0).",
          "Drag vertex C to point (0, 8).",
          "Verify that the interior angle at vertex A computes to exactly 90.0°."
        ],
        hints: ["Watch the live angle detector arc update as you drag vertices"],
        skillsGained: ["Coordinate Plotting", "Pythagorean Theorem", "Geometric Perimeter"]
      },
      {
        id: "math-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Polygon Area by Coordinate Matrix (Shoelace Theorem)",
        objective: "Construct a non-regular polygon and verify area calculations using Green's discrete coordinate theorem.",
        instructions: [
          "Add 4 or 5 vertices onto the plane.",
          "Observe real-time segment lengths and enclosed polygon area calculation."
        ],
        hints: ["Ensure boundary edges do not self-intersect"],
        skillsGained: ["Vector Geometry", "Coordinate Matrix Calculus", "Area Computation"]
      },
      {
        id: "math-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "3D Isometric Projection & Polyhedral Euler Characteristic",
        objective: "Simulate 3D prism and pyramid rotation, verifying Euler's polyhedral formula V - E + F = 2.",
        instructions: [
          "Rotate 3D mesh wireframe along yaw and pitch axes.",
          "Inspect facet normals and calculate volumetric integration."
        ],
        hints: ["Check vertices and facet counts on telemetry readout"],
        skillsGained: ["3D Spatial Projection", "Topology", "Solid Geometry"]
      }
    ]
  },
  {
    id: "geography",
    name: "Geography, Cartography & Land Surveying",
    category: "Geosciences & Environmental Studies",
    badge: "Topographic Contours • 3D Relief • Theodolite",
    description: "Cartographic survey studio: generate topographic contour lines, inspect 3D isometric terrain relief meshes, sight angles using the electronic theodolite, and analyze elevation cross-sections.",
    iconName: "Mountain",
    accentColor: "#10B981",
    scenarios: [
      {
        id: "geo-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Reading Hill Contours & Elevation Interval",
        objective: "Identify contour intervals on a steep volcanic cone; recognize that closer contour lines signify steeper gradient slopes.",
        instructions: [
          "Examine the 2D contour map showing rings from 100m to 500m elevation.",
          "Toggle elevation labels to view spot heights.",
          "Observe how narrow spacing indicates a precipitous cliff face.",
          "Inspect the cross-section elevation profile below."
        ],
        hints: ["V-shaped contour lines pointing uphill indicate a river valley"],
        skillsGained: ["Topographic Map Interpretation", "Slope Gradient Estimation", "Cartographic Symbols"]
      },
      {
        id: "geo-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Electronic Theodolite Sight & Azimuth Bearing",
        objective: "Align the theodolite transit telescope towards benchmark peak at bearing 045° and measure vertical elevation angle.",
        instructions: [
          "Use the azimuth dial to align the horizontal crosshairs with 45° NE.",
          "Tilt the optical reticle to target the elevation mast.",
          "Record trigonometric height displacement: h = d · tan(θ)."
        ],
        hints: ["Lock the horizontal clamp before taking fine micrometer measurements"],
        skillsGained: ["Geodetic Triangulation", "Theodolite Operation", "Azimuth & Bearing"]
      },
      {
        id: "geo-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Digital Elevation Model (DEM) & Watershed Drainage Basin",
        objective: "Compute hydraulic runoff vectors and watershed catchment area from contour interpolation.",
        instructions: [
          "Switch to 3D relief mesh view.",
          "Trace ridge divide lines separating tributary basins.",
          "Compute slope gradient percentage for soil erosion vulnerability assessment."
        ],
        hints: ["Ridge lines connect highest points and water flows perpendicular to contours"],
        skillsGained: ["GIS Hydrology", "DEM Modeling", "Land Survey Engineering"]
      }
    ]
  },
  {
    id: "ict",
    name: "ICT & Computer Hardware Workbench",
    category: "Computer Science & Engineering",
    badge: "PC Assembly • POST Diagnostic • Oscilloscope",
    description: "Hands-on hardware workbench: assemble motherboard components (CPU, Cooler, RAM, GPU, M.2 SSD, PSU, Cables), run POST diagnostics, and analyze digital clock signals on a live oscilloscope.",
    iconName: "Cpu",
    accentColor: "#8B5CF6",
    scenarios: [
      {
        id: "ict-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Computer Component Identification & Safe Assembly",
        objective: "Seat the CPU into the LGA socket, insert dual-channel DDR5 RAM, and lock in the high-speed NVMe SSD.",
        instructions: [
          "Select the Core i7 CPU from the component tray and insert it into Socket LGA1700.",
          "Mount the RGB Air Cooler over the CPU socket.",
          "Insert dual 16GB DDR5 memory modules into DIMM slots 2 & 4.",
          "Mount the 1TB NVMe M.2 Solid State Drive into slot M2_1.",
          "Connect the 24-Pin ATX Main Power Cable."
        ],
        hints: ["Always line up triangle pin 1 before lowering the CPU retention arm"],
        skillsGained: ["Hardware Component Literacy", "ESD Safety Protocols", "Socket Ergonomics"]
      },
      {
        id: "ict-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Power-On Self-Test (POST) & Diagnostic Troubleshooting",
        objective: "Run full POST diagnostics on assembled workstation; troubleshoot beep codes and motherboard diagnostic LEDs.",
        instructions: [
          "Ensure all critical hardware modules are seated.",
          "Press the Power Button to start POST sequence.",
          "Verify Status LEDs: CPU OK -> DRAM OK -> VGA OK -> BOOT OK.",
          "Observe simulated monitor output showing BIOS UEFI splash screen."
        ],
        hints: ["Missing RAM will cause POST to hang at DRAM test with amber diagnostic LED"],
        skillsGained: ["POST Sequence Analysis", "Hardware Troubleshooting", "BIOS/UEFI Configuration"]
      },
      {
        id: "ict-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Bus Clock Timing & Digital Signal Oscilloscope Analysis",
        objective: "Analyze PCIe Gen 5.0 differential high-frequency clock signal on the digital oscilloscope to assess jitter and square-wave rise times.",
        instructions: [
          "Connect digital oscilloscope probe to test point TP_CLK.",
          "Adjust timebase to 10 ns/div and vertical scale to 500 mV/div.",
          "Inspect signal rise time (<1.2 ns) and verify absence of ringing or attenuation."
        ],
        hints: ["Ensure 50 Ohm termination impedance to prevent transmission line reflection"],
        skillsGained: ["High-Speed Bus Analysis", "Digital Signal Processing", "Oscilloscope Operation"]
      }
    ]
  },
  {
    id: "agriculture",
    name: "Agriculture, Agronomy & Precision Farming",
    category: "Agricultural Technology & Crop Science",
    badge: "CassavaMax Console • Soil NPK • Automated Fertigation",
    description: "Industrial precision agriculture console: monitor soil NPK nutrients, soil moisture and EC sensors, schedule automated drip fertigation, and manage aerial field plots.",
    iconName: "Sprout",
    accentColor: "#16A34A",
    scenarios: [
      {
        id: "agri-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Soil Essential Nutrients & Moisture Management",
        objective: "Inspect real-time Nitrogen (N), Phosphorus (P), and Potassium (K) levels in Kebun Utara plot and activate drip irrigation when moisture drops below 40%.",
        instructions: [
          "Examine telemetry sensors: Nitrogen (7 mg/kg), Phosphorus (3 mg/kg), Potassium (5 mg/kg).",
          "Check soil moisture gauge and environmental ambient temperature.",
          "Select field plot block 'Kebun 2A' or 'Kebun Singkong Jonggol'.",
          "Turn on the automated irrigation pump to restore optimal soil moisture."
        ],
        hints: ["NPK ratio 10-30-20 is ideal for root tuber enlargement in week 3"],
        skillsGained: ["Soil Nutrient Balancing", "Smart Irrigation", "Field Telemetry"]
      },
      {
        id: "agri-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Automated Fertigation Scheduler & Crop Phases",
        objective: "Configure weekly fertigation calendar with targeted water volume (60 L) and mineral fertilizer dilution (60 L) for mature cassava crop.",
        instructions: [
          "Open the Fertigation Schedule calendar for current crop cycle.",
          "Set start time to 08:00 AM for minimum evaporation loss.",
          "Configure valve output mode from 'Manual' to 'Auto by Sensor'.",
          "Initiate pump sequence and verify flow rate telemetry."
        ],
        hints: ["Early morning fertigation minimizes heat evaporation and leaf scorch"],
        skillsGained: ["Agronomic Scheduling", "Irrigation Automation", "Crop Physiology"]
      },
      {
        id: "agri-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Multi-Zone GIS Drone Spectral & Evapotranspiration ET₀",
        objective: "Analyze multi-spectral NDVI health map across North field plots and compute crop evapotranspiration coefficient (ETc = ET₀ · Kc).",
        instructions: [
          "Switch between North plot, Palm Oil sector, and Cassava plot on the satellite map.",
          "Inspect daily ETc (30.30°C / ETO 5.0) to calibrate variable-rate chemical dispensers."
        ],
        hints: ["Kc factor changes from 0.4 during seedling to 1.15 at mid-season maturity"],
        skillsGained: ["Precision Agronomy", "GIS Remote Sensing", "Hydraulic Sizing"]
      }
    ]
  },
  {
    id: "electrician",
    name: "Electrical Trades & Building Apprenticeship",
    category: "Technical & Vocational Apprenticeship",
    badge: "Consumer Unit • Two-Way Switch • Circuit Continuity",
    description: "Apprenticeship electrical workbench: wire distribution consumer units, test MCB miniature breakers, two-way corridor lighting circuits, and continuity probing.",
    iconName: "Zap",
    accentColor: "#F59E0B",
    scenarios: [
      {
        id: "elec-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Single-Phase Domestic Circuit & MCB Breaker",
        objective: "Wire power source to 16A MCB breaker, intermediate single-pole light switch, and lamp socket with live, neutral, and earth cables.",
        instructions: [
          "Verify the main isolator breaker is OFF before touching terminals.",
          "Connect Live conductor (Brown) from consumer unit to switch terminal L1.",
          "Connect Neutral conductor (Blue) directly to light fitting N terminal.",
          "Ground circuit by anchoring Earth conductor (Green/Yellow) to brass grounding bar.",
          "Flip Main Switch ON, activate 16A MCB, and toggle switch to verify lamp illumination."
        ],
        hints: ["Never switch on mains power before verifying all screw terminals are secure"],
        skillsGained: ["Electrical Safety Regulations", "Color-Coded Wiring Standards", "MCB Operation"]
      },
      {
        id: "elec-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Two-Way Corridor Switching System (Staircase Circuit)",
        objective: "Wire a two-way circuit allowing a single light fixture to be switched from both the downstairs and upstairs landings independently.",
        instructions: [
          "Connect permanent feed to Common terminal (COM) of Switch 1.",
          "Run twin strappers from terminals L1 and L2 of Switch 1 to L1 and L2 of Switch 2.",
          "Connect switch wire from Common terminal of Switch 2 to light load.",
          "Test dual toggling logic under live current."
        ],
        hints: ["Ensure strapper cables are insulated and labeled L1 and L2"],
        skillsGained: ["Staircase Switching Logic", "Schematic Reading", "Circuit Continuity"]
      },
      {
        id: "elec-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "RCD Residual Current Sensitivity & Earth Fault Loop Impedance",
        objective: "Test 30mA RCD trip response time under simulated earth leakage current and calculate loop impedance (Zs = Ze + (R1+R2)).",
        instructions: [
          "Connect calibrated loop tester across Live and Earth conductors.",
          "Inject 30mA test pulse and confirm RCD disengages in less than 40 ms.",
          "Record insulation resistance using 500V DC megohmmeter (must exceed 1.0 MΩ)."
        ],
        hints: ["BS 7671 IET Wiring Regulations require RCD trip under 40ms at 5x rated current"],
        skillsGained: ["Inspection & Testing", "IET BS 7671 Compliance", "Megohmmeter Diagnostics"]
      }
    ]
  },
  {
    id: "history",
    name: "History, Historiography & Theoretical Inquiry",
    category: "Humanities & Social Sciences",
    badge: "Source Matrix • Archaeological Stratigraphy • Evidence Synthesis",
    description: "Historiographical inquiry studio: evaluate primary textual accounts, oral chronicles, and archaeological stratigraphic data to formulate reasoned historical theses.",
    iconName: "BookOpenCheck",
    accentColor: "#D97706",
    scenarios: [
      {
        id: "hist-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Chronological Sequence of West African Kingdoms",
        objective: "Arrange major historic empires (Ancient Ghana, Mali, Songhai, Ashanti) in chronological succession with corresponding golden ages and trade routes.",
        instructions: [
          "Place Ghana Empire on timeline (c. 300 - 1200 CE) noting gold-salt trans-Saharan trade.",
          "Position Mali Empire (c. 1235 - 1600 CE) with Mansa Musa's pilgrimage.",
          "Anchor Songhai Empire (c. 1464 - 1591 CE) with Timbuktu learning centers.",
          "Verify chronology with date comparison checker."
        ],
        hints: ["Ghana preceded Mali; Mali was succeeded by Songhai"],
        skillsGained: ["Chronological Reasoning", "Historical Contextualization", "Trade Geography"]
      },
      {
        id: "hist-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Archaeological Stratigraphy & Geological Strata Dating",
        objective: "Analyze layer superposition from bedrock to topsoil to date pottery shards, bronze castings, and carbon remnants.",
        instructions: [
          "Inspect cross-sectional soil stratum layers (A, B, C, D).",
          "Apply Steno's Law of Superposition: deeper undisturbed strata are older than upper layers.",
          "Match artifacts to their appropriate cultural epoch."
        ],
        hints: ["Stratigraphic superposition holds unless tectonic folding or intrusion occurred"],
        skillsGained: ["Stratigraphy", "Relative Dating", "Material Culture Analysis"]
      },
      {
        id: "hist-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Primary Source Dialectic & Historiographical Critique",
        objective: "Compare contradictory historical accounts of the 1874 Sagrenti War from British colonial dispatches vs Ashanti oral court chronicles.",
        instructions: [
          "Identify ideological biases in British military dispatches.",
          "Cross-reference defensive logistics recorded in Ashanti stool records.",
          "Construct a balanced historiographical synthesis."
        ],
        hints: ["Differentiate between primary witness accounts and retrospective interpretations"],
        skillsGained: ["Historiography", "Source Cross-Validation", "Evidence-Based Synthesis"]
      }
    ]
  },
  {
    id: "plumbing",
    name: "Plumbing, Pipe Dynamics & Sanitary Engineering",
    category: "Technical & Vocational Apprenticeship",
    badge: "Hydraulic Pressure • Valve Routing • Water Hammer",
    description: "Vocational plumbing workbench: configure copper/PEX pipe networks, regulate backflow check valves, analyze water hammer dampening, and calibrate drainage slopes.",
    iconName: "Wrench",
    accentColor: "#0284C7",
    scenarios: [
      {
        id: "plumb-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Domestic Water Supply & Pressure Regulation",
        objective: "Route main cold water line through pressure reducing valve (PRV) to maintain safe domestic pressure of 3.0 bar.",
        instructions: [
          "Connect main municipal inlet line to the gate isolation valve.",
          "Seat the 3/4-inch Pressure Reducing Valve (PRV).",
          "Adjust pressure regulator screw to achieve 3.0 bar output.",
          "Open fixture taps and verify steady laminar flow."
        ],
        hints: ["Excessive pressure (>5 bar) risks burst hoses and valve failure"],
        skillsGained: ["Pipe Joining Basics", "Pressure Regulation", "Water Service Isolation"]
      },
      {
        id: "plumb-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Water Hammer Arrestor & Hydraulic Shock Absorption",
        objective: "Install pneumatic air chamber arrestor upstream of quick-closing solenoid valves to eliminate pressure spike reverberation.",
        instructions: [
          "Induce rapid valve closure to observe 12 bar pressure shockwave.",
          "Position inline water hammer arrestor with pre-charged nitrogen bladder.",
          "Verify attenuation of pressure oscillation."
        ],
        hints: ["Install arrestors as close as possible to the fast-closing fixture valve"],
        skillsGained: ["Hydraulic Shock Mitigation", "Valve Sizing", "Acoustic Noise Control"]
      },
      {
        id: "plumb-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Multi-Storey Soil-and-Vent Stacks & Siphonage Protection",
        objective: "Calculate drainage fixture units (DFUs), sizing vent pipes to prevent negative-pressure siphonage of fixture water traps.",
        instructions: [
          "Calculate peak discharge for a 4-storey sanitary branch stack.",
          "Size primary vent stack to prevent trap seal loss of greater than 25mm.",
          "Perform air pressure smoke test to certify airtight integrity."
        ],
        hints: ["Trap seals prevent sewer gas egress; maintain at least 50mm water seal"],
        skillsGained: ["Sanitary Drainage Design", "Vent Stack Aerodynamics", "Building Codes Compliance"]
      }
    ]
  },
  {
    id: "automotive",
    name: "Automotive Engineering & Mechanical Systems",
    category: "Automotive & Mechanical Trades",
    badge: "Internal Combustion • OBD-II Scans • Brake Torque",
    description: "Automotive engineering bay: diagnose 4-stroke combustion cycles, analyze CAN-bus OBD-II error codes, adjust electronic fuel injection (EFI), and calculate brake caliper clamping force.",
    iconName: "Gauge",
    accentColor: "#EF4444",
    scenarios: [
      {
        id: "auto-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Four-Stroke Engine Cycle & Spark Ignition",
        objective: "Identify the 4 strokes (Intake, Compression, Power, Exhaust) and verify ignition timing at Top Dead Center (TDC).",
        instructions: [
          "Rotate crankshaft to observe piston stroke sequence.",
          "Ensure spark plug fires exactly at 10° Before Top Dead Center (BTDC).",
          "Inspect air filter flow and engine oil level dipstick."
        ],
        hints: ["Intake valve opens during downward stroke; exhaust valve opens on upward return"],
        skillsGained: ["Engine Mechanical Cycles", "Routine Vehicle Maintenance", "Basic Hand Tools"]
      },
      {
        id: "auto-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "OBD-II Diagnostic Scanner & Sensor Telemetry",
        objective: "Hook up CAN-bus diagnostic scanner to retrieve Diagnostic Trouble Codes (DTCs) for Mass Airflow (MAF) sensor malfunction.",
        instructions: [
          "Plug OBD-II scanner into the 16-pin DLC port.",
          "Read active DTC fault code P0101 (MAF Sensor Circuit Range/Performance).",
          "Inspect live sensor data stream: Mass Airflow (g/s) and Long-Term Fuel Trim (LTFT).",
          "Clean sensor element with specialized solvent and clear error log."
        ],
        hints: ["Positive fuel trim (+25%) indicates unmetered vacuum air leak or dirty MAF"],
        skillsGained: ["OBD-II Telemetry", "Sensor Diagnostics", "Fuel Trim Analysis"]
      },
      {
        id: "auto-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Hydraulic Brake Line Pressure & Caliper Clamping Force",
        objective: "Calculate master cylinder pressure transmission and rotor dissipation during high-speed decelerations.",
        instructions: [
          "Calculate hydraulic clamping force: F_clamp = 2 · P_line · A_piston · μ.",
          "Check brake fluid boiling point and moisture contamination using refractometer.",
          "Simulate ABS anti-lock pulse modulation under slippery friction coefficient (μ=0.2)."
        ],
        hints: ["DOT 4 brake fluid absorbs ambient moisture; wet boiling point must exceed 155°C"],
        skillsGained: ["Hydraulic Dynamics", "Thermal Dissipation", "ABS Control Algorithms"]
      }
    ]
  },
  {
    id: "healthcare",
    name: "Clinical Medicine, Nursing & Health Sciences",
    category: "Medical & Health Sciences",
    badge: "Patient Vitals • ECG Rhythm • IV Fluid Infusion",
    description: "Clinical medicine simulation: monitor vital signs (BP, SpO2, Heart Rate, Respiration), interpret 12-lead ECG cardiac rhythms, calculate IV drip rates, and conduct emergency triage.",
    iconName: "Activity",
    accentColor: "#E11D48",
    scenarios: [
      {
        id: "health-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Vital Signs Assessment & Normal Physiological Baselines",
        objective: "Measure systolic/diastolic blood pressure, pulse oximetry (SpO2), heart rate, and body temperature on an adult patient.",
        instructions: [
          "Apply blood pressure cuff snugly around upper arm at heart level.",
          "Inflate cuff and auscultate Korotkoff sounds for systolic and diastolic pressures.",
          "Attach fingertip pulse oximeter and verify SpO2 is within 95-100% normal range.",
          "Record baseline vitals into clinical nursing chart."
        ],
        hints: ["Allow patient to rest 5 minutes before taking resting blood pressure"],
        skillsGained: ["Vital Signs Assessment", "Sphygmomanometer Usage", "Clinical Charting"]
      },
      {
        id: "health-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Intravenous (IV) Micro-Drip Infusion Rate Calculation",
        objective: "Calculate and set gravity drip infusion rate for 1,000 mL Normal Saline over 8 hours using a 20 gtt/mL drop factor set.",
        instructions: [
          "Calculate drip rate: Drops/min = (Volume in mL × Drop Factor) ÷ Time in minutes.",
          "Compute: (1000 × 20) ÷ (8 × 60) = 42 drops per minute.",
          "Adjust roller clamp on IV tubing while watching chamber drip counter.",
          "Check cannula insertion site for phlebitis or infiltration."
        ],
        hints: ["Always double-check medication order and verify patient allergy wristband"],
        skillsGained: ["Pharmacological Dosages", "IV Flow Rate Calibration", "Aseptic Technique"]
      },
      {
        id: "health-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "12-Lead Electrocardiogram (ECG) & Arrhythmia Triage",
        objective: "Identify ST-Segment Elevation Myocardial Infarction (STEMI) in leads II, III, and aVF and initiate emergency clinical pathway.",
        instructions: [
          "Place 10 ECG electrodes according to standard anatomical landmarks.",
          "Examine rhythm strip: measure PR interval (0.12 - 0.20s) and QRS width (<0.12s).",
          "Recognize acute inferior wall ST elevation (>1mm in limb leads).",
          "Initiate rapid reperfusion protocol, oxygenation, and physician escalation."
        ],
        hints: ["Leads II, III, aVF view the inferior myocardium supplied by the Right Coronary Artery"],
        skillsGained: ["ECG Interpretation", "Cardiac Triage", "Emergency Clinical Protocols"]
      }
    ]
  },
  {
    id: "civil",
    name: "Civil & Structural Engineering Architecture",
    category: "Architecture & Structural Engineering",
    badge: "Structural Load • Shear Force & Bending • Foundation Soils",
    description: "Structural engineering studio: compute beam shear forces and bending moments (SFD/BMD), test truss deflection under live loads, and analyze soil bearing capacity.",
    iconName: "Building2",
    accentColor: "#0D9488",
    scenarios: [
      {
        id: "civil-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Simple Trusses & Tension vs Compression Members",
        objective: "Construct a Pratt bridge truss and identify which structural members undergo tension (pull) versus compression (push).",
        instructions: [
          "Assemble triangular truss framework connecting pin joints.",
          "Apply 500 N downward point load at the center span.",
          "Observe color-coded stress distribution: Blue = Tension, Red = Compression.",
          "Reinforce buckling vertical struts with diagonal bracing."
        ],
        hints: ["Triangles are the only rigid geometric polygon that cannot deform without breaking a member"],
        skillsGained: ["Structural Mechanics", "Force Distribution", "Truss Assembly"]
      },
      {
        id: "civil-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Shear Force & Bending Moment Diagrams (SFD & BMD)",
        objective: "Plot shear force and bending moment diagrams for a 10-meter simply supported beam under uniformly distributed load (w = 15 kN/m).",
        instructions: [
          "Calculate support reactions: R_A = R_B = (w · L) / 2 = 75 kN.",
          "Plot SFD from +75 kN down to -75 kN.",
          "Locate maximum bending moment at center span: M_max = (w · L²) / 8 = 187.5 kN·m."
        ],
        hints: ["Maximum bending moment occurs where shear force equals zero"],
        skillsGained: ["Beam Deflection", "Shear Force Analysis", "Bending Moment Calculation"]
      },
      {
        id: "civil-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Reinforced Concrete Design & Ultimate Limit State (ULS)",
        objective: "Design tension reinforcement steel rebars (As) for rectangular concrete beam resisting factored moment (M_Ed).",
        instructions: [
          "Check concrete compressive strength class (C25/30) and rebar yield strength (f_yk = 500 MPa).",
          "Calculate neutral axis depth ratio (x/d) to ensure ductile tension failure.",
          "Verify crack width limit (<0.3 mm) under serviceability limit state (SLS)."
        ],
        hints: ["Over-reinforced beams fail catastrophically by concrete crushing without warning"],
        skillsGained: ["Eurocode 2 / ACI 318 Design", "Reinforced Concrete Sizing", "Limit State Analysis"]
      }
    ]
  },
  {
    id: "accounting",
    name: "Financial Accounting, Economics & Corporate Ledgers",
    category: "Business, Economics & Finance",
    badge: "Double-Entry • Trial Balance • Cash Flow Statements",
    description: "Financial economics workshop: journalize transactions using double-entry bookkeeping, balance general ledgers, construct financial statements, and compute corporate liquidity ratios.",
    iconName: "Calculator",
    accentColor: "#059669",
    scenarios: [
      {
        id: "acc-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "The Accounting Equation & Double-Entry Journal",
        objective: "Verify fundamental accounting equation: Assets = Liabilities + Equity by recording everyday business transactions.",
        instructions: [
          "Record initial capital investment: Debit Cash (Asset) GH₵ 10,000, Credit Capital (Equity) GH₵ 10,000.",
          "Purchase equipment on credit: Debit Equipment GH₵ 4,000, Credit Accounts Payable GH₵ 4,000.",
          "Verify that total debits strictly equal total credits."
        ],
        hints: ["Every transaction affects at least two accounts; Debits must equal Credits"],
        skillsGained: ["Double-Entry Bookkeeping", "Journal Entries", "Accounting Equation"]
      },
      {
        id: "acc-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Trial Balance Compilation & Accrual Adjustments",
        objective: "Extract ledger account balances to compile an unadjusted trial balance, then journalize year-end depreciation and prepaid rent adjustments.",
        instructions: [
          "Post general ledger closing balances into Debit and Credit columns of the Trial Balance.",
          "Calculate straight-line depreciation: (Cost - Salvage Value) ÷ Useful Life.",
          "Post adjusting journal entries for accrued wages and deferred revenue."
        ],
        hints: ["If trial balance does not balance, check for transposition errors (divisible by 9)"],
        skillsGained: ["Trial Balance Verification", "Accrual Accounting", "Adjusting Entries"]
      },
      {
        id: "acc-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Cash Flow Statement (IAS 7) & Liquidity Solvency Ratios",
        objective: "Reconcile net income to Operating Cash Flows using the indirect method, evaluating Quick Ratio and Debt-to-Equity solvency.",
        instructions: [
          "Add back non-cash depreciation and amortization expenses to operating income.",
          "Account for changes in working capital (inventory, receivables, payables).",
          "Compute Altman Z-score to assess corporate solvency and bankruptcy risk."
        ],
        hints: ["Increases in operating assets consume cash; increases in liabilities provide cash"],
        skillsGained: ["Cash Flow Reconciliation", "IFRS Compliance", "Financial Ratio Modeling"]
      }
    ]
  },
  {
    id: "law",
    name: "Legal Studies, Constitutional Law & Jurisprudence",
    category: "Legal Studies & Public Policy",
    badge: "Stare Decisis • Statutory Interpretation • Moot Court",
    description: "Jurisprudence & legal studio: examine judicial precedents, construct persuasive appellate briefs, cross-examine statutory ambiguities, and simulate oral moot court arguments.",
    iconName: "Scale",
    accentColor: "#4F46E5",
    scenarios: [
      {
        id: "law-jhs-1",
        level: "JHS",
        difficulty: "Beginner",
        title: "Structure of the Legal System & Separation of Powers",
        objective: "Identify the distinct functions of the Legislature, Executive, and Judiciary and trace appellate hierarchy from District Court to Supreme Court.",
        instructions: [
          "Map constitutional duties: Legislature makes law, Executive enforces, Judiciary interprets.",
          "Order court jurisdiction: District Court -> Circuit Court -> High Court -> Court of Appeal -> Supreme Court.",
          "Distinguish civil wrongs (tort/contract) from criminal offenses against the state."
        ],
        hints: ["The Supreme Court is the highest appellate court and guardian of the Constitution"],
        skillsGained: ["Constitutional Literacy", "Court Hierarchy", "Civil vs Criminal Distinction"]
      },
      {
        id: "law-shs-1",
        level: "SHS",
        difficulty: "Intermediate",
        title: "Elements of Contract Law: Offer, Acceptance & Consideration",
        objective: "Analyze a commercial dispute to determine whether a valid binding contract was formed or if negotiations constituted a mere invitation to treat.",
        instructions: [
          "Evaluate Carlill v Carbolic Smoke Ball Co principles: clear unilateral offer vs sales puff.",
          "Identify adequate valuable consideration moving from the promisee.",
          "Draft brief concluding whether promissory estoppel prevents revocation."
        ],
        hints: ["Display of goods in a shop window is an invitation to treat, not an offer (Fisher v Bell)"],
        skillsGained: ["Legal Case Briefing", "Contractual Analysis", "Doctrinal Reasoning"]
      },
      {
        id: "law-prof-1",
        level: "Professional",
        difficulty: "Advanced",
        title: "Constitutional Judicial Review & Fundamental Human Rights",
        objective: "Construct persuasive constitutional certiorari brief challenging an unconstitutional statute using proportionality and Stare Decisis tests.",
        instructions: [
          "Apply purposive rule of statutory interpretation vs literal golden rule.",
          "Examine landmark constitutional precedents on executive overreach and judicial review.",
          "Deliver structured 10-minute appellate oral argument before panel of justices."
        ],
        hints: ["Proportionality requires: legitimate objective, rational connection, minimal impairment, fair balance"],
        skillsGained: ["Appellate Advocacy", "Constitutional Jurisprudence", "Statutory Interpretation"]
      }
    ]
  }
];

/**
 * Universal Practical Intelligent Model:
 * Dynamically synthesizes a complete, specialized interactive practical studio
 * for ANY discipline or query across the globe, calibrated to the selected educational level.
 */
export function createDynamicDiscipline(
  rawQuery: string,
  level: EducationLevel
): DisciplineDefinition {
  const query = rawQuery.trim();
  const title = query.charAt(0).toUpperCase() + query.slice(1);
  const slug = query.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  // Determine domain archetype based on keyword matching
  const q = query.toLowerCase();
  let category = "Applied Sciences & Practical Disciplines";
  let badge = "Universal Practical Workbench • Interactive Simulation • Live Diagnostics";
  let iconName = "Sparkles";
  let accentColor = "#6366F1";

  if (q.includes("chem") || q.includes("bio") || q.includes("phys") || q.includes("lab") || q.includes("science")) {
    category = "Physical & Biological Sciences";
    badge = "Apparatus Titration • Thermal Physics • Chemical Synthesis";
    iconName = "FlaskConical";
    accentColor = "#06B6D4";
  } else if (q.includes("math") || q.includes("calcul") || q.includes("geomet") || q.includes("algebra") || q.includes("stat")) {
    category = "Mathematical Sciences";
    badge = "Formula Modeling • Coordinate Geometry • Theorem Proofs";
    iconName = "Ruler";
    accentColor = "#3B82F6";
  } else if (q.includes("code") || q.includes("soft") || q.includes("comput") || q.includes("program") || q.includes("data") || q.includes("cyber") || q.includes("ict") || q.includes("robot") || q.includes("mechatron") || q.includes("ai")) {
    category = "Computer Science & Engineering";
    badge = "Algorithm Bench • Logic Gates • Circuit Diagnostics";
    iconName = "Cpu";
    accentColor = "#8B5CF6";
  } else if (q.includes("farm") || q.includes("agri") || q.includes("crop") || q.includes("soil") || q.includes("plant")) {
    category = "Agricultural Technology & Crop Science";
    badge = "Soil Telemetry • Crop Agronomy • Fertigation Controls";
    iconName = "Sprout";
    accentColor = "#16A34A";
  } else if (q.includes("electr") || q.includes("circuit") || q.includes("wire") || q.includes("power") || q.includes("solar")) {
    category = "Electrical Engineering & Energy Trades";
    badge = "Distribution Boards • Voltage Regulators • Continuity Testing";
    iconName = "Zap";
    accentColor = "#F59E0B";
  } else if (q.includes("plumb") || q.includes("pipe") || q.includes("water") || q.includes("drain") || q.includes("fluid")) {
    category = "Mechanical & Sanitary Engineering";
    badge = "Hydraulic Pressure • Valve Manifolds • Flow Telemetry";
    iconName = "Wrench";
    accentColor = "#0284C7";
  } else if (q.includes("auto") || q.includes("mechanic") || q.includes("motor") || q.includes("engine") || q.includes("car")) {
    category = "Automotive & Mechanical Systems";
    badge = "Engine Dynamics • OBD-II Telemetry • Mechanical Torque";
    iconName = "Gauge";
    accentColor = "#EF4444";
  } else if (q.includes("med") || q.includes("nurse") || q.includes("health") || q.includes("clinic") || q.includes("doctor") || q.includes("pharma")) {
    category = "Medical & Health Sciences";
    badge = "Vital Signs • Clinical Pathology • Treatment Protocols";
    iconName = "Activity";
    accentColor = "#E11D48";
  } else if (q.includes("civil") || q.includes("build") || q.includes("construct") || q.includes("architect") || q.includes("structur")) {
    category = "Civil Engineering & Architecture";
    badge = "Structural Loads • Material Deflection • Site Topography";
    iconName = "Building2";
    accentColor = "#0D9488";
  } else if (q.includes("bank") || q.includes("account") || q.includes("finan") || q.includes("econ") || q.includes("money") || q.includes("tax")) {
    category = "Business, Economics & Finance";
    badge = "General Ledgers • Cash Flow Telemetry • Valuation Ratios";
    iconName = "Calculator";
    accentColor = "#059669";
  } else if (q.includes("law") || q.includes("legal") || q.includes("court") || q.includes("justic") || q.includes("judg")) {
    category = "Legal Studies & Jurisprudence";
    badge = "Stare Decisis • Case Precedents • Statutory Interpretation";
    iconName = "Scale";
    accentColor = "#4F46E5";
  } else if (q.includes("hist") || q.includes("socio") || q.includes("anthro") || q.includes("art") || q.includes("philos")) {
    category = "Humanities & Social Sciences";
    badge = "Historiographical Analysis • Artifact Stratigraphy • Primary Evidence";
    iconName = "BookOpenCheck";
    accentColor = "#D97706";
  }

  // Generate tier-calibrated scenarios
  const scenarios: PracticalScenario[] = [
    {
      id: `dyn-${slug}-jhs`,
      level: "JHS",
      difficulty: "Beginner",
      title: `${title} Fundamentals & Foundational Practice`,
      objective: `Master core ${title} terminology, calibrate safety protocols, and execute baseline practical exercises with real-time feedback.`,
      instructions: [
        `Equip standard protective equipment and inspect initial apparatus for ${title}.`,
        `Configure baseline operating parameters within standard operating ranges.`,
        `Execute foundational practical trial 1 and observe live telemetry meters.`,
        `Record measurements and verify adherence to introductory curriculum benchmarks.`
      ],
      hints: [
        `Check system calibration indicators before initiating active trial cycles.`,
        `Adjust control dials incrementally to observe linear system responses.`
      ],
      skillsGained: [
        `${title} Literacy`,
        "Practical Protocol Adherence",
        "Empirical Measurement Accuracy"
      ],
      testMetrics: [
        { label: "Core Calibration", target: "100.0%", unit: "%" },
        { label: "Operational Stability", target: "Nominal", unit: "status" },
        { label: "Safety Compliance", target: "Zero Faults", unit: "rating" }
      ]
    },
    {
      id: `dyn-${slug}-shs`,
      level: "SHS",
      difficulty: "Intermediate",
      title: `${title} Applied Systems Analysis & Diagnostic Testing`,
      objective: `Perform rigorous intermediate laboratory/field testing in ${title}, analyzing multi-variable telemetry and diagnosing boundary anomalies.`,
      instructions: [
        `Set up secondary experimental apparatus for ${title}.`,
        `Vary environmental stress factors and monitor multi-channel response curves.`,
        `Isolate system faults using deductive testing procedures.`,
        `Submit analytical findings to practical intelligence validation engine.`
      ],
      hints: [
        `Correlate live telemetry readings with standard theoretical expected values.`,
        `Observe lag times between parameter adjustment and system steady-state.`
      ],
      skillsGained: [
        "Systemic Diagnostics",
        "Multi-variable Analysis",
        "Empirical Problem Solving"
      ],
      testMetrics: [
        { label: "Response Tolerance", target: "< ±2.5%", unit: "%" },
        { label: "Diagnostic Precision", target: "High", unit: "class" },
        { label: "Throughput Efficiency", target: "> 88%", unit: "%" }
      ]
    },
    {
      id: `dyn-${slug}-prof`,
      level: "Professional",
      difficulty: "Advanced",
      title: `${title} Master Craftsman, Apprenticeship & Engineering Standard`,
      objective: `Design, optimize, and stress-test comprehensive ${title} systems under industrial-grade specifications and regulatory compliance standards.`,
      instructions: [
        `Calibrate high-precision digital transducers to ISO/industry standards.`,
        `Simulate peak operational loads and evaluate failure thresholds.`,
        `Conduct root-cause failure mode and effects analysis (FMEA).`,
        `Synthesize formal practical intelligence certification brief.`
      ],
      hints: [
        `Adhere strictly to international regulatory and safety tolerance envelopes.`,
        `Leverage secondary cross-validation checks to eliminate telemetry drift.`
      ],
      skillsGained: [
        "Mastery-Level Implementation",
        "Regulatory Code Compliance",
        "Advanced Quality Assurance"
      ],
      testMetrics: [
        { label: "Industrial Tolerances", target: "±0.05%", unit: "%" },
        { label: "Failure Probability", target: "< 0.001", unit: "P(f)" },
        { label: "Certifiable Standard", target: "ISO Certified", unit: "standard" }
      ]
    }
  ];

  return {
    id: slug,
    name: title,
    category,
    badge,
    description: `Universal practical intelligent workspace for ${title}: engage in simulated apparatus handling, multi-parameter diagnostics, interactive telemetry monitoring, and rubric-driven practical mastery.`,
    iconName,
    accentColor,
    isCustom: true,
    scenarios,
    workbenchTools: [
      {
        id: "tool-primary-sensor",
        name: "Primary Digital Telemetry Probe",
        type: "Diagnostic Sensor",
        description: `Precision measurement transducer calibrated for ${title} telemetry.`,
        iconName: "Activity"
      },
      {
        id: "tool-calibrator",
        name: "Universal Standard Calibrator",
        type: "Calibration Unit",
        description: "Zero-point offset calibration and baseline reference generator.",
        iconName: "Sliders"
      },
      {
        id: "tool-actuator",
        name: "Dynamic Workbench Actuator",
        type: "Mechanical/Electrical Actuator",
        description: `Simulates physical load and active input parameters for ${title}.`,
        iconName: "Zap"
      },
      {
        id: "tool-analyzer",
        name: "Signal & Waveform Spectrum Analyzer",
        type: "Signal Processing",
        description: "Visualizes harmonic oscillation, step response, and stability metrics.",
        iconName: "Radio"
      }
    ],
    parameters: [
      { id: "param-intensity", label: "Operating Intensity / Flow", unit: "%", min: 0, max: 100, defaultValue: 45, step: 1 },
      { id: "param-thermal", label: "System Core Temperature", unit: "°C", min: 15, max: 120, defaultValue: 28, step: 0.5 },
      { id: "param-load", label: "Applied Dynamic Load", unit: "kN / Bar / V", min: 0, max: 250, defaultValue: 80, step: 5 },
      { id: "param-precision", label: "Sampling Resolution Rate", unit: "Hz", min: 10, max: 1000, defaultValue: 250, step: 10 }
    ]
  };
}

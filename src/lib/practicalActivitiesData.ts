export type Discipline = "science" | "mathematics" | "agriculture" | "geography" | "history" | "ict";

export interface PracticalTask {
  id: string;
  title: string;
  instruction: string;
  stage: "knowledge" | "understanding" | "application" | "reflection";
  type: "assemble" | "calculate" | "investigate" | "drag_drop" | "annotate" | "configure";
  initialState: any;
  validation: (state: any) => { success: boolean; feedback: string; nextSuggestedStep?: string };
  hint?: string;
}

export interface PracticalActivity {
  id: string;
  title: string;
  discipline: Discipline;
  description: string;
  difficulty: "Basic" | "Intermediate" | "Advanced";
  estimatedTimeMinutes: number;
  learningObjectives: string[];
  instructorGuide?: {
    instructorName: string;
    role: string;
    avatarUrl?: string;
    ethnicityBackground: string;
    introMessage: string;
  };
  tasks: PracticalTask[];
}

export const PRACTICAL_ACTIVITIES: PracticalActivity[] = [
  {
    id: "science-circuit-lab",
    title: "Electrical Circuit Assembly & Fault Diagnostics",
    discipline: "science",
    description: "Assemble a functional DC circuit, adjust voltage and resistance variables, measure current using virtual multimeters, and diagnose circuit faults.",
    difficulty: "Intermediate",
    estimatedTimeMinutes: 20,
    learningObjectives: [
      "Establish Ohm's Law relationship (V = I * R)",
      "Assemble series and parallel component connections",
      "Diagnose open and short circuit conditions through measurement",
      "Evaluate energy consumption and component ratings"
    ],
    instructorGuide: {
      instructorName: "Dr. Kwesi Mensah",
      role: "Lead Electrical Systems Specialist",
      ethnicityBackground: "African / Ghanaian",
      introMessage: "Welcome to the Electrical Systems Lab! I'm Dr. Kwesi Mensah. Today we'll assemble DC circuits, test variable resistances, and identify electrical faults before connecting live power."
    },
    tasks: [
      {
        id: "task-1-assemble",
        title: "Step 1: Circuit Assembly",
        stage: "knowledge",
        type: "assemble",
        instruction: "Select and connect a Power Source (12V DC), a Resistor (10 Ω), and an LED Lamp into a closed series loop.",
        initialState: { componentsConnected: [], switchClosed: false, voltage: 12, resistance: 10 },
        validation: (state) => {
          const hasPower = state.componentsConnected.includes("battery");
          const hasResistor = state.componentsConnected.includes("resistor");
          const hasLamp = state.componentsConnected.includes("lamp");
          if (hasPower && hasResistor && hasLamp && state.switchClosed) {
            return {
              success: true,
              feedback: "Excellent! The circuit is complete and closed. Current is flowing smoothly through the resistor and illumination lamp.",
              nextSuggestedStep: "Now proceed to adjust the circuit variables and observe Ohm's law in action."
            };
          }
          return {
            success: false,
            feedback: "The circuit loop remains open or incomplete. Ensure the battery, resistor, and lamp are connected and the main switch is toggled ON."
          };
        }
      },
      {
        id: "task-2-calculate",
        title: "Step 2: Voltage & Resistance Variable Manipulation",
        stage: "understanding",
        type: "calculate",
        instruction: "Set the resistor to 24 Ω. Calculate the expected current (I = V / R) for 12V and verify with the virtual ammeter reading.",
        initialState: { voltage: 12, resistance: 24, userCurrentInput: "" },
        validation: (state) => {
          const expectedI = state.voltage / state.resistance; // 0.5 A
          const input = parseFloat(state.userCurrentInput);
          if (Math.abs(input - expectedI) < 0.05) {
            return {
              success: true,
              feedback: `Correct! V = ${state.voltage}V and R = ${state.resistance}Ω yields exactly ${expectedI} Amperes (500mA). Notice how doubling resistance reduced current by half.`,
              nextSuggestedStep: "Proceed to investigate component fault diagnostics."
            };
          }
          return {
            success: false,
            feedback: `Incorrect calculation. Remember Ohm's law: I = V / R. Divide ${state.voltage}V by ${state.resistance}Ω.`
          };
        }
      },
      {
        id: "task-3-fault",
        title: "Step 3: Fault Diagnosis & Correction",
        stage: "application",
        type: "investigate",
        instruction: "The current circuit output has dropped to 0A despite switch being closed. Measure test points to identify whether the fault is an Open Resistor or Blown Fuse, then replace the faulty component.",
        initialState: { diagnosedFault: "", replacementDone: false },
        validation: (state) => {
          if (state.diagnosedFault === "blown_fuse" && state.replacementDone) {
            return {
              success: true,
              feedback: "Fault correctly isolated! The protective fuse was blown due to an earlier power surge. Replacing the fuse restored 12V supply potential.",
              nextSuggestedStep: "Reflect on how circuit protection prevents equipment damage."
            };
          }
          return {
            success: false,
            feedback: "Fault not resolved. Check continuity across the fuse element and select 'blown_fuse' then click Replace Fuse."
          };
        }
      },
      {
        id: "task-4-reflection",
        title: "Step 4: Engineering Reflection",
        stage: "reflection",
        type: "annotate",
        instruction: "Explain why adding a parallel resistor decreases total equivalent circuit resistance and increases total current draw.",
        initialState: { responseText: "" },
        validation: (state) => {
          if (state.responseText.trim().length >= 25) {
            return {
              success: true,
              feedback: "Insightful reflection! Parallel paths provide additional conductances, allowing total current to increase from the power source."
            };
          }
          return {
            success: false,
            feedback: "Please provide a more detailed explanation (at least 25 characters) covering current division and total circuit conductance."
          };
        }
      }
    ]
  },
  {
    id: "math-surveying-geometry",
    title: "Geometric Area & Coordinate Land Surveying",
    discipline: "mathematics",
    description: "Manipulate shape vertices on a spatial grid, calculate triangular and polygonal land parcel areas using Heron's formula and coordinate geometry, and evaluate boundary encroachments.",
    difficulty: "Intermediate",
    estimatedTimeMinutes: 25,
    learningObjectives: [
      "Apply coordinate geometry formulas to spatial boundaries",
      "Calculate area using Heron's Formula and Shoelace Method",
      "Evaluate land boundary measurements and geometric scale factors",
      "Solve real-world civil surveying and land registration problems"
    ],
    instructorGuide: {
      instructorName: "Elena Rostova",
      role: "Senior Geodetic Surveyor",
      ethnicityBackground: "Eastern European / Caucasian",
      introMessage: "Greetings! I'm Elena Rostova. Today we'll apply geometric principles and coordinate mathematics to accurately map and calculate real-world land parcel boundaries."
    },
    tasks: [
      {
        id: "math-task-1",
        title: "Step 1: Polygon Vertex Placement",
        stage: "knowledge",
        type: "drag_drop",
        instruction: "Drag the corner survey boundary posts to grid coordinates A(0,0), B(40,0), C(40,30), and D(0,30) in meters.",
        initialState: { coords: { A: [5,5], B: [30,5], C: [25,25], D: [10,20] } },
        validation: (state) => {
          const { A, B, C, D } = state.coords;
          if (A[0] === 0 && A[1] === 0 && B[0] === 40 && B[1] === 0 && C[0] === 40 && C[1] === 30 && D[0] === 0 && D[1] === 30) {
            return {
              success: true,
              feedback: "Boundary posts accurately aligned! The plot forms a 40m x 30m rectangular polygon parcel.",
              nextSuggestedStep: "Now calculate the exact plot area in square meters and acres."
            };
          }
          return {
            success: false,
            feedback: "Corner coordinates do not match the required target grid positions: A(0,0), B(40,0), C(40,30), D(0,30)."
          };
        }
      },
      {
        id: "math-task-2",
        title: "Step 2: Parcel Area Calculation",
        stage: "understanding",
        type: "calculate",
        instruction: "Calculate the plot area in square meters (Area = Width × Length). Convert the area to acres (1 acre ≈ 4,046.86 m²).",
        initialState: { areaSqm: "", areaAcres: "" },
        validation: (state) => {
          const sqm = parseFloat(state.areaSqm);
          const acres = parseFloat(state.areaAcres);
          if (sqm === 1200 && Math.abs(acres - 0.2965) < 0.02) {
            return {
              success: true,
              feedback: "Spot on! 40m × 30m = 1,200 m², which equals 0.2966 acres.",
              nextSuggestedStep: "Proceed to partition the parcel along a diagonal boundary."
            };
          }
          return {
            success: false,
            feedback: "Check your area calculation. 40m × 30m = 1,200 m². Divide 1,200 by 4046.86 to get acres."
          };
        }
      },
      {
        id: "math-task-3",
        title: "Step 3: Triangular Partition & Diagonal Length",
        stage: "application",
        type: "calculate",
        instruction: "A diagonal fence line connects corner A(0,0) to C(40,30). Calculate the exact length of the diagonal boundary using the Pythagorean theorem (a² + b² = c²).",
        initialState: { diagonalInput: "" },
        validation: (state) => {
          const val = parseFloat(state.diagonalInput);
          if (Math.abs(val - 50) < 0.1) {
            return {
              success: true,
              feedback: "Perfect! √(40² + 30²) = √(1600 + 900) = √2500 = 50.0 meters.",
              nextSuggestedStep: "Reflect on surveyor tolerances."
            };
          }
          return {
            success: false,
            feedback: "Incorrect length. Apply Pythagorean theorem: √(40² + 30²)."
          };
        }
      }
    ]
  },
  {
    id: "agriculture-soil-irrigation",
    title: "Crop Density, Soil Conditions & Irrigation Planning",
    discipline: "agriculture",
    description: "Explore planting spacing, soil pH and moisture balance, calculate crop water requirement ratios, and optimize farm resource allocation.",
    difficulty: "Basic",
    estimatedTimeMinutes: 18,
    learningObjectives: [
      "Determine crop planting density based on row spacing guidelines",
      "Balance soil pH and nitrogen-phosphorus-potassium (NPK) ratios",
      "Calculate daily crop water requirements in liters per hectare",
      "Optimize yield output against available irrigation capacity"
    ],
    instructorGuide: {
      instructorName: "Dr. Mei Ling Tan",
      role: "Agronomist & Sustainable Farming Specialist",
      ethnicityBackground: "East Asian / Malaysian",
      introMessage: "Hello! I'm Dr. Mei Ling Tan. Agricultural efficiency depends on precision: planting density, soil health, and controlled drip irrigation. Let's model our farm parcel."
    },
    tasks: [
      {
        id: "agri-task-1",
        title: "Step 1: Plant Density Allocation",
        stage: "knowledge",
        type: "drag_drop",
        instruction: "Configure maize planting spacing to 75 cm between rows and 25 cm between plants on a 1-hectare field (10,000 m²).",
        initialState: { rowSpacingCm: 100, plantSpacingCm: 50, calculatedDensity: 20000 },
        validation: (state) => {
          if (state.rowSpacingCm === 75 && state.plantSpacingCm === 25) {
            return {
              success: true,
              feedback: "Optimal spacing configured! At 75cm × 25cm, planting density reaches 53,333 plants per hectare.",
              nextSuggestedStep: "Now test soil pH amendment and fertilizer balance."
            };
          }
          return {
            success: false,
            feedback: "Set row spacing to 75 cm and plant spacing to 25 cm."
          };
        }
      },
      {
        id: "agri-task-2",
        title: "Step 2: Soil pH & Moisture Balancing",
        stage: "understanding",
        type: "configure",
        instruction: "Current soil pH is 5.2 (acidic). Add agricultural lime (CaCO₃) to raise pH to the optimal range of 6.2 - 6.8 for maize nutrient uptake.",
        initialState: { currentPh: 5.2, limeKgAdded: 0 },
        validation: (state) => {
          const effectivePh = 5.2 + (state.limeKgAdded * 0.003);
          if (effectivePh >= 6.2 && effectivePh <= 6.8) {
            return {
              success: true,
              feedback: `Soil pH successfully restored to ${effectivePh.toFixed(1)}! Micronutrients and nitrogen are now freely available to root systems.`,
              nextSuggestedStep: "Calculate daily drip irrigation volume required."
            };
          }
          return {
            success: false,
            feedback: `Current pH is ${effectivePh.toFixed(1)}. Adjust lime dosage until target pH reaches 6.2 - 6.8.`
          };
        }
      },
      {
        id: "agri-task-3",
        title: "Step 3: Water Requirement Calculation",
        stage: "application",
        type: "calculate",
        instruction: "If daily evapotranspiration (ETc) requires 5 liters per plant for 53,333 plants, calculate the total daily water required in cubic meters (m³) where 1 m³ = 1,000 liters.",
        initialState: { waterInputM3: "" },
        validation: (state) => {
          const val = parseFloat(state.waterInputM3);
          if (Math.abs(val - 266.6) < 2) {
            return {
              success: true,
              feedback: "Exact irrigation volume calculated! 266.7 m³ per day supplies the full 1-hectare maize crop through drip lines.",
              nextSuggestedStep: "Save farm model to Portfolio."
            };
          }
          return {
            success: false,
            feedback: "Calculate total liters (53,333 plants × 5 L = 266,665 L), then divide by 1,000 to convert to m³ (266.7 m³)."
          };
        }
      }
    ]
  },
  {
    id: "history-source-criticism",
    title: "Primary Source Evidence & Historical Analysis",
    discipline: "history",
    description: "Examine primary source documents and artifacts, assess source reliability, compare conflicting accounts, construct chronological timelines, and justify historical conclusions.",
    difficulty: "Intermediate",
    estimatedTimeMinutes: 22,
    learningObjectives: [
      "Distinguish primary vs secondary historical evidence sources",
      "Identify author bias, provenance, and historical context",
      "Construct accurate chronological sequence of major events",
      "Evaluate conflicting historical testimony to formulate backed claims"
    ],
    instructorGuide: {
      instructorName: "Prof. Tariq Al-Mansoor",
      role: "Historian & Archival Researcher",
      ethnicityBackground: "North African / Arab",
      introMessage: "Welcome to the Historical Inquiry Lab. I am Prof. Tariq Al-Mansoor. History is not merely memorizing dates—it is investigating evidence, cross-examining sources, and assessing reliability."
    },
    tasks: [
      {
        id: "hist-task-1",
        title: "Step 1: Source Provenance & Classification",
        stage: "knowledge",
        type: "drag_drop",
        instruction: "Classify Document A (Royal Decree signed in 1844) and Document B (Textbook written in 1998) into Primary or Secondary Sources.",
        initialState: { docAClassification: "", docBClassification: "" },
        validation: (state) => {
          if (state.docAClassification === "primary" && state.docBClassification === "secondary") {
            return {
              success: true,
              feedback: "Accurate classification! Document A is a contemporaneous primary source (1844), while Document B is an interpretive secondary account (1998).",
              nextSuggestedStep: "Analyze author bias and reliability."
            };
          }
          return {
            success: false,
            feedback: "Document A (created in 1844) is Primary. Document B (written in 1998) is Secondary."
          };
        }
      },
      {
        id: "hist-task-2",
        title: "Step 2: Reliability Assessment & Cross-Examination",
        stage: "understanding",
        type: "investigate",
        instruction: "Document C claims trade routes closed in 1850, but merchant logbooks show active shipments in 1852. Evaluate source credibility based on corroborating evidence.",
        initialState: { selectedReliableDoc: "", reasoning: "" },
        validation: (state) => {
          if (state.selectedReliableDoc === "merchant_logs" && state.reasoning.trim().length >= 20) {
            return {
              success: true,
              feedback: "Sound historical reasoning! First-hand financial merchant logbooks provide empirical corroboration superior to single narrative claims.",
              nextSuggestedStep: "Construct chronological timeline."
            };
          }
          return {
            success: false,
            feedback: "Select merchant_logs and provide detailed historical reasoning (at least 20 characters)."
          };
        }
      },
      {
        id: "hist-task-3",
        title: "Step 3: Timeline Construction & Synthesis",
        stage: "application",
        type: "annotate",
        instruction: "Construct a chronological sequence for events: 1. Bond of 1844 signed, 2. Cocoa introduced by Tetteh Quarshie (1879), 3. Independence declared (1957).",
        initialState: { sequence: [] },
        validation: (state) => {
          const seqStr = state.sequence.join(",");
          if (seqStr === "bond1844,cocoa1879,ind1957") {
            return {
              success: true,
              feedback: "Chronological sequence accurate! 1844 → 1879 → 1957.",
              nextSuggestedStep: "Complete reflection synthesis."
            };
          }
          return {
            success: false,
            feedback: "Order events chronologically by year: 1844, then 1879, then 1957."
          };
        }
      }
    ]
  },
  {
    id: "ict-network-config",
    title: "Network Topology & IP Configuration Diagnostics",
    discipline: "ict",
    description: "Assemble network hardware topology, configure IPv4 addresses and subnet masks, execute ping diagnostics, and troubleshoot packet loss.",
    difficulty: "Intermediate",
    estimatedTimeMinutes: 20,
    learningObjectives: [
      "Understand Client-Server and Switch-Router topology architecture",
      "Configure IPv4 addressing, subnetting, and default gateways",
      "Run ICMP echo diagnostics and isolate routing bottlenecks",
      "Troubleshoot interface misconfigurations and DNS resolution"
    ],
    instructorGuide: {
      instructorName: "Sarah Jenkins",
      role: "Network Operations Engineer",
      ethnicityBackground: "Caucasian / British",
      introMessage: "Hi there! I'm Sarah Jenkins. Today we'll wire up a corporate LAN branch, configure static IP addresses, and test packet routing."
    },
    tasks: [
      {
        id: "ict-task-1",
        title: "Step 1: Network Topology Assembly",
        stage: "knowledge",
        type: "assemble",
        instruction: "Connect PC-01 (Workstation) to Switch-01 using an Ethernet Straight-Through Cable, then connect Switch-01 to Gateway Router-01.",
        initialState: { pcConnected: false, routerConnected: false },
        validation: (state) => {
          if (state.pcConnected && state.routerConnected) {
            return {
              success: true,
              feedback: "Physical topology assembled! Layer 1 ethernet connections established across Switch-01 and Gateway Router-01.",
              nextSuggestedStep: "Configure static IP addressing parameters."
            };
          }
          return {
            success: false,
            feedback: "Connect both PC-01 to Switch-01 and Switch-01 to Gateway Router-01."
          };
        }
      },
      {
        id: "ict-task-2",
        title: "Step 2: IPv4 & Subnet Mask Configuration",
        stage: "understanding",
        type: "configure",
        instruction: "Configure PC-01 with IP Address 192.168.1.50, Subnet Mask 255.255.255.0 (/24), and Gateway 192.168.1.1.",
        initialState: { ip: "", subnet: "", gateway: "" },
        validation: (state) => {
          if (state.ip.trim() === "192.168.1.50" && state.subnet.trim() === "255.255.255.0" && state.gateway.trim() === "192.168.1.1") {
            return {
              success: true,
              feedback: "IP parameters configured correctly! PC-01 now resides on the 192.168.1.0/24 subnet.",
              nextSuggestedStep: "Test ICMP ping communication to Gateway Router-01."
            };
          }
          return {
            success: false,
            feedback: "Check IP entries: IP = 192.168.1.50, Subnet = 255.255.255.0, Gateway = 192.168.1.1."
          };
        }
      },
      {
        id: "ict-task-3",
        title: "Step 3: Fault Diagnostics & ICMP Test",
        stage: "application",
        type: "investigate",
        instruction: "Run ping 192.168.1.1. If packet loss occurs, inspect gateway interface status and enable interface GigabitEthernet0/0.",
        initialState: { interfaceUp: false, pingSuccess: false },
        validation: (state) => {
          if (state.interfaceUp && state.pingSuccess) {
            return {
              success: true,
              feedback: "Ping response received! 0% packet loss (4 packets sent, 4 received, RTT < 1ms). Topology is fully operational.",
              nextSuggestedStep: "Save project topology to Portfolio."
            };
          }
          return {
            success: false,
            feedback: "Toggle Interface GigabitEthernet0/0 state to UP and click Execute Ping Diagnostic."
          };
        }
      }
    ]
  },
  {
    id: "geo-contour-mapping",
    title: "Topographic Mapping, Elevation Profiles & Surveying",
    discipline: "geography",
    description: "Interpret contour lines, calculate land slope gradients, construct cross-sectional elevation profiles, and analyze watershed drainage runoff.",
    difficulty: "Intermediate",
    estimatedTimeMinutes: 22,
    learningObjectives: [
      "Read index and intermediate contour line elevations",
      "Calculate vertical gradient percentage (Rise / Run)",
      "Construct topographical elevation profile along transect line A-B",
      "Identify ridges, valleys, and catchment drainage basins"
    ],
    instructorGuide: {
      instructorName: "Arun Patel",
      role: "GIS & Physical Geographer",
      ethnicityBackground: "South Asian / Indian",
      introMessage: "Namaste! I'm Arun Patel. Contour maps turn 2D paper into 3D landscapes. Today we'll measure slope steepness and construct transect elevation profiles."
    },
    tasks: [
      {
        id: "geo-task-1",
        title: "Step 1: Contour Interval Reading",
        stage: "knowledge",
        type: "calculate",
        instruction: "Contour lines are drawn at 20-meter intervals. Point A lies on contour line 200m and Point B lies on contour line 340m. Calculate total elevation gain (rise).",
        initialState: { riseInput: "" },
        validation: (state) => {
          const val = parseFloat(state.riseInput);
          if (val === 140) {
            return {
              success: true,
              feedback: "Correct! Rise = 340m - 200m = 140 meters vertical elevation gain.",
              nextSuggestedStep: "Calculate gradient percentage."
            };
          }
          return {
            success: false,
            feedback: "Subtract starting elevation (200m) from ending elevation (340m)."
          };
        }
      },
      {
        id: "geo-task-2",
        title: "Step 2: Slope Gradient Calculation",
        stage: "understanding",
        type: "calculate",
        instruction: "If horizontal distance between A and B is 1,400 meters, calculate the slope gradient as a percentage (Gradient = [Rise / Run] × 100).",
        initialState: { gradientInput: "" },
        validation: (state) => {
          const val = parseFloat(state.gradientInput);
          if (Math.abs(val - 10) < 0.2) {
            return {
              success: true,
              feedback: "Perfect! (140m / 1,400m) × 100 = 10.0% gradient slope.",
              nextSuggestedStep: "Construct cross-sectional elevation profile."
            };
          }
          return {
            success: false,
            feedback: "Divide rise (140) by horizontal distance (1,400) and multiply by 100 (10%)."
          };
        }
      }
    ]
  }
];

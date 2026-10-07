export type EducationLevel = "JHS" | "SHS" | "Both";

export type FormulaCategory =
  | "Mathematics"
  | "Physics"
  | "Chemistry"
  | "Statistics & Probability"
  | "Geometry & Trigonometry"
  | "Financial & Business Math"
  | "Scientific Calculations"
  | "English & Essay Guidance"
  | "Social Studies"
  | "ICT & Computer Science";

export interface FormulaVariable {
  symbol: string;
  name: string;
  unit?: string;
  defaultValue?: number;
  description?: string;
}

export interface PracticeQuestion {
  id: string;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface FormulaItem {
  id: string;
  title: string;
  category: FormulaCategory;
  level: EducationLevel;
  topic: string;
  summary: string;
  formulaLatex?: string;
  formulaDisplay: string;
  description: string;
  variables?: FormulaVariable[];
  targetVariable?: string; // symbol to calculate
  calculate?: (inputs: Record<string, number>) => {
    result: number;
    unit?: string;
    steps: string[];
  };
  structuredGuide?: {
    overview: string;
    keyRules: string[];
    frameworkSteps: string[];
    sampleAnswer: string;
  };
  workedExamples: {
    problem: string;
    solutionSteps: string[];
    finalAnswer: string;
  }[];
  practiceQuestions: PracticeQuestion[];
}

export const FORMULA_CATEGORIES: FormulaCategory[] = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Statistics & Probability",
  "Geometry & Trigonometry",
  "Financial & Business Math",
  "Scientific Calculations",
  "English & Essay Guidance",
  "Social Studies",
  "ICT & Computer Science",
];

export const FORMULAS_DATA: FormulaItem[] = [
  // --- MATHEMATICS ---
  {
    id: "quadratic-formula",
    title: "Quadratic Formula",
    category: "Mathematics",
    level: "SHS",
    topic: "Algebra & Polynomials",
    summary: "Solves quadratic equations of the form ax² + bx + c = 0.",
    formulaLatex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
    formulaDisplay: "x = (-b ± √(b² - 4ac)) / (2a)",
    description: "Used to find the roots (solutions) of any quadratic equation given real coefficients a, b, and c.",
    variables: [
      { symbol: "a", name: "Coefficient a (x²)", defaultValue: 1 },
      { symbol: "b", name: "Coefficient b (x)", defaultValue: -5 },
      { symbol: "c", name: "Constant term c", defaultValue: 6 },
    ],
    targetVariable: "x",
    calculate: (inputs) => {
      const a = inputs.a ?? 1;
      const b = inputs.b ?? 0;
      const c = inputs.c ?? 0;

      if (a === 0) {
        return {
          result: -c / (b || 1),
          unit: "",
          steps: [
            "Since a = 0, equation reduces to linear: bx + c = 0",
            `x = -c / b = -(${c}) / ${b} = ${-c / (b || 1)}`,
          ],
        };
      }

      const discriminant = b * b - 4 * a * c;
      const steps = [
        `Given a = ${a}, b = ${b}, c = ${c}`,
        `Identify discriminant Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = ${discriminant}`,
      ];

      if (discriminant < 0) {
        const realPart = (-b / (2 * a)).toFixed(2);
        const imagPart = (Math.sqrt(-discriminant) / (2 * a)).toFixed(2);
        steps.push(`Discriminant is negative (${discriminant}), yielding complex conjugate roots.`);
        steps.push(`x₁ = ${realPart} + ${imagPart}i, x₂ = ${realPart} - ${imagPart}i`);
        return {
          result: -b / (2 * a),
          unit: " (Real Part)",
          steps,
        };
      }

      const x1 = (-b + Math.sqrt(discriminant)) / (2 * a);
      const x2 = (-b - Math.sqrt(discriminant)) / (2 * a);

      steps.push(`Calculate x₁ = (-(${b}) + √${discriminant}) / (2 * ${a}) = ${x1}`);
      steps.push(`Calculate x₂ = (-(${b}) - √${discriminant}) / (2 * ${a}) = ${x2}`);
      steps.push(`Roots are x₁ = ${x1} and x₂ = ${x2}`);

      return {
        result: x1,
        unit: ` (or x₂ = ${x2})`,
        steps,
      };
    },
    workedExamples: [
      {
        problem: "Solve x² - 5x + 6 = 0 for x.",
        solutionSteps: [
          "Identify a = 1, b = -5, c = 6",
          "Δ = (-5)² - 4(1)(6) = 25 - 24 = 1",
          "x₁ = (-(-5) + √1) / (2 * 1) = (5 + 1) / 2 = 3",
          "x₂ = (-(-5) - √1) / (2 * 1) = (5 - 1) / 2 = 2",
        ],
        finalAnswer: "x = 3 or x = 2",
      },
    ],
    practiceQuestions: [
      {
        id: "q-quad-1",
        question: "What are the roots of 2x² - 8x + 6 = 0?",
        options: ["x = 1 or x = 3", "x = -1 or x = -3", "x = 2 or x = 4", "x = 0 or x = 3"],
        correctAnswer: "x = 1 or x = 3",
        explanation: "Divide by 2: x² - 4x + 3 = 0 -> (x-1)(x-3) = 0 -> x = 1, 3.",
      },
    ],
  },
  {
    id: "pythagorean-theorem",
    title: "Pythagorean Theorem",
    category: "Geometry & Trigonometry",
    level: "Both",
    topic: "Right-Angled Triangles",
    summary: "Relates the length of sides in a right-angled triangle.",
    formulaDisplay: "a² + b² = c²  =>  c = √(a² + b²)",
    description: "In any right-angled triangle, the square of the hypotenuse (c) is equal to the sum of the squares of the other two sides (a and b).",
    variables: [
      { symbol: "a", name: "Side A", defaultValue: 3, unit: "cm" },
      { symbol: "b", name: "Side B", defaultValue: 4, unit: "cm" },
    ],
    targetVariable: "c (Hypotenuse)",
    calculate: (inputs) => {
      const a = inputs.a ?? 0;
      const b = inputs.b ?? 0;
      const c = Math.sqrt(a * a + b * b);
      return {
        result: parseFloat(c.toFixed(4)),
        unit: "units",
        steps: [
          `Formula: c = √(a² + b²)`,
          `Substitute values: c = √(${a}² + ${b}²)`,
          `Compute squares: c = √(${a * a} + ${b * b})`,
          `Sum: c = √(${a * a + b * b})`,
          `Square root: c = ${c.toFixed(4)}`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Find the hypotenuse of a right triangle with legs 6 cm and 8 cm.",
        solutionSteps: [
          "a = 6, b = 8",
          "c² = 6² + 8² = 36 + 64 = 100",
          "c = √100 = 10 cm",
        ],
        finalAnswer: "10 cm",
      },
    ],
    practiceQuestions: [
      {
        id: "q-pyth-1",
        question: "If a = 5 cm and c = 13 cm, what is side b?",
        options: ["12 cm", "8 cm", "10 cm", "14 cm"],
        correctAnswer: "12 cm",
        explanation: "b = √(c² - a²) = √(169 - 25) = √144 = 12 cm.",
      },
    ],
  },
  {
    id: "simple-interest",
    title: "Simple Interest",
    category: "Financial & Business Math",
    level: "Both",
    topic: "Interest & Investments",
    summary: "Calculates interest earned or paid over a given period.",
    formulaDisplay: "I = (P * R * T) / 100",
    description: "Computes simple interest on a principal amount P at an annual percentage rate R over time T in years.",
    variables: [
      { symbol: "P", name: "Principal Amount", defaultValue: 1000, unit: "GHS" },
      { symbol: "R", name: "Annual Interest Rate (%)", defaultValue: 12, unit: "%" },
      { symbol: "T", name: "Time in Years", defaultValue: 2, unit: "yrs" },
    ],
    targetVariable: "I (Interest)",
    calculate: (inputs) => {
      const P = inputs.P ?? 0;
      const R = inputs.R ?? 0;
      const T = inputs.T ?? 0;
      const I = (P * R * T) / 100;
      const totalAmount = P + I;
      return {
        result: parseFloat(I.toFixed(2)),
        unit: "GHS",
        steps: [
          `Formula: I = (P * R * T) / 100`,
          `Substitute: I = (${P} * ${R} * ${T}) / 100`,
          `Numerator: ${P * R * T}`,
          `Divide by 100: I = GHS ${I.toFixed(2)}`,
          `Total Accumulated Amount A = P + I = ${P} + ${I.toFixed(2)} = GHS ${totalAmount.toFixed(2)}`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Calculate simple interest on GHS 2,500 invested at 8% per annum for 3 years.",
        solutionSteps: [
          "P = 2500, R = 8, T = 3",
          "I = (2500 * 8 * 3) / 100",
          "I = 60000 / 100 = 600 GHS",
        ],
        finalAnswer: "GHS 600",
      },
    ],
    practiceQuestions: [
      {
        id: "q-si-1",
        question: "How long will GHS 500 take to yield GHS 100 interest at 10% per annum simple interest?",
        options: ["2 years", "1.5 years", "3 years", "5 years"],
        correctAnswer: "2 years",
        explanation: "T = (100 * I) / (P * R) = (100 * 100) / (500 * 10) = 10000 / 5000 = 2 years.",
      },
    ],
  },
  {
    id: "compound-interest",
    title: "Compound Interest Amount",
    category: "Financial & Business Math",
    level: "SHS",
    topic: "Banking & Savings",
    summary: "Calculates total accumulated amount with compound interest.",
    formulaDisplay: "A = P(1 + r/n)^(n*t)",
    description: "Calculates the total amount accrued when interest is compounded n times per year.",
    variables: [
      { symbol: "P", name: "Principal Amount", defaultValue: 2000, unit: "GHS" },
      { symbol: "r", name: "Annual Rate (decimal e.g. 0.10 for 10%)", defaultValue: 0.1, unit: "decimal" },
      { symbol: "n", name: "Compounding periods per year", defaultValue: 1, unit: "times/yr" },
      { symbol: "t", name: "Time in years", defaultValue: 3, unit: "yrs" },
    ],
    targetVariable: "A (Total Amount)",
    calculate: (inputs) => {
      const P = inputs.P ?? 0;
      const r = inputs.r ?? 0;
      const n = inputs.n ?? 1;
      const t = inputs.t ?? 0;
      const A = P * Math.pow(1 + r / n, n * t);
      const interest = A - P;
      return {
        result: parseFloat(A.toFixed(2)),
        unit: "GHS",
        steps: [
          `Formula: A = P(1 + r/n)^(n*t)`,
          `Per-period rate: r/n = ${r}/${n} = ${r / n}`,
          `Total compounding cycles: n*t = ${n} * ${t} = ${n * t}`,
          `Base factor: (1 + ${r / n}) = ${1 + r / n}`,
          `Exponentiation: (${1 + r / n})^${n * t} = ${Math.pow(1 + r / n, n * t).toFixed(6)}`,
          `Multiply by Principal: GHS ${A.toFixed(2)}`,
          `Compound Interest Earned = A - P = GHS ${interest.toFixed(2)}`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Find the total amount after 2 years on GHS 1,000 at 10% compounded annually.",
        solutionSteps: [
          "P = 1000, r = 0.10, n = 1, t = 2",
          "A = 1000 * (1 + 0.10/1)^(1*2)",
          "A = 1000 * (1.10)² = 1000 * 1.21 = GHS 1,210",
        ],
        finalAnswer: "GHS 1,210",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ci-1",
        question: "What is the compound interest on GHS 4,000 at 5% per annum for 2 years compounded annually?",
        options: ["GHS 410", "GHS 400", "GHS 4410", "GHS 200"],
        correctAnswer: "GHS 410",
        explanation: "A = 4000 * (1.05)² = 4000 * 1.1025 = GHS 4410. Interest = 4410 - 4000 = GHS 410.",
      },
    ],
  },

  // --- PHYSICS ---
  {
    id: "eistein-mass-energy",
    title: "Mass-Energy Equivalence",
    category: "Physics",
    level: "SHS",
    topic: "Modern & Atomic Physics",
    summary: "Relates mass to rest-frame energy.",
    formulaDisplay: "E = m * c²",
    description: "Calculates energy equivalent of mass m, where c is the speed of light in vacuum (≈ 3.0 × 10⁸ m/s).",
    variables: [
      { symbol: "m", name: "Mass", defaultValue: 1, unit: "kg" },
      { symbol: "c", name: "Speed of Light", defaultValue: 299792458, unit: "m/s" },
    ],
    targetVariable: "E (Energy)",
    calculate: (inputs) => {
      const m = inputs.m ?? 1;
      const c = inputs.c ?? 299792458;
      const E = m * c * c;
      return {
        result: E,
        unit: "Joules (J)",
        steps: [
          `Formula: E = m * c²`,
          `Given m = ${m} kg, c = ${c} m/s`,
          `c² = (${c})² = ${(c * c).toExponential(4)} m²/s²`,
          `E = ${m} * ${(c * c).toExponential(4)} = ${E.toExponential(6)} Joules`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Calculate the energy released if 0.001 kg (1 gram) of matter is completely converted to energy.",
        solutionSteps: [
          "m = 0.001 kg, c = 3.0 × 10⁸ m/s",
          "E = 0.001 * (3.0 × 10⁸)²",
          "E = 10⁻³ * 9.0 × 10¹⁶ = 9.0 × 10¹³ Joules",
        ],
        finalAnswer: "9.0 × 10¹³ J",
      },
    ],
    practiceQuestions: [
      {
        id: "q-me-1",
        question: "In atomic units, if 2 kg of mass is converted into energy, how much energy is generated (c = 3×10⁸ m/s)?",
        options: ["1.8 × 10¹⁷ J", "6.0 × 10⁸ J", "9.0 × 10¹⁶ J", "3.6 × 10¹⁷ J"],
        correctAnswer: "1.8 × 10¹⁷ J",
        explanation: "E = 2 * (3×10⁸)² = 2 * 9×10¹⁶ = 1.8 × 10¹⁷ J.",
      },
    ],
  },
  {
    id: "ohms-law",
    title: "Ohm's Law",
    category: "Physics",
    level: "Both",
    topic: "Electricity & Circuits",
    summary: "Relates Voltage, Current, and Resistance in electrical circuits.",
    formulaDisplay: "V = I * R",
    description: "Voltage (V) across a conductor is proportional to current (I) flowing through it at constant temperature.",
    variables: [
      { symbol: "I", name: "Current", defaultValue: 2, unit: "A" },
      { symbol: "R", name: "Resistance", defaultValue: 10, unit: "Ω" },
    ],
    targetVariable: "V (Voltage)",
    calculate: (inputs) => {
      const I = inputs.I ?? 0;
      const R = inputs.R ?? 0;
      const V = I * R;
      const power = V * I;
      return {
        result: parseFloat(V.toFixed(2)),
        unit: "Volts (V)",
        steps: [
          `Formula: V = I * R`,
          `Current I = ${I} Amperes`,
          `Resistance R = ${R} Ohms`,
          `V = ${I} * ${R} = ${V.toFixed(2)} Volts`,
          `Dissipated Power P = V * I = ${V.toFixed(2)} * ${I} = ${power.toFixed(2)} Watts`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Find the potential difference across a 15 Ω resistor carrying 4 A current.",
        solutionSteps: [
          "I = 4 A, R = 15 Ω",
          "V = 4 * 15 = 60 V",
        ],
        finalAnswer: "60 V",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ohm-1",
        question: "What resistance allows 0.5 A current under a 12 V potential difference?",
        options: ["24 Ω", "6 Ω", "12.5 Ω", "48 Ω"],
        correctAnswer: "24 Ω",
        explanation: "R = V / I = 12 / 0.5 = 24 Ω.",
      },
    ],
  },
  {
    id: "newtons-second-law",
    title: "Newton's Second Law of Motion",
    category: "Physics",
    level: "Both",
    topic: "Mechanics & Forces",
    summary: "Force equals mass times acceleration.",
    formulaDisplay: "F = m * a",
    description: "The rate of change of momentum is directly proportional to the applied force in the direction of force.",
    variables: [
      { symbol: "m", name: "Mass", defaultValue: 50, unit: "kg" },
      { symbol: "a", name: "Acceleration", defaultValue: 9.8, unit: "m/s²" },
    ],
    targetVariable: "F (Force)",
    calculate: (inputs) => {
      const m = inputs.m ?? 0;
      const a = inputs.a ?? 0;
      const F = m * a;
      return {
        result: parseFloat(F.toFixed(2)),
        unit: "Newtons (N)",
        steps: [
          `Formula: F = m * a`,
          `Mass m = ${m} kg`,
          `Acceleration a = ${a} m/s²`,
          `F = ${m} * ${a} = ${F.toFixed(2)} N`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Calculate the force required to accelerate a 1200 kg car at 2.5 m/s².",
        solutionSteps: [
          "m = 1200 kg, a = 2.5 m/s²",
          "F = 1200 * 2.5 = 3000 N",
        ],
        finalAnswer: "3000 N",
      },
    ],
    practiceQuestions: [
      {
        id: "q-newt-1",
        question: "If a 50 N force accelerates an object at 5 m/s², what is its mass?",
        options: ["10 kg", "250 kg", "0.1 kg", "25 kg"],
        correctAnswer: "10 kg",
        explanation: "m = F / a = 50 / 5 = 10 kg.",
      },
    ],
  },

  // --- CHEMISTRY ---
  {
    id: "moles-mass-molar",
    title: "Moles, Mass and Molar Mass",
    category: "Chemistry",
    level: "Both",
    topic: "Stoichiometry",
    summary: "Relates chemical amount in moles to mass and molar mass.",
    formulaDisplay: "n = m / M",
    description: "Number of moles (n) equals mass in grams (m) divided by molar mass in g/mol (M).",
    variables: [
      { symbol: "m", name: "Mass in grams", defaultValue: 18, unit: "g" },
      { symbol: "M", name: "Molar Mass", defaultValue: 18, unit: "g/mol" },
    ],
    targetVariable: "n (Moles)",
    calculate: (inputs) => {
      const m = inputs.m ?? 0;
      const M = inputs.M ?? 1;
      const n = m / M;
      const avogadro = 6.022e23;
      const particles = n * avogadro;
      return {
        result: parseFloat(n.toFixed(4)),
        unit: "moles (mol)",
        steps: [
          `Formula: n = m / M`,
          `Mass m = ${m} g`,
          `Molar mass M = ${M} g/mol`,
          `n = ${m} / ${M} = ${n.toFixed(4)} mol`,
          `Number of molecules = n * N_A = ${n.toFixed(4)} * 6.022 × 10²³ = ${particles.toExponential(4)} molecules`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Find the number of moles in 36 g of water (H₂O, M = 18 g/mol).",
        solutionSteps: [
          "m = 36 g, M = 18 g/mol",
          "n = 36 / 18 = 2 moles",
        ],
        finalAnswer: "2 mol",
      },
    ],
    practiceQuestions: [
      {
        id: "q-mol-1",
        question: "How many grams are in 0.5 moles of NaCl (Molar mass = 58.5 g/mol)?",
        options: ["29.25 g", "117 g", "58.5 g", "14.62 g"],
        correctAnswer: "29.25 g",
        explanation: "m = n * M = 0.5 * 58.5 = 29.25 g.",
      },
    ],
  },
  {
    id: "molarity-concentration",
    title: "Molarity & Concentration",
    category: "Chemistry",
    level: "SHS",
    topic: "Solutions & Volumetric Analysis",
    summary: "Calculates molar concentration of a solute in volume of solution.",
    formulaDisplay: "C = n / V  =  m / (M * V)",
    description: "Concentration C (mol/dm³) equals moles of solute n divided by volume V in dm³ (or liters).",
    variables: [
      { symbol: "n", name: "Moles of solute", defaultValue: 0.5, unit: "mol" },
      { symbol: "V", name: "Volume of solution", defaultValue: 0.25, unit: "dm³ (L)" },
    ],
    targetVariable: "C (Molarity)",
    calculate: (inputs) => {
      const n = inputs.n ?? 0;
      const V = inputs.V ?? 1;
      const C = n / V;
      return {
        result: parseFloat(C.toFixed(4)),
        unit: "mol/dm³ (M)",
        steps: [
          `Formula: C = n / V`,
          `Moles n = ${n} mol`,
          `Volume V = ${V} dm³ (L)`,
          `C = ${n} / ${V} = ${C.toFixed(4)} mol/dm³`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Calculate the molarity of NaOH when 0.1 mol is dissolved in 0.5 dm³ solution.",
        solutionSteps: [
          "n = 0.1 mol, V = 0.5 dm³",
          "C = 0.1 / 0.5 = 0.2 mol/dm³",
        ],
        finalAnswer: "0.2 M",
      },
    ],
    practiceQuestions: [
      {
        id: "q-conc-1",
        question: "What volume of solution is required to prepare a 0.5 mol/dm³ solution using 2.0 moles of solute?",
        options: ["4.0 dm³", "1.0 dm³", "2.5 dm³", "0.25 dm³"],
        correctAnswer: "4.0 dm³",
        explanation: "V = n / C = 2.0 / 0.5 = 4.0 dm³.",
      },
    ],
  },

  // --- STATISTICS & PROBABILITY ---
  {
    id: "mean-standard-deviation",
    title: "Arithmetic Mean & Variance",
    category: "Statistics & Probability",
    level: "Both",
    topic: "Descriptive Statistics",
    summary: "Calculates central tendency and dispersion measure.",
    formulaDisplay: "x̄ = (Σx) / N  ,  σ² = Σ(x - x̄)² / N",
    description: "Calculates the mean (average) of a dataset and sample/population variance.",
    variables: [
      { symbol: "sumX", name: "Sum of values (Σx)", defaultValue: 150 },
      { symbol: "N", name: "Total count (N)", defaultValue: 5 },
    ],
    targetVariable: "x̄ (Mean)",
    calculate: (inputs) => {
      const sumX = inputs.sumX ?? 0;
      const N = inputs.N ?? 1;
      const mean = sumX / N;
      return {
        result: parseFloat(mean.toFixed(2)),
        unit: "",
        steps: [
          `Formula: x̄ = Σx / N`,
          `Sum of data points Σx = ${sumX}`,
          `Number of observations N = ${N}`,
          `x̄ = ${sumX} / ${N} = ${mean.toFixed(2)}`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "Find the mean score of 5 students: 60, 70, 80, 90, 100.",
        solutionSteps: [
          "Σx = 60 + 70 + 80 + 90 + 100 = 400",
          "N = 5",
          "x̄ = 400 / 5 = 80",
        ],
        finalAnswer: "80",
      },
    ],
    practiceQuestions: [
      {
        id: "q-stat-1",
        question: "If the mean of 4 numbers is 15, what is their sum?",
        options: ["60", "30", "45", "15"],
        correctAnswer: "60",
        explanation: "Σx = Mean * N = 15 * 4 = 60.",
      },
    ],
  },

  // --- ENGLISH & ESSAY GUIDANCE ---
  {
    id: "waec-formal-letter-framework",
    title: "WAEC Formal Letter Framework & Structure",
    category: "English & Essay Guidance",
    level: "Both",
    topic: "Essay & Continuous Writing",
    summary: "Standard 2-address layout, formal salutation, title, body, and subscription rules.",
    formulaDisplay: "Format: [Sender's Addr] -> [Date] -> [Recipient Addr] -> [Salutation] -> [Title] -> [Body (4-5 paragraphs)] -> [Yours faithfully, Sign + Name]",
    description: "Complete formal letter blueprint required by WASSCE and BECE examination rubrics.",
    structuredGuide: {
      overview: "Formal letters require strict compliance with layout conventions. Marks are awarded for Format (4 marks), Content (10 marks), Organisation (10 marks), and Expression/Mechanical Accuracy (26 marks).",
      keyRules: [
        "Include TWO addresses: Sender's top-right, Recipient's left-aligned below date.",
        "Include a formal date (e.g., 24th October, 2025).",
        "Salutation must be formal: 'Dear Sir,' or 'Dear Madam,'.",
        "Title/Heading must be centered or left-aligned, UPPERCASE or Title Case (underlined if Title Case).",
        "Subscription MUST be 'Yours faithfully,' with capital 'Y', small 'f', followed by signature and full name.",
      ],
      frameworkSteps: [
        "Paragraph 1: Introduction - State clear purpose of letter directly without personal pleasantries.",
        "Paragraph 2: Point 1 - State main argument with evidence and practical examples.",
        "Paragraph 3: Point 2 - Elaborate second major reason/point with impact.",
        "Paragraph 4: Point 3 - Offer actionable solutions or recommendations.",
        "Paragraph 5: Conclusion - Summary statement requesting prompt official attention.",
      ],
      sampleAnswer:
        "Sender Address\nDate\n\nThe District Chief Executive,\n... Address ...\n\nDear Sir,\n\nAN APPEAL FOR THE REHABILITATION OF COMMUNITY ROAD NETWORK\n\nI am writing on behalf of the youth...",
    },
    workedExamples: [
      {
        problem: "Draft an outline for a letter to the Municipal Education Director requesting computer lab facilities.",
        solutionSteps: [
          "Format: Sender address (right), Date, Recipient address (left).",
          "Salutation: Dear Sir,",
          "Title: REQUEST FOR PROVISION OF MODERN COMPUTER LABORATORY FACILITIES",
          "Body P1: Purpose - Requesting IT facilities for JHS/SHS digital literacy.",
          "Body P2: Current challenge - Lack of computers hinders practical ICT performance.",
          "Body P3: Benefits - Prepares learners for WASSCE practicals and technical workforce.",
          "Conclusion: Polite call to action and appreciation.",
          "Subscription: Yours faithfully, [Signature], Full Name (e.g. Kwame Mensah).",
        ],
        finalAnswer: "Compliant Formal Letter Outline",
      },
    ],
    practiceQuestions: [
      {
        id: "q-eng-1",
        question: "Which subscription is correct for a formal letter where the recipient is addressed as 'Dear Sir,'?",
        options: ["Yours faithfully,", "Yours sincerely,", "Your's faithfully,", "Yours Faithfully,"],
        correctAnswer: "Yours faithfully,",
        explanation: "'Yours faithfully,' with capital Y, lowercase f, and comma is mandatory for formal letters.",
      },
    ],
  },

  // --- SOCIAL STUDIES ---
  {
    id: "conflict-resolution-framework",
    title: "Conflict Resolution & Negotiation Method",
    category: "Social Studies",
    level: "Both",
    topic: "Governance & Social Cohesion",
    summary: "Structured steps for analyzing and resolving social, communal, and political conflicts.",
    formulaDisplay: "Identify Root Cause -> Mediation/Dialogue -> Consensus Building -> Agreement Implementation -> Monitoring",
    description: "Standard Social Studies analytical framework for answering questions on conflict resolution in Ghana and Africa.",
    structuredGuide: {
      overview: "Conflict resolution in Social Studies emphasizes peaceful, democratic, and traditional mechanisms to restore community harmony.",
      keyRules: [
        "Distinguish between internal causes (poverty, chieftaincy, land) and external factors.",
        "Highlight non-violent dispute resolution mechanisms (ADR, chieftaincy courts, arbitration).",
        "Emphasize mutual win-win outcomes over adversarial punishment.",
      ],
      frameworkSteps: [
        "Step 1: Fact-Finding & Root Cause Identification (Land boundary, chieftaincy succession, political rivalry).",
        "Step 2: Engagement of Neutral Mediators (Peace Council, Traditional Chiefs, Religious Leaders).",
        "Step 3: Open Dialogue & Stakeholder Representation.",
        "Step 4: Formulation of Binding Memorandum of Understanding (MOU).",
        "Step 5: Post-Conflict Peacebuilding & Social Reintegration.",
      ],
      sampleAnswer: "To resolve a land boundary dispute between two neighboring farming communities...",
    },
    workedExamples: [
      {
        problem: "Explain four measures to prevent chieftaincy conflicts in a traditional area.",
        solutionSteps: [
          "1. Codification of lines of succession by the House of Chiefs.",
          "2. Transparent selection process adhering strictly to customary norms.",
          "3. Resorting to Alternative Dispute Resolution (ADR) rather than litigation.",
          "4. Community sensitization on youth non-violence.",
        ],
        finalAnswer: "4-point Conflict Prevention Strategy",
      },
    ],
    practiceQuestions: [
      {
        id: "q-soc-1",
        question: "Which statutory body in Ghana is primarily responsible for national peace building and conflict mediation?",
        options: ["National Peace Council", "Electoral Commission", "National Youth Authority", "CHRAG"],
        correctAnswer: "National Peace Council",
        explanation: "The National Peace Council (NPC) is established by law to facilitate peace and resolve conflict in Ghana.",
      },
    ],
  },

  // --- ICT & COMPUTER SCIENCE ---
  {
    id: "data-transfer-rate",
    title: "Data Transfer Rate & Download Time",
    category: "ICT & Computer Science",
    level: "Both",
    topic: "Networking & Data Communication",
    summary: "Calculates download time based on file size and internet bandwidth.",
    formulaDisplay: "Time (s) = File Size (Bytes) / Speed (Bytes/sec)",
    description: "Remember to convert bits to Bytes (1 Byte = 8 bits) and Megabytes to Bytes when performing network calculations.",
    variables: [
      { symbol: "fileMB", name: "File Size in Megabytes (MB)", defaultValue: 100, unit: "MB" },
      { symbol: "speedMbps", name: "Internet Speed in Mbps (Megabits/sec)", defaultValue: 20, unit: "Mbps" },
    ],
    targetVariable: "Time in seconds",
    calculate: (inputs) => {
      const fileMB = inputs.fileMB ?? 0;
      const speedMbps = inputs.speedMbps ?? 1;
      const fileInBits = fileMB * 8 * 1024 * 1024;
      const speedBitsPerSec = speedMbps * 1000 * 1000;
      const timeSec = fileInBits / speedBitsPerSec;
      return {
        result: parseFloat(timeSec.toFixed(2)),
        unit: "seconds",
        steps: [
          `Convert file size to Megabits: ${fileMB} MB * 8 = ${fileMB * 8} Mb`,
          `Calculate time: Time = File Size (Mb) / Bandwidth (Mbps)`,
          `Time = (${fileMB * 8}) / ${speedMbps} = ${timeSec.toFixed(2)} seconds`,
          `Time in minutes: ${(timeSec / 60).toFixed(2)} mins`,
        ],
      };
    },
    workedExamples: [
      {
        problem: "How long will it take to download a 50 MB video on a 10 Mbps internet connection?",
        solutionSteps: [
          "File size in bits = 50 MB * 8 = 400 Mb",
          "Speed = 10 Mbps",
          "Time = 400 / 10 = 40 seconds",
        ],
        finalAnswer: "40 seconds",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ict-1",
        question: "How many Bytes are in 1 Kilobyte (KB) in binary standard?",
        options: ["1024 Bytes", "1000 Bytes", "8000 Bytes", "512 Bytes"],
        correctAnswer: "1024 Bytes",
        explanation: "1 KB = 2¹⁰ Bytes = 1024 Bytes.",
      },
    ],
  },
];

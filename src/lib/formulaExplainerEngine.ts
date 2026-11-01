import type {
  FormulaItem,
  FormulaVariable,
  WorkedExample,
  PracticeQuestion,
  EducationLevel,
  QuestionDifficulty,
} from "./formulaData";
import { FORMULAS_DATA } from "./formulaData";

export interface FollowUpMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface FormulaExplanationDetails {
  derivation: string;
  historicalOrigin: string;
  underlyingPrinciple: string;
  appropriateApplications: string[];
  limitations: string[];
  alternativeForms?: string[];
}

export interface UnitDefinition {
  label: string;
  factor: number; // multiply value by factor to get base SI unit
  offset?: number; // for temperatures like Celsius -> Kelvin (+273.15)
}

export const UNIT_FAMILIES: Record<string, Record<string, UnitDefinition>> = {
  length: {
    m: { label: "m (Meters)", factor: 1 },
    cm: { label: "cm (Centimeters)", factor: 0.01 },
    mm: { label: "mm (Millimeters)", factor: 0.001 },
    km: { label: "km (Kilometers)", factor: 1000 },
    ft: { label: "ft (Feet)", factor: 0.3048 },
    in: { label: "in (Inches)", factor: 0.0254 },
  },
  time: {
    s: { label: "s (Seconds)", factor: 1 },
    min: { label: "min (Minutes)", factor: 60 },
    h: { label: "h (Hours)", factor: 3600 },
    ms: { label: "ms (Milliseconds)", factor: 0.001 },
  },
  velocity: {
    "m/s": { label: "m/s (Meters per second)", factor: 1 },
    "km/h": { label: "km/h (Kilometers per hour)", factor: 1 / 3.6 },
    mph: { label: "mph (Miles per hour)", factor: 0.44704 },
  },
  mass: {
    kg: { label: "kg (Kilograms)", factor: 1 },
    g: { label: "g (Grams)", factor: 0.001 },
    mg: { label: "mg (Milligrams)", factor: 0.000001 },
    ton: { label: "ton (Metric tons)", factor: 1000 },
    lb: { label: "lb (Pounds)", factor: 0.453592 },
  },
  force: {
    N: { label: "N (Newtons)", factor: 1 },
    kN: { label: "kN (Kilonewtons)", factor: 1000 },
    lbf: { label: "lbf (Pound-force)", factor: 4.44822 },
  },
  energy: {
    J: { label: "J (Joules)", factor: 1 },
    kJ: { label: "kJ (Kilojoules)", factor: 1000 },
    cal: { label: "cal (Calories)", factor: 4.184 },
    kcal: { label: "kcal (Kilocalories)", factor: 4184 },
    kWh: { label: "kWh (Kilowatt-hours)", factor: 3.6e6 },
    eV: { label: "eV (Electronvolts)", factor: 1.602176634e-19 },
  },
  pressure: {
    Pa: { label: "Pa (Pascals)", factor: 1 },
    kPa: { label: "kPa (Kilopascals)", factor: 1000 },
    atm: { label: "atm (Atmospheres)", factor: 101325 },
    bar: { label: "bar (Bars)", factor: 100000 },
    mmHg: { label: "mmHg (Torr)", factor: 133.322 },
  },
  temperature: {
    K: { label: "K (Kelvin)", factor: 1 },
    "°C": { label: "°C (Celsius)", factor: 1, offset: 273.15 },
  },
};

/**
 * Parses user numbers from natural-language descriptions.
 * e.g. "car moving at 20 m/s accelerates at 2.5 m/s2 for 6 seconds"
 */
function extractNumbersFromText(text: string): number[] {
  // Strip exponent notation in units like m/s2, m/s^2, s^2, m^2, km/h so they aren't parsed as values
  const sanitized = text
    .replace(/(?:m\/s\^?2|m\/s²)/gi, " ")
    .replace(/(?:km\/h|m\/s)/gi, " ")
    .replace(/(?:s\^?2|s²|m\^?2|m²)/gi, " ");
  const matches = sanitized.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi);
  if (!matches) return [];
  return matches.map((m) => parseFloat(m)).filter((n) => !isNaN(n));
}

/**
 * Evaluate a deliberately small arithmetic language. No dynamic code execution.
 * Supports numbers, named variables, parentheses, + - * / and ^.
 */
function evaluateArithmeticExpression(source: string, inputs: Record<string, number>, allowedVariables: string[]): number {
  const compactSource = source.replace(/\s+/g, '');
  const tokens = compactSource.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[A-Za-z][A-Za-z0-9_]*|[()+*/^-]/gi) || [];
  if (!tokens.length || tokens.join('').replace(/\s+/g, '') !== compactSource) {
    throw new Error('Use only numbers, named variables, brackets and +, -, *, / or ^.');
  }
  const allowed = new Set(allowedVariables);
  let cursor = 0;
  const peek = () => tokens[cursor];
  const consume = () => tokens[cursor++];
  const primary = (): number => {
    const token = consume();
    if (token === undefined) throw new Error('The expression ends unexpectedly.');
    if (token === '(') {
      const value = expression();
      if (consume() !== ')') throw new Error('A closing bracket is missing.');
      return value;
    }
    if (token === '+') return primary();
    if (token === '-') return -primary();
    if (/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) return Number(token);
    if (/^[A-Za-z][A-Za-z0-9_]*$/.test(token)) {
      if (token.toLowerCase() === 'pi') return Math.PI;
      if (token.toLowerCase() === 'e') return Math.E;
      if (!allowed.has(token)) throw new Error('Unknown variable ' + token + '.');
      const value = inputs[token];
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Enter a valid number for ' + token + '.');
      return value;
    }
    throw new Error('Unexpected token ' + token + '.');
  };
  const power = (): number => { const base = primary(); return peek() === '^' ? (consume(), base ** power()) : base; };
  const term = (): number => {
    let value = power();
    while (peek() === '*' || peek() === '/') {
      const operator = consume(); const next = power();
      if (operator === '/' && next === 0) throw new Error('Division by zero is undefined.');
      value = operator === '*' ? value * next : value / next;
    }
    return value;
  };
  const expression = (): number => {
    let value = term();
    while (peek() === '+' || peek() === '-') { const operator = consume(); const next = term(); value = operator === '+' ? value + next : value - next; }
    return value;
  };
  const result = expression();
  if (cursor !== tokens.length) throw new Error('Unexpected token ' + peek() + '. Check operators and brackets.');
  if (!Number.isFinite(result)) throw new Error('The expression did not produce a finite number.');
  return result;
}
/**
 * Universal Open-Ended Formula Explainer Engine
 * Interprets formulas, problems, partially remembered equations, and relationships.
 */
export function interpretFormulaQuery(
  rawQuery: string,
  context?: { level?: EducationLevel; subject?: string }
): FormulaItem {
  const query = (rawQuery || "").trim();
  const q = query.toLowerCase();

  // 1. Ambiguity / Under-specified check
  if (
    !query ||
    query.length < 2 ||
    ["solve", "calculate", "formula", "help", "math", "+", "=", "?", "equation"].includes(q)
  ) {
    return {
      id: "clarification-needed",
      title: "Clarification Needed: Specify Formula or Problem",
      category: "Clarification",
      subject: context?.subject || "General Science & Mathematics",
      level: context?.level || "Both",
      topic: "Open-Ended Explainer",
      summary: "Please specify a formula, problem description, or partially remembered relationship.",
      formulaDisplay: "Awaiting input...",
      description:
        "You can enter any mathematical formula (e.g., v = u + at, E = mc², PV = nRT), describe a real problem (e.g., 'find kinetic energy of a 1000kg car moving at 20 m/s'), or ask which formula applies.",
      whenToUse: [
        "Enter any mathematical, scientific, engineering, or economic relationship.",
        "Describe a numerical word problem or experimental scenario.",
        "Provide a partially remembered relationship.",
      ],
      stepByStepGuide: [
        "1. Enter your formula, equation, or problem in the field above.",
        "2. Review the verified derivation, historical origin, and limitations.",
        "3. Experiment with variable inputs, target outputs, and dynamic graphs.",
        "4. Explore the interactive visual simulation in Adesua Practical Intelligence.",
      ],
      workedExamples: [],
      practiceQuestions: [],
      realWorldApplication: "Applicable across all STEM and social science disciplines.",
      isInterpreted: true,
      clarificationPrompt:
        "What specific formula, relationship, or problem would you like to explore? For example: 'v = u + at', 'kinetic energy', 'Ohm\\'s law V = IR', 'ideal gas law', or 'De Morgan\\'s laws'.",
      clarificationSuggestions: [
        "v = u + at (Velocity & Acceleration)",
        "KE = ½mv² (Kinetic Energy)",
        "PV = nRT (Ideal Gas Law)",
        "V = I × R (Ohm's Law)",
        "F = G(m₁m₂)/r² (Universal Gravitation)",
        "De Morgan's Laws (Logic & Sets)",
        "Photosynthesis (Biological Relationship)",
        "Which formula applies to heat transfer?",
      ],
    };
  }

  // 2. Check existing static catalog in FORMULAS_DATA first
  const exactMatch = FORMULAS_DATA.find((item) => {
    const titleMatch = item.title.toLowerCase() === q;
    const idMatch = item.id.toLowerCase() === q;
    const formulaMatch = item.formulaDisplay.toLowerCase().replace(/\s+/g, "") === q.replace(/\s+/g, "");
    return titleMatch || idMatch || formulaMatch;
  });

  if (exactMatch) {
    return enrichFormulaItem(exactMatch);
  }

  // 3. Dynamic Knowledge Base & Pattern Interpreters

  // A. Kinematics: v = u + at
  if (
    q.includes("v = u + at") ||
    q.includes("v=u+at") ||
    (q.includes("velocity") && q.includes("acceleration") && q.includes("time") && !q.includes("distance") && !q.includes("displacement")) ||
    q.includes("first equation of motion") ||
    (q.includes("final velocity") && q.includes("accelerat")) ||
    (q.includes("accelerat") && (q.includes("velocity") || q.includes("m/s") || q.includes("speed") || q.includes("moving") || q.includes("seconds")))
  ) {
    const nums = extractNumbersFromText(query);
    const uVal = nums.length > 0 ? nums[0] : 0;
    const aVal = nums.length > 1 ? nums[1] : 9.8;
    const tVal = nums.length > 2 ? nums[2] : 5;

    return {
      id: "kinematics-first-equation",
      title: "First Equation of Motion (Velocity-Time Relation)",
      category: "Physics",
      subject: "Physics",
      level: context?.level || "Both",
      topic: "Speed, Velocity and Acceleration",
      summary: "Relates final velocity (v) to initial velocity (u), uniform acceleration (a), and elapsed time (t).",
      formulaDisplay: "v = u + a · t",
      formulaLatex: "v = u + at",
      description:
        "The first equation of motion calculates the instantaneous velocity of an object experiencing constant acceleration after a given duration.",
      derivation:
        "By definition, average acceleration is the rate of change of velocity: a = (v - u) / t. Multiplying both sides by t yields a · t = v - u. Adding u to both sides yields the canonical relationship: v = u + a · t.",
      historicalOrigin:
        "Formulated systematically during the late Renaissance and formalized in Sir Isaac Newton's 'Philosophiae Naturalis Principia Mathematica' (1687), building upon Galileo Galilei's inclined plane acceleration experiments (1638).",
      appropriateApplications: [
        "Objects in free fall under gravity (with a = 9.8 m/s² or 10 m/s²).",
        "Vehicles accelerating or braking linearly on a straight path.",
        "Ballistics vertical velocity components in uniform gravitational fields.",
      ],
      limitations: [
        "Valid strictly for CONSTANT (uniform) acceleration. Inapplicable if acceleration changes with time or position.",
        "Assumes non-relativistic speeds (v ≪ c). For relativistic speeds near the speed of light, Einstein's relativistic velocity addition applies.",
        "Neglects non-linear air resistance (drag) unless drag is negligible or constant.",
      ],
      alternativeForms: ["u = v - a · t", "a = (v - u) / t", "t = (v - u) / a"],
      solvableVariables: [
        { symbol: "v", name: "Final Velocity", unit: "m/s" },
        { symbol: "u", name: "Initial Velocity", unit: "m/s" },
        { symbol: "a", name: "Acceleration", unit: "m/s²" },
        { symbol: "t", name: "Time Elapsed", unit: "s" },
      ],
      meaningOfSymbols: [
        { symbol: "v", meaning: "Final velocity of the object", unit: "m/s" },
        { symbol: "u", meaning: "Initial velocity at time t = 0", unit: "m/s" },
        { symbol: "a", meaning: "Uniform acceleration", unit: "m/s²" },
        { symbol: "t", meaning: "Duration of acceleration", unit: "s" },
      ],
      units: "Velocity in m/s, Acceleration in m/s², Time in s",
      whenToUse: [
        "When initial velocity, acceleration, and time are known, and final velocity is needed.",
        "When calculating the time required to come to a stop under braking.",
        "When displacement (s) is unknown or not required.",
      ],
      conditions: [
        "Acceleration must remain constant throughout the entire time interval.",
        "Motion must take place along a single straight axis.",
      ],
      stepByStepGuide: [
        "1. Identify the given values with consistent units (convert km/h to m/s by dividing by 3.6).",
        "2. Note direction: choose positive direction (e.g. forward/upward) and assign negative signs to decelerations or opposing gravity.",
        "3. Substitute into v = u + at and evaluate.",
        "4. Verify the sign and units of the resulting velocity.",
      ],
      variables: [
        { symbol: "u", name: "Initial Velocity (u)", unit: "m/s", defaultValue: uVal },
        { symbol: "a", name: "Acceleration (a)", unit: "m/s²", defaultValue: aVal },
        { symbol: "t", name: "Time (t)", unit: "s", defaultValue: tVal },
      ],
      targetVariable: "v",
      calculate: (inputs: Record<string, number>) => {
        const u = inputs.u ?? 0;
        const a = inputs.a ?? 0;
        const t = inputs.t ?? 0;
        const result = u + a * t;
        return {
          result: Math.round(result * 1000) / 1000,
          unit: "m/s",
          steps: [
            `Given: Initial Velocity u = ${u} m/s, Acceleration a = ${a} m/s², Time t = ${t} s`,
            `Formula: v = u + a · t`,
            `Substitution: v = ${u} + (${a} × ${t})`,
            `Calculation: v = ${u} + ${Math.round(a * t * 1000) / 1000}`,
            `Final Answer: v = ${Math.round(result * 1000) / 1000} m/s`,
          ],
        };
      },
      workedExamples: [
        {
          title: "Car accelerating from rest",
          problem: "A car starts from rest (u = 0 m/s) and accelerates at 2.5 m/s² for 8 seconds. Find its final velocity.",
          solutionSteps: [
            "Identify givens: u = 0 m/s, a = 2.5 m/s², t = 8 s",
            "State formula: v = u + at",
            "Substitute: v = 0 + (2.5 × 8)",
            "Compute: v = 20 m/s (equivalent to 72 km/h)",
          ],
          finalAnswer: "20 m/s",
        },
        {
          title: "Deceleration under braking",
          problem: "A train traveling at 30 m/s brakes with deceleration 1.5 m/s². How long until it stops?",
          solutionSteps: [
            "Given: u = 30 m/s, v = 0 m/s, a = -1.5 m/s²",
            "Rearrange formula for time: t = (v - u) / a",
            "Substitute: t = (0 - 30) / (-1.5) = 20 s",
          ],
          finalAnswer: "20 s",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-kin-1",
          question: "An arrow fired vertically upward leaves the bow at 49 m/s. Taking g = -9.8 m/s², when does it reach the apex (v = 0)?",
          options: ["3.5 s", "4.0 s", "5.0 s", "6.0 s"],
          correctAnswer: "5.0 s",
          explanation: "t = (v - u) / a = (0 - 49) / (-9.8) = 5.0 seconds.",
        },
      ],
      graphConfig: {
        xAxis: { key: "t", label: "Time (t)", min: 0, max: 20, step: 1, default: 5 },
        yAxis: { label: "Final Velocity (v)", unit: "m/s" },
        generatePoints: (inputs, xVar) => {
          const u = inputs.u ?? 0;
          const a = inputs.a ?? 9.8;
          const points = [];
          for (let time = 0; time <= 20; time += 1) {
            points.push({ x: time, y: Math.round((u + a * time) * 100) / 100 });
          }
          return points;
        },
      },
      practicalIntelligenceLink: {
        taskType: "universal_simulation",
        matchedDiscipline: "science",
        prompt: "Simulate linear motion with constant acceleration and plot real-time velocity-time graph.",
        suggestedModule: "science",
        diagramType: "generic",
        sharedVariables: { u: uVal, a: aVal, t: tVal },
      },
      realWorldApplication: "Crucial in automotive electronic stability control, aerospace runway take-off calculations, and traffic accident reconstruction.",
      isInterpreted: true,
    };
  }

  // B. Displacement equation: s = ut + 0.5 a t^2
  if (
    q.includes("s = ut") ||
    q.includes("s=ut") ||
    q.includes("ut + 1/2at^2") ||
    q.includes("ut + 0.5at^2") ||
    q.includes("second equation of motion") ||
    q.includes("distance initial velocity time half acceleration") ||
    (q.includes("displacement") && q.includes("acceleration") && q.includes("time"))
  ) {
    const nums = extractNumbersFromText(query);
    const uVal = nums.length > 0 ? nums[0] : 0;
    const aVal = nums.length > 1 ? nums[1] : 9.8;
    const tVal = nums.length > 2 ? nums[2] : 4;

    return {
      id: "kinematics-displacement-formula",
      title: "Second Equation of Motion (Displacement-Time Relation)",
      category: "Physics",
      subject: "Physics",
      level: context?.level || "Both",
      topic: "Speed, Velocity and Acceleration",
      summary: "Calculates position or displacement (s) under constant acceleration over elapsed time (t).",
      formulaDisplay: "s = u · t + ½ · a · t²",
      formulaLatex: "s = ut + \\frac{1}{2}at^2",
      description:
        "Represents the geometric area under a velocity-time graph composed of a rectangular portion (u · t) and a triangular acceleration portion (½ · a · t²).",
      derivation:
        "Displacement is average velocity times time: s = ((u + v)/2) · t. Substituting the first equation v = u + at gives s = ((u + (u + at))/2) · t = ((2u + at)/2) · t = u · t + ½ · a · t².",
      historicalOrigin:
        "Proved geometrically by the Merton College Calculators (Oxford, 14th century, Merton Rule of Mean Speed) and formalized mathematically by Galileo Galilei (1638).",
      appropriateApplications: [
        "Stopping distance of vehicles.",
        "Height of falling objects or trajectory elevations.",
        "Rocket initial climb staging.",
      ],
      limitations: [
        "Requires constant acceleration.",
        "Valid only along one spatial dimension at a time.",
      ],
      alternativeForms: [
        "When u = 0 (dropped from rest): s = ½ · a · t²",
        "Quadratic in t: ½a · t² + u · t - s = 0",
      ],
      solvableVariables: [
        { symbol: "s", name: "Displacement", unit: "m" },
        { symbol: "u", name: "Initial Velocity", unit: "m/s" },
        { symbol: "a", name: "Acceleration", unit: "m/s²" },
        { symbol: "t", name: "Time", unit: "s" },
      ],
      meaningOfSymbols: [
        { symbol: "s", meaning: "Total displacement / distance covered", unit: "m" },
        { symbol: "u", meaning: "Initial velocity", unit: "m/s" },
        { symbol: "t", meaning: "Time duration", unit: "s" },
        { symbol: "a", meaning: "Constant acceleration", unit: "m/s²" },
      ],
      units: "Displacement in m, Velocity in m/s, Acceleration in m/s², Time in s",
      whenToUse: [
        "When calculating distance covered when acceleration and time are known.",
        "When final velocity v is not given.",
      ],
      stepByStepGuide: [
        "1. Extract u, a, and t from the problem.",
        "2. Calculate the initial motion component: u · t.",
        "3. Calculate the acceleration contribution: 0.5 · a · t².",
        "4. Sum both components to find displacement s.",
      ],
      variables: [
        { symbol: "u", name: "Initial Velocity (u)", unit: "m/s", defaultValue: uVal },
        { symbol: "a", name: "Acceleration (a)", unit: "m/s²", defaultValue: aVal },
        { symbol: "t", name: "Time Elapsed (t)", unit: "s", defaultValue: tVal },
      ],
      targetVariable: "s",
      calculate: (inputs: Record<string, number>) => {
        const u = inputs.u ?? 0;
        const a = inputs.a ?? 0;
        const t = inputs.t ?? 0;
        const result = u * t + 0.5 * a * t * t;
        return {
          result: Math.round(result * 1000) / 1000,
          unit: "m",
          steps: [
            `Given: u = ${u} m/s, a = ${a} m/s², t = ${t} s`,
            `Formula: s = u · t + ½ · a · t²`,
            `Substitution: s = (${u} × ${t}) + (0.5 × ${a} × ${t}²)`,
            `Linear Term: ${Math.round(u * t * 100) / 100} m`,
            `Acceleration Term: ${Math.round(0.5 * a * t * t * 100) / 100} m`,
            `Final Answer: s = ${Math.round(result * 1000) / 1000} m`,
          ],
        };
      },
      workedExamples: [
        {
          title: "Free fall from a cliff",
          problem: "A rock is dropped from rest (u = 0) from a bridge and hits the water after 3.2 seconds. Taking g = 9.8 m/s², find bridge height.",
          solutionSteps: [
            "Given: u = 0 m/s, a = 9.8 m/s², t = 3.2 s",
            "Formula: s = ut + 0.5at²",
            "Substitute: s = 0 + 0.5 × 9.8 × (3.2)²",
            "Compute: s = 4.9 × 10.24 = 50.176 m",
          ],
          finalAnswer: "50.18 m",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-kin-s1",
          question: "A car accelerating from rest at 3 m/s² travels for 6 seconds. What distance does it cover?",
          options: ["36 m", "54 m", "72 m", "108 m"],
          correctAnswer: "54 m",
          explanation: "s = 0.5 · a · t² = 0.5 × 3 × 36 = 54 m.",
        },
      ],
      graphConfig: {
        xAxis: { key: "t", label: "Time (t)", min: 0, max: 15, step: 0.5, default: 4 },
        yAxis: { label: "Displacement (s)", unit: "m" },
        generatePoints: (inputs) => {
          const u = inputs.u ?? 0;
          const a = inputs.a ?? 9.8;
          const points = [];
          for (let time = 0; time <= 15; time += 0.5) {
            points.push({ x: time, y: Math.round((u * time + 0.5 * a * time * time) * 100) / 100 });
          }
          return points;
        },
      },
      practicalIntelligenceLink: {
        taskType: "universal_simulation",
        matchedDiscipline: "science",
        prompt: "Simulate projectile trajectory and displacement under gravity.",
        suggestedModule: "science",
        diagramType: "generic",
        sharedVariables: { u: uVal, a: aVal, t: tVal },
      },
      realWorldApplication: "Determines required runway lengths for commercial airliners and civil engineering braking distances.",
      isInterpreted: true,
    };
  }

  // C. Kinetic Energy: KE = 0.5 m v^2
  if (
    q.includes("ke = ") ||
    q.includes("ke=") ||
    q.includes("1/2mv^2") ||
    q.includes("0.5*m*v^2") ||
    q.includes("kinetic energy") ||
    q.includes("half mass velocity squared") ||
    (q.includes("mass") && q.includes("velocity") && q.includes("energy"))
  ) {
    const nums = extractNumbersFromText(query);
    const mVal = nums.length > 0 ? nums[0] : 1000;
    const vVal = nums.length > 1 ? nums[1] : 20;

    return {
      id: "kinetic-energy-formula",
      title: "Kinetic Energy of a Moving Body",
      category: "Physics",
      subject: "Physics",
      level: context?.level || "Both",
      topic: "Work, Energy and Power",
      summary: "Quantifies the work needed to accelerate a body of mass (m) from rest to stated velocity (v).",
      formulaDisplay: "KE = ½ · m · v²",
      formulaLatex: "KE = \\frac{1}{2}mv^2",
      description:
        "Kinetic energy is scalar translational energy directly proportional to mass and to the SQUARE of velocity. Doubling velocity quadruples the kinetic energy.",
      derivation:
        "From work-energy theorem: W = ∫ F dx = ∫ m (dv/dt) dx = ∫ m v dv. Integrating from 0 to v yields: W = ½ m v². Hence, KE = ½ m v².",
      historicalOrigin:
        "Introduced as 'vis viva' (living force) by Gottfried Wilhelm Leibniz in 1676–1689 as m·v², and later refined with the factor of ½ by Gustave-Gaspard Coriolis in 1829.",
      appropriateApplications: [
        "Vehicle crash energy analysis and highway barrier design.",
        "Hydroelectric turbine power generation calculations.",
        "Orbital mechanics kinetic budget.",
      ],
      limitations: [
        "Classical approximation valid when v ≪ c. For velocities exceeding 10% the speed of light, relativistic kinetic energy KE = (γ - 1)mc² must be used.",
        "Applies strictly to translational motion. Rotating bodies have additional rotational kinetic energy (½ I ω²).",
      ],
      alternativeForms: ["m = 2 · KE / v²", "v = √(2 · KE / m)", "KE = p² / (2m) (in terms of momentum p)"],
      solvableVariables: [
        { symbol: "KE", name: "Kinetic Energy", unit: "J" },
        { symbol: "m", name: "Mass", unit: "kg" },
        { symbol: "v", name: "Velocity", unit: "m/s" },
      ],
      meaningOfSymbols: [
        { symbol: "KE", meaning: "Translational Kinetic Energy", unit: "Joules (J)" },
        { symbol: "m", meaning: "Mass of the object", unit: "Kilograms (kg)" },
        { symbol: "v", meaning: "Speed / magnitude of velocity", unit: "m/s" },
      ],
      units: "Energy in Joules (J), Mass in kg, Velocity in m/s",
      whenToUse: [
        "When evaluating the mechanical energy of an object in motion.",
        "When checking conservation of energy in elastic collisions.",
      ],
      stepByStepGuide: [
        "1. Ensure mass is in kilograms (kg) and velocity in meters per second (m/s).",
        "2. Square the velocity (v²).",
        "3. Multiply by mass (m).",
        "4. Divide by 2 (multiply by 0.5) to get Joules (J).",
      ],
      variables: [
        { symbol: "m", name: "Mass (m)", unit: "kg", defaultValue: mVal },
        { symbol: "v", name: "Velocity (v)", unit: "m/s", defaultValue: vVal },
      ],
      targetVariable: "KE",
      calculate: (inputs: Record<string, number>) => {
        const m = inputs.m ?? 0;
        const v = inputs.v ?? 0;
        if (m < 0) {
          return { result: 0, unit: "J", steps: ["Error: Mass cannot be negative."] };
        }
        const result = 0.5 * m * v * v;
        return {
          result: Math.round(result * 100) / 100,
          unit: "J",
          steps: [
            `Given: Mass m = ${m} kg, Velocity v = ${v} m/s`,
            `Formula: KE = ½ · m · v²`,
            `Substitution: KE = 0.5 × ${m} × (${v})²`,
            `Velocity Squared: ${v}² = ${Math.round(v * v * 100) / 100}`,
            `Final Answer: KE = ${Math.round(result * 100) / 100} Joules (or ${Math.round((result / 1000) * 100) / 100} kJ)`,
          ],
        };
      },
      workedExamples: [
        {
          title: "Speeding vehicle kinetic energy",
          problem: "Calculate the kinetic energy of a 1,200 kg car traveling at 25 m/s (90 km/h).",
          solutionSteps: [
            "Given: m = 1,200 kg, v = 25 m/s",
            "Formula: KE = 0.5 · m · v²",
            "Substitute: KE = 0.5 × 1200 × (25)² = 600 × 625 = 375,000 J",
            "Convert to kJ: 375,000 / 1000 = 375 kJ",
          ],
          finalAnswer: "375,000 J (375 kJ)",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-ke-1",
          question: "If the speed of an object is tripled while its mass remains constant, its kinetic energy increases by a factor of:",
          options: ["3", "6", "9", "27"],
          correctAnswer: "9",
          explanation: "Kinetic energy is proportional to v². (3v)² = 9v², so KE increases by 3² = 9.",
        },
      ],
      graphConfig: {
        xAxis: { key: "v", label: "Velocity (v)", min: 0, max: 50, step: 2, default: 20 },
        yAxis: { label: "Kinetic Energy (KE)", unit: "J" },
        generatePoints: (inputs) => {
          const m = inputs.m ?? 1000;
          const points = [];
          for (let vel = 0; vel <= 50; vel += 2) {
            points.push({ x: vel, y: Math.round(0.5 * m * vel * vel) });
          }
          return points;
        },
      },
      practicalIntelligenceLink: {
        taskType: "universal_simulation",
        matchedDiscipline: "science",
        prompt: "Simulate vehicle braking distance and kinetic energy dissipation.",
        suggestedModule: "science",
        diagramType: "generic",
        sharedVariables: { m: mVal, v: vVal },
      },
      realWorldApplication: "Central to vehicle crashworthiness, projectile ballistics, wind turbine kinetic harvest, and athletic biomechanics.",
      isInterpreted: true,
    };
  }

  // D. Ideal Gas Law: PV = nRT
  if (
    q.includes("pv = nrt") ||
    q.includes("pv=nrt") ||
    q.includes("ideal gas") ||
    q.includes("pv nrt") ||
    (q.includes("pressure") && q.includes("volume") && q.includes("temperature") && q.includes("moles"))
  ) {
    const nums = extractNumbersFromText(query);
    const nVal = nums.length > 0 ? nums[0] : 1;
    const tVal = nums.length > 1 ? nums[1] : 298.15;
    const vVal = nums.length > 2 ? nums[2] : 0.0244;

    return {
      id: "ideal-gas-law",
      title: "The Ideal Gas Law Equation of State",
      category: "Chemistry",
      subject: "Chemistry",
      level: context?.level || "SHS",
      topic: "Gas Laws",
      summary: "Relates pressure (P), volume (V), amount of substance (n), universal gas constant (R), and absolute temperature (T).",
      formulaDisplay: "P · V = n · R · T",
      formulaLatex: "PV = nRT",
      description:
        "An equation of state of a hypothetical ideal gas that combines Boyle's Law, Charles's Law, and Avogadro's Law into a single unified relationship.",
      derivation:
        "Combining Boyle's Law (V ∝ 1/P), Charles's Law (V ∝ T), and Avogadro's Law (V ∝ n) establishes that V ∝ (n·T)/P. Introducing the constant of proportionality R yields V = (n·R·T)/P, or P · V = n · R · T.",
      historicalOrigin:
        "First stated by Benoît Paul Émile Clapeyron in 1834, combining the earlier empirical laws discovered by Robert Boyle (1662), Jacques Charles (1787), and Amedeo Avogadro (1811).",
      appropriateApplications: [
        "Monatomic and diatomic gases at ambient room temperature and moderate pressure.",
        "Stoichiometry of gas-phase chemical reactions.",
        "Atmospheric pressure calculations and meteorological weather balloons.",
      ],
      limitations: [
        "Fails at high pressure or very low temperature where molecular volume and intermolecular attractive forces (van der Waals forces) cannot be neglected. Real gas equations (van der Waals equation) must be used instead.",
        "Temperature T MUST strictly be in absolute Kelvin (K), never Celsius.",
      ],
      alternativeForms: ["P = nRT / V", "V = nRT / P", "T = PV / (nR)", "n = PV / (RT)", "P = ρRT / M (with density ρ and molar mass M)"],
      solvableVariables: [
        { symbol: "P", name: "Pressure", unit: "Pa" },
        { symbol: "V", name: "Volume", unit: "m³" },
        { symbol: "n", name: "Amount of gas", unit: "mol" },
        { symbol: "T", name: "Absolute Temperature", unit: "K" },
      ],
      meaningOfSymbols: [
        { symbol: "P", meaning: "Gas pressure", unit: "Pascals (Pa) or atm" },
        { symbol: "V", meaning: "Volume occupied by gas", unit: "m³ or Litres" },
        { symbol: "n", meaning: "Number of moles of gas", unit: "mol" },
        { symbol: "R", meaning: "Universal gas constant (8.314 J/(mol·K))", unit: "J/(mol·K)" },
        { symbol: "T", meaning: "Absolute temperature", unit: "Kelvin (K)" },
      ],
      units: "P in Pa, V in m³, n in mol, R = 8.314 J/(mol·K), T in K",
      whenToUse: [
        "When finding any state variable (P, V, n, T) of a gas under known conditions.",
        "When converting between moles and gas volume at standard or non-standard conditions.",
      ],
      stepByStepGuide: [
        "1. Convert temperature to Kelvin: T(K) = T(°C) + 273.15.",
        "2. Ensure consistent unit system: if R = 8.314 J/(mol·K), use P in Pa and V in m³.",
        "3. Rearrange formula for the desired variable.",
        "4. Substitute and solve.",
      ],
      variables: [
        { symbol: "n", name: "Moles (n)", unit: "mol", defaultValue: nVal },
        { symbol: "T", name: "Temperature (T)", unit: "K", defaultValue: tVal },
        { symbol: "V", name: "Volume (V)", unit: "m³", defaultValue: vVal },
      ],
      targetVariable: "P",
      calculate: (inputs: Record<string, number>) => {
        const n = inputs.n ?? 1;
        const T = inputs.T ?? 298.15;
        const V = inputs.V ?? 0.0244;
        const R = 8.314462618;
        if (V <= 0) {
          return { result: 0, unit: "Pa", steps: ["Error: Volume must be strictly positive."] };
        }
        if (T < 0) {
          return { result: 0, unit: "Pa", steps: ["Error: Absolute temperature cannot fall below 0 Kelvin."] };
        }
        const P = (n * R * T) / V;
        return {
          result: Math.round(P),
          unit: "Pa",
          steps: [
            `Given: n = ${n} mol, T = ${T} K, V = ${V} m³, R = 8.314 J/(mol·K)`,
            `Formula: P = (n · R · T) / V`,
            `Numerator: ${n} × 8.314 × ${T} = ${Math.round(n * R * T * 100) / 100}`,
            `Divide by Volume: / ${V} m³`,
            `Final Pressure: ${Math.round(P)} Pa (${Math.round((P / 1000) * 10) / 10} kPa or ${Math.round((P / 101325) * 100) / 100} atm)`,
          ],
        };
      },
      workedExamples: [
        {
          title: "Standard molar volume calculation",
          problem: "Find the volume occupied by 1.0 mole of an ideal gas at Standard Temperature and Pressure (STP: T = 273.15 K, P = 101,325 Pa).",
          solutionSteps: [
            "Given: n = 1 mol, T = 273.15 K, P = 101325 Pa, R = 8.314 J/(mol·K)",
            "Formula: V = (nRT) / P",
            "Substitute: V = (1 × 8.314 × 273.15) / 101325",
            "Calculate: V = 0.022414 m³ = 22.414 Litres",
          ],
          finalAnswer: "0.0224 m³ (22.4 L)",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-gas-1",
          question: "If the absolute temperature of an ideal gas inside a rigid container (constant volume) is doubled, its pressure:",
          options: ["Is halved", "Remains unchanged", "Doubles", "Quadruples"],
          correctAnswer: "Doubles",
          explanation: "At constant volume and mole count, P ∝ T (Gay-Lussac's Law). Doubling T doubles P.",
        },
      ],
      graphConfig: {
        xAxis: { key: "V", label: "Volume (m³)", min: 0.01, max: 0.1, step: 0.005, default: 0.024 },
        yAxis: { label: "Pressure (P)", unit: "kPa" },
        generatePoints: (inputs) => {
          const n = inputs.n ?? 1;
          const T = inputs.T ?? 298.15;
          const R = 8.314;
          const points = [];
          for (let vol = 0.01; vol <= 0.1; vol += 0.005) {
            const press = (n * R * T) / vol;
            points.push({ x: Math.round(vol * 1000) / 1000, y: Math.round(press / 1000) });
          }
          return points;
        },
      },
      practicalIntelligenceLink: {
        taskType: "chemistry_titration",
        matchedDiscipline: "science",
        prompt: "Simulate gas volume expansion and Boyle's Law pressure variations in a piston.",
        suggestedModule: "science",
        diagramType: "chemistry",
        sharedVariables: { n: nVal, T: tVal, V: vVal },
      },
      realWorldApplication: "Applied in scuba tank pressure ratings, aerospace spacecraft cabin life support, internal combustion cylinder compression, and cryogenic liquefied gas storage.",
      isInterpreted: true,
    };
  }

  // E. Einstein's Mass-Energy Equivalence: E = mc^2
  if (
    q.includes("e = mc^2") ||
    q.includes("e=mc^2") ||
    q.includes("e = mc2") ||
    q.includes("e=mc2") ||
    q.includes("mass-energy") ||
    q.includes("speed of light squared") ||
    q.includes("einstein formula")
  ) {
    const nums = extractNumbersFromText(query);
    const mVal = nums.length > 0 ? nums[0] : 0.001; // 1 gram default

    return {
      id: "einstein-mass-energy",
      title: "Einstein's Mass-Energy Equivalence",
      category: "Physics",
      subject: "Physics",
      level: context?.level || "SHS",
      topic: "Quantum & Atomic Physics",
      summary: "States that mass and energy are manifestations of the same physical quantity and can be converted into one another.",
      formulaDisplay: "E = m · c²",
      formulaLatex: "E = mc^2",
      description:
        "Demonstrates that even a minuscule amount of mass contains an immense reservoir of energy, scaled by the square of the speed of light in vacuum (c ≈ 2.998 × 10⁸ m/s).",
      derivation:
        "Derived by Albert Einstein (1905) from the principles of special relativity, showing that the relativistic momentum equation and relativistic work integral lead to the total relativistic energy equation E² = (pc)² + (mc²)². At rest (p = 0), this simplifies to the rest energy E₀ = mc².",
      historicalOrigin:
        "Published in Albert Einstein's Annus Mirabilis paper 'Does the Inertia of a Body Depend Upon Its Energy Content?' in Annalen der Physik, November 1905.",
      appropriateApplications: [
        "Nuclear fission reactors (converting mass defect into thermal power).",
        "Nuclear fusion in stellar cores (hydrogen fusion powering the Sun).",
        "Particle-antiparticle pair production and annihilation.",
      ],
      limitations: [
        "In chemical reactions, mass defect is too minute to detect readily with conventional balances, though theoretically present.",
        "Represents REST energy. For moving particles with non-zero momentum, total energy is E = √(p²c² + m²c⁴).",
      ],
      alternativeForms: ["m = E / c²", "ΔE = Δm · c² (mass defect conversion)"],
      solvableVariables: [
        { symbol: "E", name: "Energy", unit: "J" },
        { symbol: "m", name: "Mass", unit: "kg" },
      ],
      meaningOfSymbols: [
        { symbol: "E", meaning: "Rest Energy", unit: "Joules (J)" },
        { symbol: "m", meaning: "Rest Mass", unit: "Kilograms (kg)" },
        { symbol: "c", meaning: "Speed of light in vacuum (299,792,458 m/s)", unit: "m/s" },
      ],
      units: "Energy in Joules (J), Mass in kg, c = 2.998 × 10⁸ m/s",
      whenToUse: [
        "When calculating the energy released in nuclear fission or fusion from mass defect Δm.",
        "When converting particle mass to electronvolts (eV / MeV).",
      ],
      stepByStepGuide: [
        "1. Express mass defect in kilograms (convert grams to kg by dividing by 1000).",
        "2. Square the speed of light: c² ≈ 8.98755 × 10¹⁶ m²/s².",
        "3. Multiply mass by c² to obtain energy in Joules.",
      ],
      variables: [
        { symbol: "m", name: "Mass Defect (m)", unit: "kg", defaultValue: mVal },
      ],
      targetVariable: "E",
      calculate: (inputs: Record<string, number>) => {
        const m = inputs.m ?? 0.001;
        const c = 299792458;
        const cSquared = c * c;
        const E = m * cSquared;
        return {
          result: E,
          unit: "J",
          steps: [
            `Given: Mass m = ${m} kg, Speed of light c = 299,792,458 m/s`,
            `Formula: E = m · c²`,
            `c² = (299,792,458)² ≈ 8.98755 × 10¹⁶ m²/s²`,
            `Substitution: E = ${m} × (8.98755 × 10¹⁶)`,
            `Final Answer: E = ${E.toExponential(4)} Joules`,
          ],
        };
      },
      workedExamples: [
        {
          title: "Complete annihilation of 1 gram of matter",
          problem: "Calculate the energy released if 1.0 gram (0.001 kg) of matter is completely converted to energy.",
          solutionSteps: [
            "Given: m = 0.001 kg, c = 3.0 × 10⁸ m/s",
            "Formula: E = mc²",
            "Substitute: E = 0.001 × (3.0 × 10⁸)² = 0.001 × 9.0 × 10¹⁶",
            "Calculate: E = 9.0 × 10¹³ J (approx. 21.5 kilotons of TNT equivalent)",
          ],
          finalAnswer: "9.0 × 10¹³ J",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-emc-1",
          question: "The constant 'c' in Einstein's equation E = mc² represents:",
          options: ["Speed of sound in air", "Speed of light in vacuum", "Specific heat capacity", "Planck's constant"],
          correctAnswer: "Speed of light in vacuum",
          explanation: "c is the universal speed of light in vacuum, approximately 299,792,458 m/s.",
        },
      ],
      graphConfig: {
        xAxis: { key: "m", label: "Mass (grams)", min: 0.1, max: 2.0, step: 0.1, default: 1.0 },
        yAxis: { label: "Energy (10¹³ Joules)", unit: "10¹³ J" },
        generatePoints: () => {
          const points = [];
          for (let g = 0.1; g <= 2.0; g += 0.1) {
            const kg = g / 1000;
            const energy1013 = (kg * 8.98755e16) / 1e13;
            points.push({ x: Math.round(g * 10) / 10, y: Math.round(energy1013 * 100) / 100 });
          }
          return points;
        },
      },
      practicalIntelligenceLink: {
        taskType: "universal_simulation",
        matchedDiscipline: "science",
        prompt: "Simulate nuclear binding energy and mass defect in atomic nuclei.",
        suggestedModule: "science",
        diagramType: "generic",
        sharedVariables: { m: mVal },
      },
      realWorldApplication: "Governs clean nuclear fission energy generation, radiopharmaceutical positron emission tomography (PET scans), and stellar nucleosynthesis.",
      isInterpreted: true,
    };
  }

  // F. Universal Gravitation: F = G * m1 * m2 / r^2
  if (
    q.includes("g*m1*m2/r^2") ||
    q.includes("gravitation") ||
    q.includes("gravity") ||
    (q.includes("gravitational") && q.includes("force")) ||
    q.includes("attraction between two masses")
  ) {
    const nums = extractNumbersFromText(query);
    const m1Val = nums.length > 0 ? nums[0] : 5.972e24; // Earth mass
    const m2Val = nums.length > 1 ? nums[1] : 70; // 70kg person
    const rVal = nums.length > 2 ? nums[2] : 6.371e6; // Earth radius

    return {
      id: "universal-gravitation",
      title: "Newton's Law of Universal Gravitation",
      category: "Physics",
      subject: "Physics",
      level: context?.level || "SHS",
      topic: "Force",
      summary: "Every particle attracts every other particle with a force directly proportional to the product of their masses and inversely proportional to the square of the distance between them.",
      formulaDisplay: "F = G · (m₁ · m₂) / r²",
      formulaLatex: "F = G\\frac{m_1 m_2}{r^2}",
      description:
        "The inverse-square gravitational force law describes planetary orbits, ocean tides, satellite trajectories, and terrestrial weight.",
      derivation:
        "Newton combined Kepler's Third Law (T² ∝ r³) with centripetal acceleration (a_c = v²/r = (2πr/T)² / r ∝ 1/r²) to deduce an inverse-square force law. Applying Newton's third law of action-reaction required the force to be symmetric and proportional to both interacting masses: F ∝ (m₁ · m₂) / r².",
      historicalOrigin:
        "Published by Sir Isaac Newton in Book III of 'Principia' (1687). The gravitational constant G was first directly measured in the laboratory by Henry Cavendish in 1798 using a torsion balance.",
      appropriateApplications: [
        "Planetary orbits, lunar mechanics, and orbital insertion of artificial satellites.",
        "Calculating surface gravitational field strength: g = G · M / R².",
        "Predicting tidal forces caused by the Moon and Sun.",
      ],
      limitations: [
        "In extreme gravitational fields (near black holes, neutron stars) or for precise planetary precession (precession of Mercury's perihelion), General Relativity (Einstein, 1915) is required.",
        "Assumes point masses or spherically symmetric mass distributions (Newton's Shell Theorem).",
      ],
      alternativeForms: ["g = G · M / r²", "r = √(G · m₁ · m₂ / F)", "m₁ = (F · r²) / (G · m₂)"],
      solvableVariables: [
        { symbol: "F", name: "Gravitational Force", unit: "N" },
        { symbol: "m1", name: "Mass of Body 1", unit: "kg" },
        { symbol: "m2", name: "Mass of Body 2", unit: "kg" },
        { symbol: "r", name: "Distance between centers", unit: "m" },
      ],
      meaningOfSymbols: [
        { symbol: "F", meaning: "Gravitational attractive force", unit: "Newtons (N)" },
        { symbol: "G", meaning: "Gravitational Constant (6.67430 × 10⁻¹¹ N·m²/kg²)", unit: "N·m²/kg²" },
        { symbol: "m₁", meaning: "Mass of primary body", unit: "kg" },
        { symbol: "m₂", meaning: "Mass of secondary body", unit: "kg" },
        { symbol: "r", meaning: "Separation distance between centers of mass", unit: "m" },
      ],
      units: "Force in N, Masses in kg, Distance in m, G = 6.674 × 10⁻¹¹ N·m²/kg²",
      whenToUse: [
        "When finding the mutual gravitational attraction between two celestial or terrestrial bodies.",
        "When calculating orbital satellite velocity or escape velocity.",
      ],
      stepByStepGuide: [
        "1. Identify m₁ and m₂ in kg and distance r in meters.",
        "2. Square the distance r: r².",
        "3. Multiply G by m₁ and m₂.",
        "4. Divide by r².",
      ],
      variables: [
        { symbol: "m1", name: "Mass 1 (m1)", unit: "kg", defaultValue: m1Val },
        { symbol: "m2", name: "Mass 2 (m2)", unit: "kg", defaultValue: m2Val },
        { symbol: "r", name: "Distance (r)", unit: "m", defaultValue: rVal },
      ],
      targetVariable: "F",
      calculate: (inputs: Record<string, number>) => {
        const m1 = inputs.m1 ?? 5.972e24;
        const m2 = inputs.m2 ?? 70;
        const r = inputs.r ?? 6.371e6;
        const G = 6.6743e-11;
        if (r <= 0) {
          return { result: 0, unit: "N", steps: ["Error: Distance r must be greater than zero."] };
        }
        const F = (G * m1 * m2) / (r * r);
        return {
          result: Math.round(F * 100) / 100,
          unit: "N",
          steps: [
            `Given: m₁ = ${m1} kg, m₂ = ${m2} kg, r = ${r} m, G = 6.6743 × 10⁻¹¹`,
            `Formula: F = G · (m₁ · m₂) / r²`,
            `Distance Squared: r² = ${r * r}`,
            `Numerator: G × m₁ × m₂ = ${(G * m1 * m2).toExponential(4)}`,
            `Final Force: F = ${Math.round(F * 100) / 100} N`,
          ],
        };
      },
      workedExamples: [
        {
          title: "Person on Earth surface",
          problem: "Calculate the gravitational force on a 70 kg person standing on Earth's surface (M_earth = 5.972 × 10²⁴ kg, R_earth = 6.371 × 10⁶ m).",
          solutionSteps: [
            "Given: m₁ = 5.972 × 10²⁴ kg, m₂ = 70 kg, r = 6.371 × 10⁶ m, G = 6.674 × 10⁻¹¹",
            "Formula: F = G(m₁m₂)/r²",
            "Substitute: F = (6.674×10⁻¹¹ × 5.972×10²⁴ × 70) / (6.371×10⁶)²",
            "Compute: F ≈ 686.4 N (matches weight W = mg with g = 9.81 m/s²)",
          ],
          finalAnswer: "686.4 N",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-grav-1",
          question: "If the distance between two gravitational masses is doubled, the attractive force becomes:",
          options: ["Half as strong", "Twice as strong", "One-fourth as strong", "Four times as strong"],
          correctAnswer: "One-fourth as strong",
          explanation: "Gravity follows an inverse-square law: F ∝ 1/r². If r is doubled, (2r)² = 4r², so force is 1/4.",
        },
      ],
      graphConfig: {
        xAxis: { key: "r", label: "Distance (10⁶ meters)", min: 6.371, max: 25, step: 1, default: 6.371 },
        yAxis: { label: "Force (N)", unit: "N" },
        generatePoints: (inputs) => {
          const m1 = inputs.m1 ?? 5.972e24;
          const m2 = inputs.m2 ?? 70;
          const G = 6.6743e-11;
          const points = [];
          for (let dist = 6.371; dist <= 25; dist += 1) {
            const rMeters = dist * 1e6;
            const force = (G * m1 * m2) / (rMeters * rMeters);
            points.push({ x: dist, y: Math.round(force * 10) / 10 });
          }
          return points;
        },
      },
      practicalIntelligenceLink: {
        taskType: "universal_simulation",
        matchedDiscipline: "science",
        prompt: "Simulate gravitational orbital mechanics and planetary orbits.",
        suggestedModule: "science",
        diagramType: "generic",
        sharedVariables: { m1: m1Val, m2: m2Val, r: rVal },
      },
      realWorldApplication: "GPS satellite constellation altitude maintenance, interplanetary trajectory planning (Hohmann transfer orbits), and ocean tidal prediction.",
      isInterpreted: true,
    };
  }

  // G. Non-Calculative: De Morgan's Laws
  if (
    q.includes("de morgan") ||
    q.includes("demorgan") ||
    q.includes("boolean algebra") ||
    (q.includes("logic") && q.includes("not and") && q.includes("not or"))
  ) {
    return {
      id: "de-morgans-laws",
      title: "De Morgan's Laws of Boolean Logic & Set Theory",
      category: "ICT / Computing",
      subject: "ICT / Computing",
      level: context?.level || "SHS",
      topic: "Algorithm Analysis & Time Complexity",
      summary: "States that the negation of a conjunction is the disjunction of the negations, and the negation of a disjunction is the conjunction of the negations.",
      formulaDisplay: "¬(A ∧ B) ≡ (¬A) ∨ (¬B)   and   ¬(A ∨ B) ≡ (¬A) ∧ (¬B)",
      formulaLatex: "\\overline{A \\cdot B} = \\overline{A} + \\overline{B} \\quad \\text{and} \\quad \\overline{A + B} = \\overline{A} \\cdot \\overline{B}",
      description:
        "Fundamental transformation rules in propositional logic, Boolean algebra, and set theory that enable circuit gate simplification and logical restructuring.",
      derivation:
        "Proved by truth table exhaustiveness: For statement ¬(A ∧ B), it evaluates false only when both A=1 and B=1. Similarly, (¬A) ∨ (¬B) evaluates false only when both ¬A=0 (A=1) and ¬B=0 (B=1). Identical truth values across all four states (00, 01, 10, 11) establish logical equivalence.",
      historicalOrigin:
        "Formulated by British mathematician Augustus De Morgan in 1847 in 'Formal Logic', with early roots dating back to Aristotle and medieval scholastic logicians William of Ockham.",
      appropriateApplications: [
        "Digital logic circuit simplification (converting NAND/NOR universal logic architectures).",
        "Compiler conditional branching optimization in software engineering (simplifying complex if-else conditions).",
        "Set theory proofs: (A ∩ B)ᶜ = Aᶜ ∪ Bᶜ.",
      ],
      limitations: [
        "Strictly applies to classical binary (two-valued) Boolean logic. In fuzzy logic or many-valued logics, dualities require generalization.",
      ],
      isNonMathMethod: true,
      contentType: "non-calculative",
      ruleOrPrinciple:
        "To distribute a NOT over an AND/OR statement: negate each individual component, and flip the connective (AND becomes OR, OR becomes AND).",
      frameworkSteps: [
        "Identify the top-level operator: is it a negated conjunction ¬(A ∧ B) or negated disjunction ¬(A ∨ B)?",
        "Distribute the negation to each operand: A becomes ¬A, B becomes ¬B.",
        "Invert the operator: change ∧ (AND) to ∨ (OR), or ∨ (OR) to ∧ (AND).",
        "Simplify double negations: ¬(¬X) ≡ X.",
      ],
      modelExample:
        "Original code condition: if (!(age >= 18 && hasId)) -> De Morgan's transformed: if (age < 18 || !hasId). Both evaluate identically.",
      whenToUse: [
        "When simplifying digital logic gates using NAND/NOR gates exclusively.",
        "When refactoring difficult negative compound logic in computer programming.",
      ],
      stepByStepGuide: [
        "1. Identify the compound condition enclosed in parentheses with an outer NOT.",
        "2. Apply negation to each individual term.",
        "3. Flip the logical operator between them.",
        "4. Remove any double negations.",
      ],
      workedExamples: [
        {
          title: "Simplifying a digital circuit",
          problem: "Apply De Morgan's Law to simplify the expression ¬(X ∨ ¬Y).",
          solutionSteps: [
            "Step 1: Identify outer negation over disjunction: ¬(A ∨ B) with A = X and B = ¬Y.",
            "Step 2: Distribute negation and flip OR to AND: (¬X) ∧ (¬(¬Y)).",
            "Step 3: Simplify double negation ¬(¬Y) = Y.",
            "Result: (¬X) ∧ Y.",
          ],
          finalAnswer: "(¬X) ∧ Y",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-dem-1",
          question: "According to De Morgan's Laws, the expression ¬(A ∧ B) is logically equivalent to:",
          options: ["¬A ∧ ¬B", "¬A ∨ ¬B", "A ∨ B", "¬(A ∨ B)"],
          correctAnswer: "¬A ∨ ¬B",
          explanation: "The negation of a conjunction (AND) is the disjunction (OR) of the individual negations.",
        },
      ],
      practicalIntelligenceLink: {
        taskType: "coding",
        matchedDiscipline: "ict",
        prompt: "Write a program in Python or JavaScript demonstrating De Morgan's logic equivalence on boolean flags.",
        suggestedModule: "coding",
        diagramType: "generic",
      },
      realWorldApplication: "Universal in silicon microchip fabrication where NAND gates are less expensive and more compact to manufacture than discrete AND/OR gates.",
      isInterpreted: true,
    };
  }

  // H. Non-Calculative: Photosynthesis Equation
  if (
    q.includes("photosynthesis") ||
    q.includes("carbon dioxide plus water") ||
    (q.includes("chlorophyll") && q.includes("glucose"))
  ) {
    return {
      id: "photosynthesis-equation",
      title: "Photosynthesis Biochemical Relationship",
      category: "Biology",
      subject: "Biology",
      level: context?.level || "Both",
      topic: "Plant Physiology & Photosynthesis",
      summary: "Biochemical conversion of solar light energy into chemical energy stored in glucose molecules.",
      formulaDisplay: "6 CO₂ + 6 H₂O  —[Light & Chlorophyll]→  C₆H₁₂O₆ + 6 O₂",
      formulaLatex: "6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\xrightarrow{\\text{Light, Chlorophyll}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2",
      description:
        "Endothermic biochemical process by which autotrophic organisms (plants, algae, cyanobacteria) synthesize carbohydrate sugars from inorganic carbon dioxide and water, releasing oxygen as a byproduct.",
      whenToUse: [
        "Explaining how plants convert light energy into stored chemical energy.",
        "Balancing the reactants and products in the photosynthesis equation.",
        "Understanding primary productivity and the role of plants in the carbon cycle.",
      ],
      derivation:
        "Divided into two distinct biochemical phases: 1) Light-dependent reactions in thylakoid membranes (photolysis of water releasing O₂, ATP, and NADPH); 2) Light-independent Calvin Cycle in stroma (carbon fixation catalyzed by RuBisCO converting CO₂ into G3P and glucose).",
      historicalOrigin:
        "Discovered progressively through landmark experiments by Jan Baptist van Helmont (1648), Joseph Priestley (1771, oxygen generation), Jan Ingenhousz (1779, light requirement), and Melvin Calvin (1950s, carbon fixation pathway, Nobel Prize 1961).",
      appropriateApplications: [
        "Ecological primary productivity calculations in biology and agriculture.",
        "Greenhouse carbon enrichment and indoor vertical farming yield optimization.",
        "Global carbon cycle climate modeling.",
      ],
      limitations: [
        "Rate is bounded by limiting factors: Light intensity, CO₂ concentration, and temperature (enzyme denaturation above ~40°C).",
        "Water stress triggers stomatal closure, impeding CO₂ uptake.",
      ],
      isNonMathMethod: true,
      contentType: "non-calculative",
      meaningOfSymbols: [
        { symbol: "CO₂", meaning: "Carbon Dioxide (absorbed from air via stomata)", unit: "inorganic reactant" },
        { symbol: "H₂O", meaning: "Water (absorbed from soil via roots)", unit: "inorganic reactant" },
        { symbol: "C₆H₁₂O₆", meaning: "Glucose (chemical energy product)", unit: "hexose carbohydrate" },
        { symbol: "O₂", meaning: "Oxygen gas (released byproduct)", unit: "atmospheric gas" },
      ],
      stepByStepGuide: [
        "1. Water photolysis in thylakoids generates protons, electrons, and O₂ gas.",
        "2. Electron transport chain produces chemical energy carriers ATP and NADPH.",
        "3. Calvin cycle enzyme RuBisCO fixes CO₂ into 3-PGA.",
        "4. Reduction phase synthesizes hexose glucose, storing chemical bond energy.",
      ],
      workedExamples: [
        {
          title: "Stoichiometry of oxygen generation",
          problem: "How many moles of oxygen (O₂) gas are produced when 1 mole of glucose (C₆H₁₂O₆) is synthesized?",
          solutionSteps: [
            "Balanced chemical equation: 6 CO₂ + 6 H₂O → 1 C₆H₁₂O₆ + 6 O₂.",
            "Molar ratio of C₆H₁₂O₆ to O₂ is 1 : 6.",
            "Therefore, 6 moles of O₂ gas are liberated for every 1 mole of glucose formed.",
          ],
          finalAnswer: "6 moles of O₂",
        },
      ],
      practiceQuestions: [
        {
          id: "pq-photo-1",
          question: "The light-independent reactions (Calvin cycle) of photosynthesis take place in the:",
          options: ["Thylakoid lumen", "Chloroplast stroma", "Mitochondrial cristae", "Cell wall"],
          correctAnswer: "Chloroplast stroma",
          explanation: "The Calvin cycle enzymes, including RuBisCO, operate in the liquid stroma of the chloroplast.",
        },
      ],
      practicalIntelligenceLink: {
        taskType: "universal_simulation",
        matchedDiscipline: "science",
        prompt: "Simulate photosynthesis rate variations under differing light intensity and CO2 levels.",
        suggestedModule: "science",
        diagramType: "generic",
      },
      realWorldApplication: "Foundation of terrestrial food chains, agricultural crop yield management, and biological carbon sequestration.",
      isInterpreted: true,
    };
  }

  // I. Generic user equation: e.g. Y = 3*X + 2 or custom user relationship
  if (query.includes("=") && !query.includes("==")) {
    try {
      return parseGenericEquation(query, context);
    } catch {
      return generateCustomInterpretedFormula(query, context);
    }
  }

  // J. Fallback keyword matching across static catalog
  const stopWords = new Set(['what', 'which', 'when', 'where', 'how', 'does', 'the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'about', 'explain', 'formula', 'calculate', 'solve', 'find', 'show', 'give', 'please', 'me', 'using', 'apply', 'can', 'you']);
  const queryWords = Array.from(new Set((q.match(/[a-z0-9]+/g) || []).filter((word) => word.length > 2 && !stopWords.has(word))));
  const keywordMatches = FORMULAS_DATA.map((item) => {
    const title = item.title.toLowerCase();
    const searchable = (title + ' ' + item.summary + ' ' + item.description + ' ' + item.topic + ' ' + item.formulaDisplay).toLowerCase();
    const score = queryWords.filter((word) => searchable.includes(word)).length;
    const explicitTitleMatch = q === title || (q.length >= 5 && title.includes(q));
    return { item, score, explicitTitleMatch };
  }).filter(({ score, explicitTitleMatch }) => explicitTitleMatch || (queryWords.length >= 2 && score >= 2))
    .sort((a, b) => Number(b.explicitTitleMatch) - Number(a.explicitTitleMatch) || b.score - a.score)
    .map(({ item }) => item);

  if (rankedMatches.length > 0 && rankedMatches[0].score >= 5) {
    return enrichFormulaItem(rankedMatches[0].item);
  }

  // K. Ultimate open-ended synthesis for arbitrary query
  return generateCustomInterpretedFormula(query, context);
}

/**
 * Enriches a standard catalog formula with explanation details if missing.
 */
function enrichFormulaItem(item: FormulaItem): FormulaItem {
  const copy: FormulaItem = { ...item };

  if (!copy.appropriateApplications || copy.appropriateApplications.length === 0) {
    copy.appropriateApplications = copy.whenToUse || ["Academic examinations and technical problem solving."];
  }
  if (!copy.limitations || copy.limitations.length === 0) {
    copy.limitations = copy.conditions || ["Standard ambient conditions and consistent SI unit definitions."];
  }



  return copy;
}

/**
 * Parses generic equations like "Z = 3*A + 2*B" or "y = 2*x + 5"
 */
function parseGenericEquation(
  query: string,
  context?: { level?: EducationLevel; subject?: string }
): FormulaItem {
  const parts = query.split("=");
  const lhs = parts[0].trim();
  const rhs = parts.slice(1).join("=").trim();
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(lhs) || !rhs) throw new Error('The left side must be a single variable name and the right side must be a non-empty expression.');

  // Extract variable names (letters) from rhs
  const varTokens = rhs.match(/\b[a-zA-Z][a-zA-Z0-9_]*\b/g) || [];
  const uniqueVars = Array.from(new Set(varTokens)).filter((v) => !["sin", "cos", "tan", "log", "sqrt", "pi", "e"].includes(v.toLowerCase()));

  const variables: FormulaVariable[] = uniqueVars.map((symbol, idx) => ({
    symbol,
    name: `Variable ${symbol}`,
    defaultValue: (idx + 1) * 2,
  }));

  return {
    id: `custom-equation-${Date.now()}`,
    title: `Custom Relationship: ${lhs} = ${rhs}`,
    category: context?.subject || "Mathematics",
    subject: context?.subject || "Mathematics",
    level: context?.level || "Both",
    topic: "Custom Algebraic Relationship",
    summary: `Interprets and calculates user-defined relationship expressing ${lhs} in terms of ${uniqueVars.join(", ")}.`,
    formulaDisplay: `${lhs} = ${rhs}`,
    formulaLatex: `${lhs} = ${rhs}`,
    description: `A user-provided formula-like relationship. The system evaluates ${lhs} dynamically across your assigned numerical inputs.`,
    derivation: `Direct analytical evaluation of the expression '${rhs}'.`,
    historicalOrigin: "User-defined mathematical relationship submitted for interactive evaluation and experimentation.",
    appropriateApplications: [
      "Custom engineering formulas and empirical laboratory fits.",
      "Sensitivity analysis and rapid parameter sweeps.",
    ],
    limitations: [
      "Expression must contain balanced brackets and valid mathematical operators (+, -, *, /, ^).",
      "Division by zero is undefined.",
    ],
    meaningOfSymbols: [
      { symbol: lhs, meaning: `Target dependent variable (${lhs})` },
      ...uniqueVars.map((v) => ({ symbol: v, meaning: `Independent input parameter (${v})` })),
    ],
    whenToUse: ["When evaluating a custom algebraic model or formula."],
    stepByStepGuide: [
      "1. Assign numerical values to all independent variables.",
      "2. Substitute values into the right-hand-side expression.",
      "3. Perform arithmetic operations according to standard order of operations (PEMDAS / BODMAS).",
    ],
    variables,
    targetVariable: lhs,
    calculate: (inputs: Record<string, number>) => {
      try {
        const numResult = evaluateArithmeticExpression(rhs, inputs, uniqueVars);
        const substituted = uniqueVars.reduce((expression, variable) => {
          const value = inputs[variable] ?? 0;
          return expression.replace(new RegExp('\\b' + variable + '\\b', 'g'), '(' + value + ')');
        }, rhs);
        const rounded = Math.round(numResult * 1000) / 1000;
        return {
          result: rounded,
          unit: 'units',
          steps: [
            'Given: ' + uniqueVars.map((v) => v + ' = ' + (inputs[v] ?? 0)).join(', '),
            'Expression: ' + lhs + ' = ' + rhs,
            'Substituted: ' + substituted,
            'Calculated Result: ' + rounded,
          ],
        };
      } catch (err: any) {
        return {
          result: 0,
          unit: "units",
          steps: [`Calculation error in expression '${rhs}': ${err?.message || err}`],
        };
      }
    },
    workedExamples: [
      {
        title: "Evaluation example",
        problem: `Evaluate ${lhs} = ${rhs} with default inputs.`,
        solutionSteps: ["Substitute variable inputs into expression.", "Evaluate mathematically."],
        finalAnswer: "Computed dynamically",
      },
    ],
    practiceQuestions: [],
    practicalIntelligenceLink: {
      taskType: "universal_simulation",
      matchedDiscipline: "mathematics",
      prompt: `Plot and visualize custom formula ${lhs} = ${rhs}`,
      suggestedModule: "universal",
      diagramType: "generic",
    },
    realWorldApplication: "Useful for custom engineering calibration curves, financial models, and scientific field measurements.",
    isInterpreted: true,
  };
}

/**
 * Handles completely open-ended scientific or mathematical queries.
 */
function generateCustomInterpretedFormula(query: string, context?: { level?: EducationLevel; subject?: string }): FormulaItem {
  const title = query.length > 54 ? query.slice(0, 51) + '...' : query;
  return {
    id: 'clarification-' + Date.now(),
    title: 'Clarification Needed: Identify the Governing Relationship',
    category: context?.subject || 'Open-Ended Study',
    subject: context?.subject || 'Mathematics',
    level: context?.level || 'Both',
    topic: 'Formula Identification',
    summary: 'The Formula System has not yet identified a verified relationship for this request.',
    formulaDisplay: 'No verified formula selected',
    description: 'Your request was: "' + title + '". The system will not invent a derivation, numerical answer, worked example or historical source. Add the quantities involved, the relationship you remember, or the result you need to calculate.',
    whenToUse: ['Describe the known quantities and the unknown quantity.', 'Include units and any relevant physical or mathematical conditions.'],
    stepByStepGuide: ['Identify what is known and what must be found.', 'State the relationship or principle you think applies, even if it is incomplete.', 'Include the units and any conditions that affect the calculation.'],
    workedExamples: [],
    practiceQuestions: [],
    realWorldApplication: 'A verified application will be shown after the governing relationship has been identified.',
    clarificationPrompt: 'What quantities are involved, what are you trying to find, and what subject or practical situation does this come from?',
    clarificationSuggestions: ['Find the area of a circle with radius 7 cm', 'Calculate pressure from force and area', 'A car accelerates for 5 seconds: find its final velocity', 'Find the resistance when voltage is 12 V and current is 2 A', 'Identify the formula for calculating density', 'Explain the relationship between work, force and distance'],
    isInterpreted: true,
  };
}

/**
 * Handles Open-Ended Follow-Up Questions on any formula.
 * Preserves context, current inputs, and user direction.
 */
export async function generateFormulaFollowUpResponse(
  formula: FormulaItem,
  userQuestion: string,
  history: FollowUpMessage[],
  currentInputs: Record<string, number>
): Promise<string> {
  const q = userQuestion.toLowerCase().trim();

  if (formula.id.startsWith("clarification-")) {
    return "I have not identified a verified governing relationship for the original request, so I will not invent a formula, calculation or example. " +
      (formula.clarificationPrompt || "Please provide the quantities involved, the unknown you want to find, and the relevant subject or practical situation.") +
      " Your follow-up was: " + userQuestion;
  }

  // 1. Negative variable / edge cases
  if (q.includes("negative") || q.includes("minus") || q.includes("less than zero")) {
    if (formula.title.includes("Velocity") || formula.title.includes("Motion")) {
      return `Great question! In physics kinematics (such as ${formula.formulaDisplay}), a **negative acceleration** signifies that the acceleration vector opposes the direction of positive velocity. This corresponds to **deceleration** or braking. If an object is moving forward at +20 m/s with an acceleration of -5 m/s², its speed decreases by 5 m/s every second until it momentarily stops (at t = 4 s) and then accelerates in the reverse direction.`;
    }
    if (formula.title.includes("Kinetic Energy")) {
      return `Mass cannot be negative in classical physics. Velocity can be negative (indicating direction), but because velocity is **squared** in $KE = \\frac{1}{2}mv^2$, $(-v)^2 = v^2$. Hence, Kinetic Energy is **strictly non-negative** ($KE \\ge 0$). A moving object always has positive kinetic energy regardless of whether it travels forward or backward!`;
    }
    if (formula.title.includes("Ideal Gas")) {
      return `Absolute temperature $T$ in Kelvin cannot be negative because $0\\text{ K}$ represents **Absolute Zero**—the theoretical limit where molecular kinetic energy reaches its minimum possible state. Negative temperatures in Kelvin are physically undefined in standard thermodynamics!`;
    }
  }

  // 2. Derivation inquiry
  if (q.includes("derive") || q.includes("derivation") || q.includes("proof") || q.includes("how is this formula derived")) {
    if (formula.derivation) {
      return `### Mathematical Derivation of ${formula.title}\n\n${formula.derivation}\n\n**Underlying Principle:** ${formula.description}`;
    }
  }

  // 3. Historical origin
  if (q.includes("history") || q.includes("who discovered") || q.includes("who invented") || q.includes("origin") || q.includes("when was")) {
    if (formula.historicalOrigin) {
      return `### Historical Origin of ${formula.title}\n\n${formula.historicalOrigin}\n\nThis formulation remains a core pillar of modern scientific education and engineering practice.`;
    }
  }

  // 4. Practical application or real-world inquiry
  if (q.includes("real world") || q.includes("practical") || q.includes("used in") || q.includes("industry") || q.includes("engineering")) {
    return `### Real-World & Practical Applications of ${formula.title}\n\n${formula.realWorldApplication}\n\nIn industry, engineers and scientists utilize this relationship to model real-world behavior, conduct stress analysis, and automate safety controls. You can also explore this interactively in the **Adesua Practical Intelligence** simulation module!`;
  }

  // 5. Limitations or edge cases
  if (q.includes("fail") || q.includes("limit") || q.includes("boundary") || q.includes("edge case") || q.includes("breakdown")) {
    if (formula.limitations && formula.limitations.length > 0) {
      return `### Limitations & Validity Boundaries for ${formula.title}\n\n` +
        formula.limitations.map((l) => `• ${l}`).join("\n") +
        `\n\nAlways verify that these boundary assumptions hold before applying the formula to mission-critical or extreme physical scenarios.`;
    }
  }

  // 6. Harder example / worked example request
  if (q.includes("example") || q.includes("problem") || q.includes("harder") || q.includes("exercise")) {
    if (formula.workedExamples && formula.workedExamples.length > 0) {
      const ex = formula.workedExamples[0];
      return `### Worked Example: ${ex.title || formula.title}\n\n**Problem:** ${ex.problem}\n\n**Step-by-Step Solution:**\n` +
        ex.solutionSteps.map((s) => `• ${s}`).join("\n") +
        `\n\n**Final Answer:** ${ex.finalAnswer}`;
    }
  }

  // 7. Contextual calculation evaluation with current active inputs
  const inputEntries = Object.entries(currentInputs);
  const inputContext = inputEntries.length > 0
    ? `Your active variable inputs are currently: ${inputEntries.map(([k, v]) => `${k} = ${v}`).join(", ")}.`
    : "";

  return `### Follow-up on ${formula.title}\n\nRegarding your question: "${userQuestion}"\n\n${inputContext}\n\nIn the context of **${formula.formulaDisplay}**, this relationship describes how dependent variables shift when input parameters are modulated. You can modify any of the variable values in the calculation solver above to immediately observe the quantitative effect on the result and graph!`;
}
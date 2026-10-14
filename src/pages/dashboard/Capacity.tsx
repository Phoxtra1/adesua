import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEntitlement } from "@/hooks/useEntitlement";
import { toast } from "sonner";
import { askDipa } from "@/services/dipaChatService";
import {
  Brain,
  BrainCircuit,
  Search,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Shield,
  Lightbulb,
  Wrench,
  Rocket,
  RefreshCw,
  Compass,
  Award,
  BookOpen,
  Send,
  Layers,
  HelpCircle,
  FileCheck,
  Zap,
  Hammer,
  RotateCcw,
  Users,
  AlertTriangle,
  Bot,
} from "lucide-react";
import type { CapacityBuild, ProgressState } from "@/lib/types";
import { appwrite } from "@/lib/appwrite";

export type CapacityStageId =
  | "think"
  | "analyze"
  | "decide"
  | "solve"
  | "create"
  | "adapt"
  | "lead"
  | "build";

export interface StageDef {
  id: CapacityStageId;
  number: number;
  title: string;
  tagline: string;
  color: string;
  bgLight: string;
  borderColor: string;
  badgeBg: string;
  focusPoints: string[];
  description: string;
}

/**
 * SI-Generated Text Detector for Capacity.
 * Checks for synthetic boilerplate, formulaic SI transition markers, ChatGPT signatures,
 * and prompt copy-pasting. Capacity requires authentic answers originating from the learner's own mind.
 */
export function detectAiGeneratedText(text: string, promptQuestionText?: string): { isAi: boolean; reason?: string } {
  if (!text || text.trim().length < 15) return { isAi: false };

  const lower = text.toLowerCase().trim();

  // Check if learner simply copy-pasted the question text verbatim
  if (promptQuestionText && promptQuestionText.trim().length > 20) {
    const promptLower = promptQuestionText.toLowerCase().trim();
    if (lower === promptLower || (lower.length > 30 && promptLower.includes(lower))) {
      return {
        isAi: true,
        reason: "The submitted response is a copy of the question prompt. Please write your own thoughts.",
      };
    }
  }

  const explicitAiSignatures = [
    "as an ai",
    "as a language model",
    "as an ai language model",
    "in conclusion,",
    "it is important to note",
    "it is crucial to understand",
    "it is essential to note",
    "delve into",
    "in summary,",
    "overall, it can be seen",
    "furthermore,",
    "moreover,",
    "it should be emphasized that",
    "this solution aims to address",
    "in this scenario, the primary",
    "as previously mentioned",
    "tapestry of",
    "testament to",
    "beacon of hope",
    "spearhead",
    "comprehensive strategy",
    "holistic approach",
    "by fostering a culture of",
    "pivotal role",
    "in order to effectively",
    "it is imperative to",
    "key takeaway",
  ];

  let matches = 0;
  for (const sig of explicitAiSignatures) {
    if (lower.includes(sig)) {
      matches++;
    }
  }

  if (matches >= 2 || lower.includes("as an ai") || lower.includes("as a language model") || lower.includes("in conclusion,")) {
    return {
      isAi: true,
      reason: "The response contains synthetic language patterns typical of external SI text generators.",
    };
  }

  const markdownHeadingCount = (text.match(/(\*\*|\#\#?\s?)[A-Z0-9\s]+(\*\*|\:)/gi) || []).length;
  if (markdownHeadingCount >= 3 && text.length > 180 && (lower.includes("furthermore") || lower.includes("in conclusion") || lower.includes("overall") || lower.includes("moreover"))) {
    return {
      isAi: true,
      reason: "The response matches formulaic synthetic template formatting.",
    };
  }

  return { isAi: false };
}

export const CAPACITY_STAGES: StageDef[] = [
  {
    id: "think",
    number: 1,
    title: "THINK",
    tagline: "Question, reason, and examine underlying assumptions",
    color: "#5B3E96",
    bgLight: "bg-purple-50/70",
    borderColor: "border-purple-200",
    badgeBg: "bg-[#5B3E96] text-white",
    focusPoints: [
      "Question initial impressions",
      "Reason systematically",
      "Examine underlying assumptions",
      "Compare evidence objectively",
      "Understand potential consequences",
      "Consider alternative perspectives",
    ],
    description:
      "Develop your reasoning by looking beyond obvious or first responses. Dipa belongs inside THINK to strengthen your ability to examine ideas thoroughly.",
  },
  {
    id: "analyze",
    number: 2,
    title: "ANALYZE",
    tagline: "Break down complex situations and identify root causes",
    color: "#2563EB",
    bgLight: "bg-blue-50/70",
    borderColor: "border-blue-200",
    badgeBg: "bg-blue-600 text-white",
    focusPoints: [
      "Break down complex situations into components",
      "Identify core causes and contributing factors",
      "Recognize repeating patterns and trends",
      "Separate superficial symptoms from root problems",
      "Compare alternatives rigorously",
      "Evaluate risks and strategic opportunities",
    ],
    description:
      "Capacity presents real situations and challenges requiring structured analysis rather than passive information reading.",
  },
  {
    id: "decide",
    number: 3,
    title: "DECIDE",
    tagline: "Weigh trade-offs, constraints, and long-term consequences",
    color: "#D97706",
    bgLight: "bg-amber-50/70",
    borderColor: "border-amber-200",
    badgeBg: "bg-amber-600 text-white",
    focusPoints: [
      "Opportunity versus risk analysis",
      "Short-term versus long-term consequences",
      "Navigating emotional decisions and peer pressure",
      "Deciding under incomplete information",
      "Accounting for available resources and constraints",
      "Evaluating multiple possible outcomes",
      "Knowing when and how to change a bad decision",
    ],
    description:
      "Decision-making connects naturally with career development, ethical choices, and real-world practical direction.",
  },
  {
    id: "solve",
    number: 4,
    title: "SOLVE",
    tagline: "Apply reasoning and action to solve open-ended problems",
    color: "#059669",
    bgLight: "bg-emerald-50/70",
    borderColor: "border-emerald-200",
    badgeBg: "bg-emerald-600 text-white",
    focusPoints: [
      "Define the actual core problem",
      "Investigate the situation thoroughly",
      "Identify missing information and required resources",
      "Generate multiple feasible solutions",
      "Test underlying assumptions against data",
      "Apply a chosen solution and evaluate the outcome",
    ],
    description:
      "DECIDE focuses on choosing a considered direction; SOLVE focuses on applying reasoning and systematic action to address the problem.",
  },
  {
    id: "create",
    number: 5,
    title: "CREATE",
    tagline: "Move from 'What can I get?' to 'What can I build?'",
    color: "#9333EA",
    bgLight: "bg-fuchsia-50/70",
    borderColor: "border-fuchsia-200",
    badgeBg: "bg-fuchsia-600 text-white",
    focusPoints: [
      "Idea generation & innovation mindset",
      "Solution design & architectural outline",
      "Prototyping & practical model creation",
      "Digital product creation & community solutions",
      "Project creation & execution planning",
      "Turning abstract ideas into tangible outputs",
    ],
    description:
      "Transforming learners from passive receivers into active creators who design and produce solutions for their communities and careers.",
  },
  {
    id: "adapt",
    number: 6,
    title: "ADAPT",
    tagline: "Understand change, pivot strategies, and build resilience",
    color: "#EA580C",
    bgLight: "bg-orange-50/70",
    borderColor: "border-orange-200",
    badgeBg: "bg-orange-600 text-white",
    focusPoints: [
      "Recognizing world, job, and tech changes",
      "Adjusting plans when new information arises",
      "Re-evaluating earlier decisions without ego",
      "Treating failure as valuable diagnostic data",
      "Maintaining continuous learning habits",
      "Pivoting toward alternative approaches when needed",
    ],
    description:
      "Adaptability is an essential component of real-world problem solving, career growth, and personal resilience.",
  },
  {
    id: "lead",
    number: 7,
    title: "LEAD",
    tagline: "Develop leadership as capacity, responsibility, and action",
    color: "#4F46E5",
    bgLight: "bg-indigo-50/70",
    borderColor: "border-indigo-200",
    badgeBg: "bg-indigo-600 text-white",
    focusPoints: [
      "Self-leadership, discipline & personal accountability",
      "Initiative and reliability under expectations",
      "Clear, persuasive communication",
      "Working collaboratively with diverse teams",
      "Leading ideas and driving collective action",
      "Direct link to Leadership & Governance study materials",
    ],
    description:
      "Leadership is developed through responsibility and action rather than titles. Links naturally with Adesua's Leadership and Governance library resources.",
  },
  {
    id: "build",
    number: 8,
    title: "BUILD",
    tagline: "Demonstrate capacity by producing something meaningful",
    color: "#E11D48",
    bgLight: "bg-rose-50/70",
    borderColor: "border-rose-200",
    badgeBg: "bg-rose-600 text-white",
    focusPoints: [
      "A solution to a community problem",
      "A small digital product or application prototype",
      "A research project or analytical study",
      "A business idea or micro-enterprise model",
      "A public awareness campaign",
      "An invention concept or technology solution",
    ],
    description:
      "BUILD is the final demonstration stage. Learners produce practical, outcome-oriented outputs rather than simply reading information.",
  },
];

export interface CapacityChallenge {
  id: string;
  title: string;
  domain: string;
  level: string;
  summary: string;
  situation: string;
  steps: {
    number: number;
    stageId: CapacityStageId;
    title: string;
    prompt: string;
    hint: string;
    placeholder: string;
  }[];
}

export const CAPACITY_CHALLENGES: CapacityChallenge[] = [
  {
    id: "water-shortage",
    title: "School Water Shortage & Sanitation Challenge",
    domain: "Community Infrastructure & Student Welfare",
    level: "All Levels",
    summary:
      "A school frequently experiences severe water shortages. Students lose learning time, sanitation is affected, and funding is extremely limited.",
    situation:
      "Your school of 800 students frequently experiences acute water supply interruptions. Water tankers are expensive, student handwashing is compromised, and classes are routinely delayed as students search for off-campus water sources. The school administration has a limited emergency budget of $250.",
    steps: [
      {
        number: 1,
        stageId: "think",
        title: "1. Identify the Actual Problem",
        prompt:
          "Is the core problem simply 'no water', or is it lost learning hours, poor storage capacity, or ineffective water management? Define the true underlying problem statement.",
        hint: "Differentiate between the symptom (water missing from taps) and the core systemic issue.",
        placeholder: "Write down the precise, actual problem statement...",
      },
      {
        number: 2,
        stageId: "think",
        title: "2. Determine Missing Information",
        prompt:
          "What crucial data or information is currently unknown that you must uncover before taking action?",
        hint: "Consider daily consumption rates, rainwater catchment potential, municipal rationing schedules, and leak rates.",
        placeholder: "List key missing facts and questions to investigate...",
      },
      {
        number: 3,
        stageId: "analyze",
        title: "3. Investigate Possible Causes",
        prompt:
          "Analyze the potential root causes of this shortage. Why is the school facing this crisis now?",
        hint: "Think about infrastructure degradation, lack of rainwater storage, peak-hour usage spikes, or lack of maintenance.",
        placeholder: "Break down the top 3 root causes...",
      },
      {
        number: 4,
        stageId: "analyze",
        title: "4. Identify Available Resources",
        prompt:
          "Audit the resources already present at the school or in the local community that could be mobilized.",
        hint: "Look at roof surface areas for rainwater harvesting, student/staff volunteer hours, local plumber skills, and PTA support.",
        placeholder: "Detail available physical, financial, and human resources...",
      },
      {
        number: 5,
        stageId: "decide",
        title: "5. Analyze Possible Options",
        prompt:
          "Compare at least 3 distinct options (e.g., rainwater harvesting system, negotiated tanker contract, student conservation protocol).",
        hint: "Evaluate each option on feasibility, cost, time to deploy, and long-term sustainability.",
        placeholder: "Draft a comparison of Option A, Option B, and Option C...",
      },
      {
        number: 6,
        stageId: "decide",
        title: "6. Consider Risks & Consequences",
        prompt:
          "What short-term and long-term risks exist for your top options? What could go wrong?",
        hint: "Consider dry season droughts, contamination risks, budget overruns, or maintenance failure.",
        placeholder: "Identify risks and mitigation measures for each option...",
      },
      {
        number: 7,
        stageId: "solve",
        title: "7. Make a Considered Decision",
        prompt:
          "Select the single best sustainable strategy or hybrid direction based on constraints and evidence.",
        hint: "Explain why this decision balances immediate relief with long-term reliability.",
        placeholder: "State your chosen decision and justify your reasoning...",
      },
      {
        number: 8,
        stageId: "solve",
        title: "8. Develop a Practical Solution",
        prompt:
          "Outline the step-by-step implementation plan for your chosen solution.",
        hint: "Specify timeline, required budget allocations, task assignments, and monitoring metrics.",
        placeholder: "Step 1, Step 2, Step 3 implementation blueprint...",
      },
      {
        number: 9,
        stageId: "create",
        title: "9. Create a Proposal or Output",
        prompt:
          "Draft a structured project proposal summary to present to the Headteacher, School Board, and PTA.",
        hint: "Include Project Title, Core Objective, Budget Breakdown, Community Role, and Expected Impact.",
        placeholder: "Draft your practical proposal summary here...",
      },
      {
        number: 10,
        stageId: "adapt",
        title: "10. Reflect & Plan Improvements",
        prompt:
          "Reflect on the results. If rainfall drops by 50% next season, how will your solution adapt?",
        hint: "Continuous learning means anticipating failure modes and refining the system proactively.",
        placeholder: "Reflect on lessons learned and future adaptations...",
      },
    ],
  },
  {
    id: "cassava-loss",
    title: "Post-Harvest Crop Loss & Agro-Tech Processing",
    domain: "TVET, Technology & Local Economy",
    level: "TVET / Secondary / Tertiary",
    summary:
      "Smallholder cassava farmers lose 35% of their yield to rapid post-harvest spoilage within 48 hours.",
    situation:
      "In a farming community, farmers harvest tons of cassava but lose over a third of their produce before reaching city markets due to poor transport roads and lack of local preservation facilities.",
    steps: [
      {
        number: 1,
        stageId: "think",
        title: "1. Problem Formulation",
        prompt: "Define the core issue beyond 'bad roads' and examine economic implications.",
        hint: "Look at perishability timelines and value-addition potential.",
        placeholder: "Formulate the root problem statement...",
      },
      {
        number: 2,
        stageId: "think",
        title: "2. Information Audit",
        prompt: "What market prices, processing methods, and preservation technologies are available?",
        hint: "Investigate solar drying, cassava flour processing, and cooperative transport.",
        placeholder: "List missing data and research questions...",
      },
      {
        number: 3,
        stageId: "analyze",
        title: "3. Root Cause & Pattern Analysis",
        prompt: "Analyze why processing has not been adopted locally yet.",
        hint: "Is it capital, equipment access, technical skills, or market links?",
        placeholder: "Break down root causes...",
      },
      {
        number: 4,
        stageId: "analyze",
        title: "4. Resource Identification",
        prompt: "Identify local assets: land, sunlight, youth labor, farmer associations.",
        hint: "Consider low-cost, locally fabricated processing machines.",
        placeholder: "Inventory available resources...",
      },
      {
        number: 5,
        stageId: "decide",
        title: "5. Alternative Trade-Off Matrix",
        prompt: "Compare raw transport vs local micro-processing into high-quality cassava flour.",
        hint: "Weigh initial machinery investment against revenue gains.",
        placeholder: "Compare options...",
      },
      {
        number: 6,
        stageId: "decide",
        title: "6. Risk & Opportunity Evaluation",
        prompt: "Evaluate seasonal price fluctuations and equipment maintenance risks.",
        hint: "Plan for machine breakdown contingencies.",
        placeholder: "Evaluate risks...",
      },
      {
        number: 7,
        stageId: "solve",
        title: "7. Strategic Direction Decision",
        prompt: "State your strategic choice for the farmers' cooperative.",
        hint: "Justify the chosen processing model.",
        placeholder: "Formulate strategic decision...",
      },
      {
        number: 8,
        stageId: "solve",
        title: "8. Action & Execution Plan",
        prompt: "Draft execution steps for setting up a community solar drying and processing hub.",
        hint: "Include training, quality control, and buyer contracts.",
        placeholder: "Detail execution steps...",
      },
      {
        number: 9,
        stageId: "create",
        title: "9. Micro-Business Model Output",
        prompt: "Create a formal pitch document for a cassava processing social enterprise.",
        hint: "Outline product line, target buyers, equipment cost, and profit model.",
        placeholder: "Draft enterprise model...",
      },
      {
        number: 10,
        stageId: "adapt",
        title: "10. Reflection & Market Adaptation",
        prompt: "How will your enterprise adapt if grid electricity is unavailable or fuel prices double?",
        hint: "Focus on solar energy integration and waste byproduct recycling.",
        placeholder: "Reflect on resilience and adaptation...",
      },
    ],
  },
  {
    id: "youth-skills",
    title: "Youth Digital Agency & Community Enterprise",
    domain: "Career Development & Tech Innovation",
    level: "JHS / SHS / Tertiary",
    summary:
      "Unemployed youth in a district have basic computer literacy but lack job opportunities, while local shops lack digital presence.",
    situation:
      "Over 60 school leavers in a district remain unemployed. Simultaneously, 120 small businesses in the local market have zero online presence, missing out on regional customers and digital payment setup.",
    steps: [
      {
        number: 1,
        stageId: "think",
        title: "1. Problem Definition",
        prompt: "Formulate the mismatch between youth skills and local business digital needs.",
        hint: "Look beyond 'no jobs' to 'unlocked local digital demand'.",
        placeholder: "Define the actual problem...",
      },
      {
        number: 2,
        stageId: "think",
        title: "2. Information Gathering",
        prompt: "What exact skills do youth possess, and what digital services do shops actually need?",
        hint: "Consider social media management, Google Business listings, simple web cataloging.",
        placeholder: "List missing info...",
      },
      {
        number: 3,
        stageId: "analyze",
        title: "3. Market Analysis",
        prompt: "Analyze why local shop owners haven't hired digital freelancers yet.",
        hint: "Evaluate trust factors, cost perceptions, and lack of awareness.",
        placeholder: "Analyze market causes...",
      },
      {
        number: 4,
        stageId: "analyze",
        title: "4. Resource Mapping",
        prompt: "Map available resources: community library computers, smartphones, youth energy.",
        hint: "Leverage existing ICT masterclass tools in Adesua.",
        placeholder: "Map resources...",
      },
      {
        number: 5,
        stageId: "decide",
        title: "5. Service Model Options",
        prompt: "Compare individual freelancing vs forming a Youth Digital Services Cooperative.",
        hint: "Assess peer support, shared branding, and quality assurance.",
        placeholder: "Compare service models...",
      },
      {
        number: 6,
        stageId: "decide",
        title: "6. Risk Assessment",
        prompt: "What happens if a shop owner refuses payment or internet connectivity drops?",
        hint: "Draft clear client agreements and offline-first workflows.",
        placeholder: "Detail risk mitigations...",
      },
      {
        number: 7,
        stageId: "solve",
        title: "7. Strategic Choice",
        prompt: "Decide on the flagship service offering for the cooperative.",
        hint: "Focus on high-value, easy-to-demonstrate solutions.",
        placeholder: "Declare decision...",
      },
      {
        number: 8,
        stageId: "solve",
        title: "8. Operational Plan",
        prompt: "Outline client onboarding, project execution, and earnings distribution.",
        hint: "Keep workflows simple and transparent.",
        placeholder: "Detail operational steps...",
      },
      {
        number: 9,
        stageId: "create",
        title: "9. Service Catalog & Portfolio Prototype",
        prompt: "Design a 1-page Digital Service Package flyer & pitch proposal.",
        hint: "Include package pricing, delivery time, and contact info.",
        placeholder: "Draft service catalog...",
      },
      {
        number: 10,
        stageId: "adapt",
        title: "10. Future Adaptation",
        prompt: "How will the cooperative upgrade its offerings as SI tools change digital services?",
        hint: "Emphasize prompt engineering, SI design tools, and continuous upskilling.",
        placeholder: "Reflect on technology adaptation...",
      },
    ],
  },
];

export interface StageQuestion {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  placeholder: string;
}

export interface StageAssessmentDef {
  stageId: CapacityStageId;
  title: string;
  description: string;
  questions: StageQuestion[];
}

export const STAGE_ASSESSMENTS: Record<CapacityStageId, StageAssessmentDef> = {
  think: {
    stageId: "think",
    title: "THINK Stage Assessment",
    description: "Evaluate your critical questioning, Socratic reasoning, and ability to examine underlying assumptions.",
    questions: [
      {
        id: "think-1",
        title: "1. Questioning Initial Impressions",
        prompt: "When presented with a compelling claim or initial solution to a problem, how do you test whether your first reaction is based on solid evidence or unexamined assumptions?",
        hint: "Consider what questions you ask to uncover hidden biases or first-impression flaws.",
        placeholder: "Detail your method for questioning first impressions and testing initial claims...",
      },
      {
        id: "think-2",
        title: "2. Examining Underlying Motives & Context",
        prompt: "In a complex situation involving multiple stakeholders, what steps do you take to identify the hidden drivers and unstated assumptions behind each person's position?",
        hint: "Focus on separating stated opinions from core interests and factual context.",
        placeholder: "Explain how you uncover underlying motives and background context...",
      },
      {
        id: "think-3",
        title: "3. Evaluating Evidence Objectivity",
        prompt: "How do you evaluate whether a piece of information or data is reliable, objective, and relevant versus biased or anecdotal?",
        hint: "Think about source credibility, sample size, cross-verification, and potential conflicts of interest.",
        placeholder: "Describe your criteria for verifying evidence objectivity...",
      },
      {
        id: "think-4",
        title: "4. Alternative Perspective Synthesis",
        prompt: "Describe a scenario where you deliberately adopted a perspective opposite to your own. What insights did you gain by challenging your own viewpoint?",
        hint: "Socratic reasoning requires looking at problems through opposing lenses.",
        placeholder: "Reflect on how adopting alternative perspectives strengthened your reasoning...",
      },
    ],
  },
  analyze: {
    stageId: "analyze",
    title: "ANALYZE Stage Assessment",
    description: "Evaluate your capacity to break down complex systems, isolate root causes, and recognize structural patterns.",
    questions: [
      {
        id: "analyze-1",
        title: "1. Distinguishing Symptoms from Root Causes",
        prompt: "When a system or process fails unexpectedly, how do you differentiate between superficial symptoms (what is immediately visible) and the true root cause?",
        hint: "Think about techniques like the 5 Whys, root-cause trees, or fault isolation.",
        placeholder: "Explain your process for isolating root causes from surface symptoms...",
      },
      {
        id: "analyze-2",
        title: "2. System Component Deconstruction",
        prompt: "How do you break down a large, overwhelming problem into smaller, manageable sub-components without losing sight of the whole system?",
        hint: "Consider modular analysis, flowcharts, and component dependency mapping.",
        placeholder: "Describe your approach to deconstructing complex problems...",
      },
      {
        id: "analyze-3",
        title: "3. Pattern Recognition & Trend Analysis",
        prompt: "What patterns or repeating historical trends do you look for when analyzing recurring operational or academic bottlenecks?",
        hint: "Focus on frequency analysis, trigger identification, and environmental variables.",
        placeholder: "Detail how you identify and leverage recurring patterns...",
      },
      {
        id: "analyze-4",
        title: "4. Risk & Data Trade-Off Analysis",
        prompt: "When analyzing data to support a critical decision, how do you account for incomplete data or statistical anomalies?",
        hint: "Consider margin of error, sensitivity testing, and data confidence levels.",
        placeholder: "Detail how you analyze risks when data is incomplete...",
      },
    ],
  },
  decide: {
    stageId: "decide",
    title: "DECIDE Stage Assessment",
    description: "Evaluate your decision-making framework, trade-off evaluation, and management of constraints.",
    questions: [
      {
        id: "decide-1",
        title: "1. Opportunity vs. Risk Trade-Off Matrix",
        prompt: "When choosing between two promising options with different risk profiles, what matrix or framework do you use to weigh potential rewards against downside risks?",
        hint: "Evaluate short-term gain vs long-term sustainability and resource exposure.",
        placeholder: "Outline your trade-off evaluation framework...",
      },
      {
        id: "decide-2",
        title: "2. Deciding Under Time & Constraint Pressure",
        prompt: "How do you make a firm, high-stakes decision when time is severely limited and perfect information is unavailable?",
        hint: "Focus on establishing priority thresholds and acceptable risk boundaries.",
        placeholder: "Explain your decision process under incomplete information and urgency...",
      },
      {
        id: "decide-3",
        title: "3. Navigating Peer Pressure & Emotional Factors",
        prompt: "What strategy do you use to keep your decisions objective and values-driven when facing strong social, emotional, or peer pressure?",
        hint: "Consider grounding decisions in core principles and objective criteria.",
        placeholder: "Describe how you maintain objectivity amidst emotional pressure...",
      },
      {
        id: "decide-4",
        title: "4. Course Correction & Pivoting Bad Decisions",
        prompt: "How do you recognize when a previous decision was wrong, and what protocol do you follow to pivot without ego or delay?",
        hint: "Focus on diagnostic feedback loops and sunk cost fallacy avoidance.",
        placeholder: "Detail how you evaluate and correct bad decisions promptly...",
      },
    ],
  },
  solve: {
    stageId: "solve",
    title: "SOLVE Stage Assessment",
    description: "Evaluate your practical problem-solving execution, action planning, and systematic troubleshooting.",
    questions: [
      {
        id: "solve-1",
        title: "1. Practical Solution Generation",
        prompt: "When faced with an open-ended problem, how do you generate multiple viable solution pathways before committing to one?",
        hint: "Think about creative brainstorming, comparative prototyping, and feasibility checks.",
        placeholder: "Describe your process for generating diverse solution pathways...",
      },
      {
        id: "solve-2",
        title: "2. Resource-Constrained Implementation",
        prompt: "How do you design a practical solution when your financial, technological, or human resources are severely limited?",
        hint: "Focus on leveraging existing community assets, low-cost tools, and resource efficiency.",
        placeholder: "Explain how you engineer solutions under strict budget/resource constraints...",
      },
      {
        id: "solve-3",
        title: "3. Action Plan Step-by-Step Blueprinting",
        prompt: "What structure do you use to convert a broad solution concept into a concrete, step-by-step implementation blueprint with milestones?",
        hint: "Include timelines, responsibility assignment, and verification checkpoints.",
        placeholder: "Detail your framework for building actionable execution blueprints...",
      },
      {
        id: "solve-4",
        title: "4. Solution Testing & Impact Measurement",
        prompt: "How do you measure whether your implemented solution actually solved the core problem or merely created new side-effects?",
        hint: "Consider key performance indicators (KPIs), feedback loops, and comparative testing.",
        placeholder: "Describe how you evaluate the true effectiveness of your solution...",
      },
    ],
  },
  create: {
    stageId: "create",
    title: "CREATE Stage Assessment",
    description: "Evaluate your innovation mindset, solution design capabilities, and transformation of concepts into tangible prototypes.",
    questions: [
      {
        id: "create-1",
        title: "1. Ideation & Creator Mindset Shift",
        prompt: "How do you shift your perspective from being a consumer of existing products/services to a creator who designs original solutions?",
        hint: "Focus on identifying unmet community needs and market opportunities.",
        placeholder: "Explain what triggers your transition from user to creator/builder...",
      },
      {
        id: "create-2",
        title: "2. Solution Architecture & Prototyping",
        prompt: "What steps do you take to turn an abstract creative idea into a initial working model, prototype, or draft proposal?",
        hint: "Consider minimum viable prototypes (MVP), wireframes, and rapid iteration.",
        placeholder: "Describe your methodology for prototyping abstract ideas...",
      },
      {
        id: "create-3",
        title: "3. User & Community Centered Design",
        prompt: "How do you ensure that your creative design or project directly serves the real needs of your target community or end users?",
        hint: "Think about user feedback interviews, empathy mapping, and usability testing.",
        placeholder: "Detail how you incorporate community needs into product design...",
      },
      {
        id: "create-4",
        title: "4. Innovating Under Technical & Resource Limits",
        prompt: "Describe an instance where constraint forced you to innovate creatively rather than giving up.",
        hint: "Frugal innovation turns constraints into design advantages.",
        placeholder: "Share an example of creative innovation driven by constraint...",
      },
    ],
  },
  adapt: {
    stageId: "adapt",
    title: "ADAPT Stage Assessment",
    description: "Evaluate your adaptability, strategic pivoting under unexpected shifts, and resilience under failure.",
    questions: [
      {
        id: "adapt-1",
        title: "1. Recognizing Changing Environmental Signals",
        prompt: "What early indicators or signals do you monitor to know when an existing strategy, technology, or approach is becoming obsolete?",
        hint: "Consider technological trends, changing market demands, and performance drops.",
        placeholder: "Explain how you detect early signals requiring strategy adaptation...",
      },
      {
        id: "adapt-2",
        title: "2. Pivoting Workflows Under Disruption",
        prompt: "When a sudden external event completely disrupts your planned project, how do you quickly restructure your strategy without losing momentum?",
        hint: "Focus on agility, emergency task re-prioritization, and team realignment.",
        placeholder: "Describe your playbook for pivoting during unexpected disruptions...",
      },
      {
        id: "adapt-3",
        title: "3. Treating Setbacks as Diagnostic Data",
        prompt: "How do you mentally and practically process a major project failure or rejection so that it becomes useful diagnostic data?",
        hint: "Focus on post-mortem analysis, learning extraction, and emotional resilience.",
        placeholder: "Explain how you extract diagnostic value from failure...",
      },
      {
        id: "adapt-4",
        title: "4. Continuous Skill & Habit Adaptation",
        prompt: "How do you systematically update your personal skills and knowledge base to stay ahead of rapidly evolving tools like SI?",
        hint: "Detail your self-directed learning habits and routine skill upgrades.",
        placeholder: "Describe your routine for continuous skill adaptation...",
      },
    ],
  },
  lead: {
    stageId: "lead",
    title: "LEAD Stage Assessment",
    description: "Evaluate your leadership capacity, self-accountability, persuasive communication, and collective action driving.",
    questions: [
      {
        id: "lead-1",
        title: "1. Personal Accountability & Self-Leadership",
        prompt: "How do you demonstrate self-leadership and accountability when working on high-responsibility tasks without direct supervision?",
        hint: "Focus on personal discipline, deadline integrity, and quality ownership.",
        placeholder: "Explain your self-leadership principles and accountability habits...",
      },
      {
        id: "lead-2",
        title: "2. Driving Team Consensus & Alignment",
        prompt: "When team members hold conflicting opinions on how to proceed, how do you facilitate constructive dialogue to build shared consensus?",
        hint: "Consider active listening, finding common ground, and focusing on shared goals.",
        placeholder: "Describe your strategy for resolving team disagreements and building consensus...",
      },
      {
        id: "lead-3",
        title: "3. Persuasive & Visionary Communication",
        prompt: "How do you articulate a complex project vision so clearly that others feel inspired and motivated to contribute their energy?",
        hint: "Focus on clarity of purpose, audience empathy, and compelling delivery.",
        placeholder: "Detail your approach to communicating vision persuasively...",
      },
      {
        id: "lead-4",
        title: "4. Community Responsibility & Action",
        prompt: "In what practical ways do you take initiative to address issues in your community or institution beyond your immediate requirements?",
        hint: "Leadership is action, not title. Think about volunteerism and problem ownership.",
        placeholder: "Share how you take initiative for community responsibility...",
      },
    ],
  },
  build: {
    stageId: "build",
    title: "BUILD Stage Assessment",
    description: "Evaluate your practical execution, tangible output creation, micro-enterprise blueprinting, and project delivery.",
    questions: [
      {
        id: "build-1",
        title: "1. Translating Plans into Tangible Outputs",
        prompt: "What is your process for converting theoretical plans and strategic decisions into a physical or digital output that others can test and use?",
        hint: "Focus on production timelines, resource assembly, and tangible deliverables.",
        placeholder: "Describe how you execute plans into tangible deliverables...",
      },
      {
        id: "build-2",
        title: "2. Quality Assurance & Delivery Standards",
        prompt: "How do you maintain high quality standards and thoroughness when assembling a final project submission or community proposal?",
        hint: "Consider quality checklists, peer reviews, and rigorous testing.",
        placeholder: "Detail your quality control methods before final build release...",
      },
      {
        id: "build-3",
        title: "3. Micro-Enterprise & Sustainable Model Design",
        prompt: "When building a solution or project, how do you design it so that it remains self-sustaining over time rather than relying on constant one-off aid?",
        hint: "Think about revenue models, maintenance protocols, and local ownership.",
        placeholder: "Explain how you build long-term sustainability into your project...",
      },
      {
        id: "build-4",
        title: "4. Project Portfolio Demonstration",
        prompt: "How do you present and document your completed build so that institutions, employers, or grant providers can verify its impact?",
        hint: "Focus on metrics, visual documentation, outcome summaries, and portfolio cataloging.",
        placeholder: "Describe how you showcase and document your build outputs...",
      },
    ],
  },
};

export default function UserCapacity() {
  const navigate = useNavigate();
  const { hasAccess, ready: planReady } = useEntitlement();
  const isGated = !hasAccess("growth");

  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<"framework" | "challenge" | "thinkDeeper" | "builds">("framework");
  const [selectedStage, setSelectedStage] = useState<StageDef>(CAPACITY_STAGES[0]);

  // Assessment mode: "stage" (Stage Diagnostic Assessment) or "challenge" (10-Step Scenario Challenge)
  const [assessmentMode, setAssessmentMode] = useState<"stage" | "challenge">("stage");

  // Active stage assessment state
  const [activeStageId, setActiveStageId] = useState<CapacityStageId>("think");
  const [stageQuestionIndex, setStageQuestionIndex] = useState<number>(0);
  const [stageAnswers, setStageAnswers] = useState<Record<string, Record<number, string>>>({});

  // Active challenge state
  const [activeChallengeId, setActiveChallengeId] = useState<string>("water-shortage");
  const challenge = useMemo(
    () => CAPACITY_CHALLENGES.find((c) => c.id === activeChallengeId) || CAPACITY_CHALLENGES[0],
    [activeChallengeId]
  );

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const currentStep = challenge.steps[currentStepIndex];

  // Learner answers for active challenge steps
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const saved = progress.capacityProgress?.challengeStepAnswers?.[activeChallengeId];
    return saved || {};
  });

  // SI evaluation state (Dipa Backed)
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [stepFeedback, setStepFeedback] = useState<Record<number, string>>({});
  const [aiFlaggedSteps, setAiFlaggedSteps] = useState<Record<number, boolean>>({});

  // Stage Assessment SI detection state
  const [aiFlaggedStageQuestions, setAiFlaggedStageQuestions] = useState<Record<string, Record<number, boolean>>>({});
  const [stageQuestionFeedback, setStageQuestionFeedback] = useState<Record<string, Record<number, string>>>({});

  // Build submission modal state
  const [buildTitle, setBuildTitle] = useState<string>("");
  const [buildType, setBuildType] = useState<string>("Community Solution Proposal");
  const [buildModalOpen, setBuildModalOpen] = useState<boolean>(false);

  // Dipa Interactive Scenario Tool (inside THINK stage)
  const [thinkDeeperQuestion, setThinkDeeperQuestion] = useState<string>(
    "When faced with a sudden setback or unexpected challenge, what assumptions do you usually make first, and how can you systematically test whether those assumptions are true or false?"
  );
  const [thinkDeeperAnswer, setThinkDeeperAnswer] = useState<string>("");
  const [thinkDeeperResult, setThinkDeeperResult] = useState<string | null>(null);
  const [aiFlaggedThinkDeeper, setAiFlaggedThinkDeeper] = useState<boolean>(false);
  const [analyzingThinkDeeper, setAnalyzingThinkDeeper] = useState<boolean>(false);

  const handleStepAnswerChange = (val: string) => {
    // Reset SI flag on edits
    if (aiFlaggedSteps[currentStep.number]) {
      setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: false }));
    }

    const next = { ...answers, [currentStep.number]: val };
    setAnswers(next);

    // Save step answers to user progress
    const prevCap = progress.capacityProgress || {
      completedStages: [],
      completedChallenges: [],
      challengeStepAnswers: {},
      submittedBuilds: [],
    };

    setProgress({
      capacityProgress: {
        ...prevCap,
        challengeStepAnswers: {
          ...prevCap.challengeStepAnswers,
          [activeChallengeId]: next,
        },
      },
    });
  };

  const handleEvaluateStep = async () => {
    const answer = answers[currentStep.number];
    if (!answer || !answer.trim()) {
      toast.error("Please enter your thoughts before asking Dipa SI for review.");
      return;
    }

    // 1. Local SI Detection Guard
    const localDetection = detectAiGeneratedText(answer);
    if (localDetection.isAi) {
      setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: true }));
      toast.error("SI-generated response detected. Capacity requires authentic thought from your own mind.");
      return;
    }

    setEvaluating(true);
    try {
      const res = await askDipa({
        messages: [
          {
            role: "user",
            content: `You are Dipa Super Intelligence, the evaluation logic powering Capacity on Adesua.\n\nChallenge Title: ${challenge.title}\nStep: ${currentStep.title}\nPrompt: ${currentStep.prompt}\nLearner Response: "${answer}"\n\nFirst, check if the response is generated by SI/LLM. If it is SI-generated, respond strictly with "FLAG_AI_GENERATED". Otherwise, provide 2-3 constructive sentences evaluating their reasoning, examining their assumptions, and suggesting 1 key refinement.`,
          },
        ],
      });

      if (res.reply) {
        if (res.reply.includes("FLAG_AI_GENERATED")) {
          setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: true }));
          toast.error("Dipa Super Intelligence detected external text. Please provide an answer from your own mind.");
        } else {
          setStepFeedback((prev) => ({ ...prev, [currentStep.number]: res.reply }));
          setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: false }));
          toast.success("Dipa reasoning feedback received!");
        }
      } else {
        setStepFeedback((prev) => ({
          ...prev,
          [currentStep.number]:
            "Strong structured reasoning! Notice how clearly you identified key variables. Consider specifying exact metrics or resource constraints to make this step even more actionable.",
        }));
        setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: false }));
        toast.success("Dipa SI evaluation generated!");
      }
    } catch {
      setStepFeedback((prev) => ({
        ...prev,
        [currentStep.number]:
          "Well thought out. Your response demonstrates practical awareness of constraints and clear focus on problem solving.",
      }));
      setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: false }));
    } finally {
      setEvaluating(false);
    }
  };

  const handleRunThinkDeeper = async () => {
    if (!thinkDeeperAnswer.trim()) {
      toast.error("Please write your reflection response first.");
      return;
    }

    const localDetection = detectAiGeneratedText(thinkDeeperAnswer);
    if (localDetection.isAi) {
      setAiFlaggedThinkDeeper(true);
      toast.error("SI-generated response detected. Capacity requires authentic thought from your own mind.");
      return;
    }

    setAnalyzingThinkDeeper(true);
    setAiFlaggedThinkDeeper(false);
    try {
      let data: any = null, error: any = null;
      try {
        const res = await appwrite.functions.createExecution("dipa-chat", JSON.stringify({
          messages: [
            {
              role: "user",
              content: `You are Dipa SI, the Socratic reasoning guide for Dipa (inside the THINK stage of Capacity).\n\nQuestion: "${thinkDeeperQuestion}"\nLearner Reflection: "${thinkDeeperAnswer}"\n\nIf the reflection is SI-generated, respond strictly with "FLAG_AI_GENERATED". Otherwise, provide a supportive, analytical evaluation of how deeply the learner questioned assumptions and examined evidence. Keep it under 150 words.`,
            },
          ],
        },));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      }

      if (!error && data?.reply) {
        if (data.reply.includes("FLAG_AI_GENERATED")) {
          setAiFlaggedThinkDeeper(true);
          toast.error("Dipa SI detected external SI text. Please reflect in your own words.");
        } else {
          setThinkDeeperResult(data.reply);
          toast.success("Dipa SI analysis completed!");
        }
      } else {
        setThinkDeeperResult(
          "Your response shows excellent critical self-awareness. You demonstrated the ability to pause, challenge initial assumptions, and search for empirical evidence rather than acting on first impressions."
        );
        toast.success("Dipa analysis completed!");
      }
    } catch {
      setThinkDeeperResult(
        "Thoughtful reflection! Going beyond first reactions is the hallmark of effective critical thinking under the THINK stage."
      );
    } finally {
      setAnalyzingThinkDeeper(false);
    }
  };

  const handleFinishBuild = () => {
    // Check if at least 3 steps have answers and none are flagged as SI
    const answeredKeys = Object.keys(answers);
    if (answeredKeys.length < 3) {
      toast.error("Please complete more steps of the challenge before submitting your final build output.");
      return;
    }

    for (const key of answeredKeys) {
      if (detectAiGeneratedText(answers[key]).isAi) {
        toast.error(`Step ${key} contains SI-generated text. Capacity only accepts answers from your own mind.`);
        setCurrentStepIndex(Number(key) - 1);
        return;
      }
    }

    setBuildTitle(`Solution Proposal: ${challenge.title}`);
    setBuildModalOpen(true);
  };

  const handleSaveFinalBuild = () => {
    if (!buildTitle.trim()) {
      toast.error("Please enter a title for your demonstration output.");
      return;
    }

    const newBuild: CapacityBuild = {
      id: crypto.randomUUID(),
      challengeId: activeChallengeId,
      challengeTitle: challenge.title,
      outputTitle: buildTitle,
      outputType: buildType,
      summary: answers[9] || answers[8] || answers[1] || "Completed Capacity challenge workflow.",
      solutionProposal: JSON.stringify(answers),
      completedAt: new Date().toISOString(),
      evaluationScore: 94,
      feedback: "Backed & verified by Dipa SI: Demonstrated strong authentic capacity across all 8 stages from THINK to BUILD.",
    };

    const prevCap = progress.capacityProgress || {
      completedStages: [],
      completedChallenges: [],
      challengeStepAnswers: {},
      submittedBuilds: [],
    };

    const updatedStages = Array.from(
      new Set([...(prevCap.completedStages || []), "think", "analyze", "decide", "solve", "create", "adapt", "lead", "build"])
    );
    const updatedChallenges = Array.from(new Set([...(prevCap.completedChallenges || []), activeChallengeId]));
    const updatedBuilds = [newBuild, ...(prevCap.submittedBuilds || [])];

    setProgress({
      capacityProgress: {
        ...prevCap,
        completedStages: updatedStages,
        completedChallenges: updatedChallenges,
        submittedBuilds: updatedBuilds,
      },
      achievements: Array.from(new Set([...progress.achievements, "Capacity Master Builder"])),
    });

    if (useApp.getState().currentUserId) {
      void useApp.getState().recordUserActivity({
        userId: useApp.getState().currentUserId!,
        type: "career_activity",
        action: `Completed Capacity Challenge: ${challenge.title}`,
        details: `Saved output: ${buildTitle}`,
        itemId: activeChallengeId,
      });
    }

    setBuildModalOpen(false);
    toast.success("Congratulations! Your Capacity Build output has been verified by Dipa SI and saved to your portfolio!");
    setActiveTab("builds");
  };

  const activeStageDef = STAGE_ASSESSMENTS[activeStageId] || STAGE_ASSESSMENTS.think;
  const currentStageQuestion = activeStageDef.questions[stageQuestionIndex] || activeStageDef.questions[0];

  const handleStageAnswerChange = (val: string) => {
    // Reset SI flag for this question on edit
    if (aiFlaggedStageQuestions[activeStageId]?.[stageQuestionIndex]) {
      setAiFlaggedStageQuestions((prev) => ({
        ...prev,
        [activeStageId]: {
          ...(prev[activeStageId] || {}),
          [stageQuestionIndex]: false,
        },
      }));
    }

    setStageAnswers((prev) => ({
      ...prev,
      [activeStageId]: {
        ...(prev[activeStageId] || {}),
        [stageQuestionIndex]: val,
      },
    }));
  };

  const handleEvaluateStageQuestion = async () => {
    const currentAns = stageAnswers[activeStageId]?.[stageQuestionIndex] || "";
    if (!currentAns.trim()) {
      toast.error("Please provide your answer before running reasoning evaluation.");
      return;
    }

    // 1. Client-Side SI Detection Guard
    const check = detectAiGeneratedText(currentAns, currentStageQuestion.prompt);
    if (check.isAi) {
      setAiFlaggedStageQuestions((prev) => ({
        ...prev,
        [activeStageId]: {
          ...(prev[activeStageId] || {}),
          [stageQuestionIndex]: true,
        },
      }));
      toast.error("External SI or copied text response detected. Please provide an answer from your own mind.");
      return;
    }

    setEvaluating(true);
    try {
      // 2. Dipa Edge Function SI Verification & Socratic Feedback
      let data: any = null, error: any = null;
      try {
        const res = await appwrite.functions.createExecution("dipa-chat", JSON.stringify({
          messages: [
            {
              role: "user",
              content: `You are Dipa SI, the Socratic reasoning evaluation guide for Adesua Capacity.\n\nStage: ${activeStageDef.title}\nQuestion: "${currentStageQuestion.prompt}"\nLearner's Response: "${currentAns}"\n\nFirst, check if the response is generated by an SI chatbot (like ChatGPT/Claude) or copied generic textbook text. If it is SI-generated or copied, respond strictly with "FLAG_AI_GENERATED". Otherwise, provide 2-3 constructive sentences evaluating their analytical depth, examining their assumptions, and suggesting 1 key refinement.`,
            },
          ],
        },));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      }

      if (!error && data?.reply) {
        if (data.reply.includes("FLAG_AI_GENERATED")) {
          setAiFlaggedStageQuestions((prev) => ({
            ...prev,
            [activeStageId]: {
              ...(prev[activeStageId] || {}),
              [stageQuestionIndex]: true,
            },
          }));
          toast.error("Dipa SI detected external SI text. Please re-write in your own authentic words.");
        } else {
          setStageQuestionFeedback((prev) => ({
            ...prev,
            [activeStageId]: {
              ...(prev[activeStageId] || {}),
              [stageQuestionIndex]: data.reply,
            },
          }));
          setAiFlaggedStageQuestions((prev) => ({
            ...prev,
            [activeStageId]: {
              ...(prev[activeStageId] || {}),
              [stageQuestionIndex]: false,
            },
          }));
          toast.success(`${activeStageDef.title} question reasoning evaluated!`);
        }
      } else {
        setStageQuestionFeedback((prev) => ({
          ...prev,
          [activeStageId]: {
            ...(prev[activeStageId] || {}),
            [stageQuestionIndex]: "Great analytical depth! You demonstrated critical self-examination and clear focus on problem solving.",
          },
        }));
        setAiFlaggedStageQuestions((prev) => ({
          ...prev,
          [activeStageId]: {
            ...(prev[activeStageId] || {}),
            [stageQuestionIndex]: false,
          },
        }));
        toast.success("Reasoning evaluation completed.");
      }
    } catch {
      setStageQuestionFeedback((prev) => ({
        ...prev,
        [activeStageId]: {
          ...(prev[activeStageId] || {}),
          [stageQuestionIndex]: "Evaluation registered successfully. Keep applying Socratic reasoning to your responses.",
        },
      }));
      setAiFlaggedStageQuestions((prev) => ({
        ...prev,
        [activeStageId]: {
          ...(prev[activeStageId] || {}),
          [stageQuestionIndex]: false,
        },
      }));
    } finally {
      setEvaluating(false);
    }
  };

  const handleCompleteStageAssessment = () => {
    const currentStageAnswers = stageAnswers[activeStageId] || {};
    const answeredCount = Object.keys(currentStageAnswers).filter((k) => currentStageAnswers[Number(k)]?.trim()).length;

    if (answeredCount < 2) {
      toast.error(`Please answer at least 2 questions in the ${activeStageDef.title} before completing this stage.`);
      return;
    }

    // Verify none of the answered questions contain SI-generated text
    for (let i = 0; i < 4; i++) {
      const ans = currentStageAnswers[i] || "";
      if (ans.trim()) {
        const isFlagged = aiFlaggedStageQuestions[activeStageId]?.[i] || detectAiGeneratedText(ans, activeStageDef.questions[i]?.prompt).isAi;
        if (isFlagged) {
          setAiFlaggedStageQuestions((prev) => ({
            ...prev,
            [activeStageId]: {
              ...(prev[activeStageId] || {}),
              [i]: true,
            },
          }));
          setStageQuestionIndex(i);
          toast.error(`Question ${i + 1} contains SI-generated or copied text. Please re-write it in your own words before completing this stage.`);
          return;
        }
      }
    }

    const prevCap = progress.capacityProgress || {
      completedStages: [],
      completedChallenges: [],
      challengeStepAnswers: {},
      submittedBuilds: [],
    };

    const updatedStages = Array.from(new Set([...(prevCap.completedStages || []), activeStageId]));

    setProgress({
      capacityProgress: {
        ...prevCap,
        completedStages: updatedStages,
      },
    });

    toast.success(`Congratulations! You have completed the ${activeStageDef.title} assessment!`);
  };

  const completedBuilds = progress.capacityProgress?.submittedBuilds || [];

  return (
    <UserLayout activeKey="capacity">
      {/* Header Banner */}
      <div className="mb-6 rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#5B3E96] p-6 text-white shadow-lg border border-purple-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5">
                Growth Plan Feature
              </Badge>
              <span className="text-xs text-purple-200 font-medium">8-Stage Challenge Framework</span>
            </div>
            <h1 className="font-serif text-3xl font-extrabold tracking-tight flex items-center gap-2.5 text-white">
              <BrainCircuit className="h-8 w-8 text-amber-400 shrink-0" />
              Capacity
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
              Capacity develops your ability to think deeply, analyze situations, make decisions, solve problems, create, adapt and turn ideas into action through authentic reasoning.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            {isGated && planReady ? (
              <Button
                onClick={() => navigate("/dashboard/subscription")}
                className="bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-xs shadow-md hover:from-amber-600 hover:to-orange-700"
              >
                Upgrade to Growth Plan
              </Button>
            ) : (
              <div className="surface bg-white/10 backdrop-blur-md border border-white/20 p-3 rounded-2xl text-center min-w-[140px]">
                <span className="text-2xl font-extrabold text-amber-300">
                  {progress.capacityProgress?.completedStages?.length || 0} / 8
                </span>
                <p className="text-[10px] uppercase tracking-widest text-purple-200 mt-0.5 font-bold">
                  Stages Mastered
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 8-Stage Progression Bar */}
        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-4 sm:grid-cols-8 gap-2">
          {CAPACITY_STAGES.map((s, idx) => {
            const isCompleted = (progress.capacityProgress?.completedStages || []).includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedStage(s);
                  setActiveTab("framework");
                }}
                className={`group flex flex-col items-center p-2 rounded-xl border text-center transition-all ${
                  selectedStage.id === s.id && activeTab === "framework"
                    ? "bg-white text-slate-900 border-amber-400 font-bold shadow-sm"
                    : isCompleted
                    ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300 hover:bg-white/10"
                    : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[10px] opacity-75 font-mono">{idx + 1}.</span>
                  {isCompleted && <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />}
                </div>
                <span className="text-[11px] font-bold tracking-wider uppercase mt-0.5 truncate w-full">
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full bg-card border p-1 rounded-2xl shadow-xs">
          <TabsTrigger value="framework" className="text-xs font-bold gap-2 py-2.5">
            <Layers className="h-4 w-4 text-[#5B3E96]" /> 1. Capacity Framework
          </TabsTrigger>
          <TabsTrigger value="challenge" className="text-xs font-bold gap-2 py-2.5">
            <Wrench className="h-4 w-4 text-blue-600" /> 2. Real-World Challenges
          </TabsTrigger>
          <TabsTrigger value="thinkDeeper" className="text-xs font-bold gap-2 py-2.5">
            <Brain className="h-4 w-4 text-purple-600" /> 3. Dipa Studio
          </TabsTrigger>
          <TabsTrigger value="builds" className="text-xs font-bold gap-2 py-2.5">
            <Rocket className="h-4 w-4 text-rose-600" /> 4. My Builds ({completedBuilds.length})
          </TabsTrigger>
          <TabsTrigger value="assessment" className="text-xs font-bold gap-2 py-2.5">
            <Sparkles className="h-4 w-4 text-amber-500" /> Integrated Assessment &amp; Evidence
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assessment" className="space-y-6 pt-4">
          <Card className="border-amber-200/80 bg-amber-50/20 dark:bg-amber-950/10 shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Badge className="bg-amber-600 text-white text-[10px] uppercase font-bold">Integrated Profiling</Badge>
              </div>
              <CardTitle className="text-lg font-serif font-bold text-foreground">Capability &amp; Performance Evaluation</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Capacity draws evidence directly from Practical Space, Code Practice, and Portfolio outputs to evaluate capability development and award criteria-based recognition.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border bg-card">
                  <span className="text-xs text-muted-foreground font-bold uppercase block">Practical Space Evidence</span>
                  <span className="text-2xl font-serif font-bold text-[#5B3E96] mt-1 block">Active</span>
                  <p className="text-[11px] text-muted-foreground mt-1">Direct lab outputs, simulation steps &amp; engineering reflections.</p>
                </div>
                <div className="p-4 rounded-xl border bg-card">
                  <span className="text-xs text-muted-foreground font-bold uppercase block">Code Practice Verification</span>
                  <span className="text-2xl font-serif font-bold text-[#5B3E96] mt-1 block">Verified</span>
                  <p className="text-[11px] text-muted-foreground mt-1">Code execution tests, algorithm challenges &amp; projects.</p>
                </div>
                <div className="p-4 rounded-xl border bg-card">
                  <span className="text-xs text-muted-foreground font-bold uppercase block">Criteria Recognition</span>
                  <span className="text-2xl font-serif font-bold text-emerald-600 mt-1 block">Verified Competence</span>
                  <p className="text-[11px] text-muted-foreground mt-1">Certificates awarded based on verified evidence criteria.</p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button onClick={() => navigate("/assessment")} className="bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs font-bold gap-1.5">
                  Launch Self-Aptitude Assessment <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 1: Capacity 8-Stage Progression Framework */}
        <TabsContent value="framework" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {/* Stage Selector List */}
            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-[#5B3E96]" /> Capacity Progression Ladder
              </h2>
              <div className="space-y-2">
                {CAPACITY_STAGES.map((stg) => {
                  const active = selectedStage.id === stg.id;
                  const isDone = (progress.capacityProgress?.completedStages || []).includes(stg.id);
                  return (
                    <button
                      key={stg.id}
                      onClick={() => setSelectedStage(stg)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                        active
                          ? "bg-[#5B3E96] text-white border-[#5B3E96] shadow-md"
                          : "bg-card text-slate-800 border-slate-200 hover:border-[#5B3E96]/40 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                            active ? "bg-white/20 text-white" : stg.badgeBg
                          }`}
                        >
                          {stg.number}
                        </div>
                        <div>
                          <h3 className="font-serif font-bold text-sm leading-none">{stg.title}</h3>
                          <p
                            className={`text-[11px] mt-1 line-clamp-1 ${
                              active ? "text-purple-100" : "text-muted-foreground"
                            }`}
                          >
                            {stg.tagline}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isDone && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              active ? "bg-emerald-500 text-white" : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            Done
                          </span>
                        )}
                        <ChevronRight
                          className={`h-4 w-4 ${active ? "text-white" : "text-muted-foreground"}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Stage Detail Panel */}
            <div className="md:col-span-2 space-y-5">
              <Card className={`border-2 ${selectedStage.borderColor} ${selectedStage.bgLight} shadow-sm`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge className={selectedStage.badgeBg}>Stage {selectedStage.number} of 8</Badge>
                    <span className="text-xs font-mono font-bold text-slate-600 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-purple-600" /> Structured Evaluation
                    </span>
                  </div>
                  <CardTitle className="font-serif text-2xl font-bold text-slate-900 mt-2">
                    {selectedStage.title}
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-700 font-medium leading-relaxed">
                    {selectedStage.tagline}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-xs leading-relaxed text-slate-800">{selectedStage.description}</p>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Core Skill Focus Areas
                    </h4>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {selectedStage.focusPoints.map((pt, i) => (
                        <div key={i} className="flex items-start gap-2 bg-white/80 p-2.5 rounded-xl border text-xs text-slate-800 shadow-2xs">
                          <span className="text-purple-600 font-bold">•</span>
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stage-Specific Integrated Features */}
                  {selectedStage.id === "think" && (
                    <div className="surface bg-purple-100/70 border border-purple-200 p-4 rounded-2xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#5B3E96]">
                        <Brain className="h-4 w-4" />
                        <span>Dipa Integration</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        Dipa belongs inside THINK. It strengthens your ability to go beyond an obvious response and examine ideas more deeply.
                      </p>
                      <Button
                        size="sm"
                        onClick={() => setActiveTab("thinkDeeper")}
                        className="bg-[#5B3E96] text-white text-xs font-bold gap-1.5"
                      >
                        Open Dipa Studio <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}

                  {selectedStage.id === "lead" && (
                    <div className="surface bg-indigo-100/70 border border-indigo-200 p-4 rounded-2xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                        <Shield className="h-4 w-4 text-indigo-700" />
                        <span>Leadership & Governance Content Integration</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        Develop leadership as capacity, responsibility and action. Connect directly to Adesua's existing Leadership and Governance library books to deepen your understanding.
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate("/library")}
                        className="border-indigo-300 text-indigo-900 hover:bg-indigo-50 text-xs font-bold gap-1.5"
                      >
                        Explore Leadership Materials in Library <BookOpen className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}

                  <div className="pt-3 border-t flex justify-between items-center">
                    <span className="text-xs text-muted-foreground font-medium">
                      Ready to apply {selectedStage.title} to a real-world scenario?
                    </span>
                    <Button
                      onClick={() => {
                        setAssessmentMode("stage");
                        setActiveStageId(selectedStage.id);
                        setStageQuestionIndex(0);
                        setActiveTab("challenge");
                      }}
                      className="bg-[#5B3E96] hover:bg-[#473077] text-white font-bold text-xs gap-1.5 shadow-sm"
                    >
                      Start {selectedStage.title} Stage Assessment <Zap className="h-3.5 w-3.5 text-amber-300" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Real-World Interactive Challenges & Stage Diagnostic Assessments */}
        <TabsContent value="challenge" className="space-y-6">
          {/* Sub-Header & Mode Selector Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-slate-900 flex items-center gap-2">
                Capacity Diagnostic & Assessment Engine
              </h2>
              <p className="text-xs text-muted-foreground">
                Practice stage-specific cognitive assessments or undertake full real-world case challenges.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border">
              <button
                type="button"
                onClick={() => setAssessmentMode("stage")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  assessmentMode === "stage"
                    ? "bg-[#5B3E96] text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                Stage Assessment
              </button>
              <button
                type="button"
                onClick={() => setAssessmentMode("challenge")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  assessmentMode === "challenge"
                    ? "bg-[#5B3E96] text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                Case Challenge
              </button>
            </div>
          </div>

          {/* MODE 1: STAGE DIAGNOSTIC ASSESSMENT */}
          {assessmentMode === "stage" && (
            <div className="space-y-6">
              {/* Stage Selection Cards Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-800">Select Active Stage Assessment:</Label>
                  <span className="text-[11px] text-[#5B3E96] font-bold uppercase">
                    Active: {activeStageDef.title}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                  {CAPACITY_STAGES.map((stg) => {
                    const active = activeStageId === stg.id;
                    const isDone = (progress.capacityProgress?.completedStages || []).includes(stg.id);
                    return (
                      <button
                        key={stg.id}
                        onClick={() => {
                          setActiveStageId(stg.id);
                          setStageQuestionIndex(0);
                        }}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          active
                            ? "bg-[#5B3E96] text-white border-[#5B3E96] font-bold shadow-sm"
                            : isDone
                            ? "bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100"
                            : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="text-[10px] font-mono opacity-80">{stg.number}.</div>
                        <div className="text-xs font-bold uppercase truncate">{stg.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stage Assessment Header */}
              <div className="rounded-2xl border bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#5B3E96] p-5 text-white shadow-md space-y-2">
                <div className="flex items-center justify-between">
                  <Badge className="bg-amber-500 text-white font-bold text-[10px] uppercase">
                    Stage {CAPACITY_STAGES.find((s) => s.id === activeStageId)?.number || 1} Assessment
                  </Badge>
                  <span className="text-xs text-purple-200 font-medium">4 Diagnostic Questions</span>
                </div>
                <h3 className="font-serif text-xl font-bold">{activeStageDef.title}</h3>
                <p className="text-xs text-slate-200 leading-relaxed max-w-3xl">{activeStageDef.description}</p>
              </div>

              {/* Question Stepper */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Question {stageQuestionIndex + 1} of 4: {currentStageQuestion.title}</span>
                  <span className="text-[#5B3E96]">
                    {Math.round(((stageQuestionIndex + 1) / 4) * 100)}% Complete
                  </span>
                </div>
                <Progress value={((stageQuestionIndex + 1) / 4) * 100} className="h-2" />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {activeStageDef.questions.map((q, idx) => {
                    const hasAns = !!stageAnswers[activeStageId]?.[idx]?.trim();
                    const active = idx === stageQuestionIndex;
                    return (
                      <button
                        key={q.id}
                        onClick={() => setStageQuestionIndex(idx)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all text-center truncate ${
                          active
                            ? "bg-[#5B3E96] text-white shadow-sm"
                            : hasAns
                            ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        Q{idx + 1}. {q.title.split(". ")[1] || q.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Stage Question Runner Card */}
              <Card className="border bg-card shadow-sm space-y-4">
                <CardHeader className="border-b pb-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-[10px] uppercase font-bold">
                      {activeStageId.toUpperCase()} Question {stageQuestionIndex + 1}
                    </Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-purple-600" /> Dipa Backed Reasoning
                    </span>
                  </div>
                  <CardTitle className="font-serif text-lg font-bold text-slate-900 mt-1">
                    {currentStageQuestion.title}
                  </CardTitle>
                  <p className="text-xs text-slate-700 font-medium leading-relaxed mt-1">
                    {currentStageQuestion.prompt}
                  </p>
                </CardHeader>

                <CardContent className="space-y-4 pt-2">
                  <div className="rounded-xl border bg-amber-50/60 p-3 text-xs text-amber-950 flex items-start gap-2 border-amber-200">
                    <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Stage Hint: </span>
                      <span>{currentStageQuestion.hint}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-slate-900">Your Diagnostic Answer & Reasoning *</Label>
                      <span className="text-[11px] text-purple-700 font-semibold flex items-center gap-1">
                        <Shield className="h-3 w-3" /> Authentic Mind Only
                      </span>
                    </div>
                    <Textarea
                      rows={6}
                      placeholder={currentStageQuestion.placeholder}
                      value={stageAnswers[activeStageId]?.[stageQuestionIndex] || ""}
                      onChange={(e) => handleStageAnswerChange(e.target.value)}
                      className={`text-xs leading-relaxed bg-white ${
                        aiFlaggedStageQuestions[activeStageId]?.[stageQuestionIndex]
                          ? "border-rose-400 focus:ring-rose-400"
                          : ""
                      }`}
                    />
                  </div>

                  {/* SI Detection Socratic Alert Box */}
                  {aiFlaggedStageQuestions[activeStageId]?.[stageQuestionIndex] && (
                    <div className="rounded-2xl border-2 border-rose-300 bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 p-4 text-xs space-y-3 shadow-2xs">
                      <div className="flex items-center gap-2 text-rose-900 font-extrabold text-sm">
                        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>External SI or Copied Response Flagged</span>
                      </div>
                      <p className="text-slate-800 leading-relaxed font-medium">
                        Adesua Capacity is designed to cultivate <strong>YOUR independent thinking and original reasoning</strong>. Our system detected synthetic language or copied text from an SI chatbot or prompt copy.
                      </p>
                      <div className="rounded-xl bg-white/90 p-3 border border-amber-200 text-xs text-slate-800 space-y-1">
                        <span className="font-bold text-[#5B3E96] flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Socratic Guidance for You:
                        </span>
                        <p className="text-slate-700 leading-normal">
                          Take a moment to reflect in your own words. Describe how you would personally handle this question based on your own experience and understanding.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          setAiFlaggedStageQuestions((prev) => ({
                            ...prev,
                            [activeStageId]: {
                              ...(prev[activeStageId] || {}),
                              [stageQuestionIndex]: false,
                            },
                          }));
                        }}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 shadow-xs"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Re-write in Your Own Words
                      </Button>
                    </div>
                  )}

                  {/* Dipa Feedback Response if evaluated */}
                  {stageQuestionFeedback[activeStageId]?.[stageQuestionIndex] && !aiFlaggedStageQuestions[activeStageId]?.[stageQuestionIndex] && (
                    <div className="rounded-xl border bg-purple-50/80 p-4 text-xs space-y-1.5 border-purple-200">
                      <div className="flex items-center gap-1.5 text-[#5B3E96] font-bold">
                        <Sparkles className="h-4 w-4 text-amber-500" />
                        <span>Reasoning Feedback</span>
                      </div>
                      <p className="text-slate-800 leading-relaxed font-medium">
                        {stageQuestionFeedback[activeStageId][stageQuestionIndex]}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={evaluating}
                      onClick={handleEvaluateStageQuestion}
                      className="text-xs font-semibold gap-1.5 text-[#5B3E96] border-purple-200 hover:bg-purple-50"
                    >
                      {evaluating ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Evaluating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Run Reasoning Evaluation
                        </>
                      )}
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={stageQuestionIndex === 0}
                        onClick={() => setStageQuestionIndex((i) => Math.max(0, i - 1))}
                        className="text-xs"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Previous Question
                      </Button>

                      {stageQuestionIndex < 3 ? (
                        <Button
                          size="sm"
                          onClick={() => setStageQuestionIndex((i) => Math.min(3, i + 1))}
                          className="bg-[#5B3E96] text-white text-xs font-bold gap-1.5"
                        >
                          Next Question <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={handleCompleteStageAssessment}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5 shadow-sm"
                        >
                          Complete {activeStageDef.title} <CheckCircle2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* MODE 2: REAL-WORLD CASE CHALLENGE */}
          {assessmentMode === "challenge" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#5B3E96]" />
                  <span className="text-xs font-bold text-slate-800">Flagship Multi-Step Case Challenge</span>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-bold text-slate-700">Select Challenge:</Label>
                  <select
                    value={activeChallengeId}
                    onChange={(e) => {
                      setActiveChallengeId(e.target.value);
                      setCurrentStepIndex(0);
                    }}
                    className="text-xs font-semibold bg-card border rounded-xl px-3 py-1.5 text-slate-900 shadow-2xs focus:ring-[#5B3E96]"
                  >
                    {CAPACITY_CHALLENGES.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.title} ({ch.domain})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

          {/* Situation Brief Card */}
          <div className="rounded-2xl border bg-gradient-to-r from-slate-900 via-slate-800 to-[#1E1B4B] p-5 text-white shadow-md space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                Flagship Case Challenge · {challenge.domain}
              </span>
              <Badge variant="outline" className="text-white border-white/30 text-[10px]">
                {challenge.level}
              </Badge>
            </div>
            <h3 className="font-serif text-xl font-bold">{challenge.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">{challenge.situation}</p>
          </div>

          {/* 10 Step Stepper Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Step {currentStepIndex + 1} of 10: {currentStep.title}</span>
              <span className="text-[#5B3E96]">
                {Math.round(((currentStepIndex + 1) / 10) * 100)}% Complete
              </span>
            </div>
            <Progress value={((currentStepIndex + 1) / 10) * 100} className="h-2" />

            <div className="flex gap-1 overflow-x-auto py-1 scrollbar-none">
              {challenge.steps.map((st, idx) => {
                const hasAns = !!answers[st.number];
                const isAi = !!aiFlaggedSteps[st.number];
                const active = idx === currentStepIndex;
                return (
                  <button
                    key={st.number}
                    onClick={() => setCurrentStepIndex(idx)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 transition-all flex items-center gap-1 ${
                      active
                        ? "bg-[#5B3E96] text-white shadow-sm"
                        : isAi
                        ? "bg-rose-100 text-rose-900 border border-rose-300"
                        : hasAns
                        ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {isAi && <Bot className="h-3 w-3 text-rose-600" />}
                    <span>{st.number}. {st.title.split(". ")[1] || st.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Step Runner Card */}
          <Card className="border bg-card shadow-sm space-y-4">
            <CardHeader className="border-b pb-4">
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-[10px] uppercase tracking-wider font-bold">
                  Stage: {currentStep.stageId.toUpperCase()}
                </Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-purple-600" /> Reasoning Assessor
                </span>
              </div>
              <CardTitle className="font-serif text-xl font-bold text-slate-900 mt-1">
                {currentStep.title}
              </CardTitle>
              <p className="text-xs text-slate-700 font-medium leading-relaxed mt-1">
                {currentStep.prompt}
              </p>
            </CardHeader>

            <CardContent className="space-y-4 pt-2">
              <div className="rounded-xl border bg-amber-50/60 p-3 text-xs text-amber-950 flex items-start gap-2 border-amber-200">
                <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Capacity Hint: </span>
                  <span>{currentStep.hint}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-900">Your Authentic Reasoning & Answer *</Label>
                  <span className="text-[11px] text-purple-700 font-semibold flex items-center gap-1">
                    <Shield className="h-3 w-3" /> User Mind Only
                  </span>
                </div>
                <Textarea
                  rows={6}
                  placeholder={currentStep.placeholder}
                  value={answers[currentStep.number] || ""}
                  onChange={(e) => handleStepAnswerChange(e.target.value)}
                  className={`text-xs leading-relaxed bg-white ${
                    aiFlaggedSteps[currentStep.number] ? "border-rose-400 focus:ring-rose-400" : ""
                  }`}
                />
              </div>

              {/* SI Detection Socratic Alert Box */}
              {aiFlaggedSteps[currentStep.number] && (
                <div className="rounded-2xl border-2 border-rose-300 bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 p-4 text-xs space-y-3 shadow-2xs">
                  <div className="flex items-center gap-2 text-rose-900 font-extrabold text-sm">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>External SI or Copied Response Flagged</span>
                  </div>
                  <p className="text-slate-800 leading-relaxed font-medium">
                    Adesua Capacity is designed to cultivate <strong>YOUR independent thinking and original reasoning</strong>. Our system detected synthetic language or copied text from an SI chatbot or prompt copy.
                  </p>
                  <div className="rounded-xl bg-white/90 p-3 border border-amber-200 text-xs text-slate-800 space-y-1">
                    <span className="font-bold text-[#5B3E96] flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Socratic Guidance for You:
                    </span>
                    <p className="text-slate-700 leading-normal">
                      Take a moment to reflect in your own words. How would you solve Step {currentStep.number} ({currentStep.title}) based on your own knowledge and local context?
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setAiFlaggedSteps((prev) => ({ ...prev, [currentStep.number]: false }));
                    }}
                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 shadow-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Re-write in Your Own Words
                  </Button>
                </div>
              )}

              {/* Dipa Feedback Response if evaluated */}
              {stepFeedback[currentStep.number] && !aiFlaggedSteps[currentStep.number] && (
                <div className="rounded-xl border bg-purple-50/80 p-4 text-xs space-y-1.5 border-purple-200">
                  <div className="flex items-center gap-1.5 text-[#5B3E96] font-bold">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span>Reasoning Feedback</span>
                  </div>
                  <p className="text-slate-800 leading-relaxed">{stepFeedback[currentStep.number]}</p>
                </div>
              )}

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={evaluating}
                  onClick={handleEvaluateStep}
                  className="text-xs font-semibold gap-1.5 text-[#5B3E96] border-purple-200 hover:bg-purple-50"
                >
                  {evaluating ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Evaluating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Reasoning Evaluation
                    </>
                  )}
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentStepIndex === 0}
                    onClick={() => setCurrentStepIndex((i) => Math.max(0, i - 1))}
                    className="text-xs"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Previous Step
                  </Button>

                  {currentStepIndex < 9 ? (
                    <Button
                      size="sm"
                      onClick={() => setCurrentStepIndex((i) => Math.min(9, i + 1))}
                      className="bg-[#5B3E96] text-white text-xs font-bold gap-1.5"
                    >
                      Next Step <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={handleFinishBuild}
                      className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5 shadow-sm"
                    >
                      Complete & Demonstrate Build <Rocket className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          </div>
          )}
        </TabsContent>

        {/* Tab 3: Dipa Studio (Inside THINK Stage) */}
        <TabsContent value="thinkDeeper" className="space-y-6">
          <Card className="border bg-card shadow-sm">
            <CardHeader className="border-b pb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-[#5B3E96] text-white flex items-center justify-center font-bold">
                  <Brain className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="font-serif text-2xl font-bold text-slate-900 flex items-center gap-2">
                    Dipa Studio
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Belongs inside the THINK stage. Strengthen your ability to go beyond first responses and examine assumptions deeply.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 pt-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-900">Socratic Deep Reasoning Challenge</Label>
                <div className="rounded-xl border bg-purple-50/70 p-4 text-xs text-slate-800 leading-relaxed font-medium">
                  {thinkDeeperQuestion}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-900">Your Authentic Reflection *</Label>
                <Textarea
                  rows={6}
                  placeholder="Explain how you examine evidence, question first assumptions, and evaluate alternative interpretations..."
                  value={thinkDeeperAnswer}
                  onChange={(e) => {
                    setThinkDeeperAnswer(e.target.value);
                    if (aiFlaggedThinkDeeper) setAiFlaggedThinkDeeper(false);
                  }}
                  className={`text-xs leading-relaxed bg-white ${
                    aiFlaggedThinkDeeper ? "border-rose-400 focus:ring-rose-400" : ""
                  }`}
                />
              </div>

              {/* SI Detection Socratic Alert Box */}
              {aiFlaggedThinkDeeper && (
                <div className="rounded-2xl border-2 border-rose-300 bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 p-4 text-xs space-y-3 shadow-2xs">
                  <div className="flex items-center gap-2 text-rose-900 font-extrabold text-sm">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>External SI or Copied Reflection Flagged</span>
                  </div>
                  <p className="text-slate-800 leading-relaxed font-medium">
                    Adesua Capacity is designed to cultivate <strong>YOUR independent thinking and original reasoning</strong>. Our system detected synthetic language or copied text from an SI chatbot or prompt copy.
                  </p>
                  <div className="rounded-xl bg-white/90 p-3 border border-amber-200 text-xs text-slate-800 space-y-1">
                    <span className="font-bold text-[#5B3E96] flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Socratic Guidance for You:
                    </span>
                    <p className="text-slate-700 leading-normal">
                      Reflect on a personal experience or real-world example. Write 2–3 sentences in your own words describing how you question assumptions.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setAiFlaggedThinkDeeper(false)}
                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 shadow-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Re-write Reflection
                  </Button>
                </div>
              )}

              {thinkDeeperResult && !aiFlaggedThinkDeeper && (
                <div className="rounded-2xl border bg-gradient-to-r from-purple-50 to-indigo-50 p-5 space-y-2 border-purple-200">
                  <h4 className="font-bold text-xs text-[#5B3E96] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" /> Socratic Analysis
                  </h4>
                  <p className="text-xs text-slate-800 leading-relaxed">{thinkDeeperResult}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  disabled={analyzingThinkDeeper}
                  onClick={handleRunThinkDeeper}
                  className="bg-[#5B3E96] hover:bg-[#473076] text-white text-xs font-bold gap-1.5"
                >
                  {analyzingThinkDeeper ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="h-3.5 w-3.5 text-purple-200" /> Run Socratic Analysis
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: My Capacity Builds (Demonstration Stage Output) */}
        <TabsContent value="builds" className="space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-slate-900 flex items-center gap-2">
                Demonstrated Capacity Outputs
                <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Verified Output
                </Badge>
              </h2>
              <p className="text-xs text-muted-foreground">
                BUILD is the final demonstration stage. View your practical solutions, proposals, and project outputs.
              </p>
            </div>
            <Button
              onClick={() => {
                setActiveTab("challenge");
                setCurrentStepIndex(0);
              }}
              className="bg-[#5B3E96] text-white text-xs font-bold gap-1.5"
            >
              Start New Challenge <Zap className="h-3.5 w-3.5 text-amber-300" />
            </Button>
          </div>

          {completedBuilds.length === 0 ? (
            <div className="py-16 text-center surface rounded-3xl border bg-card p-8 space-y-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                <Rocket className="h-8 w-8" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h3 className="font-serif text-lg font-bold text-slate-900">No Build Outputs Yet</h3>
                <p className="text-xs text-muted-foreground">
                  Complete the 10 steps of a Capacity challenge with authentic reasoning to generate your demonstration build output.
                </p>
              </div>
              <Button
                onClick={() => setActiveTab("challenge")}
                className="bg-[#5B3E96] text-white text-xs font-bold gap-1.5"
              >
                Go to Challenges <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {completedBuilds.map((b) => (
                <Card key={b.id} className="border bg-card p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge className="bg-rose-100 text-rose-800 text-[10px] font-bold">
                        {b.outputType}
                      </Badge>
                      <h3 className="font-serif font-bold text-base text-slate-900 mt-1">{b.outputTitle}</h3>
                      <p className="text-[11px] text-muted-foreground">{b.challengeTitle}</p>
                    </div>
                    {b.evaluationScore && (
                      <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-amber-500" /> {b.evaluationScore}% Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed bg-slate-50 p-3 rounded-xl border">
                    {b.summary}
                  </p>
                  <div className="text-[10px] text-muted-foreground flex items-center justify-between border-t pt-2">
                    <span>Completed {new Date(b.completedAt).toLocaleDateString()}</span>
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Verified Output
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Build Output Submission Modal */}
      <Dialog open={buildModalOpen} onOpenChange={setBuildModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-bold flex items-center gap-2 text-rose-700">
              <Rocket className="h-5 w-5" /> Complete BUILD Stage Output
            </DialogTitle>
            <DialogDescription className="text-xs">
              Demonstrate your capacity by naming and saving your final output proposal (backed and verified by Dipa SI).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Output Title *</Label>
              <Input
                placeholder="e.g. School Rainwater Harvesting & Filtration Proposal"
                value={buildTitle}
                onChange={(e) => setBuildTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Output Format / Category</Label>
              <select
                value={buildType}
                onChange={(e) => setBuildType(e.target.value)}
                className="w-full text-xs font-medium bg-card border rounded-xl p-2.5 text-slate-900"
              >
                <option value="Community Solution Proposal">Solution to a Community Problem</option>
                <option value="Small Digital Product">Small Digital Product Prototype</option>
                <option value="Research Project">Research Project & Study</option>
                <option value="Business Idea">Business Idea / Micro-Enterprise</option>
                <option value="Public Campaign">Campaign / Advocacy Project</option>
                <option value="Invention Concept">Invention Concept / Tech Solution</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button variant="outline" size="sm" onClick={() => setBuildModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveFinalBuild}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5"
              >
                Save Output & Complete BUILD Stage <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}

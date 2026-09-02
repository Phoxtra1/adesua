import { CODE_PRACTICE_CATALOG, type PracticeLesson, type Technology } from "./codePracticeData";

/**
 * Adesua Code Camp — a bootcamp-style curriculum layer that sits on top of the
 * existing Code Practice lessons. It never replaces lesson content; it sequences
 * it into guided stages so a complete beginner starts from orientation
 * (what code is, how to set up, how to read syntax) before touching an editor.
 */

export interface PrimerCard {
  title: string;
  body: string;
  keyPoints: string[];
}

export interface CampStage {
  id: string;
  index: number;
  title: string;
  goal: string;
  outcomes: string[];
  /** Lesson ids drawn from CODE_PRACTICE_CATALOG. Empty for the orientation stage. */
  lessonIds: string[];
  kind: "orientation" | "practice" | "capstone";
  estimatedHours: number;
}

export interface CampTrack {
  techId: string;
  techName: string;
  tagline: string;
  level: "Absolute Beginner" | "Beginner to Intermediate";
  estimatedHours: number;
  prerequisites: string;
  primer: PrimerCard[];
  stages: CampStage[];
  certificateTitle: string;
}

type PrimerMap = Record<string, { tagline: string; prerequisites: string; primer: PrimerCard[] }>;

const SHARED_THINKING: PrimerCard = {
  title: "How Programs Actually Think",
  body:
    "Every program, in every language, is built from the same five ideas: store a value (variables), decide between paths (conditions), repeat work (loops), package reusable steps (functions), and group related data (lists/objects). Learn these five once and every new language becomes a matter of new spelling, not new thinking.",
  keyPoints: [
    "Read code top to bottom — the computer does exactly that.",
    "A bug is normally a wrong assumption, not a broken computer.",
    "Type every example by hand; copying teaches nothing.",
  ],
};

const SHARED_WORKFLOW: PrimerCard = {
  title: "Your Adesua Workspace",
  body:
    "You do not need to install anything. Each lesson opens a three-panel workspace: Learn (the explanation), Code (your editor) and Result (what the computer produced). Run early, run often — small experiments beat long guesses.",
  keyPoints: [
    "Learn panel → read and study the worked example.",
    "Code panel → edit the starter code, then press Run Code.",
    "Result panel → compare the real output with what you expected.",
    "Finish each lesson with the Challenge to mark it complete.",
  ],
};

const PRIMERS: PrimerMap = {
  python: {
    tagline: "From your very first print() to writing real automation logic.",
    prerequisites: "None. If you can type and read English, you can start today.",
    primer: [
      {
        title: "What Python Is and Why It Matters",
        body:
          "Python is a high-level language designed to read almost like English. It powers data analysis, artificial intelligence, web backends, and automation scripts used by banks, hospitals, and research labs.",
        keyPoints: [
          "Indentation (spaces at the start of a line) is part of the grammar.",
          "No semicolons and no type declarations needed.",
          "Files end in .py and run top to bottom.",
        ],
      },
      {
        title: "Reading Python Syntax",
        body:
          "print(\"Hello\") calls the print function and passes it the text \"Hello\". Anything after # is a comment for humans. Blocks (if, for, def) end with a colon and are indented by four spaces.",
        keyPoints: ["Text lives in quotes", "Blocks open with : and indent", "# marks a comment"],
      },
    ],
  },
  javascript: {
    tagline: "The language of the web — make pages think, react and calculate.",
    prerequisites: "None, though a look at the HTML track first helps you see where JS runs.",
    primer: [
      {
        title: "What JavaScript Runs On",
        body:
          "JavaScript executes inside every browser on earth, and on servers through Node.js. It is the only language browsers understand natively, which is why every interactive website uses it.",
        keyPoints: ["Runs in the browser and on servers", "Declare values with let and const", "Statements often end with ;"],
      },
      {
        title: "Reading JavaScript Syntax",
        body:
          "console.log(\"Hi\") prints to the console. Curly braces { } group a block, and functions are values you can pass around. // starts a comment.",
        keyPoints: ["{ } groups a block", "const cannot be reassigned", "console.log is your main debugging tool"],
      },
    ],
  },
  typescript: {
    tagline: "JavaScript with a safety net — catch mistakes before your users do.",
    prerequisites: "Complete the JavaScript track first; TypeScript is JavaScript plus types.",
    primer: [
      {
        title: "Why Types Exist",
        body:
          "A type describes what kind of value a variable may hold. TypeScript checks those promises before the program runs, so a whole class of production bugs simply never ships.",
        keyPoints: ["name: string declares a type", "interfaces describe object shapes", "Compiles down to plain JavaScript"],
      },
    ],
  },
  java: {
    tagline: "The enterprise workhorse behind banking, Android and large systems.",
    prerequisites: "None, but expect stricter rules than Python.",
    primer: [
      {
        title: "Structure Before Statements",
        body:
          "In Java everything lives inside a class, and execution starts in the main method. The compiler checks types and structure before anything runs.",
        keyPoints: ["public class Main { ... }", "public static void main(String[] args)", "Every statement ends with ;"],
      },
    ],
  },
  cpp: {
    tagline: "Close-to-the-metal power for systems, games and embedded devices.",
    prerequisites: "Comfort with variables and loops from any language helps.",
    primer: [
      {
        title: "Compilation and Memory",
        body:
          "C++ compiles straight to machine code, which is why it is fast. You declare the type of every value, and you are responsible for how memory is used.",
        keyPoints: ["#include brings in libraries", "int main() is the entry point", "std::cout writes to output"],
      },
    ],
  },
  csharp: {
    tagline: "Microsoft's modern language for apps, games (Unity) and cloud services.",
    prerequisites: "None; the Java track transfers almost directly if you have done it.",
    primer: [
      {
        title: "The .NET Way",
        body:
          "C# is strongly typed and object oriented, running on the .NET runtime. Console.WriteLine is its print statement, and classes organise your code.",
        keyPoints: ["using System; imports core features", "Classes hold methods", "Statements end with ;"],
      },
    ],
  },
  html: {
    tagline: "Structure the web: the markup every single website is built from.",
    prerequisites: "None. This is the ideal first step for total beginners.",
    primer: [
      {
        title: "Markup Is Not Programming",
        body:
          "HTML does not calculate anything — it describes structure and meaning. Headings, paragraphs, images, forms and sections tell browsers and screen readers what each part of a page is.",
        keyPoints: ["Tags come in pairs: <p> ... </p>", "Attributes configure a tag", "Semantic tags improve accessibility and SEO"],
      },
    ],
  },
  css: {
    tagline: "Design the web: layout, colour, spacing, motion and responsiveness.",
    prerequisites: "Finish the HTML track first — CSS styles HTML.",
    primer: [
      {
        title: "Selectors, Properties, Values",
        body:
          "A CSS rule points at elements (selector) and sets appearance (property: value). Layout is handled by Flexbox and Grid; responsiveness by media queries.",
        keyPoints: ["h1 { color: purple; }", "Flexbox for one dimension, Grid for two", "Mobile-first sizing avoids rework"],
      },
    ],
  },
  php: {
    tagline: "Server-side scripting that still powers most of the web, including WordPress.",
    prerequisites: "Basic HTML understanding.",
    primer: [
      {
        title: "Running Code on the Server",
        body:
          "PHP executes on the server and sends finished HTML to the browser. Variables start with $, and code lives between <?php and ?>.",
        keyPoints: ["echo prints output", "$name = \"Ama\";", "Great for forms, sessions and databases"],
      },
    ],
  },
};

const STAGE_TITLES = [
  { title: "Core Syntax & First Programs", goal: "Write, run and debug your first working programs." },
  { title: "Logic, Data & Control Flow", goal: "Make your programs decide, repeat and hold structured data." },
  { title: "Building Real Things", goal: "Combine everything into small, complete, portfolio-ready builds." },
  { title: "Extended Practice", goal: "Deepen fluency with additional applied lessons." },
];

function chunkLessons(lessons: PracticeLesson[]): PracticeLesson[][] {
  // One stage per lesson keeps the ladder gentle; grouped by module when modules repeat.
  const groups: Record<string, PracticeLesson[]> = {};
  const order: string[] = [];
  lessons.forEach((l) => {
    const key = l.moduleTitle || l.lessonTitle;
    if (!groups[key]) {
      groups[key] = [];
      order.push(key);
    }
    groups[key].push(l);
  });
  return order.map((k) => groups[k]);
}

function buildTrack(tech: Technology): CampTrack {
  const meta = PRIMERS[tech.id] ?? {
    tagline: tech.description,
    prerequisites: "None.",
    primer: [],
  };

  const groups = chunkLessons(tech.lessons);
  const stages: CampStage[] = [
    {
      id: `${tech.id}-orientation`,
      index: 0,
      title: "Orientation: Start From Zero",
      goal: "Understand what the language is, how it runs, and how to read its syntax before writing code.",
      outcomes: [
        "Explain where and how the language runs",
        "Read a short program and predict its output",
        "Know how to use the Learn / Code / Result workspace",
      ],
      lessonIds: [],
      kind: "orientation",
      estimatedHours: 1,
    },
  ];

  groups.forEach((group, i) => {
    const label = STAGE_TITLES[Math.min(i, STAGE_TITLES.length - 1)];
    stages.push({
      id: `${tech.id}-stage-${i + 1}`,
      index: i + 1,
      title: `${label.title}`,
      goal: label.goal,
      outcomes: group.map((l) => l.description),
      lessonIds: group.map((l) => l.id),
      kind: i === groups.length - 1 ? "capstone" : "practice",
      estimatedHours: Math.max(2, group.length * 2),
    });
  });

  return {
    techId: tech.id,
    techName: tech.name,
    tagline: meta.tagline,
    level: tech.id === "typescript" || tech.id === "cpp" ? "Beginner to Intermediate" : "Absolute Beginner",
    estimatedHours: stages.reduce((sum, s) => sum + s.estimatedHours, 0),
    prerequisites: meta.prerequisites,
    primer: [...meta.primer, SHARED_THINKING, SHARED_WORKFLOW],
    stages,
    certificateTitle: `Adesua Code Camp — ${tech.name} Foundations`,
  };
}

export const CODE_CAMP_TRACKS: CampTrack[] = CODE_PRACTICE_CATALOG.map(buildTrack);

export function getTrack(techId: string): CampTrack | undefined {
  return CODE_CAMP_TRACKS.find((t) => t.techId === techId);
}

export interface StageProgress {
  completed: number;
  total: number;
  percent: number;
  unlocked: boolean;
  done: boolean;
}

/**
 * Stage gating: orientation is always open, and each practice stage unlocks once
 * the previous stage is fully completed — the CodeCamp ladder, so learners never
 * jump into advanced material without the groundwork.
 */
export function computeStageProgress(
  track: CampTrack,
  completedLessons: string[],
  orientationDone: boolean,
): Record<string, StageProgress> {
  const result: Record<string, StageProgress> = {};
  let previousDone = true;

  track.stages.forEach((stage) => {
    if (stage.kind === "orientation") {
      const done = orientationDone;
      result[stage.id] = { completed: done ? 1 : 0, total: 1, percent: done ? 100 : 0, unlocked: true, done };
      previousDone = done;
      return;
    }
    const total = stage.lessonIds.length;
    const completed = stage.lessonIds.filter((id) => completedLessons.includes(id)).length;
    const done = total > 0 && completed === total;
    result[stage.id] = {
      completed,
      total,
      percent: total === 0 ? 0 : Math.round((completed / total) * 100),
      unlocked: previousDone,
      done,
    };
    previousDone = done;
  });

  return result;
}

export function computeTrackPercent(
  track: CampTrack,
  completedLessons: string[],
  orientationDone: boolean,
): number {
  const lessonIds = track.stages.flatMap((s) => s.lessonIds);
  const total = lessonIds.length + 1; // + orientation
  const done = lessonIds.filter((id) => completedLessons.includes(id)).length + (orientationDone ? 1 : 0);
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

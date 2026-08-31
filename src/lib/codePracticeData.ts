export interface LessonStep {
  title: string;
  learnText: string;
  codeExample: string;
  understandText: string;
  starterCode: string;
  challengeInstruction: string;
  challengeHint: string;
  expectedOutput?: string;
  validationRegex?: string;
}

export interface MiniProject {
  id: string;
  title: string;
  description: string;
  starterCode: string;
  solutionHint: string;
  expectedKeywords: string[];
}

export interface PracticeLesson {
  id: string;
  moduleTitle: string;
  lessonTitle: string;
  description: string;
  steps: LessonStep;
  miniProject?: MiniProject;
}

export interface Technology {
  id: string;
  name: string;
  category: "programming" | "web_dev";
  iconName: string;
  description: string;
  color: string;
  badge: string;
  lessons: PracticeLesson[];
}

export const CODE_PRACTICE_CATALOG: Technology[] = [
  // --- PROGRAMMING LANGUAGES ---
  {
    id: "python",
    name: "Python",
    category: "programming",
    iconName: "FileCode",
    description: "Versatile, easy-to-read programming language ideal for data, AI, and automation.",
    color: "#3776AB",
    badge: "Beginner Friendly",
    lessons: [
      {
        id: "py-intro-1",
        moduleTitle: "1. Python Fundamentals",
        lessonTitle: "Output & Variables",
        description: "Learn how to display messages and store data in Python variables.",
        steps: {
          title: "Printing & Variables",
          learnText: "In Python, the `print()` function displays output to the screen. You create variables simply by assigning a value with `=`. Python automatically detects whether data is text (string), number (integer/float), or boolean.",
          codeExample: `# Welcome to Adesua Code Practice
app_name = "Adesua"
version = 1.0

print("Welcome to " + app_name)
print("Version:", version)`,
          understandText: "- `print(...)` outputs text or numbers to the result console.\n- Strings are enclosed in double quotes `\"...\"` or single quotes `'...'`.\n- `+` combines strings together, while commas `,` print multiple values with a space.",
          starterCode: `# Write a Python program for Adesua learners
learner_name = "Kwame"
course = "Python Masterclass"

# Use print() to output: Hello Kwame, welcome to Python Masterclass
print("Hello " + learner_name + ", welcome to " + course)
`,
          challengeInstruction: "Modify the learner_name variable to your own name, and add a second print statement that outputs: 'Powered by Amineva Global'.",
          challengeHint: "Add a line: print(\"Powered by Amineva Global\") at the bottom.",
          expectedOutput: "Powered by Amineva Global",
          validationRegex: "Powered by Amineva Global",
        },
        miniProject: {
          id: "py-proj-1",
          title: "Mini-Project: Student Profile Summarizer",
          description: "Combine variables and print statements to generate a structured student profile card.",
          starterCode: `# Student Profile Generator
student_name = "Ama Mensah"
student_id = "ADS-2026-089"
score_math = 88
score_ict = 95

print("====================================")
print("        ADESUA LEARNER PROFILE      ")
print("====================================")
print("Name:", student_name)
print("ID:", student_id)
# Calculate average score below and print it
avg_score = (score_math + score_ict) / 2
print("Average Score:", avg_score)
print("Status: EXCELLENT")
print("====================================")
`,
          solutionHint: "Calculate average score using (score_math + score_ict) / 2 and output it using print().",
          expectedKeywords: ["learner profile", "average score", "ama mensah"],
        },
      },
      {
        id: "py-control-2",
        moduleTitle: "2. Control Flow & Logic",
        lessonTitle: "Conditionals & Decisions",
        description: "Use if, elif, and else to build smart decision-making algorithms.",
        steps: {
          title: "If-Else Conditions",
          learnText: "Conditionals allow your code to take different actions based on comparison operators (`==`, `>`, `<`, `>=`, `<=`). In Python, code inside an `if` block must be indented using 4 spaces or a Tab key.",
          codeExample: `score = 85

if score >= 90:
    print("Grade: A - Outstanding!")
elif score >= 70:
    print("Grade: B - Very Good!")
else:
    print("Grade: C - Keep Practicing!")`,
          understandText: "- `if` checks if a condition is True.\n- `elif` checks another condition if previous conditions were False.\n- Indentation defines which lines belong inside the block.",
          starterCode: `# Grade Evaluator for Adesua Assessment
score = 78

if score >= 80:
    print("Passed with Distinction")
elif score >= 50:
    print("Passed Assessment")
else:
    print("Needs Revision")
`,
          challengeInstruction: "Change score to 45 and add an else block that prints 'Status: Retake Required'.",
          challengeHint: "In the else block, write: print(\"Status: Retake Required\"). Make sure it is indented!",
          expectedOutput: "Needs Revision",
          validationRegex: "Needs Revision|Retake Required",
        },
      },
    ],
  },
  {
    id: "javascript",
    name: "JavaScript",
    category: "programming",
    iconName: "Code2",
    description: "The core programming language of the modern web and dynamic applications.",
    color: "#F7DF1E",
    badge: "Web & Apps",
    lessons: [
      {
        id: "js-basics-1",
        moduleTitle: "1. JavaScript Essentials",
        lessonTitle: "Variables & Console",
        description: "Master modern JS syntax using let, const, template literals, and console.log.",
        steps: {
          title: "JavaScript Fundamentals",
          learnText: "JavaScript uses `const` for variables that do not change and `let` for variables that can be reassigned. Use `console.log()` to display outputs.",
          codeExample: `const platform = "Adesua";
let learnerCount = 1000;
learnerCount += 1;

console.log(\`Platform: \${platform} | Active Learners: \${learnerCount}\`);`,
          understandText: "- `const` prevents variable re-assignment.\n- Template literals (backticks \`...\`) allow string interpolation with \${variable}.\n- `console.log` sends messages to the output panel.",
          starterCode: `// Adesua JavaScript Practice
const title = "Code Practice";
const developer = "Amineva Global";

console.log("Welcome to " + title);
console.log(\`Powered by \${developer}\`);
`,
          challengeInstruction: "Create a new variable 'user' with your name and print: 'Learner: [user] is ready to code!' using template literals.",
          challengeHint: "Add const user = 'Kofi'; console.log(`Learner: ${user} is ready to code!`);",
          expectedOutput: "Amineva Global",
          validationRegex: "Amineva Global",
        },
        miniProject: {
          id: "js-proj-1",
          title: "Mini-Project: Interactive Score Calculator",
          description: "Create a function that evaluates student test scores and returns feedback.",
          starterCode: `function calculateGrade(score) {
  if (score >= 80) return "Distinction";
  if (score >= 50) return "Pass";
  return "Fail";
}

const studentScore = 85;
const result = calculateGrade(studentScore);
console.log("Student Score:", studentScore);
console.log("Evaluation Result:", result);
`,
          solutionHint: "Test the calculateGrade function with different score values.",
          expectedKeywords: ["student score", "evaluation result"],
        },
      },
    ],
  },
  {
    id: "typescript",
    name: "TypeScript",
    category: "programming",
    iconName: "FileCheck",
    description: "Strongly typed superset of JavaScript for scalable, reliable software.",
    color: "#3178C6",
    badge: "Enterprise Tech",
    lessons: [
      {
        id: "ts-basics-1",
        moduleTitle: "1. Type Safety",
        lessonTitle: "Type Annotations & Interfaces",
        description: "Learn how explicit types catch bugs before code runs.",
        steps: {
          title: "Static Typing in TypeScript",
          learnText: "TypeScript extends JavaScript by adding static type definitions (`string`, `number`, `boolean`). Interfaces allow you to define structured object blueprints.",
          codeExample: `interface Learner {
  id: string;
  name: string;
  completedModules: number;
  isBasicPlan: boolean;
}

const currentLearner: Learner = {
  id: "ADS-101",
  name: "Abena Sarpong",
  completedModules: 5,
  isBasicPlan: true
};

console.log(\`Learner \${currentLearner.name} has completed \${currentLearner.completedModules} modules.\`);`,
          understandText: "- Type annotations like `: string` guarantee correct data assignment.\n- `interface` defines the shape and property types of objects.",
          starterCode: `// TypeScript Interface Exercise
interface AppConfig {
  appName: string;
  version: number;
  company: string;
}

const config: AppConfig = {
  appName: "Adesua Code Practice",
  version: 1.0,
  company: "Amineva Global"
};

console.log(\`\${config.appName} v\${config.version} - Powered by \${config.company}\`);
`,
          challengeInstruction: "Add an optional property 'isTrial?: boolean;' to AppConfig and set it to false in the config object.",
          challengeHint: "Inside interface AppConfig add 'isTrial?: boolean;', then inside config object set 'isTrial: false'.",
          expectedOutput: "Amineva Global",
          validationRegex: "Amineva Global",
        },
      },
    ],
  },
  {
    id: "java",
    name: "Java",
    category: "programming",
    iconName: "Coffee",
    description: "Robust, object-oriented language powerhouse for enterprise systems and Android.",
    color: "#007396",
    badge: "Object-Oriented",
    lessons: [
      {
        id: "java-basics-1",
        moduleTitle: "1. Java Structure",
        lessonTitle: "Main Class & Output",
        description: "Understand Java class structure, public static void main, and System.out.println.",
        steps: {
          title: "Java Execution Entry Point",
          learnText: "Every executable Java program requires a class and a `public static void main(String[] args)` method. Standard output is printed using `System.out.println()`.",
          codeExample: `public class Main {
    public static void main(String[] args) {
        String systemName = "Adesua Code Practice";
        System.out.println("Welcome to " + systemName);
        System.out.println("Powered by Amineva Global");
    }
}`,
          understandText: "- `public class Main`: Defines the entry class container.\n- `System.out.println()` outputs a line of text followed by a new line.\n- Every Java statement must end with a semicolon `;`.",
          starterCode: `public class Main {
    public static void main(String[] args) {
        String platform = "Adesua";
        int modulesCount = 12;

        System.out.println("Platform: " + platform);
        System.out.println("Total Learning Modules: " + modulesCount);
        System.out.println("Status: Active");
    }
}
`,
          challengeInstruction: "Add a line System.out.println(\"Powered by Amineva Global\"); inside the main method.",
          challengeHint: "Write System.out.println(\"Powered by Amineva Global\"); before the closing bracket } of main.",
          expectedOutput: "Status: Active",
          validationRegex: "Status: Active|Amineva Global",
        },
      },
    ],
  },
  {
    id: "cpp",
    name: "C++",
    category: "programming",
    iconName: "Terminal",
    description: "High-performance compiled language for systems engineering, game engines, and speed.",
    color: "#00599C",
    badge: "High Performance",
    lessons: [
      {
        id: "cpp-basics-1",
        moduleTitle: "1. C++ Fundamentals",
        lessonTitle: "IO & Main Function",
        description: "Learn how to use iostream, std::cout, and the main int function in C++.",
        steps: {
          title: "Modern C++ Entry Point",
          learnText: "C++ includes standard input/output libraries using `#include <iostream>`. The entry point function is `int main()`. Output is sent to `std::cout` using the `<<` stream insertion operator.",
          codeExample: `#include <iostream>
#include <string>

int main() {
    std::string product = "Adesua Code Practice";
    std::cout << "Welcome to " << product << std::endl;
    std::cout << "Powered by Amineva Global" << std::endl;
    return 0;
}`,
          understandText: "- `#include <iostream>` imports stream input/output capabilities.\n- `std::cout << ...` pushes content to output.\n- `std::endl` creates a new line.\n- `return 0;` signals successful execution.",
          starterCode: `#include <iostream>

int main() {
    std::cout << "Adesua C++ Learning Environment" << std::endl;
    std::cout << "Speed and Performance Ready" << std::endl;
    return 0;
}
`,
          challengeInstruction: "Modify the output so it displays 'Adesua C++ Masterclass - Powered by Amineva Global'.",
          challengeHint: "Change the string inside std::cout << \"...\"; to match.",
          expectedOutput: "Performance Ready",
          validationRegex: "Performance Ready|Amineva Global",
        },
      },
    ],
  },

  // --- WEB DEVELOPMENT ---
  {
    id: "html",
    name: "HTML",
    category: "web_dev",
    iconName: "Layout",
    description: "HyperText Markup Language: the fundamental structural skeleton of all web pages.",
    color: "#E34F26",
    badge: "Web Skeleton",
    lessons: [
      {
        id: "html-basics-1",
        moduleTitle: "1. Semantic Structure",
        lessonTitle: "Headings, Paragraphs & Cards",
        description: "Build semantic web page layouts with headings, badges, and paragraphs.",
        steps: {
          title: "HTML Elements & Tags",
          learnText: "HTML uses elements wrapped in opening and closing tags (e.g. `<h1>Title</h1>`, `<p>Paragraph</p>`). Semantic elements like `<header>`, `<main>`, and `<article>` make web content clear and accessible.",
          codeExample: `<div style="font-family: sans-serif; padding: 20px; background: #faf6f0;">
  <h1 style="color: #5b3e96; margin-bottom: 4px;">Adesua Learning Hub</h1>
  <p style="color: #64748b; font-size: 14px;">Master practical digital skills with real execution.</p>
  <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 15px 0;">
  <span style="background: #e9d5ff; color: #5b3e96; padding: 4px 8px; border-radius: 6px; font-weight: bold; font-size: 12px;">
    Powered by Amineva Global
  </span>
</div>`,
          understandText: "- `<h1>` to `<h6>` represent document headings.\n- `<p>` wraps text blocks.\n- `<span>` and `<div>` group elements for styling.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 20px; }
    .card { background: #1e293b; padding: 20px; border-radius: 12px; border: 1px solid #334155; }
    .title { color: #38bdf8; margin-top: 0; }
    .badge { background: #38bdf820; color: #38bdf8; padding: 4px 10px; border-radius: 20px; font-size: 12px; }
  </style>
</head>
<body>
  <div class="card">
    <h2 class="title">Adesua Code Practice</h2>
    <p>Build real-world projects with practical coding challenges.</p>
    <span class="badge">Amineva Global</span>
  </div>
</body>
</html>
`,
          challengeInstruction: "Add an <h3> tag inside the card that says 'Web Development Module' and add a button element with text 'Start Learning'.",
          challengeHint: "Add <h3>Web Development Module</h3> and <button>Start Learning</button> inside the .card div.",
          expectedOutput: "Amineva Global",
          validationRegex: "Amineva Global",
        },
      },
    ],
  },
  {
    id: "css",
    name: "CSS",
    category: "web_dev",
    iconName: "Palette",
    description: "Cascading Style Sheets: design, colors, flexbox layouts, and animations.",
    color: "#1572B6",
    badge: "Web Styling",
    lessons: [
      {
        id: "css-basics-1",
        moduleTitle: "1. Modern Styling",
        lessonTitle: "Flexbox Layouts & Glassmorphism",
        description: "Style modern responsive web components using CSS Flexbox and gradient accents.",
        steps: {
          title: "Flexbox & Visual Design",
          learnText: "CSS transforms HTML skeletons into beautiful visual designs. `display: flex` creates flexible layouts. CSS variables, linear gradients, and box shadows give apps a modern look.",
          codeExample: `<style>
  .hero-box {
    background: linear-gradient(135deg, #5b3e96 0%, #3b0764 100%);
    color: white;
    padding: 30px;
    border-radius: 16px;
    box-shadow: 0 10px 25px -5px rgba(91, 62, 150, 0.4);
    font-family: system-ui, sans-serif;
  }
  .hero-title { font-size: 24px; font-weight: 800; margin: 0 0 8px 0; }
  .tag { background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 12px; }
</style>

<div class="hero-box">
  <div class="hero-title">Adesua Interactive Studio</div>
  <p>Learn programming by building real web interfaces.</p>
  <span class="tag">Powered by Amineva Global</span>
</div>`,
          understandText: "- `linear-gradient()` creates smooth color transitions.\n- `border-radius` rounds sharp container corners.\n- `box-shadow` adds realistic depth.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #f1f5f9; font-family: sans-serif; display: flex; justify-content: center; padding: 40px; }
    .btn {
      background: #5b3e96;
      color: white;
      padding: 12px 24px;
      border: none;
      border-radius: 8px;
      font-weight: bold;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(91, 62, 150, 0.3);
      transition: transform 0.2s;
    }
    .btn:hover { transform: translateY(-2px); }
  </style>
</head>
<body>
  <button class="btn">Execute Code — Adesua</button>
</body>
</html>
`,
          challengeInstruction: "Add a hover effect that changes background-color to #4c2885 when the button is hovered.",
          challengeHint: "Inside .btn:hover { add background-color: #4c2885; }",
          expectedOutput: "Execute Code — Adesua",
          validationRegex: "Execute Code",
        },
      },
    ],
  },
];

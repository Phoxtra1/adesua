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
  // ==========================================
  // --- PROGRAMMING LANGUAGES (6 LANGUAGES) ---
  // ==========================================

  // 1. PYTHON
  {
    id: "python",
    name: "Python",
    category: "programming",
    iconName: "FileCode",
    description: "Versatile, easy-to-read programming language ideal for data science, web development, and SI automation.",
    color: "#3776AB",
    badge: "Beginner Friendly",
    lessons: [
      {
        id: "py-intro-1",
        moduleTitle: "1. Introduction & Overview",
        lessonTitle: "Welcome to Python & Output",
        description: "Understand Python's design philosophy, execution environment, and output formatting with print().",
        steps: {
          title: "Python Overview & Printing",
          learnText: "Python is a high-level, interpreted programming language known for its clean, readable syntax. In Python, you do not need complex boilerplate code to display output. The built-in `print()` function displays text, numbers, and calculated values to the screen.",
          codeExample: `# Welcome to Adesua Python Tutorial
print("Hello, World!")
print("Welcome to Adesua Code Practice Studio.")
print("Powered by Amineva Global")`,
          understandText: "- `print(...)` outputs text or numbers to the console.\n- Text values (Strings) are enclosed in double quotes `\"...\"` or single quotes `'...'`.\n- Python executes code sequentially from top to bottom.",
          starterCode: `# Write your first Python output statement
print("Hello Adesua Learner!")
print("Ready to master Python programming.")
`,
          challengeInstruction: "Add a third print statement that outputs: 'Powered by Amineva Global'.",
          challengeHint: "Add print(\"Powered by Amineva Global\") at the bottom.",
          expectedOutput: "Powered by Amineva Global",
          validationRegex: "Powered by Amineva Global",
        },
      },
      {
        id: "py-vars-2",
        moduleTitle: "2. Variables & Data Types",
        lessonTitle: "Storing Data & Type Concepts",
        description: "Learn how variables store values in memory and explore Python's core data types (String, Int, Float, Bool).",
        steps: {
          title: "Variables, Naming & Data Types",
          learnText: "A variable is a reserved memory location that stores data. In Python, you create a variable simply by assigning a value using the equals sign (`=`). Python uses dynamic typing, meaning it automatically detects the data type:\n\n- **String (`str`)**: Text enclosed in quotes e.g. `\"Kofi\"`\n- **Integer (`int`)**: Whole numbers e.g. `25`\n- **Float (`float`)**: Decimal numbers e.g. `98.5`\n- **Boolean (`bool`)**: `True` or `False` values.",
          codeExample: `# Defining Python Variables
student_name = "Ama Mensah"   # String
student_age = 22             # Integer
gpa = 3.85                   # Float
is_enrolled = True           # Boolean

print("Student:", student_name)
print("Age:", student_age)
print("GPA:", gpa)
print("Enrolled:", is_enrolled)`,
          understandText: "- Use clear, descriptive variable names in snake_case (e.g. `user_score`).\n- Variables can be reassigned to new values at any time.\n- Combine strings using `+` or format them cleanly using f-strings `f\"Name: {student_name}\"`.",
          starterCode: `# Adesua Student Profile Variables
learner_name = "Kwame"
course_title = "Python Code Practice"
completed_lessons = 5

print("Learner:", learner_name)
print("Course:", course_title)
print("Completed Lessons:", completed_lessons)
`,
          challengeInstruction: "Create a new boolean variable `is_certified = True` and print: 'Certified: True'.",
          challengeHint: "Add is_certified = True and print(\"Certified:\", is_certified).",
          expectedOutput: "Certified: True",
          validationRegex: "Certified: True|True",
        },
        miniProject: {
          id: "py-proj-1",
          title: "Mini-Project: Student Card Generator",
          description: "Use variables and print statements to construct a clean, formatted student profile card.",
          starterCode: `# Student Card Generator
name = "Abena Osei"
student_id = "ADS-2026-99"
score_math = 92
score_python = 98

print("====================================")
print("        ADESUA LEARNER PROFILE      ")
print("====================================")
print("Name:", name)
print("ID:", student_id)
avg = (score_math + score_python) / 2
print("Average Score:", avg)
print("Status: DISTINCTION")
print("====================================")
`,
          solutionHint: "Calculate average score using (score_math + score_python) / 2 and print the card.",
          expectedKeywords: ["learner profile", "average score", "abena osei"],
        },
      },
      {
        id: "py-control-3",
        moduleTitle: "3. Control Flow & Logic",
        lessonTitle: "If, Elif, Else & Indentation",
        description: "Master conditional logic statements and comparative operators to direct program flow.",
        steps: {
          title: "Conditional Decisions in Python",
          learnText: "Conditionals allow your code to execute different blocks based on true/false comparisons (`==`, `>`, `<`, `>=`, `<=`). Python uses indentation (usually 4 spaces) to define code blocks inside `if`, `elif`, and `else` statements.",
          codeExample: `score = 88

if score >= 90:
    print("Grade: A - Outstanding!")
elif score >= 75:
    print("Grade: B - Very Good!")
else:
    print("Grade: C - Keep Practicing!")`,
          understandText: "- `if` checks a primary condition.\n- `elif` (short for else-if) tests alternative conditions.\n- `else` handles any remaining cases.\n- Indentation specifies which lines belong inside each block.",
          starterCode: `# Assessment Pass Evaluator
test_score = 78

if test_score >= 80:
    print("Status: Passed with Distinction")
elif test_score >= 50:
    print("Status: Passed Assessment")
else:
    print("Status: Retake Required")
`,
          challengeInstruction: "Change test_score to 45 and run to verify the 'Status: Retake Required' output.",
          challengeHint: "Set test_score = 45 and run the code.",
          expectedOutput: "Retake Required",
          validationRegex: "Retake Required|Status:",
        },
      },
      {
        id: "py-loops-4",
        moduleTitle: "4. Collections & Iteration",
        lessonTitle: "Python Lists & For Loops",
        description: "Store multiple items in ordered lists and iterate over elements using for loops.",
        steps: {
          title: "Lists & For Loops",
          learnText: "A Python list `[item1, item2, ...]` stores multiple items under a single variable name. A `for` loop iterates through each element automatically, allowing you to perform calculations or processing on every item.",
          codeExample: `scores = [85, 92, 78, 90]
total = 0

for s in scores:
    total += s

print("Total Sum:", total)
print("Average:", total / len(scores))`,
          understandText: "- Lists are zero-indexed (`list[0]` gets the first element).\n- `for item in collection:` automatically loops through items.\n- `len(collection)` returns the total count of elements.",
          starterCode: `# Iterate over course modules
modules = ["Intro to Python", "Variables & Types", "Control Flow", "Loops & Lists"]

for m in modules:
    print("Module:", m)
`,
          challengeInstruction: "Add 'Functions & Modules' to the modules list and run the loop.",
          challengeHint: "Update modules list to include 'Functions & Modules'.",
          expectedOutput: "Module:",
          validationRegex: "Module:",
        },
      },
    ],
  },

  // 2. JAVASCRIPT
  {
    id: "javascript",
    name: "JavaScript",
    category: "programming",
    iconName: "Code2",
    description: "The core programming language of web applications, frontends, and backend Node.js servers.",
    color: "#F7DF1E",
    badge: "Web & Apps",
    lessons: [
      {
        id: "js-intro-1",
        moduleTitle: "1. Introduction & Overview",
        lessonTitle: "JavaScript Execution & Console",
        description: "Discover how JavaScript runs in browsers and servers, and use console.log to print output.",
        steps: {
          title: "JavaScript Basics & Console Output",
          learnText: "JavaScript (JS) is the lightweight, dynamic programming language that powers interactive web pages and full-stack applications. Code is executed line-by-line, and developers use `console.log()` to send output messages to the console for testing and debugging.",
          codeExample: `// Welcome to Adesua JavaScript Studio
console.log("Welcome to JavaScript!");
console.log("Interactive Web & App Studio");
console.log("Powered by Amineva Global");`,
          understandText: "- Single-line comments start with `//`.\n- `console.log(...)` displays output in the developer console.\n- Semicolons `;` at the end of statements are standard practice in modern JS.",
          starterCode: `// Write your first JavaScript console log
console.log("Hello Adesua Learner!");
console.log("JavaScript is ready.");
`,
          challengeInstruction: "Add a third line: console.log(\"Powered by Amineva Global\");",
          challengeHint: "Add console.log(\"Powered by Amineva Global\"); at the bottom.",
          expectedOutput: "Amineva Global",
          validationRegex: "Amineva Global",
        },
      },
      {
        id: "js-vars-2",
        moduleTitle: "2. Variables & Constants",
        lessonTitle: "Declaring Data with let & const",
        description: "Master modern variable keywords (let vs const), data types, and template literals.",
        steps: {
          title: "Variables, Scope & Data Types",
          learnText: "Modern JavaScript uses two key keywords for variables:\n- **`const`**: For values that will NOT be reassigned (immutable reference).\n- **`let`**: For variables whose values will change over time.\n\nData types include **String**, **Number**, **Boolean**, **Null**, and **Undefined**. Combine text using Template Literals with backticks `` `Hello ${name}` ``.",
          codeExample: `const platformName = "Adesua";
let activeStudents = 1200;
activeStudents += 5; // Reassignment allowed for let

const isTrial = false;

console.log(\`Platform: \${platformName}\`);
console.log(\`Active Students: \${activeStudents}\`);
console.log(\`Trial Mode: \${isTrial}\`);`,
          understandText: "- Always prefer `const` by default unless you know the value must change.\n- Template literals backticks `` `...` `` allow embedding variables with `${var}`.\n- Avoid legacy `var` keyword in modern ES6+ code.",
          starterCode: `// Declaring learner metadata
const learnerName = "Kofi";
let completedModules = 3;
const isCertified = true;

console.log(\`Learner: \${learnerName}\`);
console.log(\`Modules Completed: \${completedModules}\`);
`,
          challengeInstruction: "Add a line logging: 'Certified: true' using the isCertified constant.",
          challengeHint: "console.log(`Certified: ${isCertified}`);",
          expectedOutput: "Certified: true",
          validationRegex: "Certified: true|true",
        },
        miniProject: {
          id: "js-proj-1",
          title: "Mini-Project: Interactive Score Calculator",
          description: "Build a JavaScript function that evaluates student test scores and returns feedback.",
          starterCode: `function evaluateGrade(score) {
  if (score >= 80) return "Distinction";
  if (score >= 50) return "Pass";
  return "Fail";
}

const currentScore = 85;
const result = evaluateGrade(currentScore);
console.log("Student Score:", currentScore);
console.log("Evaluation Result:", result);
`,
          solutionHint: "Call evaluateGrade with a score number and log the result.",
          expectedKeywords: ["student score", "evaluation result"],
        },
      },
      {
        id: "js-control-3",
        moduleTitle: "3. Conditionals & Logic",
        lessonTitle: "If-Else & Logical Operators",
        description: "Control execution flow using conditionals, strict equality (===), and boolean logic.",
        steps: {
          title: "Decision Logic & Comparisons",
          learnText: "JavaScript uses `if`, `else if`, and `else` blocks to evaluate expressions. Always use strict equality (`===`) instead of loose equality (`==`) to compare both value and data type without implicit conversion.",
          codeExample: `const userRole = "admin";
const isActive = true;

if (userRole === "admin" && isActive) {
  console.log("Access Granted: Administrator Panel");
} else if (userRole === "student") {
  console.log("Access Granted: Learner Portal");
} else {
  console.log("Access Denied");
}`,
          understandText: "- `===` checks strict equality (value and type).\n- `&&` represents Logical AND (both conditions must be true).\n- `||` represents Logical OR (at least one condition must be true).",
          starterCode: `// Course Access Checker
const userPlan = "basic";
const hasPaid = true;

if (userPlan === "basic" && hasPaid) {
  console.log("Access Granted: Basic Plan Activated");
} else {
  console.log("Upgrade Required");
}
`,
          challengeInstruction: "Set userPlan = 'none' and hasPaid = false, then run to test the Upgrade Required branch.",
          challengeHint: "Change constants userPlan = 'none' and hasPaid = false.",
          expectedOutput: "Upgrade Required",
          validationRegex: "Upgrade Required",
        },
      },
      {
        id: "js-functions-4",
        moduleTitle: "4. Functions & Collections",
        lessonTitle: "Arrow Functions & Arrays",
        description: "Write clean ES6 arrow functions and manipulate arrays using map and filter.",
        steps: {
          title: "Arrow Functions & Array Methods",
          learnText: "Arrow functions `const fn = (arg) => expression` provide concise syntax for reusable code blocks. Array methods like `.filter()` extract matching elements, while `.map()` transforms elements.",
          codeExample: `const calculateTax = (price, rate) => price * rate;
console.log("Tax Amount:", calculateTax(100, 0.15));

const scores = [45, 88, 92, 60, 30];
const passingScores = scores.filter(s => s >= 50);
console.log("Passing Scores:", passingScores);`,
          understandText: "- Arrow syntax `(params) => returnVal` is clean and standard.\n- `.filter(fn)` returns a new array with items meeting the criteria.\n- `.map(fn)` transforms every item in an array.",
          starterCode: `const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map(n => n * 2);

console.log("Doubled Values:", doubled);
`,
          challengeInstruction: "Use filter to create a new array 'evenNumbers' with only even values from numbers.",
          challengeHint: "const evenNumbers = numbers.filter(n => n % 2 === 0); console.log(evenNumbers);",
          expectedOutput: "Doubled Values:",
          validationRegex: "Doubled Values:",
        },
      },
    ],
  },

  // 3. TYPESCRIPT
  {
    id: "typescript",
    name: "TypeScript",
    category: "programming",
    iconName: "FileCheck",
    description: "A typed version of JavaScript that helps catch mistakes early and keep larger web projects organised.",
    color: "#3178C6",
    badge: "Enterprise Tech",
    lessons: [
      {
        id: "ts-intro-1",
        moduleTitle: "1. Introduction to Type Safety",
        lessonTitle: "Static Types & Transpilation",
        description: "Understand why TypeScript adds type annotations to JavaScript to eliminate runtime errors.",
        steps: {
          title: "TypeScript Overview",
          learnText: "TypeScript (TS) is a typed superset of JavaScript that compiles (transpiles) down to plain JavaScript. By specifying static types at build-time, TypeScript catches common syntax and logic bugs before your code is run or published.",
          codeExample: `// TypeScript Static Typing
const appTitle: string = "Adesua Code Practice";
const appVersion: number = 2.0;

console.log(\`\${appTitle} v\${appVersion}\`);
console.log("Powered by Amineva Global");`,
          understandText: "- TypeScript adds type annotations like `: string`, `: number`.\n- Type errors are caught during editing or build step.\n- Executes as standard JavaScript after compilation.",
          starterCode: `// TypeScript Annotations
const learnerName: string = "Abena";
const totalCredits: number = 100;

console.log(\`Learner \${learnerName} has \${totalCredits} credits.\`);
`,
          challengeInstruction: "Add a line console.log(\"Powered by Amineva Global\");",
          challengeHint: "Add console.log(\"Powered by Amineva Global\"); at the bottom.",
          expectedOutput: "Amineva Global",
          validationRegex: "Amineva Global",
        },
      },
      {
        id: "ts-vars-2",
        moduleTitle: "2. Variables & Type Annotations",
        lessonTitle: "Explicit Types & Interfaces",
        description: "Learn explicit primitive type annotations and define structured object interfaces.",
        steps: {
          title: "Primitive Types & Interfaces",
          learnText: "TypeScript allows explicit variable annotations (`: string`, `: number`, `: boolean`, `: string[]`). Interfaces specify the exact shape and property types required for structured JavaScript objects.",
          codeExample: `interface StudentProfile {
  id: string;
  name: string;
  age: number;
  isEnrolled: boolean;
}

const currentStudent: StudentProfile = {
  id: "ADS-101",
  name: "Kojo Owusu",
  age: 23,
  isEnrolled: true
};

console.log(\`Student: \${currentStudent.name} (ID: \${currentStudent.id})\`);`,
          understandText: "- `: string` guarantees only text strings can be assigned.\n- `interface Name { prop: type }` defines object blueprints.\n- Optional properties use `?` syntax e.g. `bio?: string`.",
          starterCode: `interface AppConfig {
  appName: string;
  version: number;
  company: string;
}

const config: AppConfig = {
  appName: "Adesua Studio",
  version: 1.0,
  company: "Amineva Global"
};

console.log(\`\${config.appName} v\${config.version} - \${config.company}\`);
`,
          challengeInstruction: "Add an optional property 'isTrial?: boolean;' to AppConfig and set 'isTrial: false' inside config object.",
          challengeHint: "Add isTrial?: boolean; to interface AppConfig.",
          expectedOutput: "Amineva Global",
          validationRegex: "Amineva Global",
        },
      },
      {
        id: "ts-unions-3",
        moduleTitle: "3. Union Types & Narrowing",
        lessonTitle: "Flexible Unions & Type Guards",
        description: "Handle multiple potential data types safely using union types (A | B) and narrowing.",
        steps: {
          title: "Union Types & Type Guards",
          learnText: "Union types `type Status = 'pending' | 'active' | 'completed';` restrict variables to specific allowed values or multiple data types (`string | number`).",
          codeExample: `type UserRole = "student" | "instructor" | "admin";

function printRole(role: UserRole) {
  console.log("User Access Level:", role.toUpperCase());
}

printRole("admin");`,
          understandText: "- `A | B` restricts values to valid union members.\n- Narrow types using `typeof` or `if` conditions for safety.",
          starterCode: `type Result = { success: true; data: string } | { success: false; error: string };

const apiResponse: Result = { success: true, data: "Profile Loaded" };

if (apiResponse.success) {
  console.log("Data Payload:", apiResponse.data);
}
`,
          challengeInstruction: "Create a second error object with success: false and error: 'Unauthorized', and print its error message.",
          challengeHint: "const err: Result = { success: false, error: 'Unauthorized' };",
          expectedOutput: "Data Payload:",
          validationRegex: "Data Payload:",
        },
      },
      {
        id: "ts-generics-4",
        moduleTitle: "4. Generics & Functions",
        lessonTitle: "Type-Safe Reusable Generics",
        description: "Write generic functions <T> that preserve exact data types across reusable logic.",
        steps: {
          title: "Generics in TypeScript",
          learnText: "Generics `<T>` act as type variables, allowing function definitions to work with any specified data type while retaining complete type safety.",
          codeExample: `function wrapInArray<T>(item: T): T[] {
  return [item];
}

console.log(wrapInArray<string>("Adesua"));
console.log(wrapInArray<number>(2026));`,
          understandText: "- `<T>` is a placeholder for the invoked data type.\n- Generics avoid using unsafe `any` types in reusable libraries.",
          starterCode: `function getFirstItem<T>(arr: T[]): T {
  return arr[0];
}

const names: string[] = ["Ama", "Kofi", "Abena"];
console.log("First Item:", getFirstItem(names));
`,
          challengeInstruction: "Call getFirstItem with a number array [10, 20, 30] and print the result.",
          challengeHint: "const numbers = [10, 20, 30]; console.log(getFirstItem(numbers));",
          expectedOutput: "First Item:",
          validationRegex: "First Item:",
        },
      },
    ],
  },

  // 4. JAVA
  {
    id: "java",
    name: "Java",
    category: "programming",
    iconName: "Coffee",
    description: "Robust, class-based object-oriented language for enterprise backends, cloud systems, and Android.",
    color: "#007396",
    badge: "Object-Oriented",
    lessons: [
      {
        id: "java-intro-1",
        moduleTitle: "1. Java Structure & Main Entry",
        lessonTitle: "Classes & public static void main",
        description: "Understand Java's class-based structure, the main entry point method, and System.out.println.",
        steps: {
          title: "Java Class Structure",
          learnText: "Java is a statically typed, compiled object-oriented language. Every executable Java program must be enclosed inside a `class` definition containing a `public static void main(String[] args)` method. Output is printed using `System.out.println()`.",
          codeExample: `public class Main {
    public static void main(String[] args) {
        System.out.println("Welcome to Java Programming!");
        System.out.println("Adesua Enterprise Studio");
        System.out.println("Powered by Amineva Global");
    }
}`,
          understandText: "- `public class Main`: Defines the entry class container.\n- `public static void main(String[] args)`: Program entry point.\n- Every Java statement must terminate with a semicolon `;`.",
          starterCode: `public class Main {
    public static void main(String[] args) {
        System.out.println("Adesua Java Code Practice");
        System.out.println("Enterprise Grade Execution");
    }
}
`,
          challengeInstruction: "Add a line System.out.println(\"Powered by Amineva Global\"); inside main.",
          challengeHint: "Add System.out.println(\"Powered by Amineva Global\"); before closing brace of main.",
          expectedOutput: "Enterprise Grade Execution",
          validationRegex: "Enterprise Grade Execution|Amineva Global",
        },
      },
      {
        id: "java-vars-2",
        moduleTitle: "2. Variables & Data Types",
        lessonTitle: "Primitive Variables & Type Declarations",
        description: "Learn static variable declarations for String, int, double, and boolean in Java.",
        steps: {
          title: "Java Variable Declarations",
          learnText: "Java requires explicit static type declarations for all variables (`String`, `int`, `double`, `boolean`). Once declared, a variable cannot hold a different type of data.",
          codeExample: `public class Main {
    public static void main(String[] args) {
        String studentName = "Ama Mensah"; // Text String
        int studentAge = 21;               // Integer
        double gpa = 3.92;                 // Double precision decimal
        boolean isEnrolled = true;        // Boolean

        System.out.println("Student: " + studentName);
        System.out.println("Age: " + studentAge);
        System.out.println("GPA: " + gpa);
        System.out.println("Enrolled: " + isEnrolled);
    }
}`,
          understandText: "- `String` starts with a capital S because it is an object class.\n- `int`, `double`, `boolean` are primitive types.\n- Combine variables using `+` concatenation operator.",
          starterCode: `public class Main {
    public static void main(String[] args) {
        String app = "Adesua Portal";
        int courses = 15;

        System.out.println("App Name: " + app);
        System.out.println("Total Courses: " + courses);
    }
}
`,
          challengeInstruction: "Add a boolean variable `boolean isActive = true;` and print 'Status: Active'.",
          challengeHint: "boolean isActive = true; System.out.println(\"Status: \" + (isActive ? \"Active\" : \"Inactive\"));",
          expectedOutput: "Total Courses:",
          validationRegex: "Total Courses:",
        },
      },
      {
        id: "java-control-3",
        moduleTitle: "3. Control Flow & Conditionals",
        lessonTitle: "If-Else Decision Logic",
        description: "Control execution paths using Java if, else if, and else blocks.",
        steps: {
          title: "Java Decision Making",
          learnText: "Java evaluates boolean expressions inside `if (...)` conditions using comparative operators (`==`, `>`, `<`, `>=`, `<=`).",
          codeExample: `public class Main {
    public static void main(String[] args) {
        int score = 88;
        if (score >= 80) {
            System.out.println("Result: Distinction Passed");
        } else if (score >= 50) {
            System.out.println("Result: Regular Pass");
        } else {
            System.out.println("Result: Needs Retake");
        }
    }
}`,
          understandText: "- Statements inside `{}` are executed if the condition is True.\n- `else if` checks subsequent conditions in order.",
          starterCode: `public class Main {
    public static void main(String[] args) {
        int age = 20;
        if (age >= 18) {
            System.out.println("Eligible for Adult Certification");
        } else {
            System.out.println("Youth Learner Track");
        }
    }
}
`,
          challengeInstruction: "Change age to 16 and run to output 'Youth Learner Track'.",
          challengeHint: "Set int age = 16;",
          expectedOutput: "Youth Learner Track",
          validationRegex: "Youth Learner Track",
        },
      },
      {
        id: "java-methods-4",
        moduleTitle: "4. Methods & Objects",
        lessonTitle: "Static Methods & Constructors",
        description: "Define static methods and custom classes with constructors in Java.",
        steps: {
          title: "Java Methods & Classes",
          learnText: "Methods modularize code inside Java classes. Constructors `ClassName(...)` initialize new object instances created with `new`.",
          codeExample: `class Student {
    String name;
    Student(String n) { name = n; }
}

public class Main {
    public static int multiply(int a, int b) {
        return a * b;
    }

    public static void main(String[] args) {
        Student s = new Student("Kwame");
        System.out.println("Student: " + s.name);
        System.out.println("Product: " + multiply(5, 6));
    }
}`,
          understandText: "- `public static returnType name(...)` defines static helper methods.\n- `new ClassName(...)` instantiates an object in memory.",
          starterCode: `public class Main {
    public static double addTax(double amount) {
        return amount * 1.15;
    }

    public static void main(String[] args) {
        double price = 100.0;
        System.out.println("Total Amount: " + addTax(price));
    }
}
`,
          challengeInstruction: "Call addTax(200.0) and print the output.",
          challengeHint: "System.out.println(\"Total: \" + addTax(200.0));",
          expectedOutput: "Total Amount:",
          validationRegex: "Total Amount:",
        },
      },
    ],
  },

  // 5. C++
  {
    id: "cpp",
    name: "C++",
    category: "programming",
    iconName: "Terminal",
    description: "A fast compiled language used for performance-focused programs, games and applications that work close to computer hardware.",
    color: "#00599C",
    badge: "High Performance",
    lessons: [
      {
        id: "cpp-intro-1",
        moduleTitle: "1. C++ Entry Point & Streams",
        lessonTitle: "iostream, int main, & std::cout",
        description: "Learn C++ header imports, main int function entry, and stream output using std::cout.",
        steps: {
          title: "Modern C++ Execution Entry",
          learnText: "C++ is a high-performance compiled systems language. Output streams are imported via `#include <iostream>`. The entry function is `int main()`, and output is directed to `std::cout` using the `<<` insertion operator.",
          codeExample: `#include <iostream>

int main() {
    std::cout << "Welcome to C++ Programming!" << std::endl;
    std::cout << "Adesua Systems Studio" << std::endl;
    std::cout << "Powered by Amineva Global" << std::endl;
    return 0;
}`,
          understandText: "- `#include <iostream>` provides input/output stream objects.\n- `std::cout << ...` pushes content to output.\n- `std::endl` creates a new line.\n- `return 0;` signals successful execution.",
          starterCode: `#include <iostream>

int main() {
    std::cout << "Adesua C++ Environment" << std::endl;
    std::cout << "High Performance Engine" << std::endl;
    return 0;
}
`,
          challengeInstruction: "Add std::cout << \"Powered by Amineva Global\" << std::endl; before return 0;",
          challengeHint: "Add std::cout << \"Powered by Amineva Global\" << std::endl;",
          expectedOutput: "High Performance Engine",
          validationRegex: "High Performance Engine|Amineva Global",
        },
      },
      {
        id: "cpp-vars-2",
        moduleTitle: "2. Variables & Primitive Types",
        lessonTitle: "Memory Allocation & Primitive Types",
        description: "Explore int, double, char, bool, std::string, and const declarations in C++.",
        steps: {
          title: "C++ Variables & Memory Types",
          learnText: "In C++, variables represent explicit typed memory slots (`int`, `double`, `char`, `bool`, `std::string`). Standard string support is provided via `#include <string>`.",
          codeExample: `#include <iostream>
#include <string>

int main() {
    std::string systemName = "Adesua Studio";
    int modulesCount = 12;
    double speedIndex = 99.8;
    bool isOptimized = true;

    std::cout << "System: " << systemName << std::endl;
    std::cout << "Modules: " << modulesCount << std::endl;
    std::cout << "Speed: " << speedIndex << "%" << std::endl;
    return 0;
}`,
          understandText: "- C++ is strongly typed; variables must be declared with their explicit data type.\n- Use `const` for immutable read-only variables.",
          starterCode: `#include <iostream>
#include <string>

int main() {
    std::string course = "C++ Code Practice";
    int lessons = 4;

    std::cout << "Course: " << course << std::endl;
    std::cout << "Lessons: " << lessons << std::endl;
    return 0;
}
`,
          challengeInstruction: "Add std::string author = \"Amineva Global\"; and print it.",
          challengeHint: "std::cout << \"Author: \" << author << std::endl;",
          expectedOutput: "Lessons:",
          validationRegex: "Lessons:",
        },
      },
      {
        id: "cpp-control-3",
        moduleTitle: "3. Conditionals & Logic",
        lessonTitle: "If-Else & Comparison Logic",
        description: "Direct control flow using conditional branch statements in C++.",
        steps: {
          title: "C++ Decision Logic",
          learnText: "Conditionals test boolean logic expressions inside `if (...)` blocks in C++.",
          codeExample: `#include <iostream>

int main() {
    int mark = 85;
    if (mark >= 80) {
        std::cout << "Grade: Distinction" << std::endl;
    } else {
        std::cout << "Grade: Pass" << std::endl;
    }
    return 0;
}`,
          understandText: "- Comparison operators (`==`, `>`, `<`, `>=`, `<=`) evaluate to boolean values.",
          starterCode: `#include <iostream>

int main() {
    int score = 75;
    if (score >= 50) {
        std::cout << "Status: Assessment Passed" << std::endl;
    } else {
        std::cout << "Status: Retake Required" << std::endl;
    }
    return 0;
}
`,
          challengeInstruction: "Change score to 40 and run to verify the Retake Required output.",
          challengeHint: "Set int score = 40;",
          expectedOutput: "Status:",
          validationRegex: "Status:",
        },
      },
      {
        id: "cpp-functions-4",
        moduleTitle: "4. Functions & Array Memory",
        lessonTitle: "Functions & Stack Arrays",
        description: "Write C++ functions and iterate over stack-allocated fixed arrays.",
        steps: {
          title: "Functions & Array Operations",
          learnText: "C++ functions must specify return type and parameter types. Fixed arrays `int arr[N]` store elements sequentially in memory.",
          codeExample: `#include <iostream>

int max(int a, int b) {
    return (a > b) ? a : b;
}

int main() {
    int scores[3] = {80, 95, 88};
    std::cout << "Highest: " << max(scores[0], scores[1]) << std::endl;
    return 0;
}`,
          understandText: "- Return type `int` specifies the integer result.\n- Array index `scores[0]` accesses the first element.",
          starterCode: `#include <iostream>

int main() {
    int numbers[3] = {10, 20, 30};
    std::cout << "First Number: " << numbers[0] << std::endl;
    std::cout << "Last Number: " << numbers[2] << std::endl;
    return 0;
}
`,
          challengeInstruction: "Print the sum of numbers[0] + numbers[1].",
          challengeHint: "std::cout << (numbers[0] + numbers[1]) << std::endl;",
          expectedOutput: "First Number:",
          validationRegex: "First Number:",
        },
      },
    ],
  },

  // 6. C#
  {
    id: "csharp",
    name: "C#",
    category: "programming",
    iconName: "Cpu",
    description: "Modern, object-oriented language powering Microsoft .NET, enterprise cloud services, and Unity games.",
    color: "#239120",
    badge: "Object-Oriented",
    lessons: [
      {
        id: "cs-intro-1",
        moduleTitle: "1. Introduction & C# Structure",
        lessonTitle: "System Namespace & Console.WriteLine",
        description: "Understand C# program structure, System namespace imports, and Console.WriteLine output.",
        steps: {
          title: "C# Execution Entry",
          learnText: "C# is an object-oriented, strongly typed language developed by Microsoft for .NET. Console output is printed using `Console.WriteLine()`. The `using System;` directive provides core system classes.",
          codeExample: `using System;

class Program {
    static void Main() {
        Console.WriteLine("Welcome to C# Programming!");
        Console.WriteLine("Adesua .NET Studio");
        Console.WriteLine("Powered by Amineva Global");
    }
}`,
          understandText: "- `using System;`: Imports basic .NET functionality.\n- `Console.WriteLine()` prints output text.\n- `static void Main()` is the entry point method.",
          starterCode: `using System;

class Program {
    static void Main() {
        Console.WriteLine("Adesua C# Learning Portal");
        Console.WriteLine("Modern .NET Environment");
    }
}
`,
          challengeInstruction: "Add Console.WriteLine(\"Powered by Amineva Global\"); inside Main.",
          challengeHint: "Add Console.WriteLine(\"Powered by Amineva Global\");",
          expectedOutput: "Modern .NET Environment",
          validationRegex: "Modern .NET Environment|Amineva Global",
        },
      },
      {
        id: "cs-vars-2",
        moduleTitle: "2. Variables & Type Safety",
        lessonTitle: "Declaring Data & String Interpolation",
        description: "Master C# static data types (string, int, double, bool) and string interpolation ($).",
        steps: {
          title: "C# Data Declarations",
          learnText: "C# is strongly typed. Declare variables with explicit types (`string`, `int`, `double`, `bool`) or implicit `var`. String interpolation `$\"{variable}\"` cleanly embeds values.",
          codeExample: `using System;

class Program {
    static void Main() {
        string appName = "Adesua Studio";
        int userCount = 500;
        double rating = 4.9;
        bool isPro = true;

        Console.WriteLine($"App: {appName} | Active Users: {userCount}");
        Console.WriteLine($"Rating: {rating}/5 | Pro Tier: {isPro}");
    }
}`,
          understandText: "- String interpolation `$\"{var}\"` evaluates embedded variables inside quotes.\n- Implicit typing `var x = 10;` infers integer type statically.",
          starterCode: `using System;

class Program {
    static void Main() {
        string course = "C# Fundamentals";
        int modules = 4;

        Console.WriteLine($"Course: {course}");
        Console.WriteLine($"Modules: {modules}");
    }
}
`,
          challengeInstruction: "Add string author = \"Amineva Global\"; and print it using string interpolation.",
          challengeHint: "Console.WriteLine($\"Author: {author}\");",
          expectedOutput: "Modules:",
          validationRegex: "Modules:",
        },
      },
      {
        id: "cs-control-3",
        moduleTitle: "3. Control Flow & Logic",
        lessonTitle: "If-Else Decision Making",
        description: "Write branch decision statements in C# using comparative operators.",
        steps: {
          title: "C# Decision Logic",
          learnText: "Use `if`, `else if`, and `else` statements to branch logic execution paths based on evaluated conditions.",
          codeExample: `using System;

class Program {
    static void Main() {
        int score = 82;
        if (score >= 80) {
            Console.WriteLine("Status: Passed with Distinction");
        } else {
            Console.WriteLine("Status: Passed");
        }
    }
}`,
          understandText: "- Statements inside `{}` execute if the condition resolves to true.",
          starterCode: `using System;

class Program {
    static void Main() {
        int age = 19;
        if (age >= 18) {
            Console.WriteLine("Status: Adult Learner");
        } else {
            Console.WriteLine("Status: Youth Learner");
        }
    }
}
`,
          challengeInstruction: "Set age = 16 and run to verify Youth Learner output.",
          challengeHint: "Set int age = 16;",
          expectedOutput: "Status:",
          validationRegex: "Status:",
        },
      },
      {
        id: "cs-methods-4",
        moduleTitle: "4. Methods & Static Logic",
        lessonTitle: "Static Methods & Return Values",
        description: "Organize reusable business logic inside C# static methods.",
        steps: {
          title: "C# Methods & Returns",
          learnText: "Static methods allow logic reuse across the class without instantiating an object.",
          codeExample: `using System;

class Program {
    static int CalculateTotal(int price, int tax) {
        return price + tax;
    }

    static void Main() {
        Console.WriteLine("Total Bill: " + CalculateTotal(100, 15));
    }
}`,
          understandText: "- `static returnType MethodName(...)` defines reusable calculation methods.",
          starterCode: `using System;

class Program {
    static double Multiply(double x, double y) {
        return x * y;
    }

    static void Main() {
        Console.WriteLine($"Product: {Multiply(4.0, 5.0)}");
    }
}
`,
          challengeInstruction: "Call Multiply(10.0, 10.0) and print the product output.",
          challengeHint: "Console.WriteLine($\"Product: {Multiply(10.0, 10.0)}\");",
          expectedOutput: "Product:",
          validationRegex: "Product:",
        },
      },
    ],
  },

  // ======================================
  // --- WEB DEVELOPMENT (3 TECHNOLOGIES) ---
  // ======================================

  // 7. HTML
  {
    id: "html",
    name: "HTML",
    category: "web_dev",
    iconName: "Layout",
    description: "HyperText Markup Language: the fundamental semantic skeleton of all web sites.",
    color: "#E34F26",
    badge: "Web Skeleton",
    lessons: [
      {
        id: "html-intro-1",
        moduleTitle: "1. Introduction & HTML Skeleton",
        lessonTitle: "Document Structure & Headings",
        description: "Understand HTML tags, DOCTYPE declaration, body containers, and headings.",
        steps: {
          title: "HTML Skeleton & Structure",
          learnText: "HTML (HyperText Markup Language) defines the structure of web content using elements enclosed in opening and closing tags (e.g. `<h1>Title</h1>`, `<p>Paragraph</p>`). Every web document starts with `<!DOCTYPE html>` followed by `<html>`, `<head>`, and `<body>` tags.",
          codeExample: `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 20px; }
    h1 { color: #38bdf8; }
  </style>
</head>
<body>
  <h1>Adesua Digital Studio</h1>
  <p>Building real web interfaces with semantic markup.</p>
  <span>Powered by Amineva Global</span>
</body>
</html>`,
          understandText: "- `<h1>` to `<h6>` represent document heading hierarchy.\n- `<p>` wraps blocks of text.\n- `<span>` groups inline text.",
          starterCode: `<!DOCTYPE html>
<html>
<body>
  <h1>Adesua Code Practice</h1>
  <p>Learn web development step-by-step.</p>
</body>
</html>
`,
          challengeInstruction: "Add an <h2> element below the heading that says 'HTML & CSS Code Practice'.",
          challengeHint: "Add <h2>HTML & CSS Code Practice</h2>",
          expectedOutput: "Adesua Code Practice",
          validationRegex: "Adesua Code Practice",
        },
      },
      {
        id: "html-attrs-2",
        moduleTitle: "2. Elements & Attributes",
        lessonTitle: "HTML Attributes & Data Formatting",
        description: "Learn how attributes (id, class, src, href) store element metadata and configure behavior.",
        steps: {
          title: "Attributes: HTML Metadata Variables",
          learnText: "Attributes provide additional configuration data to HTML tags (e.g. `<a href=\"...\">`, `<img src=\"...\">`, `<div class=\"...\">`). Think of attributes as variables attached directly to HTML elements to define styling and link destinations.",
          codeExample: `<div id="profile-card" class="card" style="font-family: sans-serif; padding: 15px; border: 1px solid #ccc; border-radius: 8px;">
  <h2 style="color: #5b3e96; margin-top: 0;">Ama Mensah</h2>
  <p>Web Developer Learner</p>
  <a href="https://adesua.edu" target="_blank" style="color: #e87a24; font-weight: bold;">View Profile Link</a>
</div>`,
          understandText: "- Attributes are written inside the opening tag: `name=\"value\"`.\n- `class` groups multiple elements for CSS styling.\n- `href` specifies hyperlink destinations.",
          starterCode: `<!DOCTYPE html>
<html>
<body>
  <div class="banner">
    <h2>Adesua Badge</h2>
    <a href="#">Learn More</a>
  </div>
</body>
</html>
`,
          challengeInstruction: "Add class='btn' and target='_blank' to the anchor tag.",
          challengeHint: "<a href=\"#\" class=\"btn\" target=\"_blank\">Learn More</a>",
          expectedOutput: "Adesua Badge",
          validationRegex: "Adesua Badge",
        },
      },
      {
        id: "html-forms-3",
        moduleTitle: "3. Forms & User Interaction",
        lessonTitle: "Inputs, Forms & Buttons",
        description: "Create interactive user registration forms with inputs, textareas, and submit buttons.",
        steps: {
          title: "Interactive Web Forms",
          learnText: "Forms capture user input using `<form>`, `<input>`, `<label>`, `<textarea>`, and `<button>` controls.",
          codeExample: `<form style="font-family: sans-serif; max-w-sm; border: 1px solid #ddd; padding: 15px; border-radius: 8px;">
  <label style="display: block; font-weight: bold; margin-bottom: 5px;">Student Name:</label>
  <input type="text" placeholder="Enter full name" style="width: 100%; padding: 8px; margin-bottom: 10px;" />
  <button type="submit" style="background: #5b3e96; color: white; border: none; padding: 8px 16px; border-radius: 4px;">Submit Profile</button>
</form>`,
          understandText: "- `<input type=\"text\">` captures text input.\n- `<button type=\"submit\">` submits form data.",
          starterCode: `<!DOCTYPE html>
<html>
<body>
  <h2>Learner Feedback Form</h2>
  <form>
    <label>Email Address:</label><br>
    <input type="email" placeholder="student@adesua.edu"><br><br>
    <button type="button">Send Feedback</button>
  </form>
</body>
</html>
`,
          challengeInstruction: "Add a textarea element for user comments inside the form.",
          challengeHint: "<textarea placeholder=\"Enter comments\"></textarea>",
          expectedOutput: "Learner Feedback Form",
          validationRegex: "Learner Feedback Form",
        },
      },
      {
        id: "html-semantic-4",
        moduleTitle: "4. Semantic HTML5 Layouts",
        lessonTitle: "Header, Nav, Main & Footer",
        description: "Structure websites using modern semantic layout tags for accessibility and SEO.",
        steps: {
          title: "Semantic HTML5 Elements",
          learnText: "Semantic HTML tags (`<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`) clearly describe their meaning to browsers and accessibility engines.",
          codeExample: `<header style="background: #1e293b; color: white; padding: 15px; text-align: center;">
  <h2>Adesua Digital Academy</h2>
  <nav style="display: flex; gap: 15px; justify-content: center; font-size: 14px;">
    <a href="#" style="color: #38bdf8;">Home</a>
    <a href="#" style="color: #38bdf8;">Courses</a>
  </nav>
</header>`,
          understandText: "- Semantic tags replace generic `<div>` soup for clear page outlines.",
          starterCode: `<!DOCTYPE html>
<html>
<body>
  <header>
    <h1>Portal Header</h1>
  </header>
  <main>
    <p>Main Portal Content Area</p>
  </main>
  <footer>
    <p>© 2026 Amineva Global</p>
  </footer>
</body>
</html>
`,
          challengeInstruction: "Add a nav element inside header with 2 links ('Dashboard' and 'Settings').",
          challengeHint: "<nav><a href=\"#\">Dashboard</a> <a href=\"#\">Settings</a></nav>",
          expectedOutput: "Portal Header",
          validationRegex: "Portal Header",
        },
      },
    ],
  },

  // 8. CSS
  {
    id: "css",
    name: "CSS",
    category: "web_dev",
    iconName: "Palette",
    description: "Cascading Style Sheets: design, responsive layouts, colors, flexbox, and keyframe animations.",
    color: "#1572B6",
    badge: "Web Styling",
    lessons: [
      {
        id: "css-intro-1",
        moduleTitle: "1. Modern Styling & Selectors",
        lessonTitle: "CSS Rules, Classes & Colors",
        description: "Understand CSS syntax rules, class selectors, fonts, and box padding.",
        steps: {
          title: "CSS Foundations & Selectors",
          learnText: "CSS (Cascading Style Sheets) controls the visual presentation of HTML elements. CSS rules consist of a selector and declaration blocks specifying properties like `color`, `background-color`, `font-family`, and `padding`.",
          codeExample: `<style>
  .card-container {
    background: #5b3e96;
    color: white;
    padding: 20px;
    border-radius: 12px;
    font-family: system-ui, sans-serif;
  }
  .card-title { font-size: 20px; font-weight: bold; margin-bottom: 5px; }
</style>

<div class="card-container">
  <div class="card-title">Adesua Design Studio</div>
  <p>Styling web elements with modern CSS rules.</p>
</div>`,
          understandText: "- `.class-name` targets elements with matching class attributes.\n- Properties terminate with semicolons `;`.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    .banner {
      background: #0f172a;
      color: #38bdf8;
      padding: 15px;
      font-family: sans-serif;
    }
  </style>
</head>
<body>
  <div class="banner">
    <h2>Adesua Styling Environment</h2>
  </div>
</body>
</html>
`,
          challengeInstruction: "Add border-radius: 8px; inside .banner rule.",
          challengeHint: "Inside .banner { add border-radius: 8px; }",
          expectedOutput: "Adesua Styling Environment",
          validationRegex: "Adesua Styling Environment",
        },
      },
      {
        id: "css-vars-2",
        moduleTitle: "2. Gradients & CSS Variables",
        lessonTitle: "Linear Gradients & Custom Properties",
        description: "Use CSS variables (--brand-color) and linear gradients to build modern design tokens.",
        steps: {
          title: "CSS Custom Variables & Gradients",
          learnText: "CSS Variables (Custom Properties) `--variable-name: value;` allow storing reusable style tokens across your design system. Access them using `var(--variable-name)`.",
          codeExample: `<style>
  :root {
    --brand-primary: #5b3e96;
    --brand-accent: #e87a24;
  }
  .hero {
    background: linear-gradient(135deg, var(--brand-primary) 0%, #3b0764 100%);
    color: white;
    padding: 25px;
    border-radius: 12px;
    font-family: sans-serif;
  }
  .accent-badge { background: var(--brand-accent); padding: 4px 8px; border-radius: 4px; font-size: 12px; }
</style>

<div class="hero">
  <h2>Gradient Design Studio</h2>
  <span class="accent-badge">Amineva Token</span>
</div>`,
          understandText: "- `:root` holds global variable tokens accessible everywhere.\n- `linear-gradient()` creates smooth color blends.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    :root {
      --main-bg: #5b3e96;
    }
    .box {
      background-color: var(--main-bg);
      color: white;
      padding: 20px;
      font-family: sans-serif;
    }
  </style>
</head>
<body>
  <div class="box">CSS Variable Powered Container</div>
</body>
</html>
`,
          challengeInstruction: "Change --main-bg to #e87a24 and run the code.",
          challengeHint: "Set --main-bg: #e87a24;",
          expectedOutput: "Variable Powered Container",
          validationRegex: "Variable Powered Container",
        },
      },
      {
        id: "css-grid-3",
        moduleTitle: "3. Layout Engines: Flexbox & Grid",
        lessonTitle: "Flexbox Alignment & CSS Grid",
        description: "Master modern 1D and 2D layout engines for responsive web design.",
        steps: {
          title: "Flexbox & Grid Systems",
          learnText: "`display: flex` aligns elements in one direction (rows/columns), while `display: grid` arranges items in two-dimensional grid layouts.",
          codeExample: `<style>
  .grid-layout {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    font-family: sans-serif;
  }
  .grid-card { background: #5b3e96; color: white; padding: 15px; text-align: center; border-radius: 8px; }
</style>
<div class="grid-layout">
  <div class="grid-card">Card 1</div>
  <div class="grid-card">Card 2</div>
  <div class="grid-card">Card 3</div>
</div>`,
          understandText: "- `repeat(3, 1fr)` creates 3 equal columns.\n- `gap` defines spacing between elements.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    .flex-row {
      display: flex;
      justify-content: space-between;
      background: #1e293b;
      color: white;
      padding: 15px;
      font-family: sans-serif;
    }
  </style>
</head>
<body>
  <div class="flex-row">
    <div>Left Item</div>
    <div>Right Item</div>
  </div>
</body>
</html>
`,
          challengeInstruction: "Add align-items: center; to .flex-row.",
          challengeHint: "Inside .flex-row { add align-items: center; }",
          expectedOutput: "Left Item",
          validationRegex: "Left Item",
        },
      },
      {
        id: "css-animation-4",
        moduleTitle: "4. Motion & Animation",
        lessonTitle: "Keyframe Animations & Hover Effects",
        description: "Bring user interfaces to life with keyframe animations and smooth transitions.",
        steps: {
          title: "CSS Keyframes & Transitions",
          learnText: "CSS `@keyframes` animate elements between visual key states. `transition` smoothly animates property changes over a set duration.",
          codeExample: `<style>
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.05); }
    100% { transform: scale(1); }
  }
  .animated-badge {
    animation: pulse 2s infinite ease-in-out;
    background: #e87a24;
    color: white;
    padding: 15px;
    border-radius: 10px;
    text-align: center;
    font-family: sans-serif;
  }
</style>
<div class="animated-badge">Pulse Animated Badge</div>`,
          understandText: "- `@keyframes name` defines keyframe stages (0% to 100%).\n- `transition: transform 0.3s;` smoothly interpolates hover states.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    .btn {
      background: #5b3e96;
      color: white;
      padding: 12px 24px;
      border: none;
      border-radius: 8px;
      transition: background 0.3s;
      font-family: sans-serif;
    }
    .btn:hover { background: #4c2885; }
  </style>
</head>
<body>
  <button class="btn">Hover Button</button>
</body>
</html>
`,
          challengeInstruction: "Add transform: scale(1.05); inside .btn:hover.",
          challengeHint: "Inside .btn:hover { add transform: scale(1.05); }",
          expectedOutput: "Hover Button",
          validationRegex: "Hover Button",
        },
      },
    ],
  },

  // 9. PHP
  {
    id: "php",
    name: "PHP",
    category: "web_dev",
    iconName: "Globe",
    description: "Popular server-side scripting language powering dynamic web sites, CMS engines, and databases.",
    color: "#777BB4",
    badge: "Server-Side Web",
    lessons: [
      {
        id: "php-intro-1",
        moduleTitle: "1. Introduction & Server Scripting",
        lessonTitle: "PHP Execution Tags & echo",
        description: "Understand PHP server-side execution tags, echo statements, and HTML embedding.",
        steps: {
          title: "PHP Execution & Output",
          learnText: "PHP (Hypertext Preprocessor) is a widely used server-side scripting language. PHP code runs on the web server inside `<?php ... ?>` tags, and output is rendered directly into HTML using `echo`.",
          codeExample: `<?php
// Welcome to Adesua PHP Studio
echo "<h1>Welcome to PHP Programming!</h1>";
echo "<p>Server-side execution environment.</p>";
echo "<p>Powered by Amineva Global</p>";
?>`,
          understandText: "- `<?php` opens a PHP script block and `?>` closes it.\n- `echo` outputs strings or HTML markup to the browser.\n- Every PHP statement ends with a semicolon `;`.",
          starterCode: `<?php
echo "<h2>Adesua PHP Code Practice</h2>";
echo "<p>Dynamic server processing.</p>";
?>
`,
          challengeInstruction: "Add an echo statement printing: '<p>Powered by Amineva Global</p>'.",
          challengeHint: "echo \"<p>Powered by Amineva Global</p>\";",
          expectedOutput: "Adesua PHP Code Practice",
          validationRegex: "Adesua PHP Code Practice",
        },
      },
      {
        id: "php-vars-2",
        moduleTitle: "2. Variables & Data Types",
        lessonTitle: "$ Variable Prefix & Concatenation",
        description: "Master PHP variable declaration syntax ($name), string concatenation (.), and types.",
        steps: {
          title: "PHP Variables & Concatenation",
          learnText: "In PHP, all variables must begin with a dollar sign (`$variableName`). PHP dynamically detects data types. Combine strings using the dot (`.`) concatenation operator.",
          codeExample: `<?php
$studentName = "Ama Mensah";
$completedCourses = 4;
$isCertified = true;

echo "Student: " . $studentName . "<br>";
echo "Completed: " . $completedCourses . " courses<br>";
echo "Certified: " . ($isCertified ? "Yes" : "No");
?>`,
          understandText: "- All PHP variables start with `$` (e.g. `$studentName`).\n- Use the dot `.` operator to join strings together in PHP.",
          starterCode: `<?php
$title = "Adesua Code Practice";
$version = 2.0;

echo "Title: " . $title . "<br>";
echo "Version: " . $version;
?>
`,
          challengeInstruction: "Add $author = 'Amineva Global'; and echo 'Author: ' . $author;",
          challengeHint: "$author = \"Amineva Global\"; echo \"<br>Author: \" . $author;",
          expectedOutput: "Title:",
          validationRegex: "Title:",
        },
      },
      {
        id: "php-control-3",
        moduleTitle: "3. Control Flow & Logic",
        lessonTitle: "If-Else Decision Making",
        description: "Branch server logic execution paths using PHP if, elseif, and else conditionals.",
        steps: {
          title: "PHP Decision Making",
          learnText: "PHP uses `if`, `elseif`, and `else` statements to execute code blocks based on evaluated conditions.",
          codeExample: `<?php
$score = 85;

if ($score >= 80) {
    echo "Result: Distinction Passed";
} elseif ($score >= 50) {
    echo "Result: Regular Pass";
} else {
    echo "Result: Retake Required";
}
?>`,
          understandText: "- `elseif` (one word) tests secondary conditions in PHP.",
          starterCode: `<?php
$userRole = "admin";

if ($userRole === "admin") {
    echo "Access: Administrator Dashboard";
} else {
    echo "Access: Learner Portal";
}
?>
`,
          challengeInstruction: "Change $userRole to 'student' and verify the Learner Portal output.",
          challengeHint: "Set $userRole = \"student\";",
          expectedOutput: "Access:",
          validationRegex: "Access:",
        },
      },
      {
        id: "php-arrays-4",
        moduleTitle: "4. Arrays & Server Functions",
        lessonTitle: "Associative Arrays & Foreach Loops",
        description: "Store key-value data in associative arrays and iterate using foreach loops.",
        steps: {
          title: "PHP Associative Arrays & Foreach",
          learnText: "Associative arrays store key-value pairs (`'key' => 'value'`). Iterate over array elements using `foreach ($array as $key => $val)`.",
          codeExample: `<?php
$student = [
    "name" => "Kofi Mensah",
    "course" => "PHP Code Practice",
    "status" => "Active"
];

foreach ($student as $k => $v) {
    echo $k . ": " . $v . "<br>";
}
?>`,
          understandText: "- `['key' => 'value']` creates key-value associative arrays.\n- `foreach` loops automatically iterate through each key-value pair.",
          starterCode: `<?php
$courses = ["PHP Code Practice", "JavaScript Essentials", "Python Foundations"];

foreach ($courses as $c) {
    echo "Course: " . $c . "<br>";
}
?>
`,
          challengeInstruction: "Add 'HTML & CSS Design' to the $courses array.",
          challengeHint: "$courses = [\"PHP Code Practice\", \"JavaScript Essentials\", \"Python Foundations\", \"HTML & CSS Design\"];",
          expectedOutput: "Course:",
          validationRegex: "Course:",
        },
      },
    ],
  },
];

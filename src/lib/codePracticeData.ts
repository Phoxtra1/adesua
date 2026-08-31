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
      {
        id: "py-loops-3",
        moduleTitle: "3. Data Iteration",
        lessonTitle: "Loops & Lists",
        description: "Process collections of scores and iterate through items using for loops.",
        steps: {
          title: "For Loops & List Processing",
          learnText: "Python lists store multiple items in order `[item1, item2]`. A `for` loop iterates through each element automatically.",
          codeExample: `scores = [85, 92, 78, 90]
total = 0

for score in scores:
    total += score

print("Total Sum:", total)
print("Average:", total / len(scores))`,
          understandText: "- `for x in list:` loops over each value.\n- `len(list)` returns the total count of items.",
          starterCode: `# Calculate total student score
marks = [10, 20, 30]
sum_marks = 0

for m in marks:
    sum_marks += m

print("Sum:", sum_marks)
`,
          challengeInstruction: "Add 40 to the marks list and print the new sum.",
          challengeHint: "Change marks = [10, 20, 30, 40].",
          expectedOutput: "Sum:",
          validationRegex: "Sum:",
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
      {
        id: "js-functions-2",
        moduleTitle: "2. Modular Logic",
        lessonTitle: "Functions & Arrow Syntax",
        description: "Build reusable functions and modern ES6 arrow functions for calculations.",
        steps: {
          title: "Functions & Parameters",
          learnText: "Functions encapsulate logic. Modern JavaScript uses arrow syntax `const add = (a, b) => a + b;`.",
          codeExample: `const formatUser = (name, role) => \`User: \${name} (\${role})\`;

console.log(formatUser("Ama", "Student"));
console.log(formatUser("Kojo", "Instructor"));`,
          understandText: "- `(args) => expression` creates a concise arrow function.\n- `return` sends a result back.",
          starterCode: `// Define a function that calculates total bill
const calculateTotal = (price, taxRate) => price + (price * taxRate);

const itemPrice = 100;
const tax = 0.15;
console.log("Total Amount:", calculateTotal(itemPrice, tax));
`,
          challengeInstruction: "Call calculateTotal with price 200 and tax 0.20 and print the result.",
          challengeHint: "console.log('Total:', calculateTotal(200, 0.20));",
          expectedOutput: "Total Amount:",
          validationRegex: "Total Amount:",
        },
      },
      {
        id: "js-arrays-3",
        moduleTitle: "3. Data Collections",
        lessonTitle: "Array Filtering & Mapping",
        description: "Transform arrays using map, filter, and modern array methods.",
        steps: {
          title: "Array Methods",
          learnText: "`filter()` extracts items matching a condition, and `map()` transforms each item in an array.",
          codeExample: `const scores = [45, 82, 90, 60, 30];
const passing = scores.filter(s => s >= 50);

console.log("Passing Scores:", passing);`,
          understandText: "- `.filter(fn)` returns a new array with matching elements.",
          starterCode: `const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map(n => n * 2);

console.log("Doubled Values:", doubled);
`,
          challengeInstruction: "Filter numbers to keep only values greater than 2.",
          challengeHint: "const filtered = numbers.filter(n => n > 2); console.log(filtered);",
          expectedOutput: "Doubled Values:",
          validationRegex: "Doubled Values:",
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
      {
        id: "ts-generics-2",
        moduleTitle: "2. Advanced Types",
        lessonTitle: "Generic Functions",
        description: "Write reusable functions that work with multiple data types safely.",
        steps: {
          title: "Generics in Action",
          learnText: "Generics `<T>` allow functions to work across different data types while preserving full type safety.",
          codeExample: `function wrapInArray<T>(item: T): T[] {
  return [item];
}

console.log(wrapInArray<string>("Adesua"));
console.log(wrapInArray<number>(100));`,
          understandText: "- `<T>` acts as a placeholder for any specified type.",
          starterCode: `function getFirstItem<T>(arr: T[]): T {
  return arr[0];
}

const names: string[] = ["Ama", "Kofi", "Abena"];
console.log("First Name:", getFirstItem(names));
`,
          challengeInstruction: "Call getFirstItem with an array of numbers [10, 20, 30] and print the output.",
          challengeHint: "const nums = [10, 20, 30]; console.log(getFirstItem(nums));",
          expectedOutput: "First Name:",
          validationRegex: "First Name:",
        },
      },
      {
        id: "ts-unions-3",
        moduleTitle: "3. Type Guards",
        lessonTitle: "Union Types & Narrowing",
        description: "Handle multiple possible data types safely with union types.",
        steps: {
          title: "Unions & Type Narrowing",
          learnText: "Union types `string | number` allow variables to hold values of different types.",
          codeExample: `type Status = "pending" | "approved" | "rejected";

function printStatus(s: Status) {
  console.log("Current Status:", s.toUpperCase());
}

printStatus("approved");`,
          understandText: "- `type A | B` restricts values to only valid union choices.",
          starterCode: `type Result = { success: true; data: string } | { success: false; error: string };

const res: Result = { success: true, data: "User verified" };
if (res.success) {
  console.log("Data:", res.data);
}
`,
          challengeInstruction: "Create an error result object and print its error message.",
          challengeHint: "const errRes: Result = { success: false, error: 'Access denied' };",
          expectedOutput: "Data:",
          validationRegex: "Data:",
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
      {
        id: "java-methods-2",
        moduleTitle: "2. Methods & Parameters",
        lessonTitle: "Static Methods & Calculations",
        description: "Create static methods in Java to calculate and process values.",
        steps: {
          title: "Java Method Declarations",
          learnText: "Methods define reusable blocks of code inside Java classes. Return types must be explicitly declared (`int`, `double`, `String`, or `void`).",
          codeExample: `public class Main {
    public static int multiply(int a, int b) {
        return a * b;
    }
    public static void main(String[] args) {
        System.out.println("Product: " + multiply(6, 7));
    }
}`,
          understandText: "- Method syntax: `public static returnType methodName(params)`.",
          starterCode: `public class Main {
    public static double addTax(double amount) {
        return amount * 1.15;
    }
    public static void main(String[] args) {
        double price = 100.0;
        System.out.println("Total with Tax: " + addTax(price));
    }
}
`,
          challengeInstruction: "Call addTax with price 250.0 and output the result.",
          challengeHint: "System.out.println(\"Total: \" + addTax(250.0));",
          expectedOutput: "Total with Tax:",
          validationRegex: "Total with Tax:",
        },
      },
      {
        id: "java-classes-3",
        moduleTitle: "3. Object-Oriented Java",
        lessonTitle: "Classes & Constructors",
        description: "Instantiate objects from custom classes in Java.",
        steps: {
          title: "Java Objects",
          learnText: "Classes serve as blueprints for objects. Fields store data, and constructors initialize objects.",
          codeExample: `class Student {
    String name;
    Student(String n) { name = n; }
}

public class Main {
    public static void main(String[] args) {
        Student s = new Student("Ama");
        System.out.println("Student Name: " + s.name);
    }
}`,
          understandText: "- `new Student(\"Ama\")` allocates a new object in memory.",
          starterCode: `class Book {
    String title;
    Book(String t) { title = t; }
}

public class Main {
    public static void main(String[] args) {
        Book b = new Book("Adesua Java Guide");
        System.out.println("Book Title: " + b.title);
    }
}
`,
          challengeInstruction: "Create a second book instance with title 'Mastering Programming' and print it.",
          challengeHint: "Book b2 = new Book(\"Mastering Programming\"); System.out.println(b2.title);",
          expectedOutput: "Book Title:",
          validationRegex: "Book Title:",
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
      {
        id: "cpp-logic-2",
        moduleTitle: "2. Functions & Control",
        lessonTitle: "Functions & Logic",
        description: "Write C++ functions with parameters and return values.",
        steps: {
          title: "C++ Function Structure",
          learnText: "C++ functions must be declared before main or prototyped at the top of the file.",
          codeExample: `#include <iostream>

int square(int x) {
    return x * x;
}

int main() {
    std::cout << "Square of 5: " << square(5) << std::endl;
    return 0;
}`,
          understandText: "- Return type `int` specifies the function output.",
          starterCode: `#include <iostream>

int max(int a, int b) {
    return (a > b) ? a : b;
}

int main() {
    std::cout << "Max value: " << max(10, 20) << std::endl;
    return 0;
}
`,
          challengeInstruction: "Call max(50, 30) and print the resulting maximum.",
          challengeHint: "std::cout << max(50, 30) << std::endl;",
          expectedOutput: "Max value:",
          validationRegex: "Max value:",
        },
      },
      {
        id: "cpp-arrays-3",
        moduleTitle: "3. Memory & Collections",
        lessonTitle: "Arrays & Iteration",
        description: "Work with stack-allocated arrays and loops in C++.",
        steps: {
          title: "Fixed Arrays in C++",
          learnText: "Arrays store fixed-size sequential elements of the same type.",
          codeExample: `#include <iostream>

int main() {
    int scores[3] = {90, 85, 95};
    for (int i = 0; i < 3; i++) {
        std::cout << "Score " << i + 1 << ": " << scores[i] << std::endl;
    }
    return 0;
}`,
          understandText: "- `scores[i]` accesses element at index `i` (0-indexed).",
          starterCode: `#include <iostream>

int main() {
    int values[4] = {1, 2, 3, 4};
    std::cout << "First: " << values[0] << std::endl;
    std::cout << "Last: " << values[3] << std::endl;
    return 0;
}
`,
          challengeInstruction: "Print the sum of values[0] and values[1].",
          challengeHint: "std::cout << (values[0] + values[1]) << std::endl;",
          expectedOutput: "First:",
          validationRegex: "First:",
        },
      },
    ],
  },
  {
    id: "csharp",
    name: "C#",
    category: "programming",
    iconName: "Cpu",
    description: "Modern, strongly-typed language for .NET development, cloud apps, and Unity games.",
    color: "#239120",
    badge: "Object-Oriented",
    lessons: [
      {
        id: "cs-basics-1",
        moduleTitle: "1. C# Essentials",
        lessonTitle: "Console & Variables",
        description: "Learn C# program structure and Console.WriteLine output statements.",
        steps: {
          title: "C# Program Entry Point",
          learnText: "In C#, output is written using `Console.WriteLine()`. Variables require explicit type definitions (`string`, `int`, `double`).",
          codeExample: `using System;

class Program {
    static void Main() {
        string app = "Adesua C# Environment";
        Console.WriteLine("Welcome to " + app);
        Console.WriteLine("Powered by Amineva Global");
    }
}`,
          understandText: "- `Console.WriteLine()` prints text to standard output.\n- `using System;` provides access to core .NET utility classes.",
          starterCode: `using System;

class Program {
    static void Main() {
        string platform = "Adesua";
        int totalCourses = 8;

        Console.WriteLine("Platform Name: " + platform);
        Console.WriteLine("Total Courses: " + totalCourses);
    }
}
`,
          challengeInstruction: "Add Console.WriteLine(\"Powered by Amineva Global\"); inside the Main method.",
          challengeHint: "Add Console.WriteLine(\"Powered by Amineva Global\"); before the closing brace.",
          expectedOutput: "Platform Name:",
          validationRegex: "Platform Name:|Amineva Global",
        },
      },
      {
        id: "cs-conditionals-2",
        moduleTitle: "2. Control Flow",
        lessonTitle: "If-Else Logic",
        description: "Write conditional branch logic in C#.",
        steps: {
          title: "C# Decision Making",
          learnText: "Use `if`, `else if`, and `else` to control code execution flow.",
          codeExample: `using System;

class Program {
    static void Main() {
        int mark = 85;
        if (mark >= 80) {
            Console.WriteLine("Grade: Distinction");
        } else {
            Console.WriteLine("Grade: Pass");
        }
    }
}`,
          understandText: "- Curly braces `{}` group statement blocks together.",
          starterCode: `using System;

class Program {
    static void Main() {
        int age = 18;
        if (age >= 18) {
            Console.WriteLine("Status: Eligible Learner");
        } else {
            Console.WriteLine("Status: Youth Learner");
        }
    }
}
`,
          challengeInstruction: "Change age to 16 and run to verify the Youth Learner output.",
          challengeHint: "Set int age = 16;",
          expectedOutput: "Status:",
          validationRegex: "Status:",
        },
      },
      {
        id: "cs-methods-3",
        moduleTitle: "3. Methods & Classes",
        lessonTitle: "Static Methods & Calculations",
        description: "Organize C# logic into reusable static methods.",
        steps: {
          title: "C# Method Calls",
          learnText: "Static methods belong to the class and can be invoked directly inside `Main()`.",
          codeExample: `using System;

class Program {
    static int Add(int a, int b) {
        return a + b;
    }
    static void Main() {
        Console.WriteLine("Sum: " + Add(15, 25));
    }
}`,
          understandText: "- `static int Add(int a, int b)` returns an integer sum.",
          starterCode: `using System;

class Program {
    static double Multiply(double x, double y) {
        return x * y;
    }
    static void Main() {
        Console.WriteLine("Result: " + Multiply(4.0, 5.0));
    }
}
`,
          challengeInstruction: "Call Multiply(10.0, 10.0) and print the output.",
          challengeHint: "Console.WriteLine(\"Result: \" + Multiply(10.0, 10.0));",
          expectedOutput: "Result:",
          validationRegex: "Result:",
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
      {
        id: "html-forms-2",
        moduleTitle: "2. User Interactivity",
        lessonTitle: "Forms & Input Controls",
        description: "Create interactive user registration forms with input fields and buttons.",
        steps: {
          title: "HTML Form Elements",
          learnText: "Forms collect user input using `<form>`, `<input>`, `<label>`, and `<button>` controls.",
          codeExample: `<form style="font-family: sans-serif; max-w-sm; border: 1px solid #ccc; padding: 15px; border-radius: 8px;">
  <label style="display: block; font-weight: bold; margin-bottom: 5px;">Student Name:</label>
  <input type="text" placeholder="Enter full name" style="width: 100%; padding: 8px; margin-bottom: 12px; border-radius: 4px; border: 1px solid #ddd;" />
  <button type="submit" style="background: #5b3e96; color: white; border: none; padding: 8px 16px; border-radius: 4px;">Submit Profile</button>
</form>`,
          understandText: "- `<input type=\"text\">` captures text input.\n- `<button type=\"submit\">` triggers form submission.",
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
          challengeHint: "<textarea placeholder=\"Enter your comments\"></textarea>",
          expectedOutput: "Learner Feedback Form",
          validationRegex: "Learner Feedback Form",
        },
      },
      {
        id: "html-semantic-3",
        moduleTitle: "3. Page Layouts",
        lessonTitle: "Semantic Headers & Navigation",
        description: "Structure websites using nav, header, section, and footer elements.",
        steps: {
          title: "Semantic HTML5 Elements",
          learnText: "HTML5 semantic elements specify the meaning of web content to browsers and screen readers.",
          codeExample: `<header style="background: #1e293b; color: white; padding: 15px; text-align: center;">
  <h2>Adesua Digital Academy</h2>
  <nav style="display: flex; gap: 15px; justify-content: center; font-size: 14px;">
    <a href="#" style="color: #38bdf8;">Home</a>
    <a href="#" style="color: #38bdf8;">Courses</a>
    <a href="#" style="color: #38bdf8;">Contact</a>
  </nav>
</header>`,
          understandText: "- `<header>`, `<nav>`, `<main>`, and `<footer>` improve SEO and web accessibility.",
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
      {
        id: "css-grid-2",
        moduleTitle: "2. Grid Layouts",
        lessonTitle: "CSS Grid Gallery",
        description: "Master two-dimensional layouts using CSS Grid.",
        steps: {
          title: "2D Layouts with CSS Grid",
          learnText: "`display: grid` with `grid-template-columns` places items into organized columns and rows.",
          codeExample: `<style>
  .grid-container {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    font-family: sans-serif;
  }
  .grid-item { background: #5b3e96; color: white; padding: 20px; text-align: center; border-radius: 8px; }
</style>
<div class="grid-container">
  <div class="grid-item">1</div>
  <div class="grid-item">2</div>
  <div class="grid-item">3</div>
</div>`,
          understandText: "- `repeat(3, 1fr)` creates 3 equal-width columns.\n- `gap` defines spacing between grid cells.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    .gallery {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      font-family: sans-serif;
    }
    .box { background: #3b0764; color: white; padding: 25px; border-radius: 12px; }
  </style>
</head>
<body>
  <div class="gallery">
    <div class="box">Card A</div>
    <div class="box">Card B</div>
  </div>
</body>
</html>
`,
          challengeInstruction: "Change grid-template-columns to repeat(3, 1fr) and add a third card.",
          challengeHint: "Add <div class=\"box\">Card C</div> inside .gallery.",
          expectedOutput: "Card A",
          validationRegex: "Card A",
        },
      },
      {
        id: "css-animation-3",
        moduleTitle: "3. Motion Design",
        lessonTitle: "Keyframe Animations & Transitions",
        description: "Bring web components to life with CSS animations.",
        steps: {
          title: "CSS Motion & Keyframes",
          learnText: "CSS `@keyframes` animate elements smoothly between start and end states.",
          codeExample: `<style>
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.05); }
    100% { transform: scale(1); }
  }
  .pulse-card {
    animation: pulse 2s infinite ease-in-out;
    background: #e87a24;
    color: white;
    padding: 20px;
    border-radius: 12px;
    text-align: center;
    font-family: sans-serif;
  }
</style>
<div class="pulse-card">Animated Adesua Badge</div>`,
          understandText: "- `@keyframes name` specifies animation steps.\n- `animation` attaches keyframes to a CSS selector.",
          starterCode: `<!DOCTYPE html>
<html>
<head>
  <style>
    .fade-box {
      background: #5b3e96;
      color: white;
      padding: 20px;
      border-radius: 10px;
      transition: opacity 0.5s;
      font-family: sans-serif;
    }
    .fade-box:hover { opacity: 0.7; }
  </style>
</head>
<body>
  <div class="fade-box">Hover to Fade Me</div>
</body>
</html>
`,
          challengeInstruction: "Add transform: scale(1.02); to .fade-box:hover.",
          challengeHint: "Inside .fade-box:hover { add transform: scale(1.02); }",
          expectedOutput: "Hover to Fade Me",
          validationRegex: "Hover to Fade Me",
        },
      },
    ],
  },
  {
    id: "php",
    name: "PHP",
    category: "web_dev",
    iconName: "Globe",
    description: "Popular server-side scripting language powering dynamic web apps and database content.",
    color: "#777BB4",
    badge: "Server-Side Web",
    lessons: [
      {
        id: "php-basics-1",
        moduleTitle: "1. Dynamic Server Web",
        lessonTitle: "Echo Output & Variables",
        description: "Learn PHP tags, echo statements, and variable interpolation.",
        steps: {
          title: "PHP Execution Tags",
          learnText: "PHP code is written inside `<?php ... ?>` tags. Output is rendered to HTML using `echo`.",
          codeExample: `<?php
$siteName = "Adesua Portal";
$version = 2.0;

echo "<h1>Welcome to " . $siteName . "</h1>";
echo "<p>Running version: " . $version . "</p>";
echo "<p>Powered by Amineva Global</p>";
?>`,
          understandText: "- `<?php` opens a PHP script block.\n- Variables start with `$` (e.g. `$siteName`).\n- Dot `.` concatenates strings together in PHP.",
          starterCode: `<?php
$title = "Adesua Code Practice";
$author = "Amineva Global";

echo "<h2>" . $title . "</h2>";
echo "<p>Developed by: " . $author . "</p>";
?>
`,
          challengeInstruction: "Add an echo statement printing: '<p>Status: Active Studio</p>'.",
          challengeHint: "Add echo \"<p>Status: Active Studio</p>\"; before ?>.",
          expectedOutput: "Adesua Code Practice",
          validationRegex: "Adesua Code Practice",
        },
      },
      {
        id: "php-arrays-2",
        moduleTitle: "2. Data Arrays",
        lessonTitle: "Associative Arrays & Loops",
        description: "Store key-value data in PHP associative arrays and iterate with foreach.",
        steps: {
          title: "PHP Arrays & Foreach",
          learnText: "Associative arrays store key-value pairs (`'key' => 'value'`). Use `foreach` to iterate over entries.",
          codeExample: `<?php
$learner = [
    "name" => "Kofi Mensah",
    "course" => "Web Development",
    "status" => "Enrolled"
];

foreach ($learner as $key => $val) {
    echo $key . ": " . $val . "<br>";
}
?>`,
          understandText: "- `$arr = ['key' => 'value']` creates an associative array.\n- `foreach ($arr as $k => $v)` loops over key-value pairs.",
          starterCode: `<?php
$courses = ["PHP Masterclass", "JavaScript Essentials", "Python Foundations"];

foreach ($courses as $c) {
    echo "Course: " . $c . "<br>";
}
?>
`,
          challengeInstruction: "Add 'HTML & CSS Design' to the $courses array.",
          challengeHint: "$courses = [\"PHP Masterclass\", \"JavaScript Essentials\", \"Python Foundations\", \"HTML & CSS Design\"];",
          expectedOutput: "Course:",
          validationRegex: "Course:",
        },
      },
      {
        id: "php-functions-3",
        moduleTitle: "3. Server Functions",
        lessonTitle: "Custom Functions & Formatting",
        description: "Write custom PHP functions for reusable server business logic.",
        steps: {
          title: "PHP Function Definitions",
          learnText: "Functions are declared using `function name($param) { return $val; }`.",
          codeExample: `<?php
function formatBadge($label) {
    return "<span style='background:#5b3e96; color:white; padding:4px 8px; border-radius:4px;'>" . $label . "</span>";
}

echo formatBadge("Adesua Verified");
?>`,
          understandText: "- `function name(...)` defines reusable server-side logic.",
          starterCode: `<?php
function calculateDiscount($price, $discountPercent) {
    return $price - ($price * ($discountPercent / 100));
}

$originalPrice = 100;
$finalPrice = calculateDiscount($originalPrice, 20);
echo "Final Discounted Price: $" . $finalPrice;
?>
`,
          challengeInstruction: "Call calculateDiscount with $originalPrice = 200 and discountPercent = 15.",
          challengeHint: "echo calculateDiscount(200, 15);",
          expectedOutput: "Final Discounted Price:",
          validationRegex: "Final Discounted Price:",
        },
      },
    ],
  },
];

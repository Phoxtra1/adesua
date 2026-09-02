import { describe, it, expect } from "vitest";
import { executeCode, getLearnerFriendlyErrorHint, generateWebPreviewDocument } from "../lib/codeExecutionEngine";
import { CODE_PRACTICE_CATALOG } from "../lib/codePracticeData";
import { useCodePractice } from "../lib/codePracticeStore";

describe("Adesua Code Practice Module Tests", () => {
  it("catalog contains supported Version 1 technologies", () => {
    const techIds = CODE_PRACTICE_CATALOG.map((t) => t.id);
    expect(techIds).toContain("python");
    expect(techIds).toContain("javascript");
    expect(techIds).toContain("typescript");
    expect(techIds).toContain("java");
    expect(techIds).toContain("cpp");
    expect(techIds).toContain("html");
    expect(techIds).toContain("css");
  });

  it("separates Programming and Web Development categories accurately", () => {
    const programming = CODE_PRACTICE_CATALOG.filter((t) => t.category === "programming");
    const webDev = CODE_PRACTICE_CATALOG.filter((t) => t.category === "web_dev");

    expect(programming.map((p) => p.id)).toEqual(["python", "javascript", "typescript", "java", "cpp", "csharp"]);
    expect(webDev.map((w) => w.id)).toEqual(["html", "css", "php"]);

    // HTML and CSS must NOT be categorized as programming languages
    expect(programming.find((p) => p.id === "html")).toBeUndefined();
    expect(programming.find((p) => p.id === "css")).toBeUndefined();
  });

  it("executes JavaScript safely in isolated sandbox", async () => {
    const code = `
      const a = 10;
      const b = 20;
      console.log("Sum:", a + b);
    `;
    const res = await executeCode("javascript", code);
    expect(res.success).toBe(true);
    expect(res.stdout).toContain("Sum: 30");
  });

  it("transpiles and executes TypeScript safely", async () => {
    const tsCode = `
      interface Learner {
        name: string;
        score: number;
      }
      const student: Learner = { name: "Kwame", score: 95 };
      console.log(\`Student \${student.name} scored \${student.score}\`);
    `;
    const res = await executeCode("typescript", tsCode);
    expect(res.success).toBe(true);
    expect(res.stdout).toContain("Student Kwame scored 95");
  });

  it("handles Python code execution and outputs correctly", async () => {
    const pyCode = `
learner_name = "Ama"
print("Hello " + learner_name + ", welcome to Adesua")
`;
    const res = await executeCode("python", pyCode);
    expect(res.stdout).toContain("Hello Ama, welcome to Adesua");
  });

  it("handles Java standard output correctly", async () => {
    const javaCode = `
public class Main {
    public static void main(String[] args) {
        System.out.println("Java execution test");
    }
}
`;
    const res = await executeCode("java", javaCode);
    expect(res.stdout).toContain("Java execution test");
  });

  it("handles C++ std::cout output correctly", async () => {
    const cppCode = `
#include <iostream>
int main() {
    std::cout << "C++ execution test" << std::endl;
    return 0;
}
`;
    const res = await executeCode("cpp", cppCode);
    expect(res.stdout).toContain("C++ execution test");
  });

  it("generates learner-friendly error hints for common beginner mistakes", () => {
    const pyIndentErr = getLearnerFriendlyErrorHint("IndentationError: unexpected indent", "python");
    expect(pyIndentErr).toContain("Learner Tip (Python)");
    expect(pyIndentErr).toContain("indentation");

    const jsSyntaxErr = getLearnerFriendlyErrorHint("SyntaxError: Unexpected token ';'", "javascript");
    expect(jsSyntaxErr).toContain("Syntax error!");

    const javaSymbolErr = getLearnerFriendlyErrorHint("error: cannot find symbol", "java");
    expect(javaSymbolErr).toContain("Learner Tip (Java)");
  });

  it("generates safe HTML live web preview documents", () => {
    const html = `<h1>Hello Adesua</h1>`;
    const css = `h1 { color: purple; }`;
    const doc = generateWebPreviewDocument(html, css);

    expect(doc).toContain("<!DOCTYPE html>");
    expect(doc).toContain("<h1>Hello Adesua</h1>");
    expect(doc).toContain("h1 { color: purple; }");
    expect(doc).toContain("ADESUA_CONSOLE_LOG");
  });

  it("manages user drafts, orientation completion, and lesson progress in code practice store", () => {
    const store = useCodePractice.getState();
    store.setActiveTech("python");
    expect(useCodePractice.getState().activeTechId).toBe("python");

    // Test orientation tracking
    expect(store.isOrientationCompleted("python")).toBe(false);
    store.completeOrientation("python");
    expect(useCodePractice.getState().isOrientationCompleted("python")).toBe(true);
    expect(useCodePractice.getState().completedOrientations).toContain("python");

    // Test code saving and challenge completion
    store.setCode("py-intro-1", "print('Custom Draft Code')");
    expect(useCodePractice.getState().userCode["py-intro-1"]).toBe("print('Custom Draft Code')");

    store.completeChallenge("py-intro-1");
    expect(useCodePractice.getState().completedChallenges).toContain("py-intro-1");
    expect(useCodePractice.getState().completedLessons).toContain("py-intro-1");
  });

  it("calculates track completion and certificate state accurately", () => {
    const store = useCodePractice.getState();
    const tech = CODE_PRACTICE_CATALOG.find((t) => t.id === "html");
    if (tech) {
      expect(store.isTrackCompleted("html")).toBe(false);
      tech.lessons.forEach((lesson) => {
        store.completeLesson(lesson.id);
      });
      expect(useCodePractice.getState().isTrackCompleted("html")).toBe(true);
      expect(useCodePractice.getState().getLessonProgress("html")).toBe(100);
    }
  });
});

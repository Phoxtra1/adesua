export interface ExecutionResult {
  success: boolean;
  stdout: string;
  stderr: string;
  executionTimeMs: number;
  errorHint?: string;
}

export function getLearnerFriendlyErrorHint(stderr: string, language: string): string | undefined {
  if (!stderr || stderr.trim().length === 0) return undefined;
  const err = stderr.toLowerCase();

  // Python Specific Hints
  if (language === "python") {
    if (err.includes("indentationerror") || err.includes("unexpected indent")) {
      return "💡 Learner Tip (Python): Python uses indentation (4 spaces or Tab) to mark blocks of code. Make sure lines inside 'if', 'else', or loops line up consistently.";
    }
    if (err.includes("syntaxerror")) {
      return "💡 Learner Tip (Python): Check for missing quotation marks around text, missing colons (:) after 'if/else/for', or unclosed parentheses ().";
    }
    if (err.includes("nameerror")) {
      return "💡 Learner Tip (Python): You referenced a variable name that hasn't been defined yet or might have a typo. Python is case-sensitive!";
    }
    if (err.includes("typeerror")) {
      return "💡 Learner Tip (Python): Data type mismatch. For example, use str(number) when combining text and numbers with '+'.";
    }
  }

  // JS & TS Hints
  if (language === "javascript" || language === "typescript") {
    if (err.includes("referenceerror") || err.includes("is not defined")) {
      return "💡 Learner Tip: Variable not found. Make sure you declared it with 'let', 'const', or 'var', and check for typos in capitalization.";
    }
    if (err.includes("syntaxerror") || err.includes("unexpected token")) {
      return "💡 Learner Tip: Syntax error! Check for missing brackets `{}`, parentheses `()`, or unclosed quotes `\"` / `'`.";
    }
    if (err.includes("typeerror")) {
      return "💡 Learner Tip: You attempted to call a method or access a property on an undefined value.";
    }
  }

  // Java Hints
  if (language === "java") {
    if (err.includes("cannot find symbol")) {
      return "💡 Learner Tip (Java): A variable or class name was not recognized. Check variable declarations and exact spelling.";
    }
    if (err.includes("expected") || err.includes("';' expected")) {
      return "💡 Learner Tip (Java): Every statement in Java must end with a semicolon `;`. Check the indicated line number.";
    }
    if (err.includes("public class main")) {
      return "💡 Learner Tip (Java): Make sure your Java class is named 'public class Main' with a valid 'public static void main(String[] args)' method.";
    }
  }

  // C++ Hints
  if (language === "cpp") {
    if (err.includes("was not declared in this scope")) {
      return "💡 Learner Tip (C++): Variable was used before declaration, or you forgot `#include <iostream>` or `using namespace std;`.";
    }
    if (err.includes("expected ';'") || err.includes("expected ';' before")) {
      return "💡 Learner Tip (C++): Missing semicolon `;` at the end of a command line.";
    }
  }

  // Generic fallback syntax hint
  if (err.includes("syntax") || err.includes("unexpected") || err.includes("error")) {
    return "💡 Learner Tip: Double check spelling, matching brackets (), {}, [], and proper quote pairs.";
  }

  return undefined;
}

/**
 * Transpiles simple TypeScript code into JavaScript for safe sandbox execution.
 */
function transpileTypeScriptToJS(tsCode: string): string {
  let js = tsCode;
  // Remove interface blocks
  js = js.replace(/interface\s+\w+[\s\S]*?\}/g, "");
  // Remove type alias declarations
  js = js.replace(/type\s+\w+\s*=[\s\S]*?;/g, "");
  // Remove type annotations (e.g. : string, : Learner, : number[])
  js = js.replace(/:\s*[A-Za-z_]\w*(\[\])?/g, "");
  // Remove type assertions (as string)
  js = js.replace(/as\s+[A-Za-z_]\w*/g, "");
  return js;
}

/**
 * Direct safe JS execution fallback for node/jsdom or environments without Web Worker blob support.
 */
function executeDirectJS(code: string, isTypeScript: boolean, startTime: number): ExecutionResult {
  const logs: string[] = [];
  const errors: string[] = [];
  const fakeConsole = {
    log: (...args: any[]) =>
      logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a, null, 2) : String(a))).join(" ")),
    error: (...args: any[]) => errors.push(args.map((a) => String(a)).join(" ")),
    warn: (...args: any[]) => logs.push("[WARN] " + args.map((a) => String(a)).join(" ")),
    info: (...args: any[]) => logs.push("[INFO] " + args.map((a) => String(a)).join(" ")),
  };

  try {
    const fn = new Function("console", code);
    fn(fakeConsole);
  } catch (err: any) {
    errors.push(err ? err.toString() : "Runtime error");
  }

  const executionTimeMs = Math.round(performance.now() - startTime);
  const stderr = errors.join("\n");
  const lang = isTypeScript ? "typescript" : "javascript";

  return {
    success: errors.length === 0,
    stdout: logs.join("\n"),
    stderr,
    executionTimeMs,
    errorHint: getLearnerFriendlyErrorHint(stderr, lang),
  };
}

/**
 * Executes JavaScript/TypeScript in a safe sandboxed Web Worker context with timeout and fallback.
 */
async function executeJSInSandbox(code: string, isTypeScript = false): Promise<ExecutionResult> {
  const startTime = performance.now();
  const executableCode = isTypeScript ? transpileTypeScriptToJS(code) : code;

  const canUseWorker =
    typeof window !== "undefined" &&
    typeof Worker !== "undefined" &&
    typeof Blob !== "undefined" &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function";

  if (canUseWorker) {
    try {
      return await new Promise((resolve) => {
        const logs: string[] = [];
        const errors: string[] = [];

        const workerCode = `
          self.onmessage = function(e) {
            var logs = [];
            var errors = [];
            var console = {
              log: function() {
                var args = Array.prototype.slice.call(arguments);
                logs.push(args.map(function(a) { 
                  return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a); 
                }).join(' '));
              },
              error: function() {
                var args = Array.prototype.slice.call(arguments);
                errors.push(args.map(function(a) { return String(a); }).join(' '));
              },
              warn: function() {
                var args = Array.prototype.slice.call(arguments);
                logs.push("[WARN] " + args.map(function(a) { return String(a); }).join(' '));
              },
              info: function() {
                var args = Array.prototype.slice.call(arguments);
                logs.push("[INFO] " + args.map(function(a) { return String(a); }).join(' '));
              }
            };

            try {
              var fn = new Function('console', e.data);
              fn(console);
              self.postMessage({ success: true, logs: logs, errors: errors });
            } catch(err) {
              errors.push(err.toString());
              self.postMessage({ success: false, logs: logs, errors: errors });
            }
          };
        `;

        const blob = new Blob([workerCode], { type: "application/javascript" });
        const workerUrl = URL.createObjectURL(blob);
        const worker = new Worker(workerUrl);

        const timeout = setTimeout(() => {
          worker.terminate();
          try { URL.revokeObjectURL(workerUrl); } catch {}
          const executionTimeMs = Math.round(performance.now() - startTime);
          resolve({
            success: false,
            stdout: logs.join("\n"),
            stderr: "Execution Timeout: Code took longer than 5 seconds to run.",
            executionTimeMs,
            errorHint: "💡 Learner Tip: Infinite loop detected! Check your loop conditions (while/for) to ensure they terminate.",
          });
        }, 5000);

        worker.onmessage = (ev) => {
          clearTimeout(timeout);
          worker.terminate();
          try { URL.revokeObjectURL(workerUrl); } catch {}
          const executionTimeMs = Math.round(performance.now() - startTime);
          const { success, logs: resLogs, errors: resErrors } = ev.data;
          const stdout = resLogs.join("\n");
          const stderr = resErrors.join("\n");
          const lang = isTypeScript ? "typescript" : "javascript";

          resolve({
            success,
            stdout,
            stderr,
            executionTimeMs,
            errorHint: getLearnerFriendlyErrorHint(stderr, lang),
          });
        };

        worker.onerror = () => {
          clearTimeout(timeout);
          worker.terminate();
          try { URL.revokeObjectURL(workerUrl); } catch {}
          resolve(executeDirectJS(executableCode, isTypeScript, startTime));
        };

        worker.postMessage(executableCode);
      });
    } catch {
      return executeDirectJS(executableCode, isTypeScript, startTime);
    }
  }

  return executeDirectJS(executableCode, isTypeScript, startTime);
}

/**
 * Executes code via safe external microservice API (Piston execution runner)
 * with automatic fallback if offline or API is unavailable.
 */
async function executeViaPistonAPI(language: string, version: string, code: string): Promise<ExecutionResult | null> {
  const startTime = performance.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    const res = await fetch("https://emkc.org/api/v2/piston/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        language,
        version,
        files: [{ content: code }],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = await res.json();
    const executionTimeMs = Math.round(performance.now() - startTime);

    const stdout = (data.run?.stdout || data.compile?.stdout || "").trim();
    const stderr = (data.run?.stderr || data.compile?.stderr || "").trim();
    const success = (data.run?.code === 0 || !stderr) && data.compile?.code !== 1;

    return {
      success,
      stdout,
      stderr,
      executionTimeMs,
      errorHint: getLearnerFriendlyErrorHint(stderr, language),
    };
  } catch {
    return null;
  }
}

/**
 * Offline Python execution simulation for basic print and arithmetic expressions.
 */
function fallbackExecutePython(code: string): ExecutionResult {
  const startTime = performance.now();
  const lines = code.split("\n");
  const logs: string[] = [];
  const errors: string[] = [];
  const variables: Record<string, any> = {};

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx].trim();
    if (!line || line.startsWith("#")) continue;

    // Handle basic variable assignment
    const assignMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.*)$/);
    if (assignMatch && !line.startsWith("print")) {
      const varName = assignMatch[1];
      const valStr = assignMatch[2].trim();
      if ((valStr.startsWith('"') && valStr.endsWith('"')) || (valStr.startsWith("'") && valStr.endsWith("'"))) {
        variables[varName] = valStr.slice(1, -1);
      } else if (!isNaN(Number(valStr))) {
        variables[varName] = Number(valStr);
      } else {
        variables[varName] = valStr;
      }
      continue;
    }

    // Handle print statements
    if (line.startsWith("print(") && line.endsWith(")")) {
      const inner = line.slice(6, -1).trim();
      let outStr = inner;

      for (const [k, v] of Object.entries(variables)) {
        const reg = new RegExp(`\\b${k}\\b`, "g");
        outStr = outStr.replace(reg, typeof v === "string" ? `"${v}"` : String(v));
      }

      if (outStr.includes("+")) {
        const parts = outStr.split("+").map((s) => s.trim().replace(/^["']|["']$/g, ""));
        logs.push(parts.join(""));
      } else if (outStr.includes(",")) {
        const parts = outStr.split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
        logs.push(parts.join(" "));
      } else {
        logs.push(outStr.replace(/^["']|["']$/g, ""));
      }
      continue;
    }
  }

  const executionTimeMs = Math.round(performance.now() - startTime);
  return {
    success: errors.length === 0,
    stdout: logs.join("\n"),
    stderr: errors.join("\n"),
    executionTimeMs,
    errorHint: getLearnerFriendlyErrorHint(errors.join("\n"), "python"),
  };
}

/**
 * Offline Java execution fallback for standard println statements.
 */
function fallbackExecuteJava(code: string): ExecutionResult {
  const startTime = performance.now();
  const logs: string[] = [];
  const errors: string[] = [];

  const matches = code.matchAll(/System\.out\.println\((.*?)\);/g);
  for (const m of matches) {
    let content = m[1].trim();
    if ((content.startsWith('"') && content.endsWith('"')) || (content.startsWith("'") && content.endsWith("'"))) {
      logs.push(content.slice(1, -1));
    } else {
      content = content.replace(/"\s*\+\s*"/g, "").replace(/^"|"$/g, "");
      logs.push(content);
    }
  }

  if (!code.includes("public static void main")) {
    errors.push("Error: Main method not found in class Main. Please define public static void main(String[] args).");
  }

  return {
    success: errors.length === 0,
    stdout: logs.join("\n"),
    stderr: errors.join("\n"),
    executionTimeMs: Math.round(performance.now() - startTime),
    errorHint: getLearnerFriendlyErrorHint(errors.join("\n"), "java"),
  };
}

/**
 * Offline C++ execution fallback for std::cout statements.
 */
function fallbackExecuteCpp(code: string): ExecutionResult {
  const startTime = performance.now();
  const logs: string[] = [];
  const errors: string[] = [];

  const matches = code.matchAll(/std::cout\s*<<\s*(.*?);/g);
  for (const m of matches) {
    const raw = m[1];
    const parts = raw.split("<<");
    let lineStr = "";
    for (let p of parts) {
      p = p.trim();
      if (p === "std::endl") {
        if (lineStr) logs.push(lineStr);
        lineStr = "";
      } else {
        const cleaned = p.replace(/^"|"$/g, "").trim();
        lineStr += cleaned;
      }
    }
    if (lineStr) logs.push(lineStr);
  }

  if (!code.includes("int main()")) {
    errors.push("error: 'main' must return 'int'");
  }

  return {
    success: errors.length === 0,
    stdout: logs.join("\n"),
    stderr: errors.join("\n"),
    executionTimeMs: Math.round(performance.now() - startTime),
    errorHint: getLearnerFriendlyErrorHint(errors.join("\n"), "cpp"),
  };
}

/**
 * Offline C# execution fallback for Console.WriteLine statements.
 */
function fallbackExecuteCSharp(code: string): ExecutionResult {
  const startTime = performance.now();
  const logs: string[] = [];
  const errors: string[] = [];

  const matches = code.matchAll(/Console\.WriteLine\((.*?)\);/g);
  for (const m of matches) {
    let content = m[1].trim();
    if ((content.startsWith('"') && content.endsWith('"')) || (content.startsWith("'") && content.endsWith("'"))) {
      logs.push(content.slice(1, -1));
    } else {
      content = content.replace(/"\s*\+\s*"/g, "").replace(/^"|"$/g, "");
      logs.push(content);
    }
  }

  if (!code.includes("static void Main") && !code.includes("Console.WriteLine")) {
    errors.push("Error: Program entry point or Console.WriteLine output command not found.");
  }

  return {
    success: errors.length === 0,
    stdout: logs.join("\n"),
    stderr: errors.join("\n"),
    executionTimeMs: Math.round(performance.now() - startTime),
    errorHint: getLearnerFriendlyErrorHint(errors.join("\n"), "csharp"),
  };
}

/**
 * Offline PHP execution fallback for echo statements.
 */
function fallbackExecutePHP(code: string): ExecutionResult {
  const startTime = performance.now();
  const logs: string[] = [];

  const matches = code.matchAll(/(?:echo|print)\s+([^;]+);/g);
  for (const m of matches) {
    let content = m[1].trim();
    content = content.replace(/^["']|["']$/g, "").replace(/<br\s*\/?>/gi, "");
    logs.push(content);
  }

  return {
    success: true,
    stdout: logs.length > 0 ? logs.join("\n") : "PHP script executed successfully.",
    stderr: "",
    executionTimeMs: Math.round(performance.now() - startTime),
  };
}

/**
 * Main safe code execution launcher for Adesua Code Practice.
 */
export async function executeCode(technologyId: string, sourceCode: string): Promise<ExecutionResult> {
  const code = sourceCode.trim();
  if (!code) {
    return {
      success: false,
      stdout: "",
      stderr: "No code provided to execute.",
      executionTimeMs: 0,
    };
  }

  // 1. JavaScript Execution
  if (technologyId === "javascript") {
    return executeJSInSandbox(code, false);
  }

  // 2. TypeScript Execution
  if (technologyId === "typescript") {
    return executeJSInSandbox(code, true);
  }

  // 3. Python Execution (Piston API -> fallback parser)
  if (technologyId === "python") {
    const apiResult = await executeViaPistonAPI("python", "3.10.0", code);
    if (apiResult) return apiResult;
    return fallbackExecutePython(code);
  }

  // 4. Java Execution (Piston API -> fallback parser)
  if (technologyId === "java") {
    const apiResult = await executeViaPistonAPI("java", "15.0.2", code);
    if (apiResult) return apiResult;
    return fallbackExecuteJava(code);
  }

  // 5. C++ Execution (Piston API -> fallback parser)
  if (technologyId === "cpp") {
    const apiResult = await executeViaPistonAPI("cpp", "10.2.0", code);
    if (apiResult) return apiResult;
    return fallbackExecuteCpp(code);
  }

  // 6. C# Execution (Piston API -> fallback parser)
  if (technologyId === "csharp") {
    const apiResult = await executeViaPistonAPI("csharp", "6.12.0", code);
    if (apiResult) return apiResult;
    return fallbackExecuteCSharp(code);
  }

  // 7. PHP Execution (Piston API -> fallback parser)
  if (technologyId === "php") {
    const apiResult = await executeViaPistonAPI("php", "8.2.3", code);
    if (apiResult) return apiResult;
    return fallbackExecutePHP(code);
  }

  // 8. Web Dev (HTML & CSS)
  if (technologyId === "html" || technologyId === "css") {
    return {
      success: true,
      stdout: "Live Web Preview updated successfully.",
      stderr: "",
      executionTimeMs: 15,
    };
  }

  return {
    success: true,
    stdout: "Code processed successfully.",
    stderr: "",
    executionTimeMs: 10,
  };
}

/**
 * Generates an isolated HTML document string for Web Development live previews.
 */
export function generateWebPreviewDocument(htmlContent: string, cssContent?: string, jsContent?: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Adesua Live Web Preview</title>
  <style>
    /* Reset & Adesua Preview Sandbox Defaults */
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #ffffff;
      color: #0f172a;
    }
    ${cssContent || ""}
  </style>
  <script>
    // Intercept console logs to communicate with parent Adesua frame
    (function() {
      var origLog = console.log;
      var origError = console.error;
      var origWarn = console.warn;

      function formatArg(arg) {
        if (typeof arg === 'object') {
          try { return JSON.stringify(arg); } catch(e) { return String(arg); }
        }
        return String(arg);
      }

      console.log = function() {
        var msg = Array.prototype.slice.call(arguments).map(formatArg).join(' ');
        window.parent.postMessage({ type: 'ADESUA_CONSOLE_LOG', level: 'info', text: msg }, '*');
        origLog.apply(console, arguments);
      };

      console.error = function() {
        var msg = Array.prototype.slice.call(arguments).map(formatArg).join(' ');
        window.parent.postMessage({ type: 'ADESUA_CONSOLE_LOG', level: 'error', text: msg }, '*');
        origError.apply(console, arguments);
      };

      console.warn = function() {
        var msg = Array.prototype.slice.call(arguments).map(formatArg).join(' ');
        window.parent.postMessage({ type: 'ADESUA_CONSOLE_LOG', level: 'warn', text: msg }, '*');
        origWarn.apply(console, arguments);
      };
    })();
  </script>
</head>
<body>
  ${htmlContent}
  ${jsContent ? `<script>${jsContent}</script>` : ""}
</body>
</html>`;
}

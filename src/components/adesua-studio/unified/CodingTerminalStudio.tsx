import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Terminal as TerminalIcon,
  Play,
  RotateCcw,
  Sparkles,
  Code,
  Copy,
  Check,
  Globe,
  Eye,
} from "lucide-react";
import { executeCode, generateWebPreviewDocument, ExecutionResult } from "@/lib/codeExecutionEngine";

const STARTER_CODES: Record<string, { label: string; ext: string; code: string }> = {
  python: {
    label: "Python",
    ext: "py",
    code: `# Adesua Practical Python Terminal
def solve_practical():
    print("Welcome to Adesua Python Practical Studio!")
    
    # Calculate Fibonacci Sequence
    n_terms = 8
    a, b = 0, 1
    fib = []
    for _ in range(n_terms):
        fib.append(a)
        a, b = b, a + b
        
    print(f"Generated Sequence: {fib}")
    return sum(fib)

result = solve_practical()
print(f"Sum of sequence: {result}")
`,
  },
  cpp: {
    label: "C++",
    ext: "cpp",
    code: `#include <iostream>
#include <vector>

int main() {
    std::cout << "Adesua High-Performance C++ Studio" << std::endl;
    std::vector<int> numbers = {10, 20, 30, 40, 50};

    int total = 0;
    for (int n : numbers) {
        total += n;
    }
    std::cout << "Sum calculated: " << total << std::endl;
    return 0;
}
`,
  },
  csharp: {
    label: "C#",
    ext: "cs",
    code: `using System;

class Program {
    static void Main() {
        Console.WriteLine("Adesua Enterprise C# Workspace");
        int a = 15;
        int b = 25;
        Console.WriteLine($"Sum: {a + b}");
    }
}
`,
  },
  java: {
    label: "Java",
    ext: "java",
    code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Adesua Object-Oriented Java Studio");
        int factor = 5;
        for (int i = 1; i <= 5; i++) {
            System.out.println(i + " * " + factor + " = " + (i * factor));
        }
    }
}
`,
  },
  javascript: {
    label: "JavaScript",
    ext: "js",
    code: `// Adesua Interactive JavaScript Workspace
function calculateMetrics() {
  console.log("Initializing Adesua Practical Runtime...");
  
  const dataset = [12, 45, 68, 89, 23, 56, 91];
  const average = dataset.reduce((a, b) => a + b, 0) / dataset.length;
  
  console.log("Raw Dataset:", dataset);
  console.log("Computed Average:", average.toFixed(2));
  console.log("Status: Operational");
}

calculateMetrics();
`,
  },
  typescript: {
    label: "TypeScript",
    ext: "ts",
    code: `// Adesua TypeScript Static Typing Studio
interface LearnerProfile {
  name: string;
  discipline: string;
  tier: "JHS" | "SHS" | "Tertiary" | "Professional";
  masteryScore: number;
}

const learner: LearnerProfile = {
  name: "Adesua Scholar",
  discipline: "Applied Computing",
  tier: "SHS",
  masteryScore: 98
};

console.log("Learner Profile Validated:");
console.log(JSON.stringify(learner, null, 2));
`,
  },
  html: {
    label: "HTML",
    ext: "html",
    code: `<!-- Adesua Web Development Sandbox -->
<div class="card" style="padding: 20px; font-family: sans-serif; background: #0f172a; color: white; border-radius: 12px; border: 1px solid #334155;">
  <h2 style="color: #38bdf8; margin-top: 0;">Adesua Practical Studio</h2>
  <p style="color: #94a3b8;">Universal interactive web playground for modern developers.</p>
  <button style="padding: 8px 16px; background: #10b981; border: none; border-radius: 6px; color: white; font-weight: bold; cursor: pointer;">
    Interactive Button
  </button>
</div>
`,
  },
  css: {
    label: "CSS",
    ext: "css",
    code: `/* Adesua Practical CSS Stylesheet */
.card {
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s ease-in-out;
}
.card:hover {
  transform: translateY(-2px);
}
`,
  },
  php: {
    label: "PHP",
    ext: "php",
    code: `<?php
// Adesua Server-Side PHP Studio
echo "Adesua Backend PHP Runtime active.\\n";
$items = ["Core Logic", "Database Abstraction", "API Gateway"];

foreach ($items as $index => $item) {
    echo ($index + 1) . ". " . $item . "\\n";
}
?>
`,
  },
};

export const CodingTerminalStudio: React.FC = () => {
  const [selectedLanguage, setSelectedLanguage] = useState<string>("python");
  const [code, setCode] = useState<string>(STARTER_CODES.python.code);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"terminal" | "preview">("terminal");
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    "Adesua Terminal Engine v2.4.0 (Interactive Shell Initialized)",
    "Type code in the editor above and click 'Run Code', or type interactive commands below.",
    "Ready for instructions...",
  ]);
  const [cliInput, setCliInput] = useState<string>("");
  const [isCopied, setIsCopied] = useState<boolean>(false);

  const handleLanguageChange = (lang: string) => {
    setSelectedLanguage(lang);
    if (STARTER_CODES[lang]) {
      setCode(STARTER_CODES[lang].code);
    }
    if (lang === "html" || lang === "css") {
      setActiveTab("preview");
    } else {
      setActiveTab("terminal");
    }
    toast.info(`Switched environment to ${STARTER_CODES[lang]?.label || lang}`);
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    const ext = STARTER_CODES[selectedLanguage]?.ext || "txt";
    setTerminalHistory((prev) => [
      ...prev,
      `adesua-exec:~$ ${selectedLanguage} main.${ext}`,
    ]);

    try {
      const res = await executeCode(selectedLanguage, code);
      setExecutionResult(res);

      if (res.stdout) {
        setTerminalHistory((prev) => [...prev, res.stdout]);
      }
      if (res.stderr) {
        setTerminalHistory((prev) => [...prev, `[STDERR]: ${res.stderr}`]);
      }
      if (res.errorHint) {
        setTerminalHistory((prev) => [...prev, res.errorHint]);
      }

      setTerminalHistory((prev) => [
        ...prev,
        `Process finished in ${res.executionTimeMs}ms with exit code ${res.success ? 0 : 1}`,
      ]);

      if (res.success) {
        toast.success(`Execution successful in ${res.executionTimeMs}ms!`);
      } else {
        toast.error("Execution encountered errors. Check terminal output.");
      }
    } catch (err: any) {
      setTerminalHistory((prev) => [...prev, `[RUNTIME ERROR]: ${err?.message || String(err)}`]);
      toast.error("Execution failed.");
    } finally {
      setIsRunning(false);
    }
  };

  const handleCliSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliInput.trim()) return;

    const cmd = cliInput.trim();
    setTerminalHistory((prev) => [...prev, `adesua-cli:~$ ${cmd}`]);

    // Handle interactive REPL commands
    if (cmd === "clear" || cmd === "cls") {
      setTerminalHistory(["Adesua Terminal Engine v2.4.0 (Interactive Shell Initialized)"]);
    } else if (cmd === "help") {
      setTerminalHistory((prev) => [
        ...prev,
        "Available CLI commands:",
        "  run           - Execute active code in editor",
        "  clear         - Clear terminal screen",
        "  version       - Print platform engine version",
        "  eval <expr>   - Evaluate mathematical/JS expression",
      ]);
    } else if (cmd === "run") {
      handleRunCode();
    } else if (cmd === "version") {
      setTerminalHistory((prev) => [...prev, "Adesua Universal Practical Runtime 2.4.0-linux-wasm"]);
    } else if (cmd.startsWith("eval ")) {
      const expr = cmd.slice(5);
      try {
        const val = Function(`"use strict"; return (${expr})`)();
        setTerminalHistory((prev) => [...prev, String(val)]);
      } catch (err: any) {
        setTerminalHistory((prev) => [...prev, `SyntaxError: ${err.message}`]);
      }
    } else {
      setTerminalHistory((prev) => [
        ...prev,
        `bash: command not found: ${cmd}. Type 'help' for available commands or click 'Run Code'.`,
      ]);
    }

    setCliInput("");
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    toast.success("Code copied to clipboard!");
  };

  const handleReset = () => {
    if (STARTER_CODES[selectedLanguage]) {
      setCode(STARTER_CODES[selectedLanguage].code);
      toast.info("Code restored to original template.");
    }
  };

  const activeExt = STARTER_CODES[selectedLanguage]?.ext || "txt";

  return (
    <div className="space-y-4">
      {/* Code Studio Header Bar */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Code className="w-5 h-5 text-indigo-400" />
          <div>
            <h3 className="text-sm font-bold text-white">Interactive Code & Terminal Studio</h3>
            <p className="text-[11px] text-stone-400">
              Supports Python, C++, C#, Java, JavaScript, TypeScript, HTML, CSS &amp; PHP with live terminal &amp; web preview.
            </p>
          </div>
        </div>

        {/* Dynamic Multi-Language Selector Tabs */}
        <div className="flex items-center gap-1 bg-stone-950 p-1 rounded-xl border border-stone-800 overflow-x-auto text-xs">
          {Object.entries(STARTER_CODES).map(([langKey, data]) => (
            <button
              key={langKey}
              onClick={() => handleLanguageChange(langKey)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition shrink-0 ${
                selectedLanguage === langKey
                  ? "bg-indigo-600 text-white shadow"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              {data.label}
            </button>
          ))}
        </div>

        {/* Run & Tool Actions */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            className="text-xs h-8 border-stone-700 text-stone-300 hover:bg-stone-800"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
            Copy
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleReset}
            className="text-xs h-8 border-stone-700 text-stone-300 hover:bg-stone-800"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Reset
          </Button>

          <Button
            size="sm"
            disabled={isRunning}
            onClick={handleRunCode}
            className="text-xs h-8 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-lg shadow-emerald-900/40"
          >
            <Play className="w-3.5 h-3.5 mr-1.5" />
            {isRunning ? "Running..." : "Run Code (F5)"}
          </Button>
        </div>
      </div>

      {/* Editor & Terminal Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Code Editor */}
        <div className="bg-[#0e1017] border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2 mb-3">
            <span className="text-xs font-mono font-bold text-stone-300 flex items-center gap-1.5">
              <span>main.{activeExt}</span>
              <span className="text-[10px] text-stone-500 font-normal">({code.split("\n").length} lines)</span>
            </span>
            <Badge variant="outline" className="text-[10px] text-indigo-400 border-indigo-900/60 uppercase">
              {STARTER_CODES[selectedLanguage]?.label || selectedLanguage} Editor
            </Badge>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            rows={18}
            className="w-full flex-1 bg-transparent text-xs font-mono text-stone-200 placeholder-stone-600 focus:outline-none resize-none leading-relaxed selection:bg-indigo-600/40"
          />

          <div className="border-t border-stone-800/80 pt-2 mt-2 flex items-center justify-between text-[11px] text-stone-500 font-mono">
            <span>UTF-8 • Environment: Sandboxed</span>
            <span className="text-indigo-400">Ctrl+Enter to Execute</span>
          </div>
        </div>

        {/* Right: Live Interactive Terminal / Web Preview Window */}
        <div className="bg-[#090b10] border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between font-mono">
          <div className="flex items-center justify-between border-b border-stone-800/80 pb-2 mb-3">
            {/* View Switcher: Terminal vs Web Preview */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("terminal")}
                className={`text-xs font-bold flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition ${
                  activeTab === "terminal" ? "bg-stone-800 text-emerald-400" : "text-stone-400 hover:text-white"
                }`}
              >
                <TerminalIcon className="w-3.5 h-3.5" />
                <span>Interactive Terminal</span>
              </button>

              {(selectedLanguage === "html" || selectedLanguage === "css" || selectedLanguage === "javascript") && (
                <button
                  onClick={() => setActiveTab("preview")}
                  className={`text-xs font-bold flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition ${
                    activeTab === "preview" ? "bg-stone-800 text-indigo-400" : "text-stone-400 hover:text-white"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Web Preview</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-stone-400">Runtime: Ready</span>
            </div>
          </div>

          {activeTab === "terminal" ? (
            <>
              {/* Terminal Output Log Area */}
              <div className="flex-1 min-h-[340px] max-h-[380px] overflow-y-auto space-y-1.5 text-xs pr-1">
                {terminalHistory.map((line, idx) => (
                  <div
                    key={idx}
                    className={`leading-relaxed break-words ${
                      line.startsWith("adesua-")
                        ? "text-cyan-400 font-bold"
                        : line.startsWith("[STDERR]")
                        ? "text-rose-400"
                        : line.startsWith("Process finished")
                        ? "text-stone-500 italic"
                        : line.startsWith("💡")
                        ? "text-amber-300 bg-amber-950/30 p-2 rounded border border-amber-800/40"
                        : "text-stone-300"
                    }`}
                  >
                    {line}
                  </div>
                ))}
              </div>

              {/* Interactive Terminal Prompt Input */}
              <form onSubmit={handleCliSubmit} className="border-t border-stone-800/80 pt-3 mt-3 flex items-center gap-2">
                <span className="text-xs text-emerald-400 font-bold shrink-0">adesua-cli:~$</span>
                <input
                  type="text"
                  value={cliInput}
                  onChange={(e) => setCliInput(e.target.value)}
                  placeholder="type 'help', 'run', or expressions..."
                  className="flex-1 bg-transparent text-xs text-white placeholder-stone-600 focus:outline-none"
                />
                <Button size="sm" type="submit" className="h-6 text-[10px] px-2 bg-stone-800 hover:bg-stone-700 text-stone-200">
                  Send
                </Button>
              </form>
            </>
          ) : (
            /* Live Isolated Web Preview Frame */
            <div className="flex-1 min-h-[380px] rounded-xl overflow-hidden border border-stone-800 bg-white">
              <iframe
                title="Adesua Live Web Preview Frame"
                srcDoc={generateWebPreviewDocument(
                  selectedLanguage === "html" ? code : "<div class='card'>HTML Preview Active</div>",
                  selectedLanguage === "css" ? code : "",
                  selectedLanguage === "javascript" ? code : ""
                )}
                className="w-full h-full border-0"
                sandbox="allow-scripts"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CodingTerminalStudio;

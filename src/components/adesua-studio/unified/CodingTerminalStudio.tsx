import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Terminal as TerminalIcon,
  Play,
  RotateCcw,
  Code,
  Copy,
  Check,
  Globe,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  FileCode,
} from "lucide-react";
import { executeCode, ExecutionResult, generateWebPreviewDocument } from "@/lib/codeExecutionEngine";

export const ALL_CODING_LANGUAGES: Record<string, { label: string; ext: string; code: string; isWeb?: boolean }> = {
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

public class Program {
    public static void Main(string[] args) {
        Console.WriteLine("Adesua C# .NET Practical Studio");
        string title = "Computer Architecture & Logic";
        int modules = 6;
        Console.WriteLine($"Discipline: {title} | Modules: {modules}");
        Console.WriteLine("Compilation & Execution: Successful");
    }
}
`,
  },
  java: {
    label: "Java",
    ext: "java",
    code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Adesua Java Virtual Machine Environment");
        
        int[] scores = {85, 92, 78, 96, 88};
        int sum = 0;
        for (int s : scores) {
            sum += s;
        }
        double average = (double) sum / scores.length;
        System.out.println("Computed Grade Average: " + average);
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
    isWeb: true,
    code: `<!-- Adesua Web Development Sandbox -->
<div style="padding: 24px; font-family: system-ui, sans-serif; background: #0B0E17; color: white; border-radius: 14px; border: 1px solid #1e293b;">
  <h2 style="color: #38bdf8; margin-top: 0;">Adesua Practical Studio</h2>
  <p style="color: #94a3b8; line-height: 1.5;">Universal interactive web playground for modern digital learning.</p>
  <button style="padding: 10px 18px; background: #10b981; border: none; border-radius: 8px; color: white; font-weight: bold; cursor: pointer; box-shadow: 0 4px 12px rgba(16,185,129,0.3);">
    Interactive Button Active
  </button>
</div>
`,
  },
  css: {
    label: "CSS",
    ext: "css",
    isWeb: true,
    code: `/* Adesua Modern Styling Sheet */
.practical-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: linear-gradient(135deg, #090d16, #1e1b4b);
  border: 1px solid #38bdf8;
  border-radius: 12px;
  color: #f8fafc;
  font-family: sans-serif;
}

.practical-card h1 {
  color: #38bdf8;
  font-size: 20px;
}
`,
  },
  php: {
    label: "PHP",
    ext: "php",
    code: `<?php
// Adesua Server-Side PHP Runtime
$server = "Adesua Production Cluster";
$status = "Online";
$timestamp = date("Y-m-d H:i:s");

echo "Server: " . $server . "\\n";
echo "Telemetry Status: " . $status . "\\n";
echo "Session Initialized: " . $timestamp . "\\n";
?>
`,
  },
};

export const CodingTerminalStudio: React.FC = () => {
  const [selectedLanguage, setSelectedLanguage] = useState<string>("python");
  const [code, setCode] = useState<string>(ALL_CODING_LANGUAGES.python.code);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeViewMode, setActiveViewMode] = useState<"terminal" | "preview">("terminal");
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    "Adesua Terminal Engine v2.4.0 (Interactive Shell Initialized)",
    "Type code in the editor above and click 'Run Code', or type interactive commands below.",
    "Ready for instructions in Python, C++, C#, Java, JavaScript, TypeScript, HTML, CSS, and PHP...",
  ]);
  const [cliInput, setCliInput] = useState<string>("");
  const [isCopied, setIsCopied] = useState<boolean>(false);

  const currentLangConfig = ALL_CODING_LANGUAGES[selectedLanguage] || ALL_CODING_LANGUAGES.python;

  const handleLanguageChange = (lang: string) => {
    setSelectedLanguage(lang);
    if (ALL_CODING_LANGUAGES[lang]) {
      setCode(ALL_CODING_LANGUAGES[lang].code);
      if (ALL_CODING_LANGUAGES[lang].isWeb) {
        setActiveViewMode("preview");
      } else {
        setActiveViewMode("terminal");
      }
    }
    toast.info(`Switched environment to ${ALL_CODING_LANGUAGES[lang]?.label || lang}`);
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setTerminalHistory((prev) => [
      ...prev,
      `adesua-exec:~$ ${selectedLanguage} main.${currentLangConfig.ext}`,
    ]);

    try {
      // NOTE: executeCode takes (technologyId, sourceCode) in that order!
      const res: ExecutionResult = await executeCode(selectedLanguage, code);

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
    if (ALL_CODING_LANGUAGES[selectedLanguage]) {
      setCode(ALL_CODING_LANGUAGES[selectedLanguage].code);
      toast.info("Code restored to original template.");
    }
  };

  // Generate web preview document for HTML/CSS
  const webPreviewDoc = useMemo(() => {
    if (selectedLanguage === "html") {
      return generateWebPreviewDocument(code);
    }
    if (selectedLanguage === "css") {
      return generateWebPreviewDocument(
        `<div class="practical-card">
          <h1>CSS Practical Preview</h1>
          <p>This layout is styled using your live CSS in the editor.</p>
        </div>`,
        code
      );
    }
    return "";
  }, [selectedLanguage, code]);

  return (
    <div className="w-full h-full flex flex-col p-3 space-y-3 select-none">
      {/* Code Studio Header Bar */}
      <div className="bg-[#0B0D14] border border-stone-800/80 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Code className="w-4 h-4 text-teal-400" />
          <div>
            <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider">
              Code Terminal &amp; Multi-Language REPL
            </h3>
            <p className="text-[10px] text-stone-400">
              Interactive development and isolated execution in 9 programming &amp; web languages.
            </p>
          </div>
        </div>

        {/* 9 Language Selector Pills */}
        <div className="flex items-center gap-1 bg-[#07090E] p-1 rounded-xl border border-stone-800 overflow-x-auto no-scrollbar text-xs">
          {Object.entries(ALL_CODING_LANGUAGES).map(([langKey, data]) => (
            <button
              key={langKey}
              onClick={() => handleLanguageChange(langKey)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition shrink-0 ${
                selectedLanguage === langKey
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-stone-400 hover:text-white hover:bg-stone-800/50"
              }`}
            >
              {data.label}
            </button>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {currentLangConfig.isWeb && (
            <div className="flex items-center gap-1 bg-[#07090E] p-0.5 rounded-lg border border-stone-800 text-[10px] font-mono">
              <button
                onClick={() => setActiveViewMode("preview")}
                className={`px-2 py-0.5 rounded ${
                  activeViewMode === "preview" ? "bg-teal-600 text-white" : "text-stone-400"
                }`}
              >
                Browser Preview
              </button>
              <button
                onClick={() => setActiveViewMode("terminal")}
                className={`px-2 py-0.5 rounded ${
                  activeViewMode === "terminal" ? "bg-teal-600 text-white" : "text-stone-400"
                }`}
              >
                Terminal
              </button>
            </div>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            className="text-xs h-7 px-2 border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800"
          >
            {isCopied ? <Check className="w-3 h-3 mr-1 text-teal-400" /> : <Copy className="w-3 h-3 mr-1" />}
            Copy
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleReset}
            className="text-xs h-7 px-2 border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800"
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            Reset
          </Button>

          <Button
            size="sm"
            disabled={isRunning}
            onClick={handleRunCode}
            className="text-xs h-7 px-3 bg-teal-600 hover:bg-teal-500 text-white font-semibold shadow-xs"
          >
            <Play className="w-3 h-3 mr-1" />
            {isRunning ? "Running..." : "Run Code"}
          </Button>
        </div>
      </div>

      {/* Editor & Execution Split View */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3 min-h-[440px]">
        {/* Left: Code Editor */}
        <div className="bg-[#0B0D14] border border-stone-800/80 rounded-xl p-3 flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between border-b border-stone-800/80 pb-2 mb-2">
            <span className="text-xs font-mono font-bold text-stone-300 flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-teal-400" />
              <span>main.{currentLangConfig.ext}</span>
              <span className="text-[10px] text-stone-500 font-normal">({code.split("\n").length} lines)</span>
            </span>
            <Badge variant="outline" className="text-[10px] font-mono text-teal-400 border-teal-500/30 uppercase">
              {currentLangConfig.label} Mode
            </Badge>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full flex-1 bg-transparent text-xs font-mono text-stone-200 placeholder-stone-600 focus:outline-none resize-none leading-relaxed selection:bg-teal-600/40 custom-scrollbar"
          />

          <div className="border-t border-stone-800/80 pt-2 mt-2 flex items-center justify-between text-[10px] text-stone-500 font-mono">
            <span>UTF-8 • Indent: 4 Spaces</span>
            <span className="text-teal-400">Click 'Run Code' to execute</span>
          </div>
        </div>

        {/* Right: Live Interactive Terminal or Browser Preview */}
        {activeViewMode === "preview" && currentLangConfig.isWeb ? (
          <div className="bg-[#0B0D14] border border-stone-800/80 rounded-xl p-3 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between border-b border-stone-800/80 pb-2 mb-2">
              <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5 font-mono">
                <Globe className="w-3.5 h-3.5" />
                Live Browser Web Preview
              </span>
              <Badge variant="outline" className="text-[10px] font-mono text-cyan-400 border-cyan-500/30">
                SANDBOXED
              </Badge>
            </div>
            <div className="flex-1 w-full bg-white rounded-lg overflow-hidden border border-slate-700">
              <iframe
                title="Adesua Web Preview"
                srcDoc={webPreviewDoc}
                sandbox="allow-scripts"
                className="w-full h-full border-none"
              />
            </div>
          </div>
        ) : (
          <div className="bg-[#080A0F] border border-stone-800/80 rounded-xl p-3 flex flex-col justify-between font-mono shadow-lg">
            <div className="flex items-center justify-between border-b border-stone-800/80 pb-2 mb-2">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <TerminalIcon className="w-3.5 h-3.5" />
                Adesua Interactive Terminal
              </span>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] text-stone-400">TTY: Active</span>
              </div>
            </div>

            {/* Terminal Output Log Area */}
            <div className="flex-1 min-h-[300px] max-h-[380px] overflow-y-auto space-y-1 text-xs pr-1 custom-scrollbar">
              {terminalHistory.map((line, idx) => (
                <div
                  key={idx}
                  className={`leading-relaxed break-words text-[11px] ${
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

            {/* Terminal CLI Input */}
            <form onSubmit={handleCliSubmit} className="border-t border-stone-800/80 pt-2 mt-2 flex items-center gap-2">
              <span className="text-xs text-emerald-400 font-bold shrink-0">adesua-cli:~$</span>
              <input
                type="text"
                value={cliInput}
                onChange={(e) => setCliInput(e.target.value)}
                placeholder="type 'help', 'run', or evaluate expression..."
                className="flex-1 bg-transparent text-xs text-white placeholder-stone-600 focus:outline-none font-mono"
              />
              <Button size="sm" type="submit" className="h-6 text-[10px] px-2 bg-stone-800 hover:bg-stone-700 text-stone-200">
                Send
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodingTerminalStudio;

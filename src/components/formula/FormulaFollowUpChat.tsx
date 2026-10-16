import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare,
  Send,
  Sparkles,
  User,
  Bot,
  Lightbulb,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import type { FormulaItem } from "@/lib/formulaData";
import {
  generateFormulaFollowUpResponse,
  type FollowUpMessage,
} from "@/lib/formulaExplainerEngine";

interface FormulaFollowUpChatProps {
  formula: FormulaItem;
  currentInputs: Record<string, number>;
}

const SAMPLE_FOLLOW_UP_PROMPTS = [
  "What if acceleration is negative?",
  "How is this derived from first principles?",
  "Who discovered this and when?",
  "What are edge cases where this formula fails?",
  "Give me an intuitive real-world analogy",
  "Show me an advanced exam-level worked example",
];

export const FormulaFollowUpChat: React.FC<FormulaFollowUpChatProps> = ({
  formula,
  currentInputs,
}) => {
  const [messages, setMessages] = useState<FollowUpMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const handleSendMessage = async (textToSend?: string) => {
    const question = (textToSend || inputText).trim();
    if (!question || isThinking) return;

    const userMsg: FollowUpMessage = {
      id: `msg-user-${Date.now()}`,
      role: "user",
      content: question,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updated = [...messages, userMsg];
    setMessages(updated);
    setInputText("");
    setIsThinking(true);

    try {
      const reply = await generateFormulaFollowUpResponse(
        formula,
        question,
        updated,
        currentInputs
      );

      const botMsg: FollowUpMessage = {
        id: `msg-bot-${Date.now()}`,
        role: "assistant",
        content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errorMsg: FollowUpMessage = {
        id: `msg-bot-err-${Date.now()}`,
        role: "assistant",
        content: "I ran into an issue generating that response. Please feel free to rephrase or try another follow-up question.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <Card className="border border-purple-200 dark:border-purple-800 bg-card shadow-xs">
      <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#5B3E96] dark:text-purple-300" />
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground">
            Open-Ended Follow-Up & Exploration Dialogue
          </CardTitle>
        </div>
        <Badge variant="outline" className="text-[10px]">
          Context Active: {formula.title}
        </Badge>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Messages List */}
        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="p-4 text-center rounded-xl bg-muted/30 border border-dashed text-xs text-muted-foreground space-y-2">
              <Sparkles className="h-5 w-5 mx-auto text-[#5B3E96] opacity-70" />
              <p className="font-semibold text-foreground">
                Ask anything about {formula.title}
              </p>
              <p className="max-w-md mx-auto text-[11px] leading-relaxed">
                You can ask for alternative derivations, edge case analyses, what happens if variables become negative or zero, or how to apply this to a new problem.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 text-xs ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.role === "assistant" && (
                  <div className="h-6 w-6 rounded-full bg-[#5B3E96] text-white flex items-center justify-center shrink-0 text-[10px] font-bold">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`p-3 rounded-xl max-w-[85%] space-y-1 ${
                    m.role === "user"
                      ? "bg-[#5B3E96] text-white"
                      : "bg-muted/60 border border-border text-foreground"
                  }`}
                >
                  <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                  <div
                    className={`text-[9px] ${
                      m.role === "user" ? "text-purple-200" : "text-muted-foreground"
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>
                {m.role === "user" && (
                  <div className="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-700 text-foreground flex items-center justify-center shrink-0 text-[10px]">
                    <User className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            ))
          )}

          {isThinking && (
            <div className="flex gap-2 items-center text-xs text-muted-foreground italic pl-2">
              <RefreshCw className="h-3 w-3 animate-spin text-[#5B3E96]" />
              Explaining and calculating contextual follow-up...
            </div>
          )}
        </div>

        {/* Suggested Follow-Up Question Chips */}
        <div className="space-y-1.5 pt-2 border-t">
          <div className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
            <Lightbulb className="h-3 w-3 text-amber-500" /> Suggested Follow-Ups:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_FOLLOW_UP_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(p)}
                className="text-[10px] px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-[#5B3E96] dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900 transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Input Field */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex gap-2 items-center pt-1"
        >
          <Input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask a follow-up about ${formula.title}...`}
            className="text-xs h-9 bg-background font-medium"
            disabled={isThinking}
          />
          <Button
            type="submit"
            disabled={!inputText.trim() || isThinking}
            size="sm"
            className="h-9 px-4 text-xs font-bold bg-[#5B3E96] hover:bg-[#4A327A] text-white shrink-0 gap-1"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Ask</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

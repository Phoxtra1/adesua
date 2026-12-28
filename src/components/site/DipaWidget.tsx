import { useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, X } from "lucide-react";
import { useApp } from "@/lib/store";
import dipaIcon from "@/assets/dipa-icon.png";

const canned = [
  "Break this topic into three simple steps, then check your understanding with a quick question.",
  "Here is a shorter summary: focus on the definition, one example, and one common mistake.",
  "Try applying it to something familiar — that is usually where the idea finally clicks.",
  "Good question. Review the lesson objectives first, then attempt the assessment section.",
];

export function DipaWidget() {
  const dipaEnabled = useApp((s) => s.settings.dipaEnabled);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ me: boolean; text: string }[]>([
    {
      me: false,
      text: "Hi, I'm Dipa — your Adesua study companion. Ask me about any lesson, career or scholarship.",
    },
  ]);

  const send = () => {
    if (!input.trim()) return;
    const q = input.trim();
    setInput("");
    setMessages((m) => [...m, { me: true, text: q }]);
    setTimeout(
      () =>
        setMessages((m) => [
          ...m,
          { me: false, text: canned[m.length % canned.length] },
        ]),
      500,
    );
  };

  if (!dipaEnabled) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="action-bg fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold shadow-[var(--shadow-lift)]"
      >
        <img src={dipaIcon} alt="Dipa SI" className="h-4 w-4 rounded-full object-cover shrink-0" /> Dipa SI
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          <div className="flex items-center justify-between border-b pb-3">
            <p className="display flex items-center gap-2 text-lg font-semibold">
              <img src={dipaIcon} alt="Dipa SI" className="h-5 w-5 rounded-full object-cover shrink-0 border border-slate-200" /> Dipa SI
            </p>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto py-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.me
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <div className="flex gap-2 border-t pt-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask Dipa…"
            />
            <Button className="action-bg" size="icon" onClick={send}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="pb-2 text-center text-[11px] text-muted-foreground">
            Demo responses — connect the backend to enable live SI.
          </p>
        </SheetContent>
      </Sheet>
    </>
  );
}

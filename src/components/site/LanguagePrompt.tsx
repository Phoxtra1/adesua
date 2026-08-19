import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { LANGUAGE_LABELS, detectLanguage, type LangCode } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Languages, X } from "lucide-react";

const DISMISS_KEY = "adesua.translate.prompt";

/**
 * Browser-style translation prompt. On the first visit (per browser) Adesua
 * offers to translate the interface into the visitor's detected language or any
 * other supported language, mirroring how a browser prompts to translate a page.
 */
export function LanguagePrompt() {
  const language = useApp((s) => s.settings.language);
  const setSettings = useApp((s) => s.setSettings);
  const [visible, setVisible] = useState(false);
  const [detected, setDetected] = useState<LangCode>("en");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(DISMISS_KEY)) return;
    const d = detectLanguage();
    setDetected(d);
    setVisible(true);
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  };

  const apply = (code: LangCode) => {
    void setSettings({ language: code });
    dismiss();
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-3 sm:bottom-4 sm:left-4 sm:right-auto sm:px-0 sm:pb-0">
      <div className="mx-auto w-full max-w-md rounded-2xl border bg-card p-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
            <Languages className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Translate this page?</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Currently showing {LANGUAGE_LABELS[language]}. Choose your preferred language.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(Object.keys(LANGUAGE_LABELS) as LangCode[]).map((code) => (
                <Button
                  key={code}
                  size="sm"
                  variant={code === detected ? "default" : "outline"}
                  className="h-7 rounded-full px-3 text-xs"
                  onClick={() => apply(code)}
                >
                  {LANGUAGE_LABELS[code]}
                </Button>
              ))}
            </div>
            <button
              onClick={dismiss}
              className="mt-3 text-[11px] font-medium text-muted-foreground underline"
            >
              Keep current language
            </button>
          </div>
          <button aria-label="Dismiss" onClick={dismiss} className="text-muted-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

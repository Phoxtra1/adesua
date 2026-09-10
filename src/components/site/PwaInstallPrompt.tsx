import { useState, useEffect, useCallback } from "react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Download, X, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function notifyPromptListeners() {
  promptListeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener("appinstalled", () => {
    globalDeferredPrompt = null;
    notifyPromptListeners();
    toast.success("🎉 Adesua PWA installed successfully! Launch it anytime from your desktop or home screen.");
  });
}

/** Custom hook providing PWA installation state and trigger function. */
export function usePwaInstall() {
  const [isInstallable, setIsInstallable] = useState(Boolean(globalDeferredPrompt));
  const [isStandalone, setIsStandalone] = useState(false);
  const testMode = useApp((s) => s.settings.testMode);

  useEffect(() => {
    const checkStandalone = () => {
      const isStandaloneMode =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as any).standalone === true ||
        document.referrer.includes("android-app://");
      setIsStandalone(Boolean(isStandaloneMode));
    };

    checkStandalone();

    const handlePromptChange = () => {
      setIsInstallable(Boolean(globalDeferredPrompt));
    };

    promptListeners.add(handlePromptChange);
    return () => {
      promptListeners.delete(handlePromptChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!globalDeferredPrompt) {
      toast.info("Adesua PWA is already installed or supported directly by your browser.");
      return false;
    }

    try {
      await globalDeferredPrompt.prompt();
      const choice = await globalDeferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        globalDeferredPrompt = null;
        setIsInstallable(false);
        return true;
      }
    } catch (err) {
      console.warn("PWA installation prompt notice:", err);
    }
    return false;
  }, []);

  return { isInstallable, isStandalone, testMode, promptInstall };
}

export function PwaInstallPrompt() {
  const { isInstallable, isStandalone, promptInstall } = usePwaInstall();
  const pwaPromptEnabled = useApp((s) => s.settings.pwaPrompt);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const isDismissed = sessionStorage.getItem("adesua_pwa_install_dismissed") === "true";
      if (isDismissed) setDismissed(true);
    } catch {
      /* ignore */
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("adesua_pwa_install_dismissed", "true");
    } catch {
      /* ignore */
    }
  };

  const handleInstallClick = async () => {
    const installed = await promptInstall();
    if (installed) {
      setDismissed(true);
    }
  };

  if (isStandalone || dismissed || !isInstallable || !pwaPromptEnabled) {
    return null;
  }

  return (
    <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-50 animate-in slide-in-from-bottom-5 duration-300">
      <div className="surface p-4 rounded-2xl border border-purple-200 bg-white/95 backdrop-blur-md shadow-2xl max-w-sm text-slate-900 space-y-3 relative">
        <button
          onClick={handleDismiss}
          className="absolute top-2.5 right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-900 transition-colors"
          title="Dismiss install banner"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 pr-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5B3E96] to-[#3B2568] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="h-5 w-5 text-amber-300 animate-pulse" />
          </div>
          <div>
            <h4 className="font-serif font-bold text-xs text-slate-900 flex items-center gap-1.5">
              Install Adesua App
              <span className="px-1.5 py-0.2 rounded bg-purple-100 text-[#5B3E96] text-[9px] font-bold">PWA</span>
            </h4>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-normal">
              Fast offline access, shared auth & 1-click home screen launcher.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1 border-t">
          <Button
            size="sm"
            onClick={handleInstallClick}
            className="action-bg flex-1 text-xs font-bold h-8 gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> Install App
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDismiss}
            className="text-xs text-slate-500 hover:text-slate-900 h-8"
          >
            Not Now
          </Button>
        </div>
      </div>
    </div>
  );
}

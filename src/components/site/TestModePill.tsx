import { useApp } from "@/lib/store";
import { toast } from "sonner";
import { FlaskConical } from "lucide-react";

export function TestModePill({ className = "" }: { className?: string }) {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);

  const toggle = async () => {
    const next = !settings.testMode;
    await setSettings({ testMode: next });
    if (next) {
      toast.success("🧪 Test Mode Activated", {
        description: "All content access paywalls and restrictions are now unlocked across the platform.",
      });
    } else {
      toast.info("🛡️ Test Mode Deactivated", {
        description: "Standard paywalls and entitlement plan gating are now active.",
      });
    }
  };

  return settings.testMode ? (
    <button
      type="button"
      onClick={toggle}
      title="Test Mode is ACTIVE: All paywalls unlocked. Click to toggle."
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200 cursor-pointer transition-all shadow-xs ${className}`}
    >
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
      </span>
      <span>🧪 Test Mode: ON</span>
    </button>
  ) : (
    <button
      type="button"
      onClick={toggle}
      title="Test Mode is INACTIVE: Standard gating active. Click to unlock test mode."
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 cursor-pointer transition-all shadow-xs ${className}`}
    >
      <FlaskConical className="h-3 w-3 text-slate-500" />
      <span>🧪 Test Mode: OFF</span>
    </button>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import { getDipaLedger } from "@/services/dipaQuotaService";
import { useDashboardTheme } from "@/hooks/useDashboardTheme";
import { useLiveTestMode } from "@/hooks/useLiveTestMode";

export default function AdminSettings() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const generalAuditLogs = useApp((s) => s.audit || []);
  const { testMode: primaryTestMode, loading: testModeLoading } = useLiveTestMode();

  const [platformName, setPlatformName] = useState(settings.platformName || "Adesua");
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail || "support@amineva.com");
  const [updating, setUpdating] = useState(false);
  const [changingToggle, setChangingToggle] = useState<"testMode" | "dipaEnabled" | "pwaPrompt" | null>(null);
  const { isDark, setTheme } = useDashboardTheme("admin");

  useEffect(() => {
    setPlatformName(settings.platformName || "Adesua");
    setSupportEmail(settings.supportEmail || "support@amineva.com");
  }, [settings.platformName, settings.supportEmail]);

  const handleToggle = async (
    key: "testMode" | "dipaEnabled" | "pwaPrompt",
    value: boolean,
    successMessage: string,
    errorFallback: string,
  ) => {
    setChangingToggle(key);
    try {
      await setSettings({ [key]: value });
      toast.success(successMessage);
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : errorFallback);
    } finally {
      setChangingToggle(null);
    }
  };

  const combinedAuditLogs = useMemo(() => {
    const generalMapped = (generalAuditLogs || []).map((a) => ({
      id: a.id,
      action: a.action,
      details: a.target,
      actor: "Admin",
      domain: "Platform",
      timestamp: new Date(a.at).getTime(),
    }));

    const careerLedger = getDipaLedger() || [];
    const careerMapped = careerLedger.map((c) => ({
      id: c.id,
      action: `${c.action || "ACTION"}_${(c.category || "DIPA").toUpperCase()}`,
      details: `Career Development Site: ${c.action || "ACTION"} item "${c.signature || "Entity"}"`,
      actor: "DIPA SI Engine",
      domain: c.category === "careers" ? "Career Site" : c.category === "scholarships" ? "Scholarships" : "Opportunities",
      timestamp: new Date(c.timestamp || Date.now()).getTime(),
    }));

    return [...generalMapped, ...careerMapped].sort((a, b) => b.timestamp - a.timestamp);
  }, [generalAuditLogs]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await setSettings({ platformName, supportEmail });
      toast.success("Platform settings updated successfully!");
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "Failed to update preferences.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout activeKey="settings">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-foreground">Platform Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure global parameters, control platform Test Mode, and review the unified platform audit trail
        </p>
      </div>

      <div className="space-y-8">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Settings Form */}
          <div className="surface p-6 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
            <h2 className="font-bold font-serif text-sm border-b border-border pb-2 text-foreground">Configuration Workspace</h2>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="set-name" className="font-bold text-foreground">Platform Branding Name</Label>
                  <Input id="set-name" value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="h-10 text-xs bg-background text-foreground border-input" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="set-email" className="font-bold text-foreground">Administrative Support Email</Label>
                  <Input id="set-email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className="h-10 text-xs bg-background text-foreground border-input" />
                </div>
              </div>

              <div className="flex items-center justify-between py-1 border-t border-border pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold text-foreground">Admin Dark Theme</Label>
                  <p className="text-[10px] text-muted-foreground">Applies only to the administrative console</p>
                </div>
                <Switch checked={isDark} onCheckedChange={(v) => setTheme(v ? "dark" : "light")} />
              </div>

              <div className="flex items-center justify-between py-1 border-t border-border pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-foreground">Test Mode</Label>
                  <p className="text-[10px] text-muted-foreground">On: test plans activate subscriptions. Off: test subscriptions are deactivated and normal paywalls apply.</p>
                </div>
                <Switch
                  aria-label="Test Mode"
                  disabled={changingToggle === "testMode" || testModeLoading}
                  checked={primaryTestMode}
                  onCheckedChange={(v) =>
                    handleToggle(
                      "testMode",
                      v,
                      v ? "Central Test Mode ENABLED." : "Test Mode DISABLED.",
                      "Test Mode could not be saved. Please reconnect and try again.",
                    )
                  }
                />
              </div>

              <div className="flex items-center justify-between py-1 border-t border-border pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold text-foreground">Dipa SI Assistance Widget</Label>
                  <p className="text-[10px] text-muted-foreground">Enable floating conversational widget for learners</p>
                </div>
                <Switch
                  aria-label="Dipa SI Assistance Widget"
                  disabled={changingToggle === "dipaEnabled"}
                  checked={settings.dipaEnabled}
                  onCheckedChange={(v) =>
                    handleToggle(
                      "dipaEnabled",
                      v,
                      v ? "Dipa SI Assistance Widget enabled." : "Dipa SI Assistance Widget disabled.",
                      "Dipa setting could not be saved. Please reconnect and try again.",
                    )
                  }
                />
              </div>

              <div className="flex items-center justify-between py-1 border-t border-border pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold text-foreground">PWA App Installation Prompt</Label>
                  <p className="text-[10px] text-muted-foreground">Show 1-click PWA app installation banner to learners</p>
                </div>
                <Switch
                  aria-label="PWA App Installation Prompt"
                  disabled={changingToggle === "pwaPrompt"}
                  checked={settings.pwaPrompt}
                  onCheckedChange={(v) =>
                    handleToggle(
                      "pwaPrompt",
                      v,
                      v ? "PWA install prompt enabled." : "PWA install prompt disabled.",
                      "PWA prompt setting could not be saved. Please reconnect and try again.",
                    )
                  }
                />
              </div>

              <Button type="submit" disabled={updating} className="action-bg text-xs font-bold w-full py-2.5">
                {updating ? "Saving Parameters..." : "Save Settings"}
              </Button>
            </form>
          </div>

          {/* Unified Platform Audit Trail */}
          <div className="surface p-6 rounded-2xl border border-border bg-card space-y-4 shadow-sm max-h-[500px] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h2 className="font-bold font-serif text-sm text-foreground">Central Platform Audit Trail</h2>
              <span className="text-[10px] text-muted-foreground font-mono">{combinedAuditLogs.length} Records</span>
            </div>

            {combinedAuditLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">No administrative actions logged.</p>
            ) : (
              <div className="space-y-2">
                {combinedAuditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-muted/40 border border-border rounded-xl text-[10px] leading-relaxed space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-wider border-border text-foreground">
                          {log.domain}
                        </Badge>
                        <span className="font-bold text-foreground uppercase tracking-wide">
                          {log.action.replace(/_/g, " ")}
                        </span>
                      </div>
                      <span className="text-muted-foreground font-mono text-[9px]">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-muted-foreground text-[11px]">{log.details}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

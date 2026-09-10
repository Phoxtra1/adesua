import { useState } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

import { DemoVideoManager } from "@/components/admin/DemoVideoManager";

export default function AdminSettings() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const auditLogs = useApp((s) => s.audit);

  const [platformName, setPlatformName] = useState(settings.platformName || "Adesua");
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail || "support@amineva.com");
  const [updating, setUpdating] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await setSettings({ platformName, supportEmail });
      toast.success("Platform settings updated successfully!");
    } catch {
      toast.error("Failed to update preferences.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout activeKey="settings">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Platform Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure global parameters, toggle testing integrations and review audit logs</p>
      </div>

      <div className="space-y-8">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Settings Form */}
          <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
            <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Configuration Workspace</h2>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="set-name" className="font-bold">Platform Branding Name</Label>
                  <Input id="set-name" value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="h-10 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="set-email" className="font-bold">Administrative Support Email</Label>
                  <Input id="set-email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className="h-10 text-xs" />
                </div>
              </div>

              <div className="flex items-center justify-between py-1 border-t pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold">Test Mode (Unlock Premium Gating)</Label>
                  <p className="text-[10px] text-muted-foreground">Allows mock access to premium catalogs globally</p>
                </div>
                <Switch
                  checked={settings.testMode}
                  onCheckedChange={(v) => setSettings({ testMode: v })}
                />
              </div>

              <div className="flex items-center justify-between py-1 border-t pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold">Dipa AI Assistance Widget</Label>
                  <p className="text-[10px] text-muted-foreground">Enable floating conversational widget for learners</p>
                </div>
                <Switch
                  checked={settings.dipaEnabled}
                  onCheckedChange={(v) => setSettings({ dipaEnabled: v })}
                />
              </div>

              <div className="flex items-center justify-between py-1 border-t pt-4">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold">PWA App Installation Prompt</Label>
                  <p className="text-[10px] text-muted-foreground">Show 1-click PWA app installation banner to learners</p>
                </div>
                <Switch
                  checked={settings.pwaPrompt}
                  onCheckedChange={(v) => setSettings({ pwaPrompt: v })}
                />
              </div>

              <Button type="submit" disabled={updating} className="action-bg text-xs font-bold w-full py-2.5">
                {updating ? "Saving Parameters..." : "Save Settings"}
              </Button>
            </form>
          </div>

          {/* Audit / Logging Trail */}
          <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm max-h-[450px] overflow-y-auto">
            <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Platform Audit Trail</h2>

            {auditLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No administrative actions logged.</p>
            ) : (
              <div className="space-y-2">
                {auditLogs.map((log) => (
                  <div key={log.id} className="flex justify-between items-start p-2.5 bg-slate-50 border rounded-xl text-[10px] leading-relaxed">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-800 uppercase tracking-wide">{log.action}</span>
                      <p className="text-muted-foreground">{log.target}</p>
                    </div>
                    <span className="text-muted-foreground font-mono shrink-0">
                      {new Date(log.at).toLocaleDateString()}
                    </span>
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

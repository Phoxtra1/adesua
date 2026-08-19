import { useState } from "react";
import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { LANGUAGE_LABELS, type LangCode } from "@/lib/i18n";

export default function UserSettings() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;

  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [updatingPin, setUpdatingPin] = useState(false);

  const handlePinUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length !== 6 || isNaN(Number(newPin))) {
      toast.error("PIN must be exactly 6 numeric digits.");
      return;
    }
    setUpdatingPin(true);
    setTimeout(() => {
      setUpdatingPin(false);
      setCurrentPin("");
      setNewPin("");
      toast.success("Security PIN updated successfully!");
    }, 800);
  };

  return (
    <UserLayout activeKey="settings">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Settings & Preferences</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure theme, language translation, and system security</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Core preferences */}
        <div className="surface p-6 rounded-2xl border bg-card space-y-5">
          <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">General Interface</h2>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">System Translation Language</Label>
            <Select
              value={settings.language}
              onValueChange={(v) => setSettings({ language: v as LangCode })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LANGUAGE_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k} className="text-xs">
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between py-1 border-t pt-4">
            <div className="space-y-0.5">
              <Label className="text-xs font-semibold">Dark Theme Mode</Label>
              <p className="text-[10px] text-muted-foreground">Adjust contrast for low light viewing</p>
            </div>
            <Switch
              checked={settings.theme === "dark"}
              onCheckedChange={(v) => setSettings({ theme: v ? "dark" : "light" })}
            />
          </div>

          <div className="flex items-center justify-between py-1 border-t pt-4">
            <div className="space-y-0.5">
              <Label className="text-xs font-semibold">Push Notifications</Label>
              <p className="text-[10px] text-muted-foreground">Receive updates on grades and materials</p>
            </div>
            <Switch
              checked={settings.notifications}
              onCheckedChange={(v) => setSettings({ notifications: v })}
            />
          </div>
        </div>

        {/* Security Settings */}
        <div className="surface p-6 rounded-2xl border bg-card space-y-5">
          <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Security Credentials</h2>

          <form onSubmit={handlePinUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="curr-pin" className="text-xs font-semibold">Current 6-Digit PIN</Label>
              <Input
                id="curr-pin"
                type="password"
                maxLength={6}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="bg-background text-xs font-mono tracking-widest h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-pin" className="text-xs font-semibold">New 6-Digit PIN</Label>
              <Input
                id="new-pin"
                type="password"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="bg-background text-xs font-mono tracking-widest h-10"
              />
            </div>

            <Button type="submit" disabled={updatingPin} className="action-bg text-xs font-bold w-full py-2">
              {updatingPin ? "Updating Credentials..." : "Update Security PIN"}
            </Button>
          </form>
        </div>
      </div>
    </UserLayout>
  );
}

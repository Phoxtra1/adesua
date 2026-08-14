import { useState } from "react";
import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export default function UserProfile() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const updateProfile = useApp((s) => s.updateUser);

  const [name, setName] = useState(user?.name || "");
  const [institution, setInstitution] = useState(user?.institution || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      await updateProfile(user.id, { name, institution, bio });
      toast.success("Profile updated successfully!");
    } catch {
      toast.error("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <UserLayout activeKey="profile">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Edit Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your identity and school credentials</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface p-6 rounded-2xl border bg-card lg:col-span-2 space-y-5">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold">Full Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="bg-background text-xs h-10" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="institution" className="text-xs font-semibold">Institution / School Name</Label>
                <Input id="institution" value={institution} onChange={(e) => setInstitution(e.target.value)} className="bg-background text-xs h-10" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio" className="text-xs font-semibold">Short Biography</Label>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us a little bit about yourself..." className="bg-background text-xs min-h-[100px]" />
            </div>

            <Button type="submit" disabled={saving} className="action-bg text-xs font-bold px-6 py-2">
              {saving ? "Saving Changes..." : "Save Profile Details"}
            </Button>
          </form>
        </div>

        {/* Digital ID Display */}
        <div className="surface p-6 rounded-2xl border bg-card flex flex-col justify-between shadow-sm">
          <div className="space-y-4">
            <h3 className="font-bold font-serif text-[#0F172A] border-b pb-2 text-sm">Adesua Digital Scholar ID</h3>

            <div className="space-y-2 text-xs">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Adesua ID</p>
                <p className="font-mono font-semibold text-slate-800 mt-0.5">{user?.adesuaId || "Pending Assigned ID"}</p>
              </div>

              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Account Type</p>
                <Badge variant="outline" className="text-[10px] font-bold mt-1 uppercase">
                  {user?.accountType || "Scholar"}
                </Badge>
              </div>

              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Plan Access Tier</p>
                <Badge className="bg-purple-100 text-[#5B3E96] hover:bg-purple-100 text-[10px] font-bold mt-1 uppercase border-none">
                  {user?.plan || "Free"}
                </Badge>
              </div>

              {user?.recoveryCode && (
                <div>
                  <p className="text-[10px] text-rose-700 uppercase font-bold tracking-wider">Systems Recovery ID</p>
                  <p className="font-mono font-semibold text-rose-800 mt-0.5">{user.recoveryCode}</p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 border-t mt-6 text-[10px] text-muted-foreground flex items-center gap-1.5">
            <span>🛡️ Verification status:</span>
            <Badge variant="secondary" className="text-[9px] uppercase tracking-wider font-bold">
              {user?.status || "Pending"}
            </Badge>
          </div>
        </div>
      </div>
    </UserLayout>
  );
}

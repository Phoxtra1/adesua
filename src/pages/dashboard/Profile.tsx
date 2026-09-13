import { useState } from "react";
import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Camera, User as UserIcon, Upload, Check } from "lucide-react";

export default function UserProfile() {
  const currentUser = useApp((s) => s.currentUser());
  const user = currentUser || { id: "guest", name: "Learner", institution: "Adesua Academy", bio: "", photo: "", adesuaId: "ADS-GUEST", accountType: "individual", plan: "free", status: "active", recoveryCode: "" };
  const updateProfile = useApp((s) => s.updateUser);

  const [name, setName] = useState(user?.name || "");
  const [institution, setInstitution] = useState(user?.institution || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [photo, setPhoto] = useState(user?.photo || "");
  const [saving, setSaving] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file size must be less than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setPhoto(dataUrl);
      toast.success("Profile photo preview updated. Save changes to keep.");
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      await updateProfile(user.id, { name, institution, bio, photo });
      toast.success("Profile details & avatar updated successfully!");
    } catch {
      toast.error("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <UserLayout activeKey="profile">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-foreground">Edit Profile & Avatar</h1>
        <p className="text-sm text-muted-foreground mt-1">Customize your learner identity, avatar photo, and school credentials</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface p-6 rounded-2xl border bg-card lg:col-span-2 space-y-6">
          {/* Profile Photo Uploader Section */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-purple-50/50 border border-purple-100">
            <div className="relative shrink-0">
              <div className="h-24 w-24 rounded-full overflow-hidden aspect-square border-4 border-white shadow-md shrink-0 bg-slate-100 flex items-center justify-center relative">
                {photo ? (
                  <img
                    src={photo}
                    alt={name || "Profile photo"}
                    className="h-full w-full rounded-full object-cover object-center aspect-square shrink-0"
                  />
                ) : (
                  <div className="h-full w-full rounded-full bg-gradient-to-tr from-[#5B3E96] to-[#E87A24] flex items-center justify-center text-white text-3xl font-bold font-serif shadow-md border-4 border-white aspect-square shrink-0">
                    {name ? name.charAt(0).toUpperCase() : <UserIcon className="h-10 w-10" />}
                  </div>
                )}
              </div>
              <label htmlFor="photo-upload-input" className="absolute -bottom-1 -right-1 bg-[#5B3E96] hover:bg-[#4a327d] text-white p-2 rounded-full cursor-pointer shadow-md transition-all z-10 border-2 border-white">
                <Camera className="h-4 w-4" />
                <input
                  id="photo-upload-input"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1 text-center sm:text-left">
              <h3 className="font-bold text-sm text-slate-900">Custom Profile Picture</h3>
              <p className="text-xs text-muted-foreground">Upload a clear photo to personalize your learner profile and security screen saver.</p>
              <div className="flex items-center gap-2 pt-1 justify-center sm:justify-start">
                <label
                  htmlFor="photo-upload-input"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B3E96] bg-white border border-purple-200 px-3 py-1.5 rounded-xl cursor-pointer hover:bg-purple-50 shadow-xs"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload Image File
                </label>
                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto("")}
                    className="text-xs text-rose-600 hover:underline font-semibold"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>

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
            <h3 className="font-bold font-serif text-foreground border-b pb-2 text-sm">Adesua Digital Scholar ID</h3>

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

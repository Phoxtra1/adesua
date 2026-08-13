import { useState } from "react";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Trophy, Award, Sparkles, BookOpen } from "lucide-react";
import { toast } from "sonner";

export default function UserPortfolio() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const updateProfile = useApp((s) => s.updateUser);
  const progress = useProgress();

  const [bio, setBio] = useState(user?.bio || "");
  const [skills, setSkills] = useState(user?.skills?.join(", ") || "");
  const [goals, setGoals] = useState(user?.goals?.join(", ") || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(user.id, {
        bio,
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
        goals: goals.split(",").map((g) => g.trim()).filter(Boolean),
      });
      toast.success("Skill Portfolio updated successfully!");
    } catch {
      toast.error("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <UserLayout activeKey="portfolio">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Skill Portfolio</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Showcase your achievements, completed courses, and core strengths
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Portfolio form */}
        <div className="surface p-6 rounded-2xl border bg-card lg:col-span-2 space-y-5">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bio" className="text-xs font-semibold">Portfolio Biography</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Briefly state your academic focus and aspiration..."
                className="bg-background text-xs min-h-[90px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="skills" className="text-xs font-semibold">Core Technical & Soft Skills (comma separated)</Label>
              <Input
                id="skills"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Excel, Coding, Prompting, Leadership, Statistics"
                className="bg-background text-xs h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goals" className="text-xs font-semibold">Short & Long-Term Goals (comma separated)</Label>
              <Input
                id="goals"
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="Learn TVET skill, Complete SHS, Pass WAEC, Study Engineering"
                className="bg-background text-xs h-10"
              />
            </div>

            <Button type="submit" disabled={saving} className="action-bg text-xs font-bold px-6 py-2">
              {saving ? "Saving Portfolio..." : "Update Portfolio"}
            </Button>
          </form>
        </div>

        {/* Portfolio Summary Card */}
        <div className="space-y-6">
          <div className="surface p-6 rounded-2xl border bg-card space-y-4">
            <h3 className="font-bold font-serif text-slate-900 border-b pb-2 text-sm">Portfolio Achievements</h3>

            {progress.achievements?.length === 0 ? (
              <p className="text-xs text-muted-foreground">Complete course lessons or assessments to populate achievements.</p>
            ) : (
              <div className="space-y-2">
                {progress.achievements?.map((ach) => (
                  <div key={ach} className="flex items-center gap-2 p-2.5 bg-slate-50 border rounded-xl">
                    <Award className="h-4 w-4 text-[#5B3E96]" />
                    <span className="text-xs font-semibold text-slate-800">{ach}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface p-6 rounded-2xl border bg-[#FAF7F2] border-amber-200/50 space-y-3">
            <div className="flex items-center gap-1 text-xs font-bold text-amber-800 uppercase tracking-wider">
              <Sparkles className="h-4 w-4 text-amber-600 animate-pulse" />
              <span>Dipa Portfolio Guidance</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Ensure you list specific programming languages (e.g., Python, Javascript) or TVET trade parameters inside skills, as Dipa reads these entries to customize scholarship alert priority matches.
            </p>
          </div>
        </div>
      </div>
    </UserLayout>
  );
}

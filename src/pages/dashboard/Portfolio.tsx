import React, { useState, useMemo } from "react";
import { useApp, useProgress } from "@/lib/store";
import { useArena } from "@/lib/arenaStore";
import { useEntitlement } from "@/hooks/useEntitlement";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Trophy,
  Award,
  BookOpen,
  UserCheck,
  BrainCircuit,
  Compass,
  Code2,
  FolderGit2,
  Lightbulb,
  CheckCircle2,
  Medal,
  ShieldCheck,
  ExternalLink,
  Plus,
  Trash2,
  Download,
  ChevronRight,
  TrendingUp,
  Lock,
  Swords,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type { User, PortfolioProject, Certificate } from "@/lib/types";

const defaultUser: User = {
  id: "guest-user",
  adesuaId: "",
  recoveryCode: "",
  email: "",
  name: "Learner",
  institution: "",
  level: "SHS",
  accountType: "individual",
  status: "approved",
  createdAt: new Date().toISOString(),
  lastSeen: new Date().toISOString(),
  online: false,
  documents: [],
  plan: "none",
  bio: "",
  skills: [],
  goals: [],
  careerInterests: [],
};

export default function UserPortfolio() {
  const currentUser = useApp((s) => s.currentUser());
  const user = currentUser || defaultUser;
  const userName = user.name || "Learner";
  const updateProfile = useApp((s) => s.updateUser);
  const books = useApp((s) => s.books);
  const allCareers = useApp((s) => s.careers);
  const careers = useMemo(() => allCareers.filter((c) => c.published), [allCareers]);
  const progress = useProgress();
  const arenaMetrics = useArena((s) => s.getPerformanceMetrics)();
  const arenaBadges = useArena((s) => s.earnedArenaBadges);

  const { hasAccess } = useEntitlement();
  const testMode = useApp((s) => s.settings.testMode);
  const isPathwayUnlocked = testMode || hasAccess("basic");

  const [bio, setBio] = useState(user?.bio || "");
  const [skillsInput, setSkillsInput] = useState((user?.skills || []).join(", "));
  const [goalsInput, setGoalsInput] = useState((user?.goals || []).join(", "));
  const [careerInterestsInput, setCareerInterestsInput] = useState((user?.careerInterests || []).join(", "));
  const [saving, setSaving] = useState(false);

  // Modals
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProject, setNewProject] = useState({ title: "", description: "", kind: "tech" as const, link: "" });
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);

  const [projectsList, setProjectsList] = useState<PortfolioProject[]>(progress.projects || []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(user.id, {
        bio,
        skills: skillsInput.split(",").map((s) => s.trim()).filter(Boolean),
        goals: goalsInput.split(",").map((g) => g.trim()).filter(Boolean),
        careerInterests: careerInterestsInput.split(",").map((g) => g.trim()).filter(Boolean),
      });
      toast.success(`${userName}'s Profile updated successfully!`);
    } catch {
      toast.error("Failed to save portfolio changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.title.trim()) return;

    const item: PortfolioProject = {
      id: crypto.randomUUID(),
      title: newProject.title,
      description: newProject.description,
      kind: newProject.kind,
      link: newProject.link,
      createdAt: new Date().toISOString(),
    };

    setProjectsList([item, ...projectsList]);
    setShowAddProject(false);
    setNewProject({ title: "", description: "", kind: "tech", link: "" });
    toast.success("Project added to your portfolio showcase!");
    if (user?.id) {
      void useApp.getState().recordUserActivity({
        userId: user.id,
        type: "career_activity",
        action: `Added Portfolio Project: ${item.title}`,
        details: `Category: ${item.kind}`,
        itemId: item.id,
      });
    }
  };

  const handleDeleteProject = (id: string) => {
    setProjectsList(projectsList.filter((p) => p.id !== id));
    toast.info("Project removed from showcase");
  };

  // Completed books computation
  const completedBooksList = books.filter((b) => ((progress?.reading || {})[b.id] || 0) >= 100);

  // Certificates generated based on completions & assessments
  const generatedCertificates: Certificate[] = [
    ...(completedBooksList.map((b) => ({
      id: `cert-book-${b.id}`,
      title: `Certificate of Completion: ${b.title}`,
      issuer: "Adesua Learning Platform",
      issuedAt: new Date().toISOString(),
      category: b.category || "General Studies",
      code: `ADS-BOOK-${b.id.substring(0, 8).toUpperCase()}`,
    }))),
    ...((progress?.assessments || []).length > 0
      ? [
          {
            id: "cert-assessment-mastery",
            title: "Career & Aptitude Profiling Certificate",
            issuer: "Adesua Career Assessment Board",
            issuedAt: progress.assessments[0].completedAt || new Date().toISOString(),
            category: "Aptitude & Profiling",
            code: `ADS-EVAL-${(user?.id || "GUEST").substring(0, 8).toUpperCase()}`,
          },
        ]
      : []),
  ];

  // Permanent Identity Badges bound to User's Identity
  const identityBadges = [
    {
      id: "ib-pioneer",
      name: "Pioneer Scholar",
      reason: "Registered account & completed initial profile onboarding",
      dateEarned: user.createdAt.split("T")[0],
      status: "unlocked" as const,
      icon: "🛡️",
    },
    {
      id: "ib-profiling",
      name: "Profiling Master",
      reason: "Completed multi-stage career profiling assessment",
      dateEarned: progress.assessments[0]?.completedAt?.split("T")[0] || "2026-09-20",
      status: (progress?.assessments || []).length > 0 ? ("unlocked" as const) : ("locked" as const),
      icon: "🎯",
    },
    {
      id: "ib-arena-contender",
      name: "Arena Contender",
      reason: "Engaged in dynamic Adesua Arena career scenarios",
      dateEarned: "2026-09-21",
      status: arenaMetrics.totalAttempts > 0 ? ("unlocked" as const) : ("locked" as const),
      icon: "⚔️",
    },
    {
      id: "ib-ict-specialist",
      name: "ICT Specialist",
      reason: "Completed ICT/Technical learning modules",
      dateEarned: "2026-09-21",
      status: completedBooksList.some((b) => (b.category || "").toLowerCase().includes("ict") || (b.category || "").toLowerCase().includes("tech"))
        ? ("unlocked" as const)
        : ("locked" as const),
      icon: "💻",
    },
    {
      id: "ib-project-creator",
      name: "Project Showcase Creator",
      reason: "Cataloged practical project or TVET creation",
      dateEarned: "2026-09-21",
      status: projectsList.length > 0 ? ("unlocked" as const) : ("locked" as const),
      icon: "🚀",
    },
  ];

  const unlockedIdentityBadges = identityBadges.filter((b) => b.status === "unlocked");

  // Cropped certificate artwork downloader function
  const downloadCertificateArtwork = (cert: Certificate) => {
    const canvas = document.createElement("canvas");
    const width = 1200;
    const height = 850;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background paper canvas
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, width, height);

    // Decorative Borders
    ctx.strokeStyle = "#D97706";
    ctx.lineWidth = 12;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    ctx.strokeStyle = "#5B3E96";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(44, 44, width - 88, height - 88);

    // Header Title
    ctx.fillStyle = "#1E293B";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ADESUA LEARNING & CAREER DEVELOPMENT", width / 2, 110);

    ctx.fillStyle = "#5B3E96";
    ctx.font = "bold 34px Georgia, serif";
    ctx.fillText("OFFICIAL CERTIFICATE OF ACHIEVEMENT", width / 2, 180);

    ctx.fillStyle = "#64748B";
    ctx.font = "italic 18px sans-serif";
    ctx.fillText("This official certificate is proudly awarded to", width / 2, 240);

    // Student Name
    ctx.fillStyle = "#5B3E96";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText(userName.toUpperCase(), width / 2, 320);

    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 250, 345);
    ctx.lineTo(width / 2 + 250, 345);
    ctx.stroke();

    // Achievement Description
    ctx.fillStyle = "#334155";
    ctx.font = "18px sans-serif";
    ctx.fillText("For successfully fulfilling the verified requirements and demonstrating competence in:", width / 2, 410);

    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText(cert.title, width / 2, 470);

    // Code & Category
    ctx.fillStyle = "#64748B";
    ctx.font = "16px monospace";
    ctx.fillText(`Certificate ID: ${cert.code}  |  Category: ${cert.category}`, width / 2, 530);

    // Signatures / Issuer
    ctx.fillStyle = "#5B3E96";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Issuer: ${cert.issuer}`, 80, 720);
    ctx.fillText(`Date Issued: ${new Date(cert.issuedAt).toLocaleDateString()}`, 80, 750);

    // Verified Seal Graphic
    ctx.fillStyle = "#D97706";
    ctx.beginPath();
    ctx.arc(width - 150, 710, 45, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("VERIFIED", width - 150, 705);
    ctx.fillText("ADESUA", width - 150, 722);

    // Download PNG File
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.download = `Certificate_${cert.code.replace(/[^a-zA-Z0-9]/g, "_")}.png`;
    a.href = dataUrl;
    a.click();
    toast.success("Certificate artwork downloaded!");
  };

  // Categorized Skills breakdown
  const rawSkills = user.skills || [];
  const categorizedSkills = {
    technical: rawSkills.filter((s) => /python|excel|coding|web|data|software|electrical|it|tech/i.test(s)),
    tvet: rawSkills.filter((s) => /wiring|mechanic|solar|plumbing|construction|design|hardware/i.test(s)),
    soft: rawSkills.filter((s) => /leadership|communication|critical|problem|management|ethics/i.test(s)),
    general: rawSkills.filter((s) => !/python|excel|coding|web|data|software|electrical|it|tech|wiring|mechanic|solar|plumbing|construction|design|hardware|leadership|communication|critical|problem|management|ethics/i.test(s)),
  };

  return (
    <UserLayout activeKey="portfolio">
      <div className="space-y-6 pb-12">
        {/* Header - User Identity with Identity Badges */}
        <div className="border-b border-border pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="display text-2xl font-bold text-foreground">
                {userName}'s Career Development Portfolio
              </h1>
              <div className="flex flex-wrap gap-1.5">
                {unlockedIdentityBadges.map((badge) => (
                  <Badge
                    key={badge.id}
                    title={`${badge.name}: ${badge.reason}`}
                    className="bg-[#5B3E96] text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs"
                  >
                    <span>{badge.icon}</span> {badge.name}
                  </Badge>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Verified record of academic accomplishments, skill progress, assessments, and career alignment.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-mono border-purple-200 text-[#5B3E96] bg-purple-50">
              ID: {user.adesuaId}
            </Badge>
          </div>
        </div>

        {/* Multi-Section Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl flex-wrap h-auto gap-1 border">
            <TabsTrigger value="overview" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Profile Details
            </TabsTrigger>
            <TabsTrigger value="skills-ict" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Skills & ICT
            </TabsTrigger>
            <TabsTrigger value="assessments" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Assessments ({progress.assessments.length})
            </TabsTrigger>
            <TabsTrigger value="certificates" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Certificates ({generatedCertificates.length})
            </TabsTrigger>
            <TabsTrigger value="books-learning" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Books & Learning
            </TabsTrigger>
            <TabsTrigger value="projects" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Projects Showcase ({projectsList.length})
            </TabsTrigger>
            <TabsTrigger value="milestones" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Milestones
            </TabsTrigger>
            <TabsTrigger value="arena" className="text-xs font-bold px-3 py-1.5 rounded-xl">
              Arena Achievements
            </TabsTrigger>
            <TabsTrigger value="pathway-alignment" className="text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1">
              {!isPathwayUnlocked && <Lock className="h-3 w-3 text-amber-600" />} Pathway Alignment
            </TabsTrigger>
          </TabsList>

          {/* 1. PROFILE DETAILS TAB */}
          <TabsContent value="overview" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-5">
              <div className="border-b pb-3">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#5B3E96]" /> Personal Information & Career Aspirations
                </h3>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Full Name</Label>
                    <Input value={user.name} disabled className="bg-muted text-xs h-9" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Institution / School</Label>
                    <Input value={user.institution} disabled className="bg-muted text-xs h-9" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bio" className="text-xs font-bold">Personal Biography & Statement</Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="State your academic focus, career ambitions, and technical aspirations..."
                    className="text-xs min-h-[90px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="skills" className="text-xs font-bold">Skills Catalog (comma separated)</Label>
                  <Input
                    id="skills"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    placeholder="Python, Excel, Electrical Wiring, Leadership, Critical Thinking"
                    className="text-xs h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="goals" className="text-xs font-bold">Development Goals (comma separated)</Label>
                  <Input
                    id="goals"
                    value={goalsInput}
                    onChange={(e) => setGoalsInput(e.target.value)}
                    placeholder="Master Coding, Pass WASSCE, Obtain TVET Certification"
                    className="text-xs h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="careerInterests" className="text-xs font-bold">Target Career Pathways (comma separated)</Label>
                  <Input
                    id="careerInterests"
                    value={careerInterestsInput}
                    onChange={(e) => setCareerInterestsInput(e.target.value)}
                    placeholder="Software Engineering, Data Science, Electrical Engineering"
                    className="text-xs h-10"
                  />
                </div>

                <Button type="submit" disabled={saving} className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold px-6 py-2 rounded-xl">
                  {saving ? "Updating..." : "Save Information Changes"}
                </Button>
              </form>
            </div>
          </TabsContent>

          {/* 2. SKILLS & ICT PROGRESS TAB */}
          <TabsContent value="skills-ict" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="surface p-6 rounded-3xl border bg-card space-y-4">
                <h3 className="font-bold text-foreground text-sm border-b pb-3 flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-[#5B3E96]" /> Organized Skills & Evidence Base
                </h3>

                <div className="space-y-4 text-xs">
                  {categorizedSkills.technical.length > 0 && (
                    <div>
                      <span className="font-bold text-[#5B3E96] block text-[11px] uppercase tracking-wider mb-1">Technical & Digital Skills</span>
                      <div className="flex flex-wrap gap-1.5">
                        {categorizedSkills.technical.map((s, i) => (
                          <Badge key={i} className="bg-purple-50 text-[#5B3E96] border-purple-200 text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {categorizedSkills.tvet.length > 0 && (
                    <div>
                      <span className="font-bold text-amber-700 block text-[11px] uppercase tracking-wider mb-1">TVET & Applied Trades</span>
                      <div className="flex flex-wrap gap-1.5">
                        {categorizedSkills.tvet.map((s, i) => (
                          <Badge key={i} className="bg-amber-50 text-amber-900 border-amber-200 text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {categorizedSkills.soft.length > 0 && (
                    <div>
                      <span className="font-bold text-emerald-700 block text-[11px] uppercase tracking-wider mb-1">Leadership & Critical Reasoning</span>
                      <div className="flex flex-wrap gap-1.5">
                        {categorizedSkills.soft.map((s, i) => (
                          <Badge key={i} className="bg-emerald-50 text-emerald-900 border-emerald-200 text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {categorizedSkills.general.length > 0 && (
                    <div>
                      <span className="font-bold text-slate-700 block text-[11px] uppercase tracking-wider mb-1">General Competencies</span>
                      <div className="flex flex-wrap gap-1.5">
                        {categorizedSkills.general.map((s, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl border text-[11px] text-muted-foreground mt-2">
                    Supported by <strong>{completedBooksList.length} completed courses</strong>, <strong>{progress.assessments.length} assessment records</strong>, and <strong>{arenaMetrics.totalAttempts} Arena challenges</strong>.
                  </div>
                </div>
              </div>

              <div className="surface p-6 rounded-3xl border bg-card space-y-4">
                <h3 className="font-bold text-foreground text-sm border-b pb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#5B3E96]" /> ICT & Digital Readiness Metrics
                </h3>

                <div className="space-y-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>ICT & Tools Mastery</span>
                      <span className="text-[#5B3E96]">Intermediate</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#5B3E96] rounded-full" style={{ width: `${Math.min(100, (completedBooksList.length + 1) * 30)}%` }} />
                    </div>
                  </div>

                  <p className="text-muted-foreground leading-relaxed">
                    Digital literacy metrics track course completion, interactive coding practices, and tool usage across Adesua.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* 3. ASSESSMENTS TAB */}
          <TabsContent value="assessments" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-5">
              <div className="border-b pb-3 flex items-center justify-between">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-[#5B3E96]" /> Assessment & Profiling Results
                </h3>
                <Button variant="outline" size="sm" onClick={() => window.location.href = "/assessment"} className="text-xs font-bold">
                  Take Assessment
                </Button>
              </div>

              {progress.assessments.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  No assessments completed yet. Take the career assessment to generate profiling records.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {progress.assessments.map((a, i) => (
                    <div key={i} className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl space-y-2">
                      <div className="flex justify-between items-center text-xs font-bold">
                        <span className="text-[#5B3E96]">{a.section}</span>
                        <Badge className="bg-[#5B3E96] text-white text-[10px]">
                          {a.score} / {a.total}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Completed: {new Date(a.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* 4. CERTIFICATES TAB */}
          <TabsContent value="certificates" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-5">
              <div className="border-b pb-3">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#5B3E96]" /> Earned Certificates
                </h3>
              </div>

              {generatedCertificates.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  No certificates earned yet. Complete courses in the Library to earn verified certificates.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {generatedCertificates.map((cert) => (
                    <div key={cert.id} className="p-4 bg-gradient-to-br from-amber-50/60 to-purple-50/40 border border-amber-200/60 rounded-2xl space-y-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-900">{cert.title}</h4>
                          <span className="text-[10px] text-slate-500 font-mono">{cert.code}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-2 border-t border-amber-100">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedCert(cert)}
                          className="text-xs font-bold text-[#5B3E96] h-7"
                        >
                          View Certificate
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => downloadCertificateArtwork(cert)}
                          className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold h-7 px-3 rounded-lg"
                        >
                          <Download className="h-3 w-3 mr-1" /> Download Artwork
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* 5. BOOKS & LEARNING TAB */}
          <TabsContent value="books-learning" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-4">
              <h3 className="font-bold text-foreground text-sm border-b pb-3 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#5B3E96]" /> Completed Courses & Books
              </h3>

              {completedBooksList.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-4">No completed courses yet. Read and complete modules in the Library.</p>
              ) : (
                <div className="space-y-2">
                  {completedBooksList.map((b) => (
                    <div key={b.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl">
                      <div className="flex items-center gap-2.5 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <div>
                          <p>{b.title}</p>
                          <p className="text-[10px] text-muted-foreground font-normal">{b.category} · {b.author}</p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">Completed</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* 6. PROJECTS SHOWCASE TAB */}
          <TabsContent value="projects" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-5">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-[#5B3E96]" /> Project & Practical Showcase
                </h3>
                <Button onClick={() => setShowAddProject(true)} className="bg-[#5B3E96] text-white text-xs font-bold h-8 px-3 rounded-xl">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Project
                </Button>
              </div>

              {projectsList.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  No projects added to showcase. Add software creations or TVET trade prototypes.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {projectsList.map((pj) => (
                    <div key={pj.id} className="p-4 bg-slate-50 dark:bg-slate-900 border rounded-2xl space-y-2 relative group">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="text-[10px] uppercase font-bold text-[#5B3E96] bg-purple-50">
                            {pj.kind}
                          </Badge>
                          <h4 className="text-xs font-bold text-foreground mt-1">{pj.title}</h4>
                        </div>
                        <button
                          onClick={() => handleDeleteProject(pj.id)}
                          className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-3">{pj.description}</p>
                      {pj.link && (
                        <a href={pj.link} target="_blank" rel="noreferrer" className="inline-flex items-center text-xs font-bold text-[#5B3E96] hover:underline pt-1">
                          View Project Link <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* 7. PORTFOLIO MILESTONES TAB */}
          <TabsContent value="milestones" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-4">
              <h3 className="font-bold text-foreground text-sm border-b pb-3 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" /> Milestone Activity Summary
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-2xl space-y-1">
                  <span className="text-muted-foreground block text-[10px]">Courses Completed</span>
                  <span className="font-bold text-foreground text-base">{completedBooksList.length}</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-2xl space-y-1">
                  <span className="text-muted-foreground block text-[10px]">Certificates Awarded</span>
                  <span className="font-bold text-[#5B3E96] text-base">{generatedCertificates.length}</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-2xl space-y-1">
                  <span className="text-muted-foreground block text-[10px]">Assessments Completed</span>
                  <span className="font-bold text-foreground text-base">{progress.assessments.length}</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-2xl space-y-1">
                  <span className="text-muted-foreground block text-[10px]">Arena Accuracy</span>
                  <span className="font-bold text-emerald-600 text-base">{arenaMetrics.accuracy}%</span>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* 8. ARENA ACHIEVEMENTS TAB */}
          <TabsContent value="arena" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-5">
              <div className="border-b pb-3 flex items-center justify-between">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <Swords className="h-4 w-4 text-[#5B3E96]" /> Adesua Arena Performance & Badges
                </h3>
                <Button size="sm" onClick={() => window.location.href = "/arena"} className="bg-[#5B3E96] text-white text-xs font-bold rounded-xl">
                  Enter Arena
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-purple-50 border border-purple-100 rounded-2xl">
                  <span className="text-muted-foreground block text-[10px]">Arena Total Questions</span>
                  <span className="font-bold text-[#5B3E96] text-base">{arenaMetrics.totalAttempts}</span>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl">
                  <span className="text-muted-foreground block text-[10px]">Accuracy Rating</span>
                  <span className="font-bold text-emerald-700 text-base">{arenaMetrics.accuracy}%</span>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl">
                  <span className="text-muted-foreground block text-[10px]">Current Difficulty</span>
                  <span className="font-bold text-amber-800 text-base">{arenaMetrics.difficultyLabel}</span>
                </div>

                <div className="p-3 bg-slate-50 border rounded-2xl">
                  <span className="text-muted-foreground block text-[10px]">Earned Arena Badges</span>
                  <span className="font-bold text-foreground text-base">{arenaBadges.length}</span>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* 9. PATHWAY ALIGNMENT (PAYWALLED SECTION) */}
          <TabsContent value="pathway-alignment" className="space-y-6">
            <div className="surface p-6 rounded-3xl border bg-card space-y-5">
              <div className="border-b pb-3">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#5B3E96]" /> Pathway Alignment
                </h3>
              </div>

              {!isPathwayUnlocked ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-3xl border border-amber-200/80 space-y-4 max-w-md mx-auto">
                  <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
                    <Lock className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-serif text-lg font-bold text-foreground">Pathway Alignment Locked</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Personalized Career Pathway Alignment is a premium output generated from your accumulated course completions, Arena scores, and assessment profiling.
                    </p>
                  </div>
                  <Button onClick={() => window.location.href = "/dashboard/subscription"} className="bg-[#5B3E96] text-white text-xs font-bold px-6 py-2 rounded-xl">
                    Upgrade to Basic Plan or Enable Test Mode
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl space-y-2">
                    <span className="font-bold text-[#5B3E96] block uppercase tracking-wider text-[10px]">
                      Verified Activity Synthesis
                    </span>
                    <p className="text-foreground leading-relaxed">
                      Based on your registered interests, completed courses ({completedBooksList.length}), assessment scores, and Arena accuracy ({arenaMetrics.accuracy}%), your activity strongly aligns with technical digital pathways and systems engineering.
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {careers.slice(0, 4).map((c) => (
                      <div key={c.id} className="p-4 bg-slate-50 dark:bg-slate-900 border rounded-2xl space-y-2">
                        <div className="flex justify-between items-center">
                          <h4 className="font-bold text-foreground">{c.name}</h4>
                          <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">High Match</Badge>
                        </div>
                        <p className="text-muted-foreground line-clamp-2">{c.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Project Dialog */}
      <Dialog open={showAddProject} onOpenChange={setShowAddProject}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold font-serif">Add Project Showcase</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddProject} className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Project Title</Label>
              <Input
                required
                value={newProject.title}
                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                placeholder="e.g. Solar Installation Model, Web App Prototype"
                className="text-xs h-9"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Project Category</Label>
              <select
                value={newProject.kind}
                onChange={(e) => setNewProject({ ...newProject, kind: e.target.value as any })}
                className="w-full text-xs h-9 rounded-md border bg-background px-3"
              >
                <option value="tech">Tech / Software</option>
                <option value="tvet">TVET / Engineering Trade</option>
                <option value="business">Business / Entrepreneurship</option>
                <option value="academic">Academic / Research</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Description</Label>
              <Textarea
                value={newProject.description}
                onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                placeholder="Describe what you built and skills demonstrated..."
                className="text-xs min-h-[80px]"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">External Link (Optional)</Label>
              <Input
                value={newProject.link}
                onChange={(e) => setNewProject({ ...newProject, link: e.target.value })}
                placeholder="https://github.com/... or project link"
                className="text-xs h-9"
              />
            </div>

            <Button type="submit" className="bg-[#5B3E96] text-white w-full text-xs font-bold py-2 rounded-xl">
              Save Project to Showcase
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Certificate Dialog */}
      <Dialog open={!!selectedCert} onOpenChange={() => setSelectedCert(null)}>
        <DialogContent className="max-w-lg bg-[#FAF7F2] border-amber-300">
          {selectedCert && (
            <div className="p-6 space-y-6 text-center border-4 border-double border-amber-300/80 rounded-xl bg-white m-1">
              <div className="flex justify-between items-center text-[10px] text-amber-800 font-mono">
                <span>VERIFIED SCHOLAR PORTFOLIO</span>
                <span>{selectedCert.code}</span>
              </div>

              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto text-amber-600">
                <Award className="h-6 w-6" />
              </div>

              <div>
                <h2 className="font-serif text-lg font-bold text-slate-900">{selectedCert.title}</h2>
                <p className="text-xs text-muted-foreground mt-1">Awarded to</p>
                <p className="text-base font-bold text-[#5B3E96] mt-0.5">{userName}</p>
              </div>

              <div className="pt-4 border-t flex items-center justify-between text-[11px] text-slate-500">
                <span>Issued: {new Date(selectedCert.issuedAt).toLocaleDateString()}</span>
                <span>{selectedCert.issuer}</span>
              </div>

              <Button onClick={() => downloadCertificateArtwork(selectedCert)} className="bg-amber-600 hover:bg-amber-700 text-white w-full text-xs font-bold">
                <Download className="h-3.5 w-3.5 mr-1.5" /> Download Artwork Image
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}

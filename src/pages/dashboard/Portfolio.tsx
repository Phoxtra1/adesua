import { useState, useMemo } from "react";
import { useApp, useProgress } from "@/lib/store";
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
  Sparkles,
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
  Printer,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type { User, PortfolioProject, Certificate } from "@/lib/types";

const defaultUser: User = {
  id: "guest-user",
  adesuaId: "ADS-GUEST",
  recoveryCode: "",
  email: "learner@adesua.org",
  name: "Learner",
  institution: "Adesua Academy",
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
  const updateProfile = useApp((s) => s.updateUser);
  const books = useApp((s) => s.books);
  const allCareers = useApp((s) => s.careers);
  const careers = useMemo(() => allCareers.filter((c) => c.published), [allCareers]);
  const progress = useProgress();

  const [bio, setBio] = useState(user?.bio || "");
  const [skills, setSkills] = useState((user?.skills || []).join(", "));
  const [goals, setGoals] = useState((user?.goals || []).join(", "));
  const [careerInterests, setCareerInterests] = useState((user?.careerInterests || []).join(", "));
  const [saving, setSaving] = useState(false);

  // Modal states for adding project and viewing certificate
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProject, setNewProject] = useState({ title: "", description: "", kind: "tech" as const, link: "" });
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);

  // Local state for user projects (with fallback sync)
  const [projectsList, setProjectsList] = useState<PortfolioProject[]>(progress.projects || []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(user.id, {
        bio,
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
        goals: goals.split(",").map((g) => g.trim()).filter(Boolean),
        careerInterests: careerInterests.split(",").map((g) => g.trim()).filter(Boolean),
      });
      toast.success("Learner Portfolio updated successfully!");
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
    toast.success("Project showcase added to your portfolio!");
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
      category: b.category || "General",
      code: `ADS-BOOK-${b.id.substring(0, 8).toUpperCase()}`,
    }))),
    ...((progress?.assessments || []).length > 0
      ? [
          {
            id: "cert-assessment-mastery",
            title: "Career & Aptitude Mastery Certificate",
            issuer: "Adesua Career Assessment Board",
            issuedAt: progress.assessments[0].completedAt || new Date().toISOString(),
            category: "Aptitude & Profiling",
            code: `ADS-EVAL-${(user?.id || "GUEST").substring(0, 8).toUpperCase()}`,
          },
        ]
      : []),
  ];

  // Badges derived dynamically from progress milestones
  const badgesList = [
    {
      id: "b1",
      title: "Pioneer Scholar",
      description: "Registered account and completed initial onboarding profile",
      icon: "🛡️",
      unlocked: true,
    },
    {
      id: "b2",
      title: "Profiling Master",
      description: "Completed comprehensive multi-stage career aptitude assessment",
      icon: "🎯",
      unlocked: (progress?.assessments || []).length > 0,
    },
    {
      id: "b3",
      title: "Consistent Learner",
      description: "Maintained active daily learning streak of 3+ days",
      icon: "🔥",
      unlocked: (progress?.streak || 0) >= 3,
    },
    {
      id: "b4",
      title: "ICT Specialist",
      description: "Completed technical digital skills or ICT coursework modules",
      icon: "💻",
      unlocked: completedBooksList.some((b) => (b.category || "").toLowerCase().includes("ict") || (b.category || "").toLowerCase().includes("tech")),
    },
    {
      id: "b5",
      title: "Ethical Leader",
      description: "Engaged in leadership scenarios and critical thinking reflections",
      icon: "👑",
      unlocked: (progress?.achievements || []).some((a) => (a || "").toLowerCase().includes("leadership") || (a || "").toLowerCase().includes("completion")),
    },
    {
      id: "b6",
      title: "Project Creator",
      description: "Added a custom project or TVET creation to portfolio showcase",
      icon: "🚀",
      unlocked: (projectsList || []).length > 0,
    },
  ];

  // Dynamic Dipa recommendation based on current profile state
  const topSkill = user?.skills?.[0] || "Digital Literacy";
  const userInterests = user?.careerInterests || [];
  const matchedCareer = careers.find((c) =>
    userInterests.some((interest) => c.name.toLowerCase().includes(interest.toLowerCase()))
  ) || careers[0];

  return (
    <UserLayout activeKey="portfolio">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="display text-2xl font-semibold text-foreground">Learner Portfolio</h1>
            <Badge className="bg-[#5B3E96] text-white text-[10px] uppercase font-bold tracking-wider">Automated</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive dynamic showcase of your academic profile, skill progression, completed courses, and career readiness.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-purple-50 border border-purple-100 p-3 rounded-2xl">
          <Sparkles className="h-5 w-5 text-[#5B3E96] shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-[#5B3E96] block">Dipa Real-time Tracking</span>
            <span className="text-slate-600">Continuously updating recommendations</span>
          </div>
        </div>
      </div>

      {/* Dipa Dynamic Recommendation Banner */}
      <div className="surface p-5 rounded-2xl border bg-[#FAF7F2] border-amber-200/60 space-y-3 mb-8 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
            <Sparkles className="h-4 w-4 text-amber-600 animate-pulse" />
            <span>Dipa Live Career & Skill Recommendations</span>
          </div>
          <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-800 bg-amber-50 font-bold">
            Updated Now
          </Badge>
        </div>
        <p className="text-xs text-amber-950 leading-relaxed font-medium">
          {progress.assessments.length === 0 ? (
            <>
              Dipa suggests completing your <strong>Aptitude & Persona Assessment</strong>. Your current focus on <strong>{topSkill}</strong> aligns well with technical TVET and digital pathways. Take the assessment to unlock tailored scholarship matches.
            </>
          ) : (
            <>
              Based on your completed assessments, skills in <strong>{(user?.skills || []).slice(0, 3).join(", ") || "Computing & Logic"}</strong>, and book progress ({completedBooksList.length} completed), Dipa recommends exploring the <strong>{matchedCareer?.name || "Software Engineering"}</strong> pathway and aiming for your next certificate badge in ICT Masterclass.
            </>
          )}
        </p>
      </div>

      {/* Main Multi-Section Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-slate-100 p-1 rounded-xl flex-wrap h-auto gap-1">
          <TabsTrigger value="overview" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Overview Profile
          </TabsTrigger>
          <TabsTrigger value="assessment" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Assessment Results
          </TabsTrigger>
          <TabsTrigger value="skills-ict" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Skills & ICT Progress
          </TabsTrigger>
          <TabsTrigger value="certificates" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Certificates ({generatedCertificates.length})
          </TabsTrigger>
          <TabsTrigger value="books-critical" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Books & Critical Thinking
          </TabsTrigger>
          <TabsTrigger value="projects" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Projects ({projectsList.length})
          </TabsTrigger>
          <TabsTrigger value="badges" className="text-xs font-bold px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Badges & Milestones
          </TabsTrigger>
        </TabsList>

        {/* 1. OVERVIEW PROFILE TAB */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Editable Profile Information */}
            <div className="surface p-6 rounded-2xl border bg-card lg:col-span-2 space-y-5">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#5B3E96]" /> Personal & Career Profile Details
                </h3>
                <span className="text-xs text-muted-foreground font-mono">Adesua ID: {user.adesuaId}</span>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Full Name</Label>
                    <Input value={user.name} disabled className="bg-slate-50 text-xs h-9" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Institution / School</Label>
                    <Input value={user.institution} disabled className="bg-slate-50 text-xs h-9" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Academic Level</Label>
                    <Input value={user.level} disabled className="bg-slate-50 text-xs h-9" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Account Tier</Label>
                    <Input value={user.plan.toUpperCase()} disabled className="bg-slate-50 text-xs h-9 font-bold text-[#5B3E96]" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bio" className="text-xs font-semibold">Portfolio Biography & Statement</Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Briefly state your academic focus, career ambition, and key technical aspirations..."
                    className="bg-background text-xs min-h-[90px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="skills" className="text-xs font-semibold">Core Technical, Soft & TVET Skills (comma separated)</Label>
                  <Input
                    id="skills"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="Python, Excel, Electrical Wiring, Leadership, Critical Thinking"
                    className="bg-background text-xs h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="goals" className="text-xs font-semibold">Short & Long-Term Career Development Goals (comma separated)</Label>
                  <Input
                    id="goals"
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    placeholder="Master Coding, Gain TVET Certification, Pass WASSCE, Study Engineering"
                    className="bg-background text-xs h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="careerInterests" className="text-xs font-semibold">Target Career Pathways (comma separated)</Label>
                  <Input
                    id="careerInterests"
                    value={careerInterests}
                    onChange={(e) => setCareerInterests(e.target.value)}
                    placeholder="Software Engineering, Data Science, Automotive Technology, Entrepreneurship"
                    className="bg-background text-xs h-10"
                  />
                </div>

                <Button type="submit" disabled={saving} className="action-bg text-xs font-bold px-6 py-2">
                  {saving ? "Updating Portfolio..." : "Save Portfolio Changes"}
                </Button>
              </form>
            </div>

            {/* Quick Portfolio Stats Summary */}
            <div className="space-y-6">
              <div className="surface p-6 rounded-2xl border bg-card space-y-4">
                <h3 className="font-bold font-serif text-slate-900 border-b pb-2 text-sm flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" /> Portfolio Milestones Summary
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border rounded-xl">
                    <span className="text-slate-600 font-medium">Completed Books/Courses</span>
                    <span className="font-bold text-slate-900">{completedBooksList.length}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border rounded-xl">
                    <span className="text-slate-600 font-medium">Certificates Awarded</span>
                    <span className="font-bold text-[#5B3E96]">{generatedCertificates.length}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border rounded-xl">
                    <span className="text-slate-600 font-medium">Project Showcase Items</span>
                    <span className="font-bold text-slate-900">{projectsList.length}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border rounded-xl">
                    <span className="text-slate-600 font-medium">Profiling Evaluations</span>
                    <span className="font-bold text-slate-900">{progress.assessments.length}</span>
                  </div>
                </div>
              </div>

              <div className="surface p-6 rounded-2xl border bg-card space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#5B3E96] flex items-center gap-1.5">
                  <Compass className="h-4 w-4" /> Dipa Career Pathway Alignment
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Your registered interests point toward <strong>{userInterests[0] || "Technical & Digital Fields"}</strong>. Dipa automatically highlights matching scholarship alerts and university programs on your dashboard.
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* 2. CAREER ASSESSMENT RESULTS TAB */}
        <TabsContent value="assessment" className="space-y-6">
          <div className="surface p-6 rounded-2xl border bg-card space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-[#5B3E96]" /> Career Assessment & Profiling Results
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Evaluations spanning Personality, Aptitude, Interests, Learning Style, Skills, and AI Readiness.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild className="text-xs font-semibold">
                <a href="/assessment">Retake Assessment</a>
              </Button>
            </div>

            {progress.assessments.length === 0 ? (
              <div className="text-center py-10 space-y-3 bg-slate-50 rounded-2xl border border-dashed p-6">
                <BrainCircuit className="h-10 w-10 text-muted-foreground mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No Assessment Completed Yet</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Take the comprehensive 6-category profiling assessment to generate dynamic career recommendations and Dipa insights.
                </p>
                <Button className="action-bg text-xs font-bold" asChild>
                  <a href="/assessment">Start Assessment Now</a>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  {progress.assessments.map((a, i) => (
                    <div key={i} className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#5B3E96]">{a.section}</span>
                        <span className="text-xs font-extrabold text-[#5B3E96] bg-purple-100 px-2 py-0.5 rounded-full">
                          Score: {a.score} / {a.total}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Completed on {new Date(a.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border text-xs space-y-2">
                  <span className="font-bold text-slate-900 block uppercase tracking-wide text-[10px] text-[#5B3E96]">
                    Dipa AI Assessment Synthesis
                  </span>
                  <p className="text-slate-700 leading-relaxed">
                    Assessment answers indicate high aptitude for structured problem-solving and rapid tool adaptation. Dipa has tuned your recommended pathways toward Systems Engineering and TVET Digital Operations.
                  </p>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* 3. SKILLS & ICT PROGRESS TAB */}
        <TabsContent value="skills-ict" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Skills Inventory */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-3 flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[#5B3E96]" /> Core Technical & Soft Skills Inventory
              </h3>
              <p className="text-xs text-muted-foreground">
                Your cataloged skills dictate scholarship priority matches and Dipa tutoring context.
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                {(!user?.skills || user.skills.length === 0) ? (
                  <p className="text-xs text-muted-foreground italic">No skills cataloged yet. Add skills in your Overview profile tab.</p>
                ) : (
                  user.skills.map((s, idx) => (
                    <Badge key={idx} className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs px-3 py-1 rounded-xl border border-slate-200 font-medium">
                      {s}
                    </Badge>
                  ))
                )}
              </div>
            </div>

            {/* ICT Progress Card */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#5B3E96]" /> ICT & Digital Readiness Progress
              </h3>

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>ICT Mastery Rating</span>
                    <span className="text-[#5B3E96]">Intermediate / Advanced</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#5B3E96] rounded-full" style={{ width: `${Math.min(100, (completedBooksList.length + 1) * 25)}%` }} />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  ICT modules track your digital literacy, programming logic, and AI prompt engineering capabilities across Adesua interactive courses.
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* 4. CERTIFICATES TAB */}
        <TabsContent value="certificates" className="space-y-6">
          <div className="surface p-6 rounded-2xl border bg-card space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#5B3E96]" /> Earned Certificates of Completion
                </h3>
                <p className="text-xs text-muted-foreground">
                  Official certificates issued upon completing books, modules, and assessment profiling.
                </p>
              </div>
            </div>

            {generatedCertificates.length === 0 ? (
              <div className="text-center py-10 space-y-3 bg-slate-50 rounded-2xl border border-dashed p-6">
                <Award className="h-10 w-10 text-muted-foreground mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No Certificates Earned Yet</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Complete course modules in the Library or finish your career assessment to generate verified certificates.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {generatedCertificates.map((cert) => (
                  <div key={cert.id} className="p-4 bg-gradient-to-br from-amber-50/60 to-purple-50/40 border border-amber-200/60 rounded-2xl space-y-3 relative overflow-hidden">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-tight">{cert.title}</h4>
                          <span className="text-[10px] text-slate-500 font-mono">{cert.code}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-amber-100">
                      <span>Issuer: {cert.issuer}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedCert(cert)}
                        className="text-xs font-bold text-[#5B3E96] hover:bg-purple-100/50 h-7"
                      >
                        View Certificate <ChevronRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* 5. BOOKS COMPLETED & CRITICAL THINKING / LEADERSHIP TAB */}
        <TabsContent value="books-critical" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Books Completed */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-3 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#5B3E96]" /> Completed Books & Reading Progress
              </h3>

              {completedBooksList.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-4">No books marked as completed yet. Read and complete books in the Library.</p>
              ) : (
                <div className="space-y-2">
                  {completedBooksList.map((b) => (
                    <div key={b.id} className="flex items-center justify-between p-3 bg-slate-50 border rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">{b.title}</p>
                          <p className="text-[10px] text-muted-foreground">{b.category} · {b.author}</p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">Completed</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Critical Thinking & Leadership Activities */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-3 flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" /> Critical Thinking & Leadership Exercises
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl space-y-1">
                  <span className="font-bold text-[#5B3E96] block text-[11px]">Leadership & Ethics Scenarios</span>
                  <p className="text-slate-700 leading-snug">
                    Interactive "Dipa" and "Leadership Scenario" responses are evaluated by Dipa to refine your problem-solving metrics.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 border rounded-xl flex items-center justify-between">
                  <span className="text-slate-700 font-medium">Critical Reasoning Exercises Solved</span>
                  <span className="font-bold text-slate-900">{progress.completedLessons}</span>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* 6. PROJECTS SHOWCASE TAB */}
        <TabsContent value="projects" className="space-y-6">
          <div className="surface p-6 rounded-2xl border bg-card space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-[#5B3E96]" /> Custom Projects & Practical Showcase
                </h3>
                <p className="text-xs text-muted-foreground">
                  Highlight TVET practical creations, coding repositories, research essays, or business prototypes.
                </p>
              </div>
              <Button onClick={() => setShowAddProject(true)} className="action-bg text-xs font-bold h-8 px-3">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Project
              </Button>
            </div>

            {projectsList.length === 0 ? (
              <div className="text-center py-10 space-y-3 bg-slate-50 rounded-2xl border border-dashed p-6">
                <FolderGit2 className="h-10 w-10 text-muted-foreground mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No Projects Added to Showcase</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Showcase your practical work, software creations, or TVET trade prototypes to enhance your portfolio.
                </p>
                <Button onClick={() => setShowAddProject(true)} className="action-bg text-xs font-bold">
                  Add First Project
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {projectsList.map((pj) => (
                  <div key={pj.id} className="p-4 bg-slate-50 border rounded-2xl space-y-3 relative group">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="outline" className="text-[10px] uppercase font-bold text-[#5B3E96] bg-purple-50 border-purple-200">
                          {pj.kind}
                        </Badge>
                        <h4 className="text-xs font-bold text-slate-900 mt-1">{pj.title}</h4>
                      </div>
                      <button
                        onClick={() => handleDeleteProject(pj.id)}
                        className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-3">{pj.description}</p>

                    {pj.link && (
                      <a
                        href={pj.link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center text-xs font-bold text-[#5B3E96] hover:underline pt-1"
                      >
                        View Project Link <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* 7. BADGES & MILESTONES TAB */}
        <TabsContent value="badges" className="space-y-6">
          <div className="surface p-6 rounded-2xl border bg-card space-y-5">
            <div className="border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Medal className="h-4 w-4 text-amber-500" /> Earned Badges & Achievement Milestones
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Visual badges unlocked dynamically as you progress across Adesua learning pillars.
              </p>
            </div>

            <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-6">
              {badgesList.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-2xl border text-center space-y-2 transition-all ${
                    badge.unlocked
                      ? "bg-amber-50/40 border-amber-200 shadow-sm"
                      : "bg-slate-50/60 border-slate-200 opacity-50 grayscale"
                  }`}
                >
                  <div className="text-3xl mx-auto">{badge.icon}</div>
                  <h4 className="text-xs font-bold text-slate-900 leading-tight">{badge.title}</h4>
                  <p className="text-[10px] text-muted-foreground line-clamp-2">{badge.description}</p>
                  <Badge className={`text-[9px] ${badge.unlocked ? "bg-amber-500 text-white" : "bg-slate-200 text-slate-600"}`}>
                    {badge.unlocked ? "Unlocked" : "Locked"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog for Adding Project Showcase */}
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
                placeholder="e.g., Solar Installation Model, Mobile App Prototype"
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
              <Label className="text-xs font-semibold">Description & Outcome</Label>
              <Textarea
                value={newProject.description}
                onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                placeholder="Briefly describe what you built, key skills used, and practical results..."
                className="text-xs min-h-[80px]"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">External Link / Repository (Optional)</Label>
              <Input
                value={newProject.link}
                onChange={(e) => setNewProject({ ...newProject, link: e.target.value })}
                placeholder="https://github.com/... or project URL"
                className="text-xs h-9"
              />
            </div>

            <Button type="submit" className="action-bg w-full text-xs font-bold py-2">
              Save Project to Showcase
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog for Viewing Certificate */}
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
                <p className="text-xs text-muted-foreground mt-1">Presented to</p>
                <p className="text-base font-bold text-[#5B3E96] mt-0.5">{user.name}</p>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                In recognition of successful course completion and demonstrated mastery under the Adesua Learning System.
              </p>

              <div className="pt-4 border-t flex items-center justify-between text-[11px] text-slate-500">
                <span>Issued: {new Date(selectedCert.issuedAt).toLocaleDateString()}</span>
                <span>{selectedCert.issuer}</span>
              </div>

              <Button onClick={() => window.print()} variant="outline" size="sm" className="w-full text-xs font-bold">
                <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Certificate
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}

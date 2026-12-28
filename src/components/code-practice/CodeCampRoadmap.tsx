import { FormattedLessonText } from "./FormattedLessonText";
import { useState } from "react";
import { type Technology, type PracticeLesson } from "@/lib/codePracticeData";
import { useCodePractice } from "@/lib/codePracticeStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Lock,
  Play,
  Award,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Code2,
  Terminal,
  FileCode,
  Coffee,
  Layout,
  Compass,
  GraduationCap,
  Download,
  Share2,
} from "lucide-react";
import { toast } from "sonner";

interface CodeCampRoadmapProps {
  technology: Technology;
  onSelectLesson: (lessonId: string) => void;
  onBackToCatalog: () => void;
  onOpenWorkspace: () => void;
}

export function CodeCampRoadmap({
  technology,
  onSelectLesson,
  onBackToCatalog,
  onOpenWorkspace,
}: CodeCampRoadmapProps) {
  const completedLessons = useCodePractice((s) => s.completedLessons);
  const completedChallenges = useCodePractice((s) => s.completedChallenges);
  const completedOrientations = useCodePractice((s) => s.completedOrientations);
  const completeOrientation = useCodePractice((s) => s.completeOrientation);
  const getLessonProgress = useCodePractice((s) => s.getLessonProgress);
  const isOrientationCompleted = useCodePractice((s) => s.isOrientationCompleted);
  const isTrackCompleted = useCodePractice((s) => s.isTrackCompleted);

  const orientationDone = isOrientationCompleted(technology.id);
  const progressPercent = getLessonProgress(technology.id);
  const trackCertified = isTrackCompleted(technology.id);

  const [certModalOpen, setCertModalOpen] = useState(false);

  const handleCompleteOrientation = () => {
    completeOrientation(technology.id);
    toast.success(`🎉 ${technology.name} Track Orientation completed! Stages 1+ unlocked.`);
  };

  // Icon selector based on technology
  const renderTechIcon = () => {
    const iconProps = { className: "h-8 w-8 text-white" };
    switch (technology.id) {
      case "python":
        return <FileCode {...iconProps} />;
      case "javascript":
        return <Code2 {...iconProps} />;
      case "typescript":
        return <ShieldCheck {...iconProps} />;
      case "java":
        return <Coffee {...iconProps} />;
      case "cpp":
        return <Terminal {...iconProps} />;
      case "html":
      case "css":
        return <Layout {...iconProps} />;
      default:
        return <Code2 {...iconProps} />;
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onBackToCatalog}
            className="h-9 px-3 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Catalog
          </Button>
          <div className="h-4 w-px bg-slate-200" />
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs capitalize font-medium text-slate-600 bg-slate-50">
              {technology.category === "programming" ? "Programming Language" : "Web Development"}
            </Badge>
            <Badge className="bg-[#5B3E96] text-white border-0 text-xs font-semibold">
              {technology.badge}
            </Badge>
          </div>
        </div>

        <Button
          onClick={onOpenWorkspace}
          className="action-bg text-xs font-bold h-9 px-4 gap-2 shadow-sm rounded-xl"
        >
          <Play className="h-3.5 w-3.5 fill-current" /> Open Code Workspace
        </Button>
      </div>

      {/* Hero Track Banner */}
      <div
        className="relative overflow-hidden rounded-3xl p-8 text-white shadow-xl border border-white/10"
        style={{
          background: `linear-gradient(135deg, ${technology.color}dd 0%, #0F172A 100%)`,
        }}
      >
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className="h-14 w-14 rounded-2xl flex items-center justify-center shadow-lg border border-white/20"
                style={{ backgroundColor: technology.color }}
              >
                {renderTechIcon()}
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold font-serif tracking-tight text-white">
                  {technology.name} Code Camp
                </h1>
                <p className="text-xs text-slate-300 font-medium">
                  Interactive Learning Track & Practice Pathway
                </p>
              </div>
            </div>

            <FormattedLessonText className="text-sm text-slate-200 leading-relaxed max-w-2xl">{technology.description}</FormattedLessonText>

            {/* Overall Progress Bar */}
            <div className="bg-slate-900/60 p-4 rounded-2xl border border-white/10 backdrop-blur-md space-y-2 max-w-xl">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-[#E87A24]" /> Track Progress
                </span>
                <span className="font-bold text-white font-mono">{progressPercent}% Completed</span>
              </div>
              <Progress value={progressPercent} className="h-2.5 bg-slate-800" />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {technology.lessons.filter((l) => completedLessons.includes(l.id)).length} of{" "}
                  {technology.lessons.length} Lessons Finished
                </span>
                <span>{orientationDone ? "Orientation Complete ✓" : "Orientation Pending"}</span>
              </div>
            </div>
          </div>

          {/* Certificate Preview / Status Side Card */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <div className="w-full bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-300">
                <Award className="h-7 w-7" />
              </div>

              {trackCertified ? (
                <div className="space-y-2">
                  <Badge className="bg-emerald-500 text-white font-bold text-xs px-3 py-1">
                    Track Mastery Achieved
                  </Badge>
                  <h3 className="font-serif font-bold text-base text-white">
                    {technology.name} Certificate Earned!
                  </h3>
                  <p className="text-xs text-slate-300">
                    Congratulations! You have completed all lessons and challenges in this track.
                  </p>
                  <Button
                    onClick={() => setCertModalOpen(true)}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs w-full h-9 shadow-md mt-1"
                  >
                    View Official Certificate
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Badge variant="outline" className="text-amber-300 border-amber-400/50 text-[11px]">
                    Track Certificate Locked
                  </Badge>
                  <h3 className="font-bold text-sm text-white">Earn {technology.name} Certification</h3>
                  <p className="text-xs text-slate-300 leading-normal">
                    Complete orientation and all {technology.lessons.length} guided lessons to unlock your Adesua Code Camp certificate.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ROADMAP SECTION 1: STAGE 0 ORIENTATION */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-purple-100 text-[#5B3E96] flex items-center justify-center font-bold font-serif text-lg">
              0
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif font-bold text-lg text-slate-900">
                  Track Orientation & Onboarding
                </h2>
                {orientationDone && (
                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Completed
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Essential track overview, environment setup rules, and learning objective guidance.
              </p>
            </div>
          </div>

          <Button
            onClick={handleCompleteOrientation}
            disabled={orientationDone}
            className={
              orientationDone
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs h-9 px-4 cursor-default"
                : "action-bg font-bold text-xs h-9 px-5 shadow-xs"
            }
          >
            {orientationDone ? (
              <>
                <CheckCircle2 className="h-4 w-4 mr-1.5 text-emerald-600" /> Orientation Completed
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-1.5" /> Mark Orientation Complete
              </>
            )}
          </Button>
        </div>

        {/* Orientation Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 text-xs">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1.5">
            <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <Compass className="h-4 w-4 text-[#5B3E96]" /> What You Will Learn
            </span>
            <p className="text-slate-600 leading-relaxed">
              Master fundamentals of {technology.name}, syntax rules, variable declarations, control structures, and practical code execution in browser sandboxes.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1.5">
            <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <BookOpen className="h-4 w-4 text-[#E87A24]" /> 4-Step Learning Method
            </span>
            <p className="text-slate-600 leading-relaxed">
              Every lesson is structured with <strong>Learn</strong> concept reading, <strong>Try Example</strong> snippet, <strong>Challenge</strong> evaluation, and <strong>Build Project</strong> practice.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1.5">
            <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <GraduationCap className="h-4 w-4 text-emerald-700" /> Gated Stages & Certificate
            </span>
            <p className="text-slate-600 leading-relaxed">
              Complete orientation to unlock Stage 1. Subsequent stages unlock as you validate code challenges in the Code Practice Workspace.
            </p>
          </div>
        </div>
      </div>

      {/* ROADMAP SECTION 2: GATED CURRICULUM STAGES */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif font-bold text-xl text-slate-900 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#5B3E96]" /> Guided Curriculum Stages
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            {!orientationDone ? "🔒 Complete Orientation above to unlock stages" : "🔓 Stages Unlocked"}
          </span>
        </div>

        {!orientationDone && (
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2.5">
              <Lock className="h-5 w-5 text-amber-700 shrink-0" />
              <p>
                <strong>Curriculum Gated:</strong> Complete the <strong>Stage 0 Track Orientation</strong> above to unlock access to Stage 1 lessons and interactive code challenges.
              </p>
            </div>
            <Button
              size="sm"
              onClick={handleCompleteOrientation}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-8 shrink-0"
            >
              Complete Orientation
            </Button>
          </div>
        )}

        {/* List of Lessons / Stages */}
        <div className="grid grid-cols-1 gap-4">
          {technology.lessons.map((lesson: PracticeLesson, idx: number) => {
            const isCompleted = completedLessons.includes(lesson.id);
            const isChallengePassed = completedChallenges.includes(lesson.id);
            // Gating logic: Lesson 0 (idx 0) unlocked if orientation complete. Subsequent lessons unlock if previous is completed.
            const isUnlocked = orientationDone && (idx === 0 || completedLessons.includes(technology.lessons[idx - 1].id));

            return (
              <div
                key={lesson.id}
                className={`bg-white rounded-3xl border p-5 shadow-xs transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  !isUnlocked
                    ? "opacity-60 bg-slate-50/70 border-slate-200"
                    : isCompleted
                    ? "border-emerald-200 hover:shadow-md"
                    : "border-slate-200 hover:border-purple-300 hover:shadow-md"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Stage Badge / Lock Indicator */}
                  <div
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 font-serif font-bold text-sm shadow-xs ${
                      !isUnlocked
                        ? "bg-slate-200 text-slate-500"
                        : isCompleted
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-purple-100 text-[#5B3E96] border border-purple-200"
                    }`}
                  >
                    {!isUnlocked ? (
                      <Lock className="h-5 w-5 text-slate-500" />
                    ) : isCompleted ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                    ) : (
                      `Stage ${idx + 1}`
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-purple-900 uppercase tracking-wide">
                        {lesson.moduleTitle}
                      </span>
                      {isCompleted && (
                        <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[10px] font-bold">
                          Finished ✓
                        </Badge>
                      )}
                      {isChallengePassed && (
                        <Badge className="bg-amber-100 text-amber-900 border-0 text-[10px] font-bold">
                          Challenge Passed 🏆
                        </Badge>
                      )}
                      {!isUnlocked && (
                        <Badge variant="outline" className="text-[10px] text-slate-500 border-slate-300">
                          Locked
                        </Badge>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-slate-900">{lesson.lessonTitle}</h3>
                    <FormattedLessonText className="text-xs text-slate-600 leading-relaxed max-w-2xl">{lesson.description}</FormattedLessonText>
                  </div>
                </div>

                <div className="w-full md:w-auto flex items-center justify-end gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <Button
                    disabled={!isUnlocked}
                    onClick={() => onSelectLesson(lesson.id)}
                    className={
                      !isUnlocked
                        ? "bg-slate-200 text-slate-500 font-semibold text-xs h-9"
                        : isCompleted
                        ? "bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 px-4 gap-1.5 shadow-xs"
                        : "action-bg font-bold text-xs h-9 px-5 gap-1.5 shadow-sm"
                    }
                  >
                    {!isUnlocked ? (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Gated
                      </>
                    ) : isCompleted ? (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" /> Review Lesson
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" /> Start Workspace <ChevronRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TRACK CERTIFICATE MODAL */}
      {certModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setCertModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-xl font-bold p-2"
            >
              ✕
            </button>

            <div className="text-center space-y-2">
              <Badge className="bg-[#E87A24] text-white border-0 font-bold px-3 py-1 text-xs">
                Adesua Code Camp Verified Certificate
              </Badge>
              <h2 className="font-serif text-2xl font-bold text-slate-900">
                Track Mastery Certificate
              </h2>
            </div>

            {/* Simulated Certificate Display */}
            <div className="bg-gradient-to-br from-purple-950 via-slate-900 to-purple-950 text-white p-8 rounded-2xl border-4 border-amber-400/80 shadow-inner space-y-6 text-center relative overflow-hidden">
              <div className="space-y-1">
                <div className="text-amber-400 font-bold tracking-widest text-[10px] uppercase">
                  Official Credential of Completion
                </div>
                <h3 className="font-serif text-xl font-bold text-white">
                  {technology.name} Code Camp Pathway
                </h3>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-300">This certifies that</div>
                <div className="text-xl font-bold text-amber-300 font-serif border-b border-amber-400/40 inline-block px-6 pb-1">
                  Adesua Learner
                </div>
                <div className="text-xs text-slate-300 pt-1">
                  has successfully completed all required lessons, code exercises, and practical challenges in the <strong>{technology.name}</strong> track.
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/20 text-[10px] text-slate-300">
                <div>
                  <span className="block text-slate-400">Verified Provider</span>
                  <strong className="text-white">Adesua Code Camp</strong>
                </div>
                <div className="h-10 w-10 rounded-full bg-amber-400/20 text-amber-300 flex items-center justify-center font-bold">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <span className="block text-slate-400">Date Issued</span>
                  <strong className="text-white">{new Date().toLocaleDateString()}</strong>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  toast.info("Certificate link copied to clipboard!");
                }}
                className="h-10 text-xs font-bold gap-1.5"
              >
                <Share2 className="h-4 w-4" /> Share Credential
              </Button>
              <Button
                onClick={() => {
                  toast.success("Downloading official PDF certificate...");
                  setCertModalOpen(false);
                }}
                className="action-bg h-10 text-xs font-bold gap-1.5 px-6 shadow-md"
              >
                <Download className="h-4 w-4" /> Download Certificate (PDF)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

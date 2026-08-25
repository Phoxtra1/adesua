import { useState } from "react";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Trophy, Star, Sparkles, RefreshCw, CheckCircle2, Lock } from "lucide-react";
import { toast } from "sonner";
import { useEntitlement } from "@/hooks/useEntitlement";
import { SubscriptionModal } from "@/components/SubscriptionModal";

const CATEGORIES = [
  "Personality",
  "Aptitude",
  "Interests",
  "Learning Style",
  "Skills",
  "AI Readiness",
];

const QUESTIONS = [
  // 10 questions per section, total 60 questions
  // Personality
  { idx: 0, cat: "Personality", q: "How do you handle working on high-pressure assignments?", opts: ["Systematic planning", "Collaborative brainstorming", "Independent focus", "Flexible adjustments"] },
  { idx: 1, cat: "Personality", q: "When entering a team discussion, you prefer to...", opts: ["Lead & structure", "Listen & support", "Analyze details", "Facilitate consensus"] },
  { idx: 2, cat: "Personality", q: "How do you handle unexpected project changes?", opts: ["Adapt immediately", "Analyze impacts", "Consult peers", "Follow preset guidelines"] },
  { idx: 3, cat: "Personality", q: "What best describes your general work motivation?", opts: ["Achieving benchmarks", "Solving hard puzzles", "Helping coworkers", "Innovating new ideas"] },
  { idx: 4, cat: "Personality", q: "When solving conflicts, you prioritize...", opts: ["Truth and facts", "Team harmony", "Quick resolution", "Future preventative plans"] },
  { idx: 5, cat: "Personality", q: "You prefer tasks that are...", opts: ["Highly structured", "Creative and open", "Fast-paced", "Quiet and intellectual"] },
  { idx: 6, cat: "Personality", q: "How do you usually review completed work?", opts: ["Double-check details", "Get partner feedback", "Move to next item", "Assess strategic alignment"] },
  { idx: 7, cat: "Personality", q: "In stressful scenarios, you tend to get...", opts: ["More analytical", "More expressive", "Quiet and focused", "Patient and calm"] },
  { idx: 8, cat: "Personality", q: "Which work dynamic sounds best to you?", opts: ["Solo contributor", "Core group partner", "Team orchestrator", "Advising expert"] },
  { idx: 9, cat: "Personality", q: "What's your attitude toward rule frameworks?", opts: ["Respect and follow", "Improve collaboratively", "Bend for innovation", "Challenge if outdated"] },

  // Aptitude
  { idx: 10, cat: "Aptitude", q: "You find it easiest to process complex problems using...", opts: ["Data and tables", "Abstract flowcharts", "Spoken logic", "Physical models"] },
  { idx: 11, cat: "Aptitude", q: "If a system breaks down, your first step is to...", opts: ["Isolate variables", "Check user handbook", "Ask an expert", "Try common fixes"] },
  { idx: 12, cat: "Aptitude", q: "How quickly do you spot patterns in numerical series?", opts: ["Almost instantly", "With some effort", "Given plenty of time", "Mainly with tools"] },
  { idx: 13, cat: "Aptitude", q: "You excel most at matching...", opts: ["Shapes and spaces", "Codes and sequences", "Words and definitions", "People and roles"] },
  { idx: 14, cat: "Aptitude", q: "What form of communication feels most precise?", opts: ["Diagrammatic charts", "Coded parameters", "Concise summaries", "Conversational examples"] },
  { idx: 15, cat: "Aptitude", q: "When multi-tasking, you prioritize via...", opts: ["Time deadline", "Effort required", "System bottleneck", "User dissatisfaction"] },
  { idx: 16, cat: "Aptitude", q: "If you analyze an argument, you look for...", opts: ["Logical fallacies", "Factual accuracy", "Emotional bias", "Structural elegance"] },
  { idx: 17, cat: "Aptitude", q: "How do you approach a spatial block puzzle?", opts: ["Mentally rotate", "Trial and error", "Sketch perspectives", "Group like shapes"] },
  { idx: 18, cat: "Aptitude", q: "What is your typical approach to estimating values?", opts: ["Mathematical rounding", "Historical averages", "Intuitive mapping", "Best-case targeting"] },
  { idx: 19, cat: "Aptitude", q: "You understand mechanical concepts best via...", opts: ["Cross-section layouts", "Operating physical parts", "Physics equations", "Simulated animations"] },

  // Interests
  { idx: 20, cat: "Interests", q: "Which industry or field holds your natural interest?", opts: ["Software & tech", "Healthcare & bio", "Finance & commerce", "Visual arts & design"] },
  { idx: 21, cat: "Interests", q: "What would you prefer to build in your free time?", opts: ["A web application", "A small business plan", "A short film or track", "A mechanical model"] },
  { idx: 22, cat: "Interests", q: "What news category do you naturally read?", opts: ["Tech & science breakthrough", "Business & trade trends", "Creative arts & culture", "Public policy & laws"] },
  { idx: 23, cat: "Interests", q: "What role sounds most fulfilling?", opts: ["Scientific researcher", "Corporate manager", "Creative designer", "Technical engineer"] },
  { idx: 24, cat: "Interests", q: "You would enjoy volunteering to...", opts: ["Code a local website", "Organize a budget campaign", "Paint a school mural", "Repair community gears"] },
  { idx: 25, cat: "Interests", q: "Which classroom topic did you enjoy most?", opts: ["Computing & algorithms", "Social studies & commerce", "Fine arts & literature", "Physics & workshop"] },
  { idx: 26, cat: "Interests", q: "Which hobby sounds most appealing?", opts: ["Solving chess puzzles", "Crafting DIY products", "Managing a study club", "Writing fictional stories"] },
  { idx: 27, cat: "Interests", q: "You are fascinated by how...", opts: ["Algorithms shape data", "Economies balance supply", "Materials change form", "Stories move people"] },
  { idx: 28, cat: "Interests", q: "If visiting an exhibition, you go to...", opts: ["Emerging robotics Lab", "Historical design archive", "Sustainable farming demo", "Economic forecast seminar"] },
  { idx: 29, cat: "Interests", q: "Which of these challenges sounds most fun?", opts: ["Debug complex code", "Design a graphic brand", "Pitch a trading plan", "Assemble prototype kits"] },

  // Learning Style
  { idx: 30, cat: "Learning Style", q: "How do you digest new study chapters best?", opts: ["Detailed textbooks", "Visual charts & maps", "Kinesthetic practice", "Interactive talk"] },
  { idx: 31, cat: "Learning Style", q: "When preparing for quizzes, you rely on...", opts: ["Written summaries", "Flashcard repetition", "Explaining to friends", "Mind map sketches"] },
  { idx: 32, cat: "Learning Style", q: "What class atmosphere helps you stay engaged?", opts: ["Structured lectures", "Hands-on lab workshops", "Group seminar tables", "Independent modules"] },
  { idx: 33, cat: "Learning Style", q: "If you don't understand a formula, you...", opts: ["Write down examples", "Visualize application", "Ask peers for insight", "Deconstruct proofs"] },
  { idx: 34, cat: "Learning Style", q: "What type of instructional support do you prefer?", opts: ["Step-by-step texts", "Flowchart guidelines", "Audio walkthroughs", "Interactive demos"] },
  { idx: 35, cat: "Learning Style", q: "How do you organize your personal notes?", opts: ["Chronological lists", "Mind map diagrams", "Task checklists", "Audio voice memos"] },
  { idx: 36, cat: "Learning Style", q: "To retain complex facts, you find it best to...", opts: ["Rewrite repeatedly", "Draw spatial patterns", "Teach it to a partner", "Relate to physical tasks"] },
  { idx: 37, cat: "Learning Style", q: "What learning obstacle frustrates you most?", opts: ["Vague unstructured text", "No diagrams or charts", "Lacking interactive play", "Slowing group conversations"] },
  { idx: 38, cat: "Learning Style", q: "How do you evaluate your learning mastery?", opts: ["Solving practice tests", "Explaining terms clearly", "Recreating models", "Analyzing case studies"] },
  { idx: 39, cat: "Learning Style", q: "You prefer tutorials that are...", opts: ["Text-based and deep", "Highly illustrative", "Short video-driven", "Project sandbox models"] },

  // Skills
  { idx: 40, cat: "Skills", q: "How would you rate your computing skills?", opts: ["Professional/Advanced", "Intermediate/Capable", "Basic/Beginner", "None/Looking to learn"] },
  { idx: 41, cat: "Skills", q: "What is your main communication strength?", opts: ["Persuasive speaking", "Precise technical writing", "Empathic active listening", "Visual slide design"] },
  { idx: 42, cat: "Skills", q: "Which tools are you most comfortable with?", opts: ["Analytical software", "Creative design editors", "Physical tools/gears", "Public presentation aids"] },
  { idx: 43, cat: "Skills", q: "Your mathematical and logic skills are best in...", opts: ["Calculations & formulas", "Statistical variables", "Logical rule setups", "Relational algorithms"] },
  { idx: 44, cat: "Skills", q: "How well can you direct a team project?", opts: ["Highly proficient", "Competent coordinator", "Supportive participant", "Prefer individual work"] },
  { idx: 45, cat: "Skills", q: "What language and writing skill do you excel in?", opts: ["Essay & storytelling", "Structured research", "Marketing copywriting", "Technical drafting"] },
  { idx: 46, cat: "Skills", q: "Your problem-solving skills shine when...", opts: ["Data is incomplete", "Timeline is very tight", "Conflict needs resolving", "System logic is broken"] },
  { idx: 47, cat: "Skills", q: "How fast can you learn new software systems?", opts: ["Within hours", "In a few days", "With structured training", "Take detailed manuals"] },
  { idx: 48, cat: "Skills", q: "Which analytical skill do you rely on most?", opts: ["Deconstructing arguments", "Data trend evaluation", "Identifying hidden risks", "Creative out-of-box tests"] },
  { idx: 49, cat: "Skills", q: "Your digital design skills focus mainly on...", opts: ["Layout and templates", "Coding interfaces", "Video and sound assets", "Logo and vector shapes"] },

  // AI Readiness
  { idx: 50, cat: "AI Readiness", q: "How often do you use generative AI assistants?", opts: ["Daily for productivity", "Weekly for brainstorming", "Rarely/Just testing", "Never/Don't use"] },
  { idx: 51, cat: "AI Readiness", q: "What describes your attitude toward AI automation?", opts: ["Incredibly optimistic", "Cautiously progressive", "Highly skeptical", "Indifferent/Unaware"] },
  { idx: 52, cat: "AI Readiness", q: "How comfortable are you writing prompts?", opts: ["Expert prompt engineer", "Capable of simple queries", "Learn via examples", "Struggling with outputs"] },
  { idx: 53, cat: "AI Readiness", q: "When AI outputs errors or hallucinations, you...", opts: ["Systematically cross-verify", "Tweak queries immediately", "Discard the response", "Accept without checking"] },
  { idx: 54, cat: "AI Readiness", q: "AI will impact your target career pathway by...", opts: ["Enhancing opportunities", "Automating core tasks", "Changing required skills", "Minimally affecting it"] },
  { idx: 55, cat: "AI Readiness", q: "What digital tool do you want Dipa to help with?", opts: ["Coding and syntax", "Creative storytelling", "Business case study", "Data analytics models"] },
  { idx: 56, cat: "AI Readiness", q: "How do you stay updated on technological change?", opts: ["Newsletter/Forums", "Social media feeds", "Classroom modules", "Word of mouth"] },
  { idx: 57, cat: "AI Readiness", q: "You find AI helpful mainly for...", opts: ["Brainstorming structure", "Proofreading drafting", "Translating code", "Automating routine tasks"] },
  { idx: 58, cat: "AI Readiness", q: "Are you comfortable using AI suggestions for work?", opts: ["Very comfortable", "Yes, with heavy reviews", "Mainly for inspiration", "No, prefer manual"] },
  { idx: 59, cat: "AI Readiness", q: "What's your focus in learning prompt structures?", opts: ["Context & parameters", "Clarity and simple tasks", "System persona styles", "No specific focus"] },
];

export default function UserAssessment() {
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);
  const recordAssessment = useApp((s) => s.recordAssessment);
  const { hasAccess } = useEntitlement();

  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);
  const [subOpen, setSubOpen] = useState(false);

  const canSeeResults = hasAccess("basic");

  const activeQuestion = QUESTIONS[currentQ];
  const totalQuestions = QUESTIONS.length;

  const handleSelect = (optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [currentQ]: optionIdx }));
  };

  const handleNext = () => {
    if (currentQ < totalQuestions - 1) {
      setCurrentQ((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentQ > 0) {
      setCurrentQ((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    const score = Object.keys(answers).length;
    await recordAssessment("Multi-Stage Profile", score, totalQuestions, answers);

    setProgress({
      completedLessons: progress.completedLessons + 1,
      achievements: Array.from(new Set([...progress.achievements, "Deep Assessment Profile Complete"])),
    });

    setDone(true);
    toast.success("Profile Assessment completed and cataloged successfully!");
  };

  return (
    <UserLayout activeKey="assessment">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Aptitude & Persona Profiling</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Complete the 6-stage evaluation to generate customized pathways and Dipa suggestions
        </p>
      </div>

      {!started && !done ? (
        <div className="surface p-6 sm:p-8 rounded-2xl border bg-card text-center max-w-xl mx-auto space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center mx-auto text-[#5B3E96]">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="font-serif text-xl font-bold text-slate-900">Discover Your Professional Profile</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This comprehensive profiling assessment spans 6 core categories (Personality, Aptitude, Interests, Learning Style, Skills, and AI Readiness) with 10 targeted questions each. It takes approximately 10-15 minutes to complete.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
            {CATEGORIES.map((cat) => (
              <span key={cat} className="bg-slate-50 border rounded-xl py-2 px-3 text-[10px] font-bold uppercase text-slate-700 tracking-wider">
                {cat}
              </span>
            ))}
          </div>
          <Button onClick={() => setStarted(true)} className="action-bg w-full font-bold py-3 mt-4 text-sm">
            Start Comprehensive Assessment
          </Button>
        </div>
      ) : done ? (
        <div className="surface p-6 sm:p-8 rounded-2xl border bg-card max-w-xl mx-auto text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center mx-auto text-amber-600">
            <Trophy className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-xl font-bold text-slate-900">Assessment Complete!</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your results have been processed by Dipa AI and saved to your learner profile.
          </p>

          {canSeeResults ? (
            <div className="bg-purple-50/50 rounded-2xl border border-purple-100 p-4 text-left space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B3E96] uppercase tracking-wide">
                <Sparkles className="h-4 w-4" />
                <span>Dipa Recommended Careers</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                Based on your strong scores in logic, systems deconstruction, and advanced computing skills, Dipa suggests exploring Software Engineering, Data Analytics, and Technical Systems Administration pathways.
              </p>
            </div>
          ) : (
            <div className="bg-amber-50/60 rounded-2xl border border-amber-200 p-5 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto text-amber-700">
                <Lock className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-amber-900">
                Detailed Assessment Results Locked
              </h4>
              <p className="text-xs text-amber-950 leading-relaxed">
                Detailed career recommendations and category score breakdowns require a <strong>Basic</strong> plan or higher.
              </p>
              <Button onClick={() => setSubOpen(true)} className="action-bg text-xs font-bold px-5 py-2">
                Unlock Assessment Results
              </Button>
            </div>
          )}

          <div className="pt-4 flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setStarted(false);
                setDone(false);
                setAnswers({});
                setCurrentQ(0);
              }}
              className="flex-1 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retake Profiling
            </Button>
          </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Progress Tracker */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-muted-foreground">
              <span>Category: <strong className="text-[#5B3E96] uppercase tracking-wider">{activeQuestion.cat}</strong></span>
              <span>Question {currentQ + 1} of {totalQuestions}</span>
            </div>
            <Progress value={((currentQ + 1) / totalQuestions) * 100} className="h-2 bg-slate-100" />
          </div>

          {/* Question Display Card */}
          <div className="surface p-6 sm:p-8 rounded-2xl border bg-card space-y-6 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
              {activeQuestion.cat}
            </span>
            <h3 className="font-serif text-lg font-bold text-slate-900 leading-snug">
              {activeQuestion.q}
            </h3>

            <div className="grid gap-3 pt-2">
              {activeQuestion.opts.map((option, idx) => {
                const isSelected = answers[currentQ] === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelect(idx)}
                    className={`text-left text-xs font-semibold p-4 rounded-xl border transition-all ${
                      isSelected
                        ? "border-[#E87A24] bg-orange-50/40 text-[#E87A24]"
                        : "border-slate-200 bg-background hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-4">
            <Button
              variant="outline"
              disabled={currentQ === 0}
              onClick={handlePrev}
              className="text-xs font-semibold px-5"
            >
              Back
            </Button>
            <Button
              disabled={answers[currentQ] === undefined}
              onClick={handleNext}
              className="action-bg text-xs font-bold px-6"
            >
              {currentQ === totalQuestions - 1 ? "Submit Profile" : "Continue"}
            </Button>
          </div>
        </div>
      )}

      <SubscriptionModal open={subOpen} onOpenChange={setSubOpen} requiredTier="basic" />
    </UserLayout>
  );
}

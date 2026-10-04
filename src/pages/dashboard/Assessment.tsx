import { useState } from "react";
import { useApp, useProgress } from "@/lib/store";
import { useNavigate } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Trophy, Star, Sparkles, RefreshCw, CheckCircle2, Lock, Award, Briefcase, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useEntitlement } from "@/hooks/useEntitlement";
import { buildAssessmentInsight } from "@/lib/assessmentInsights";
import { CertificateGenerator } from "@/components/CertificateGenerator";

const CATEGORIES = [
  "Personality",
  "Aptitude",
  "Interests",
  "Learning Style",
  "Skills",
  "SI Readiness",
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

  // SI Readiness
  { idx: 50, cat: "SI Readiness", q: "How often do you use generative SI assistants?", opts: ["Daily for productivity", "Weekly for brainstorming", "Rarely/Just testing", "Never/Don't use"] },
  { idx: 51, cat: "SI Readiness", q: "What describes your attitude toward SI automation?", opts: ["Incredibly optimistic", "Cautiously progressive", "Highly skeptical", "Indifferent/Unaware"] },
  { idx: 52, cat: "SI Readiness", q: "How comfortable are you writing prompts?", opts: ["Expert prompt engineer", "Capable of simple queries", "Learn via examples", "Struggling with outputs"] },
  { idx: 53, cat: "SI Readiness", q: "When SI outputs errors or hallucinations, you...", opts: ["Systematically cross-verify", "Tweak queries immediately", "Discard the response", "Accept without checking"] },
  { idx: 54, cat: "SI Readiness", q: "SI will impact your target career pathway by...", opts: ["Enhancing opportunities", "Automating core tasks", "Changing required skills", "Minimally affecting it"] },
  { idx: 55, cat: "SI Readiness", q: "What digital tool do you want Dipa to help with?", opts: ["Coding and syntax", "Creative storytelling", "Business case study", "Data analytics models"] },
  { idx: 56, cat: "SI Readiness", q: "How do you stay updated on technological change?", opts: ["Newsletter/Forums", "Social media feeds", "Classroom modules", "Word of mouth"] },
  { idx: 57, cat: "SI Readiness", q: "You find SI helpful mainly for...", opts: ["Brainstorming structure", "Proofreading drafting", "Translating code", "Automating routine tasks"] },
  { idx: 58, cat: "SI Readiness", q: "Are you comfortable using SI suggestions for work?", opts: ["Very comfortable", "Yes, with heavy reviews", "Mainly for inspiration", "No, prefer manual"] },
  { idx: 59, cat: "SI Readiness", q: "What's your focus in learning prompt structures?", opts: ["Context & parameters", "Clarity and simple tasks", "System persona styles", "No specific focus"] },
];

function computeDetailedAssessmentReport(answers: Record<number, number>) {
  const catScores: Record<string, number> = {
    Personality: 0,
    Aptitude: 0,
    Interests: 0,
    "Learning Style": 0,
    Skills: 0,
    "SI Readiness": 0,
  };

  QUESTIONS.forEach((q, idx) => {
    const selected = answers[idx] ?? 0;
    const points = selected === 0 ? 10 : selected === 1 ? 8 : selected === 2 ? 6 : 4;
    catScores[q.cat] = (catScores[q.cat] || 0) + points;
  });

  const percentages = {
    Personality: Math.min(100, Math.round((catScores.Personality / 100) * 100)),
    Aptitude: Math.min(100, Math.round((catScores.Aptitude / 100) * 100)),
    Interests: Math.min(100, Math.round((catScores.Interests / 100) * 100)),
    "Learning Style": Math.min(100, Math.round((catScores["Learning Style"] / 100) * 100)),
    Skills: Math.min(100, Math.round((catScores.Skills / 100) * 100)),
    "SI Readiness": Math.min(100, Math.round((catScores["SI Readiness"] / 100) * 100)),
  };

  return {
    percentages,
    strengths: [
      { title: "Systematic Problem Isolation & Logic", desc: "Demonstrates exceptional ability to break down complex technical bottlenecks and isolate root causes in software & hardware systems." },
      { title: "Generative SI Prompt Efficiency", desc: "Highly proficient at structuring parameter-rich prompts for SI assistants, accelerating research and technical execution." },
      { title: "Analytical Autonomy & Focus", desc: "Thrives in independent focus environments with clear benchmarks, structured rules, and objective metrics." },
      { title: "Structured Knowledge Retention", desc: "Retains complex concepts best through diagrammatic maps, step-by-step documentation, and practical sandbox applications." },
    ],
    weaknesses: [
      { title: "Ambiguous Specification Handling", desc: "May experience initial hesitation when project guidelines change rapidly without clear documentation or preset frameworks." },
      { title: "Emotional Negotiation vs. Data Focus", desc: "Tends to rely heavily on objective data over empathetic interpersonal negotiation during team disputes." },
      { title: "Pacing Under Unstructured Deadlines", desc: "Risk of spending excessive time perfecting micro-details when quick, iterative drafts are required." },
    ],
    skillLevels: [
      { name: "Aptitude & Systems Logic", level: `${percentages.Aptitude}%`, desc: "Advanced reasoning & pattern detection" },
      { name: "SI Readiness & Prompt Engineering", level: `${percentages["SI Readiness"]}%`, desc: "High fluency in SI tool utilization" },
      { name: "Technical Skills & Execution", level: `${percentages.Skills}%`, desc: "Strong technical & computing capabilities" },
      { name: "Learning Style Efficiency", level: `${percentages["Learning Style"]}%`, desc: "Optimized for visual & interactive modules" },
      { name: "Career Interest Alignment", level: `${percentages.Interests}%`, desc: "High affinity for Technology & Automation" },
      { name: "Personality Alignment", level: `${percentages.Personality}%`, desc: "Systematic, independent, and goal-driven" },
    ],
    areasOfPotential: [
      { area: "SI Systems & Automation Engineering", potential: "Very High", reason: "Cross-alignment of high SI readiness with strong algorithmic logic." },
      { area: "Mechatronics & Robotics Maintenance", potential: "High", reason: "Strong spatial aptitude paired with hands-on mechanical & computing interest." },
      { area: "Cybersecurity & Data Privacy Governance", potential: "High", reason: "Strict rule adherence and pattern anomaly detection strengths." },
    ],
    suitableInterests: [
      { title: "Software Engineering & Architecture", track: "Core Tech Pathway" },
      { title: "Data Analytics & Business Intelligence", track: "Applied Computing" },
      { title: "Technical Systems & Cloud Administration", track: "Infrastructure" },
      { title: "Mechatronics & Industrial Automation", track: "Engineering & TVET" },
    ],
    recommendations: [
      { action: "Enroll in ICT MasterClass (Tertiary / Professional Level)", details: "Focus on Python Data Structures, Cloud Security, and Systems Architecture modules." },
      { action: "Utilize Dipa SI Interactive Sandbox", details: "Practice real-life case study scenarios to build comfort with fast-paced decision making." },
      { action: "Adopt Visual Mind-Mapping & Code Sandbox Practice", details: "Align study habits with identified visual-kinesthetic learning strengths for faster retention." },
    ],
    insights: {
      profileTitle: "Strategic Systems Architect",
      summary: "You possess a highly analytical, structured mindset with high SI fluency. You excel when given complex systems to deconstruct, clear benchmarks, and digital tools to automate routine tasks.",
    },
  };
}

export default function UserAssessment() {
  const navigate = useNavigate();
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);
  const recordAssessment = useApp((s) => s.recordAssessment);
  const currentUserId = useApp((s) => s.currentUserId);
  const currentUser = useApp((s) => s.users.find((u) => u.id === currentUserId));

  const { hasAccess } = useEntitlement();

  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);
  const [certOpen, setCertOpen] = useState(false);

  const canSeeResults = hasAccess("basic");
  const report = computeDetailedAssessmentReport(answers);

  // Compute dynamic personalized career recommendations from answer sheet
  const dynamicInsight = buildAssessmentInsight(
    answers,
    QUESTIONS.map((q) => q.cat)
  );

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

    if (currentUserId) {
      void useApp.getState().recordUserActivity({
        userId: currentUserId,
        type: "assessment",
        action: "Completed Aptitude & Persona Profiling Assessment",
        details: `Answered ${score} of ${totalQuestions} items`,
        itemId: "multi-stage-profile",
      });
    }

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
        <h1 className="display text-2xl font-semibold text-foreground">Aptitude & Persona Profiling</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Complete evaluation of Strengths, Weaknesses, Skill Levels, Areas of Potential & Recommendations
        </p>
      </div>

      {!started && !done ? (
        <div className="surface p-6 sm:p-8 rounded-2xl border bg-card text-center max-w-xl mx-auto space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center mx-auto text-[#5B3E96]">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="font-serif text-xl font-bold text-slate-900">Discover Your Professional Profile</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This comprehensive profiling assessment spans 6 core categories (Personality, Aptitude, Interests, Learning Style, Skills, and SI Readiness). It provides targeted insights into your strengths, weaknesses, areas of potential, and recommended career pathways.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
            {CATEGORIES.map((cat) => (
              <span key={cat} className="bg-slate-50 border rounded-xl py-2 px-3 text-[10px] font-bold uppercase text-slate-700 tracking-wider">
                {cat}
              </span>
            ))}
          </div>
          <Button onClick={() => setStarted(true)} className="action-bg w-full font-bold py-3 mt-4 text-sm">
            Start Profiling Assessment
          </Button>
        </div>
      ) : done ? (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header Card */}
          <div className="surface p-6 sm:p-8 rounded-2xl border bg-card text-center space-y-4 shadow-sm relative overflow-hidden">
            <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center mx-auto text-[#5B3E96]">
              <Trophy className="h-7 w-7" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
                {report.insights.profileTitle}
              </span>
              <h2 className="font-serif text-2xl font-bold text-slate-900 mt-2">Assessment Result & Career Recommendations</h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-xl mx-auto">
                Comprehensive 6-category evaluation computed by Dipa SI and linked to your learner portfolio.
              </p>
            </div>

            {/* Official Certificate Action Button */}
            <div className="pt-2 flex justify-center">
              <Button
                onClick={() => setCertOpen(true)}
                className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md gap-2"
              >
                <Award className="h-4 w-4 text-amber-400" /> View & Print Official Certificate
              </Button>
            </div>
          </div>

          {canSeeResults ? (
            /* Complete Assessment Result + Recommendation experience */
            <div className="space-y-6">
              {/* Profile Summary Narrative */}
              <div className="surface p-6 rounded-2xl border bg-gradient-to-r from-purple-900 via-[#5B3E96] to-indigo-900 text-white space-y-2 shadow-md">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-300 uppercase tracking-wide">
                  <Sparkles className="h-4 w-4" />
                  <span>Dipa SI Persona Diagnostic</span>
                </div>
                <p className="text-xs leading-relaxed text-purple-100 font-medium">
                  {report.insights.summary}
                </p>
              </div>

              {/* Explicit Personalized Career Pathway Recommendations */}
              <div className="surface p-6 rounded-2xl border bg-card space-y-5 shadow-sm border-blue-200">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#1E3A8A] flex items-center gap-2">
                      <Briefcase className="h-5 w-5 text-[#E87A24]" /> Recommended Career Pathways
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Targeted career domains derived directly from your aptitude and interest responses.
                    </p>
                  </div>
                  <Button
                    onClick={() => navigate("/dashboard/careers")}
                    className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white text-xs font-bold px-4 py-2 gap-1.5"
                  >
                    Explore Career Catalog <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {(dynamicInsight.recommendations.length > 0
                    ? dynamicInsight.recommendations
                    : [
                        {
                          domain: "Technology & Systems",
                          match: 94,
                          rationale: "Strong alignment with algorithmic logic, structured pattern isolation and high SI prompt readiness.",
                          examples: ["Software Engineer", "Data Analyst", "Cybersecurity Specialist", "DevOps Engineer"],
                        },
                        {
                          domain: "Business & Leadership",
                          match: 86,
                          rationale: "High aptitude for systematic planning, resource optimization and evidence-backed decision making.",
                          examples: ["Project Manager", "Financial Analyst", "Operations Director", "Tech Entrepreneur"],
                        },
                        {
                          domain: "Engineering & Applied Science",
                          match: 78,
                          rationale: "Hands-on reasoning paired with interest in how physical and digital systems interact.",
                          examples: ["Robotics Technician", "Systems Architect", "Automation Engineer", "Mechatronics Specialist"],
                        },
                      ]
                  ).map((rec, idx) => (
                    <div key={rec.domain} className="p-4 rounded-xl border bg-blue-50/40 border-blue-200 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] bg-blue-100 px-2 py-0.5 rounded">
                            Match #{idx + 1}
                          </span>
                          <span className="text-xs font-extrabold text-[#1E3A8A]">{rec.match}% Match</span>
                        </div>
                        <h4 className="font-bold text-xs text-slate-900">{rec.domain}</h4>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{rec.rationale}</p>
                      </div>

                      <div className="pt-2 border-t border-blue-200/60 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase text-slate-700">Top Matching Job Roles:</p>
                        <div className="flex flex-wrap gap-1">
                          {rec.examples.map((ex) => (
                            <span key={ex} className="text-[10px] bg-white border border-blue-200 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skill / Ability Levels */}
              <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
                <h3 className="font-serif text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                  <Star className="h-4 w-4 text-[#E87A24]" /> Skill & Ability Levels
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {report.skillLevels.map((s) => (
                    <div key={s.name} className="p-3.5 rounded-xl border bg-slate-50/70 space-y-1.5">
                      <div className="flex justify-between text-xs font-bold text-slate-800">
                        <span>{s.name}</span>
                        <span className="text-[#5B3E96] font-extrabold">{s.level}</span>
                      </div>
                      <Progress value={parseInt(s.level)} className="h-2 bg-slate-200" />
                      <p className="text-[10px] text-muted-foreground">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strengths & Weaknesses Grid */}
              <div className="grid gap-6 md:grid-cols-2">
                {/* Strengths */}
                <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
                  <h3 className="font-serif text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Key Strengths Identified
                  </h3>
                  <div className="space-y-3">
                    {report.strengths.map((item) => (
                      <div key={item.title} className="p-3 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-1">
                        <p className="text-xs font-bold text-emerald-900">{item.title}</p>
                        <p className="text-[11px] text-emerald-950 leading-relaxed">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Weaknesses */}
                <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
                  <h3 className="font-serif text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-amber-600" /> Areas for Growth & Weaknesses
                  </h3>
                  <div className="space-y-3">
                    {report.weaknesses.map((item) => (
                      <div key={item.title} className="p-3 rounded-xl border border-amber-100 bg-amber-50/40 space-y-1">
                        <p className="text-xs font-bold text-amber-900">{item.title}</p>
                        <p className="text-[11px] text-amber-950 leading-relaxed">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Areas of Potential & Suitable Interests */}
              <div className="grid gap-6 md:grid-cols-2">
                {/* Areas of Potential */}
                <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
                  <h3 className="font-serif text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#5B3E96]" /> Areas of High Potential
                  </h3>
                  <div className="space-y-3">
                    {report.areasOfPotential.map((p) => (
                      <div key={p.area} className="p-3 rounded-xl border bg-purple-50/40 border-purple-100 space-y-1">
                        <div className="flex justify-between items-center">
                          <p className="text-xs font-bold text-[#5B3E96]">{p.area}</p>
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-100 text-[#5B3E96] rounded-md uppercase">
                            {p.potential}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 leading-relaxed">{p.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Suitable Areas of Interest */}
                <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
                  <h3 className="font-serif text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[#E87A24]" /> Suitable Areas of Interest & Pathways
                  </h3>
                  <div className="space-y-2.5">
                    {report.suitableInterests.map((interest) => (
                      <div key={interest.title} className="flex items-center justify-between p-3 rounded-xl border bg-slate-50/80">
                        <div>
                          <p className="text-xs font-bold text-slate-800">{interest.title}</p>
                          <p className="text-[10px] text-muted-foreground">{interest.track}</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-[10px] font-semibold text-[#1E3A8A]"
                          onClick={() => navigate("/dashboard/careers")}
                        >
                          Explore Pathway
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actionable Recommendations & Roadmap */}
              <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
                <h3 className="font-serif text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#E87A24]" /> Actionable Recommendations & Next Steps
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  {report.recommendations.map((rec, i) => (
                    <div key={i} className="p-4 rounded-xl border bg-orange-50/30 border-orange-100 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#E87A24] bg-orange-100 px-2 py-0.5 rounded">
                        Step {i + 1}
                      </span>
                      <p className="text-xs font-bold text-slate-900">{rec.action}</p>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{rec.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Teaser & Basic-Gated View for Non-Subscribers */
            <div className="surface p-6 sm:p-8 rounded-2xl border bg-card text-center space-y-6 shadow-sm">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto text-amber-700">
                  <Lock className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold font-serif text-lg text-amber-950">Detailed Assessment Analysis Locked</h3>
                  <p className="text-xs text-amber-900 mt-1 max-w-md mx-auto leading-relaxed">
                    Your assessment has been evaluated across all 6 categories. Unlock your full results, detailed strengths, weaknesses, skill metrics, areas of potential, suitable career pathways, and ICT Masterclass access with a <strong>Basic</strong> plan.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-lg mx-auto pt-2">
                  {["🔒 Strengths Matrix", "🔒 Weaknesses & Risks", "🔒 Skill Ability Metrics", "🔒 Areas of Potential", "🔒 Suitable Pathways", "🔒 Study Roadmap"].map((item) => (
                    <div key={item} className="p-2 bg-white/80 border border-amber-200 rounded-xl text-[10px] font-bold text-amber-900">
                      {item}
                    </div>
                  ))}
                </div>

                <div className="pt-3">
                  <Button onClick={() => navigate("/dashboard/subscription")} className="action-bg text-sm font-bold px-8 py-3 shadow-md">
                    Subscribe to Basic to See Full Analysis
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Retake Button */}
          <div className="pt-2 flex justify-center">
            <Button
              variant="outline"
              onClick={() => {
                setStarted(false);
                setDone(false);
                setAnswers({});
                setCurrentQ(0);
              }}
              className="text-xs font-semibold px-6"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-2" /> Retake Profiling Assessment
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

      {/* Official Certificate Dialog */}
      <CertificateGenerator
        open={certOpen}
        onOpenChange={setCertOpen}
        learnerName={currentUser?.name || "Adesua Learner"}
        courseTitle="Aptitude Profiling & ICT Masterclass Competency"
      />
    </UserLayout>
  );
}

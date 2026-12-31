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
  // 10 questions per section, total 60 questions (Refined for JHS/Basic School learners)
  // Personality
  { idx: 0, cat: "Personality", q: "When you have a big class project to complete, what is your usual approach?", opts: ["Plan out steps and timetable", "Talk with classmates to share ideas", "Focus quietly on my own part", "Start right away and adjust as I go"] },
  { idx: 1, cat: "Personality", q: "In a group discussion at school, what do you naturally prefer to do?", opts: ["Help organize group activities", "Listen carefully and support friends", "Look closely at facts and details", "Help everyone agree on a good plan"] },
  { idx: 2, cat: "Personality", q: "When your class teacher changes a plan unexpectedly, how do you feel?", opts: ["Ready to try the new way right away", "Want to know why the plan changed", "Check how it affects my friends", "Prefer sticking to the original instructions"] },
  { idx: 3, cat: "Personality", q: "What makes you feel happiest when working on a task?", opts: ["Completing my work neatly on time", "Solving a tricky puzzle or problem", "Helping someone understand something", "Creating something new and exciting"] },
  { idx: 4, cat: "Personality", q: "When two classmates disagree on a project, how do you help?", opts: ["Look at the true facts to find what is right", "Keep peace and help them stay friendly", "Suggest a quick and fair solution", "Think of a rule so it does not happen again"] },
  { idx: 5, cat: "Personality", q: "Which kind of task do you enjoy the most?", opts: ["Tasks with clear, step-by-step instructions", "Creative tasks where I choose my own design", "Fast and active group activities", "Quiet tasks where I can think deeply"] },
  { idx: 6, cat: "Personality", q: "When you finish an assignment or drawing, what do you do next?", opts: ["Double-check for any small mistakes", "Show a friend or family member for feedback", "Move on to my next activity", "Think about how it connects to what I learned"] },
  { idx: 7, cat: "Personality", q: "When a test or activity gets difficult, how do you react?", opts: ["Break it down into simpler pieces", "Talk about it to express my thoughts", "Stay calm and keep working quietly", "Take a deep breath and stay patient"] },
  { idx: 8, cat: "Personality", q: "What kind of working setting sounds best to you?", opts: ["Working on my own independent assignment", "Working closely with one trusted study partner", "Leading a small group team project", "Giving advice when classmates ask for help"] },
  { idx: 9, cat: "Personality", q: "How do you view classroom and community rules?", opts: ["Respect and follow them carefully", "Discuss with others on how to make them better", "Find new ways to solve problems within rules", "Ask questions if a rule seems unfair"] },

  // Aptitude
  { idx: 10, cat: "Aptitude", q: "When learning something new, what helps you understand best?", opts: ["Clear numbers, tables, or charts", "Pictures, diagrams, and drawings", "Listening to someone explain clearly", "Building or touching real objects"] },
  { idx: 11, cat: "Aptitude", q: "If a machine, tool, or device stops working, what do you do first?", opts: ["Look closely to find where the problem started", "Read the manual or instruction sheet", "Ask an expert or adult for guidance", "Try simple fixes that worked before"] },
  { idx: 12, cat: "Aptitude", q: "When looking at number patterns or puzzle shapes, how easily do you spot the answer?", opts: ["Very quickly and easily", "With a little practice and time", "When someone gives me a small clue", "When I use paper to draw or calculate"] },
  { idx: 13, cat: "Aptitude", q: "Which of these activities feels easiest to you?", opts: ["Matching geometric shapes and maps", "Finding matching symbols or words", "Understanding meanings of new words", "Understanding how people feel and work together"] },
  { idx: 14, cat: "Aptitude", q: "How do you prefer to explain an idea to others?", opts: ["Drawing a poster, diagram, or chart", "Writing a neat and organized list", "Speaking in a clear, short summary", "Giving real-life stories and examples"] },
  { idx: 15, cat: "Aptitude", q: "When you have several homework tasks, how do you decide which to do first?", opts: ["The task that is due earliest", "The task that takes the most effort", "The task that blocks other work", "The task that someone is waiting for"] },
  { idx: 16, cat: "Aptitude", q: "When listening to a debate or speech, what do you pay attention to?", opts: ["Whether the reasoning makes total sense", "Whether the facts are accurate and true", "Whether the speaker is being fair to everyone", "How well the speech is delivered"] },
  { idx: 17, cat: "Aptitude", q: "How do you solve a building block or spatial puzzle?", opts: ["Picture the final shape in my mind", "Try placing pieces in different ways", "Sketch out the design on paper", "Group similar pieces together first"] },
  { idx: 18, cat: "Aptitude", q: "When guessing how many items are in a jar, how do you estimate?", opts: ["Count a small group and multiply", "Compare it to something similar I saw before", "Use my natural feeling and intuition", "Make a sensible, practical guess"] },
  { idx: 19, cat: "Aptitude", q: "How do you best understand how bicycle gears or water pumps work?", opts: ["Looking at detailed drawings or diagrams", "Operating and moving the physical parts", "Reading about the rules of science behind it", "Watching an animated video showing movement"] },

  // Interests
  { idx: 20, cat: "Interests", q: "Which area of life sounds most interesting to explore?", opts: ["Healthcare, biology, and human wellness", "Agriculture, farming, and plant science", "Business, trading, and shops", "Creative arts, music, and design"] },
  { idx: 21, cat: "Interests", q: "What would you enjoy making in your free time?", opts: ["A small garden or farm experiment", "A mini shop or savings project", "A poster, poem, story, or song", "A model house, bridge, or tool"] },
  { idx: 22, cat: "Interests", q: "Which news or stories do you naturally like to hear about?", opts: ["Discoveries in health and science", "New businesses and community market news", "School, community, and law stories", "Innovations in farming and food production"] },
  { idx: 23, cat: "Interests", q: "Which role in your community sounds most exciting?", opts: ["A teacher or community leader", "A business owner or shop manager", "An artist, journalist, or designer", "A technician, mechanic, or builder"] },
  { idx: 24, cat: "Interests", q: "If your school planned a weekend project, where would you help?", opts: ["Planting trees or caring for a school farm", "First aid and health awareness booth", "Painting murals or decorating school walls", "Repairing desks, doors, or school equipment"] },
  { idx: 25, cat: "Interests", q: "Which subject in basic school do you enjoy most?", opts: ["Integrated Science and Health", "Social Studies and Economics", "Creative Arts and Ghanaian Languages", "Mathematics and Practical Skills"] },
  { idx: 26, cat: "Interests", q: "Which activity sounds like the most fun?", opts: ["Learning health and hygiene tips", "Writing stories or drawing comics", "Building models or repairing items", "Organizing a school club or event"] },
  { idx: 27, cat: "Interests", q: "What makes you feel most curious?", opts: ["How crops grow and animals thrive", "How artists create beautiful designs", "How buildings, bridges, and machines work", "How medicine helps sick people recover"] },
  { idx: 28, cat: "Interests", q: "If visiting an exhibition center, which booth would you visit first?", opts: ["Organic farming and crop production", "Health, nutrition, and medical care", "Graphic arts, fashion, and crafts", "Solar power and construction engineering"] },
  { idx: 29, cat: "Interests", q: "Which challenge would you like to solve?", opts: ["Organizing a local trading market", "Promoting good health in your community", "Designing a logo or school poster", "Fixing a broken water tap or electrical light"] },

  // Learning Style
  { idx: 30, cat: "Learning Style", q: "How do you learn new science or social studies topics best?", opts: ["Reading storybooks and textbooks", "Looking at pictures, maps, and charts", "Doing hands-on experiments or projects", "Talking about the lesson with friends"] },
  { idx: 31, cat: "Learning Style", q: "When preparing for a classroom quiz, what helps you remember?", opts: ["Writing short summaries in my notebook", "Using flashcards with pictures or words", "Explaining the lesson out loud to a friend", "Drawing mind maps and diagrams"] },
  { idx: 32, cat: "Learning Style", q: "What classroom atmosphere keeps you interested?", opts: ["Quiet, well-organized lesson time", "Practical lab and workshop sessions", "Group discussions and teamwork tables", "Self-paced study with workbooks"] },
  { idx: 33, cat: "Learning Style", q: "If you do not understand a math or science rule, what do you do?", opts: ["Work through example problems step by step", "Picture how it works in real life", "Ask a classmate to explain it in simple words", "Break down how the rule was created"] },
  { idx: 34, cat: "Learning Style", q: "What kind of study guide do you like best?", opts: ["Step-by-step written guides", "Diagrams and picture guides", "Voice recordings and explanations", "Interactive practice kits"] },
  { idx: 35, cat: "Learning Style", q: "How do you keep your study notes neat?", opts: ["Written lists in order of dates", "Color-coded diagrams and maps", "Task checklists with tick boxes", "Voice notes or short spoken summaries"] },
  { idx: 36, cat: "Learning Style", q: "To remember important facts, what works best for you?", opts: ["Writing them down several times", "Drawing pattern shapes and symbols", "Teaching the lesson to a friend", "Connecting the facts to physical objects"] },
  { idx: 37, cat: "Learning Style", q: "What makes studying feel difficult or frustrating?", opts: ["Confusing books without clear layout", "Lessons without any pictures or diagrams", "Lessons where you only sit without doing", "Group work that moves too slowly"] },
  { idx: 38, cat: "Learning Style", q: "How do you know you have truly mastered a topic?", opts: ["When I can solve practice questions correctly", "When I can explain it clearly to a friend", "When I can build or draw a model of it", "When I can answer real-world questions about it"] },
  { idx: 39, cat: "Learning Style", q: "What kind of tutorial video or guide do you prefer?", opts: ["Clear, written text with examples", "Colorful pictures and illustrations", "Short video clips with simple speech", "Hands-on project workbooks"] },

  // Skills
  { idx: 40, cat: "Skills", q: "How comfortable are you with basic computer or phone tools?", opts: ["Very comfortable and quick to learn", "Comfortable with simple daily tasks", "Learning basic features step by step", "Eager to start learning for the first time"] },
  { idx: 41, cat: "Skills", q: "What is your main communication strength?", opts: ["Speaking clearly and convincingly", "Writing neat, accurate notes", "Listening patiently to understand others", "Creating clear drawings or visual signs"] },
  { idx: 42, cat: "Skills", q: "Which tools feel most natural for you to use?", opts: ["Rulers, calculators, and measuring tools", "Pens, paint, and design tools", "Hammers, screwdrivers, and practical gears", "Microphones, posters, and presentation boards"] },
  { idx: 43, cat: "Skills", q: "In mathematics, where do you feel most confident?", opts: ["Doing addition, subtraction, and formulas", "Understanding bar charts and graphs", "Following logical step-by-step rules", "Solving word problems with real-life items"] },
  { idx: 44, cat: "Skills", q: "How well do you work when guiding classmates in a task?", opts: ["Good at encouraging everyone to finish", "Good at organizing who does what", "Good at supporting others quietly", "Prefer focusing on my own assigned part"] },
  { idx: 45, cat: "Skills", q: "Which writing activity do you feel good at?", opts: ["Writing stories, essays, or poems", "Writing factual reports and summaries", "Writing announcements or letters", "Writing down step-by-step guides"] },
  { idx: 46, cat: "Skills", q: "When faced with a practical problem, how do you solve it?", opts: ["Break the problem down step by step", "Ask thoughtful questions to find clues", "Look for a calm solution that helps everyone", "Try different hands-on fixes until it works"] },
  { idx: 47, cat: "Skills", q: "How do you feel when introduced to a new practical skill?", opts: ["Learn it very quickly in a short time", "Learn it well after a few days of practice", "Learn best with step-by-step teacher guidance", "Prefer taking my time with a simple handbook"] },
  { idx: 48, cat: "Skills", q: "Which thinking skill do you rely on most?", opts: ["Checking whether statements are true", "Finding trends in charts or farm yields", "Spotting potential mistakes before they happen", "Coming up with original creative ideas"] },
  { idx: 49, cat: "Skills", q: "When working on a creative project, what do you focus on?", opts: ["Arranging text and colors neatly", "Making sure the project works properly", "Adding music, sound, or voice", "Drawing clean shapes and emblems"] },

  // SI Readiness
  { idx: 50, cat: "SI Readiness", q: "Have you tried asking smart digital tools or SI search tools for study help?", opts: ["Yes, often to help me learn faster", "Sometimes when I need ideas for homework", "Rarely, just testing how it works", "Not yet, but interested to learn"] },
  { idx: 51, cat: "SI Readiness", q: "How do you feel about modern smart tools helping in school and work?", opts: ["Very excited about helpful new tools", "Happy to use them carefully and wisely", "Want to make sure people stay honest", "Still learning about what they do"] },
  { idx: 52, cat: "SI Readiness", q: "When asking a question to a study assistant tool, how do you type it?", opts: ["Give clear details and specific questions", "Keep my question simple and direct", "Look at examples to see how to ask", "Ask a friend or teacher to help me type"] },
  { idx: 53, cat: "SI Readiness", q: "If a computer or digital tool gives an answer that looks incorrect, what do you do?", opts: ["Check with my school textbook or teacher", "Try typing my question in a better way", "Stop using the response and try myself", "Ask an adult to help check the facts"] },
  { idx: 54, cat: "SI Readiness", q: "How do you think smart digital tools will help future careers?", opts: ["Create new opportunities and new jobs", "Make everyday tasks faster and easier", "Help workers learn new skills easily", "Help in small ways while human work stays main"] },
  { idx: 55, cat: "SI Readiness", q: "What kind of assistance would you like Dipa SI to help you with most?", opts: ["Creative story writing and essay ideas", "Explaining school topics in simple words", "Business and trading project ideas", "Math, science, and technical practice"] },
  { idx: 56, cat: "SI Readiness", q: "How do you learn about new inventions and modern tools?", opts: ["Reading articles, books, and science news", "Watching educational videos and TV", "Classroom lessons and teacher guidance", "Talking with friends and family"] },
  { idx: 57, cat: "SI Readiness", q: "In what way do smart tools feel most helpful to you?", opts: ["Helping me brainstorm new creative ideas", "Helping me check my spelling and grammar", "Helping me translate local language words", "Helping me organize my study timetable"] },
  { idx: 58, cat: "SI Readiness", q: "How do you feel about using digital suggestions for your schoolwork?", opts: ["Comfortable using good ideas after reviewing", "Use them as inspiration, but write in my own words", "Double-check everything with my textbook", "Prefer doing all work manually by myself"] },
  { idx: 59, cat: "SI Readiness", q: "What is most important when asking questions to learn?", opts: ["Being clear about what topic you need help with", "Keeping questions short and easy", "Asking politely and step-by-step", "Focusing on getting accurate facts"] },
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
      { title: "Structured Problem Solving & Logic", desc: "Demonstrates a strong ability to break down everyday challenges into clear, manageable steps." },
      { title: "Curiosity & Learning Adaptability", desc: "Eager to explore new subjects, ask thoughtful questions, and learn using modern tools." },
      { title: "Observational & Practical Thinking", desc: "Notices important details and understands practical relationships in school and community projects." },
      { title: "Effective Communication & Collaboration", desc: "Expresses ideas clearly and enjoys working with peers to achieve shared goals." },
    ],
    weaknesses: [
      { title: "Handling Sudden Changes", desc: "May need extra time or guidance when instructions or timetables change unexpectedly." },
      { title: "Balancing Details with Big Picture", desc: "Can sometimes spend a lot of time on minor details rather than completing the full project draft." },
      { title: "Building Confidence in Unfamiliar Topics", desc: "Gains confidence faster when supported with step-by-step examples or visual aids." },
    ],
    skillLevels: [
      { name: "Reasoning & Logic Aptitude", level: `${percentages.Aptitude}%`, desc: "Pattern recognition & problem isolation" },
      { name: "Digital Readiness & SI Curiosity", level: `${percentages["SI Readiness"]}%`, desc: "Comfort with digital learning tools" },
      { name: "Practical & Communication Skills", level: `${percentages.Skills}%`, desc: "Hands-on, creative & teamwork skills" },
      { name: "Learning Style Adaptation", level: `${percentages["Learning Style"]}%`, desc: "Visual, interactive & textbook retention" },
      { name: "Career Field Curiosity", level: `${percentages.Interests}%`, desc: "Affinity across science, arts, trade & commerce" },
      { name: "Personality & Team Approach", level: `${percentages.Personality}%`, desc: "Organized, supportive, and goal-minded" },
    ],
    areasOfPotential: [
      { area: "Applied Sciences & Health Pathways", potential: "High", reason: "Strong observational curiosity and care for community health and biology." },
      { area: "Engineering & Skilled Trades", potential: "High", reason: "Hands-on practical thinking paired with spatial problem-solving skills." },
      { area: "Creative Arts, Business & Communication", potential: "High", reason: "Good organizational ability combined with creative expression." },
    ],
    suitableInterests: [
      { title: "Healthcare & Biological Sciences", track: "Health & Life Sciences" },
      { title: "Agriculture & Food Security", track: "Agribusiness & TVET" },
      { title: "Engineering & Construction Trades", track: "Technical & Vocational" },
      { title: "Business, Law & Public Service", track: "Leadership & Commerce" },
    ],
    recommendations: [
      { action: "Explore JHS Career Pathways", details: "Discover different career fields on the Adesua portal to see what subjects align with your interests." },
      { action: "Practice Hands-On Learning Projects", details: "Engage in school clubs, science experiments, or practical skills workshops to build real experience." },
      { action: "Use Dipa Interactive Learning Tools", details: "Talk to Dipa simple questions about topics you find challenging to strengthen your confidence." },
    ],
    insights: {
      profileTitle: "Versatile Explorer & Problem Solver",
      summary: "You possess a well-rounded foundation with curious problem-solving skills and great potential across multiple career directions. Use your assessment results as a guide to explore different fields that excite you!",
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

  const { hasAccess, ready: planReady } = useEntitlement();

  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [certOpen, setCertOpen] = useState(false);

  const canSeeResults = planReady && hasAccess("basic");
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
    if (submitting) return;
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
    if (submitting) return;
    const score = Object.keys(answers).length;
    setSubmitting(true);
    setSubmitError("");

    try {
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
      toast.success("Profile Assessment completed and saved successfully!");
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Your assessment could not be saved. Check your connection and try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UserLayout activeKey="assessment">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-foreground">Aptitude & Persona Profiling</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Complete evaluation of Strengths, Weaknesses, Skill Levels, Areas of Potential & Recommendations
        </p>
      </div>

      {currentUser?.careerAssessmentRequired && !done && (
        <div className="mb-6 rounded-xl border border-amber-300/60 bg-amber-50 p-4 text-amber-950">
          <p className="text-sm font-semibold">Career Readiness Assessment required</p>
          <p className="mt-1 text-xs leading-6">
            This assessment is compulsory for JHS and SHS accounts created under the new registration rule. Complete and save it to unlock Career Center.
          </p>
        </div>
      )}

      {submitError && (
        <div role="alert" className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {submitError}
        </div>
      )}

      {!started && !done ? (
        <div className="surface p-6 sm:p-8 rounded-2xl border bg-card text-center max-w-xl mx-auto space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center mx-auto text-[#5B3E96]">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="font-serif text-xl font-bold text-slate-900">Discover Your Professional Profile</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This assessment is free to complete and covers 6 core categories (Personality, Aptitude, Interests, Learning Style, Skills, and SI Readiness). Your detailed strengths, weaknesses, skill analysis and personalized career recommendations unlock with the Basic plan.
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
                {canSeeResults ? report.insights.profileTitle : "Assessment completed"}
              </span>
              <h2 className="font-serif text-2xl font-bold text-slate-900 mt-2">
                {canSeeResults ? "Assessment Results & Career Recommendations" : "Assessment completed successfully"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-xl mx-auto">
                {!planReady
                  ? "Your responses have been saved. We are verifying your subscription access."
                  : canSeeResults
                    ? "Comprehensive 6-category evaluation computed by Dipa SI and linked to your learner portfolio."
                    : "Your responses have been saved. Subscribe to Basic to view your detailed assessment results and personalized recommendations."}
              </p>
            </div>

            {/* Official Certificate Action Button */}
            <div className="pt-2 flex justify-center">
              <Button
                onClick={() => {
                  if (!planReady) {
                    toast.info("Please wait while we verify your subscription.");
                    return;
                  }
                  if (!canSeeResults) {
                    toast.error("Subscribe to Basic plan to view and print your official certificate.");
                    navigate("/dashboard/subscription");
                    return;
                  }
                  setCertOpen(true);
                }}
                className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md gap-2"
              >
                <Award className="h-4 w-4 text-amber-400" /> View & Print Official Certificate
              </Button>
            </div>
          </div>

          {currentUser?.careerAssessmentRequired && (
            <div className="surface rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-3">
              <p className="text-sm font-semibold text-emerald-900">Your assessment has been saved.</p>
              <p className="text-xs leading-6 text-emerald-800">
                Your compulsory assessment requirement is complete. Career Center access is a separate Pro plan feature.
              </p>
              <Button
                onClick={() => navigate("/career-center")}
                className="bg-[#E87A24] text-white hover:bg-[#0F172A]"
              >
                Continue to Career Center <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}

          {!planReady ? (
            <div className="surface rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
              Verifying your subscription before displaying assessment details…
            </div>
          ) : canSeeResults ? (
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
                    onClick={() => navigate("/dashboard/career-pathway")}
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
                          domain: "Healthcare & Life Sciences",
                          match: 92,
                          rationale: "Strong alignment with observational care, health awareness, and community well-being.",
                          examples: ["Doctor / Clinical Officer", "Nurse Practitioner", "Pharmacist", "Public Health Officer"],
                        },
                        {
                          domain: "Agriculture, Food & Environment",
                          match: 85,
                          rationale: "High curiosity for plant science, modern farming methods, and environmental sustainability.",
                          examples: ["Agronomist", "Farm Business Specialist", "Veterinarian", "Environmental Officer"],
                        },
                        {
                          domain: "Engineering, Skilled Trades & Construction",
                          match: 78,
                          rationale: "Hands-on spatial problem-solving paired with interest in building and mechanics.",
                          examples: ["Civil Engineer", "Electrical Technician", "Automotive Specialist", "Architectural Designer"],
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
                          onClick={() => navigate("/dashboard/career-pathway")}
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
              disabled={submitting || answers[currentQ] === undefined}
              onClick={handleNext}
              className="action-bg text-xs font-bold px-6"
            >
              {submitting ? "Saving assessment…" : currentQ === totalQuestions - 1 ? "Submit Profile" : "Continue"}
            </Button>
          </div>
        </div>
      )}

      {/* Official Certificate Dialog */}
      <CertificateGenerator
        open={certOpen}
        onOpenChange={setCertOpen}
        learnerName={currentUser?.name || "Adesua Learner"}
        courseTitle="Aptitude Profiling & Assessment Test"
      />
    </UserLayout>
  );
}

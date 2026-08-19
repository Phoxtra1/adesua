import { useMemo, useState } from "react";
import { useApp, useProgress, useSaved, uid, now } from "@/lib/store";
import type { Book } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bookmark,
  BookOpen,
  ExternalLink,
  Flame,
  Lock,
  Search,
  Star,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { PLANS } from "@/lib/pricing";
import { usePaystackCheckout } from "@/hooks/usePaystackCheckout";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";


export function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-6">
      <h1 className="display text-2xl font-semibold">{title}</h1>
      {subtitle && (
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      )}
    </div>
  );
}

function Empty({ what }: { what: string }) {
  return (
    <div className="surface p-10 text-center text-sm text-muted-foreground">
      No {what} published yet. Content added by administrators appears here.
    </div>
  );
}

export function Overview() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const books = useApp((s) => s.books.filter((b) => b.status === "published"));
  const careers = useApp((s) => s.careers.filter((c) => c.published));
  const scholarships = useApp((s) =>
    s.scholarships.filter((x) => x.published),
  );
  const progress = useProgress();

  const stats = [
    { label: "Lessons completed", value: progress.completedLessons, icon: BookOpen },
    { label: "Day streak", value: progress.streak, icon: Flame },
    { label: "Achievements", value: progress.achievements.length, icon: Trophy },
    { label: "Assessments", value: progress.assessments.length, icon: Star },
  ];

  return (
    <div>
      <SectionHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        subtitle={`${user.level} · ${user.institution}`}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="surface p-5">
            <s.icon className="h-5 w-5 text-action" />
            <p className="display mt-3 text-3xl font-semibold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {[
          ["Library", books.length, "study materials available"],
          ["Career pathways", careers.length, "published pathways"],
          ["Scholarships", scholarships.length, "open opportunities"],
        ].map(([t, n, s]) => (
          <div key={t as string} className="surface p-5">
            <p className="text-sm font-semibold">{t as string}</p>
            <p className="display mt-2 text-2xl font-semibold">{n as number}</p>
            <p className="text-xs text-muted-foreground">{s as string}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Library() {
  const books = useApp((s) => s.books.filter((b) => b.status === "published"));
  const hasAccess = useApp((s) => s.hasAccess);
  const toggleSaved = useApp((s) => s.toggleSaved);
  const saved = useSaved();
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);
  const [q, setQ] = useState("");
  const [reading, setReading] = useState<Book | null>(null);

  const list = useMemo(
    () =>
      books.filter((b) =>
        [b.title, b.author, b.category, b.subjectTag]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
      ),
    [books, q],
  );

  const openBook = (b: Book) => {
    const need = b.access === "external" || b.access === "one_time" ? "free" : b.access;
    if (!hasAccess(need as "free")) {
      toast.error("This material needs a higher plan.");
      return;
    }
    if (b.kind === "external" && b.externalUrl) {
      window.open(b.externalUrl, "_blank", "noopener");
      return;
    }
    setReading(b);
    setProgress({ reading: { ...progress.reading, [b.id]: 10 } });
  };

  return (
    <div>
      <SectionHeader title="Library" subtitle="Books, notes and study material" />
      <div className="relative mb-5 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search materials…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {list.length === 0 ? (
        <Empty what="materials" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => (
            <article key={b.id} className="surface lift overflow-hidden">
              {b.cover && (
                <img
                  src={b.cover}
                  alt={b.title}
                  loading="lazy"
                  className="h-36 w-full object-cover"
                />
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold leading-tight">{b.title}</h3>
                  <button onClick={() => toggleSaved("books", b.id)}>
                    <Bookmark
                      className={`h-4 w-4 ${
                        saved.books.includes(b.id)
                          ? "fill-action text-action"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">{b.author}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{b.category}</Badge>
                  <Badge variant="outline">{b.level}</Badge>
                  {b.access !== "free" && (
                    <Badge className="bg-accent/10 text-accent">
                      {b.access}
                    </Badge>
                  )}
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                  {b.description}
                </p>
                {progress.reading[b.id] ? (
                  <Progress
                    value={progress.reading[b.id]}
                    className="mt-3 h-1.5"
                  />
                ) : null}
                <Button
                  className="action-bg mt-4 w-full"
                  onClick={() => openBook(b)}
                >
                  {b.kind === "external" ? (
                    <>
                      Open source <ExternalLink className="ml-2 h-4 w-4" />
                    </>
                  ) : (
                    "Read"
                  )}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={!!reading} onOpenChange={() => setReading(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display">{reading?.title}</DialogTitle>
          </DialogHeader>
          {reading?.objectives && (
            <div className="rounded-xl bg-muted p-4 text-sm">
              <p className="font-semibold">Learning objectives</p>
              <p className="mt-1 text-muted-foreground">{reading.objectives}</p>
            </div>
          )}
          <div className="space-y-5 text-sm leading-relaxed">
            {(reading?.lessons.length
              ? reading.lessons
              : [{ title: "Content", body: reading?.raw ?? reading?.description ?? "" }]
            ).map((l, i) => (
              <section key={i}>
                <h3 className="mb-1 text-base font-semibold">{l.title}</h3>
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {l.body}
                </p>
              </section>
            ))}
          </div>
          <Button
            className="action-bg"
            onClick={() => {
              if (!reading) return;
              setProgress({
                reading: { ...progress.reading, [reading.id]: 100 },
                completedLessons: progress.completedLessons + 1,
                streak: Math.max(1, progress.streak),
                achievements: Array.from(
                  new Set([...progress.achievements, "First completion"]),
                ),
              });
              setReading(null);
              toast.success("Marked as completed");
            }}
          >
            Mark as completed
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const QUESTIONS = [
  {
    section: "Learning style",
    q: "How do you understand new ideas best?",
    options: ["Reading and notes", "Watching demonstrations", "Doing it hands-on", "Discussing with others"],
  },
  {
    section: "Learning style",
    q: "When a topic gets hard, you usually…",
    options: ["Re-read slowly", "Look for an example", "Ask for help", "Take a break and return"],
  },
  {
    section: "Aptitude",
    q: "Which task feels most natural?",
    options: ["Solving a number puzzle", "Writing an argument", "Fixing a device", "Organising a team"],
  },
  {
    section: "Interest",
    q: "Which field pulls you most?",
    options: ["Science & health", "Business & trade", "Technology & making", "Arts & communication"],
  },
  {
    section: "Career readiness",
    q: "How clear is your next step after this level?",
    options: ["Very clear", "Fairly clear", "Still exploring", "No idea yet"],
  },
];

export function Assessment() {
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);

  const submit = () => {
    const score = Object.keys(answers).length;
    setDone(true);
    setProgress({
      assessments: [
        ...progress.assessments,
        {
          section: "Full profile",
          score,
          total: QUESTIONS.length,
          completedAt: now(),
        },
      ],
      achievements: Array.from(
        new Set([...progress.achievements, "Assessment completed"]),
      ),
    });
  };

  return (
    <div>
      <SectionHeader
        title="Assessment"
        subtitle="Learning style, aptitude, interests and career readiness"
      />
      {done ? (
        <div className="surface p-8">
          <Trophy className="h-8 w-8 text-gold" />
          <h2 className="display mt-4 text-xl font-semibold">
            Assessment complete
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your responses shape the recommendations you see across the library
            and career sections. Retake it any time your interests shift.
          </p>
          <Button
            variant="outline"
            className="mt-5"
            onClick={() => {
              setDone(false);
              setAnswers({});
            }}
          >
            Retake assessment
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {QUESTIONS.map((item, i) => (
            <div key={i} className="surface p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {item.section}
              </p>
              <p className="mt-1 font-semibold">{item.q}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {item.options.map((o, oi) => (
                  <button
                    key={o}
                    onClick={() => setAnswers({ ...answers, [i]: oi })}
                    className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                      answers[i] === oi
                        ? "border-action bg-action/10 font-medium"
                        : "hover:bg-muted"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Button
            className="action-bg"
            disabled={Object.keys(answers).length < QUESTIONS.length}
            onClick={submit}
          >
            Submit assessment
          </Button>
        </div>
      )}
    </div>
  );
}

export function Careers() {
  const careers = useApp((s) => s.careers.filter((c) => c.published));
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const [openId, setOpenId] = useState<string | null>(null);
  const active = careers.find((c) => c.id === openId);

  return (
    <div>
      <SectionHeader
        title="Career pathways"
        subtitle="Income, training routes, benefits and the honest risks"
      />
      {careers.length === 0 ? (
        <Empty what="career pathways" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {careers.map((c) => (
            <article key={c.id} className="surface lift overflow-hidden">
              {c.cover && (
                <img src={c.cover} alt={c.name} loading="lazy" className="h-32 w-full object-cover" />
              )}
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold">{c.name}</h3>
                  <button onClick={() => toggleSaved("careers", c.id)}>
                    <Bookmark
                      className={`h-4 w-4 ${saved.careers.includes(c.id) ? "fill-action text-action" : "text-muted-foreground"}`}
                    />
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.focusPrograms}
                </p>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                  {c.description}
                </p>
                <Button
                  variant="outline"
                  className="mt-4 w-full"
                  onClick={() => setOpenId(c.id)}
                >
                  View pathway
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Dialog open={!!active} onOpenChange={() => setOpenId(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display">{active?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            {active &&
              (
                [
                  ["Description", active.description],
                  ["Income range", active.income],
                  ["Training & education", active.training],
                  ["Apprenticeships", active.apprenticeships],
                  ["Part-time options", active.partTime],
                  ["Opportunities", active.opportunities],
                  ["Benefits", active.benefits],
                  ["Risks", active.risks],
                  ["Challenges", active.challenges],
                  ["Where it applies", active.jurisdictions],
                ] as [string, string][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <p className="font-semibold">{k}</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">
                      {v}
                    </p>
                  </div>
                ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function Institutions() {
  const items = useApp((s) => s.institutions.filter((i) => i.published));
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const [q, setQ] = useState("");
  const list = items.filter((i) =>
    [i.name, i.location, i.category].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <SectionHeader
        title="Institutions"
        subtitle="SHS, TVET, technical universities, universities and apprenticeships"
      />
      <div className="relative mb-5 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search institutions…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length === 0 ? (
        <Empty what="institutions" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((i) => (
            <article key={i.id} className="surface lift p-5">
              <div className="flex items-start justify-between">
                <h3 className="font-semibold">{i.name}</h3>
                <button onClick={() => toggleSaved("institutions", i.id)}>
                  <Bookmark className={`h-4 w-4 ${saved.institutions.includes(i.id) ? "fill-action text-action" : "text-muted-foreground"}`} />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">{i.location}</p>
              <Badge variant="secondary" className="mt-2">{i.category}</Badge>
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{i.description}</p>
              <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                <div><span className="font-semibold text-foreground">Programs: </span>{i.programs}</div>
                <div><span className="font-semibold text-foreground">Requirements: </span>{i.requirements}</div>
                <div><span className="font-semibold text-foreground">Fees: </span>{i.fees}</div>
              </dl>
              {i.website && (
                <Button variant="outline" className="mt-4 w-full" asChild>
                  <a href={i.website} target="_blank" rel="noopener noreferrer">
                    Visit website <ExternalLink className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function Scholarships() {
  const items = useApp((s) => s.scholarships.filter((i) => i.published));
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  return (
    <div>
      <SectionHeader title="Scholarships" subtitle="Partial and fully funded opportunities" />
      {items.length === 0 ? (
        <Empty what="scholarships" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <article key={s.id} className="surface lift p-5">
              <div className="flex items-start justify-between">
                <h3 className="font-semibold">{s.name}</h3>
                <button onClick={() => toggleSaved("scholarships", s.id)}>
                  <Bookmark className={`h-4 w-4 ${saved.scholarships.includes(s.id) ? "fill-action text-action" : "text-muted-foreground"}`} />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">{s.location}</p>
              <div className="mt-2 flex gap-1.5">
                <Badge variant="secondary">{s.category}</Badge>
                <Badge className="bg-success/15 text-success">{s.funding}</Badge>
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{s.description}</p>
              <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                <div><span className="font-semibold text-foreground">Eligibility: </span>{s.eligibility}</div>
                <div><span className="font-semibold text-foreground">Programs: </span>{s.programsCovered}</div>
                <div><span className="font-semibold text-foreground">Duration: </span>{s.duration}</div>
              </dl>
              {s.website && (
                <Button variant="outline" className="mt-4 w-full" asChild>
                  <a href={s.website} target="_blank" rel="noopener noreferrer">
                    Apply <ExternalLink className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function Portfolio() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const update = useApp((s) => s.updateUser);
  const progress = useProgress();
  const [draft, setDraft] = useState({
    bio: user.bio ?? "",
    skills: user.skills.join(", "),
    goals: user.goals.join(", "),
    careerInterests: user.careerInterests.join(", "),
  });

  return (
    <div>
      <SectionHeader title="Skill portfolio" subtitle="What you have built so far" />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="surface space-y-4 p-6 lg:col-span-2">
          <div className="space-y-1.5">
            <Label>About me</Label>
            <Textarea value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
          </div>
          {(["skills", "goals", "careerInterests"] as const).map((k) => (
            <div key={k} className="space-y-1.5">
              <Label className="capitalize">
                {k === "careerInterests" ? "Career interests" : k} (comma separated)
              </Label>
              <Input value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </div>
          ))}
          <Button
            className="action-bg"
            onClick={() => {
              update(user.id, {
                bio: draft.bio,
                skills: draft.skills.split(",").map((x) => x.trim()).filter(Boolean),
                goals: draft.goals.split(",").map((x) => x.trim()).filter(Boolean),
                careerInterests: draft.careerInterests.split(",").map((x) => x.trim()).filter(Boolean),
              });
              toast.success("Portfolio saved");
            }}
          >
            Save portfolio
          </Button>
        </div>
        <div className="surface p-6">
          <p className="text-sm font-semibold">Achievements</p>
          {progress.achievements.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Complete lessons and assessments to earn achievements.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {progress.achievements.map((a) => (
                <li key={a} className="flex items-center gap-2 text-sm">
                  <Trophy className="h-4 w-4 text-gold" /> {a}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 text-sm font-semibold">Assessment history</p>
          {progress.assessments.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No assessments yet.</p>
          ) : (
            progress.assessments.map((a, i) => (
              <p key={i} className="mt-2 text-sm text-muted-foreground">
                {a.section} — {a.score}/{a.total} ·{" "}
                {new Date(a.completedAt).toLocaleDateString()}
              </p>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function SavedItems() {
  const saved = useSaved();
  const { books, careers, institutions, scholarships } = useApp((s) => ({
    books: s.books,
    careers: s.careers,
    institutions: s.institutions,
    scholarships: s.scholarships,
  }));
  const groups = [
    ["Materials", saved.books.map((id) => books.find((b) => b.id === id)?.title)],
    ["Careers", saved.careers.map((id) => careers.find((b) => b.id === id)?.name)],
    ["Institutions", saved.institutions.map((id) => institutions.find((b) => b.id === id)?.name)],
    ["Scholarships", saved.scholarships.map((id) => scholarships.find((b) => b.id === id)?.name)],
  ] as [string, (string | undefined)[]][];

  return (
    <div>
      <SectionHeader title="Saved" subtitle="Everything you bookmarked" />
      <div className="grid gap-5 sm:grid-cols-2">
        {groups.map(([title, items]) => (
          <div key={title} className="surface p-5">
            <p className="font-semibold">{title}</p>
            {items.filter(Boolean).length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Nothing saved yet.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {items.filter(Boolean).map((n) => (
                  <li key={n}>· {n}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Subscription() {
  const { pay, busyPlan, verifying, dialog } = usePaystackCheckout();
  const { activePlan, renewsAt, loading } = useLiveSubscription();

  return (
    <div>
      <SectionHeader
        title="Subscription"
        subtitle={
          loading || verifying
            ? "Checking your plan with the gateway…"
            : activePlan === "none"
              ? "Current plan: Free"
              : `Current plan: ${activePlan}${renewsAt ? ` · renews ${new Date(renewsAt).toLocaleDateString()}` : ""}`
        }
      />
      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.key} className={`surface p-6 ${activePlan === p.key ? "ring-2 ring-action" : ""}`}>
            <h3 className="text-lg font-semibold">{p.name}</h3>
            <p className="display mt-1 text-3xl font-semibold">${p.priceUsd.toFixed(2)}</p>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {p.features.map((i) => <li key={i}>· {i}</li>)}
            </ul>
            <Button
              className="action-bg mt-5 w-full"
              disabled={activePlan === p.key || !!busyPlan}
              onClick={() => pay(p.key)}
            >
              {activePlan === p.key
                ? "Current plan"
                : busyPlan === p.key
                  ? "Opening Paystack…"
                  : "Pay with Paystack"}
            </Button>
          </div>
        ))}
      </div>
      <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5" /> Prices are in USD; Paystack converts to your local currency
        on its secure checkout page.
      </p>
      {dialog}
    </div>
  );
}


export { uid };

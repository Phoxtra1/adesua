import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, uid, now } from "@/lib/store";
import type {
  Book,
  Career,
  Institution,
  Scholarship,
  User,
} from "@/lib/types";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  BookOpen,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Landmark,
  LogOut,
  Menu,
  Megaphone,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

type Key =
  | "overview"
  | "users"
  | "materials"
  | "careers"
  | "institutions"
  | "scholarships"
  | "announcements"
  | "audit"
  | "settings";

const nav: { key: Key; label: string; icon: React.ElementType }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "users", label: "Users & approvals", icon: Users },
  { key: "materials", label: "Materials", icon: BookOpen },
  { key: "careers", label: "Careers", icon: Compass },
  { key: "institutions", label: "Institutions", icon: Landmark },
  { key: "scholarships", label: "Scholarships", icon: GraduationCap },
  { key: "announcements", label: "Announcements", icon: Megaphone },
  { key: "audit", label: "Activity log", icon: Bell },
  { key: "settings", label: "Settings", icon: Settings },
];

function Head({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="display text-2xl font-semibold">{title}</h1>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  area,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  area?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {area ? (
        <Textarea value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function Overview() {
  const { users, books, careers, institutions, scholarships } = useApp((s) => ({
    users: s.users,
    books: s.books,
    careers: s.careers,
    institutions: s.institutions,
    scholarships: s.scholarships,
  }));
  const learners = users.filter((u) => u.accountType !== "admin");
  const metrics = [
    ["Total users", learners.length],
    ["Pending approvals", learners.filter((u) => u.status === "pending").length],
    ["Approved", learners.filter((u) => u.status === "approved").length],
    ["Online now", learners.filter((u) => u.online).length],
    ["Materials", books.length],
    ["Careers", careers.length],
    ["Institutions", institutions.length],
    ["Scholarships", scholarships.length],
  ] as [string, number][];

  const byLevel = ["JHS", "SHS", "Tertiary", "Professional"].map((l) => ({
    l,
    n: learners.filter((u) => u.level === l).length,
  }));
  const max = Math.max(1, ...byLevel.map((b) => b.n));

  return (
    <div>
      <Head title="Platform overview" sub="Live metrics across Adesua" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(([l, v]) => (
          <div key={l} className="surface p-5">
            <p className="display text-3xl font-semibold">{v}</p>
            <p className="text-xs text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>
      <div className="surface mt-6 p-6">
        <p className="font-semibold">Learners by level</p>
        <div className="mt-4 flex h-40 items-end gap-6">
          {byLevel.map((b) => (
            <div key={b.l} className="flex flex-1 flex-col items-center gap-2">
              <div
                className="action-bg w-full rounded-t-lg"
                style={{ height: `${(b.n / max) * 100}%`, minHeight: 4 }}
              />
              <span className="text-xs text-muted-foreground">
                {b.l} ({b.n})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UsersPanel() {
  const users = useApp((s) => s.users.filter((u) => u.accountType !== "admin"));
  const setStatus = useApp((s) => s.setUserStatus);
  const requestInfo = useApp((s) => s.requestInfo);
  const remove = useApp((s) => s.deleteUser);
  const [ask, setAsk] = useState<User | null>(null);
  const [msg, setMsg] = useState("");

  return (
    <div>
      <Head title="Users & approvals" sub="Review applications and manage accounts" />
      {users.length === 0 ? (
        <div className="surface p-10 text-center text-sm text-muted-foreground">
          No learner accounts yet.
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u.id} className="surface flex flex-wrap items-start justify-between gap-4 p-5">
              <div>
                <p className="font-semibold">
                  {u.name}{" "}
                  <Badge
                    variant={u.status === "approved" ? "default" : "secondary"}
                    className="ml-1 align-middle"
                  >
                    {u.status}
                  </Badge>
                </p>
                <p className="text-xs text-muted-foreground">
                  {u.adesuaId} · {u.level} · {u.institution} · joined{" "}
                  {new Date(u.createdAt).toLocaleDateString()}
                </p>
                {u.documents.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {u.documents.length} document(s) submitted
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="action-bg" onClick={() => setStatus(u.id, "approved")}>
                  Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => setAsk(u)}>
                  Request info
                </Button>
                <Button size="sm" variant="outline" onClick={() => setStatus(u.id, "rejected")}>
                  Reject
                </Button>
                <Button size="sm" variant="outline" onClick={() => setStatus(u.id, "suspended")}>
                  Suspend
                </Button>
                <Button size="sm" variant="destructive" onClick={() => remove(u.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!ask} onOpenChange={() => setAsk(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="display">Request more information</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Explain what the learner should provide…"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
          />
          <Button
            className="action-bg"
            onClick={() => {
              if (ask) requestInfo(ask.id, msg);
              setAsk(null);
              setMsg("");
              toast.success("Request sent");
            }}
          >
            Send request
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Materials() {
  const books = useApp((s) => s.books);
  const save = useApp((s) => s.saveBook);
  const remove = useApp((s) => s.removeBook);
  const blank: Book = {
    id: "",
    title: "",
    author: "",
    kind: "adesua",
    category: "",
    subjectTag: "",
    level: "General",
    description: "",
    objectives: "",
    externalUrl: "",
    raw: "",
    lessons: [],
    status: "draft",
    createdAt: now(),
    updatedAt: now(),
    versions: [],
    access: "free",
  };
  const [draft, setDraft] = useState<Book | null>(null);

  return (
    <div>
      <Head title="Learning materials" sub="Adesua originals, third-party books and external sources" />
      <Button className="action-bg mb-5" onClick={() => setDraft({ ...blank, id: uid() })}>
        Add material
      </Button>
      <div className="space-y-3">
        {books.map((b) => (
          <div key={b.id} className="surface flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold">{b.title || "Untitled"}</p>
              <p className="text-xs text-muted-foreground">
                {b.author} · {b.kind} · {b.level} · {b.access}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{b.status}</Badge>
              <Button size="sm" variant="outline" onClick={() => setDraft(b)}>
                Edit
              </Button>
              <Button
                size="sm"
                className="action-bg"
                onClick={() =>
                  save({
                    ...b,
                    status: b.status === "published" ? "archived" : "published",
                    updatedAt: now(),
                    versions: [...b.versions, { at: now(), note: "status change" }],
                  })
                }
              >
                {b.status === "published" ? "Unpublish" : "Publish"}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => remove(b.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {books.length === 0 && (
          <div className="surface p-10 text-center text-sm text-muted-foreground">
            No materials yet.
          </div>
        )}
      </div>

      <Dialog open={!!draft} onOpenChange={() => setDraft(null)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display">Material details</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-3">
              <Field label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
              <Field label="Author" value={draft.author} onChange={(v) => setDraft({ ...draft, author: v })} />
              <Field label="Category" value={draft.category} onChange={(v) => setDraft({ ...draft, category: v })} />
              <Field label="Subject tag" value={draft.subjectTag ?? ""} onChange={(v) => setDraft({ ...draft, subjectTag: v })} />
              <Field label="Description" area value={draft.description} onChange={(v) => setDraft({ ...draft, description: v })} />
              <Field label="Learning objectives" area value={draft.objectives ?? ""} onChange={(v) => setDraft({ ...draft, objectives: v })} />
              <Field label="Lesson content" area value={draft.raw ?? ""} onChange={(v) => setDraft({ ...draft, raw: v })} />
              <Field label="External URL (optional)" value={draft.externalUrl ?? ""} onChange={(v) => setDraft({ ...draft, externalUrl: v, kind: v ? "external" : draft.kind })} />
              <Field label="Access tier (free, basic, growth, pro)" value={draft.access} onChange={(v) => setDraft({ ...draft, access: v as Book["access"] })} />
              <Field label="Level (JHS, SHS, Tertiary, General)" value={draft.level} onChange={(v) => setDraft({ ...draft, level: v as Book["level"] })} />
              <Button
                className="action-bg w-full"
                onClick={() => {
                  save({ ...draft, updatedAt: now() });
                  setDraft(null);
                  toast.success("Material saved");
                }}
              >
                Save material
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CareersPanel() {
  const items = useApp((s) => s.careers);
  const save = useApp((s) => s.saveCareer);
  const remove = useApp((s) => s.removeCareer);
  const [draft, setDraft] = useState<Career | null>(null);
  const blank: Career = {
    id: "", name: "", focusPrograms: "", description: "", income: "", training: "",
    apprenticeships: "", partTime: "", opportunities: "", benefits: "", risks: "",
    challenges: "", jurisdictions: "", published: false, createdAt: now(),
  };
  const fields: [keyof Career, string][] = [
    ["name", "Career name"], ["focusPrograms", "Focus programs"], ["description", "Description"],
    ["income", "Income range"], ["training", "Training & education"], ["apprenticeships", "Apprenticeships"],
    ["partTime", "Part-time options"], ["opportunities", "Opportunities"], ["benefits", "Benefits"],
    ["risks", "Risks"], ["challenges", "Challenges"], ["jurisdictions", "Jurisdictions"],
  ];

  return (
    <div>
      <Head title="Career pathways" />
      <Button className="action-bg mb-5" onClick={() => setDraft({ ...blank, id: uid() })}>
        Add career
      </Button>
      <div className="space-y-3">
        {items.map((c) => (
          <div key={c.id} className="surface flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs text-muted-foreground">{c.focusPrograms}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setDraft(c)}>Edit</Button>
              <Button size="sm" className="action-bg" onClick={() => save({ ...c, published: !c.published })}>
                {c.published ? "Unpublish" : "Publish"}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => remove(c.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="surface p-10 text-center text-sm text-muted-foreground">No careers yet.</div>
        )}
      </div>
      <Dialog open={!!draft} onOpenChange={() => setDraft(null)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader><DialogTitle className="display">Career details</DialogTitle></DialogHeader>
          {draft && (
            <div className="space-y-3">
              {fields.map(([k, label]) => (
                <Field
                  key={k as string}
                  label={label}
                  area={k !== "name"}
                  value={String(draft[k] ?? "")}
                  onChange={(v) => setDraft({ ...draft, [k]: v })}
                />
              ))}
              <Button className="action-bg w-full" onClick={() => { save(draft); setDraft(null); toast.success("Career saved"); }}>
                Save career
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InstitutionsPanel() {
  const items = useApp((s) => s.institutions);
  const save = useApp((s) => s.saveInstitution);
  const remove = useApp((s) => s.removeInstitution);
  const [draft, setDraft] = useState<Institution | null>(null);
  const blank: Institution = {
    id: "", name: "", location: "", category: "SHS", requirements: "", programs: "",
    website: "", description: "", fees: "", published: false, createdAt: now(),
  };
  const fields: [keyof Institution, string][] = [
    ["name", "Name"], ["location", "Location"], ["category", "Category (SHS, TVET, Technical University, University, Apprenticeship, Training Programs)"],
    ["programs", "Programs"], ["requirements", "Requirements"], ["fees", "Fees"],
    ["website", "Website"], ["description", "Description"],
  ];
  return (
    <div>
      <Head title="Institutions" />
      <Button className="action-bg mb-5" onClick={() => setDraft({ ...blank, id: uid() })}>Add institution</Button>
      <div className="space-y-3">
        {items.map((i) => (
          <div key={i.id} className="surface flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold">{i.name}</p>
              <p className="text-xs text-muted-foreground">{i.location} · {i.category}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setDraft(i)}>Edit</Button>
              <Button size="sm" className="action-bg" onClick={() => save({ ...i, published: !i.published })}>
                {i.published ? "Unpublish" : "Publish"}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => remove(i.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="surface p-10 text-center text-sm text-muted-foreground">No institutions yet.</div>}
      </div>
      <Dialog open={!!draft} onOpenChange={() => setDraft(null)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader><DialogTitle className="display">Institution details</DialogTitle></DialogHeader>
          {draft && (
            <div className="space-y-3">
              {fields.map(([k, label]) => (
                <Field key={k as string} label={label} area={k === "description" || k === "programs" || k === "requirements"}
                  value={String(draft[k] ?? "")} onChange={(v) => setDraft({ ...draft, [k]: v })} />
              ))}
              <Button className="action-bg w-full" onClick={() => { save(draft); setDraft(null); toast.success("Institution saved"); }}>
                Save institution
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ScholarshipsPanel() {
  const items = useApp((s) => s.scholarships);
  const save = useApp((s) => s.saveScholarship);
  const remove = useApp((s) => s.removeScholarship);
  const [draft, setDraft] = useState<Scholarship | null>(null);
  const blank: Scholarship = {
    id: "", name: "", location: "", category: "", eligibility: "", programsCovered: "",
    website: "", description: "", duration: "", funding: "Partial", published: false, createdAt: now(),
  };
  const fields: [keyof Scholarship, string][] = [
    ["name", "Name"], ["location", "Location"], ["category", "Category"],
    ["eligibility", "Eligibility"], ["programsCovered", "Programs covered"],
    ["duration", "Duration"], ["funding", "Funding (Partial or Fully funded)"],
    ["website", "Website"], ["description", "Description"],
  ];
  return (
    <div>
      <Head title="Scholarships" />
      <Button className="action-bg mb-5" onClick={() => setDraft({ ...blank, id: uid() })}>Add scholarship</Button>
      <div className="space-y-3">
        {items.map((s) => (
          <div key={s.id} className="surface flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold">{s.name}</p>
              <p className="text-xs text-muted-foreground">{s.location} · {s.funding}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setDraft(s)}>Edit</Button>
              <Button size="sm" className="action-bg" onClick={() => save({ ...s, published: !s.published })}>
                {s.published ? "Unpublish" : "Publish"}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="surface p-10 text-center text-sm text-muted-foreground">No scholarships yet.</div>}
      </div>
      <Dialog open={!!draft} onOpenChange={() => setDraft(null)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader><DialogTitle className="display">Scholarship details</DialogTitle></DialogHeader>
          {draft && (
            <div className="space-y-3">
              {fields.map(([k, label]) => (
                <Field key={k as string} label={label} area={k === "description" || k === "eligibility"}
                  value={String(draft[k] ?? "")} onChange={(v) => setDraft({ ...draft, [k]: v })} />
              ))}
              <Button className="action-bg w-full" onClick={() => { save(draft); setDraft(null); toast.success("Scholarship saved"); }}>
                Save scholarship
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Announcements() {
  const items = useApp((s) => s.announcements);
  const save = useApp((s) => s.saveAnnouncement);
  const remove = useApp((s) => s.removeAnnouncement);
  const notify = useApp((s) => s.notify);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <div>
      <Head title="Announcements" sub="Broadcast messages to every learner" />
      <div className="surface max-w-xl space-y-3 p-6">
        <Field label="Title" value={title} onChange={setTitle} />
        <Field label="Message" area value={body} onChange={setBody} />
        <Button
          className="action-bg"
          onClick={() => {
            if (!title.trim()) return;
            save({ id: uid(), title, body, audience: "all", status: "published", createdAt: now() });
            notify({ audience: "all", kind: "announcement", title, body });
            setTitle(""); setBody("");
            toast.success("Announcement published");
          }}
        >
          Publish announcement
        </Button>
      </div>
      <div className="mt-5 space-y-3">
        {items.map((a) => (
          <div key={a.id} className="surface flex items-start justify-between gap-4 p-5">
            <div>
              <p className="font-semibold">{a.title}</p>
              <p className="text-sm text-muted-foreground">{a.body}</p>
            </div>
            <Button size="sm" variant="destructive" onClick={() => remove(a.id)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Audit() {
  const audit = useApp((s) => s.audit);
  const replies = useApp((s) => s.notifications.filter((n) => n.audience === "admin"));
  return (
    <div>
      <Head title="Activity log" />
      <div className="space-y-3">
        {replies.map((r) => (
          <div key={r.id} className="surface p-4 text-sm">
            <p className="font-semibold">{r.title}</p>
            <p className="text-muted-foreground">{r.body}</p>
          </div>
        ))}
        {audit.map((a) => (
          <div key={a.id} className="surface flex justify-between p-4 text-sm">
            <span><strong>{a.action}</strong> — {a.target}</span>
            <span className="text-xs text-muted-foreground">{new Date(a.at).toLocaleString()}</span>
          </div>
        ))}
        {audit.length === 0 && replies.length === 0 && (
          <div className="surface p-10 text-center text-sm text-muted-foreground">No activity recorded.</div>
        )}
      </div>
    </div>
  );
}

function AdminSettings() {
  const settings = useApp((s) => s.settings);
  const set = useApp((s) => s.setSettings);
  return (
    <div>
      <Head title="Platform settings" />
      <div className="surface max-w-xl space-y-5 p-6">
        <Field label="Platform name" value={settings.platformName} onChange={(v) => set({ platformName: v })} />
        <Field label="Support email" value={settings.supportEmail} onChange={(v) => set({ supportEmail: v })} />
        {([
          ["testMode", "Test mode (unlock all paid content)"],
          ["dipaEnabled", "Dipa AI enabled"],
          ["pwaPrompt", "Show install prompt"],
        ] as const).map(([k, label]) => (
          <div key={k} className="flex items-center justify-between">
            <Label>{label}</Label>
            <Switch checked={settings[k]} onCheckedChange={(v) => set({ [k]: v } as never)} />
          </div>
        ))}
        <div className="flex items-center justify-between">
          <Label>Dark mode</Label>
          <Switch checked={settings.theme === "dark"} onCheckedChange={(v) => set({ theme: v ? "dark" : "light" })} />
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const navigate = useNavigate();
  const admin = useApp((s) =>
    s.users.find((u) => u.id === s.currentUserId && u.accountType === "admin"),
  );
  const signOut = useApp((s) => s.signOut);
  const [active, setActive] = useState<Key>("overview");
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(true);

  if (!admin) {
    return (
      <div className="soft-bg flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <ShieldCheck className="h-10 w-10 text-accent" />
        <h1 className="display text-2xl font-semibold">Administrator access</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Sign in with an administrator Adesua ID to open the control room.
        </p>
        <Button className="action-bg" onClick={() => setAuthOpen(true)}>Sign in</Button>
        <Button variant="ghost" onClick={() => navigate("/")}>Back to homepage</Button>
        <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab="signin" />
      </div>
    );
  }

  const render = () => {
    switch (active) {
      case "users": return <UsersPanel />;
      case "materials": return <Materials />;
      case "careers": return <CareersPanel />;
      case "institutions": return <InstitutionsPanel />;
      case "scholarships": return <ScholarshipsPanel />;
      case "announcements": return <Announcements />;
      case "audit": return <Audit />;
      case "settings": return <AdminSettings />;
      default: return <Overview />;
    }
  };

  const NavList = ({ onPick }: { onPick?: () => void }) => (
    <nav className="space-y-1">
      {nav.map((item) => (
        <button
          key={item.key}
          onClick={() => { setActive(item.key); onPick?.(); }}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            active === item.key
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed hidden h-full w-64 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-6 px-2"><Logo to="/admin" /></div>
        <NavList />
        <div className="mt-auto border-t pt-4">
          <p className="truncate px-3 text-xs text-muted-foreground">{admin.name}</p>
          <Button variant="ghost" className="mt-2 w-full justify-start" onClick={() => { signOut(); navigate("/"); }}>
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
        <Logo size={30} to="/admin" />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon"><Menu className="h-5 w-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-4">
            <div className="mb-6 mt-2"><Logo to="/admin" /></div>
            <NavList onPick={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>

      <main className="flex-1 p-5 pt-20 md:ml-64 md:p-8">{render()}</main>
    </div>
  );
}

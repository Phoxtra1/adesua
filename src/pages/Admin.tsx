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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Trash2,
  Users,
  MessageSquare,
  Send,
  FileText,
  CheckCircle,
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
  const notifications = useApp((s) => s.notifications);
  const setStatus = useApp((s) => s.setUserStatus);
  const requestInfo = useApp((s) => s.requestInfo);
  const remove = useApp((s) => s.deleteUser);

  const [subTab, setSubTab] = useState<"all" | "pending" | "info_requested" | "approved" | "suspended">("all");
  const [askUser, setAskUser] = useState<User | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [msg, setMsg] = useState("");
  const [activeDialogTab, setActiveDialogTab] = useState<"compose" | "history">("compose");

  const pendingUsers = users.filter((u) => u.status === "pending");
  const infoUsers = users.filter((u) => u.status === "info_requested");
  const approvedUsers = users.filter((u) => u.status === "approved");
  const suspendedUsers = users.filter((u) => u.status === "suspended");

  const filteredUsers = subTab === "all" 
    ? users 
    : subTab === "pending" 
    ? pendingUsers 
    : subTab === "info_requested" 
    ? infoUsers 
    : subTab === "approved" 
    ? approvedUsers 
    : suspendedUsers;

  const PRESET_TEMPLATES = [
    {
      label: "Learner ID Card",
      text: "Please upload a clear scanned copy or photo of your official Learner / Student ID card for account verification."
    },
    {
      label: "Enrollment Proof",
      text: "Please provide an official admission letter, fee statement, or enrolment confirmation from your institution."
    },
    {
      label: "Level & Program Details",
      text: "Please confirm your exact academic program/department and current year level."
    },
    {
      label: "General Clarification",
      text: "An administrator requires further information regarding your application before granting full access."
    }
  ];

  const handleOpenComposer = (u?: User) => {
    if (u) {
      setAskUser(u);
      setSelectedUserId(u.id);
    } else {
      const defaultUser = pendingUsers[0] || infoUsers[0] || users[0];
      setAskUser(defaultUser || null);
      setSelectedUserId(defaultUser?.id || "");
    }
    setMsg("");
    setActiveDialogTab("compose");
    setComposerOpen(true);
  };

  const handleSendRequest = async () => {
    const targetId = askUser?.id || selectedUserId;
    if (!targetId) {
      toast.error("Please select a learner to send request info.");
      return;
    }
    if (!msg.trim()) {
      toast.error("Please enter a request message.");
      return;
    }

    try {
      await requestInfo(targetId, msg.trim());
      toast.success("Information request sent successfully!");
      setComposerOpen(false);
      setAskUser(null);
      setMsg("");
    } catch (err: any) {
      toast.error(err.message || "Failed to send information request.");
    }
  };

  const currentUserNotifs = notifications.filter(
    (n) => askUser && (n.audience === askUser.id || n.fromUserId === askUser.id)
  );

  return (
    <div>
      <Head 
        title="Users & Approvals" 
        sub="Review learner applications, manage access statuses, and send information requests" 
      />

      {/* Action Bar & Sub-Tabs Navigation */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs value={subTab} onValueChange={(v) => setSubTab(v as any)} className="w-full sm:w-auto">
          <TabsList className="grid grid-cols-5 w-full sm:w-auto">
            <TabsTrigger value="all" className="text-xs">
              All ({users.length})
            </TabsTrigger>
            <TabsTrigger value="pending" className="text-xs">
              Pending ({pendingUsers.length})
            </TabsTrigger>
            <TabsTrigger value="info_requested" className="text-xs">
              Request Info ({infoUsers.length})
            </TabsTrigger>
            <TabsTrigger value="approved" className="text-xs">
              Approved ({approvedUsers.length})
            </TabsTrigger>
            <TabsTrigger value="suspended" className="text-xs">
              Suspended ({suspendedUsers.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button 
          className="action-bg gap-2"
          onClick={() => handleOpenComposer()}
        >
          <MessageSquare className="h-4 w-4" /> Message / Request Info
        </Button>
      </div>

      {/* User Cards List */}
      {filteredUsers.length === 0 ? (
        <div className="surface p-12 text-center rounded-2xl border bg-card">
          <Users className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
          <p className="font-semibold text-foreground">No accounts found</p>
          <p className="text-xs text-muted-foreground mt-1">
            There are no learner accounts in this view status.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((u) => (
            <div key={u.id} className="surface flex flex-wrap items-center justify-between gap-4 p-5 rounded-xl border bg-card hover:shadow-sm transition-all">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">{u.name}</span>
                  <Badge
                    variant={
                      u.status === "approved"
                        ? "default"
                        : u.status === "info_requested"
                        ? "outline"
                        : u.status === "rejected"
                        ? "destructive"
                        : "secondary"
                    }
                    className="text-[11px]"
                  >
                    {u.status === "info_requested" ? "Info Requested" : u.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="font-mono">{u.adesuaId}</span> · {u.level} · {u.institution || "No Institution"} · joined {new Date(u.createdAt).toLocaleDateString()}
                </p>
                {u.documents.length > 0 && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
                    <FileText className="h-3.5 w-3.5" /> {u.documents.length} verification document(s) attached
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {u.status !== "approved" && (
                  <Button size="sm" className="action-bg" onClick={() => setStatus(u.id, "approved")}>
                    <CheckCircle className="mr-1.5 h-3.5 w-3.5" /> Approve
                  </Button>
                )}
                <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => handleOpenComposer(u)}>
                  <MessageSquare className="h-3.5 w-3.5 text-action" /> Request Info
                </Button>
                {u.status !== "rejected" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus(u.id, "rejected")}>
                    Reject
                  </Button>
                )}
                {u.status !== "suspended" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus(u.id, "suspended")}>
                    Suspend
                  </Button>
                )}
                <Button size="sm" variant="destructive" onClick={() => remove(u.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dedicated Request Info & Message Dialog / Composer */}
      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-xl font-bold">
              <MessageSquare className="h-5 w-5 text-action" /> Send Information Request
            </DialogTitle>
          </DialogHeader>

          <Tabs value={activeDialogTab} onValueChange={(v) => setActiveDialogTab(v as any)} className="w-full">
            <TabsList className="grid grid-cols-2 w-full mb-4">
              <TabsTrigger value="compose">Compose Message</TabsTrigger>
              <TabsTrigger value="history" disabled={!askUser}>Request & Response History</TabsTrigger>
            </TabsList>

            {/* Compose Message Tab */}
            <TabsContent value="compose" className="space-y-4">
              {/* Target User Selector */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Target Learner</Label>
                {askUser ? (
                  <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3 text-xs">
                    <div>
                      <p className="font-bold text-foreground">{askUser.name}</p>
                      <p className="text-muted-foreground font-mono">{askUser.adesuaId} · {askUser.institution} ({askUser.level})</p>
                    </div>
                    <Badge variant="outline">{askUser.status}</Badge>
                  </div>
                ) : (
                  <select
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    value={selectedUserId}
                    onChange={(e) => {
                      setSelectedUserId(e.target.value);
                      setAskUser(users.find((u) => u.id === e.target.value) || null);
                    }}
                  >
                    <option value="" disabled>Select a pending user...</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.adesuaId}) - Status: {u.status}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Quick Template Presets */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Preset Templates</Label>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.label}
                      type="button"
                      onClick={() => setMsg(tmpl.text)}
                      className="rounded-lg border bg-card p-2.5 text-left text-xs font-medium hover:border-action hover:bg-action/5 transition-colors"
                    >
                      <span className="font-bold text-foreground block">{tmpl.label}</span>
                      <span className="text-[11px] text-muted-foreground line-clamp-1">{tmpl.text}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Input */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Information Request Message</Label>
                <Textarea
                  placeholder="Explain clearly what information or document the learner needs to submit..."
                  rows={4}
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="w-1/2" onClick={() => setComposerOpen(false)}>
                  Cancel
                </Button>
                <Button className="action-bg w-1/2 gap-1.5" onClick={handleSendRequest}>
                  <Send className="h-3.5 w-3.5" /> Send Request Info
                </Button>
              </div>
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-3">
              {currentUserNotifs.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">
                  No prior message requests recorded for this learner.
                </p>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {currentUserNotifs.map((n) => (
                    <div key={n.id} className="rounded-lg border bg-muted/20 p-3 text-xs space-y-1.5">
                      <div className="flex justify-between font-bold text-foreground">
                        <span>{n.title}</span>
                        <span className="text-[10px] text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-muted-foreground">{n.body}</p>
                      {n.response && (
                        <div className="mt-2 rounded border border-action/30 bg-action/10 p-2 text-foreground">
                          <p className="font-bold text-[11px] text-action">Learner Response:</p>
                          <p>{n.response.message}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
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
  const admin = useApp((s) => s.users.find((u) => u.id === s.currentUserId && u.accountType === "admin"));
  const signOut = useApp((s) => s.signOut);
  const [active, setActive] = useState<Key>("overview");
  const [open, setOpen] = useState(false);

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
          <p className="truncate px-3 text-xs text-muted-foreground">{admin?.name ?? "System Administrator"}</p>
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

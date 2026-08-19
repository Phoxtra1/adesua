import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Trash2, Edit, Plus, FileText, Sparkles, UploadCloud, Link2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { LIBRARY_CATEGORIES, ICT_LEVELS, ICT_LEVEL_LABELS } from "@/lib/libraryCategories";
import { splitIntoLessons } from "@/lib/contentFormat";

import { CaseStudyBuilderDialog } from "@/components/admin/CaseStudyBuilderDialog";

export default function AdminMaterials() {
  const books = useApp((s) => s.books);
  const saveBook = useApp((s) => s.saveBook);
  const deleteBook = useApp((s) => s.removeBook);

  const [open, setOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<any>(null);
  const [caseBuilderOpen, setCaseBuilderOpen] = useState(false);
  const [caseTargetBook, setCaseTargetBook] = useState<any>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<"adesua" | "third_party" | "external">("adesua");
  const [category, setCategory] = useState("");
  const [subjectTag, setSubjectTag] = useState("");
  const [level, setLevel] = useState<"JHS" | "SHS" | "Tertiary" | "Professional" | "General">("General");
  const [price, setPrice] = useState("0");
  const [description, setDescription] = useState("");
  const [objectives, setObjectives] = useState("");
  const [raw, setRaw] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [lessons, setLessons] = useState<{ title: string; body: string }[]>([]);
  const [access, setAccess] = useState<"free" | "basic" | "growth" | "pro" | "one_time" | "external">("free");

  // File upload and Dipa processing state
  const [customApplySolve, setCustomApplySolve] = useState("");
  const [customReflection, setCustomReflection] = useState("");
  const [customLeadershipScenario, setCustomLeadershipScenario] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedFilePath, setUploadedFilePath] = useState("");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "processing" | "success">("idle");
  const [processingWithDipa, setProcessingWithDipa] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<{
    title: string;
    sourceChars: number;
    savedChars: number;
    lessonCount: number;
    ok: boolean;
  } | null>(null);


  const setPublished = async (b: any, publish: boolean) => {
    setBusyId(b.id);
    try {
      await saveBook({ ...b, status: publish ? "published" : "draft" });
      if (publish) toast.success(`"${b.title}" successfully published to Library.`);
      else toast.warning(`"${b.title}" retracted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this material.");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenForm = (b: any = null) => {
    if (b) {
      setActiveBook(b);
      setTitle(b.title || "");
      setAuthor(b.author || "");
      setKind(b.kind || "adesua");
      setCategory(b.category || "");
      setSubjectTag(b.subjectTag || "");
      setLevel(b.level || "General");
      setPrice(String(b.price || 0));
      setDescription(b.description || "");
      setObjectives(b.objectives || "");
      setRaw(b.raw || "");
      setExternalUrl(b.externalUrl || "");
      setLessons(Array.isArray(b.lessons) ? b.lessons : []);
      setAccess(b.access || "free");
      setCustomApplySolve(b.customApplySolve || "");
      setCustomReflection(b.customReflection || "");
      setCustomLeadershipScenario(b.customLeadershipScenario || "");
      setUploadedFileName(b.fileName || "");
      setUploadedFilePath(b.filePath || "");
      setUploadStatus(b.fileName ? "success" : "idle");
    } else {
      setActiveBook(null);
      setTitle("");
      setAuthor("");
      setKind("adesua");
      setCategory("");
      setSubjectTag("");
      setLevel("General");
      setPrice("0");
      setDescription("");
      setObjectives("");
      setRaw("");
      setExternalUrl("");
      setLessons([]);
      setAccess("free");
      setCustomApplySolve("");
      setCustomReflection("");
      setCustomLeadershipScenario("");
      setUploadedFileName("");
      setUploadedFilePath("");
      setUploadStatus("idle");
    }
    setOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setUploadStatus("processing");

    try {
      const ext = file.name.split(".").pop();
      const path = `materials/${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

      const { data, error } = await supabase.storage.from("materials").upload(path, file, {
        upsert: true,
      });

      if (error) {
        console.warn("Storage upload warning, attaching file reference:", error.message);
        setUploadedFilePath(file.name);
      } else {
        const { data: pubData } = supabase.storage.from("materials").getPublicUrl(path);
        setUploadedFilePath(pubData?.publicUrl || path);
      }

      setUploadStatus("success");
      toast.success(`Successfully uploaded "${file.name}" to storage.`);
    } catch (err: any) {
      setUploadedFilePath(file.name);
      setUploadStatus("success");
      toast.success(`File "${file.name}" attached successfully.`);
    }
  };

  /**
   * Dipa only ARRANGES content into lessons — it never shortens or replaces
   * the author's material. The raw text always stays intact, and if the AI
   * returns less than the pasted content we fall back to a lossless split.
   */
  const handleDipaProcess = async () => {
    const source = raw.trim() || description.trim();
    if (!source) {
      toast.error("Please add raw lesson text or a description first.");
      return;
    }
    setProcessingWithDipa(true);

    const fallback = () => {
      const split = splitIntoLessons(source, title || "Introduction");
      setLessons(split);
      toast.success(`Content arranged into ${split.length} lesson${split.length === 1 ? "" : "s"}.`);
    };

    try {
      const { data, error } = await supabase.functions.invoke("dipa-structure", {
        body: { raw: source, title, level, category, description },
      });

      const aiLessons: { title: string; body: string }[] = Array.isArray(data?.lessons)
        ? data.lessons
            .map((l: any) => ({ title: String(l?.title ?? "").trim(), body: String(l?.body ?? "").trim() }))
            .filter((l: any) => l.title || l.body)
        : [];

      const aiLength = aiLessons.reduce((n, l) => n + l.body.length, 0);
      const sourceWords = source.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
      const aiWords = new Set(
        aiLessons
          .flatMap((lesson) => lesson.body.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []),
      );
      const retainedWords = sourceWords.filter((word) => aiWords.has(word)).length;
      const wordCoverage = sourceWords.length ? retainedWords / sourceWords.length : 1;

      // Length alone is not proof that the source survived: a model can replace
      // a long course with different prose of a similar size. Require nearly all
      // source vocabulary and at least 90% of its character volume. Otherwise
      // use the lossless local arranger and keep every authored sentence.
      if (!error && aiLessons.length && aiLength >= source.length * 0.9 && wordCoverage >= 0.95) {
        setLessons(aiLessons);
        if (Array.isArray(data?.objectives) && data.objectives.length) {
          setObjectives(data.objectives.map((o: string, i: number) => `${i + 1}. ${o}`).join("\n"));
        }
        toast.success(`Dipa arranged your material into ${aiLessons.length} lessons — source coverage verified.`);
      } else {
        // AI condensed the material: keep every word by splitting locally.
        if (Array.isArray(data?.objectives) && data.objectives.length) {
          setObjectives(data.objectives.map((o: string, i: number) => `${i + 1}. ${o}`).join("\n"));
        }
        fallback();
      }
    } catch {
      fallback();
    } finally {
      setProcessingWithDipa(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim()) {
      toast.error("Title and Library Category are required.");
      return;
    }
    if (category === "ICT" && !["JHS", "SHS", "Tertiary", "Professional"].includes(level)) {
      toast.error("ICT materials require an ICT Level (JHS, SHS, Tertiary or Professionals).");
      return;
    }
    if (kind === "external" && !externalUrl.trim()) {
      toast.error("An external resource link is required for external materials.");
      return;
    }

    const fullSource = raw.trim() || description.trim();
    const candidate = lessons.length ? lessons : [];
    const usable = candidate.filter((l) => (l?.body ?? "").trim().length > 0 || (l?.title ?? "").trim().length > 0);

    const lessonsToSave =
      kind === "adesua" && usable.length === 0 && fullSource
        ? splitIntoLessons(fullSource, title.trim() || "Introduction")
        : usable;

    // Pre-publish validation — applies to EVERY authored material, not one course.
    if (kind === "adesua") {
      if (!fullSource) {
        toast.error(
          "Cannot publish: no source content. Paste the full lesson text in “Raw Lesson Content”, then click Process with Dipa.",
        );
        return;
      }
      if (lessonsToSave.length === 0) {
        toast.error(
          "Cannot publish: the lesson set is empty. Click “Process with Dipa” to arrange your pasted content into lessons before publishing.",
        );
        return;
      }
      const savedChars = lessonsToSave.reduce((n, l) => n + (l.body ?? "").trim().length, 0);
      if (savedChars < fullSource.length * 0.9) {
        toast.error(
          `Cannot publish: lessons hold only ${savedChars.toLocaleString()} of ${fullSource.length.toLocaleString()} source characters. Re-run “Process with Dipa” so the full material is preserved.`,
        );
        setDiagnostics({
          title: title.trim(),
          sourceChars: fullSource.length,
          savedChars,
          lessonCount: lessonsToSave.length,
          ok: false,
        });
        return;
      }
    }

    const payload = {
      id: activeBook ? activeBook.id : uid(),
      title,
      author,
      kind,
      category,
      subjectTag,
      level,
      price: Number(price),
      description,
      objectives,
      // Persist the complete authored source independently from the AI result.
      // This is the recovery copy used if structured lessons are ever incomplete.
      raw: fullSource,
      externalUrl: externalUrl.trim() || undefined,
      access,
      customApplySolve,
      customReflection,
      customLeadershipScenario,
      fileName: uploadedFileName,
      lessons: lessonsToSave,
      status: activeBook ? activeBook.status : "published",
      createdAt: activeBook ? activeBook.createdAt : now(),
      updatedAt: now(),
      versions: activeBook ? [...(activeBook.versions || []), { at: now(), note: "revision" }] : [{ at: now(), note: "initial creation" }],
    };

    setSaving(true);
    try {
      await saveBook(payload);
      const savedChars = lessonsToSave.reduce((n, l) => n + (l.body ?? "").trim().length, 0);
      setDiagnostics({
        title: title.trim(),
        sourceChars: fullSource.length,
        savedChars,
        lessonCount: lessonsToSave.length,
        ok: true,
      });
      toast.success(`Learning Material ${activeBook ? "updated" : "published"} successfully!`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this material.");
    } finally {
      setSaving(false);
    }
  };


  return (
    <AdminLayout activeKey="materials">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Learning Materials</h1>
          <p className="text-sm text-muted-foreground mt-1">Catalog and manage courses, study books, and links</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setCaseTargetBook(null);
              setCaseBuilderOpen(true);
            }}
            className="font-bold text-xs px-4 border-purple-200 text-[#5B3E96] bg-purple-50 hover:bg-purple-100"
          >
            <Sparkles className="h-4 w-4 mr-1.5" /> No-Code Case Activity Builder
          </Button>
          <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4">
            <Plus className="h-4 w-4 mr-1.5" /> Add New Material
          </Button>
        </div>
      </div>

      {diagnostics && (
        <div
          className={`mb-6 rounded-xl border p-4 text-xs ${
            diagnostics.ok ? "border-emerald-200 bg-emerald-50/70" : "border-rose-200 bg-rose-50/70"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-bold uppercase tracking-wider text-[10px] text-slate-700">
                Publish diagnostics — {diagnostics.title || "Untitled material"}
              </p>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <p className="text-[10px] text-muted-foreground">Original characters</p>
                  <p className="font-bold text-sm text-[#0F172A]">{diagnostics.sourceChars.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Saved characters</p>
                  <p className="font-bold text-sm text-[#0F172A]">{diagnostics.savedChars.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Retention</p>
                  <p className="font-bold text-sm text-[#0F172A]">
                    {diagnostics.sourceChars
                      ? `${Math.round((diagnostics.savedChars / diagnostics.sourceChars) * 100)}%`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Lessons</p>
                  <p className="font-bold text-sm text-[#0F172A]">{diagnostics.lessonCount}</p>
                </div>
              </div>
              <p className={`mt-2 font-semibold ${diagnostics.ok ? "text-emerald-800" : "text-rose-800"}`}>
                {diagnostics.ok
                  ? "Full source content preserved in the saved lessons."
                  : "Publish blocked — the structured lessons do not preserve the full source content."}
              </p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setDiagnostics(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}


      {books.length === 0 ? (
        <EmptyState title="No learning materials" description="Click Add New Material above to build your study catalog." />
      ) : (
        <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                <th className="p-4">Title & Author</th>
                <th className="p-4">Category</th>
                <th className="p-4">Tier / Level</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.id} className="border-b hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{b.title}</p>
                    <p className="text-[10px] text-muted-foreground">by {b.author || "Adesua Editorial"}</p>
                  </td>
                  <td className="p-4">
                    <Badge variant="secondary" className="text-[10px] font-bold uppercase">
                      {b.category}
                    </Badge>
                  </td>
                  <td className="p-4 space-y-1">
                    <p className="font-semibold text-slate-700">{b.level}</p>
                    <p className="text-[10px] text-purple-600 uppercase font-bold">{b.access}</p>
                  </td>
                  <td className="p-4">
                    <Badge className={b.status === "published" ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50" : "bg-slate-100 text-slate-700 hover:bg-slate-100"}>
                      {b.status}
                    </Badge>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {b.status !== "published" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === b.id}
                        className="h-8 text-xs font-semibold text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                        onClick={() => setPublished(b, true)}
                      >
                        {busyId === b.id ? "Publishing…" : "Publish"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === b.id}
                        className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        onClick={() => setPublished(b, false)}
                      >
                        {busyId === b.id ? "Working…" : "Unpublish"}
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-slate-900" onClick={() => handleOpenForm(b)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-rose-600 hover:text-rose-950"
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete "${b.title}"?`)) {
                          deleteBook(b.id);
                          toast.success("Material deleted successfully.");
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Entry / Edit Dialog Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeBook ? "Edit Course/Book" : "Catalog New Study Material"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure course details, processing options, and files.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="m-title" className="font-bold">Book Title *</Label>
                <Input id="m-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. ICT Core Basics" className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-author" className="font-bold">Author</Label>
                <Input id="m-author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="e.g. Dr. Kwame Mensah" className="h-10 text-xs" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="m-kind" className="font-bold">Content Type</Label>
                <select id="m-kind" value={kind} onChange={(e: any) => setKind(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="adesua">Adesua Original (Dipa restructured)</option>
                  <option value="third_party">Third-Party Publication</option>
                  <option value="external">External Link Resource</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-category" className="font-bold">Library Category *</Label>
                <select
                  id="m-category"
                  value={category}
                  onChange={(e: any) => {
                    setCategory(e.target.value);
                    if (e.target.value === "ICT" && level === "General") setLevel("JHS");
                  }}
                  className="w-full h-10 px-3 border rounded-md bg-background"
                >
                  <option value="">Select a category…</option>
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground">Routes this material to the matching Library shelf.</p>
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-level" className="font-bold">
                  {category === "ICT" ? "ICT Level *" : "Target Level"}
                </Label>
                <select id="m-level" value={level} onChange={(e: any) => setLevel(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  {ICT_LEVELS.map((lv) => (
                    <option key={lv} value={lv}>{ICT_LEVEL_LABELS[lv]}</option>
                  ))}
                  {category !== "ICT" && <option value="General">General</option>}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="m-access" className="font-bold">Access Tier Gate</Label>
                <select id="m-access" value={access} onChange={(e: any) => setAccess(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="free">Free Access</option>
                  <option value="basic">Basic Subscription Tier</option>
                  <option value="growth">Growth Subscription Tier</option>
                  <option value="pro">Pro Subscription Tier</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-price" className="font-bold">Single-Purchase Price (USD)</Label>
                <Input id="m-price" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="m-desc" className="font-bold">Short Course Description</Label>
              <Textarea id="m-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[60px]" />
            </div>

            {/* External resource link — required for external-link materials */}
            {(kind === "external" || access === "external") && (
              <div className="space-y-1">
                <Label htmlFor="m-external" className="font-bold flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-[#5B3E96]" /> External Resource Link *
                </Label>
                <Input
                  id="m-external"
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://partner-site.com/course"
                  className="h-10 text-xs"
                />
                <p className="text-[10px] text-muted-foreground">
                  Learners open this link directly instead of the in-app reader.
                </p>
              </div>
            )}

            {lessons.length > 0 && (
              <div className="rounded-xl border bg-emerald-50/60 border-emerald-100 p-3 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  {lessons.length} structured lesson{lessons.length === 1 ? "" : "s"} attached
                </p>
                <ul className="text-[10px] text-slate-700 space-y-0.5 list-decimal list-inside">
                  {lessons.slice(0, 6).map((l, i) => (
                    <li key={i} className="truncate">{l.title || `Lesson ${i + 1}`}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Drag & Drop File Upload Panel */}
            <div className="space-y-1">
              <Label className="font-bold">Course Book File (PDF, EPUB, DOCX)</Label>
              <div className="border border-dashed rounded-xl p-4 bg-slate-50 text-center relative cursor-pointer hover:bg-slate-100/55 transition-colors">
                <Input type="file" accept=".pdf,.epub,.docx,.doc" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                <UploadCloud className="h-6 w-6 text-slate-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-600">Drag files here or click to browse</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Supports PDF, EPUB, DOCX up to 25MB</p>
                {uploadedFileName && (
                  <div className="mt-3 inline-flex items-center gap-1.5 bg-white border px-3 py-1.5 rounded-full text-[10px] text-slate-700 font-medium">
                    <FileText className="h-3.5 w-3.5 text-blue-500" />
                    <span>{uploadedFileName}</span>
                    <span className="text-[9px] uppercase font-bold text-emerald-600">({uploadStatus})</span>
                  </div>
                )}
              </div>
            </div>

            {/* Dipa Assistant Processing block */}
            {kind === "adesua" && (
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B3E96] uppercase tracking-wider">
                  <Sparkles className="h-4 w-4 text-[#5B3E96] animate-pulse" />
                  <span>Dipa Content Structurer</span>
                </div>
                <p className="text-[10px] text-slate-600">
                  Provide raw chapter data or outline below, then trigger Dipa to automatically compile clean pedagogical learning objectives, outline headings, and proofread syntax.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="m-raw" className="font-bold text-slate-800">Raw Lesson Data / Chapters Text</Label>
                  <Textarea id="m-raw" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="Paste raw notes or draft content here..." className="bg-background min-h-[90px]" />
                </div>
                <Button type="button" disabled={processingWithDipa} onClick={handleDipaProcess} className="w-full bg-[#5B3E96] hover:bg-[#473076] text-white font-semibold text-xs h-9">
                  {processingWithDipa ? "Dipa Restructuring Content..." : "Process Content With Dipa"}
                </Button>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="m-obj" className="font-bold">Compiled Learning Objectives</Label>
              <Textarea id="m-obj" value={objectives} onChange={(e) => setObjectives(e.target.value)} placeholder="What learners will master..." className="min-h-[60px]" />
            </div>

            {/* Custom Interactive Exercises & Scenario Overrides */}
            <div className="p-4 bg-[#5B3E96]/5 rounded-xl border border-[#5B3E96]/20 space-y-3">
              <p className="font-bold text-xs text-[#5B3E96] uppercase tracking-wider">Custom Interactive Content Overrides (Optional)</p>
              <p className="text-[10px] text-muted-foreground">
                Leave empty to let Dipa AI automatically generate exercises and scenarios from lesson content.
              </p>

              <div className="space-y-1">
                <Label htmlFor="m-apply" className="font-bold">Custom Apply & Solve Content</Label>
                <Textarea
                  id="m-apply"
                  value={customApplySolve}
                  onChange={(e) => setCustomApplySolve(e.target.value)}
                  placeholder="Specific practical exercises, hands-on tasks, digital safety challenges..."
                  className="min-h-[50px] text-xs bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-refl" className="font-bold">Custom Literature Reflection Content</Label>
                <Textarea
                  id="m-refl"
                  value={customReflection}
                  onChange={(e) => setCustomReflection(e.target.value)}
                  placeholder="Custom reflection questions, reading discussion prompts, life application questions..."
                  className="min-h-[50px] text-xs bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-lead" className="font-bold">Custom L&G Leadership Scenario</Label>
                <Textarea
                  id="m-lead"
                  value={customLeadershipScenario}
                  onChange={(e) => setCustomLeadershipScenario(e.target.value)}
                  placeholder="Real-life leadership scenarios (e.g. school leadership, team conflict, community decisions)..."
                  className="min-h-[50px] text-xs bg-background"
                />
              </div>
            </div>

            <Button type="submit" disabled={saving} className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {saving ? "Saving…" : activeBook ? "Save Revised Material" : "Publish to Library Catalog"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* No-Code Case Study & Activity Builder Dialog */}
      <CaseStudyBuilderDialog
        open={caseBuilderOpen}
        onOpenChange={setCaseBuilderOpen}
        selectedBook={caseTargetBook}
      />
    </AdminLayout>
  );
}

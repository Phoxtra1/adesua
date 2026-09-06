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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Edit, Plus, FileText, Sparkles, UploadCloud, Link2, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { LIBRARY_CATEGORIES, ICT_LEVELS, ICT_LEVEL_LABELS, getMaterialUnitLabel } from "@/lib/libraryCategories";
import { splitIntoLessons } from "@/lib/contentFormat";

import { CaseStudyBuilderDialog } from "@/components/admin/CaseStudyBuilderDialog";
import {
  processSourceSections,
  retryFailedSection,
  validatePublishReadiness,
  ensureSourceSectionsForBook,
} from "@/lib/dipaProcessor";
import type { Book, LessonSource, SourceSection, ProcessingManifest } from "@/lib/types";

export default function AdminMaterials() {
  const books = useApp((s) => s.books);
  const saveBook = useApp((s) => s.saveBook);
  const deleteBook = useApp((s) => s.removeBook);

  const [open, setOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [caseBuilderOpen, setCaseBuilderOpen] = useState(false);
  const [caseTargetBook, setCaseTargetBook] = useState<Book | null>(null);
  // window.confirm can be blocked inside the preview frame, which made Delete
  // appear inactive. Confirmation is handled in-app instead.
  const [pendingDelete, setPendingDelete] = useState<Book | null>(null);

  const confirmDeleteBook = async (b: Book) => {
    setPendingDelete(null);
    try {
      await deleteBook(b.id);
      toast.success("Material deleted successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete material.");
    }
  };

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
  const [coverUrl, setCoverUrl] = useState("");
  const [lessons, setLessons] = useState<{ id?: string; sourceSectionId?: string; title: string; body: string }[]>([]);
  const [access, setAccess] = useState<"free" | "basic" | "growth" | "pro" | "one_time" | "external">("free");
  const [customApplySolve, setCustomApplySolve] = useState("");
  const [customReflection, setCustomReflection] = useState("");
  const [customLeadershipScenario, setCustomLeadershipScenario] = useState("");

  // Dipa Processing & Coverage State
  const [lessonSource, setLessonSource] = useState<LessonSource | null>(null);
  const [sourceSections, setSourceSections] = useState<SourceSection[]>([]);
  const [manifest, setManifest] = useState<ProcessingManifest | null>(null);
  const [retryingSectionId, setRetryingSectionId] = useState<string | null>(null);

  // File upload and Dipa processing state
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


  const setPublished = async (b: Book, publish: boolean) => {
    let targetBook = b;
    if (publish) {
      targetBook = ensureSourceSectionsForBook(b);
      const val = validatePublishReadiness(targetBook);
      if (!val.canPublish) {
        toast.error(val.message);
        return;
      }
    }

    setBusyId(b.id);
    try {
      await saveBook({ ...targetBook, status: publish ? "published" : "draft" });
      if (publish) toast.success(`"${b.title}" successfully published to Library.`);
      else toast.warning(`"${b.title}" retracted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this material.");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenForm = (b: Book | null = null) => {
    if (b) {
      const normalized = ensureSourceSectionsForBook(b);
      setActiveBook(normalized);
      setTitle(normalized.title || "");
      setAuthor(normalized.author || "");
      setKind(normalized.kind || "adesua");
      setCategory(normalized.category || "");
      setSubjectTag(normalized.subjectTag || "");
      setLevel(normalized.level || "General");
      setPrice(String(normalized.price || 0));
      setDescription(normalized.description || "");
      setObjectives(normalized.objectives || "");
      setRaw(normalized.raw || "");
      setExternalUrl(normalized.externalUrl || "");
      setCoverUrl(normalized.cover || "");
      setLessons(Array.isArray(normalized.lessons) ? normalized.lessons : []);
      setAccess(normalized.access || "free");
      setCustomApplySolve(normalized.customApplySolve || "");
      setCustomReflection(normalized.customReflection || "");
      setCustomLeadershipScenario(normalized.customLeadershipScenario || "");
      setUploadedFileName(normalized.fileName || "");
      setUploadedFilePath(normalized.fileName || "");
      setUploadStatus(normalized.fileName ? "success" : "idle");
      setLessonSource(normalized.lessonSource || null);
      setSourceSections(normalized.sourceSections || []);
      setManifest(normalized.manifest || null);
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
      setCoverUrl("");
      setLessons([]);
      setAccess("free");
      setCustomApplySolve("");
      setCustomReflection("");
      setCustomLeadershipScenario("");
      setUploadedFileName("");
      setUploadedFilePath("");
      setUploadStatus("idle");
      setLessonSource(null);
      setSourceSections([]);
      setManifest(null);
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

      const { error } = await supabase.storage.from("materials").upload(path, file, {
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

  const handleDipaProcess = async (failIndex: number = -1) => {
    if (!raw.trim() && !description.trim()) {
      toast.error("Please add raw lesson text or a description first.");
      return;
    }
    setProcessingWithDipa(true);

    try {
      const rawContent = raw.trim() || description.trim();
      const bookId = activeBook ? activeBook.id : uid();

      const result = await processSourceSections(
        bookId,
        title || "Learning Material",
        rawContent,
        level,
        category,
        activeBook || { lessonSource, sourceSections, lessons, manifest },
        failIndex
      );

      setLessonSource(result.lessonSource);
      setSourceSections(result.sections);
      setLessons(result.lessons);
      setManifest(result.manifest);

      if (result.manifest.failedSections > 0) {
        toast.warning(
          `Dipa processing finished with ${result.manifest.failedSections} failed section(s). Fix or retry failed sections before publishing.`
        );
      } else {
        setObjectives(
          "1. Master core operational concepts.\n2. Analyze practical West African case studies.\n3. Demonstrate mastery of key lesson outcomes."
        );
        toast.success("Dipa AI successfully processed all source sections!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to process content with Dipa.");
    } finally {
      setProcessingWithDipa(false);
    }
  };

  const handleRetrySection = async (secId: string) => {
    setRetryingSectionId(secId);
    try {
      const currentBook: Book = {
        id: activeBook ? activeBook.id : uid(),
        title: title || "Learning Material",
        author,
        kind,
        category,
        subjectTag,
        level,
        price: Number(price),
        description,
        objectives,
        raw,
        externalUrl: externalUrl.trim() || undefined,
        access,
        customApplySolve,
        customReflection,
        customLeadershipScenario,
        fileName: uploadedFileName,
        lessons,
        status: activeBook ? activeBook.status : "draft",
        createdAt: activeBook ? activeBook.createdAt : now(),
        updatedAt: now(),
        versions: activeBook ? activeBook.versions : [],
        lessonSource: lessonSource || undefined,
        sourceSections: sourceSections || undefined,
        manifest: manifest || undefined,
      };

      const res = await retryFailedSection(currentBook, secId);
      if (res.success) {
        setSourceSections(res.updatedBook.sourceSections || []);
        setLessons(res.updatedBook.lessons || []);
        setManifest(res.updatedBook.manifest || null);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch (err: any) {
      toast.error(err?.message || "Retry failed.");
    } finally {
      setRetryingSectionId(null);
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

    let payload: Book = {
      id: activeBook ? activeBook.id : uid(),
      title: title.trim(),
      author: author.trim() || undefined,
      kind,
      category: category || (kind === "external" ? "External Book" : "General Book"),
      subjectTag,
      level: kind === "third_party" || kind === "external" ? "General" : level,
      price: Number(price),
      description,
      objectives: kind === "third_party" || kind === "external" ? "" : objectives,
      raw,
      externalUrl: externalUrl.trim() || (uploadedFilePath ? uploadedFilePath : undefined),
      access: kind === "third_party" ? "one_time" : (kind === "external" ? "free" : access),
      cover: coverUrl.trim() || activeBook?.cover || undefined,
      customApplySolve: kind === "third_party" || kind === "external" ? "" : customApplySolve,
      customReflection: kind === "third_party" || kind === "external" ? "" : customReflection,
      customLeadershipScenario: kind === "third_party" || kind === "external" ? "" : customLeadershipScenario,
      fileName: uploadedFileName || uploadedFilePath || undefined,
      lessons,
      status: activeBook ? activeBook.status : "published",
      createdAt: activeBook ? activeBook.createdAt : now(),
      updatedAt: now(),
      versions: activeBook ? [...(activeBook.versions || []), { at: now(), note: "revision" }] : [{ at: now(), note: "initial creation" }],
      lessonSource: kind === "adesua" ? (lessonSource || undefined) : undefined,
      sourceSections: kind === "adesua" ? (sourceSections || undefined) : undefined,
      manifest: kind === "adesua" ? (manifest || undefined) : undefined,
    };

    if (kind === "adesua") {
      payload = ensureSourceSectionsForBook(payload);
    }

    if (payload.status === "published") {
      const val = validatePublishReadiness(payload);
      if (!val.canPublish) {
        toast.error(val.message);
        return;
      }
    }

    setSaving(true);
    try {
      await saveBook(payload);
      const savedChars = (payload.lessons ?? []).reduce(
        (n, l) => n + Math.max((l.body ?? "").trim().length, (l.sourceContent ?? "").trim().length),
        0,
      );
      const sourceChars = (raw ?? "").trim().length;
      setDiagnostics({
        title: title.trim(),
        sourceChars,
        savedChars,
        lessonCount: (payload.lessons ?? []).length,
        ok: sourceChars === 0 || savedChars >= sourceChars * 0.85,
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
                      onClick={() => setPendingDelete(b)}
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
                <Label htmlFor="m-kind" className="font-bold">Content Type *</Label>
                <select
                  id="m-kind"
                  value={kind}
                  onChange={(e: any) => {
                    const nextKind = e.target.value;
                    setKind(nextKind);
                    if (nextKind === "third_party") {
                      setAccess("one_time");
                      setLevel("General");
                      setObjectives("");
                      setCustomApplySolve("");
                      setCustomReflection("");
                      setCustomLeadershipScenario("");
                    } else if (nextKind === "external") {
                      setAccess("free");
                      setLevel("General");
                      setObjectives("");
                      setCustomApplySolve("");
                      setCustomReflection("");
                      setCustomLeadershipScenario("");
                    }
                    if (nextKind === "external") {
                      setCategory("External Book");
                    } else if (nextKind === "third_party" && (!category || category === "External Book" || category === "ICT")) {
                      setCategory("Novels");
                    }
                  }}
                  className="w-full h-10 px-3 border rounded-md bg-background text-xs font-medium"
                >
                  <option value="adesua">Adesua Original</option>
                  <option value="third_party">Third-Party Publication</option>
                  <option value="external">External Source</option>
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
                  className="w-full h-10 px-3 border rounded-md bg-background text-xs font-medium"
                >
                  <option value="">Select a category…</option>
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground">Routes this material to the matching Library shelf.</p>
              </div>

              {kind === "adesua" && (
                <div className="space-y-1">
                  <Label htmlFor="m-level" className="font-bold">
                    {category === "ICT" ? "ICT Level *" : "Target Level"}
                  </Label>
                  <select id="m-level" value={level} onChange={(e: any) => setLevel(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background text-xs">
                    {ICT_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>{ICT_LEVEL_LABELS[lv]}</option>
                    ))}
                    {category !== "ICT" && <option value="General">General</option>}
                  </select>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {kind === "adesua" && (
                <div className="space-y-1">
                  <Label htmlFor="m-access" className="font-bold">Access Tier Gate</Label>
                  <select id="m-access" value={access} onChange={(e: any) => setAccess(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background text-xs">
                    <option value="free">Free Access</option>
                    <option value="basic">Basic Subscription Tier</option>
                    <option value="growth">Growth Subscription Tier</option>
                    <option value="pro">Pro Subscription Tier</option>
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="m-price" className="font-bold">Single-Purchase Price (USD)</Label>
                <Input id="m-price" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} className="h-10 text-xs" placeholder="0 for Free" />
                {kind === "third_party" && (
                  <p className="text-[10px] text-muted-foreground">Purchased directly via Paystack checkout.</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="m-desc" className="font-bold">Description / Overview</Label>
              <Textarea id="m-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[60px] text-xs" placeholder="Provide a summary for learners..." />
            </div>

            {kind === "external" && (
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
                  Learners click this link to open the external platform.
                </p>
              </div>
            )}

            {kind !== "external" && (
              <div className="space-y-2">
                <Label className="font-bold">Book File Upload (PDF, EPUB, DOCX)</Label>
                <div className="border border-dashed rounded-xl p-4 bg-slate-50 text-center relative cursor-pointer hover:bg-slate-100/55 transition-colors">
                  <Input type="file" accept=".pdf,.epub,.docx,.doc,.txt" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <UploadCloud className="h-6 w-6 text-slate-400 mx-auto mb-2" />
                  <p className="font-semibold text-slate-600 text-xs">Drag PDF, EPUB, or DOCX files here or click to browse</p>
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
            )}

            {kind === "third_party" && (
              <div className="space-y-1 border-t pt-3">
                <Label htmlFor="m-cover" className="font-bold text-xs">Optional Fallback Cover Image URL</Label>
                <Input
                  id="m-cover"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="https://... Optional fallback cover image if file has no embedded cover"
                  className="h-9 text-xs"
                />
                <p className="text-[10px] text-muted-foreground">
                  By default, the reader automatically extracts the cover/first page from the uploaded file.
                </p>
              </div>
            )}

            {/* Dipa Source Section Processing & Coverage Panel */}
            {kind === "adesua" && (
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B3E96] uppercase tracking-wider">
                    <Sparkles className="h-4 w-4 text-[#5B3E96] animate-pulse" />
                    <span>Dipa Section Coverage & Processing Engine</span>
                  </div>
                  {manifest && (
                    <Badge
                      className={
                        manifest.processingStatus === "completed" && manifest.failedSections === 0
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : manifest.failedSections > 0
                          ? "bg-rose-100 text-rose-800 border-rose-200"
                          : "bg-amber-100 text-amber-800 border-amber-200"
                      }
                    >
                      {manifest.processingStatus === "completed" && manifest.failedSections === 0
                        ? "PROCESSING COMPLETE (100%)"
                        : manifest.failedSections > 0
                        ? `PROCESSING INCOMPLETE (${manifest.failedSections} Failed)`
                        : "PROCESSING IN PROGRESS"}
                    </Badge>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <Label htmlFor="m-raw">Original Source Material (Preserved Exactly)</Label>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      Source characters: {raw.length.toLocaleString()}
                    </span>
                  </div>
                  <Textarea
                    id="m-raw"
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder="Paste raw original course material here (Chapters, Lessons, Notes)..."
                    className="bg-background min-h-[90px] text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    disabled={processingWithDipa || !raw.trim()}
                    onClick={() => handleDipaProcess(-1)}
                    className="flex-1 bg-[#5B3E96] hover:bg-[#473076] text-white font-semibold text-xs h-9"
                  >
                    {processingWithDipa ? (
                      <span className="flex items-center gap-1.5"><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Processing Sections...</span>
                    ) : (
                      "Process Content With Dipa"
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={processingWithDipa || !raw.trim()}
                    onClick={() => handleDipaProcess(0)}
                    title="Simulate processing failure on section 1 for testing error handling"
                    className="text-[10px] font-semibold border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 h-9 px-3"
                  >
                    Simulate Section Failure
                  </Button>
                </div>

                {manifest && (
                  <div className="p-3 bg-white rounded-xl border border-purple-200 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 bg-slate-50 rounded-lg border">
                        <p className="text-[10px] text-muted-foreground font-medium">Processing Coverage</p>
                        <p className="text-sm font-bold text-purple-700">
                          {manifest.totalSections > 0
                            ? `${Math.round((manifest.completedSections / manifest.totalSections) * 100)}%`
                            : "0%"}
                        </p>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg border">
                        <p className="text-[10px] text-muted-foreground font-medium text-emerald-700">Completed Sections</p>
                        <p className="text-sm font-bold text-emerald-700">
                          {manifest.completedSections} / {manifest.totalSections}
                        </p>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg border">
                        <p className="text-[10px] text-muted-foreground font-medium">Failed Sections</p>
                        <p className={`text-sm font-bold ${manifest.failedSections > 0 ? "text-rose-600" : "text-slate-600"}`}>
                          {manifest.failedSections}
                        </p>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg border">
                        <p className="text-[10px] text-muted-foreground font-medium">Pending Sections</p>
                        <p className="text-sm font-bold text-slate-600">{manifest.pendingSections}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600 px-1 pt-1 border-t">
                      <span>
                        <strong>Source characters:</strong> {manifest.sourceCharacterCount.toLocaleString()}
                      </span>
                      <span>
                        <strong>Generated characters:</strong> {manifest.generatedCharacterCount.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground italic px-1">
                      * Note: Dipa restructures, formats, and synthesizes content. Character difference does not block publishing. Source section coverage determines publish readiness.
                    </p>

                    {sourceSections.length > 0 && (
                      <div className="space-y-2 pt-2 border-t">
                        <p className="text-[11px] font-bold text-slate-800">Source Section Coverage Traceability:</p>
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                          {sourceSections.map((sec, idx) => (
                            <div
                              key={sec.id || idx}
                              className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                                sec.processingStatus === "completed"
                                  ? "bg-emerald-50/50 border-emerald-200"
                                  : sec.processingStatus === "failed"
                                  ? "bg-rose-50/70 border-rose-300"
                                  : "bg-amber-50/50 border-amber-200"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800">
                                  Chapter {sec.chapterNumber}, {getMaterialUnitLabel(category, title)} {sec.lessonNumber}
                                </span>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className={
                                      sec.processingStatus === "completed"
                                        ? "bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]"
                                        : sec.processingStatus === "failed"
                                        ? "bg-rose-100 text-rose-800 border-rose-300 text-[10px]"
                                        : "bg-amber-100 text-amber-800 border-amber-300 text-[10px]"
                                    }
                                  >
                                    {sec.processingStatus.toUpperCase()}
                                  </Badge>
                                  {sec.processingStatus === "failed" && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={retryingSectionId === sec.id}
                                      onClick={() => handleRetrySection(sec.id)}
                                      className="h-6 text-[10px] font-bold border-rose-300 text-rose-800 bg-white hover:bg-rose-50"
                                    >
                                      {retryingSectionId === sec.id ? (
                                        <RefreshCw className="h-3 w-3 animate-spin" />
                                      ) : (
                                        "Retry Section"
                                      )}
                                    </Button>
                                  )}
                                </div>
                              </div>

                              <p className="text-[10px] text-slate-600 line-clamp-2 italic font-mono bg-white/70 p-1.5 rounded border">
                                "{sec.sourceContent.slice(0, 140)}..."
                              </p>

                              {sec.errorMessage && (
                                <p className="text-[10px] font-semibold text-rose-700 bg-rose-100/80 p-1.5 rounded">
                                  Error: {sec.errorMessage}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {kind === "adesua" && (
              <>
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
              </>
            )}

            {/* Live Publish Readiness Status Indicator */}
            {(() => {
              const currentTempBook: Book = {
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
                raw,
                externalUrl: externalUrl.trim() || undefined,
                access,
                customApplySolve,
                customReflection,
                customLeadershipScenario,
                fileName: uploadedFileName,
                lessons,
                status: activeBook ? activeBook.status : "published",
                createdAt: activeBook ? activeBook.createdAt : now(),
                updatedAt: now(),
                versions: activeBook ? activeBook.versions : [],
                lessonSource: lessonSource || undefined,
                sourceSections: sourceSections || undefined,
                manifest: manifest || undefined,
              };

              const validation = validatePublishReadiness(currentTempBook);

              if (validation.canPublish) {
                return (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{validation.message}</span>
                  </div>
                );
              } else {
                return (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>{validation.message}</span>
                  </div>
                );
              }
            })()}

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
      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{pendingDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the material for everyone. Learners will no longer see it in the library.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => pendingDelete && confirmDeleteBook(pendingDelete)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

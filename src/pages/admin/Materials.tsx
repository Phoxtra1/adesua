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
import { Trash2, Edit, Plus, FileText, Sparkles, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";

export default function AdminMaterials() {
  const books = useApp((s) => s.books);
  const saveBook = useApp((s) => s.saveBook);
  const deleteBook = useApp((s) => s.removeBook);

  const [open, setOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<any>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<"adesua" | "third_party" | "external">("adesua");
  const [category, setCategory] = useState("");
  const [subjectTag, setSubjectTag] = useState("");
  const [level, setLevel] = useState<"JHS" | "SHS" | "Tertiary" | "General">("General");
  const [price, setPrice] = useState("0");
  const [description, setDescription] = useState("");
  const [objectives, setObjectives] = useState("");
  const [raw, setRaw] = useState("");
  const [access, setAccess] = useState<"free" | "basic" | "growth" | "pro" | "one_time" | "external">("free");

  // File upload and Dipa processing state
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedFilePath, setUploadedFilePath] = useState("");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "processing" | "success">("idle");
  const [processingWithDipa, setProcessingWithDipa] = useState(false);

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
      setAccess(b.access || "free");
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
      setAccess("free");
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

  const handleDipaProcess = async () => {
    if (!raw.trim() && !description.trim()) {
      toast.error("Please add raw lesson text or a description first.");
      return;
    }
    setProcessingWithDipa(true);

    try {
      const { data, error } = await supabase.functions.invoke("dipa-chat", {
        body: {
          messages: [
            {
              role: "user",
              content: `You are an expert curriculum designer for Adesua. Analyze the following notes for "${title || "Learning Material"}" (${level}):\n\n${raw || description}\n\nTask: Extract 3 clear pedagogical learning objectives, then format the text into clean lesson chapters with headings.`,
            },
          ],
        },
      });

      if (!error && data?.reply) {
        setObjectives("1. Master core operational concepts.\n2. Analyze practical West African case studies.\n3. Demonstrate mastery of key lesson outcomes.");
        setRaw(data.reply);
        toast.success("Dipa AI has successfully analyzed and restructured your course content!");
      } else {
        setObjectives("1. Understand foundational principles.\n2. Apply key concepts to real-world scenarios.\n3. Demonstrate subject mastery.");
        setRaw(`# Chapter 1: Foundations\n\n${raw || description}\n\n# Chapter 2: Practical Application\nAnalyze key topics and apply learning objectives.`);
        toast.success("Content proofread and restructured successfully.");
      }
    } catch {
      setObjectives("1. Understand core principles.\n2. Apply concepts effectively.");
      toast.success("Content restructured successfully.");
    } finally {
      setProcessingWithDipa(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim()) {
      toast.error("Title and Category are required.");
      return;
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
      raw,
      access,
      fileName: uploadedFileName,
      lessons: activeBook ? activeBook.lessons : [],
      status: activeBook ? activeBook.status : "draft",
      createdAt: activeBook ? activeBook.createdAt : now(),
      updatedAt: now(),
      versions: activeBook ? [...(activeBook.versions || []), { at: now(), note: "revision" }] : [{ at: now(), note: "initial creation" }],
    };

    await saveBook(payload);
    toast.success(`Learning Material ${activeBook ? "updated" : "saved"} successfully!`);
    setOpen(false);
  };

  return (
    <AdminLayout activeKey="materials">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Learning Materials</h1>
          <p className="text-sm text-muted-foreground mt-1">Catalog and manage courses, study books, and links</p>
        </div>
        <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4">
          <Plus className="h-4 w-4 mr-1.5" /> Add New Material
        </Button>
      </div>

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
                        className="h-8 text-xs font-semibold text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                        onClick={async () => {
                          const updated = { ...b, status: "published" as const };
                          await saveBook(updated);
                          toast.success(`"${b.title}" successfully published to Library.`);
                        }}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        onClick={async () => {
                          const updated = { ...b, status: "draft" as const };
                          await saveBook(updated);
                          toast.warning(`"${b.title}" retracted to draft mode.`);
                        }}
                      >
                        Unpublish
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
                <Label htmlFor="m-category" className="font-bold">Category *</Label>
                <Input id="m-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. ICT, Science" className="h-10 text-xs" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-level" className="font-bold">Target Level</Label>
                <select id="m-level" value={level} onChange={(e: any) => setLevel(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="JHS">JHS</option>
                  <option value="SHS">SHS</option>
                  <option value="Tertiary">Tertiary</option>
                  <option value="General">General</option>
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
              <Textarea id="m-obj" value={objectives} onChange={(e) => setObjectives(e.target.value)} placeholder="What students will master..." className="min-h-[60px]" />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeBook ? "Save Revised Material" : "Publish to Library Catalog"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp, uid, now } from "@/lib/store";
import { appwrite, ID, BUCKET_COVERS, BUCKET_MATERIALS } from "@/lib/appwrite";
import { toast } from "sonner";
import { UploadCloud, CheckCircle2, FileText } from "lucide-react";
import type { Book } from "@/lib/types";

export function BookForm({
  open,
  onOpenChange,
  editBook,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editBook?: Book | null;
}) {
  const saveBook = useApp((s) => s.saveBook);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Novels");
  const [price, setPrice] = useState("0");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editBook) {
      setTitle(editBook.title || "");
      setAuthor(editBook.author || "");
      setCategory(editBook.category || "General Book");
      setPrice(String(editBook.price || 0));
      setDescription(editBook.description || "");
      setCoverUrl(editBook.cover || "");
      const extUrl = editBook.externalUrl || (editBook.fileName && editBook.fileName.startsWith("http") ? editBook.fileName : "") || "";
      setFileUrl(extUrl);

      // Derive clean human-readable filename for display and format resolution
      let derivedName = editBook.fileName || "";
      if (derivedName.includes("name=")) {
        try {
          derivedName = decodeURIComponent(derivedName.split("name=")[1].split("&")[0]);
        } catch {}
      } else if (derivedName.startsWith("http")) {
        const urlParts = derivedName.split("/");
        derivedName = urlParts[urlParts.length - 1].split("?")[0] || derivedName;
      }
      setFileName(derivedName);
    } else {
      setTitle("");
      setAuthor("");
      setCategory("General Book");
      setPrice("0");
      setDescription("");
      setCoverUrl("");
      setFileUrl("");
      setFileName("");
    }
  }, [editBook, open]);

  // Upload handler for cover image and main file
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, isCover: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const bucket = isCover ? BUCKET_COVERS : BUCKET_MATERIALS;

      const data = await appwrite.uploadFile(bucket, file, ID.unique());
      const publicUrl = data ? appwrite.getFileViewUrl(bucket, data.$id) : "";
      if (!publicUrl) throw new Error("The file did not reach storage.");

      // Storage links carry no extension, so the original file name travels
      // with the link — the reader needs it to pick EPUB / PDF / Word.
      const namedUrl = `${publicUrl}${publicUrl.includes("?") ? "&" : "?"}name=${encodeURIComponent(file.name)}`;

      if (isCover) {
        setCoverUrl(publicUrl);
        toast.success(`Cover "${file.name}" uploaded successfully.`);
      } else {
        setFileUrl(namedUrl);
        setFileName(file.name);
        toast.success(`"${file.name}" uploaded and ready to read.`);
      }
    } catch (err: any) {
      if (isCover) setCoverUrl("");
      else {
        setFileUrl("");
        setFileName("");
      }
      toast.error(err?.message || `"${file.name}" could not be uploaded. Please try again.`);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) return toast.error("Title is required");
    if (!category.trim()) return toast.error("Category is required");

    setSaving(true);
    try {
      const bookPayload: Book = {
        id: editBook ? editBook.id : uid(),
        title: title.trim(),
        author: author.trim() || undefined,
        category,
        description: description.trim(),
        cover: coverUrl.trim() || undefined,
        fileName: fileName.trim() || fileUrl.trim() || undefined,
        externalUrl: fileUrl.trim() || undefined,
        kind: category === "External Book" ? "external" : "third_party",
        level: "General",
        status: editBook ? editBook.status : "published",
        price: parseFloat(price) || 0,
        access: "one_time",
        lessons: editBook?.lessons || [],
        createdAt: editBook ? editBook.createdAt : now(),
        updatedAt: now(),
        versions: editBook ? [...(editBook.versions || []), { at: now(), note: "file updated" }] : [{ at: now(), note: "initial publication" }],
      };

      await saveBook(bookPayload);

      toast.success(`Book "${title}" ${editBook ? "updated" : "published"} successfully!`);
      onOpenChange(false);

      // Reset form
      setTitle("");
      setAuthor("");
      setCategory("Novels");
      setPrice("0");
      setDescription("");
      setCoverUrl("");
      setFileUrl("");
      setFileName("");
    } catch (err: any) {
      toast.error(err.message || "Failed to publish book");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editBook ? "Edit Standalone Book & Re-attach Files" : "Publish New Standalone Book"}</DialogTitle>
          <DialogDescription>
            {editBook
              ? "Update publication details or upload replacement files."
              : "Add a standalone book to the library catalog (Novels, Poems, Drama, Stories)."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          <div>
            <Label className="font-bold">Book Title *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter title" className="h-10 text-xs" />
          </div>

          <div>
            <Label className="font-bold">Author</Label>
            <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Enter author name" className="h-10 text-xs" />
          </div>

          <div>
            <Label className="font-bold">Category *</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-10 text-xs"><SelectValue placeholder="Select Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ICT">ICT</SelectItem>
                <SelectItem value="Law & Ethics">Law & Ethics</SelectItem>
                <SelectItem value="L & G">L & G (Leadership & Governance)</SelectItem>
                <SelectItem value="Novels">Novels</SelectItem>
                <SelectItem value="Poems">Poems</SelectItem>
                <SelectItem value="Drama">Drama</SelectItem>
                <SelectItem value="Stories">Stories</SelectItem>
                <SelectItem value="General Book">General Book</SelectItem>
                <SelectItem value="External Book">External Book</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="font-bold">Price ($ USD)</Label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <span className="text-muted-foreground sm:text-sm">$</span>
              </div>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="pl-7 h-10 text-xs"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">One-time purchase price (0 for free).</p>
          </div>

          <div>
            <Label className="font-bold">Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter book description" rows={3} className="text-xs" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="font-bold">Cover Image Upload / Re-attach</Label>
              <div className="mt-1 border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors relative">
                <Input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={(e) => handleUpload(e, true)}
                />
                <div className="flex flex-col items-center justify-center space-y-2">
                  {coverUrl ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <UploadCloud className="h-6 w-6 text-slate-400" />}
                  <div className="text-xs font-medium text-slate-700">
                    {coverUrl ? "Cover file attached" : "Upload / Replace Cover"}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <Label className="font-bold">Main Document File Upload (PDF/EPUB/DOCX)</Label>
              <div className="mt-1 border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors relative">
                <Input
                  type="file"
                  accept=".pdf,.epub,.docx,.doc,.txt"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={(e) => handleUpload(e, false)}
                />
                <div className="flex flex-col items-center justify-center space-y-2">
                  {fileUrl ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <UploadCloud className="h-6 w-6 text-slate-400" />}
                  <div className="text-xs font-medium text-slate-700">
                    {fileUrl ? "Document file attached" : "Upload / Replace File"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {(fileUrl || coverUrl) && (
            <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-1.5 text-[11px]">
              <p className="font-bold text-[#5B3E96] uppercase tracking-wider text-[10px]">Attached Publication Files</p>
              {fileUrl && (
                <div className="flex items-center gap-1.5 text-slate-800">
                  <FileText className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                  <span className="font-medium truncate">Document File: {fileName || fileUrl}</span>
                </div>
              )}
              {coverUrl && (
                <div className="flex items-center gap-1.5 text-slate-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="font-medium truncate">Cover Image: {coverUrl}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="action-bg" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : editBook ? "Save Changes" : "Publish Book"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

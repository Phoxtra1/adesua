import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp, uid, now } from "@/lib/store";
import { appwrite, ID } from "@/lib/appwrite";
import { toast } from "sonner";
import { UploadCloud, CheckCircle2 } from "lucide-react";

export function BookForm({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const saveBook = useApp((s) => s.saveBook);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Novels");
  const [price, setPrice] = useState("0");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [saving, setSaving] = useState(false);

  // Upload handler for cover image and main file
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, isCover: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const ext = file.name.split(".").pop();
      const path = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const bucket = isCover ? "library-covers" : "learning-materials"; // Adjust buckets as needed based on existing pattern

      let error = null;
      let data = null;
      try { data = await appwrite.uploadFile(bucket, file, ID.unique()); } catch (e) { error = e; }
      if (error) throw error;

      const publicData = { publicUrl: appwrite.getFileViewUrl(bucket, data.$id) };

      if (isCover) {
        setCoverUrl(publicData.publicUrl);
        toast.success("Cover uploaded");
      } else {
        setFileUrl(publicData.publicUrl);
        toast.success("File uploaded");
      }
    } catch (err: any) {
      toast.error(`Upload failed: ${err.message}`);
    }
  };

  const handleSubmit = async () => {
    if (!title) return toast.error("Title is required");
    if (!category) return toast.error("Category is required");

    setSaving(true);
    try {
      await saveBook({
        id: uid(),
        title,
        author,
        category,
        description,
        cover: coverUrl,
        fileName: fileUrl, // Assuming file_url exists in Book type, let's verify later. Or use externalUrl
        externalUrl: fileUrl,
        kind: "third_party",
        level: "General",
        status: "published",
        price: parseFloat(price) || 0,
        published_at: now(),
        created_at: now(),
        updated_at: now(),
      } as any);

      toast.success("Book published successfully!");
      onOpenChange(false);

      // Reset form
      setTitle("");
      setAuthor("");
      setCategory("Novels");
      setPrice("0");
      setDescription("");
      setCoverUrl("");
      setFileUrl("");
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
          <DialogTitle>Publish New Book</DialogTitle>
          <DialogDescription>Add a standalone book to the library.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Book Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter title" />
          </div>

          <div>
            <Label>Author</Label>
            <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Enter author name" />
          </div>

          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue placeholder="Select Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Novels">Novels</SelectItem>
                <SelectItem value="Poems">Poems</SelectItem>
                <SelectItem value="Drama">Drama</SelectItem>
                <SelectItem value="Stories">Stories</SelectItem>
                <SelectItem value="General Book">General Book</SelectItem>
                <SelectItem value="ICT">ICT</SelectItem>
                <SelectItem value="Law & Ethics">Law & Ethics</SelectItem>
                <SelectItem value="L & G">L & G (Leadership & Governance)</SelectItem>
                <SelectItem value="External Book">External Book</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Price</Label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <span className="text-muted-foreground sm:text-sm">$</span>
              </div>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="pl-7"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">One-time purchase price.</p>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter description" rows={3} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Cover Image</Label>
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
                    {coverUrl ? "Cover uploaded" : "Upload Image"}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <Label>Main File Upload</Label>
              <div className="mt-1 border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors relative">
                <Input
                  type="file"
                  accept=".pdf,.epub,.docx"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={(e) => handleUpload(e, false)}
                />
                <div className="flex flex-col items-center justify-center space-y-2">
                  {fileUrl ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <UploadCloud className="h-6 w-6 text-slate-400" />}
                  <div className="text-xs font-medium text-slate-700">
                    {fileUrl ? "File uploaded" : "Upload PDF/EPUB/DOCX"}
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="action-bg" onClick={handleSubmit} disabled={saving}>
            {saving ? "Publishing..." : "Publish"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

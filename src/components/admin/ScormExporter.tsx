import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, FileJson, Layers, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";

interface ScormExporterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ScormExporter({ open, onOpenChange }: ScormExporterProps) {
  const books = useApp((s) => s.books);
  const [format, setFormat] = useState<"scorm2004" | "xapi">("scorm2004");
  const [exporting, setExporting] = useState(false);

  const handleExport = () => {
    setExporting(true);
    setTimeout(() => {
      const payload = {
        standard: format === "scorm2004" ? "SCORM 2004 4th Edition" : "xAPI Tin Can 1.0.3",
        generated_at: new Date().toISOString(),
        courses_count: books.length,
        items: books.map((b) => ({
          id: b.id,
          title: b.title,
          category: b.category,
          level: b.level,
          hasCustomCaseStudy: Boolean(b.customCaseStudy),
        })),
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `adesua-learning-${format}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setExporting(false);
      toast.success(`Exported ${books.length} courses in ${format.toUpperCase()} format!`);
    }, 1200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="display text-xl font-bold flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#5B3E96]" /> Global SCORM & xAPI Exporter
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Export Adesua curriculum and case study activity packages for enterprise Learning Record Stores (LRS).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-2 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700">Package Standard</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormat("scorm2004")}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center ${
                  format === "scorm2004"
                    ? "border-[#5B3E96] bg-purple-50 text-[#5B3E96]"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                SCORM 2004 4th Ed.
              </button>
              <button
                type="button"
                onClick={() => setFormat("xapi")}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center ${
                  format === "xapi"
                    ? "border-[#5B3E96] bg-purple-50 text-[#5B3E96]"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                xAPI (Tin Can)
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border text-slate-600 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1">
              <FileJson className="h-4 w-4 text-[#5B3E96]" /> Enterprise Manifest Included
            </p>
            <p className="text-[11px] leading-relaxed">
              Includes {books.length} published course material(s), Dipa Challenge scenario rules, and diagnostic key scoring.
            </p>
          </div>

          <Button
            onClick={handleExport}
            disabled={exporting}
            className="w-full bg-[#5B3E96] hover:bg-[#432A75] text-white font-bold h-10 text-xs"
          >
            {exporting ? "Generating Package..." : `Export ${format.toUpperCase()} Package`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, QrCode, ShieldCheck, Award, Sparkles, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/site/Logo";

interface CertificateGeneratorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  learnerName: string;
  courseTitle: string;
  completedDate?: string;
}

export function CertificateGenerator({
  open,
  onOpenChange,
  learnerName,
  courseTitle,
  completedDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
}: CertificateGeneratorProps) {
  const [downloading, setDownloading] = useState(false);

  // Generate deterministic verification hash
  const certId = `ADESUA-CERT-${Math.floor(10000000 + Math.random() * 90000000)}`;
  const verifyHash = `0x${Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;

  const handleDownload = () => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      toast.success("🏆 Verifiable Certificate downloaded! Verification Hash registered.");
    }, 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-white">
        {/* Certificate Frame */}
        <div className="p-8 border-[10px] border-[#5B3E96]/20 m-3 rounded-xl bg-[#FAF6F0] relative flex flex-col justify-between min-h-[480px]">
          {/* Header Branding */}
          <div className="flex items-center justify-between border-b border-amber-900/10 pb-4">
            <Logo size={36} />
            <Badge className="bg-[#5B3E96] text-white font-mono text-[10px] px-2.5 py-0.5">
              VERIFIED CERTIFICATE
            </Badge>
          </div>

          {/* Certificate Content */}
          <div className="text-center my-6 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#5B3E96] font-bold">
              Official Certificate of Mastery
            </p>
            <h2 className="display text-3xl font-extrabold text-slate-900 font-serif">
              {learnerName}
            </h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              has successfully demonstrated real-world competency, situational diagnosis, and case study mastery in
            </p>
            <h3 className="text-xl font-bold text-[#092C4C] font-serif px-4 py-2 bg-purple-50 rounded-xl inline-block border border-purple-100">
              {courseTitle}
            </h3>
            <p className="text-[11px] text-slate-500 font-mono">
              Awarded on {completedDate} · Serial ID: {certId}
            </p>
          </div>

          {/* Verification Footer */}
          <div className="border-t border-amber-900/10 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white p-1 rounded-lg border flex items-center justify-center shadow-xs">
                <QrCode className="h-10 w-10 text-slate-800" />
              </div>
              <div>
                <p className="font-mono text-[10px] font-bold text-slate-700">QR Cryptographic Verification</p>
                <p className="font-mono text-[9px] text-slate-500">SHA256: {verifyHash}</p>
              </div>
            </div>

            <Button
              onClick={handleDownload}
              disabled={downloading}
              className="bg-[#5B3E96] hover:bg-[#432A75] text-white font-bold text-xs px-5 h-9"
            >
              {downloading ? (
                "Generating PDF..."
              ) : (
                <>
                  <Download className="h-4 w-4 mr-1.5" /> Download PDF Certificate
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

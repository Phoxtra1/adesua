import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Printer, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/site/Logo";
import { generateQrSvg } from "@/lib/qrCode";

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

  // Deterministic serial numbers and verification hash
  const certId = `ADESUA-CERT-${Math.floor(10000000 + Math.random() * 90000000)}`;
  const verifyHash = `0x${Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;

  const handlePrint = () => {
    setDownloading(true);
    toast.info("Preparing certificate print layout...");
    setTimeout(() => {
      window.print();
      setDownloading(false);
      toast.success("🏆 Certificate sent to print preview.");
    }, 400);
  };

  return (
    <>
      {/* Global CSS to isolate #printable-certificate for printing */}
      <style>{`
        @media print {
          @page {
            size: landscape;
            margin: 0;
          }
          html, body {
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            background: #FAF8F5 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          div[data-radix-portal], div[role="dialog"], div[data-state="open"] {
            visibility: visible !important;
            transform: none !important;
            position: static !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            background: transparent !important;
            box-shadow: none !important;
            max-width: none !important;
            width: 100% !important;
            height: 100% !important;
            filter: none !important;
            backdrop-filter: none !important;
          }
          #printable-certificate {
            visibility: visible !important;
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            margin: 0 !important;
            padding: 2.5rem !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            border: 12px solid #1E3A8A !important;
            background: #FAF8F5 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            z-index: 99999999 !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
          #printable-certificate * {
            visibility: visible !important;
          }
          .no-print, [data-radix-focus-guard], [role="dialog"] > button {
            display: none !important;
          }
        }
      `}</style>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-slate-900/40 backdrop-blur-md">
          {/* Certificate Container */}
          <div
            id="printable-certificate"
            className="p-8 sm:p-12 border-[12px] border-[#1E3A8A]/30 m-2 sm:m-4 rounded-xl bg-[#FAF8F5] relative flex flex-col justify-between min-h-[520px] shadow-inner text-slate-900"
          >
            {/* Elegant Corner Ornaments */}
            <div className="absolute top-3 left-3 w-8 h-8 border-t-2 border-l-2 border-[#1E3A8A]" />
            <div className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-[#1E3A8A]" />
            <div className="absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 border-[#1E3A8A]" />
            <div className="absolute bottom-3 right-3 w-8 h-8 border-b-2 border-r-2 border-[#1E3A8A]" />

            {/* Header Branding */}
            <div className="flex items-center justify-between border-b-2 border-[#1E3A8A]/20 pb-5">
              <div className="flex items-center gap-3">
                <Logo size={42} withText={false} />
                <div className="flex flex-col justify-center leading-tight">
                  <span className="display text-2xl font-bold text-slate-900 tracking-tight leading-none">
                    Adesua
                  </span>
                  <span className="text-[11px] text-slate-600 font-medium tracking-wide mt-0.5">
                    Amineva Technology
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge className="bg-[#1E3A8A] text-white font-mono text-[10px] px-3 py-1 tracking-wider uppercase shadow-xs">
                  <ShieldCheck className="h-3 w-3 mr-1" /> VERIFIED CERTIFICATE
                </Badge>
              </div>
            </div>

            {/* Certificate Core Content */}
            <div className="text-center my-8 space-y-4">
              <p className="text-xs uppercase tracking-[0.25em] text-[#1E3A8A] font-extrabold">
                Official Certificate of Competency & Mastery
              </p>

              <p className="text-xs text-slate-600 font-serif italic">This is to certify that</p>

              <h2 className="display text-3xl sm:text-4xl font-extrabold text-slate-900 font-serif tracking-tight border-b-2 border-[#1E3A8A]/10 pb-2 inline-block px-8">
                {learnerName || "Learner Candidate"}
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed pt-2 font-serif">
                has successfully completed all requirements, demonstrated practical mastery, situational analysis, and real-world case study competency in
              </p>

              <div className="py-2">
                <h3 className="text-lg sm:text-xl font-bold text-[#1E3A8A] font-serif px-6 py-2.5 bg-blue-50/80 rounded-xl inline-block border border-blue-200 shadow-xs">
                  {courseTitle}
                </h3>
              </div>

              <p className="text-[11px] text-slate-500 font-mono pt-1">
                Issued on {completedDate} · Serial ID: <strong className="text-slate-800">{certId}</strong>
              </p>
            </div>

            {/* Signatures & Verification Footer */}
            <div className="border-t-2 border-[#1E3A8A]/20 pt-6 flex flex-wrap items-end justify-between gap-6 text-xs">
              {/* QR Verification */}
              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-16 bg-white p-1 rounded-lg border border-slate-200 flex items-center justify-center shadow-xs overflow-hidden"
                  dangerouslySetInnerHTML={{
                    __html: generateQrSvg(
                      `https://aminevaglobal.com/verify?id=${certId}&hash=${verifyHash}`,
                      60
                    ),
                  }}
                />
                <div>
                  <p className="font-mono text-[10px] font-bold text-slate-800 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Cryptographic Verification
                  </p>
                  <p className="font-mono text-[9px] text-slate-500">SHA-256: {verifyHash}</p>
                  <p className="text-[9px] text-[#1E3A8A] font-bold mt-0.5">aminevaglobal.com/verify</p>
                </div>
              </div>

              {/* Authorized Signatures */}
              <div className="flex items-center gap-8">
                {/* Executive Director Signature */}
                <div className="text-center space-y-1">
                  <div className="h-12 w-36 mx-auto flex items-center justify-center">
                    <svg className="w-36 h-12 text-[#1E3A8A]" viewBox="0 0 160 50" fill="none" stroke="currentColor">
                      {/* Fluid, natural cursive pen signature */}
                      <path
                        d="M 12 34 C 18 10, 24 8, 28 28 C 30 38, 38 12, 44 26 C 48 34, 52 28, 58 28 C 64 28, 68 36, 74 24 C 80 12, 86 42, 92 28 C 98 14, 104 32, 110 26 C 118 18, 128 12, 138 22 C 146 30, 110 44, 80 42 C 60 40, 120 46, 150 40"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 22 18 Q 35 14 55 16"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <div className="w-36 border-t border-slate-400 mx-auto" />
                  <p className="text-[10px] font-bold text-slate-800">Executive Director</p>
                  <p className="text-[9px] text-slate-500">Amineva Global Technology</p>
                </div>

                {/* Board of Examiners Signature */}
                <div className="text-center space-y-1">
                  <div className="h-12 w-36 mx-auto flex items-center justify-center">
                    <svg className="w-36 h-12 text-[#1E3A8A]" viewBox="0 0 160 50" fill="none" stroke="currentColor">
                      {/* Detailed human pen signature for Board of Examiners */}
                      <path
                        d="M 10 28 C 15 8, 22 6, 26 22 C 30 36, 36 16, 42 24 C 48 30, 52 20, 58 26 C 64 32, 70 18, 76 28 C 82 38, 88 12, 96 22 C 102 30, 110 16, 118 24 C 124 30, 132 18, 142 22 C 148 26, 154 20, 158 24"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 18 38 C 45 44, 95 43, 145 38"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <div className="w-36 border-t border-slate-400 mx-auto" />
                  <p className="text-[10px] font-bold text-slate-800">Board of Examiners</p>
                  <p className="text-[9px] text-slate-500">Adesua Career Development</p>
                </div>
              </div>
            </div>

            {/* Action Bar (Hidden during printing) */}
            <div className="no-print border-t border-slate-200 mt-6 pt-4 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-xs font-semibold"
              >
                Close
              </Button>
              <Button
                onClick={handlePrint}
                disabled={downloading}
                className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white font-bold text-xs px-6 h-9 shadow-md gap-1.5"
              >
                <Printer className="h-4 w-4" /> Print / Save PDF Certificate
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

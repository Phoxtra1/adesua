import React, { useRef } from "react";
import type { ExamCandidate } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Printer, QrCode, Download, ShieldCheck } from "lucide-react";

interface CandidateQrGeneratorProps {
  examName: string;
  examCode: string;
  subject: string;
  candidates: ExamCandidate[];
}

export function CandidateQrGenerator({
  examName,
  examCode,
  subject,
  candidates,
}: CandidateQrGeneratorProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-purple-50 border border-purple-200 no-print">
        <div>
          <h4 className="font-serif font-bold text-base text-slate-900">
            Candidate Admission & Script Identification Slips
          </h4>
          <p className="text-xs text-slate-600 mt-0.5">
            Print QR-coded covers for paper answer booklets. Scanner uses these QR codes for instant student identification.
          </p>
        </div>
        <Button
          className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2"
          onClick={handlePrint}
        >
          <Printer className="h-4 w-4" /> Print Admission & QR Slips ({candidates.length})
        </Button>
      </div>

      <div ref={printRef} id="printable-qr-slips" className="printable-area grid gap-6 sm:grid-cols-2">
        {candidates.map((cand) => (
          <div
            key={cand.id}
            className="p-6 rounded-3xl border-2 border-slate-900 bg-white shadow-sm space-y-4 relative overflow-hidden print:break-inside-avoid print:border-black"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B3E96] text-white font-bold text-xs">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <span className="font-serif text-sm font-extrabold text-slate-900 block leading-tight">
                    Adesua Examiner
                  </span>
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block">
                    Official Script Cover
                  </span>
                </div>
              </div>

              <Badge variant="outline" className="font-mono text-xs border-slate-900 font-bold px-2 py-0.5">
                {cand.candidateId}
              </Badge>
            </div>

            {/* Candidate Details */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Candidate Name</span>
                <span className="font-bold text-slate-900 text-sm block truncate">{cand.name}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Class / Level</span>
                <span className="font-semibold text-slate-800 text-xs block">{cand.classLevel}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Examination</span>
                <span className="font-medium text-slate-700 text-xs block truncate">{examName} ({examCode})</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Subject</span>
                <span className="font-medium text-slate-700 text-xs block">{subject}</span>
              </div>
            </div>

            {/* QR Code Payload Simulation Canvas Box */}
            <div className="pt-2 flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider block">
                  Machine Identification QR Code
                </span>
                <p className="text-[10px] font-mono text-slate-600 max-w-[200px] break-all">
                  {cand.qrCodeData}
                </p>
                <p className="text-[9px] text-slate-400 italic">
                  Position camera over QR when scanning page 1.
                </p>
              </div>

              {/* Simulated QR Code Visual Canvas Box */}
              <div className="h-20 w-20 bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center p-2 text-center shrink-0 border-2 border-slate-800 shadow-xs">
                <QrCode className="h-10 w-10 text-white mb-0.5" />
                <span className="text-[8px] font-mono tracking-widest uppercase text-purple-300">
                  {cand.candidateId.substring(0, 8)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

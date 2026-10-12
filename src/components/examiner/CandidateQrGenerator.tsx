import React, { useEffect, useState, useRef } from "react";
import type { ExamCandidate, ExamQuestion } from "@/lib/types";
import type { Examination, ExaminationPaperConfig } from "@/lib/examinerStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Printer, QrCode, ShieldCheck, Image as ImageIcon, Sliders, FileText, CheckSquare, Layers } from "lucide-react";

interface CandidateQrGeneratorProps {
  examName: string;
  examCode: string;
  subject: string;
  candidates: ExamCandidate[];
  examination?: Examination;
  paperConfig?: ExaminationPaperConfig;
  onUpdatePaperConfig?: (config: ExaminationPaperConfig) => Promise<void> | void;
}

export function CandidateQrGenerator({
  examName,
  examCode,
  subject,
  candidates,
  examination,
  paperConfig,
  onUpdatePaperConfig,
}: CandidateQrGeneratorProps) {
  const printRef = useRef<HTMLDivElement>(null);

  // Mode: "paper" (Full Question Paper) vs "slips" (QR Cover Slips Only)
  const [viewMode, setViewMode] = useState<"paper" | "slips">("paper");
  const [showCustomizer, setShowCustomizer] = useState<boolean>(false);
  const [configSaving, setConfigSaving] = useState(false);
  const [configSaveError, setConfigSaveError] = useState<string | null>(null);

  // Paper Customization Form States
  const [schoolName, setSchoolName] = useState<string>(
    paperConfig?.schoolName || localStorage.getItem("adesua_examiner_school_name") || "Adesua Academy"
  );
  const [logoUrl, setLogoUrl] = useState<string>(
    paperConfig?.schoolLogoUrl || ""
  );
  const [customTitle, setCustomTitle] = useState<string>(
    paperConfig?.examTitle || examName
  );
  const [academicYear, setAcademicYear] = useState<string>(
    paperConfig?.academicYear || examination?.academicYear || "2025/2026"
  );
  const [termSemester, setTermSemester] = useState<string>(
    paperConfig?.termSemester || examination?.termSemester || "Term 2"
  );
  const [levelClass, setLevelClass] = useState<string>(
    paperConfig?.levelClass || examination?.levelClass || "SHS 3"
  );
  const [examType, setExamType] = useState<string>(
    paperConfig?.examType || examination?.examType || "Mock Examination"
  );
  const [examDate, setExamDate] = useState<string>(
    paperConfig?.examDate || examination?.examDate || new Date().toISOString().split("T")[0]
  );
  const [includeCoverPage, setIncludeCoverPage] = useState<boolean>(
    paperConfig?.includeCoverPage ?? true
  );
  const [headerText, setHeaderText] = useState<string>(
    paperConfig?.headerText || `${schoolName} — ${customTitle}`
  );
  const [footerText, setFooterText] = useState<string>(
    paperConfig?.footerText && paperConfig.footerText !== "Confidential — Adesua Examiner Paper" ? paperConfig.footerText : "© 2026 Adesua. Powered by Amineva Global. All rights reserved."
  );
  const [includePageNumbers, setIncludePageNumbers] = useState<boolean>(
    paperConfig?.includePageNumbers ?? true
  );
  const [generalInstructions, setGeneralInstructions] = useState<string>(
    paperConfig?.instructions?.join("\n") ||
      "1. Answer all questions in Section A.\n2. Answer all questions in Section B in the spaces provided.\n3. Write your Index Number clearly in the space provided on the cover."
  );
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSaveError, setConfigSaveError] = useState<string | null>(null);

  // Rehydrate the customizer whenever the active exam or its saved config changes.
  useEffect(() => {
    setSchoolName(paperConfig?.schoolName || localStorage.getItem("adesua_examiner_school_name") || "Adesua Academy");
    setLogoUrl(paperConfig?.schoolLogoUrl || localStorage.getItem("adesua_examiner_school_logo") || "");
    setCustomTitle(paperConfig?.examTitle || examName);
    setAcademicYear(paperConfig?.academicYear || examination?.academicYear || "2025/2026");
    setTermSemester(paperConfig?.termSemester || examination?.termSemester || "Term 2");
    setLevelClass(paperConfig?.levelClass || examination?.levelClass || "SHS 3");
    setExamType(paperConfig?.examType || examination?.examType || "Mock Examination");
    setExamDate(paperConfig?.examDate || examination?.examDate || new Date().toISOString().split("T")[0]);
    setIncludeCoverPage(paperConfig?.includeCoverPage ?? true);
    setHeaderText(paperConfig?.headerText || `${paperConfig?.schoolName || "Adesua Academy"} — ${paperConfig?.examTitle || examName}`);
    setFooterText(paperConfig?.footerText || "Confidential — Adesua");
    setIncludePageNumbers(paperConfig?.includePageNumbers ?? true);
    setGeneralInstructions(paperConfig?.instructions?.join("\n") ||
      "1. Answer all questions in Section A.\n2. Answer all questions in Section B in the spaces provided.\n3. Write your Index Number clearly in the space provided on the cover.");
    setConfigSaveError(null);
  }, [examination?.id, examName, paperConfig]);

  useEffect(() => {
    setSchoolName(paperConfig?.schoolName || localStorage.getItem("adesua_examiner_school_name") || "Adesua Academy");
    setLogoUrl(paperConfig?.schoolLogoUrl || "");
    setCustomTitle(paperConfig?.examTitle || examName);
    setAcademicYear(paperConfig?.academicYear || examination?.academicYear || "2025/2026");
    setTermSemester(paperConfig?.termSemester || examination?.termSemester || "Term 2");
    setLevelClass(paperConfig?.levelClass || examination?.levelClass || "SHS 3");
    setExamType(paperConfig?.examType || examination?.examType || "Mock Examination");
    setExamDate(paperConfig?.examDate || examination?.examDate || new Date().toISOString().split("T")[0]);
    setIncludeCoverPage(paperConfig?.includeCoverPage ?? true);
    setHeaderText(paperConfig?.headerText || `${paperConfig?.schoolName || localStorage.getItem("adesua_examiner_school_name") || "Adesua Academy"} — ${paperConfig?.examTitle || examName}`);
    setFooterText(paperConfig?.footerText && paperConfig.footerText !== "Confidential — Adesua Examiner Paper" ? paperConfig.footerText : "© 2026 Adesua. Powered by Amineva Global. All rights reserved.");
    setIncludePageNumbers(paperConfig?.includePageNumbers ?? true);
    setGeneralInstructions(
      paperConfig?.instructions?.join("\n") ||
      "1. Answer all questions in Section A.\n2. Answer all questions in Section B in the spaces provided.\n3. Write your Index Number clearly in the space provided on the cover."
    );
  }, [
    examination?.id,
    examination?.academicYear,
    examination?.termSemester,
    examination?.levelClass,
    examination?.examType,
    examination?.examDate,
    paperConfig,
    examName,
  ]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setConfigSaveError("Choose an image file for the school logo.");
      return;
    }

    // Store a small compressed image in the examination record instead of a
    // large data URL in localStorage, which can fail silently due to quota limits.
    const reader = new FileReader();
    reader.onerror = () => setConfigSaveError("The selected logo could not be read.");
    reader.onload = (evt) => {
      const image = new Image();
      image.onerror = () => setConfigSaveError("The selected logo is not a supported image.");
      image.onload = () => {
        const maxDimension = 360;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          setConfigSaveError("The logo could not be prepared for saving.");
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.78);
        if (compressed.length > 700_000) {
          setConfigSaveError("This logo is still too large after compression. Choose a smaller image.");
          return;
        }
        setLogoUrl(compressed);
        setConfigSaveError(null);
      };
      image.src = evt.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveConfig = async () => {
    const newConfig: ExaminationPaperConfig = {
      schoolLogoUrl: logoUrl,
      schoolName,
      examTitle: customTitle,
      academicYear,
      termSemester,
      subject,
      levelClass,
      examType: examType as any,
      examDate,
      includeCoverPage,
      headerText,
      footerText,
      includePageNumbers,
      instructions: generalInstructions.split("\n").filter((l) => l.trim().length > 0),
    };

    setSavingConfig(true);
    setConfigSaveError(null);
    try {
      await onUpdatePaperConfig?.(newConfig);
      setSchoolName(newConfig.schoolName || "");
      setLogoUrl(newConfig.schoolLogoUrl || "");
      try { localStorage.setItem("adesua_examiner_school_name", newConfig.schoolName || ""); } catch {}
      setShowCustomizer(false);
    } catch (error) {
      setConfigSaveError(error instanceof Error ? error.message : "Paper customization could not be saved.");
    } finally {
      setSavingConfig(false);
    }
  };

  const questions = examination?.questions || [];
  const objectiveQuestions = questions.filter((q) => q.type === "objective");
  const theoryQuestions = questions.filter((q) => q.type !== "objective");
  const objectiveQuestionInstructions = Array.from(new Set(objectiveQuestions.map((q) => q.sectionInstructions?.trim()).filter((instruction): instruction is string => Boolean(instruction))));
  const theoryQuestionInstructions = Array.from(new Set(theoryQuestions.map((q) => q.sectionInstructions?.trim()).filter((instruction): instruction is string => Boolean(instruction))));

  const displayCandidates = candidates.length > 0 ? candidates : [
    {
      id: "CAND-SAMPLE",
      examId: examination?.id || "EXAM-1",
      candidateId: "AD26-0001",
      indexNumber: "IND-2026-0001",
      name: "Kwame Mensah",
      classLevel: levelClass,
      seatNumber: "A-01",
      qrCodeData: `EXAM:${examination?.id || "EXAM-1"}|CAND:AD26-0001|IND:IND-2026-0001`,
    },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Action & Mode Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-purple-50 border border-purple-200 no-print">
        <div className="flex items-center gap-3">
          <div className="flex rounded-xl bg-white p-1 border border-purple-200">
            <button
              onClick={() => setViewMode("paper")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "paper" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileText className="h-3.5 w-3.5 inline mr-1" /> Candidate Question Paper
            </button>
            <button
              onClick={() => setViewMode("slips")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "slips" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <QrCode className="h-3.5 w-3.5 inline mr-1" /> QR Slips Only
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCustomizer(!showCustomizer)}
            className="text-xs font-bold border-purple-300 text-purple-900 hover:bg-purple-100"
          >
            <Sliders className="h-3.5 w-3.5 mr-1 text-[#5B3E96]" /> Customize Appearance
          </Button>
        </div>

        <Button
          className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2"
          onClick={handlePrint}
        >
          <Printer className="h-4 w-4" /> Export & Print Paper ({displayCandidates.length} Student Papers)
        </Button>
      </div>

      {/* Optional Paper Customizer Workspace Panel */}
      {showCustomizer && (
        <div className="p-5 rounded-3xl bg-white border border-purple-200 shadow-sm space-y-4 no-print text-xs">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-serif font-bold text-sm text-slate-900 flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#5B3E96]" /> Optional Paper Appearance Customization
            </h4>
            <span className="text-[10px] text-slate-500">
              Customize headers, branding, cover page & instructions. Uncustomized papers use school default layout.
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="font-bold">School Name</Label>
              <Input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="h-8 text-xs" />
            </div>

            <div className="space-y-1">
              <Label className="font-bold">Exam Title</Label>
              <Input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} className="h-8 text-xs" />
            </div>

            <div className="space-y-1">
              <Label className="font-bold">Upload School Logo</Label>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer flex-1">
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  <span className="inline-flex items-center justify-center w-full h-8 px-3 border rounded-md font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700">
                    <ImageIcon className="h-3.5 w-3.5 mr-1.5 text-[#5B3E96]" /> Choose Logo Image
                  </span>
                </label>
                {logoUrl && (
                  <img src={logoUrl} alt="Logo" className="h-8 w-8 object-contain rounded border p-0.5" />
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="font-bold">Academic Year & Term</Label>
              <div className="flex gap-1.5">
                <Input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="h-8 text-xs" />
                <Input value={termSemester} onChange={(e) => setTermSemester(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="font-bold">Class Level & Exam Type</Label>
              <div className="flex gap-1.5">
                <Input value={levelClass} onChange={(e) => setLevelClass(e.target.value)} className="h-8 text-xs" />
                <Input value={examType} onChange={(e) => setExamType(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="font-bold">Exam Date</Label>
              <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="h-8 text-xs" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="font-bold">Separate Cover Page</Label>
                <Switch checked={includeCoverPage} onCheckedChange={setIncludeCoverPage} />
              </div>
              <p className="text-[10px] text-slate-500">
                When enabled, generates an official cover page with candidate index details and general instructions.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="font-bold">Include Page Numbering</Label>
                <Switch checked={includePageNumbers} onCheckedChange={setIncludePageNumbers} />
              </div>
              <p className="text-[10px] text-slate-500">Adds automatic page numbering to paper footers.</p>
            </div>
          </div>

          <div className="space-y-1 pt-1">
            <Label className="font-bold">Examination General Instructions (One per line)</Label>
            <Textarea
              rows={3}
              value={generalInstructions}
              onChange={(e) => setGeneralInstructions(e.target.value)}
              className="text-xs"
            />
          </div>

          {configSaveError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{configSaveError}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <Button size="sm" variant="outline" disabled={configSaving} onClick={() => setShowCustomizer(false)}>
              Cancel
            </Button>
            <div className="space-y-1 text-right">
              {configSaveError && <p className="text-[11px] text-rose-600">{configSaveError}</p>}
              <Button size="sm" onClick={handleSaveConfig} disabled={savingConfig} className="bg-[#5B3E96] text-white font-bold">
                {savingConfig ? "Saving…" : "Save Paper Customization"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Area Container */}
      <div ref={printRef} id="printable-papers" className="printable-area space-y-12">
        {viewMode === "slips" ? (
          /* SLIPS ONLY VIEW MODE */
          <div className="grid gap-6 sm:grid-cols-2">
            {displayCandidates.map((cand) => (
              <div
                key={cand.id}
                className="p-6 rounded-3xl border-2 border-slate-900 bg-white shadow-sm space-y-4 relative overflow-hidden print:break-inside-avoid print:border-black"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo" className="h-8 w-8 object-contain" />
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B3E96] text-white font-bold text-xs">
                        <ShieldCheck className="h-4 w-4" />
                      </div>
                    )}
                    <div>
                      <span className="font-serif text-sm font-extrabold text-slate-900 block leading-tight">
                        {schoolName}
                      </span>
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block">
                        Official Script Identity Slip
                      </span>
                    </div>
                  </div>

                  <Badge variant="outline" className="font-mono text-xs border-slate-900 font-bold px-2 py-0.5">
                    Index: {cand.indexNumber || cand.seatNumber || cand.candidateId}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Candidate Name</span>
                    <span className="font-bold text-slate-900 text-sm block truncate">{cand.name}</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Index Number</span>
                    <span className="font-mono font-bold text-slate-900 text-sm block">
                      {cand.indexNumber || cand.seatNumber || cand.candidateId}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Examination</span>
                    <span className="font-medium text-slate-700 text-xs block truncate">{customTitle} ({examCode})</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Subject</span>
                    <span className="font-medium text-slate-700 text-xs block">{subject}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider block">
                      Machine Script Identity QR Code
                    </span>
                    <p className="text-[10px] font-mono text-slate-600 max-w-[200px] break-all">
                      {cand.qrCodeData || `EXAM:${examination?.id || "EXAM-1"}|CAND:${cand.candidateId}|IND:${cand.indexNumber || "IND-01"}`}
                    </p>
                    <p className="text-[9px] text-slate-400 italic">
                      Script capture automatically reads QR on page 1.
                    </p>
                  </div>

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
        ) : (
          /* FULL CANDIDATE QUESTION PAPER VIEW MODE */
          <div className="space-y-16">
            {displayCandidates.map((cand, candIdx) => (
              <div
                key={cand.id || candIdx}
                className="bg-white border-2 border-slate-900 rounded-3xl p-8 shadow-sm space-y-8 print:break-before-page print:border-black font-sans text-slate-900"
              >
                {/* Header Banner on Question Paper */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                  <div className="flex items-center gap-3">
                    {logoUrl ? (
                      <img src={logoUrl} alt="School Logo" className="h-12 w-12 object-contain" />
                    ) : (
                      <div className="h-10 w-10 rounded-xl bg-[#5B3E96] text-white flex items-center justify-center font-bold text-lg">
                        <ShieldCheck className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <h2 className="font-serif text-xl font-extrabold uppercase tracking-tight">{schoolName}</h2>
                      <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                        {customTitle} — {academicYear} ({termSemester})
                      </p>
                    </div>
                  </div>

                  {/* Separate Machine Identity QR Code */}
                  <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-300">
                    <div className="text-right font-mono text-[9px] text-slate-600 leading-tight">
                      <span className="font-bold block text-slate-900 text-[10px]">Script Identity QR</span>
                      <span>{examCode}</span>
                    </div>
                    <div className="h-12 w-12 bg-slate-900 text-white rounded-lg flex items-center justify-center shrink-0">
                      <QrCode className="h-8 w-8 text-white" />
                    </div>
                  </div>
                </div>

                {/* Candidate Human-Facing Information Box */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-300 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-sans">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Candidate Name</span>
                    <span className="font-bold text-slate-900 text-sm">{cand.name || "______________________"}</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Index Number</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {cand.indexNumber || cand.seatNumber || cand.candidateId || "______________________"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Subject & Class</span>
                    <span className="font-semibold text-slate-800">{subject} ({levelClass})</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Duration</span>
                    <span className="font-semibold text-slate-800">{examDate} (2 Hours)</span>
                  </div>
                </div>

                {/* General Examination Instructions */}
                {generalInstructions && (
                  <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs space-y-1">
                    <span className="font-bold uppercase tracking-wider text-amber-900 text-[10px] block">
                      General Instructions:
                    </span>
                    <div className="text-amber-950 whitespace-pre-line leading-relaxed font-sans">
                      {generalInstructions}
                    </div>
                  </div>
                )}

                {/* SECTION A: OBJECTIVE QUESTIONS */}
                {objectiveQuestions.length > 0 && (
                  <div className="space-y-4 pt-4 border-t">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h3 className="font-serif font-extrabold text-base uppercase text-slate-900">
                        Section A — Objective Questions ({objectiveQuestions.reduce((s, q) => s + q.maxMarks, 0)} Marks)
                      </h3>
                      <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
                        {objectiveQuestions.length} Questions
                      </Badge>
                    </div>

                    {examination?.paperConfig?.objectiveInstructions && (
                      <p className="text-xs text-slate-600 italic">
                        {examination.paperConfig.objectiveInstructions}
                      </p>
                    )}
                    {objectiveQuestionInstructions.map((instruction, index) => (
                      <p key={`objective-instruction-${index}`} className="text-xs text-slate-600 italic">{instruction}</p>
                    ))}

                    <div className="space-y-6">
                      {objectiveQuestions.map((q, idx) => (
                        <div key={q.id || idx} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 text-xs space-y-2">
                          <div className="flex items-start justify-between gap-2 font-bold text-slate-900">
                            <span>
                              {q.questionNumber || idx + 1}. {q.title}
                            </span>
                            <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
                              [{q.maxMarks} mark{q.maxMarks > 1 ? "s" : ""}]
                            </Badge>
                          </div>

                          {/* Options A, B, C, D */}
                          {q.options && q.options.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              {q.options.map((opt) => (
                                <div
                                  key={opt.key}
                                  className="p-2 rounded-xl bg-white border border-slate-300 flex items-center gap-2 font-medium"
                                >
                                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-900 font-bold text-[10px]">
                                    {opt.key}
                                  </span>
                                  <span>{opt.text}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION B: THEORY QUESTIONS */}
                {theoryQuestions.length > 0 && (
                  <div className="space-y-6 pt-4 border-t">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h3 className="font-serif font-extrabold text-base uppercase text-slate-900">
                        Section B — Theory & Written Questions ({theoryQuestions.reduce((s, q) => s + q.maxMarks, 0)} Marks)
                      </h3>
                      <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
                        {theoryQuestions.length} Questions
                      </Badge>
                    </div>

                    {examination?.paperConfig?.theoryInstructions && (
                      <p className="text-xs text-slate-600 italic">
                        {examination.paperConfig.theoryInstructions}
                      </p>
                    )}
                    {theoryQuestionInstructions.map((instruction, index) => (
                      <p key={`theory-instruction-${index}`} className="text-xs text-slate-600 italic">{instruction}</p>
                    ))}

                    <div className="space-y-8">
                      {theoryQuestions.map((q, idx) => (
                        <div key={q.id || idx} className="space-y-3 text-xs">
                          <div className="flex items-start justify-between font-bold text-slate-900 text-sm">
                            <span>
                              Question {q.questionNumber || idx + 1}: {q.title}
                            </span>
                            <Badge variant="outline" className="font-mono text-xs border-slate-800">
                              [{q.maxMarks} Marks]
                            </Badge>
                          </div>

                          {/* Sub-questions */}
                          {q.subQuestions && q.subQuestions.length > 0 && (
                            <div className="space-y-4 pl-4 border-l-2 border-slate-300">
                              {q.subQuestions.map((subQ) => (
                                <div key={subQ.id} className="space-y-2">
                                  <div className="flex items-start justify-between font-semibold text-slate-800">
                                    <span>
                                      {subQ.label} {subQ.text}
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-500">[{subQ.maxMarks}m]</span>
                                  </div>

                                  {/* Answer Writing Space Lines */}
                                  <div className="space-y-2 pt-1">
                                    <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                                    <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                                    <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Ruled answer lines for main question if no sub-questions */}
                          {(!q.subQuestions || q.subQuestions.length === 0) && (
                            <div className="space-y-2.5 pt-2">
                              <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                              <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                              <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                              <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                              <div className="h-6 border-b border-dashed border-slate-300 w-full" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Paper Footer */}
                <div className="pt-8 border-t flex justify-between items-center text-[10px] text-slate-400 font-mono">
                  <span>{footerText}</span>
                  <span>
                    END OF EXAMINATION PAPER · {includePageNumbers ? "Page 1 of 1" : ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

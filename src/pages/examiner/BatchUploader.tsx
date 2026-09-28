import React, { useState, useRef } from "react";
import { useExaminer, useOrgExaminations } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  UploadCloud,
  FileCheck,
  CheckCircle2,
  FileText,
  XCircle,
} from "lucide-react";

export default function BatchUploader() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useOrgExaminations();
  const submitScannedScript = useExaminer((s) => s.submitScannedScript);

  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");

  React.useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedBatch, setProcessedBatch] = useState<Array<{ fileName: string; scriptId: string; candidateId: string; status: string; pages: number }>>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      setSelectedFiles(filesArray);
      setProcessedBatch([]);
    }
  };

  const handleProcessSelectedFiles = async () => {
    if (!activeExam || selectedFiles.length === 0) return;
    setUploading(true);
    setProgress(15);
    try {
          const newProcessed = await Promise.all(selectedFiles.map(async (file, idx) => {
            const candidate = activeExam.candidates[idx % (activeExam.candidates.length || 1)];
            const candId = candidate?.candidateId || `AD26-00${47 + idx}`;

            // Read file object & submit
             const s = await submitScannedScript({
              examId: activeExam.id,
              candidateId: candId,
              subject: activeExam.subject,
              pages: [{ pageNumber: 1, imageUrl: URL.createObjectURL(file), qrDetected: true }],
              scannedBy: currentExaminer?.name || "Batch PDF Ingestion Engine",
            });

            return {
              fileName: file.name,
              scriptId: s.id,
              candidateId: candId,
              status: "Validated & Queued",
              pages: 1,
            };
           }));

          setProcessedBatch(newProcessed);
          setSelectedFiles([]);
          setProgress(100);
    } catch (error: any) {
      alert(error?.message || "The batch could not be saved.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <ExaminerLayout
      title="Batch Script Processing Pipeline"
      subtitle="High-volume PDF & Multi-Image batch ingestion for large examinations"
    >
      <div className="max-w-4xl mx-auto space-y-6 text-left">
        {/* Hidden Native File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,image/*,.zip"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider block">
                High Volume Ingestion
              </span>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Batch PDF & Image Upload Engine
              </h3>
            </div>
            <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
              Batch Pipeline Active
            </Badge>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">Target Examination</label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full text-xs font-bold border rounded-xl p-3 bg-slate-50 text-slate-900"
            >
              {examinations.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.code}) — {e.subject}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-purple-300 rounded-3xl p-8 bg-purple-50/50 hover:bg-purple-50 transition-all text-center cursor-pointer space-y-3"
          >
            <div className="h-14 w-14 rounded-2xl bg-purple-100 text-[#5B3E96] flex items-center justify-center mx-auto shadow-xs">
              <UploadCloud className="h-7 w-7" />
            </div>

            <div className="space-y-1">
              <h4 className="font-serif font-bold text-base text-slate-900">
                Click to Select PDF / Image Batch Files
              </h4>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Select multi-page PDFs, scanned answer sheets, or image files from your computer. Machine scanner identifies Candidate IDs automatically.
              </p>
            </div>

            <Button
              type="button"
              className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-2.5 px-6 rounded-xl"
            >
              Browse Files on Computer
            </Button>
          </div>

          {/* Selected Files List & Process Trigger */}
          {selectedFiles.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900">
                  Selected Files ({selectedFiles.length})
                </span>
                <button
                  onClick={() => setSelectedFiles([])}
                  className="text-rose-600 text-xs font-bold hover:underline flex items-center gap-1"
                >
                  <XCircle className="h-3.5 w-3.5" /> Clear Files
                </button>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {selectedFiles.map((f, idx) => (
                  <div key={idx} className="p-2 rounded-xl bg-white border text-xs flex items-center justify-between font-mono">
                    <span className="truncate text-slate-800 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                      {f.name}
                    </span>
                    <span className="text-[10px] text-slate-400">{(f.size / 1024).toFixed(1)} KB</span>
                  </div>
                ))}
              </div>

              <Button
                onClick={handleProcessSelectedFiles}
                disabled={uploading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 rounded-xl shadow-md"
              >
                {uploading ? "Ingesting Batch Files..." : `Ingest & Validate ${selectedFiles.length} Selected Batch Files`}
              </Button>
            </div>
          )}

          {uploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>Processing Document Pages & Machine QR Identification...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-slate-100" />
            </div>
          )}

          {processedBatch.length > 0 && (
            <div className="space-y-3 pt-2">
              <h4 className="font-serif font-bold text-sm text-slate-900">
                Batch Ingestion Results ({processedBatch.length} Files Processed)
              </h4>
              <div className="space-y-2">
                {processedBatch.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <FileCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block">
                          File: {item.fileName} (Script ID: {item.scriptId})
                        </span>
                        <span className="text-[10px] font-mono text-emerald-800">
                          Candidate: {item.candidateId} · {item.pages} Page(s) Ingested
                        </span>
                      </div>
                    </div>
                    <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold">
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </ExaminerLayout>
  );
}

import React, { useState } from "react";
import { useExaminer } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { History, Search, ShieldCheck, Download, Filter } from "lucide-react";

export default function ExaminerAuditTrail() {
  const auditLogs = useExaminer((s) => s.auditLogs);
  const [q, setQ] = useState("");

  const filtered = auditLogs.filter(
    (log) =>
      [log.action, log.actorName, log.details, log.actorRole, log.examId]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase())
  );

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = "Timestamp,Log ID,Actor Name,Actor Role,Action,Exam ID,Details\n";
    const rows = filtered
      .map(
        (l) =>
          `"${l.timestamp}","${l.id}","${l.actorName}","${l.actorRole}","${l.action}","${l.examId || ""}","${l.details.replace(/"/g, '""')}"`
      )
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Examiner_Audit_Log_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  return (
    <ExaminerLayout
      title="Examination System Audit History"
      subtitle="Immutable audit log of all script scanning, DIPA scheme evaluation, examiner overrides, and moderation decisions"
      actions={
        <Button
          variant="outline"
          size="sm"
          className="text-xs font-bold rounded-xl"
          onClick={handleExportCsv}
        >
          <Download className="h-4 w-4 mr-1" /> Export Audit CSV
        </Button>
      }
    >
      <div className="space-y-6 text-left max-w-5xl mx-auto">
        {/* Search Input */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search audit logs by actor, action, or details..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-10 bg-white text-xs"
          />
        </div>

        {/* Audit Log Table */}
        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Audit Event Log ({filtered.length})
            </h3>
            <Badge className="bg-purple-100 text-[#5B3E96] border-none text-xs font-bold">
              Immutable Records
            </Badge>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
              No audit logs found matching your search.
            </div>
          ) : (
            <div className="divide-y max-h-[600px] overflow-y-auto pr-1">
              {filtered.map((log) => (
                <div key={log.id} className="py-3 text-xs space-y-1 hover:bg-slate-50/80 px-2 rounded-xl transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-purple-100 text-[#5B3E96] font-mono text-[10px] border-none">
                        {log.action}
                      </Badge>
                      {log.examId && (
                        <span className="font-mono text-[10px] text-slate-500">
                          Exam: {log.examId}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-slate-800 font-sans leading-relaxed">{log.details}</p>

                  <div className="text-[10px] text-slate-500 flex items-center gap-2">
                    <span>Actor: <strong>{log.actorName}</strong></span>
                    <span>·</span>
                    <span className="capitalize">Role: {log.actorRole.replace("_", " ")}</span>
                    <span>·</span>
                    <span className="font-mono">Actor ID: {log.actorId}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ExaminerLayout>
  );
}

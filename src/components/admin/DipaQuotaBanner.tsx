import { useMemo } from "react";
import { useApp } from "@/lib/store";
import { computeDipaWeeklyQuota } from "@/services/dipaQuotaService";
import { Sparkles, ShieldCheck, RefreshCw, Layers, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface DipaQuotaBannerProps {
  onRunScan?: () => Promise<void>;
  scanning?: boolean;
}

export function DipaQuotaBanner({ onRunScan, scanning }: DipaQuotaBannerProps) {
  const careerIntel = useApp((s) => s.careerIntel);
  const opportunityIntel = useApp((s) => s.opportunityIntel);
  const scholarshipIntel = useApp((s) => s.scholarshipIntel);

  const quota = useMemo(
    () => computeDipaWeeklyQuota({ careerIntel, opportunityIntel, scholarshipIntel }),
    [careerIntel, opportunityIntel, scholarshipIntel],
  );

  const percentage = Math.min(100, Math.round((quota.extractedThisWeek / quota.targetWeeklyQuota) * 100));
  const remaining = Math.max(0, quota.targetWeeklyQuota - quota.extractedThisWeek);

  const formattedWeekStart = new Date(quota.weekStartDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const formattedLastScan = quota.lastScanTime
    ? new Date(quota.lastScanTime).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "No discoveries yet this week";


  return (
    <div className="surface rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-900/5 via-indigo-900/5 to-slate-900/5 p-4 sm:p-5 shadow-sm space-y-3.5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B3E96] text-white shadow-sm">
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Dipa Intelligence & Discovery Engine
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                Live Engine
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Weekly quota policy: <span className="font-semibold text-slate-800">10 items/week per category</span> (10 Careers + 10 Institutions + 10 Scholarships = 30 total/week).
            </p>
          </div>
        </div>

        {onRunScan && (
          <Button
            onClick={onRunScan}
            disabled={scanning}
            className="bg-[#5B3E96] hover:bg-[#4a327d] text-white font-bold text-xs px-4 h-9 shadow-sm shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-2 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Scanning Sources..." : "Run Dipa Discovery Scan"}
          </Button>
        )}
      </div>

      {/* Quota Progress Bar & Real-time Metrics */}
      <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-purple-100/80 text-xs">
        <div className="space-y-1.5 sm:col-span-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#5B3E96]" />
              Weekly Extraction Quota (10 each across Careers, Schools & Scholarships)
            </span>
            <span className="font-extrabold text-[#5B3E96]">
              {quota.extractedThisWeek} / {quota.targetWeeklyQuota} Total Items Fetched ({remaining} Remaining)
            </span>
          </div>
          <Progress value={percentage} className="h-2 bg-purple-100" />
          <div className="flex flex-wrap items-center justify-between text-[10px] text-muted-foreground pt-0.5">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 text-slate-500" /> Week Cycle Started: {formattedWeekStart} · Last discovery: {formattedLastScan}
            </span>
            <span>
              Breakdown: {quota.categoryCounts.careers}/10 Careers | {quota.categoryCounts.opportunities}/10 Opportunities | {quota.categoryCounts.scholarships}/10 Scholarships
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-right w-full sm:w-auto">
            <div className="flex items-center justify-end gap-1.5 text-emerald-800 font-bold text-[11px]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Strict Deduplication Shield
            </div>
            <p className="text-[10px] text-emerald-700/90 mt-0.5">
              0 Redundant / Duplicate Imports Allowed
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

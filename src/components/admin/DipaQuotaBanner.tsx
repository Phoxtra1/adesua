import { useMemo } from "react";
import { useApp } from "@/lib/store";
import { computeDipaWeeklyQuota } from "@/services/dipaQuotaService";
import { RefreshCw, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import dipaIcon from "@/assets/dipa-icon.png";

interface DipaQuotaBannerProps {
  onRunScan?: () => Promise<void>;
  scanning?: boolean;
}

export function DipaQuotaBanner({ onRunScan, scanning }: DipaQuotaBannerProps) {
  const careerIntel = useApp((s) => s.careerIntel);
  const opportunityIntel = useApp((s) => s.opportunityIntel);
  const scholarshipIntel = useApp((s) => s.scholarshipIntel);
  const institutionIntel = useApp((s) => s.institutionIntel);

  const quota = useMemo(
    () =>
      computeDipaWeeklyQuota({
        careerIntel,
        opportunityIntel,
        scholarshipIntel,
        institutionIntel,
      }),
    [careerIntel, opportunityIntel, scholarshipIntel, institutionIntel]
  );

  const percentage = Math.min(
    100,
    Math.round((quota.extractedThisWeek / quota.targetWeeklyQuota) * 100)
  );

  return (
    <div className="surface rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-900/5 via-indigo-900/5 to-slate-900/5 p-4 sm:p-5 shadow-sm space-y-3 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B3E96] text-white shadow-sm overflow-hidden p-1">
            <img src={dipaIcon} alt="Dipa Engine" className="w-full h-full object-cover rounded-lg" />
          </div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Dipa Discovery Engine
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
              Live Engine
            </span>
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

      {/* Quota Progress Bar & Real-time Indicator */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-xs font-extrabold text-[#5B3E96]">
          <span className="flex items-center gap-1.5 text-slate-800 font-bold">
            <Layers className="h-4 w-4 text-[#5B3E96]" />
            Weekly Discoveries
          </span>
          <span className="text-sm">
            {quota.extractedThisWeek} / {quota.targetWeeklyQuota}
          </span>
        </div>
        <Progress value={percentage} className="h-2.5 bg-purple-100" />
      </div>
    </div>
  );
}

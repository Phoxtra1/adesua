import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Landmark, Layers, Award, Sparkles, CheckCircle2, RefreshCw, Calendar } from "lucide-react";
import { usePhaseStore } from "@/lib/phaseStore";
import { LtiManager } from "./LtiManager";
import { ScormExporter } from "./ScormExporter";
import { CertificateGenerator } from "@/components/CertificateGenerator";
import { toast } from "sonner";

export function PhaseActivationPanel() {
  const phaseStore = usePhaseStore();
  const [ltiOpen, setLtiOpen] = useState(false);
  const [scormOpen, setScormOpen] = useState(false);
  const [certOpen, setCertOpen] = useState(false);

  const [time3, setTime3] = useState("");
  const [time4, setTime4] = useState("");

  useEffect(() => {
    phaseStore.checkAutoUpdates();

    const interval = setInterval(() => {
      phaseStore.checkAutoUpdates();

      const calcRemaining = (iso: string) => {
        const diff = new Date(iso).getTime() - Date.now();
        if (diff <= 0) return "DUE (AUTO-UPDATED)";
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
      };

      setTime3(calcRemaining(phaseStore.scheduledPhase3Time));
      setTime4(calcRemaining(phaseStore.scheduledPhase4Time));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <div className="surface p-6 rounded-2xl border bg-card shadow-sm space-y-5 my-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div>
            <h3 className="font-bold font-serif text-base text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#5B3E96]" /> Global Modernization & System Auto-Update Hub
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Real-time schedule, auto-activation countdowns, and institutional standard suites.
            </p>
          </div>

          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-3 py-1">
            ● Real-Time Auto Update Engine Active
          </Badge>
        </div>

        {/* Phase Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Phase 1 */}
          <div className="p-4 rounded-xl border bg-slate-50/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#5B3E96]">Phase 1</span>
              <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[9px] font-bold">Active</Badge>
            </div>
            <h4 className="font-bold text-xs text-slate-900">Competency Heatmap & No-Code Builder</h4>
            <p className="text-[10px] text-muted-foreground">Instructor diagnostic analytics & custom scenario overrides.</p>
          </div>

          {/* Phase 2 */}
          <div className="p-4 rounded-xl border bg-slate-50/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#5B3E96]">Phase 2</span>
              <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[9px] font-bold">Active</Badge>
            </div>
            <h4 className="font-bold text-xs text-slate-900">Multi-Lingual i18n & Stripe Gateway</h4>
            <p className="text-[10px] text-muted-foreground">French/Swahili/Spanish localization & global credit cards.</p>
          </div>

          {/* Phase 3 */}
          <div className={`p-4 rounded-xl border transition-all space-y-2 ${
            phaseStore.phase3Active ? "bg-purple-50/80 border-purple-200" : "bg-amber-50/50 border-amber-200"
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#5B3E96]">Phase 3</span>
              <Badge className={phaseStore.phase3Active ? "bg-[#5B3E96] text-white text-[9px]" : "bg-amber-200 text-amber-900 text-[9px]"}>
                {phaseStore.phase3Active ? "Auto-Updated & Active" : "Scheduled"}
              </Badge>
            </div>
            <h4 className="font-bold text-xs text-slate-900">LMS LTI 1.3 & Offline PWA Sync</h4>
            <p className="text-[10px] text-muted-foreground">Canvas/Moodle integration & offline Dipa activity queue.</p>
            <div className="pt-2 flex items-center justify-between text-[10px]">
              <span className="font-mono text-slate-600 font-bold">{time3 || "Active"}</span>
              <Button size="sm" variant="ghost" onClick={() => setLtiOpen(true)} className="h-6 text-[10px] font-bold text-[#5B3E96] p-0">
                Launch LTI 1.3
              </Button>
            </div>
          </div>

          {/* Phase 4 */}
          <div className={`p-4 rounded-xl border transition-all space-y-2 ${
            phaseStore.phase4Active ? "bg-purple-50/80 border-purple-200" : "bg-amber-50/50 border-amber-200"
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#5B3E96]">Phase 4</span>
              <Badge className={phaseStore.phase4Active ? "bg-[#5B3E96] text-white text-[9px]" : "bg-amber-200 text-amber-900 text-[9px]"}>
                {phaseStore.phase4Active ? "Auto-Updated & Active" : "Scheduled"}
              </Badge>
            </div>
            <h4 className="font-bold text-xs text-slate-900">Certifications & SCORM/xAPI</h4>
            <p className="text-[10px] text-muted-foreground">QR-verified certificates & Tin Can SCORM 2004 exports.</p>
            <div className="pt-2 flex items-center justify-between text-[10px]">
              <span className="font-mono text-slate-600 font-bold">{time4 || "Active"}</span>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setScormOpen(true)} className="h-6 text-[10px] font-bold text-[#5B3E96] p-0">
                  SCORM
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setCertOpen(true)} className="h-6 text-[10px] font-bold text-[#5B3E96] p-0">
                  Cert
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Action Tools */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          <Button onClick={() => setLtiOpen(true)} variant="outline" size="sm" className="text-xs font-bold border-purple-200 text-[#5B3E96]">
            <Landmark className="h-3.5 w-3.5 mr-1.5" /> LTI 1.3 Canvas / Moodle Setup
          </Button>
          <Button onClick={() => setScormOpen(true)} variant="outline" size="sm" className="text-xs font-bold border-purple-200 text-[#5B3E96]">
            <Layers className="h-3.5 w-3.5 mr-1.5" /> SCORM 2004 / xAPI Package Exporter
          </Button>
          <Button onClick={() => setCertOpen(true)} variant="outline" size="sm" className="text-xs font-bold border-purple-200 text-[#5B3E96]">
            <Award className="h-3.5 w-3.5 mr-1.5" /> Certificate Preview & QR Generator
          </Button>
        </div>
      </div>

      <LtiManager open={ltiOpen} onOpenChange={setLtiOpen} />
      <ScormExporter open={scormOpen} onOpenChange={setScormOpen} />
      <CertificateGenerator
        open={certOpen}
        onOpenChange={setCertOpen}
        learnerName="Kofi Mensah"
        courseTitle="ICT MasterClass — Cybersecurity & Phishing Defense"
      />
    </>
  );
}

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  FlaskConical,
  Ruler,
  Cpu,
  Sprout,
  Zap,
  GraduationCap,
  Users,
  ShieldCheck,
  CheckCircle2,
  HelpCircle,
  Sparkles,
} from "lucide-react";

interface StudioGuidebookModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const StudioGuidebookModal: React.FC<StudioGuidebookModalProps> = ({
  open,
  onOpenChange,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto bg-stone-950 text-stone-100 border border-stone-800 rounded-2xl shadow-2xl p-6">
        <DialogHeader className="border-b border-stone-800 pb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              Official Manual & Syllabus Standard
            </span>
            <span className="text-xs text-stone-400">All Disciplines Supported</span>
          </div>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Adesua Practical Studio Guidebook & Component Manual
          </DialogTitle>
          <DialogDescription className="text-xs text-stone-400">
            A plain-language guide for learners, teachers, parents, and apprentices explaining every studio apparatus and educational stage.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-4 text-xs text-stone-300">
          {/* Section 1: Educational Stages Breakdown */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-400" />
              1. Educational Stages & Learning Progression
            </h4>
            <p className="text-xs text-stone-400 leading-relaxed">
              Why stages matter: A Junior High (JHS) learner should explore foundational intuition without confusing technical jargon, while a Secondary (SHS) or Tertiary student requires examination-standard rigorous mathematics and laboratory safety protocols.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-stone-900/80 p-3.5 rounded-xl border border-stone-800 space-y-1">
                <span className="text-amber-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Basic (JHS) Level
                </span>
                <p className="text-[11px] text-stone-400">
                  Focus: Foundational discovery, apparatus naming, direct step-by-step guidance, and core safety habits. (e.g. Identifying acids vs bases on pH scale 0-14, assembling computer parts into correct sockets).
                </p>
              </div>

              <div className="bg-stone-900/80 p-3.5 rounded-xl border border-stone-800 space-y-1">
                <span className="text-sky-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Secondary (SHS / WASSCE) Level
                </span>
                <p className="text-[11px] text-stone-400">
                  Focus: Examination syllabus alignment, multi-step algebraic proofs, volumetric titration calculations (V₁M₁ = V₂M₂), bearing trigonometry, and diagnostic POST codes.
                </p>
              </div>

              <div className="bg-stone-900/80 p-3.5 rounded-xl border border-stone-800 space-y-1">
                <span className="text-indigo-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Tertiary & Polytechnic Level
                </span>
                <p className="text-[11px] text-stone-400">
                  Focus: Higher analytical rigor, multi-variable calculus, spectrophotometric assays, digital elevation DEM modeling, and CAN-bus sensor telemetry.
                </p>
              </div>

              <div className="bg-stone-900/80 p-3.5 rounded-xl border border-stone-800 space-y-1">
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Professional & Apprenticeship Level
                </span>
                <p className="text-[11px] text-stone-400">
                  Focus: Master craftsman industry standards, IET BS 7671 electrical wiring compliance, precision agronomic evapotranspiration (ETc), and commercial tolerances.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Component Breakdown in Plain Language */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-cyan-400" />
              2. Scientific & Practical Components Explained Simply
            </h4>

            <div className="space-y-2.5">
              <div className="bg-stone-900/60 p-3 rounded-xl border border-stone-800">
                <strong className="text-white text-xs block mb-0.5">Digital pH Sensor & Titration Burette:</strong>
                <p className="text-[11px] text-stone-400">
                  pH measures how acidic (0 to 6.9) or alkaline (7.1 to 14) a solution is. Neutral water is exactly 7.0. The digital probe reads real-time ions, and the burette dispenses alkaline dropwise until neutralization is achieved.
                </p>
              </div>

              <div className="bg-stone-900/60 p-3 rounded-xl border border-stone-800">
                <strong className="text-white text-xs block mb-0.5">Hot Plate Magnetic Stirrer:</strong>
                <p className="text-[11px] text-stone-400">
                  A laboratory device that heats glassware while spinning a tiny Teflon magnetic capsule inside the liquid. This ensures even heat diffusion without hot-spot boiling.
                </p>
              </div>

              <div className="bg-stone-900/60 p-3 rounded-xl border border-stone-800">
                <strong className="text-white text-xs block mb-0.5">Electronic Theodolite & Bearing Compass:</strong>
                <p className="text-[11px] text-stone-400">
                  A surveying telescope mounted on a tripod to sight horizontal azimuth angles (clockwise from True North 000°) and vertical elevation angles to measure distant mountain peaks or building heights.
                </p>
              </div>

              <div className="bg-stone-900/60 p-3 rounded-xl border border-stone-800">
                <strong className="text-white text-xs block mb-0.5">Computer Motherboard & POST LEDs:</strong>
                <p className="text-[11px] text-stone-400">
                  The motherboard connects the processor (CPU), memory (RAM), graphics (GPU), and power. When you press power, the Power-On Self-Test (POST) runs 4 checks: CPU OK, DRAM OK, VGA OK, and BOOT OK before showing the operating system.
                </p>
              </div>

              <div className="bg-stone-900/60 p-3 rounded-xl border border-stone-800">
                <strong className="text-white text-xs block mb-0.5">Precision Soil NPK Telemetry:</strong>
                <p className="text-[11px] text-stone-400">
                  N (Nitrogen) builds green leafy stems; P (Phosphorus) stimulates strong tuber and root formation; K (Potassium) controls water regulation and disease resistance. Moisture sensors trigger smart drip irrigation when levels drop below 40%.
                </p>
              </div>

              <div className="bg-stone-900/60 p-3 rounded-xl border border-stone-800">
                <strong className="text-white text-xs block mb-0.5">Distribution Consumer Unit & 2-Way Switch:</strong>
                <p className="text-[11px] text-stone-400">
                  The consumer unit houses miniature circuit breakers (MCBs) that automatically trip to cut power if too much current flows. A 2-way switch system uses twin strapper wires to control a single staircase light from both upstairs and downstairs.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: For Teachers, Gatekeepers & Parents */}
          <div className="bg-indigo-950/40 border border-indigo-800/40 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              For Teachers, Parents & Gatekeepers
            </h4>
            <p className="text-[11px] text-stone-300 leading-relaxed">
              Adesua Practical Studio transforms theoretical textbook homework into engaging hands-on mastery. Whenever students receive a homework assignment, encourage them to queue it into the <strong>Dipa AI Input Bar</strong> at the top. They can interact directly with the labeled diagram, execute code in the live terminal, assemble hardware components, or sketch on the math canvas—and print out a clean worksheet to submit to class!
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-stone-800 flex justify-end">
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            Close Guidebook
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StudioGuidebookModal;

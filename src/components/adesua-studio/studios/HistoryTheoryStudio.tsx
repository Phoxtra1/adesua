import React, { useState } from "react";
import {
  BookOpen,
  Scale,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  ArrowRight,
  HelpCircle,
  Award,
  Layers,
  ChevronRight,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface HistoryTheoryStudioProps {
  scenario: PracticalScenario;
}

interface HistoricalEvidence {
  id: string;
  source: string;
  type: "Primary" | "Secondary" | "Archaeological" | "Oral Tradition";
  year: string;
  claim: string;
  reliability: "High" | "Medium" | "Contested";
  notes: string;
}

export const HistoryTheoryStudio: React.FC<HistoryTheoryStudioProps> = ({ scenario }) => {
  const [activeTab, setActiveTab] = useState<"inquiry" | "evidence" | "synthesis">("inquiry");
  const [selectedCase, setSelectedCase] = useState<string>("case-1");
  const [selectedEvidence, setSelectedEvidence] = useState<string[]>([]);
  const [thesisStatement, setThesisStatement] = useState("");
  const [synthesisScore, setSynthesisScore] = useState<number | null>(null);

  const cases = [
    {
      id: "case-1",
      title: "Trans-Saharan Trade & The Rise of Ancient Ghana Empire",
      period: "c. 700 - 1200 CE",
      category: "African Civilizations",
      question:
        "To what extent was gold the sole determinant in the territorial expansion and statecraft of the Wagadou (Ancient Ghana) Empire?",
      evidences: [
        {
          id: "ev-1",
          source: "Al-Bakri's Book of Routes and Realms (Kitāb al-Masālik wa-l-Mamālik)",
          type: "Secondary" as const,
          year: "1068 CE",
          claim:
            "The king exacts an ounce of gold on each donkey load of salt entering the capital and two on each coming out. The royal guard carries shields inlaid with gold.",
          reliability: "Medium" as const,
          notes: "Written in Cordoba relying on accounts of Muslim merchants travelling south; high descriptive value with religious bias.",
        },
        {
          id: "ev-2",
          source: "Koumbi Saleh Archaeological Excavations (Mauny & Thomassey)",
          type: "Archaeological" as const,
          year: "1949-1951 CE",
          claim:
            "Discovery of extensive iron-smelting slag heaps, stone-built twin quarters, imported Andalusian ceramics, and local water cisterns.",
          reliability: "High" as const,
          notes: "Demonstrates that indigenous metallurgy (iron spears and hoes) was fundamental to military dominance prior to trans-Saharan peak.",
        },
        {
          id: "ev-3",
          source: "Soninke Epic Oral Traditions (Dausi Legend)",
          type: "Oral Tradition" as const,
          year: "Transmitted Centurially",
          claim:
            "Bida the sacred serpent demanded annual tribute to ensure bountiful agricultural harvest and rain for millet crops across the Sahel.",
          reliability: "Contested" as const,
          notes: "Encapsulates agrarian ecological dependency; drought and famine coincided with the decline of state stability.",
        },
        {
          id: "ev-4",
          source: "Ibn Hawqal's Surat al-Ard",
          type: "Primary" as const,
          year: "977 CE",
          claim:
            "Record of a payment cheque drawn by a Sijilmasa trader on an Awdaghost merchant for 42,000 dinars, confirming credit and trust systems.",
          reliability: "High" as const,
          notes: "Direct economic document illustrating institutional sophistication beyond primitive barter.",
        },
      ],
    },
    {
      id: "case-2",
      title: "The Industrial Revolution & Global Labor Shifts",
      period: "1760 - 1840 CE",
      category: "World Economic History",
      question:
        "Did mechanical technological innovation or colonial capital accumulation primarily drive the British Industrial Revolution?",
      evidences: [
        {
          id: "ev-21",
          source: "James Watt Patent No. 913 (Condenser Steam Engine)",
          type: "Primary" as const,
          year: "1769 CE",
          claim:
            "Separate condensation cylinder reducing fuel consumption by over 75% compared to the Newcomen atmospheric engine.",
          reliability: "High" as const,
          notes: "Direct technological artifact showing dramatic mechanical efficiency gains.",
        },
        {
          id: "ev-22",
          source: "Eric Williams - Capitalism and Slavery",
          type: "Secondary" as const,
          year: "1944 CE",
          claim:
            "Triangular trade profits directly financed British canals, banks (Barclays), and steam engine development through merchant capital.",
          reliability: "High" as const,
          notes: "Seminal economic thesis connecting colonial extraction to metropolitan capital liquidity.",
        },
        {
          id: "ev-23",
          source: "British Parliamentary Sadler Committee Factory Report",
          type: "Primary" as const,
          year: "1832 CE",
          claim:
            "Testimonies of child cotton-mill operatives enduring 16-hour shifts, deformities, and severe punitive fines.",
          reliability: "High" as const,
          notes: "First-hand investigative witness accounts documenting human cost and labor discipline.",
        },
      ],
    },
  ];

  const currentCase = cases.find((c) => c.id === selectedCase) || cases[0];

  const toggleEvidence = (id: string) => {
    setSelectedEvidence((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleEvaluateThesis = () => {
    if (!thesisStatement.trim()) return;
    let score = 65;
    if (selectedEvidence.length >= 2) score += 20;
    if (selectedEvidence.length >= 3) score += 10;
    if (thesisStatement.length > 80) score += 5;
    setSynthesisScore(Math.min(100, score));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-950/80 via-stone-900/90 to-amber-900/40 border border-amber-600/30 rounded-2xl p-5 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                Level: {scenario.level}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-700/50 text-stone-300">
                Historiographical Workshop
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-amber-400" />
              Historical Inquiry & Theoretical Synthesis Studio
            </h2>
            <p className="text-stone-300 text-sm mt-1">
              Cross-examine primary texts, archaeological data, and oral histories to formulate evidence-based theses.
            </p>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center bg-stone-800/80 p-1.5 rounded-xl border border-stone-700">
            <button
              onClick={() => setActiveTab("inquiry")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "inquiry"
                  ? "bg-amber-600 text-white shadow-md"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              1. Historical Inquiry
            </button>
            <button
              onClick={() => setActiveTab("evidence")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "evidence"
                  ? "bg-amber-600 text-white shadow-md"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              2. Source Matrix ({selectedEvidence.length})
            </button>
            <button
              onClick={() => setActiveTab("synthesis")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "synthesis"
                  ? "bg-amber-600 text-white shadow-md"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              3. Thesis Formulation
            </button>
          </div>
        </div>
      </div>

      {/* Case Investigation Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cases.map((c) => (
          <div
            key={c.id}
            onClick={() => {
              setSelectedCase(c.id);
              setSelectedEvidence([]);
              setSynthesisScore(null);
            }}
            className={`cursor-pointer p-4 rounded-xl border transition-all ${
              selectedCase === c.id
                ? "bg-amber-950/30 border-amber-500 shadow-md ring-1 ring-amber-500/40"
                : "bg-stone-900/60 border-stone-800 hover:border-stone-700 hover:bg-stone-850"
            }`}
          >
            <div className="flex items-center justify-between text-xs text-amber-400 font-semibold mb-1">
              <span>{c.category}</span>
              <span className="text-stone-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {c.period}
              </span>
            </div>
            <h3 className="font-bold text-white text-base">{c.title}</h3>
            <p className="text-xs text-stone-300 mt-1 line-clamp-2">{c.question}</p>
          </div>
        ))}
      </div>

      {/* Active Tab View */}
      {activeTab === "inquiry" && (
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-6">
          <div className="border-l-4 border-amber-500 pl-4 py-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Central Historical Question
            </span>
            <h3 className="text-lg md:text-xl font-bold text-white mt-1">
              {currentCase.question}
            </h3>
            <p className="text-stone-300 text-xs mt-1">
              Analyze the corroborating and conflicting evidence below to answer this inquiry.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-stone-200 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                Available Evidence Corpus ({currentCase.evidences.length} Artifacts)
              </h4>

              <div className="space-y-3">
                {currentCase.evidences.map((ev) => {
                  const isSelected = selectedEvidence.includes(ev.id);
                  return (
                    <div
                      key={ev.id}
                      onClick={() => toggleEvidence(ev.id)}
                      className={`cursor-pointer p-4 rounded-xl border transition-all ${
                        isSelected
                          ? "bg-amber-900/20 border-amber-500 ring-1 ring-amber-500/30"
                          : "bg-stone-950/60 border-stone-800 hover:border-stone-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">
                            {ev.type}
                          </span>
                          <span className="text-xs text-stone-400">{ev.year}</span>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            ev.reliability === "High"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : ev.reliability === "Medium"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-rose-500/20 text-rose-300"
                          }`}
                        >
                          {ev.reliability} Reliability
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-stone-200">{ev.source}</p>
                      <p className="text-xs text-stone-300 mt-1 italic">"{ev.claim}"</p>
                      <div className="mt-2 text-[11px] text-stone-400 bg-stone-900/80 p-2 rounded border border-stone-800">
                        <span className="font-semibold text-stone-300">Historiographical note: </span>
                        {ev.notes}
                      </div>
                      <div className="mt-3 flex items-center justify-end">
                        <span
                          className={`text-xs font-semibold flex items-center gap-1 ${
                            isSelected ? "text-amber-400" : "text-stone-400"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" /> Selected for Thesis
                            </>
                          ) : (
                            "+ Add to Evidence Matrix"
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inquiry Guidance & Analysis */}
            <div className="space-y-4">
              <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-5 space-y-4">
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Historical Methodology Guide
                </h4>
                <ul className="text-xs text-stone-300 space-y-2.5">
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Cross-Referencing:</strong> Never rely on external chronicles alone. Contrast Islamic chroniclers with local archaeological layers at Koumbi Saleh.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Multidisciplinary Synthesis:</strong> Weigh metallurgy (iron tools), agrarian ecology (millet drought cycles), and trade tariffs.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Corroboration:</strong> Select at least two distinct evidence types (e.g. Archaeological + Written) to unlock the highest thesis validation score.
                    </span>
                  </li>
                </ul>

                <div className="pt-3 border-t border-stone-800">
                  <button
                    onClick={() => setActiveTab("evidence")}
                    className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-2 transition"
                  >
                    Proceed to Evidence Matrix ({selectedEvidence.length} chosen)
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Evidence Matrix Tab */}
      {activeTab === "evidence" && (
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-400" />
              Comparative Evidence Synthesis Matrix
            </h3>
            <span className="text-xs text-stone-400">
              Selected: {selectedEvidence.length} of {currentCase.evidences.length}
            </span>
          </div>

          {selectedEvidence.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-stone-800 rounded-xl">
              <AlertCircle className="w-8 h-8 text-amber-400/60 mx-auto mb-2" />
              <p className="text-stone-300 text-sm font-semibold">No evidence pieces selected yet</p>
              <p className="text-stone-500 text-xs mt-1">
                Return to the Historical Inquiry tab to click and select artifacts to cross-examine.
              </p>
              <button
                onClick={() => setActiveTab("inquiry")}
                className="mt-4 px-4 py-2 bg-stone-800 hover:bg-stone-700 text-amber-400 text-xs font-semibold rounded-lg transition"
              >
                Go to Inquiry Tab
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentCase.evidences
                .filter((e) => selectedEvidence.includes(e.id))
                .map((e) => (
                  <div
                    key={e.id}
                    className="bg-stone-950/70 border border-amber-600/30 rounded-xl p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-2">
                        <span className="text-amber-400 font-bold">{e.type}</span>
                        <span className="text-stone-400">{e.year}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white mb-1">{e.source}</h4>
                      <p className="text-xs text-stone-300 italic mb-2">"{e.claim}"</p>
                    </div>
                    <div className="pt-2 border-t border-stone-800 flex items-center justify-between">
                      <span className="text-[10px] text-stone-400">{e.reliability} Reliability</span>
                      <button
                        onClick={() => toggleEvidence(e.id)}
                        className="text-[11px] text-rose-400 hover:text-rose-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-stone-800">
            <button
              onClick={() => setActiveTab("synthesis")}
              disabled={selectedEvidence.length === 0}
              className={`py-2 px-5 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
                selectedEvidence.length > 0
                  ? "bg-amber-600 hover:bg-amber-500 text-white"
                  : "bg-stone-800 text-stone-500 cursor-not-allowed"
              }`}
            >
              Draft Thesis Formulation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Synthesis & Thesis Formulation Tab */}
      {activeTab === "synthesis" && (
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Historiographical Synthesis & Thesis Construction
            </h3>
            <p className="text-stone-300 text-xs mt-1">
              Draft your analytical argument responding to the central inquiry using your active evidence matrix.
            </p>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-stone-200">
              Formulate Your Argument / Thesis Statement:
            </label>
            <textarea
              value={thesisStatement}
              onChange={(e) => setThesisStatement(e.target.value)}
              placeholder="e.g., While trans-Saharan gold trade generated imperial revenue, archaeological and metallurgical evidence demonstrates that indigenous iron weaponry and agrarian stability were the decisive prerequisites for Wagadou expansion..."
              rows={5}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl p-4 text-xs text-white placeholder-stone-600 focus:outline-none focus:border-amber-500 transition"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs text-stone-400">
              Evidence cited:{" "}
              <span className="font-bold text-amber-400">{selectedEvidence.length} artifacts</span>
            </div>
            <button
              onClick={handleEvaluateThesis}
              disabled={!thesisStatement.trim()}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                thesisStatement.trim()
                  ? "bg-amber-600 hover:bg-amber-500 text-white shadow-lg"
                  : "bg-stone-800 text-stone-500 cursor-not-allowed"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Evaluate Argument Quality
            </button>
          </div>

          {synthesisScore !== null && (
            <div className="bg-stone-950/90 border border-amber-500/40 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">Peer Historiography Evaluation</h4>
                  <p className="text-xs text-stone-400">
                    Rubric: Source corroboration, critical nuance, and evidential backing.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-2xl font-black text-amber-400">{synthesisScore}/100</div>
                    <div className="text-[10px] text-stone-400">Mastery Rating</div>
                  </div>
                </div>
              </div>

              <div className="w-full bg-stone-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-700"
                  style={{ width: `${synthesisScore}%` }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-stone-900 p-3 rounded-lg border border-stone-800">
                  <span className="text-stone-400 text-[10px] uppercase font-bold">Corroboration</span>
                  <p className="text-stone-200 mt-1">
                    {selectedEvidence.length >= 3
                      ? "Excellent multi-source synthesis across oral, material, and written records."
                      : selectedEvidence.length >= 2
                      ? "Good balance between primary and secondary sources."
                      : "Add at least 2 distinct source types to avoid single-perspective bias."}
                  </p>
                </div>
                <div className="bg-stone-900 p-3 rounded-lg border border-stone-800">
                  <span className="text-stone-400 text-[10px] uppercase font-bold">Nuance</span>
                  <p className="text-stone-200 mt-1">
                    {thesisStatement.length > 100
                      ? "Deep analytical articulation with qualified historical causal claims."
                      : "Consider addressing potential counter-arguments or environmental factors."}
                  </p>
                </div>
                <div className="bg-stone-900 p-3 rounded-lg border border-stone-800">
                  <span className="text-stone-400 text-[10px] uppercase font-bold">Discipline Badge</span>
                  <p className="text-amber-300 font-semibold mt-1">
                    Adesua Junior Historiographer (Level: {scenario.level})
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect, useRef } from "react";
import { UserLayout } from "./UserLayout";
import { AdesuaStudioHeader } from "@/components/adesua-studio/AdesuaStudioHeader";
import {
  DISCIPLINE_CATALOG,
  EDUCATION_LEVELS,
  DisciplineId,
  EducationLevel,
  DisciplineDefinition,
  createDynamicDiscipline,
} from "@/lib/adesua-studio/adesuaStudioData";
import { ScienceLabStudio } from "@/components/adesua-studio/studios/ScienceLabStudio";
import { MathGeometryStudio } from "@/components/adesua-studio/studios/MathGeometryStudio";
import { GeographyContourStudio } from "@/components/adesua-studio/studios/GeographyContourStudio";
import { IctHardwareStudio } from "@/components/adesua-studio/studios/IctHardwareStudio";
import { AgricultureConsoleStudio } from "@/components/adesua-studio/studios/AgricultureConsoleStudio";
import { ElectricianTradeStudio } from "@/components/adesua-studio/studios/ElectricianTradeStudio";
import { HistoryTheoryStudio } from "@/components/adesua-studio/studios/HistoryTheoryStudio";
import { UniversalDynamicStudio } from "@/components/adesua-studio/studios/UniversalDynamicStudio";
import { Sparkles, Compass, Lightbulb } from "lucide-react";
import { toast } from "sonner";

export const AdesuaStudio: React.FC = () => {
  const [disciplinesList, setDisciplinesList] = useState<DisciplineDefinition[]>(DISCIPLINE_CATALOG);
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<DisciplineId>("science");
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel>("JHS");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const studioContainerRef = useRef<HTMLDivElement>(null);

  // Sync fullscreen change with document events (e.g. user presses Esc)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      if (studioContainerRef.current?.requestFullscreen) {
        studioContainerRef.current.requestFullscreen().catch(() => {
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          setIsFullscreen(false);
        });
      } else {
        setIsFullscreen(false);
      }
    }
  };

  const handleCreateCustomDiscipline = (rawTitle: string) => {
    const newDiscipline = createDynamicDiscipline(rawTitle, selectedLevel);
    setDisciplinesList((prev) => {
      const exists = prev.find((d) => d.id === newDiscipline.id);
      if (exists) return prev;
      return [newDiscipline, ...prev];
    });
    setSelectedDisciplineId(newDiscipline.id);
    toast.success(`Universal Practical Studio generated for ${newDiscipline.name}!`);
  };

  const activeDiscipline =
    disciplinesList.find((d) => d.id === selectedDisciplineId) || disciplinesList[0];

  const activeScenario =
    activeDiscipline.scenarios.find((s) => s.level === selectedLevel) ||
    activeDiscipline.scenarios[0];

  const activeLevelObj =
    EDUCATION_LEVELS.find((l) => l.id === selectedLevel) || EDUCATION_LEVELS[0];

  const renderActiveStudio = () => {
    switch (selectedDisciplineId) {
      case "science":
        return <ScienceLabStudio scenario={activeScenario} />;
      case "math":
        return <MathGeometryStudio scenario={activeScenario} />;
      case "geography":
        return <GeographyContourStudio scenario={activeScenario} />;
      case "ict":
        return <IctHardwareStudio scenario={activeScenario} />;
      case "agriculture":
        return <AgricultureConsoleStudio scenario={activeScenario} />;
      case "electrician":
        return <ElectricianTradeStudio scenario={activeScenario} />;
      case "history":
        return <HistoryTheoryStudio scenario={activeScenario} />;
      default:
        // Any other discipline (plumbing, automotive, healthcare, civil, accounting, law, or custom generated)
        return (
          <UniversalDynamicStudio
            discipline={activeDiscipline}
            scenario={activeScenario}
            level={selectedLevel}
          />
        );
    }
  };

  const content = (
    <div
      ref={studioContainerRef}
      className={`min-h-full transition-colors duration-300 ${
        isFullscreen
          ? "fixed inset-0 z-50 bg-stone-950 p-4 md:p-6 overflow-y-auto"
          : "space-y-6"
      }`}
    >
      {/* Studio Header: Search / Filter / Fullscreen */}
      <AdesuaStudioHeader
        activeDisciplineId={selectedDisciplineId}
        activeLevel={selectedLevel}
        onSelectDiscipline={setSelectedDisciplineId}
        onSelectLevel={setSelectedLevel}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onCustomDisciplineCreate={handleCreateCustomDiscipline}
        availableDisciplines={disciplinesList}
      />

      {/* Main Interactive Studio Canvas */}
      <main className="w-full">
        {renderActiveStudio()}
      </main>

      {/* Footer Info & Quick Meta */}
      <footer className="pt-6 border-t border-stone-800 text-xs text-stone-400 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>
            <strong className="text-white">Adesua Universal Practical Studio</strong> — Tier: {activeLevelObj.label} ({activeLevelObj.desc})
          </span>
        </div>
        <div className="flex items-center gap-4 text-stone-400">
          <span className="flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-stone-400" /> Active Discipline: {activeDiscipline.name}
          </span>
          <span className="flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> Universal Practical Intelligence Engine Ready
          </span>
        </div>
      </footer>
    </div>
  );

  if (isFullscreen) {
    return content;
  }

  return (
    <UserLayout
      activeKey="adesua-studio"
    >
      {content}
    </UserLayout>
  );
};

export default AdesuaStudio;

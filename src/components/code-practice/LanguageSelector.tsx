import { CODE_PRACTICE_CATALOG, type Technology } from "@/lib/codePracticeData";
import { FormattedLessonText } from "./FormattedLessonText";
import { useCodePractice } from "@/lib/codePracticeStore";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  FileCode,
  Code2,
  FileCheck,
  Coffee,
  Terminal,
  Layout,
  Palette,
  Cpu,
  Globe,
  Sparkles,
  ChevronRight,
} from "lucide-react";

const ICON_MAP: Record<string, any> = {
  FileCode,
  Code2,
  FileCheck,
  Coffee,
  Terminal,
  Layout,
  Palette,
  Cpu,
  Globe,
};

interface LanguageSelectorProps {
  onSelectTechnology: (techId: string) => void;
}

export function LanguageSelector({ onSelectTechnology }: LanguageSelectorProps) {
  const getLessonProgress = useCodePractice((s) => s.getLessonProgress);

  const programmingTechs = CODE_PRACTICE_CATALOG.filter((t) => t.category === "programming");
  const webDevTechs = CODE_PRACTICE_CATALOG.filter((t) => t.category === "web_dev");

  const renderCard = (tech: Technology) => {
    const IconComp = ICON_MAP[tech.iconName] || FileCode;
    const progress = getLessonProgress(tech.id);

    return (
      <button
        key={tech.id}
        onClick={() => onSelectTechnology(tech.id)}
        className="group relative flex flex-col justify-between rounded-2xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md border-slate-200/80 hover:border-[#5B3E96]/40"
      >
        <div>
          <div className="flex items-center justify-between mb-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: tech.color }}
            >
              <IconComp className="h-6 w-6" />
            </div>
            <Badge variant="outline" className="text-[10px] font-bold tracking-wide">
              {tech.badge}
            </Badge>
          </div>

          <h3 className="font-serif text-lg font-bold text-slate-900 group-hover:text-[#5B3E96] transition-colors">
            {tech.name}
          </h3>
          <FormattedLessonText className="mt-1.5 text-xs text-muted-foreground leading-relaxed line-clamp-2">{tech.description}</FormattedLessonText>
        </div>

        <div className="mt-5 space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Progress</span>
            <span className="font-bold text-[#5B3E96]">{progress}%</span>
          </div>
          <Progress value={progress} className="h-1.5 bg-slate-100" />

          <div className="flex items-center justify-between text-xs font-bold text-[#5B3E96] pt-1">
            <span>Open Practice Studio</span>
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl border border-purple-200 bg-gradient-to-br from-[#5B3E96] to-[#3B0764] p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-purple-400/10 rounded-full blur-3xl" />

        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <Badge className="bg-purple-300/20 text-purple-200 border-purple-400/30 text-xs font-bold px-3 py-1">
              ✨ Adesua Practical Engine
            </Badge>
            <span className="text-xs text-purple-200 font-medium">Powered by Amineva Global</span>
          </div>

          <h1 className="display text-2xl md:text-3xl font-bold font-serif text-white">
            Adesua Code Practice
          </h1>
          <p className="text-sm text-purple-100/90 leading-relaxed">
            Select a technology below to enter your dedicated practical coding workspace. Learn by writing, running, and executing real code inside Adesua.
          </p>
        </div>
      </div>

      {/* Programming Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-1 bg-[#5B3E96] rounded-full" />
          <h2 className="text-xl font-bold font-serif text-slate-900">Programming</h2>
          <span className="text-xs text-muted-foreground font-medium">
            ({programmingTechs.length} languages)
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {programmingTechs.map(renderCard)}
        </div>
      </div>

      {/* Web Development Section */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center gap-2">
          <div className="h-6 w-1 bg-[#E34F26] rounded-full" />
          <h2 className="text-xl font-bold font-serif text-slate-900">Web Development</h2>
          <span className="text-xs text-muted-foreground font-medium">
            ({webDevTechs.length} technologies)
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {webDevTechs.map(renderCard)}
        </div>
      </div>
    </div>
  );
}

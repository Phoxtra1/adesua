import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Maximize,
  Minimize,
  Search,
  Sparkles,
  ChevronDown,
  GraduationCap,
  FlaskConical,
  Ruler,
  Mountain,
  Cpu,
  Sprout,
  Zap,
  BookOpenCheck,
  Check,
  Wrench,
  Gauge,
  Activity,
  Building2,
  Calculator,
  Scale,
  PlusCircle,
} from "lucide-react";
import {
  DISCIPLINE_CATALOG,
  EDUCATION_LEVELS,
  type DisciplineId,
  type EducationLevel,
  type DisciplineDefinition,
} from "@/lib/adesua-studio/adesuaStudioData";

interface AdesuaStudioHeaderProps {
  activeDisciplineId: DisciplineId;
  activeLevel: EducationLevel;
  onSelectDiscipline: (id: DisciplineId) => void;
  onSelectLevel: (lvl: EducationLevel) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onCustomDisciplineCreate?: (title: string) => void;
  availableDisciplines?: DisciplineDefinition[];
}

const ICONS_MAP: Record<string, any> = {
  FlaskConical,
  Ruler,
  Mountain,
  Cpu,
  Sprout,
  Zap,
  BookOpenCheck,
  Wrench,
  Gauge,
  Activity,
  Building2,
  Calculator,
  Scale,
  Sparkles,
};

export function AdesuaStudioHeader({
  activeDisciplineId,
  activeLevel,
  onSelectDiscipline,
  onSelectLevel,
  isFullscreen,
  onToggleFullscreen,
  onCustomDisciplineCreate,
  availableDisciplines = DISCIPLINE_CATALOG,
}: AdesuaStudioHeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const activeDiscipline =
    availableDisciplines.find((d) => d.id === activeDisciplineId) ||
    DISCIPLINE_CATALOG[0];

  const filteredDisciplines = availableDisciplines.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.badge.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const ActiveIcon = ICONS_MAP[activeDiscipline.iconName] || Sparkles;

  const handleLaunchCustom = () => {
    if (!searchQuery.trim()) return;
    onCustomDisciplineCreate?.(searchQuery.trim());
    setSearchQuery("");
    setSearchOpen(false);
  };

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-col gap-4">
      {/* Top Row: Title, Quick Search / Type-in, Level Selector, Fullscreen Icon */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Studio Branding */}
        <div className="flex items-center gap-3">
          <div
            className="p-2.5 rounded-xl border flex items-center justify-center shadow-lg shrink-0"
            style={{
              backgroundColor: `${activeDiscipline.accentColor}18`,
              borderColor: `${activeDiscipline.accentColor}40`,
              color: activeDiscipline.accentColor,
            }}
          >
            <ActiveIcon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Adesua Practical Studio
                <span className="text-xs font-mono font-normal uppercase px-2 py-0.5 rounded-full bg-stone-800 border border-stone-700 text-emerald-400">
                  Universal Practical Intelligence
                </span>
              </h2>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              Universal intelligent studio for practicing school, university & trade apprenticeship skills across all disciplines.
            </p>
          </div>
        </div>

        {/* Action Controls: Search Type-in + Level Selector + Fullscreen */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Smart Type-In Search with dropdown suggestions & custom synthesizer */}
          <div className="relative min-w-[220px] flex-1 md:flex-initial">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchQuery.trim()) {
                  if (filteredDisciplines.length > 0) {
                    onSelectDiscipline(filteredDisciplines[0].id);
                    setSearchQuery("");
                    setSearchOpen(false);
                  } else {
                    handleLaunchCustom();
                  }
                }
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search or enter any discipline..."
              className="h-9 pl-8 pr-3 text-xs bg-stone-950 border-stone-700 text-stone-200 placeholder:text-stone-500 focus-visible:ring-emerald-500 rounded-xl"
            />

            {/* Live Autocomplete Suggestions */}
            {searchOpen && searchQuery && (
              <div className="absolute top-10 left-0 right-0 z-50 bg-stone-950 border border-stone-700 rounded-xl shadow-2xl p-1.5 space-y-1 max-h-72 overflow-y-auto">
                {/* Custom AI Synthesizer Action */}
                <button
                  onClick={handleLaunchCustom}
                  className="w-full text-left p-2 rounded-lg text-xs bg-indigo-950/60 border border-indigo-700/60 hover:bg-indigo-900/80 flex items-center gap-2 text-indigo-300 font-semibold"
                >
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="truncate">
                    ✨ Launch Universal Studio for "{searchQuery}"
                  </span>
                </button>

                {filteredDisciplines.length > 0 && (
                  <div className="pt-1 border-t border-stone-800">
                    <div className="px-2 py-1 text-[10px] uppercase font-bold text-stone-500">
                      Matching Catalog Disciplines
                    </div>
                    {filteredDisciplines.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => {
                          onSelectDiscipline(d.id);
                          setSearchQuery("");
                          setSearchOpen(false);
                        }}
                        className="w-full text-left p-2 rounded-lg text-xs hover:bg-stone-800 flex items-center justify-between text-stone-300 hover:text-white"
                      >
                        <span className="font-medium">{d.name}</span>
                        <span className="text-[10px] font-mono text-stone-500">{d.category}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Discipline Dropdown Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs border-stone-700 bg-stone-950 text-stone-200 hover:bg-stone-800 rounded-xl max-w-[210px]"
              >
                <ActiveIcon className="h-3.5 w-3.5 mr-1.5 text-emerald-400 shrink-0" />
                <span className="truncate">{activeDiscipline.name}</span>
                <ChevronDown className="h-3.5 w-3.5 ml-1.5 text-stone-400 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72 bg-stone-950 border-stone-800 text-stone-200 max-h-96 overflow-y-auto">
              <DropdownMenuLabel className="text-[10px] font-mono text-stone-400 uppercase tracking-wider">
                Select Universal Discipline ({availableDisciplines.length} Available)
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-stone-800" />
              {availableDisciplines.map((disc) => {
                const Icon = ICONS_MAP[disc.iconName] || Sparkles;
                const isSelected = disc.id === activeDisciplineId;
                return (
                  <DropdownMenuItem
                    key={disc.id}
                    onClick={() => onSelectDiscipline(disc.id)}
                    className="cursor-pointer text-xs flex items-center justify-between focus:bg-stone-800 focus:text-white py-2"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <div className="truncate">
                        <div className="font-medium text-white truncate">{disc.name}</div>
                        <div className="text-[10px] text-stone-400">{disc.category}</div>
                      </div>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 text-emerald-400 ml-2 shrink-0" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Education Tier Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs border-stone-700 bg-stone-950 text-stone-200 hover:bg-stone-800 rounded-xl"
              >
                <GraduationCap className="h-3.5 w-3.5 mr-1.5 text-amber-400" />
                Level: {activeLevel}
                <ChevronDown className="h-3.5 w-3.5 ml-1.5 text-stone-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64 bg-stone-950 border-stone-800 text-stone-200">
              <DropdownMenuLabel className="text-[10px] font-mono text-stone-400 uppercase tracking-wider">
                Education & Experience Tier
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-stone-800" />
              {EDUCATION_LEVELS.map((lvl) => {
                const isSelected = lvl.id === activeLevel;
                return (
                  <DropdownMenuItem
                    key={lvl.id}
                    onClick={() => onSelectLevel(lvl.id)}
                    className="cursor-pointer text-xs focus:bg-stone-800 focus:text-white py-2"
                  >
                    <div className="flex items-start justify-between w-full">
                      <div>
                        <div className="font-semibold text-white">{lvl.label}</div>
                        <div className="text-[10px] text-stone-400">{lvl.desc}</div>
                      </div>
                      {isSelected && <Check className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />}
                    </div>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Fullscreen Expansion Toggle Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen (Esc)" : "Expand Studio to Fullscreen"}
            className="h-9 px-3 border-stone-700 bg-stone-950 text-stone-200 hover:bg-stone-800 hover:text-white rounded-xl flex items-center gap-1.5"
          >
            {isFullscreen ? (
              <>
                <Minimize className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs font-semibold">Exit Full</span>
              </>
            ) : (
              <>
                <Maximize className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs font-semibold">Fullscreen</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Bottom Row: Quick Discipline Switcher Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar text-xs">
        <span className="text-[11px] font-mono text-stone-400 uppercase tracking-wider shrink-0 mr-1">
          Quick Disciplines:
        </span>
        {availableDisciplines.map((disc) => {
          const Icon = ICONS_MAP[disc.iconName] || Sparkles;
          const isActive = disc.id === activeDisciplineId;
          return (
            <button
              key={disc.id}
              onClick={() => onSelectDiscipline(disc.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-all ${
                isActive
                  ? "bg-stone-800 text-white border border-stone-600 shadow-sm"
                  : "bg-stone-950/60 text-stone-400 hover:text-stone-200 hover:bg-stone-800/80 border border-stone-800/80"
              }`}
            >
              <Icon className="h-3.5 w-3.5" style={{ color: disc.accentColor }} />
              <span>{disc.name.split("&")[0].split(",")[0].trim()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default AdesuaStudioHeader;

import { Globe, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useLanguage, LANGUAGES, type LanguageCode } from "@/lib/i18n";

export function LanguageSelector({ variant = "default" }: { variant?: "default" | "compact" | "outline" }) {
  const { lang, setLanguage } = useLanguage();
  const activeLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant === "outline" ? "outline" : "ghost"}
          size="sm"
          className="h-8 text-xs font-bold gap-1.5 px-2.5 rounded-lg border-slate-200 hover:bg-slate-100/80 transition-colors"
        >
          <span className="text-sm">{activeLangObj.flag}</span>
          <span className="hidden sm:inline-block font-semibold">{activeLangObj.nativeName}</span>
          <Globe className="h-3.5 w-3.5 text-muted-foreground ml-0.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 p-1 rounded-xl shadow-lg border">
        {LANGUAGES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLanguage(l.code)}
            className={`flex items-center justify-between text-xs font-medium rounded-lg py-2 px-2.5 cursor-pointer ${
              lang === l.code ? "bg-purple-50 text-[#5B3E96] font-bold" : "hover:bg-slate-50 text-slate-700"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="text-base">{l.flag}</span>
              <span>{l.nativeName}</span>
            </span>
            {lang === l.code && <Check className="h-3.5 w-3.5 text-[#5B3E96]" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

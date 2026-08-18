import { useState, useMemo } from "react";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bookmark, Search, MapPin, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";

export default function UserInstitutions() {
  const allInstitutions = useApp((s) => s.institutions);
  const institutions = useMemo(() => allInstitutions.filter((i) => i.published), [allInstitutions]);
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);

  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const list = institutions.filter((i) =>
    [i.name, i.location, i.category].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  const active = institutions.find((i) => i.id === activeId);

  return (
    <UserLayout activeKey="institutions">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Explore Institutions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          SHS, TVET Centers, Technical Colleges, and Universities (Free module)
        </p>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search institutions by name or location..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {list.length === 0 ? (
        <EmptyState title="No institutions published yet" description="Check back later for updated records." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((i) => (
            <article
              key={i.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold font-serif text-[#0F172A] group-hover:text-[#5B3E96] line-clamp-1">
                    {i.name}
                  </h3>
                  <button onClick={() => toggleSaved("institutions", i.id)}>
                    <Bookmark
                      className={`h-4 w-4 transition-colors ${
                        saved.institutions.includes(i.id)
                          ? "fill-[#E87A24] text-[#E87A24]"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>{i.location}</span>
                </div>
                <div className="mt-3">
                  <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider">
                    {i.category}
                  </Badge>
                </div>
                <p className="mt-3 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {i.description}
                </p>
              </div>

              <div className="mt-5 space-y-2">
                <Button variant="outline" className="w-full text-xs font-semibold" onClick={() => setActiveId(i.id)}>
                  View Details
                </Button>
                {i.website && (
                  <Button variant="ghost" className="w-full text-xs font-semibold text-muted-foreground hover:text-foreground" asChild>
                    <a href={i.website} target="_blank" rel="noopener noreferrer">
                      Visit Website <ExternalLink className="ml-1 h-3 w-3" />
                    </a>
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Sefaria-Style Reading/Detail View */}
      <Dialog open={!!active} onOpenChange={() => setActiveId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4 mb-4">
            <DialogTitle className="font-serif text-2xl font-bold text-[#0F172A]">
              {active?.name}
            </DialogTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100 text-[10px] font-bold uppercase tracking-wider">
                {active?.category}
              </Badge>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                <span>{active?.location}</span>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-5 text-sm leading-relaxed text-slate-700">
            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">About Institution</h4>
              <p>{active?.description}</p>
            </div>

            {active?.programs && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Offered Programs</h4>
                <p className="whitespace-pre-wrap">{active.programs}</p>
              </div>
            )}

            {active?.requirements && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Entry Requirements</h4>
                <p className="whitespace-pre-wrap">{active.requirements}</p>
              </div>
            )}

            {active?.fees && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Estimated Fees / Cost</h4>
                <p className="text-emerald-700 font-semibold">{active.fees}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}

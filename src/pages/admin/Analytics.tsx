import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { LineChart, Download, ArrowUpRight, BarChart3, PieChart } from "lucide-react";

export default function AdminAnalytics() {
  const exportData = (type: "pdf" | "csv" | "excel" | "png") => {
    toast.success(`Exporting charts as ${type.toUpperCase()}... File download initialized.`);
  };

  const chartMock = [
    { label: "User Growth", val: "+24%", color: "text-emerald-700 bg-emerald-50", text: "New student signups are trending up." },
    { label: "Active Engagement", val: "4.8h", color: "text-[#5B3E96] bg-purple-50", text: "Average daily reading sessions per user." },
    { label: "TVET Interest", val: "+18%", color: "text-amber-700 bg-amber-50", text: "Vocational & technical training searches." },
    { label: "Scholarship Matches", val: "1.2k", color: "text-blue-700 bg-blue-50", text: "Automated alert deliveries sent." },
  ];

  return (
    <AdminLayout activeKey="analytics">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Platform Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">Live tracking metrics, user reading statistics, and cohort trends</p>
        </div>

        {/* Exports UI Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {(["pdf", "csv", "excel", "png"] as const).map((ext) => (
            <Button
              key={ext}
              variant="outline"
              size="sm"
              onClick={() => exportData(ext)}
              className="text-xs font-semibold uppercase h-9"
            >
              <Download className="h-3 w-3 mr-1" /> {ext}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {chartMock.map((m) => (
          <div key={m.label} className="surface p-5 rounded-2xl border bg-card shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-slate-800">{m.label}</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="my-3 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{m.val}</span>
              <span className="text-[10px] text-emerald-600 font-bold">▲ Live</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">{m.text}</p>
          </div>
        ))}
      </div>

      {/* Virtual Chart Skeletons */}
      <div className="grid gap-6 md:grid-cols-2 mt-8">
        <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm min-h-[300px] flex flex-col justify-between">
          <div>
            <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-[#5B3E96]" /> Student Cohort Distribution
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Categorized by educational levels</p>
          </div>

          <div className="flex h-40 items-end gap-6 justify-around pt-6">
            {[
              { level: "JHS", h: "40%", count: 18 },
              { level: "SHS", h: "75%", count: 32 },
              { level: "Tertiary", h: "90%", count: 48 },
              { level: "Professional", h: "25%", count: 12 },
            ].map((bar) => (
              <div key={bar.level} className="flex flex-col items-center gap-2 flex-1 max-w-[50px]">
                <div
                  className="bg-[#5B3E96] w-full rounded-t-lg transition-all duration-500"
                  style={{ height: bar.h }}
                />
                <span className="text-[9px] font-bold text-slate-700">{bar.level}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm min-h-[300px] flex flex-col justify-between">
          <div>
            <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
              <PieChart className="h-4 w-4 text-[#E87A24]" /> Active Content Selections
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Most consumed catalog categories</p>
          </div>

          <div className="space-y-3">
            {[
              { cat: "Leadership & Governance", pct: "40%", width: "w-[40%]", color: "bg-[#5B3E96]" },
              { cat: "ICT Masterclass Series", pct: "30%", width: "w-[30%]", color: "bg-[#E87A24]" },
              { cat: "General Academic Materials", pct: "20%", width: "w-[20%]", color: "bg-blue-600" },
              { cat: "Third-Party Novels", pct: "10%", width: "w-[10%]", color: "bg-slate-500" },
            ].map((row) => (
              <div key={row.cat} className="space-y-1">
                <div className="flex justify-between text-[10px] font-semibold text-slate-700">
                  <span>{row.cat}</span>
                  <span>{row.pct}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${row.color} ${row.width}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

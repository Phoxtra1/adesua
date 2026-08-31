import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { callAdminFn } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";
import { Building2, Search, ShieldCheck, ShieldX, PauseCircle, Users, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Partner = {
  id: string;
  institution_id: string | null;
  name: string;
  type: string;
  region: string | null;
  country: string | null;
  contact_email: string | null;
  status: "pending" | "approved" | "suspended" | "rejected";
  plan: string;
  license_seats: number;
  license_expires_at: string | null;
  seats_used: number;
  unlimited: boolean;
  expired: boolean;
  admins: number;
  staff: number;
  learners: number;
  license_active: boolean;
};

const STATUS_STYLE: Record<string, string> = {
  approved: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  suspended: "bg-slate-100 text-slate-700",
  rejected: "bg-rose-50 text-rose-700",
};

export default function AdminPartners() {
  const [rows, setRows] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const [plan, setPlan] = useState("none");
  const [seats, setSeats] = useState("0");
  const [expires, setExpires] = useState("");

  const deleteInstitution = async (inst: Partner) => {
    if (!confirm(`Are you sure you want to delete institution "${inst.name}"? This action cannot be undone.`)) return;
    setBusy(true);
    try {
      await callAdminFn("institution-admin", { action: "delete", institution_id: inst.id });
      toast.success(`Institution "${inst.name}" removed.`);
      setActiveId(null);
      await load();
    } catch (e: any) {
      toast.error(e.message ?? "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await callAdminFn<{ institutions: Partner[] }>("institution-admin", { action: "list" });
      setRows(res.institutions ?? []);
    } catch (e: any) {
      toast.error(e.message ?? "Could not load institutions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const active = useMemo(() => rows.find((r) => r.id === activeId) ?? null, [rows, activeId]);

  const openPartner = async (row: Partner) => {
    setActiveId(row.id);
    setPlan(row.plan);
    setSeats(String(row.license_seats));
    setExpires(row.license_expires_at ? row.license_expires_at.slice(0, 10) : "");
    setMembers([]);
    try {
      const res = await callAdminFn<{ members: any[] }>("institution-admin", {
        action: "members",
        institution_id: row.id,
      });
      setMembers(res.members ?? []);
    } catch {
      /* directory is optional */
    }
  };

  const mutate = async (institutionId: string, payload: Record<string, unknown>, message: string) => {
    setBusy(true);
    try {
      await callAdminFn("institution-admin", { action: "set_license", institution_id: institutionId, ...payload });
      toast.success(message);
      await load();
    } catch (e: any) {
      toast.error(e.message ?? "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveLicense = async () => {
    if (!active) return;
    await mutate(
      active.id,
      { plan, seats: Number(seats), expires_at: expires ? new Date(expires).toISOString() : null },
      "Licence updated.",
    );
  };

  const list = rows.filter((r) =>
    [r.name, r.institution_id, r.region, r.country, r.type].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <AdminLayout activeKey="partners">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Partner Institutions & Licensing</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Approve schools and colleges, then assign their plan, learner seats and licence period.
          </p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="bg-card pl-9" placeholder="Search institutions..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading institutions...</p>
      ) : list.length === 0 ? (
        <EmptyState title="No institution accounts yet" description="Registrations from schools and colleges will appear here for approval." />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="border-b bg-muted/40 font-semibold text-muted-foreground">
                  <th className="p-4">Institution</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Plan</th>
                  <th className="p-4">Seats</th>
                  <th className="p-4">People</th>
                  <th className="p-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="border-b last:border-b-0 hover:bg-muted/30">
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{r.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{r.institution_id ?? "—"}</p>
                      <p className="text-[11px] text-muted-foreground">{[r.region, r.country].filter(Boolean).join(", ")}</p>
                    </td>
                    <td className="p-4 uppercase text-[11px] font-semibold text-slate-600">{r.type}</td>
                    <td className="p-4">
                      <Badge className={`${STATUS_STYLE[r.status]} text-[10px] font-bold uppercase hover:opacity-90`}>{r.status}</Badge>
                      {r.expired && <p className="mt-1 text-[10px] font-bold text-rose-600">Licence expired</p>}
                    </td>
                    <td className="p-4 font-semibold uppercase text-slate-700">{r.plan}</td>
                    <td className="p-4 text-slate-700">
                      {r.unlimited ? `${r.seats_used} / unlimited` : `${r.seats_used} / ${r.license_seats}`}
                    </td>
                    <td className="p-4 text-slate-600">
                      {r.admins} admin · {r.staff} staff · {r.learners} learners
                    </td>
                    <td className="p-4 text-right">
                      <Button size="sm" variant="outline" className="text-[11px] font-semibold" onClick={() => openPartner(r)}>
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={!!active} onOpenChange={() => setActiveId(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif text-xl">
              <Building2 className="h-5 w-5 text-[#5B3E96]" /> {active?.name}
            </DialogTitle>
          </DialogHeader>

          {active && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  className="gap-1.5 bg-emerald-600 text-xs font-bold hover:bg-emerald-700"
                  onClick={() => mutate(active.id, { status: "approved" }, "Institution approved.")}
                >
                  <ShieldCheck className="h-4 w-4" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  className="gap-1.5 text-xs font-bold"
                  onClick={() => mutate(active.id, { status: "suspended" }, "Institution suspended.")}
                >
                  <PauseCircle className="h-4 w-4" /> Suspend
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  className="gap-1.5 text-xs font-bold text-rose-600"
                  onClick={() => mutate(active.id, { status: "rejected" }, "Institution rejected.")}
                >
                  <ShieldX className="h-4 w-4" /> Reject
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  className="gap-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  onClick={() => deleteInstitution(active)}
                >
                  <Trash2 className="h-4 w-4" /> Remove Institution
                </Button>
              </div>

              <div className="rounded-xl border bg-muted/30 p-4">
                <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">Licence</h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">Plan</Label>
                    <select
                      value={plan}
                      onChange={(e) => setPlan(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="none">None</option>
                      <option value="basic">Basic</option>
                      <option value="growth">Growth</option>
                      <option value="pro">Pro</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">Learner seats (0 = unlimited)</Label>
                    <Input type="number" min={0} value={seats} onChange={(e) => setSeats(e.target.value)} className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">Expires on</Label>
                    <Input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="h-9 text-xs" />
                  </div>
                </div>
                <Button onClick={saveLicense} disabled={busy} className="mt-4 bg-[#E87A24] text-xs font-bold hover:bg-[#0F172A]">
                  Save licence
                </Button>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {active.seats_used} learner seat(s) currently in use.
                </p>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Users className="h-4 w-4" /> Member directory
                </h4>
                {members.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No members linked yet.</p>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {members.map((m) => (
                      <li key={m.id} className="flex items-center justify-between p-3 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">{m.profiles?.name ?? "Unknown"}</p>
                          <p className="text-[11px] text-muted-foreground">{m.profiles?.email ?? m.profiles?.adesua_id ?? ""}</p>
                        </div>
                        <Badge variant="secondary" className="text-[10px] font-bold uppercase">
                          {m.role.replace("institution_", "")}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

import { useEffect, useState } from "react";
import { appwrite } from "@/lib/appwrite";
import { callAdminFn } from "@/lib/edgeFn";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BadgeCheck, CalendarClock, Infinity as InfinityIcon, ShieldAlert, Users } from "lucide-react";

export type LicenseState = {
  plan: string;
  status: string;
  seats: number;
  seats_used: number;
  seats_remaining: number;
  unlimited: boolean;
  expires_at: string | null;
  expired: boolean;
  active: boolean;
  admins: number;
  staff: number;
  learners: number;
  campuses: number;
  departments: number;
  cohorts: number;
};

export function useLicenseState(institutionId?: string, refreshKey = 0) {
  const [license, setLicense] = useState<LicenseState | null>(null);

  useEffect(() => {
    if (!institutionId) return;
    let cancelled = false;
    void (async () => {
      let data, error = null;
      try {
        const res = await callAdminFn("institution-admin", { action: "license_state", institution_id: institutionId });
        data = res;
      } catch (e: any) { error = e; }
      if (!cancelled && !error && data) setLicense(data as unknown as LicenseState);
    })();
    return () => {
      cancelled = true;
    };
  }, [institutionId, refreshKey]);

  return license;
}

export function LicensePanel({ license }: { license: LicenseState | null }) {
  if (!license) return null;

  const pct = license.unlimited
    ? 0
    : Math.min(100, Math.round((license.seats_used / Math.max(license.seats, 1)) * 100));

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg font-bold text-[#0F172A]">Licensing & Seats</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Seats are consumed by enrolled learners. Staff and administrators are unlimited.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wider">
            {license.plan === "none" ? "No plan" : `${license.plan} plan`}
          </Badge>
          {license.active ? (
            <Badge className="gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-50 text-[10px] font-bold uppercase">
              <BadgeCheck className="h-3 w-3" /> Licence active
            </Badge>
          ) : (
            <Badge className="gap-1 bg-rose-50 text-rose-700 hover:bg-rose-50 text-[10px] font-bold uppercase">
              <ShieldAlert className="h-3 w-3" /> {license.expired ? "Licence expired" : "Licence inactive"}
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Learner seats in use
            </span>
            <span>
              {license.unlimited ? (
                <span className="flex items-center gap-1 text-slate-800">
                  {license.seats_used} used · <InfinityIcon className="h-3.5 w-3.5" /> unlimited
                </span>
              ) : (
                <span className="text-slate-800">
                  {license.seats_used} / {license.seats} · {license.seats_remaining} available
                </span>
              )}
            </span>
          </div>
          <Progress value={license.unlimited ? 8 : pct} className="h-2" />
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" />
            {license.expires_at
              ? `Licence renews / expires ${new Date(license.expires_at).toLocaleDateString()}`
              : "No expiry date set — perpetual licence"}
          </p>
        </div>

        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: "Admins", value: license.admins },
            { label: "Staff", value: license.staff },
            { label: "Learners", value: license.learners },
            { label: "Campuses", value: license.campuses },
            { label: "Depts", value: license.departments },
            { label: "Cohorts", value: license.cohorts },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border bg-muted/40 p-2">
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{s.label}</dt>
              <dd className="font-serif text-lg font-bold text-[#0F172A]">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

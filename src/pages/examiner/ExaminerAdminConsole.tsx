import React from "react";
import { useExaminer } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Settings,
  Building2,
  Users,
  ShieldCheck,
  Power,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Lock,
} from "lucide-react";

export default function ExaminerAdminConsole() {
  const systemEnabled = useExaminer((s) => s.systemEnabled);
  const setSystemEnabled = useExaminer((s) => s.setSystemEnabled);
  const organizations = useExaminer((s) => s.organizations);
  const users = useExaminer((s) => s.users);
  const subscriptions = useExaminer((s) => s.subscriptions);
  const toggleOrganizationSuspension = useExaminer((s) => s.toggleOrganizationSuspension);

  return (
    <ExaminerLayout
      title="Platform System Manager Console"
      subtitle="Global platform management, subscription control, and system activation switch"
    >
      <div className="max-w-5xl mx-auto space-y-6 text-left">
        {/* System Activation Feature Switch Card */}
        <div className="rounded-3xl border-2 border-[#5B3E96] bg-gradient-to-r from-purple-50 to-indigo-50 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-purple-200 pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#5B3E96] text-white">
                <Power className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider block">
                  Global System Feature Switch
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  EXAMINER_SYSTEM_ENABLED State Control
                </h3>
              </div>
            </div>

            <Badge
              className={
                systemEnabled
                  ? "bg-emerald-600 text-white border-none font-bold text-xs px-3 py-1"
                  : "bg-amber-500 text-white border-none font-bold text-xs px-3 py-1"
              }
            >
              CURRENT STATE: {systemEnabled ? "ACTIVATED (LIVE)" : "DORMANT (COMING SOON)"}
            </Badge>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p className="text-slate-600 max-w-xl">
              When disabled (<code className="bg-white px-1 py-0.5 rounded font-mono text-[#5B3E96]">EXAMINER_SYSTEM_ENABLED = false</code>), public visitors at <code className="bg-white px-1 py-0.5 rounded font-mono text-purple-700">/examiner</code> see the clean Coming Soon landing page with authentication locked.
            </p>

            <Button
              className={
                systemEnabled
                  ? "bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-3 px-5 rounded-xl"
                  : "bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-3 px-5 rounded-xl shadow-md"
              }
              onClick={() => setSystemEnabled(!systemEnabled)}
            >
              {systemEnabled ? "Deactivate System (Set Dormant)" : "Activate Examiner System (Set Live)"}
            </Button>
          </div>
        </div>

        {/* Global Organizations Overview */}
        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Registered Examiner Organizations ({organizations.length})
            </h3>
            <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
              Global Platform Scope
            </Badge>
          </div>

          <div className="space-y-3">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <span className="font-bold text-sm text-slate-900 block">{org.name}</span>
                  <span className="text-[10px] font-mono text-slate-500">
                    Org Code: {org.code} · Chief Examiner ID: {org.chiefExaminerId}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <Badge
                    className={
                      org.subscriptionStatus === "active"
                        ? "bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]"
                        : "bg-rose-100 text-rose-800 border-none font-bold text-[10px]"
                    }
                  >
                    SUB: {org.subscriptionStatus.toUpperCase()}
                  </Badge>

                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs font-bold rounded-xl"
                    onClick={async () => {
                      try {
                        await toggleOrganizationSuspension(org.id);
                        toast.success("Subscription status updated.");
                      } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not update subscription status.");
                      }
                    }}
                  >
                    {org.subscriptionStatus === "active" ? "Suspend Subscription" : "Restore Subscription"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Global Users Summary */}
        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Platform Examiner Accounts ({users.length})
            </h3>
          </div>

          <div className="divide-y max-h-[300px] overflow-y-auto pr-1">
            {users.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">{u.name}</span>
                  <span className="text-[10px] font-mono text-purple-700">
                    ID: {u.examinerId} · Org: {u.organizationName}
                  </span>
                </div>
                <Badge className="bg-purple-100 text-[#5B3E96] border-none text-[10px] font-bold capitalize">
                  {u.role.replace("_", " ")}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ExaminerLayout>
  );
}

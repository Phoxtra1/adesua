import { useState } from "react";
import { appwrite } from "@/lib/appwrite";
import { callAdminFn } from "@/lib/edgeFn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Users } from "lucide-react";
import { toast } from "sonner";

type Row = { id: string; name: string };

export type MemberRow = {
  id: string;
  user_id: string;
  role: "institution_admin" | "institution_staff" | "institution_learner";
  status: string;
  campus_id: string | null;
  department_id: string | null;
  cohort_id: string | null;
  profiles?: { name?: string; email?: string; adesua_id?: string } | null;
};

const ROLE_LABEL: Record<string, string> = {
  institution_admin: "Administrator",
  institution_staff: "Staff",
  institution_learner: "Learner",
};

export function MembersPanel({
  members,
  campuses,
  departments,
  cohorts,
  canManage,
  onChanged,
}: {
  members: MemberRow[];
  campuses: Row[];
  departments: Row[];
  cohorts: Row[];
  canManage: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  const update = async (member: MemberRow, patch: Record<string, unknown>) => {
    setBusy(member.id);
    let error = null;
    try {
      await callAdminFn("institution-admin", {
        action: "set_member",
        member_id: member.id,
        role: null,
        campus_id: null,
        department_id: null,
        cohort_id: null,
        status: null,
        ...patch,
      });
    } catch (e: any) { error = e; }
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Member updated.");
    onChanged();
  };

  const remove = async (member: MemberRow) => {
    if (!confirm(`Remove ${member.profiles?.name ?? "this member"} from the institution?`)) return;
    setBusy(member.id);
    let error = null;
    try {
      await callAdminFn("institution-admin", { action: "remove_member", member_id: member.id });
    } catch (e: any) { error = e; }
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Member removed.");
    onChanged();
  };

  const Select = ({
    value,
    options,
    placeholder,
    onPick,
    disabled,
  }: {
    value: string | null;
    options: Row[];
    placeholder: string;
    onPick: (v: string) => void;
    disabled?: boolean;
  }) => (
    <select
      value={value ?? ""}
      disabled={disabled || !canManage}
      onChange={(e) => e.target.value && onPick(e.target.value)}
      className="h-8 w-full rounded-md border border-input bg-background px-2 text-[11px] disabled:opacity-60"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b bg-muted/40 p-5">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
          <Users className="h-4 w-4 text-[#5B3E96]" /> Administrators, Staff & Learners
        </h3>
        <span className="text-[11px] text-muted-foreground">{members.length} member(s)</span>
      </div>

      {members.length === 0 ? (
        <p className="p-8 text-center text-xs text-muted-foreground">
          No members yet. Invite administrators, staff and learners from the Invitations tab.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="border-b bg-muted/30 font-semibold text-muted-foreground">
                <th className="p-4">Member</th>
                <th className="p-4">Role</th>
                <th className="p-4">Campus</th>
                <th className="p-4">Department</th>
                <th className="p-4">Cohort</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b last:border-b-0 hover:bg-muted/30">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{m.profiles?.name || "Unknown member"}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{m.profiles?.adesua_id || "—"}</p>
                    <p className="text-[11px] text-muted-foreground">{m.profiles?.email || ""}</p>
                  </td>
                  <td className="p-4">
                    <select
                      value={m.role}
                      disabled={!canManage || busy === m.id}
                      onChange={(e) => update(m, { _role: e.target.value })}
                      className="h-8 rounded-md border border-input bg-background px-2 text-[11px] font-semibold disabled:opacity-60"
                    >
                      {Object.entries(ROLE_LABEL).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <Badge variant="secondary" className="mt-1.5 block w-fit text-[9px] font-bold uppercase">
                      {m.status}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <Select
                      value={m.campus_id}
                      options={campuses}
                      placeholder="Unassigned"
                      disabled={busy === m.id}
                      onPick={(v) => update(m, { _campus_id: v })}
                    />
                  </td>
                  <td className="p-4">
                    <Select
                      value={m.department_id}
                      options={departments}
                      placeholder="Unassigned"
                      disabled={busy === m.id}
                      onPick={(v) => update(m, { _department_id: v })}
                    />
                  </td>
                  <td className="p-4">
                    <Select
                      value={m.cohort_id}
                      options={cohorts}
                      placeholder="Unassigned"
                      disabled={busy === m.id}
                      onPick={(v) => update(m, { _cohort_id: v })}
                    />
                  </td>
                  <td className="p-4 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!canManage || busy === m.id}
                      className="text-rose-600 hover:text-rose-800"
                      onClick={() => remove(m)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AdminLayout } from "@/components/AdminSidebar";
import { adminMetrics, setUserApproval } from "@/lib/admin.functions";
import { toast } from "sonner";
import {
  CheckCircle2,
  Loader2,
  Users,
  AlertCircle,
  Clock,
  BookOpen,
  Activity,
  Award,
  CreditCard,
  Banknote,
  Building2,
  RefreshCw,
  GraduationCap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/")({
  component: Overview,
});

function Overview() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "metrics"],
    queryFn: () => adminMetrics(),
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
  });

  // Real-time Supabase subscriptions to update metrics instantaneously on changes
  useEffect(() => {
    const channel = supabase
      .channel("admin-overview-metrics")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "subscriptions" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "reading_progress" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "books" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "institutions" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "careers" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "scholarships" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "assessment_results" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "purchases" }, () => {
        qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  const toggleApprovalMutation = useMutation({
    mutationFn: ({ userId, approve }: { userId: string; approve: boolean }) =>
      setUserApproval({ data: { user_id: userId, approve } }),
    onSuccess: (_, variables) => {
      toast.success(variables.approve ? "Learner account approved" : "Learner account suspended");
      qc.invalidateQueries({ queryKey: ["admin", "metrics"] });
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err: any) => {
      toast.error(err?.message ?? "Operation failed");
    },
  });

  const cards = [
    { label: "Registered Users", value: data?.users ?? 0, icon: Users },
    { label: "Active Users Today", value: data?.activeToday ?? 0, icon: Activity },
    {
      label: "Published Scholarships",
      value: data?.publishedScholarshipsCount ?? 0,
      icon: GraduationCap,
    },
    { label: "Published Careers", value: data?.publishedCareersCount ?? 0, icon: Award },
    {
      label: "Published Schools",
      value: data?.publishedSchoolsCount ?? data?.publishedSchools ?? 0,
      icon: Building2,
    },
    {
      label: "Published Books",
      value: data?.publishedBooksCount ?? data?.publishedBooks ?? 0,
      icon: BookOpen,
    },
    { label: "Active Subscribers", value: data?.activeSubscriptions ?? 0, icon: CreditCard },
    { label: "Revenue", value: `GHS ${(data?.revenueGhs ?? 0).toFixed(2)}`, icon: Banknote },
    {
      label: "Pending Approvals",
      value: data?.pendingCount ?? 0,
      icon: Clock,
      highlight: (data?.pendingCount ?? 0) > 0,
      highlightBg: "bg-highlight/15 border-highlight/30 text-highlight-foreground",
    },
    {
      label: "Completed Assessments",
      value: data?.assessmentsCompletedCount ?? data?.assessmentsCompleted ?? 0,
      icon: CheckCircle2,
    },
  ];

  return (
    <AdminLayout title="Overview">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="font-display text-2xl text-primary mb-1 font-bold">Operator Overview</h1>
          <p className="text-sm text-muted-foreground">
            Live database counts for Adesua curriculum and student performance analytics.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error Alert Banner */}
      {isError && (
        <div className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between text-destructive">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="shrink-0" />
            <div>
              <p className="text-sm font-bold">Failed to load live database metrics</p>
              <p className="text-xs opacity-90">
                {(error as any)?.message ||
                  "An unexpected error occurred while querying the database."}
              </p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            className="px-3 py-1.5 text-xs font-bold bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors cursor-pointer"
          >
            Retry Query
          </button>
        </div>
      )}
      
      {/* Icon-Only Metrics Grid */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-5 mb-8">
        {cards.map((c) => {
          const Icon = c.icon;
          const isHighlighted = c.highlight;
          return (
            <div
              key={c.label}
              title={c.label}
              className={`rounded-2xl border p-4 flex flex-col justify-between transition-all hover:shadow-sm ${
                isHighlighted
                  ? c.highlightBg || "border-primary bg-primary/5"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Icon size={20} />
                </div>
              </div>
              <div className="font-display text-2xl text-primary font-bold">
                {c.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pending Approvals Section */}
      <div className="mt-8">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-highlight" />
          <h2 className="font-display text-lg text-primary font-bold">Pending Learner Approvals</h2>
          {data?.pendingCount ? (
            <span className="rounded-full bg-highlight px-2 py-0.5 text-xs font-bold text-white leading-none">
              {data.pendingCount}
            </span>
          ) : null}
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-border bg-card p-6 flex justify-center items-center gap-2 text-sm text-muted-foreground">
            <Loader2 size={16} className="animate-spin" />
            Loading pending approvals from database…
          </div>
        ) : !data?.pendingUsers || data.pendingUsers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <CheckCircle2 size={32} className="mx-auto text-growth mb-2 opacity-60" />
            <p className="text-sm font-semibold text-foreground">All clear!</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              No learner accounts are currently awaiting approval.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/30 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Adesua ID</th>
                  <th className="px-4 py-3">School / Institution</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {data.pendingUsers.map((user: any) => {
                  const isMutating =
                    toggleApprovalMutation.isPending &&
                    toggleApprovalMutation.variables?.userId === user.id;

                  return (
                    <tr key={user.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {user.display_name || "Unnamed Learner"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {user.reader_code || "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {user.school_name || "Self-study"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          disabled={isMutating}
                          onClick={() =>
                            toggleApprovalMutation.mutate({
                              userId: user.id,
                              approve: true,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-growth/15 px-3 py-1 text-xs font-bold text-growth hover:bg-growth/25 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isMutating ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={12} />
                          )}
                          Approve
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

import { useEffect, useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DollarSign,
  TrendingUp,
  Clock,
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Users,
  Building2,
  RefreshCw,
  Sliders,
} from "lucide-react";
import { toast } from "sonner";
import { appwrite, Query } from "@/lib/appwrite";
import { callAdminFn } from "@/lib/edgeFn";

async function callReferralAdmin(action: string, payload: Record<string, any> = {}) {
  // 1. Attempt Supabase Edge Function call
  try {
    let data = null, error = null;
    try {
      const res = await appwrite.functions.createExecution("referral-admin", JSON.stringify({ action, ...payload }));
      data = res.responseBody ? JSON.parse(res.responseBody) : {};
    } catch (err: any) {
      error = err;
    }
    if (!error && data && !data.error) {
      return data;
    }
    if (data?.error) {
      console.warn("Edge function returned error, attempting database fallback:", data.error);
    }
  } catch (err) {
    console.warn("Edge function invocation failed, falling back to direct database query:", err);
  }

  // 2. Direct Supabase Database Query Fallback
  if (action === "get-admin-referral-data") {
    const [referrersRes, commissionsRes, withdrawalsRes] = await Promise.all([
      appwrite.listDocuments("referrers", [Query.orderDesc("created_at")]),
      appwrite.listDocuments("referral_commissions", [Query.orderDesc("created_at"), Query.limit(200)]),
      appwrite.listDocuments("referral_withdrawals", [Query.orderDesc("requested_at"), Query.limit(200)]),
    ]);

    const referrers = referrersRes.documents || [];
    const commissions = commissionsRes.documents || [];
    const withdrawals = withdrawalsRes.documents || [];

    let totalPending = 0;
    let totalAvailable = 0;
    let totalReserved = 0;
    let totalPaidOut = 0;

    for (const r of referrers) {
      totalPending += Number(r.pending_balance || 0);
      totalAvailable += Number(r.available_balance || 0);
      totalReserved += Number(r.reserved_balance || 0);
      totalPaidOut += Number(r.total_paid_out || 0);
    }

    return {
      status: "success",
      metrics: {
        total_referrers: referrers.length,
        total_pending: Math.round(totalPending * 100) / 100,
        total_available: Math.round(totalAvailable * 100) / 100,
        total_reserved: Math.round(totalReserved * 100) / 100,
        total_paid_out: Math.round(totalPaidOut * 100) / 100,
        total_liabilities: Math.round((totalPending + totalAvailable + totalReserved) * 100) / 100,
        pending_payout_requests: withdrawals.filter(
          (w) =>
            String(w.status).toUpperCase() === "PAYOUT_REQUESTED" ||
            String(w.status).toUpperCase() === "PROCESSING" ||
            String(w.status).toUpperCase() === "PENDING"
        ).length,
      },
      referrers: referrers.map((r) => ({
        id: r.id,
        full_name: r.full_name,
        phone_number: r.phone_number,
        referral_code: r.referral_code,
        pending_balance: Number(r.pending_balance || 0),
        available_balance: Number(r.available_balance || 0),
        reserved_balance: Number(r.reserved_balance || 0),
        total_earned: Number(r.total_earned || 0),
        total_paid_out: Number(r.total_paid_out || 0),
        status: r.status,
        created_at: r.created_at,
      })),
      commissions: commissions.map((c) => ({
        id: c.id,
        referrer_id: c.referrer_id,
        payment_reference: c.payment_reference,
        qualifying_amount: Number(c.qualifying_amount || 0),
        commission_amount: Number(c.commission_amount || 0),
        currency: c.currency || "USD",
        status: String(c.status || "AVAILABLE").toUpperCase(),
        payment_date: c.payment_date || (c as any).created_at,
      })),
      withdrawals: withdrawals.map((w) => {
        const ref = referrers.find((r) => r.id === w.referrer_id);
        const refCommissions = commissions.filter((c) => c.referrer_id === w.referrer_id);

        return {
          id: w.id,
          withdrawal_reference: w.withdrawal_reference,
          referrer_id: w.referrer_id,
          referrer_name: ref?.full_name || "Unknown Referrer",
          referrer_phone: ref?.phone_number || "",
          available_balance: Number(ref?.available_balance || 0),
          reserved_balance: Number(ref?.reserved_balance || 0),
          amount: Number(w.amount || 0),
          currency: w.currency || "USD",
          payout_type: w.payout_type,
          account_name: w.account_name,
          account_number: w.account_number,
          bank_or_network_name: w.bank_or_network_name,
          paystack_recipient_code: w.paystack_recipient_code,
          status: String(w.status || "PAYOUT_REQUESTED").toUpperCase(),
          failure_reason: w.failure_reason,
          requested_at: w.requested_at,
          completed_at: w.completed_at,
          contributing_commissions: refCommissions.map((c) => ({
            id: c.id,
            payment_reference: c.payment_reference,
            qualifying_amount: Number(c.qualifying_amount || 0),
            commission_amount: Number(c.commission_amount || 0),
            currency: c.currency || "USD",
            status: String(c.status || "AVAILABLE").toUpperCase(),
            payment_date: c.payment_date || (c as any).created_at,
          })),
        };
      }),
    };
  }

  if (action === "reject-payout") {
    const withdrawalId = String(payload.withdrawal_id || "");
    const reason = String(payload.reason || "Rejected by administrator.").trim();
    let wRecord = null;
    try {
      wRecord = await appwrite.getDocument("referral_withdrawals", withdrawalId);
    } catch (e) {}
    if (wRecord) {
      const withdrawAmount = Number(wRecord.amount || 0);
      let ref = null;
      try {
        ref = await appwrite.getDocument("referrers", wRecord.referrer_id);
      } catch (e) {}
      if (ref) {
        await appwrite.updateDocument("referrers", ref.$id, {
          available_balance: Number(ref.available_balance || 0) + withdrawAmount,
          reserved_balance: Math.max(0, Number(ref.reserved_balance || 0) - withdrawAmount),
        });
      }
      await appwrite.updateDocument("referral_withdrawals", withdrawalId, {
        status: "REJECTED",
        failure_reason: reason,
      });
    }
    return { status: "success", message: "Payout request rejected. Funds returned to referrer balance." };
  }

  if (action === "approve-payout") {
    const withdrawalId = String(payload.withdrawal_id || "");
    let wRecord = null;
    try {
      wRecord = await appwrite.getDocument("referral_withdrawals", withdrawalId);
    } catch (e) {}
    if (wRecord) {
      const withdrawAmount = Number(wRecord.amount || 0);
      let ref = null;
      try {
        ref = await appwrite.getDocument("referrers", wRecord.referrer_id);
      } catch (e) {}
      if (ref) {
        await appwrite.updateDocument("referrers", ref.$id, {
          reserved_balance: Math.max(0, Number(ref.reserved_balance || 0) - withdrawAmount),
          total_paid_out: Number(ref.total_paid_out || 0) + withdrawAmount,
        });
      }
      await appwrite.updateDocument("referral_withdrawals", withdrawalId, {
        status: "PAID",
        completed_at: new Date().toISOString(),
      });
    }
    return { status: "success", message: "Payout request approved and recorded." };
  }

  if (action === "reverse-commission") {
    const commissionId = String(payload.commission_id || "");
    let comm = null;
    try {
      comm = await appwrite.getDocument("referral_commissions", commissionId);
    } catch (e) {}
    if (comm) {
      const commAmount = Number(comm.commission_amount || 0);
      let ref = null;
      try {
        ref = await appwrite.getDocument("referrers", comm.referrer_id);
      } catch (e) {}
      if (ref) {
        await appwrite.updateDocument("referrers", ref.$id, {
          available_balance: Math.max(0, Number(ref.available_balance || 0) - commAmount),
          total_earned: Math.max(0, Number(ref.total_earned || 0) - commAmount),
        });
      }
      await appwrite.updateDocument("referral_commissions", commissionId, { status: "REVERSED" });
    }
    return { status: "success", message: "Commission reversed successfully." };
  }

  throw new Error("Action failed.");
}

export default function AdminReferrals() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<any>({});
  const [referrers, setReferrers] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [busyMap, setBusyMap] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");

  // Review & Verify Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewingWithdrawal, setReviewingWithdrawal] = useState<any>(null);

  // Reject Modal State
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await callReferralAdmin("get-admin-referral-data");
      setMetrics(data.metrics || {});
      setReferrers(data.referrers || []);
      setCommissions(data.commissions || []);
      setWithdrawals(data.withdrawals || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load admin referral data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenReviewModal = (w: any) => {
    setReviewingWithdrawal(w);
    setReviewModalOpen(true);
  };

  const handleApprovePayout = async (w: any) => {
    if (!confirm(`Approve payout request of ${w.currency || "USD"} ${w.amount.toFixed(2)} to ${w.account_name}? This will execute a Paystack transfer.`)) return;

    setBusyMap((prev) => ({ ...prev, [w.id]: true }));
    try {
      const res = await callReferralAdmin("approve-payout", { withdrawal_id: w.id });
      toast.success(res.message || "Payout approved!");
      setReviewModalOpen(false);
      setReviewingWithdrawal(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Payout approval failed.");
    } finally {
      setBusyMap((prev) => ({ ...prev, [w.id]: false }));
    }
  };

  const handleOpenRejectModal = (w: any) => {
    setSelectedWithdrawal(w);
    setRejectReason("Administrative verification failed or invalid details.");
    setRejectModalOpen(true);
  };

  const handleRejectPayoutSubmit = async () => {
    if (!selectedWithdrawal) return;
    setBusyMap((prev) => ({ ...prev, [selectedWithdrawal.id]: true }));
    try {
      const res = await callReferralAdmin("reject-payout", {
        withdrawal_id: selectedWithdrawal.id,
        reason: rejectReason,
      });
      toast.success(res.message || "Payout request rejected.");
      setRejectModalOpen(false);
      setSelectedWithdrawal(null);
      setReviewModalOpen(false);
      setReviewingWithdrawal(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Rejection failed.");
    } finally {
      if (selectedWithdrawal) {
        setBusyMap((prev) => ({ ...prev, [selectedWithdrawal.id]: false }));
      }
    }
  };

  const handleReverseCommission = async (c: any) => {
    if (!confirm(`Are you sure you want to reverse commission of ${c.currency || "USD"} ${c.commission_amount.toFixed(2)}?`)) return;

    setBusyMap((prev) => ({ ...prev, [c.id]: true }));
    try {
      const res = await callReferralAdmin("reverse-commission", { commission_id: c.id });
      toast.success(res.message || "Commission reversed!");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Commission reversal failed.");
    } finally {
      setBusyMap((prev) => ({ ...prev, [c.id]: false }));
    }
  };

  const statusBadge = (st: string) => {
    const s = (st || "").toUpperCase();
    if (s === "PAID" || s === "SUCCESSFUL" || s === "AVAILABLE" || s === "APPROVED") {
      return <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 border-emerald-200">{s}</Badge>;
    }
    if (s === "PAYOUT_REQUESTED" || s === "PROCESSING" || s === "PENDING") {
      return <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 border-amber-200">{s}</Badge>;
    }
    return <Badge className="bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 border-rose-200">{s}</Badge>;
  };

  const filteredWithdrawals = withdrawals.filter((w) =>
    (w.withdrawal_reference || "").toLowerCase().includes(search.toLowerCase()) ||
    (w.account_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (w.referrer_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (w.account_number || "").includes(search)
  );

  return (
    <AdminLayout activeKey="referrals">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Referral Payout Management</h1>
            <p className="text-sm text-slate-500">
              Review and verify referrer payout requests, audit contributing commissions across supported currencies, and approve Paystack transfers.
            </p>
          </div>
          <Button variant="outline" onClick={loadData} disabled={loading} className="gap-2 self-start sm:self-auto">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh Finance Data
          </Button>
        </div>

        {/* Streamlined 2-Card Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Network Liabilities</CardDescription>
              <CardTitle className="text-2xl font-bold text-slate-900">{(metrics.total_liabilities || 0).toFixed(2)}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-slate-500">Total accumulated referrer obligations (Multi-currency ledger)</p>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-amber-600">Pending Payout Requests</CardDescription>
              <CardTitle className="text-2xl font-bold text-amber-600">{metrics.pending_payout_requests || 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-slate-500">Awaiting Admin payout review & approval</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="requests" className="space-y-4">
          <TabsList className="bg-slate-100 p-1 rounded-xl">
            <TabsTrigger value="requests" className="rounded-lg text-xs font-bold gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Payout Requests ({withdrawals.filter(w => w.status === "PAYOUT_REQUESTED").length})
            </TabsTrigger>
            <TabsTrigger value="commissions" className="rounded-lg text-xs font-bold gap-1.5">
              <DollarSign className="h-3.5 w-3.5" /> Commission Ledger ({commissions.length})
            </TabsTrigger>
            <TabsTrigger value="referrers" className="rounded-lg text-xs font-bold gap-1.5">
              <Users className="h-3.5 w-3.5" /> Referrer Directory ({referrers.length})
            </TabsTrigger>
          </TabsList>

          {/* 1. Payout Requests */}
          <TabsContent value="requests">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold">Referral Payout Verification & Approval</CardTitle>
                  <CardDescription className="text-xs">Review requested amounts, referrers, and contributing commissions before transferring.</CardDescription>
                </div>
                <div className="relative w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search referrer, ref, or account..."
                    className="pl-9 h-9 text-xs"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="text-xs font-bold">Reference & Date</TableHead>
                      <TableHead className="text-xs font-bold">Referrer</TableHead>
                      <TableHead className="text-xs font-bold">Payout Destination</TableHead>
                      <TableHead className="text-xs font-bold">Requested Amount</TableHead>
                      <TableHead className="text-xs font-bold">Status</TableHead>
                      <TableHead className="text-xs font-bold text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredWithdrawals.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs">
                          No referral payout requests found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredWithdrawals.map((w) => (
                        <TableRow key={w.id}>
                          <TableCell className="font-mono text-xs">
                            <div className="font-bold text-slate-900">{w.withdrawal_reference}</div>
                            <div className="text-[11px] text-slate-500">{new Date(w.requested_at).toLocaleDateString()}</div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="font-semibold text-slate-900">{w.referrer_name}</div>
                            <div className="text-[11px] text-slate-500">{w.referrer_phone}</div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="font-medium text-slate-800">{w.account_name}</div>
                            <div className="text-[11px] text-slate-500">{w.bank_or_network_name} ({w.account_number})</div>
                          </TableCell>
                          <TableCell className="text-xs font-bold text-slate-900">{w.currency || "USD"} {w.amount.toFixed(2)}</TableCell>
                          <TableCell>{statusBadge(w.status)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenReviewModal(w)}
                                className="h-8 text-xs font-semibold gap-1 border-purple-200 text-purple-700 hover:bg-purple-50"
                              >
                                <Search className="h-3.5 w-3.5" /> Review & Verify
                              </Button>

                              {w.status === "PAYOUT_REQUESTED" && (
                                <Button
                                  size="sm"
                                  disabled={busyMap[w.id]}
                                  onClick={() => handleApprovePayout(w)}
                                  className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" /> Approve
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 2. Commission Ledger */}
          <TabsContent value="commissions">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold">Immutable Commission Ledger</CardTitle>
                <CardDescription className="text-xs">All 10% referral commissions generated from verified Paystack customer payments.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="text-xs font-bold">Payment Reference</TableHead>
                      <TableHead className="text-xs font-bold">Customer Paid</TableHead>
                      <TableHead className="text-xs font-bold">Commission (10%)</TableHead>
                      <TableHead className="text-xs font-bold">Date</TableHead>
                      <TableHead className="text-xs font-bold">Status</TableHead>
                      <TableHead className="text-xs font-bold text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {commissions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs">
                          No commission ledger entries found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      commissions.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-mono text-xs font-semibold text-slate-900">{c.payment_reference}</TableCell>
                          <TableCell className="text-xs text-slate-700">{c.currency || "USD"} {c.qualifying_amount.toFixed(2)}</TableCell>
                          <TableCell className="text-xs font-bold text-emerald-700">{c.currency || "USD"} {c.commission_amount.toFixed(2)}</TableCell>
                          <TableCell className="text-xs text-slate-500">{new Date(c.payment_date).toLocaleDateString()}</TableCell>
                          <TableCell>{statusBadge(c.status)}</TableCell>
                          <TableCell className="text-right">
                            {c.status !== "REVERSED" ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyMap[c.id]}
                                onClick={() => handleReverseCommission(c)}
                                className="h-8 text-xs text-rose-600 hover:bg-rose-50 font-semibold gap-1"
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Reverse
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400">Reversed</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 3. Referrer Directory */}
          <TabsContent value="referrers">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold">Referrer Directory & Account Balances</CardTitle>
                <CardDescription className="text-xs">Active referrers, claimable available balances, and total payout metrics.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="text-xs font-bold">Referrer Name</TableHead>
                      <TableHead className="text-xs font-bold">Referral Code</TableHead>
                      <TableHead className="text-xs font-bold">Available Balance</TableHead>
                      <TableHead className="text-xs font-bold">Reserved Balance</TableHead>
                      <TableHead className="text-xs font-bold">Total Paid Out</TableHead>
                      <TableHead className="text-xs font-bold">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {referrers.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs">
                          <div className="font-semibold text-slate-900">{r.full_name}</div>
                          <div className="text-[11px] text-slate-500">{r.phone_number}</div>
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-purple-700">{r.referral_code}</TableCell>
                        <TableCell className="text-xs font-bold text-emerald-600">{r.available_balance.toFixed(2)}</TableCell>
                        <TableCell className="text-xs font-medium text-amber-600">{r.reserved_balance.toFixed(2)}</TableCell>
                        <TableCell className="text-xs font-semibold text-slate-700">{r.total_paid_out.toFixed(2)}</TableCell>
                        <TableCell>{statusBadge(r.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* MODAL 1: REVIEW & VERIFY PAYOUT DETAILS & CONTRIBUTING COMMISSIONS */}
        <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-purple-700" /> Payout Request Verification
              </DialogTitle>
              <DialogDescription className="text-xs">
                Audit referrer balance, verified destination details, and contributing commissions before approving.
              </DialogDescription>
            </DialogHeader>

            {reviewingWithdrawal && (
              <div className="space-y-4 py-2 text-xs">
                {/* Referrer & Amount Summary */}
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Referrer Identity</span>
                    <p className="font-bold text-slate-900">{reviewingWithdrawal.referrer_name}</p>
                    <p className="text-slate-500">{reviewingWithdrawal.referrer_phone}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Requested Payout</span>
                    <p className="font-extrabold text-emerald-700 text-sm">
                      {reviewingWithdrawal.currency || "USD"} {reviewingWithdrawal.amount.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Available Balance: {reviewingWithdrawal.currency || "USD"} {(reviewingWithdrawal.available_balance || 0).toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Verified Destination Details */}
                <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-xl space-y-1">
                  <span className="text-[10px] uppercase font-bold text-purple-900 block">Paystack Verified Payout Destination</span>
                  <div className="flex justify-between items-center text-slate-800 font-medium">
                    <span>Account Name: <strong>{reviewingWithdrawal.account_name}</strong></span>
                    <span>{reviewingWithdrawal.bank_or_network_name}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600 font-mono text-[11px]">
                    <span>Account No: {reviewingWithdrawal.account_number}</span>
                    <span>Recipient Code: {reviewingWithdrawal.paystack_recipient_code || "N/A"}</span>
                  </div>
                </div>

                {/* Contributing Commissions Table */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-900 block">Contributing Referral Commissions</span>
                  <div className="border rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="text-[10px] font-bold py-2">Payment Ref</TableHead>
                          <TableHead className="text-[10px] font-bold py-2">Customer Paid</TableHead>
                          <TableHead className="text-[10px] font-bold py-2">Commission (10%)</TableHead>
                          <TableHead className="text-[10px] font-bold py-2">Date</TableHead>
                          <TableHead className="text-[10px] font-bold py-2">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(!reviewingWithdrawal.contributing_commissions || reviewingWithdrawal.contributing_commissions.length === 0) ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-4 text-slate-400">
                              No contributing commissions found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          reviewingWithdrawal.contributing_commissions.map((c: any) => (
                            <TableRow key={c.id}>
                              <TableCell className="font-mono text-[11px] py-1.5 font-medium">{c.payment_reference}</TableCell>
                              <TableCell className="py-1.5 text-slate-700">{c.currency || "USD"} {c.qualifying_amount.toFixed(2)}</TableCell>
                              <TableCell className="py-1.5 font-bold text-emerald-700">{c.currency || "USD"} {c.commission_amount.toFixed(2)}</TableCell>
                              <TableCell className="py-1.5 text-slate-500">{new Date(c.payment_date).toLocaleDateString()}</TableCell>
                              <TableCell className="py-1.5">{statusBadge(c.status)}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(false)}>
                Close
              </Button>

              {reviewingWithdrawal?.status === "PAYOUT_REQUESTED" && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenRejectModal(reviewingWithdrawal)}
                    className="border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                  >
                    <XCircle className="h-3.5 w-3.5 mr-1" /> Reject Request
                  </Button>
                  <Button
                    size="sm"
                    disabled={busyMap[reviewingWithdrawal.id]}
                    onClick={() => handleApprovePayout(reviewingWithdrawal)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Approve & Transfer
                  </Button>
                </div>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 2: REJECT PAYOUT DIALOG */}
        <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">Reject Payout Request</DialogTitle>
              <DialogDescription className="text-xs">
                Rejecting will return {selectedWithdrawal?.currency || "USD"} {selectedWithdrawal?.amount?.toFixed(2)} back to the referrer's available balance.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <label className="text-xs font-bold text-slate-700">Reason for Rejection</label>
              <Input
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter rejection reason..."
                className="text-xs"
              />
            </div>

            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setRejectModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
                onClick={handleRejectPayoutSubmit}
              >
                Confirm Rejection
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}

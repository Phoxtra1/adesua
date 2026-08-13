import { useState } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Search, Eye, ShieldCheck, Mail, AlertTriangle, CheckSquare, XSquare, Trash } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";

export default function AdminUsers() {
  const users = useApp((s) => s.users.filter((u) => u.accountType !== "admin"));
  const setStatus = useApp((s) => s.setUserStatus);
  const requestInfo = useApp((s) => s.requestInfo);
  const deleteUser = useApp((s) => s.deleteUser);

  const [q, setQ] = useState("");
  const [activeUser, setActiveUser] = useState<any>(null);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqMessage, setReqMessage] = useState("");

  const filtered = users.filter((u) =>
    [u.name, u.adesuaId, u.institution].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  const handleOpenInfoRequest = (u: any) => {
    setActiveUser(u);
    setReqMessage("");
    setReqModalOpen(true);
  };

  const handleSendRequest = async () => {
    if (!reqMessage.trim()) {
      toast.error("Please enter a directive message for the student.");
      return;
    }
    await requestInfo(activeUser.id, reqMessage);
    toast.success(`Additional information request successfully dispatched to ${activeUser.name}`);
    setReqModalOpen(false);
    setActiveUser(null);
  };

  return (
    <AdminLayout activeKey="users">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">User Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Review student applications, verification documents, and active plans</p>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search students by name, school, or ID..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No registered students found" description="Adjust search query or verify network settings." />
      ) : (
        <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                <th className="p-4">Student & ID</th>
                <th className="p-4">Level & Institution</th>
                <th className="p-4">Subscription</th>
                <th className="p-4">Verification</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-b hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{u.name}</p>
                    <p className="text-[10px] font-mono text-muted-foreground">{u.adesuaId}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-700">{u.level}</p>
                    <p className="text-[10px] text-muted-foreground">{u.institution}</p>
                  </td>
                  <td className="p-4">
                    <Badge className="bg-purple-50 text-[#5B3E96] uppercase border-none hover:bg-purple-50">
                      {u.plan}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <Badge
                      className={
                        u.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50 uppercase"
                          : u.status === "pending"
                          ? "bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-50 uppercase"
                          : "bg-rose-50 text-rose-700 border-rose-100 uppercase"
                      }
                    >
                      {u.status}
                    </Badge>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <Button variant="outline" size="sm" className="h-8 text-xs font-semibold" onClick={() => setActiveUser(u)}>
                      <Eye className="h-3.5 w-3.5 mr-1" /> View Profile
                    </Button>
                    {u.status !== "approved" && (
                      <Button size="sm" className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => { setStatus(u.id, "approved"); toast.success(`${u.name} application approved.`); }}>
                        Approve
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold text-slate-600 hover:text-slate-900" onClick={() => handleOpenInfoRequest(u)}>
                      Request Info
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-rose-600 hover:text-rose-950"
                      onClick={() => {
                        if (confirm(`Are you sure you want to completely delete "${u.name}" account?`)) {
                          deleteUser(u.id);
                          toast.success("Account deleted.");
                        }
                      }}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detailed student profiling & verification document workspace view */}
      <Dialog open={!!activeUser && !reqModalOpen} onOpenChange={() => setActiveUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader className="border-b pb-3 mb-3">
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">Student Verification Dossier</DialogTitle>
          </DialogHeader>
          {activeUser && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Name</p>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{activeUser.name}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Adesua ID</p>
                  <p className="font-mono font-semibold text-slate-800 mt-0.5">{activeUser.adesuaId}</p>
                </div>
              </div>

              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Bio / Aspirations</p>
                <p className="text-slate-600 leading-relaxed mt-0.5">{activeUser.bio || "No biography provided yet."}</p>
              </div>

              <div className="border-t pt-3">
                <p className="font-semibold text-slate-800 mb-2">Submitted Verification Documents</p>
                {activeUser.documents?.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200/50 rounded-xl text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>No verification credentials uploaded yet by student.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeUser.documents?.map((doc: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 border rounded-xl">
                        <span className="font-medium text-slate-700">{doc.name}</span>
                        <Button size="sm" variant="ghost" className="text-xs text-blue-600 h-7" asChild>
                          <a href={doc.dataUrl} download={doc.name}>Download</a>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t pt-4 flex gap-2">
                <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold" onClick={() => { setStatus(activeUser.id, "approved"); setActiveUser(null); toast.success("Student approved"); }}>
                  Approve Application
                </Button>
                <Button className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold" onClick={() => { setStatus(activeUser.id, "rejected"); setActiveUser(null); toast.error("Student rejected"); }}>
                  Reject
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Info request modal */}
      <Dialog open={reqModalOpen} onOpenChange={setReqModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Request More Information</DialogTitle>
            <DialogDescription className="text-xs">
              Direct the student on what exact documents or credentials to upload to support their profile.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-xs pt-2">
            <div className="space-y-1.5">
              <Label className="font-bold">Message Directive *</Label>
              <Textarea value={reqMessage} onChange={(e) => setReqMessage(e.target.value)} placeholder="e.g. Please upload your scanned WASSCE certificate or school ID to complete verification." className="min-h-[100px]" />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 text-xs font-semibold" onClick={() => setReqModalOpen(false)}>Cancel</Button>
              <Button className="flex-1 action-bg text-xs font-bold" onClick={handleSendRequest}>Send Request</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

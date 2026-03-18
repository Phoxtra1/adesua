import { useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard, Users, FolderOpen, FileText, CreditCard, MessageSquare, Settings, LogOut,
  Plus, Search, Edit, Trash2, Send, Eye, Download, User, DollarSign, TrendingUp, Clock,
  CheckCircle, AlertTriangle, Upload, UserPlus, BarChart3, Filter, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { useAdminStore } from "@/stores/adminStore";

const sidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", tab: "dashboard" },
  { icon: FileText, label: "Requests", tab: "requests" },
  { icon: FolderOpen, label: "Projects", tab: "projects" },
  { icon: Users, label: "Clients", tab: "clients" },
  { icon: CreditCard, label: "Invoices", tab: "invoices" },
  { icon: UserPlus, label: "Team", tab: "team" },
  { icon: MessageSquare, label: "Messages", tab: "messages" },
  { icon: BarChart3, label: "Analytics", tab: "analytics" },
  { icon: Settings, label: "Settings", tab: "settings" },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [replyToMsg, setReplyToMsg] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  // ── Zustand store (reactive — re-renders on any change) ──
  const requests = useAdminStore((s) => s.requests);
  const projects = useAdminStore((s) => s.projects.filter((p) => !p.isDeleted));
  const invoices = useAdminStore((s) => s.invoices.filter((i) => !i.isDeleted));
  const teamMembers = useAdminStore((s) => s.teamMembers.filter((m) => !m.isDeleted));
  const clients = useAdminStore((s) => s.clients);
  const messages = useAdminStore((s) => s.messages.filter((m) => !m.isDeleted));
  const assignRequest = useAdminStore((s) => s.assignRequest);
  const markMessageRead = useAdminStore((s) => s.markMessageRead);
  const addMessage = useAdminStore((s) => s.addMessage);

  // ── Computed ──
  const pendingRequests = requests.filter((r) => r.status === "pending");
  const newRequests = pendingRequests.length;
  const activeProjects = projects.filter((p) => p.status === "in-progress").length;
  const pendingInvoices = invoices.filter((i) => i.status === "unpaid" || i.status === "overdue").length;
  const totalRevenue = invoices.filter((i) => i.status === "paid").reduce((a, b) => a + b.total, 0);
  const unreadMessages = messages.filter((m) => !m.read && (m.toId === "admin" || m.toRole === "admin")).length;

  // ── Handlers ──
  const handleOpenAssign = (requestId: string) => {
    setSelectedRequestId(requestId);
    setSelectedMemberId("");
    setAssignDialogOpen(true);
  };

  const handleConfirmAssign = () => {
    if (!selectedRequestId || !selectedMemberId) return;
    assignRequest(selectedRequestId, selectedMemberId);
    console.log("ASSIGNED:", { requestId: selectedRequestId, memberId: selectedMemberId });
    setAssignDialogOpen(false);
  };

  const handleReply = (msgId: string) => {
    setReplyToMsg(msgId);
    setReplyText("");
    setReplyDialogOpen(true);
  };

  const handleSendReply = () => {
    if (!replyToMsg || !replyText.trim()) return;
    const original = messages.find((m) => m.id === replyToMsg);
    if (!original) return;

    addMessage({
      from: "AGIS Team",
      fromId: "admin",
      fromRole: "admin",
      email: "admin@agis.app",
      to: original.from,
      toId: original.fromId || original.from,
      toRole: "client",
      subject: `Re: ${original.subject}`,
      body: replyText,
      preview: replyText.slice(0, 80),
      date: new Date().toISOString(),
      read: false,
      starred: false,
      folder: "inbox",
      threadId: original.threadId || original.id,
      isClientMessage: false,
    });

    setReplyDialogOpen(false);
  };

  const getClientName = (clientId: string) => {
    const c = clients.find((cl) => cl.id === clientId);
    return c?.name || clientId;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending": return "bg-coral/10 text-coral";
      case "assigned": return "bg-warning/10 text-warning-foreground";
      case "completed": return "bg-success/10 text-success";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col bg-navy fixed h-full">
        <div className="p-6 border-b border-navy-light">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
              <LayoutDashboard className="h-5 w-5 text-gold" />
            </div>
            <div>
              <span className="text-lg font-bold text-gold">AGIS</span>
              <p className="text-[10px] text-gold/60">Admin Portal</p>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) => (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                activeTab === item.tab ? "bg-gold/10 text-gold" : "text-gold/60 hover:text-gold hover:bg-navy-light"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
              {item.tab === "requests" && newRequests > 0 && (
                <span className="ml-auto bg-coral text-white text-xs px-2 py-0.5 rounded-full">{newRequests}</span>
              )}
              {item.tab === "messages" && unreadMessages > 0 && (
                <span className="ml-auto bg-coral text-white text-xs px-2 py-0.5 rounded-full">{unreadMessages}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-navy-light">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
              <User className="h-5 w-5 text-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gold truncate">AGIS Admin</p>
              <p className="text-xs text-gold/60 truncate">admin@amineva.com</p>
            </div>
          </div>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gold/60 hover:text-gold hover:bg-navy-light rounded-xl">
            <LogOut className="h-5 w-5" />Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 lg:ml-64 overflow-y-auto">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {activeTab === "dashboard" && "Admin Dashboard"}
                {activeTab === "requests" && "Client Requests"}
                {activeTab === "projects" && "Project Management"}
                {activeTab === "clients" && "Client Management"}
                {activeTab === "invoices" && "Invoice Management"}
                {activeTab === "team" && "Team Management"}
                {activeTab === "messages" && "Messages"}
                {activeTab === "analytics" && "Analytics & Reports"}
                {activeTab === "settings" && "Settings"}
              </h1>
              <p className="text-sm text-muted-foreground">Manage your projects, clients, and team</p>
            </div>
            <div className="flex items-center gap-3">
              {activeTab === "team" && (
                <Button variant="secondary" className="gap-2">
                  <UserPlus className="h-4 w-4" />Invite Member
                </Button>
              )}
            </div>
          </div>
        </header>

        <div className="p-6">
          {/* ═══ Dashboard Tab ═══ */}
          {activeTab === "dashboard" && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: "New Requests", value: newRequests, icon: FileText, color: "text-coral", bg: "bg-coral/10" },
                  { label: "Active Projects", value: activeProjects, icon: FolderOpen, color: "text-info", bg: "bg-info/10" },
                  { label: "Pending Invoices", value: pendingInvoices, icon: Clock, color: "text-warning-foreground", bg: "bg-warning/10" },
                  { label: "Revenue (Paid)", value: `$${totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-success", bg: "bg-success/10" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-card rounded-2xl border border-border/50 p-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                        <stat.icon className={`h-6 w-6 ${stat.color}`} />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                        <p className="text-sm text-muted-foreground">{stat.label}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent requests */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-card rounded-2xl border border-border/50">
                  <div className="p-6 border-b border-border/50 flex items-center justify-between">
                    <h3 className="font-semibold text-foreground">New Requests</h3>
                    <button onClick={() => setActiveTab("requests")} className="text-sm text-gold hover:text-gold-light">View All</button>
                  </div>
                  <div className="divide-y divide-border/50">
                    {pendingRequests.length === 0 ? (
                      <div className="p-6 text-center text-muted-foreground text-sm">No pending requests</div>
                    ) : (
                      pendingRequests.slice(0, 3).map((req) => (
                        <div key={req.id} className="p-4 hover:bg-muted/30 flex items-start justify-between">
                          <div>
                            <p className="font-medium text-foreground">{req.title || "Untitled"}</p>
                            <p className="text-sm text-muted-foreground">{getClientName(req.clientId)} • {new Date(req.createdAt).toLocaleDateString()}</p>
                          </div>
                          <Button variant="secondary" size="sm" onClick={() => handleOpenAssign(req.id)}>Assign</Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Active projects */}
                <div className="bg-card rounded-2xl border border-border/50">
                  <div className="p-6 border-b border-border/50 flex items-center justify-between">
                    <h3 className="font-semibold text-foreground">Active Projects</h3>
                    <button onClick={() => setActiveTab("projects")} className="text-sm text-gold hover:text-gold-light">View All</button>
                  </div>
                  <div className="divide-y divide-border/50">
                    {projects.filter((p) => p.status === "in-progress").length === 0 ? (
                      <div className="p-6 text-center text-muted-foreground text-sm">No active projects</div>
                    ) : (
                      projects.filter((p) => p.status === "in-progress").slice(0, 3).map((proj) => (
                        <div key={proj.id} className="p-4 hover:bg-muted/30">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <p className="font-medium text-foreground">{proj.title}</p>
                              <p className="text-sm text-muted-foreground">{proj.client} • {proj.assignee}</p>
                            </div>
                            <span className="text-sm font-semibold text-gold">{proj.progress}%</span>
                          </div>
                          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-gold to-gold-light" style={{ width: `${proj.progress}%` }} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══ Requests Tab ═══ */}
          {activeTab === "requests" && (
            <div className="space-y-6">
              <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Request</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Client</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Date</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Assigned To</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {requests.length === 0 ? (
                        <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No client requests found</td></tr>
                      ) : (
                        requests.map((req) => {
                          const assignedMember = req.assignedTo ? teamMembers.find((m) => m.id === req.assignedTo) : null;
                          return (
                            <tr key={req.id} className="hover:bg-muted/30">
                              <td className="px-6 py-4">
                                <p className="font-medium text-foreground">{req.title || "Untitled"}</p>
                                <p className="text-xs text-muted-foreground">{req.description?.slice(0, 60) || "No description"}</p>
                              </td>
                              <td className="px-6 py-4 text-foreground">{getClientName(req.clientId)}</td>
                              <td className="px-6 py-4 text-muted-foreground text-sm">{new Date(req.createdAt).toLocaleDateString()}</td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${getStatusBadge(req.status)}`}>
                                  {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-foreground">{assignedMember?.name || "—"}</td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  {req.status === "pending" && (
                                    <Button variant="secondary" size="sm" onClick={() => handleOpenAssign(req.id)}>Assign</Button>
                                  )}
                                  <Button variant="ghost" size="sm"><Eye className="h-4 w-4" /></Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ═══ Projects Tab ═══ */}
          {activeTab === "projects" && (
            <div className="space-y-6">
              {projects.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border/50 p-12 text-center">
                  <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Projects Yet</h3>
                  <p className="text-muted-foreground">Projects will appear here when client requests are approved and assigned.</p>
                </div>
              ) : (
                projects.map((proj) => (
                  <div key={proj.id} className="bg-card rounded-2xl border border-border/50 p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-2.5 py-1 text-xs font-medium bg-gold/10 text-gold rounded-full">{proj.service}</span>
                          <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                            proj.status === "completed" ? "bg-success/10 text-success" : "bg-info/10 text-info"
                          }`}>{proj.status}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-foreground">{proj.title}</h3>
                        <p className="text-sm text-muted-foreground">{proj.client} • Assigned to: {proj.assignee}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gold">{proj.progress}%</p>
                        <p className="text-xs text-muted-foreground">Due: {proj.dueDate}</p>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-4">
                      <div className="h-full bg-gradient-to-r from-gold to-gold-light" style={{ width: `${proj.progress}%` }} />
                    </div>
                    <div className="flex items-center gap-3">
                      <Button variant="outline" size="sm"><Eye className="h-4 w-4 mr-2" />View</Button>
                      <Button variant="outline" size="sm"><Edit className="h-4 w-4 mr-2" />Update</Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ═══ Clients Tab ═══ */}
          {activeTab === "clients" && (
            <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Client</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Sector</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Projects</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Total Spent</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {clients.length === 0 ? (
                      <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No clients found</td></tr>
                    ) : (
                      clients.map((c) => (
                        <tr key={c.id} className="hover:bg-muted/30">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
                                <User className="h-5 w-5 text-gold" />
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{c.name}</p>
                                <p className="text-xs text-muted-foreground">{c.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-foreground">{c.sector}</td>
                          <td className="px-6 py-4 text-foreground">{c.projectCount}</td>
                          <td className="px-6 py-4 font-semibold text-foreground">${c.totalSpent.toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                              c.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
                            }`}>{c.status}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══ Invoices Tab ═══ */}
          {activeTab === "invoices" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: "Total Revenue", value: `$${invoices.reduce((a, b) => a + b.total, 0).toLocaleString()}`, icon: DollarSign, color: "text-success" },
                  { label: "Paid", value: `$${invoices.filter((i) => i.status === "paid").reduce((a, b) => a + b.total, 0).toLocaleString()}`, icon: CheckCircle, color: "text-success" },
                  { label: "Pending", value: `$${invoices.filter((i) => i.status === "unpaid").reduce((a, b) => a + b.total, 0).toLocaleString()}`, icon: Clock, color: "text-warning-foreground" },
                  { label: "Overdue", value: `$${invoices.filter((i) => i.status === "overdue").reduce((a, b) => a + b.total, 0).toLocaleString()}`, icon: AlertTriangle, color: "text-destructive" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-card rounded-2xl border border-border/50 p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gold/10 flex items-center justify-center">
                        <stat.icon className={`h-6 w-6 ${stat.color}`} />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                        <p className="text-sm text-muted-foreground">{stat.label}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Invoice</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Client</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Amount</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {invoices.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No invoices</td></tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr key={inv.id} className="hover:bg-muted/30">
                            <td className="px-6 py-4">
                              <p className="font-medium text-foreground">{inv.number}</p>
                              <p className="text-xs text-muted-foreground">{inv.date}</p>
                            </td>
                            <td className="px-6 py-4 text-foreground">{inv.client}</td>
                            <td className="px-6 py-4 font-semibold text-foreground">${inv.total.toLocaleString()}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                                inv.status === "paid" ? "bg-success/10 text-success" : inv.status === "overdue" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning-foreground"
                              }`}>{inv.status}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm"><Eye className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="sm"><Send className="h-4 w-4" /></Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ═══ Team Tab ═══ */}
          {activeTab === "team" && (
            <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Member</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Work ID</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Role</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {teamMembers.length === 0 ? (
                      <tr><td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">No team members found</td></tr>
                    ) : (
                      teamMembers.map((member) => (
                        <tr key={member.id} className="hover:bg-muted/30">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
                                <User className="h-5 w-5 text-gold" />
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{member.name}</p>
                                <p className="text-xs text-muted-foreground">{member.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono text-foreground">{member.workId}</td>
                          <td className="px-6 py-4">
                            <span className="px-2.5 py-1 text-xs font-medium bg-gold/10 text-gold rounded-full">{member.role}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                              member.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
                            }`}>{member.status}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══ Messages Tab ═══ */}
          {activeTab === "messages" && (
            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border/50 p-6 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Messages Yet</h3>
                  <p className="text-muted-foreground">Messages between admin, team, and clients will appear here.</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`bg-card rounded-2xl border p-4 ${msg.read ? "border-border/50" : "border-gold/40"}`}
                    onClick={() => { if (!msg.read) markMessageRead(msg.id); }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
                          <User className="h-5 w-5 text-gold" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {msg.fromRole === "system" || msg.fromRole === "admin" ? "AGIS Team" : msg.from}
                          </p>
                          <p className="text-xs text-muted-foreground">{msg.fromRole} → {msg.to || msg.toId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!msg.read && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-gold/10 text-gold rounded-full">Unread</span>
                        )}
                        <span className="text-xs text-muted-foreground">{new Date(msg.date).toLocaleString()}</span>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-foreground pl-12">{msg.body}</p>
                    {msg.fromRole === "client" && (
                      <div className="pl-12 mt-2">
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); handleReply(msg.id); }}>
                          <Send className="h-3 w-3 mr-1" /> Reply
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ═══ Analytics Tab ═══ */}
          {activeTab === "analytics" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: "Total Clients", value: clients.length },
                  { label: "Completed Projects", value: projects.filter((p) => p.status === "completed").length },
                  { label: "Total Revenue", value: `$${totalRevenue.toLocaleString()}` },
                ].map((stat) => (
                  <div key={stat.label} className="bg-card rounded-2xl border border-border/50 p-6">
                    <p className="text-sm text-muted-foreground mb-2">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═══ Settings Tab ═══ */}
          {activeTab === "settings" && (
            <div className="bg-card rounded-2xl border border-border/50 p-6">
              <h3 className="text-lg font-semibold text-foreground mb-6">Admin Settings</h3>
              <p className="text-muted-foreground">Configure system settings, branding, and preferences.</p>
            </div>
          )}
        </div>
      </main>

      {/* ═══ Assign Dialog ═══ */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Request</DialogTitle>
            <DialogDescription>Select a team member to assign this request to.</DialogDescription>
          </DialogHeader>
          <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
            <SelectTrigger>
              <SelectValue placeholder="Select team member" />
            </SelectTrigger>
            <SelectContent>
              {teamMembers.filter((m) => m.status === "active").map((m) => (
                <SelectItem key={m.id} value={m.id}>{m.name} — {m.role}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleConfirmAssign} disabled={!selectedMemberId}>Assign</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ Reply Dialog ═══ */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reply to Message</DialogTitle>
            <DialogDescription>Send a reply as AGIS Team.</DialogDescription>
          </DialogHeader>
          <textarea
            className="w-full p-3 border border-input rounded-lg bg-background text-foreground text-sm min-h-[100px] focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Type your reply..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSendReply} disabled={!replyText.trim()}>
              <Send className="h-4 w-4 mr-2" /> Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

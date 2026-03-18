// =============================================================================
// ClientDashboard.tsx — REFINED VERSION (no dummy data, real-time ready)
// =============================================================================
import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, FileText, FolderOpen, CreditCard, MessageSquare, Bell, Settings, LogOut,
  Plus, Search, User, Download, Eye, Send, ChevronRight, Camera, Lock, Mail, Banknote, Upload,
  CheckCircle, Clock, AlertTriangle, X, InboxIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressTracker, Stage } from "@/components/dashboard/ProgressTracker";
import { DeliverableCard, Deliverable } from "@/components/dashboard/DeliverableCard";
import { InvoiceCard, Invoice } from "@/components/dashboard/InvoiceCard";
import { NotificationList } from "@/components/dashboard/NotificationList";
import { ChatbotWidget } from "@/components/chatbot/ChatbotWidget";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useAdminStore, Invoice as StoreInvoice } from "@/stores/adminStore";
import aminevaLogo from "@/assets/amineva-logo.png";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type ProjectShape = {
  id: string;
  title: string;
  service: string;
  status: string;
  startDate: string;
  progress: number;
  stages: Array<{ id: string; title: string; status: "completed" | "current" | "pending"; date?: string }>;
};

type NotificationShape = {
  id: string;
  type: "upload" | "update" | "invoice" | "payment" | "report";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
};

// ---------------------------------------------------------------------------
// Sidebar items
// ---------------------------------------------------------------------------
const sidebarItems = [
  { icon: LayoutDashboard, label: "Overview",       tab: "overview" },
  { icon: FolderOpen,      label: "Projects",       tab: "projects" },
  { icon: FileText,        label: "Deliverables",   tab: "deliverables" },
  { icon: CreditCard,      label: "Invoices",       tab: "invoices" },
  { icon: MessageSquare,   label: "Messages",       tab: "messages" },
  { icon: Bell,            label: "Notifications",  tab: "notifications" },
  { icon: Settings,        label: "Settings",       tab: "settings" },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function ClientDashboard() {
  const {
    invoices: storeInvoices,
    projects: storeProjects,
    submitBankPaymentEvidence,
    createStripeCheckoutSession,
    messages,
    addMessage,
    createRequest,
    currentUser,
    updateUserProfile,
    sendPasswordResetEmail,
  } = useAdminStore();

  // ── State ────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab]                     = useState("overview");
  const [notificationList, setNotificationList]       = useState<NotificationShape[]>([]);
  const [selectedProject, setSelectedProject]         = useState<ProjectShape | null>(null);
  const [selectedInvoice, setSelectedInvoice]         = useState<StoreInvoice | null>(null);
  const [isInvoiceDetailOpen, setIsInvoiceDetailOpen] = useState(false);
  const [isBankPaymentOpen, setIsBankPaymentOpen]     = useState(false);
  const [bankPaymentForm, setBankPaymentForm]         = useState({
    reference: "",
    amount: 0,
    date: "",
    notes: "",
    evidenceFile: null as File | null,
  });
  const [deliverables, setDeliverables]               = useState<Deliverable[]>([]);
  const [messageInput, setMessageInput]               = useState("");
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);

  // Settings state — seeded from the authenticated user
  const [profileName,       setProfileName]       = useState(currentUser?.name  ?? "");
  const [profileImage,      setProfileImage]      = useState<string | null>(currentUser?.profileImage ?? null);
  const [isSavingProfile,   setIsSavingProfile]   = useState(false);
  const profileImageRef                           = useRef<HTMLInputElement>(null);

  const navigate = useNavigate();

  // ── Derived data (from store — zero dummy data) ──────────────────────────
  const projects: ProjectShape[] = storeProjects.map(p => ({
    id: p.id,
    title: p.title,
    service: p.service,
    status: p.status === "in-progress" ? "In Progress" : p.status === "completed" ? "Completed" : p.status,
    startDate: p.createdAt,
    progress: p.progress,
    stages: [] as ProjectShape["stages"],
  }));

  const invoices = storeInvoices.map(i => ({
    id: i.id,
    invoiceNumber: i.number,
    projectTitle: i.project,
    amount: i.total,
    currency: i.currency,
    issueDate: i.date,
    dueDate: i.dueDate,
    status: i.status as "paid" | "unpaid",
  }));

  // Only show messages where receiver is the current user (inbox) — no cross-user leakage
  const inboxMessages = messages.filter(
    m => m.folder === "inbox" && m.receiverId === currentUser?.id
  );
  const activeConversationMessages = selectedConversation
    ? messages.filter(
        m =>
          m.conversationId === selectedConversation &&
          (m.receiverId === currentUser?.id || m.senderId === currentUser?.id)
      )
    : [];

  const unreadCount    = notificationList.filter(n => !n.read).length;
  const unreadMessages = messages.filter(m => !m.read).length;

  // ── Helpers ──────────────────────────────────────────────────────────────
  const handleMarkRead = (id: string) =>
    setNotificationList(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));

  const getInvoiceStatusColor = (status: string) => {
    switch (status) {
      case "paid":    return "bg-success/10 text-success";
      case "partial": return "bg-info/10 text-info";
      case "unpaid":  return "bg-warning/10 text-warning-foreground";
      case "overdue": return "bg-destructive/10 text-destructive";
      default:        return "bg-muted text-muted-foreground";
    }
  };

  const getInvoiceStatusLabel = (invoice: StoreInvoice) => {
    if (invoice.bankPaymentEvidences?.some(e => e.status === "pending")) return "Payment Under Review";
    if (invoice.status === "partial") return "Partially Paid";
    return invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1);
  };

  const handlePayWithStripe = async (invoice: StoreInvoice) => {
    try {
      const checkoutUrl = await createStripeCheckoutSession(invoice.id);
      toast.success("Redirecting to Stripe Checkout...");
      window.open(checkoutUrl, "_blank");
    } catch {
      toast.error("Failed to create payment session");
    }
  };

  const handleSubmitBankPayment = () => {
    if (!selectedInvoice || !bankPaymentForm.reference || !bankPaymentForm.amount) {
      toast.error("Please fill in all required fields");
      return;
    }
    submitBankPaymentEvidence(selectedInvoice.id, {
      amount:      bankPaymentForm.amount,
      reference:   bankPaymentForm.reference,
      date:        bankPaymentForm.date || new Date().toISOString().split("T")[0],
      notes:       bankPaymentForm.notes,
      evidenceUrl: bankPaymentForm.evidenceFile
        ? URL.createObjectURL(bankPaymentForm.evidenceFile)
        : undefined,
    });
    toast.success("Payment evidence submitted for review");
    setIsBankPaymentOpen(false);
    setBankPaymentForm({ reference: "", amount: 0, date: "", notes: "", evidenceFile: null });
  };

  const handleSendMessage = () => {
    if (!messageInput.trim() || !currentUser) return;
    // Client-initiated messages: sender is the client, receiver is admin/system
    addMessage({
      content: messageInput.trim(),
      conversationId: selectedConversation ?? undefined,
      senderId: currentUser.id,
      senderRole: "client",
      receiverId: "admin", // Routed to admin inbox
    });
    console.log("MESSAGE SENT:", {
      senderId: currentUser.id,
      senderRole: "client",
      content: messageInput.trim(),
    });
    setMessageInput("");
  };

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setProfileImage(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      await updateUserProfile(profileName, profileImage ?? undefined);
      toast.success("Profile updated successfully");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  };

  // ── New Request handler ──────────────────────────────────────────────────
  const handleNewRequest = () => {
    if (!currentUser) {
      toast.error("You must be logged in to submit a request.");
      return;
    }
    const request = createRequest({
      title: "New Service Request",
      description: "Client-initiated request from dashboard",
    });
    if (request) {
      console.log("REQUEST CREATED:", request);
      toast.success("Request submitted! The AGIS team will review it shortly.");
      setActiveTab("messages");
    }
  };

  const handlePasswordReset = async () => {
    if (!currentUser?.email) return;
    try {
      await sendPasswordResetEmail(currentUser.email);
      toast.success("Password reset email sent! Check your inbox.");
    } catch {
      toast.error("Failed to send reset email");
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background flex">

      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside className="hidden lg:flex w-64 flex-col bg-navy border-r border-navy-light fixed h-full">
        <div className="p-6 border-b border-navy-light">
          <Link to="/" className="flex items-center gap-3">
            <img src={aminevaLogo} alt="AGIS" className="h-10 w-10" />
            <div>
              <span className="text-lg font-bold text-gold">AGIS</span>
              <p className="text-[10px] text-gold/60">Client Portal</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) => (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                activeTab === item.tab
                  ? "bg-gold/10 text-gold"
                  : "text-gold/60 hover:text-gold hover:bg-navy-light"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
              {item.tab === "notifications" && unreadCount > 0 && (
                <span className="ml-auto bg-coral text-white text-xs px-2 py-0.5 rounded-full">{unreadCount}</span>
              )}
              {item.tab === "messages" && unreadMessages > 0 && (
                <span className="ml-auto bg-coral text-white text-xs px-2 py-0.5 rounded-full">{unreadMessages}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-navy-light">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center overflow-hidden">
              {profileImage
                ? <img src={profileImage} alt="avatar" className="w-full h-full object-cover" />
                : <User className="h-5 w-5 text-gold" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gold truncate">{currentUser?.name ?? ""}</p>
              <p className="text-xs text-gold/60 truncate">{currentUser?.email ?? ""}</p>
            </div>
          </div>
          <button
            onClick={() => { toast.success("Signed out successfully"); navigate("/"); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gold/60 hover:text-gold hover:bg-navy-light rounded-xl transition-colors mt-2"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main className="flex-1 lg:ml-64 overflow-y-auto">

        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {activeTab === "overview"      && `Welcome back${currentUser?.name ? ", " + currentUser.name.split(" ")[0] : ""}`}
                {activeTab === "projects"      && "My Projects"}
                {activeTab === "deliverables"  && "Deliverables"}
                {activeTab === "invoices"      && "Invoices & Payments"}
                {activeTab === "messages"      && "Messages"}
                {activeTab === "notifications" && "Notifications"}
                {activeTab === "settings"      && "Profile Settings"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {activeTab === "overview"      && "Here's what's happening with your projects."}
                {activeTab === "projects"      && "Track progress across all your active projects."}
                {activeTab === "deliverables"  && "Download your reports, datasets, and documents."}
                {activeTab === "invoices"      && "View and pay your invoices."}
                {activeTab === "messages"      && "Communicate with the AGIS team."}
                {activeTab === "notifications" && "Stay updated on your project activities."}
                {activeTab === "settings"      && "Manage your account and preferences."}
              </p>
            </div>
            <Button variant="secondary" className="gap-2" onClick={handleNewRequest}>
              <Plus className="h-4 w-4" />
              New Request
            </Button>
          </div>
        </header>

        <div className="p-6">

          {/* ══════════════ OVERVIEW TAB ══════════════ */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              {(projects.length > 0 || invoices.length > 0 || deliverables.length > 0 || unreadMessages > 0) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {[
                    { label: "Active Projects",    value: projects.filter(p => p.status === "In Progress").length.toString(), trend: `${projects.length} total`, icon: FolderOpen },
                    { label: "Pending Invoices",   value: invoices.filter(i => i.status === "unpaid").length.toString(), trend: `$${invoices.filter(i => i.status === "unpaid").reduce((a, b) => a + b.amount, 0).toLocaleString()} due`, icon: FileText },
                    { label: "Deliverables Ready", value: deliverables.filter(d => d.status === "available").length.toString(), trend: `${deliverables.filter(d => d.status === "pending").length} pending`, icon: Download },
                    { label: "Unread Messages",    value: unreadMessages.toString(), trend: "From team", icon: MessageSquare },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 rounded-xl bg-gold/10 flex items-center justify-center">
                          <stat.icon className="h-6 w-6 text-gold" />
                        </div>
                        <span className="text-xs text-muted-foreground">{stat.trend}</span>
                      </div>
                      <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                      <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-card rounded-2xl border border-border/50 p-12 shadow-card text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
                    <LayoutDashboard className="h-8 w-8 text-gold" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">Welcome to Amineva Client Workspace</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Your overview will populate with real-time metrics once you have active projects, invoices, or deliverables.
                  </p>
                  <Link to="/dashboard/new-request">
                    <Button variant="secondary" className="gap-2">
                      <Plus className="h-4 w-4" />
                      Start Your First Project
                    </Button>
                  </Link>
                </div>
              )}

              {(projects.length > 0 || deliverables.length > 0 || invoices.length > 0 || notificationList.length > 0) && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                  <div className="xl:col-span-2 space-y-6">
                    {selectedProject ? (
                      <>
                        <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="px-2.5 py-1 text-xs font-medium bg-gold/10 text-gold rounded-full">{selectedProject.service}</span>
                                <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${selectedProject.status === "Completed" ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}>{selectedProject.status}</span>
                              </div>
                              <h2 className="text-xl font-bold text-foreground">{selectedProject.title}</h2>
                              <p className="text-sm text-muted-foreground mt-1">Project ID: {selectedProject.id} • Started {selectedProject.startDate}</p>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => setActiveTab("projects")}>View All Projects</Button>
                          </div>
                        </div>
                        <ProgressTracker stages={selectedProject.stages} title="Project Progress" />
                      </>
                    ) : projects.length > 0 ? (
                      <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card text-center">
                        <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">Select a Project</h3>
                        <p className="text-muted-foreground mb-4">Choose a project from the Projects tab to see its progress here.</p>
                        <Button variant="outline" onClick={() => setActiveTab("projects")}>View Projects</Button>
                      </div>
                    ) : null}

                    {deliverables.length > 0 && (
                      <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="text-lg font-semibold text-foreground">Recent Deliverables</h3>
                          <button onClick={() => setActiveTab("deliverables")} className="text-sm text-gold hover:text-gold-light">View All</button>
                        </div>
                        <div className="space-y-4">
                          {deliverables.slice(0, 3).map(d => (
                            <DeliverableCard key={d.id} deliverable={d} onDownload={(id) => console.log("Download:", id)} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    {invoices.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold text-foreground">Recent Invoices</h3>
                          <button onClick={() => setActiveTab("invoices")} className="text-sm text-gold hover:text-gold-light">View All</button>
                        </div>
                        <div className="space-y-4">
                          {invoices.slice(0, 2).map(invoice => (
                            <InvoiceCard key={invoice.id} invoice={invoice} onView={id => console.log("View:", id)} onPay={id => console.log("Pay:", id)} />
                          ))}
                        </div>
                      </div>
                    )}
                    {notificationList.length > 0 && (
                      <NotificationList notifications={notificationList.slice(0, 4)} onMarkRead={handleMarkRead} />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══════════════ PROJECTS TAB ══════════════ */}
          {activeTab === "projects" && (
            <div className="space-y-6">
              {projects.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border/50 p-12 shadow-card text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
                    <FolderOpen className="h-8 w-8 text-gold" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">No Projects Yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Once you submit a service request, your projects will appear here with live progress tracking.
                  </p>
                  <Link to="/dashboard/new-request">
                    <Button variant="secondary" className="gap-2">
                      <Plus className="h-4 w-4" />
                      Submit a Request
                    </Button>
                  </Link>
                </div>
              ) : (
                projects.map((project) => (
                  <div key={project.id} className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-2.5 py-1 text-xs font-medium bg-gold/10 text-gold rounded-full">{project.service}</span>
                          <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${project.status === "Completed" ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}>{project.status}</span>
                        </div>
                        <h2 className="text-xl font-bold text-foreground">{project.title}</h2>
                        <p className="text-sm text-muted-foreground mt-1">Project ID: {project.id} • Started {project.startDate}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gold">{project.progress}%</p>
                        <p className="text-xs text-muted-foreground">Complete</p>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-6">
                      <div className="h-full bg-gradient-to-r from-gold to-gold-light rounded-full transition-all duration-500" style={{ width: `${project.progress}%` }} />
                    </div>
                    <ProgressTracker stages={project.stages} title="" />
                  </div>
                ))
              )}
            </div>
          )}

          {/* ══════════════ DELIVERABLES TAB ══════════════ */}
          {activeTab === "deliverables" && (
            <div className="space-y-6">
              {deliverables.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border/50 p-12 shadow-card text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-8 w-8 text-gold" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">No Deliverables Yet</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Reports, datasets, and documents shared with you will appear here once your project is underway.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder="Search deliverables..."
                        className="w-full pl-10 pr-4 py-2 bg-muted rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50"
                      />
                    </div>
                  </div>
                  <div className="bg-card rounded-2xl border border-border/50 shadow-card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">File</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Project</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Size</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Date</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {deliverables.map((d) => (
                            <tr key={d.id} className="hover:bg-muted/30">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${d.type === "dataset" ? "bg-gold/10" : d.type === "report" ? "bg-info/10" : "bg-success/10"}`}>
                                    <FileText className={`h-5 w-5 ${d.type === "dataset" ? "text-gold" : d.type === "report" ? "text-info" : "text-success"}`} />
                                  </div>
                                  <span className="font-medium text-foreground">{d.name}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-muted-foreground">{d.projectId}</td>
                              <td className="px-6 py-4 text-muted-foreground">{d.size}</td>
                              <td className="px-6 py-4 text-muted-foreground">{d.uploadDate}</td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${d.status === "available" ? "bg-success/10 text-success" : "bg-warning/10 text-warning-foreground"}`}>
                                  {d.status === "available" ? "Available" : "Pending"}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                {d.status === "available" ? (
                                  <Button variant="ghost" size="sm" className="gap-2"><Download className="h-4 w-4" />Download</Button>
                                ) : (
                                  <span className="text-muted-foreground text-sm">Not ready</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ══════════════ INVOICES TAB ══════════════ */}
          {activeTab === "invoices" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                  <p className="text-sm text-muted-foreground mb-2">Total Paid</p>
                  <p className="text-3xl font-bold text-success">${storeInvoices.filter(i => i.status === "paid").reduce((a, b) => a + b.total, 0).toLocaleString()}</p>
                </div>
                <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                  <p className="text-sm text-muted-foreground mb-2">Pending Payment</p>
                  <p className="text-3xl font-bold text-warning-foreground">${storeInvoices.filter(i => i.status === "unpaid" || i.status === "overdue").reduce((a, b) => a + (b.total - b.amountPaid), 0).toLocaleString()}</p>
                </div>
                <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                  <p className="text-sm text-muted-foreground mb-2">Under Review</p>
                  <p className="text-3xl font-bold text-info">{storeInvoices.filter(i => i.bankPaymentEvidences?.some(e => e.status === "pending")).length}</p>
                </div>
                <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                  <p className="text-sm text-muted-foreground mb-2">Total Invoices</p>
                  <p className="text-3xl font-bold text-foreground">{storeInvoices.length}</p>
                </div>
              </div>

              {storeInvoices.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border/50 p-12 shadow-card text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
                    <CreditCard className="h-8 w-8 text-gold" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">No Invoices Yet</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">Invoices will appear here once your project is initiated.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {storeInvoices.map((invoice) => {
                    const hasPendingEvidence = invoice.bankPaymentEvidences?.some(e => e.status === "pending");
                    const remainingBalance = invoice.total - invoice.amountPaid;
                    return (
                      <div key={invoice.id} className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getInvoiceStatusColor(invoice.status)}`}>
                              <CreditCard className="h-6 w-6" />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">{invoice.number}</p>
                              <p className="text-sm text-muted-foreground">{invoice.project}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Total</p>
                              <p className="text-lg font-bold text-foreground">{invoice.currency} {invoice.total.toLocaleString()}</p>
                            </div>
                            {invoice.amountPaid > 0 && invoice.status !== "paid" && (
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">Paid</p>
                                <p className="text-lg font-bold text-success">{invoice.currency} {invoice.amountPaid.toLocaleString()}</p>
                              </div>
                            )}
                            {remainingBalance > 0 && invoice.status !== "paid" && (
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">Balance</p>
                                <p className="text-lg font-bold text-destructive">{invoice.currency} {remainingBalance.toLocaleString()}</p>
                              </div>
                            )}
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Due Date</p>
                              <p className="text-sm font-medium text-foreground">{invoice.dueDate}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`px-3 py-1.5 text-xs font-medium rounded-full ${hasPendingEvidence ? "bg-info/10 text-info" : getInvoiceStatusColor(invoice.status)}`}>
                                {getInvoiceStatusLabel(invoice)}
                              </span>
                              <Button variant="outline" size="sm" onClick={() => { setSelectedInvoice(invoice); setIsInvoiceDetailOpen(true); }}>
                                <Eye className="h-4 w-4 mr-2" />View
                              </Button>
                              {(invoice.status === "unpaid" || invoice.status === "overdue" || invoice.status === "partial") && (
                                <div className="flex gap-2">
                                  <Button variant="secondary" size="sm" onClick={() => handlePayWithStripe(invoice)} disabled={hasPendingEvidence}>
                                    <CreditCard className="h-4 w-4 mr-2" />Pay Full
                                  </Button>
                                  <Button variant="outline" size="sm" onClick={() => { setSelectedInvoice(invoice); setBankPaymentForm({ ...bankPaymentForm, amount: remainingBalance }); setIsBankPaymentOpen(true); }}>
                                    <Banknote className="h-4 w-4 mr-2" />Bank
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        {invoice.paymentHistory && invoice.paymentHistory.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-border/50">
                            <p className="text-xs font-medium text-muted-foreground mb-2">Payment History</p>
                            <div className="space-y-2">
                              {invoice.paymentHistory.map((payment, idx) => (
                                <div key={idx} className="flex items-center justify-between text-sm">
                                  <span className="text-muted-foreground">{new Date(payment.date).toLocaleDateString()} - {payment.method}</span>
                                  <span className="font-medium text-success">+{invoice.currency} {payment.amount.toLocaleString()}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {hasPendingEvidence && (
                          <div className="mt-4 p-3 bg-info/10 rounded-xl flex items-center gap-3">
                            <Clock className="h-5 w-5 text-info" />
                            <p className="text-sm text-info">Your payment evidence is being reviewed by our team.</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ══════════════ MESSAGES TAB ══════════════ */}
          {activeTab === "messages" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Conversation list */}
              <div className="lg:col-span-1 bg-card rounded-2xl border border-border/50 shadow-card overflow-hidden">
                <div className="p-4 border-b border-border/50">
                  <h3 className="font-semibold text-foreground">Conversations</h3>
                </div>
                {inboxMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                    <InboxIcon className="h-10 w-10 text-muted-foreground mb-3" />
                    <p className="text-sm font-medium text-foreground mb-1">No messages yet</p>
                    <p className="text-xs text-muted-foreground">Messages from the AGIS team will appear here.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {inboxMessages.slice(0, 10).map((msg) => (
                      <button
                        key={msg.id}
                        onClick={() => setSelectedConversation(msg.conversationId ?? msg.id)}
                        className={`w-full text-left p-4 hover:bg-muted/50 transition-colors ${!msg.read ? "bg-gold/5" : ""} ${selectedConversation === (msg.conversationId ?? msg.id) ? "bg-muted/60" : ""}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                            <User className="h-5 w-5 text-gold" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="font-medium text-foreground truncate">{msg.from}</p>
                              {!msg.read && <div className="w-2 h-2 rounded-full bg-coral" />}
                            </div>
                            <p className="text-xs text-muted-foreground">{msg.subject}</p>
                            <p className="text-sm text-muted-foreground truncate mt-1">{msg.preview}</p>
                            <p className="text-xs text-muted-foreground mt-2">{msg.date}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Message content area */}
              <div className="lg:col-span-2 bg-card rounded-2xl border border-border/50 shadow-card flex flex-col">
                {selectedConversation ? (
                  <>
                    <div className="p-4 border-b border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
                          <User className="h-5 w-5 text-gold" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">AGIS Team</p>
                          <p className="text-xs text-muted-foreground">Project Manager</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex-1 p-6 space-y-4 min-h-[400px] overflow-y-auto">
                      {activeConversationMessages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-12">
                          <MessageSquare className="h-10 w-10 text-muted-foreground mb-3" />
                          <p className="text-sm font-medium text-foreground mb-1">Start the conversation</p>
                          <p className="text-xs text-muted-foreground">Send a message below to get started.</p>
                        </div>
                      ) : (
                        activeConversationMessages.map((msg) => {
                          // FIX: Determine ownership by senderRole, NOT just senderId
                          const isOwnMessage = msg.senderRole === "client" && msg.senderId === currentUser?.id;
                          const isSystemOrAdmin = msg.senderRole === "system" || msg.senderRole === "admin";
                          // Display sender label: "AGIS Team" for system/admin, client name for own messages
                          const senderLabel = isSystemOrAdmin ? "AGIS Team" : (currentUser?.name ?? "You");
                          return (
                            <div key={msg.id} className={`flex gap-3 ${isOwnMessage ? "flex-row-reverse" : ""}`}>
                              <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                                <User className="h-4 w-4 text-gold" />
                              </div>
                              <div className={`rounded-2xl p-4 max-w-md ${isOwnMessage ? "bg-gold/10 rounded-tr-none" : "bg-muted rounded-tl-none"}`}>
                                <p className="text-[10px] font-semibold text-muted-foreground mb-1">{senderLabel}</p>
                                <p className="text-sm text-foreground">{msg.body ?? msg.preview}</p>
                                <p className="text-xs text-muted-foreground mt-2">{msg.date}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div className="p-4 border-t border-border/50">
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={messageInput}
                          onChange={(e) => setMessageInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                          placeholder="Type your message..."
                          className="flex-1 px-4 py-3 bg-muted rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50"
                        />
                        <Button variant="secondary" className="gap-2" onClick={handleSendMessage}>
                          <Send className="h-4 w-4" />Send
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center px-6">
                    <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Select a Conversation</h3>
                    <p className="text-muted-foreground text-sm">
                      {inboxMessages.length > 0
                        ? "Choose a conversation from the list to read and reply."
                        : "No messages yet. The AGIS team will reach out once your project is underway."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════════ NOTIFICATIONS TAB ══════════════ */}
          {activeTab === "notifications" && (
            <div className="max-w-3xl">
              {notificationList.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border/50 p-12 shadow-card text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
                    <Bell className="h-8 w-8 text-gold" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">All Caught Up</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    You have no notifications right now. Project updates, invoice alerts, and uploads will appear here.
                  </p>
                </div>
              ) : (
                <NotificationList notifications={notificationList} onMarkRead={handleMarkRead} />
              )}
            </div>
          )}

          {/* ══════════════ SETTINGS TAB ══════════════ */}
          {activeTab === "settings" && (
            <div className="max-w-2xl space-y-8">

              {/* Profile Information */}
              <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                <h3 className="text-lg font-semibold text-foreground mb-6">Profile Information</h3>

                <div className="flex items-center gap-6 mb-8">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full bg-gold/20 flex items-center justify-center overflow-hidden">
                      {profileImage
                        ? <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                        : <User className="h-10 w-10 text-gold" />}
                    </div>
                    <button
                      onClick={() => profileImageRef.current?.click()}
                      className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center hover:bg-secondary/80 transition-colors"
                      title="Change profile picture"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                    <input
                      ref={profileImageRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleProfileImageChange}
                    />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{currentUser?.name ?? ""}</p>
                    <p className="text-sm text-muted-foreground">{currentUser?.company ?? ""}</p>
                    {currentUser?.joinedDate && (
                      <p className="text-xs text-muted-foreground mt-1">Member since {currentUser.joinedDate}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Editable: Name */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Full Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-4 py-3 bg-muted rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gold/50"
                    />
                  </div>

                  {/* Read-only: Email */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Email Address</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="email"
                        value={currentUser?.email ?? ""}
                        disabled
                        className="flex-1 px-4 py-3 bg-muted rounded-xl text-sm text-muted-foreground cursor-not-allowed"
                      />
                      <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                        <Lock className="h-3 w-3" />View only
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Email cannot be changed. Contact support if needed.</p>
                  </div>

                  {/* Account Status */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Account Status</label>
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium bg-success/10 text-success">
                      <div className="w-2 h-2 rounded-full bg-success" />
                      Active
                    </span>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  className="mt-6"
                  onClick={handleSaveProfile}
                  disabled={isSavingProfile}
                >
                  {isSavingProfile ? "Saving…" : "Save Changes"}
                </Button>
              </div>

              {/* Password Management */}
              <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-card">
                <h3 className="text-lg font-semibold text-foreground mb-2">Password Management</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  For security, password changes are handled via a reset email sent to your registered address.
                </p>
                <Button variant="secondary" className="gap-2" onClick={handlePasswordReset}>
                  <Mail className="h-4 w-4" />
                  Send Password Reset Email
                </Button>
                <p className="text-xs text-muted-foreground mt-3">
                  A reset link will be sent to{" "}
                  <span className="font-medium text-foreground">{currentUser?.email ?? "your email"}</span>.
                </p>
              </div>

            </div>
          )}

        </div>
      </main>

      {/* ── Invoice Detail Dialog ─────────────────────────────────────────── */}
      <Dialog open={isInvoiceDetailOpen} onOpenChange={setIsInvoiceDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice {selectedInvoice?.number}</DialogTitle>
            <DialogDescription>Invoice details and payment options</DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-muted-foreground">Client</p>
                  <p className="font-semibold text-foreground">{selectedInvoice.client}</p>
                </div>
                <span className={`px-3 py-1.5 text-xs font-medium rounded-full ${getInvoiceStatusColor(selectedInvoice.status)}`}>
                  {getInvoiceStatusLabel(selectedInvoice)}
                </span>
              </div>
              <div className="bg-muted/30 rounded-xl p-4">
                <p className="text-sm font-medium text-foreground mb-3">Invoice Items</p>
                <div className="space-y-2">
                  {selectedInvoice.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{item.description} x{item.quantity}</span>
                      <span className="font-medium text-foreground">{selectedInvoice.currency} {(item.unitPrice * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="border-t border-border/50 pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span>Total</span>
                      <span>{selectedInvoice.currency} {selectedInvoice.total.toLocaleString()}</span>
                    </div>
                    {selectedInvoice.amountPaid > 0 && (
                      <>
                        <div className="flex justify-between text-success">
                          <span>Paid</span>
                          <span>- {selectedInvoice.currency} {selectedInvoice.amountPaid.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between font-bold text-destructive">
                          <span>Balance Due</span>
                          <span>{selectedInvoice.currency} {(selectedInvoice.total - selectedInvoice.amountPaid).toLocaleString()}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              {selectedInvoice.status !== "paid" && (
                <div className="bg-muted/30 rounded-xl p-4">
                  <p className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Banknote className="h-4 w-4" />Bank Transfer Details
                  </p>
                  <div className="space-y-2 text-sm">
                    {[
                      ["Bank Name",      "Guaranteed Trust Bank"],
                      ["Account Name",   "Aya Media"],
                      ["Account Number", "302118840140"],
                      ["Swift Code",     "GTBIGHAC"],
                    ].map(([label, val]) => (
                      <div key={label} className="flex justify-between">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-medium text-foreground">{val}</span>
                      </div>
                    ))}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Reference</span>
                      <span className="font-medium text-gold">{selectedInvoice.number}</span>
                    </div>
                  </div>
                </div>
              )}
              {selectedInvoice.status !== "paid" && (
                <div className="flex gap-3">
                  <Button variant="secondary" className="flex-1" onClick={() => handlePayWithStripe(selectedInvoice)}>
                    <CreditCard className="h-4 w-4 mr-2" />Pay with Stripe
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={() => { setIsInvoiceDetailOpen(false); setBankPaymentForm({ ...bankPaymentForm, amount: selectedInvoice.total - selectedInvoice.amountPaid }); setIsBankPaymentOpen(true); }}>
                    <Banknote className="h-4 w-4 mr-2" />Submit Bank Transfer
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Bank Payment Evidence Dialog ──────────────────────────────────── */}
      <Dialog open={isBankPaymentOpen} onOpenChange={setIsBankPaymentOpen}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-lg">Submit Bank Payment</DialogTitle>
            <DialogDescription className="text-sm">Invoice: {selectedInvoice?.number}</DialogDescription>
          </DialogHeader>
          <div className="bg-muted/50 rounded-lg p-3 text-xs space-y-1">
            <p className="font-medium text-foreground mb-2">Bank Details</p>
            <div className="grid grid-cols-2 gap-1">
              <span className="text-muted-foreground">Bank:</span>      <span className="text-foreground">Guaranteed Trust Bank</span>
              <span className="text-muted-foreground">Account:</span>   <span className="text-foreground">Aya Media</span>
              <span className="text-muted-foreground">Number:</span>    <span className="text-foreground font-mono">302118840140</span>
              <span className="text-muted-foreground">Swift:</span>     <span className="text-foreground font-mono">GTBIGHAC</span>
              <span className="text-muted-foreground">Reference:</span> <span className="text-gold font-medium">{selectedInvoice?.number}</span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Reference *</Label>
                <Input value={bankPaymentForm.reference} onChange={(e) => setBankPaymentForm({ ...bankPaymentForm, reference: e.target.value })} placeholder={selectedInvoice?.number || "Reference"} className="h-9 text-sm" />
              </div>
              <div>
                <Label className="text-xs">Amount ({selectedInvoice?.currency}) *</Label>
                <Input type="number" value={bankPaymentForm.amount} onChange={(e) => setBankPaymentForm({ ...bankPaymentForm, amount: parseFloat(e.target.value) || 0 })} className="h-9 text-sm" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Balance due: {selectedInvoice?.currency} {((selectedInvoice?.total || 0) - (selectedInvoice?.amountPaid || 0)).toLocaleString()}
            </p>
            <div>
              <Label className="text-xs">Payment Date</Label>
              <Input type="date" value={bankPaymentForm.date} onChange={(e) => setBankPaymentForm({ ...bankPaymentForm, date: e.target.value })} className="h-9 text-sm" />
            </div>
            <div>
              <Label className="text-xs">Receipt/Evidence</Label>
              <label className="block border border-dashed border-border hover:border-gold/50 rounded-lg p-3 text-center cursor-pointer transition-colors mt-1">
                <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setBankPaymentForm({ ...bankPaymentForm, evidenceFile: e.target.files?.[0] || null })} />
                {bankPaymentForm.evidenceFile ? (
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle className="h-4 w-4 text-success" />
                    <span className="text-xs text-foreground truncate max-w-[200px]">{bankPaymentForm.evidenceFile.name}</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Click to upload</span>
                  </div>
                )}
              </label>
            </div>
            <div>
              <Label className="text-xs">Notes (Optional)</Label>
              <Textarea value={bankPaymentForm.notes} onChange={(e) => setBankPaymentForm({ ...bankPaymentForm, notes: e.target.value })} placeholder="Additional details..." rows={2} className="text-sm resize-none" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setIsBankPaymentOpen(false)}>Cancel</Button>
              <Button variant="secondary" size="sm" className="flex-1" onClick={handleSubmitBankPayment}>Submit</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ChatbotWidget />
    </div>
  );
}

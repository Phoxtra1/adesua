import { useState, useMemo } from "react";
import { Eye, Inbox, FolderOpen } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminStore } from "@/stores/adminStore";

const stages = ["not-started", "planning", "in-progress", "review", "completed", "archived"];

export default function AdminProjects() {
  const requests = useAdminStore((s) => s.requests);
  const allProjects = useAdminStore((s) => s.projects);
  const clients = useAdminStore((s) => s.clients);
  const allTeamMembers = useAdminStore((s) => s.teamMembers);
  const serviceCategories = useAdminStore((s) => s.serviceCategories);
  const assignRequest = useAdminStore((s) => s.assignRequest);

  const projects = useMemo(() => allProjects.filter((p) => !p.isDeleted), [allProjects]);
  const teamMembers = useMemo(() => allTeamMembers.filter((m) => !m.isDeleted), [allTeamMembers]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterClient, setFilterClient] = useState("all");

  // Request assignment dialog
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<typeof requests[0] | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState("");

  // Project view dialog
  const [viewProject, setViewProject] = useState<typeof projects[0] | null>(null);

  // ── Pending requests (not yet assigned) ──
  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === "pending"),
    [requests]
  );

  // ── Assigned requests (for reference) ──
  const assignedRequests = useMemo(
    () => requests.filter((r) => r.status === "assigned"),
    [requests]
  );

  // ── Filtered projects ──
  const clientProjects = useMemo(() => projects.filter((p) => !p.isInternal), [projects]);

  const filteredProjects = useMemo(() => {
    return clientProjects.filter((p) => {
      const matchesSearch =
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.client.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === "all" || p.status === filterStatus;
      const matchesClient = filterClient === "all" || p.clientId === filterClient;
      return matchesSearch && matchesStatus && matchesClient;
    });
  }, [clientProjects, searchQuery, filterStatus, filterClient]);

  // ── Helpers ──
  const getClientName = (clientId: string) =>
    clients.find((c) => c.id === clientId)?.name ?? clientId;

  const getMemberName = (memberId: string) =>
    teamMembers.find((m) => m.id === memberId)?.name ?? memberId;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-success/10 text-success";
      case "in-progress": return "bg-info/10 text-info";
      case "review": return "bg-warning/10 text-warning-foreground";
      case "not-started": return "bg-muted text-muted-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-destructive/10 text-destructive";
      case "medium": return "bg-warning/10 text-warning-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getServiceName = (serviceId: string) => {
    for (const category of serviceCategories) {
      const service = category.services.find((s) => s.id === serviceId);
      if (service) return service.title;
    }
    return serviceId;
  };

  // ── Assign handler ──
  const openAssignDialog = (req: typeof requests[0]) => {
    setSelectedRequest(req);
    setSelectedMemberId("");
    setAssignDialogOpen(true);
  };

  const handleConfirmAssign = () => {
    if (selectedRequest && selectedMemberId) {
      assignRequest(selectedRequest.id, selectedMemberId);
      console.log("REQUEST ASSIGNED:", selectedRequest.id, "→", selectedMemberId);
      setAssignDialogOpen(false);
      setSelectedRequest(null);
    }
  };

  return (
    <AdminLayout title="Projects">
      <Tabs defaultValue="requests" className="space-y-6">
        <TabsList>
          <TabsTrigger value="requests" className="gap-2">
            <Inbox className="w-4 h-4" />
            Incoming Requests
            {pendingRequests.length > 0 && (
              <span className="ml-1 rounded-full bg-destructive px-2 py-0.5 text-xs text-destructive-foreground">
                {pendingRequests.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="projects" className="gap-2">
            <FolderOpen className="w-4 h-4" />
            All Projects
          </TabsTrigger>
        </TabsList>

        {/* ═══════════════ TAB: INCOMING REQUESTS ═══════════════ */}
        <TabsContent value="requests" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Client service requests land here first. Assign a team member to begin work.
          </p>

          {pendingRequests.length === 0 && assignedRequests.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-12 text-center text-muted-foreground">
              No incoming requests yet.
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium">Request</th>
                    <th className="text-left px-6 py-4 text-sm font-medium">Client</th>
                    <th className="text-left px-6 py-4 text-sm font-medium">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-medium">Assigned To</th>
                    <th className="text-left px-6 py-4 text-sm font-medium">Date</th>
                    <th className="text-left px-6 py-4 text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[...pendingRequests, ...assignedRequests].map((req) => (
                    <tr key={req.id} className="border-t border-border/30 hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium">
                        {req.title || "Untitled Request"}
                        {req.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            {req.description}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">{getClientName(req.clientId)}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 text-xs rounded-full font-medium ${
                            req.status === "pending"
                              ? "bg-warning/10 text-warning-foreground"
                              : "bg-info/10 text-info"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {req.assignedTo ? getMemberName(req.assignedTo) : "—"}
                      </td>
                      <td className="px-6 py-4 text-xs text-muted-foreground">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        {req.status === "pending" ? (
                          <Button size="sm" onClick={() => openAssignDialog(req)}>
                            Assign
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Assigned</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* ═══════════════ TAB: ALL PROJECTS ═══════════════ */}
        <TabsContent value="projects" className="space-y-6">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-64">
              <Input
                placeholder="Search by project title or client..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-3"
              />
            </div>
            <Select value={filterClient} onValueChange={setFilterClient}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by client" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Clients</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {stages.map((s) => (
                  <SelectItem key={s} value={s}>{s.replace("-", " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-6 py-4 text-sm font-medium">Project</th>
                  <th className="text-left px-6 py-4 text-sm font-medium">Client</th>
                  <th className="text-left px-6 py-4 text-sm font-medium">Status</th>
                  <th className="text-left px-6 py-4 text-sm font-medium">Priority</th>
                  <th className="text-left px-6 py-4 text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.length ? (
                  filteredProjects.map((project) => (
                    <tr key={project.id} className="border-t border-border/30 hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium">{project.title}</td>
                      <td className="px-6 py-4 text-sm">{project.client}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-xs rounded-full font-medium ${getStatusColor(project.status)}`}>
                          {project.status.replace("-", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-xs rounded-full font-medium ${getPriorityColor(project.priority)}`}>
                          {project.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Button size="sm" variant="ghost" onClick={() => setViewProject(project)}>
                          <Eye className="w-4 h-4 mr-1" /> View
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No projects found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      {/* ═══════════ ASSIGN REQUEST DIALOG ═══════════ */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Request to Team Member</DialogTitle>
            <DialogDescription>
              Select a team member to handle this client request.
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/50 p-3 space-y-1 text-sm">
                <p><strong>Title:</strong> {selectedRequest.title || "Untitled"}</p>
                <p><strong>Client:</strong> {getClientName(selectedRequest.clientId)}</p>
                {selectedRequest.description && (
                  <p><strong>Description:</strong> {selectedRequest.description}</p>
                )}
              </div>

              <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {teamMembers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} — {m.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                onClick={handleConfirmAssign}
                disabled={!selectedMemberId}
                className="w-full"
              >
                Confirm Assignment
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══════════ VIEW PROJECT DIALOG ═══════════ */}
      <Dialog open={!!viewProject} onOpenChange={() => setViewProject(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Project Details</DialogTitle>
            <DialogDescription>View project information</DialogDescription>
          </DialogHeader>
          {viewProject && (
            <div className="space-y-3 text-sm">
              <p><strong>Title:</strong> {viewProject.title}</p>
              <p><strong>Client:</strong> {viewProject.client}</p>
              <p><strong>Status:</strong> {viewProject.status}</p>
              <p><strong>Priority:</strong> {viewProject.priority}</p>
              {viewProject.service && (
                <p><strong>Service:</strong> {getServiceName(viewProject.service)}</p>
              )}
              <p><strong>Progress:</strong> {viewProject.progress}%</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

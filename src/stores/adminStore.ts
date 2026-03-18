import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types
export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  sector: string;
  type: "organization" | "individual";
  status: "active" | "inactive";
  projectCount: number;
  totalSpent: number;
  createdAt: string;
  profileImage?: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  deliveryTimeline: string;
  basePrice?: number;
}

export interface ServiceCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  services: ServiceItem[];
}

export interface ProjectTask {
  id: string;
  title: string;
  completed: boolean;
  assignee?: string;
  dueDate?: string;
}

// Simplified workflow stages for Field/Agent view - Mandatory stages
export const FIELD_WORKFLOW_STAGES = [
  "Request Received",
  "Site Visits Scheduled",
  "Evidences",
  "Reporting",
  "Final Report Submitted"
];

// Service-specific workflow stages
export const SERVICE_WORKFLOW_STAGES: Record<string, string[]> = {
  "Data & Insights": [
    "Request Received",
    "Data Collection Planning",
    "Data Collection in Progress",
    "Data Cleaning & Processing",
    "Analysis Ongoing",
    "Draft Report Ready",
    "Review & Validation",
    "Final Report Delivered"
  ],
  "Field Project Inspections": FIELD_WORKFLOW_STAGES,
  "Strategic Assessments": [
    "Request Received",
    "Feasibility Planning",
    "Due Diligence Investigation",
    "Risk Mapping",
    "Environmental Scanning",
    "Strategy Development",
    "Final Assessment Delivery"
  ],
  "Documentation": [
    "Request Received",
    "Document Planning",
    "Drafting in Progress",
    "Content Review",
    "Editing & Proofreading",
    "Client Review",
    "Final Document Delivery"
  ]
};

// Role permissions configuration
export const ROLE_PERMISSIONS: Record<string, {
  canViewProjects: boolean;
  canAssignTasks: boolean;
  canViewInvoices: boolean;
  canApprovePayments: boolean;
  canUploadEvidence: boolean;
  canCollectData: boolean;
  canAnalyzeData: boolean;
  canDraftDocuments: boolean;
  canManageMessages: boolean;
  canViewAllTasks: boolean;
  canCommunicateWithClients: boolean;
  visibleTabs: string[];
}> = {
  "Super Admin": {
    canViewProjects: true,
    canAssignTasks: true,
    canViewInvoices: true,
    canApprovePayments: true,
    canUploadEvidence: true,
    canCollectData: true,
    canAnalyzeData: true,
    canDraftDocuments: true,
    canManageMessages: true,
    canViewAllTasks: true,
    canCommunicateWithClients: true,
    visibleTabs: ["overview", "projects", "tasks", "messages", "profile"]
  },
  "Project Facilitator": {
    canViewProjects: true,
    canAssignTasks: true,
    canViewInvoices: false,
    canApprovePayments: false,
    canUploadEvidence: true,
    canCollectData: false,
    canAnalyzeData: false,
    canDraftDocuments: false,
    canManageMessages: true,
    canViewAllTasks: true,
    canCommunicateWithClients: false,
    visibleTabs: ["overview", "projects", "tasks", "messages", "profile"]
  },
  "Analyst": {
    canViewProjects: true,
    canAssignTasks: false,
    canViewInvoices: false,
    canApprovePayments: false,
    canUploadEvidence: true,
    canCollectData: false,
    canAnalyzeData: true,
    canDraftDocuments: true,
    canManageMessages: false,
    canViewAllTasks: false,
    canCommunicateWithClients: false,
    visibleTabs: ["overview", "tasks", "messages", "profile"]
  },
  "CFO": {
    canViewProjects: true,
    canAssignTasks: false,
    canViewInvoices: true,
    canApprovePayments: true,
    canUploadEvidence: false,
    canCollectData: false,
    canAnalyzeData: false,
    canDraftDocuments: false,
    canManageMessages: true,
    canViewAllTasks: false,
    canCommunicateWithClients: false,
    visibleTabs: ["overview", "tasks", "messages", "profile"]
  },
  "Field Agent": {
    canViewProjects: false,
    canAssignTasks: false,
    canViewInvoices: false,
    canApprovePayments: false,
    canUploadEvidence: true,
    canCollectData: true,
    canAnalyzeData: false,
    canDraftDocuments: false,
    canManageMessages: false,
    canViewAllTasks: false,
    canCommunicateWithClients: false,
    visibleTabs: ["overview", "tasks", "messages", "profile"]
  },
  "Enumerator": {
    canViewProjects: false,
    canAssignTasks: false,
    canViewInvoices: false,
    canApprovePayments: false,
    canUploadEvidence: true,
    canCollectData: true,
    canAnalyzeData: false,
    canDraftDocuments: false,
    canManageMessages: false,
    canViewAllTasks: false,
    canCommunicateWithClients: false,
    visibleTabs: ["overview", "tasks", "messages", "profile"]
  },
  "Documentation Officer": {
    canViewProjects: true,
    canAssignTasks: false,
    canViewInvoices: false,
    canApprovePayments: false,
    canUploadEvidence: true,
    canCollectData: false,
    canAnalyzeData: false,
    canDraftDocuments: true,
    canManageMessages: false,
    canViewAllTasks: false,
    canCommunicateWithClients: false,
    visibleTabs: ["overview", "tasks", "messages", "profile"]
  },
  "Customer Rep": {
    canViewProjects: true,
    canAssignTasks: false,
    canViewInvoices: false,
    canApprovePayments: false,
    canUploadEvidence: false,
    canCollectData: false,
    canAnalyzeData: false,
    canDraftDocuments: false,
    canManageMessages: true,
    canViewAllTasks: false,
    canCommunicateWithClients: true,
    visibleTabs: ["overview", "tasks", "messages", "profile"]
  }
};

export interface Project {
  id: string;
  title: string;
  clientId: string;
  client: string;
  service: string;
  serviceCategory: string;
  selectedServices: string[];
  status: "not-started" | "planning" | "in-progress" | "review" | "completed" | "archived" | "paused" | "cancelled";
  progress: number;
  assignee: string;
  assignedTeamMembers?: string[];
  priority: "low" | "medium" | "high";
  dueDate: string;
  createdAt: string;
  description?: string;
  tasks?: ProjectTask[];
  notes?: string[];
  attachments?: { name: string; url: string; uploadedAt: string }[];
  location?: string;
  duration?: string;
  sampleSize?: number;
  projectSize?: "small" | "medium" | "large" | "enterprise";
  isInternal?: boolean;
  internalApproved?: boolean;
  approvedBy?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  projectDetails?: {
    projectTitle?: string;
    projectDescription?: string;
    preferredTimeline?: string;
    sampleSize?: string;
    surveyType?: string;
    specificRequirements?: string;
    siteLocations?: string;
    duration?: string;
    additionalInfo?: string;
    keyAreasOfFocus?: string;
    format?: string;
    documentType?: string;
  };
}

export interface InvoiceLineItem {
  id: string;
  serviceId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  estimatedPrice?: number;
  confirmed: boolean;
}

export interface BankPaymentEvidence {
  id: string;
  amount: number;
  reference: string;
  date: string;
  notes?: string;
  evidenceUrl?: string;
  status: "pending" | "approved" | "rejected" | "clarification_requested";
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  clarificationMessage?: string;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  client: string;
  projectId: string;
  project: string;
  items: InvoiceLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status: "draft" | "pending" | "unpaid" | "paid" | "overdue" | "cancelled" | "partial";
  date: string;
  dueDate: string;
  paidDate?: string;
  stripeInvoiceId?: string;
  stripePaymentUrl?: string;
  stripeCheckoutSessionId?: string;
  paymentHistory?: { date: string; amount: number; method: string; reference?: string; notes?: string; confirmedBy?: string }[];
  adminConfirmed: boolean;
  bankTransferDetails?: { reference: string; date: string; notes: string };
  bankPaymentEvidences?: BankPaymentEvidence[];
  amountPaid: number;
  isDeleted?: boolean;
  deletedAt?: string;
}

export interface Message {
  id: string;
  from: string;
  fromId?: string;
  fromRole?: "client" | "admin" | "system";
  email: string;
  to?: string;
  toId?: string;
  toRole?: string;
  subject: string;
  body: string;
  preview: string;
  date: string;
  read: boolean;
  starred: boolean;
  folder: "inbox" | "sent" | "drafts" | "archive" | "trash";
  attachments?: { name: string; url: string }[];
  threadId?: string;
  isClientMessage?: boolean;
  isTeamMessage?: boolean;
  isDeleted?: boolean;
  deletedAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  workId: string;
  role: "Super Admin" | "Project Facilitator" | "Analyst" | "CFO" | "Field Agent" | "Enumerator" | "Documentation Officer" | "Customer Rep";
  idNumber?: string;
  idType?: "driver_license" | "passport" | "national_id";
  status: "active" | "inactive" | "pending";
  inviteLink?: string;
  invitedAt?: string;
  acceptedAt?: string;
  profileImage?: string;
  idVerificationImage?: string;
  idVerificationStatus?: "pending" | "verified" | "rejected";
  passwordResetRequested?: boolean;
  passwordResetReason?: string;
  passwordResetApproved?: boolean;
  lastLogin?: string;
  permissions: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
    billingAccess: boolean;
  };
  assignedProjects?: string[];
  assignedTasks?: TeamTask[];
  isDeleted?: boolean;
  deletedAt?: string;
}

export interface TeamTask {
  id: string;
  projectId: string;
  serviceId: string;
  serviceType: string;
  title: string;
  description: string;
  requirements?: string;
  deliverables?: string;
  evidenceRequired?: string;
  status: "pending" | "in-progress" | "completed" | "review";
  priority: "low" | "medium" | "high";
  dueDate?: string;
  milestones?: string[];
  assignedAt: string;
  completedAt?: string;
  notes?: TaskNote[];
  uploads?: TaskUpload[];
  stageUpdates?: { stage: string; updatedAt: string; note?: string }[];
  workflowStages?: string[];
  currentStage?: number;
}

export interface TaskNote {
  id: string;
  content: string;
  createdAt: string;
  createdBy: string;
  createdByRole?: string;
}

export interface TaskUpload {
  id: string;
  name: string;
  type: "image" | "video" | "document" | "evidence" | "dataset" | "report";
  url: string;
  size: string;
  uploadedAt: string;
  linkedToStage?: string;
  uploadedBy?: string;
  uploadedByRole?: string;
  isDeleted?: boolean;
}

export interface SystemLog {
  id: string;
  user: string;
  userId?: string;
  userRole?: string;
  action: string;
  type: "auth" | "client" | "project" | "invoice" | "message" | "settings" | "file" | "payment" | "task";
  details?: string;
  date: string;
  ipAddress?: string;
}

export interface NotificationSettings {
  email: {
    newInvoice: boolean;
    invoiceDue: boolean;
    invoicePaid: boolean;
    newMessage: boolean;
    projectUpdate: boolean;
    datasetUploaded: boolean;
    analysisComplete: boolean;
    reportAvailable: boolean;
    requestReceived: boolean;
  };
  inApp: {
    newRequest: boolean;
    invoiceViewed: boolean;
    paymentReceived: boolean;
    deadlineApproaching: boolean;
    clientMessage: boolean;
    failedPayment: boolean;
  };
}

export interface PricingFactor {
  id: string;
  name: string;
  type: "multiplier" | "fixed";
  value: number;
  appliesTo: string[];
}

// ---------------------------------------------------------------------------
// Client request type (client → admin workflow)
// ---------------------------------------------------------------------------
export interface ClientRequest {
  id: string;
  clientId: string;
  status: "pending" | "assigned" | "completed";
  assignedTo: string | null;
  createdAt: string;
  title?: string;
  description?: string;
}

// ---------------------------------------------------------------------------
// Current user type (for client portal session)
// ---------------------------------------------------------------------------
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  company?: string;
  joinedDate?: string;
  profileImage?: string;
}

// Helper functions
const generateId = () => Math.random().toString(36).substr(2, 9);
const generateInvoiceNumber = (invoices: Invoice[]) => {
  const year = new Date().getFullYear();
  const count = invoices.filter(i => i.number.includes(year.toString())).length + 1;
  return `INV-${year}-${String(count).padStart(4, '0')}`;
};

interface AdminStore {
  // Data
  clients: Client[];
  projects: Project[];
  invoices: Invoice[];
  messages: Message[];
  serviceCategories: ServiceCategory[];
  teamMembers: TeamMember[];
  systemLogs: SystemLog[];
  pricingFactors: PricingFactor[];
  requests: ClientRequest[];
  currentUser: CurrentUser | null;
  
  // Notification settings
  notificationSettings: NotificationSettings;
  
  // Computed values
  getClientById: (id: string) => Client | undefined;
  getProjectById: (id: string) => Project | undefined;
  getProjectsByClientId: (clientId: string) => Project[];
  getInvoicesByClientId: (clientId: string) => Invoice[];
  getInvoicesByProjectId: (projectId: string) => Invoice[];
  getTeamMemberById: (id: string) => TeamMember | undefined;
  getTeamMemberByRole: (role: string) => TeamMember | undefined;
  getProjectsForTeamMember: (memberId: string) => Project[];
  getTasksForTeamMember: (memberId: string) => TeamTask[];
  getMessagesForRole: (role: string, memberId: string) => Message[];
  getActiveProjects: () => Project[];
  getActiveInvoices: () => Invoice[];
  getActiveMessages: () => Message[];
  getActiveTeamMembers: () => TeamMember[];
  
  // Client actions
  addClient: (client: Omit<Client, 'id' | 'projectCount' | 'totalSpent' | 'createdAt'>) => void;
  updateClient: (id: string, data: Partial<Client>) => void;
  toggleClientStatus: (id: string) => void;
  deleteClient: (id: string) => void;
  
  // Project actions
  addProject: (project: Omit<Project, 'id' | 'createdAt'>) => void;
  updateProject: (id: string, data: Partial<Project>) => void;
  updateProjectStatus: (id: string, status: Project['status']) => void;
  deleteProject: (id: string) => void;
  assignProjectToTeam: (projectId: string, memberIds: string[]) => void;
  approveInternalProject: (projectId: string, approvedBy: string) => void;
  
  // Invoice actions
  addInvoice: (invoice: Omit<Invoice, 'id' | 'number' | 'amountPaid'>) => void;
  updateInvoice: (id: string, data: Partial<Invoice>) => void;
  confirmInvoicePrices: (id: string) => void;
  markInvoicePaid: (id: string, paymentDetails: { method: string; reference?: string; notes?: string; amount?: number }) => void;
  deleteInvoice: (id: string) => void;
  softDeleteInvoice: (id: string) => void;
  submitBankPaymentEvidence: (invoiceId: string, evidence: Omit<BankPaymentEvidence, 'id' | 'status' | 'submittedAt'>) => void;
  approveBankPayment: (invoiceId: string, evidenceId: string, amount: number) => void;
  rejectBankPayment: (invoiceId: string, evidenceId: string, reason: string) => void;
  requestClarification: (invoiceId: string, evidenceId: string, message: string) => void;
  createStripeCheckoutSession: (invoiceId: string) => Promise<string>;
  
  // Message actions
  addMessage: (message: Omit<Message, 'id'>) => void;
  markMessageRead: (id: string) => void;
  toggleMessageStar: (id: string) => void;
  moveMessage: (id: string, folder: Message['folder']) => void;
  deleteMessage: (id: string) => void;
  softDeleteMessage: (id: string) => void;
  
  // Service actions
  addServiceCategory: (category: Omit<ServiceCategory, 'id'>) => void;
  updateServiceCategory: (id: string, data: Partial<ServiceCategory>) => void;
  deleteServiceCategory: (id: string) => void;
  addService: (categoryId: string, service: Omit<ServiceItem, 'id'>) => void;
  updateService: (categoryId: string, serviceId: string, data: Partial<ServiceItem>) => void;
  deleteService: (categoryId: string, serviceId: string) => void;
  
  // Team actions
  addTeamMember: (member: Omit<TeamMember, 'id' | 'inviteLink' | 'invitedAt'>) => void;
  updateTeamMember: (id: string, data: Partial<TeamMember>) => void;
  toggleTeamMemberStatus: (id: string) => void;
  deleteTeamMember: (id: string) => void;
  softDeleteTeamMember: (id: string) => void;
  assignTaskToMember: (memberId: string, task: Omit<TeamTask, 'id' | 'assignedAt'>) => void;
  updateTaskStatus: (memberId: string, taskId: string, status: TeamTask['status']) => void;
  updateTaskStage: (memberId: string, taskId: string, stage: string, note?: string) => void;
  addTaskUpload: (memberId: string, taskId: string, upload: Omit<TaskUpload, 'id' | 'uploadedAt'>) => void;
  removeTaskUpload: (memberId: string, taskId: string, uploadId: string) => void;
  addTaskNote: (memberId: string, taskId: string, note: Omit<TaskNote, 'id' | 'createdAt'>) => void;
  approvePasswordReset: (memberId: string) => void;
  
  // Client-facing actions (client portal workflow)
  createRequest: (payload: { title?: string; description?: string }) => ClientRequest | null;
  sendClientMessage: (payload: { content: string; threadId?: string }) => void;
  updateUserProfile: (name: string, profileImage?: string) => Promise<void>;
  sendPasswordResetEmail: (email: string) => Promise<void>;
  assignRequest: (requestId: string, teamMemberId: string) => void;
  
  // Logging
  addLog: (log: Omit<SystemLog, 'id' | 'date'>) => void;
  
  // Pricing
  calculateEstimatedPrice: (serviceId: string, project: Partial<Project>) => number;
}

// Initial data
const initialNotificationSettings: NotificationSettings = {
  email: {
    newInvoice: true,
    invoiceDue: true,
    invoicePaid: true,
    newMessage: true,
    projectUpdate: true,
    datasetUploaded: true,
    analysisComplete: true,
    reportAvailable: true,
    requestReceived: true,
  },
  inApp: {
    newRequest: true,
    invoiceViewed: true,
    paymentReceived: true,
    deadlineApproaching: true,
    clientMessage: true,
    failedPayment: true,
  },
};

const initialPricingFactors: PricingFactor[] = [
  { id: "1", name: "Large Sample Size (>500)", type: "multiplier", value: 1.5, appliesTo: ["1-1", "1-2", "1-3"] },
  { id: "2", name: "Rush Delivery (<2 weeks)", type: "multiplier", value: 1.25, appliesTo: ["all"] },
  { id: "3", name: "Multi-Country Study", type: "multiplier", value: 2, appliesTo: ["1-1", "1-2", "3-1", "3-2"] },
  { id: "4", name: "Remote Location Access", type: "fixed", value: 500, appliesTo: ["2-1", "2-2", "2-4"] },
];

export const useAdminStore = create<AdminStore>()(
  persist(
    (set, get) => ({
  // Initial state
  clients: [],
  projects: [],
  invoices: [],
  messages: [],
  teamMembers: [],
  systemLogs: [],
  pricingFactors: initialPricingFactors,
  notificationSettings: initialNotificationSettings,
  serviceCategories: [],
  requests: [],
  currentUser: null,
  
  // Getters (filter out soft-deleted items)
  getActiveProjects: () => get().projects.filter(p => !p.isDeleted),
  getActiveInvoices: () => get().invoices.filter(i => !i.isDeleted),
  getActiveMessages: () => get().messages.filter(m => !m.isDeleted),
  getActiveTeamMembers: () => get().teamMembers.filter(m => !m.isDeleted),
  
  getClientById: (id) => get().clients.find(c => c.id === id),
  getProjectById: (id) => get().projects.find(p => p.id === id && !p.isDeleted),
  getProjectsByClientId: (clientId) => get().projects.filter(p => p.clientId === clientId && !p.isDeleted),
  getInvoicesByClientId: (clientId) => get().invoices.filter(i => i.clientId === clientId && !i.isDeleted),
  getInvoicesByProjectId: (projectId) => get().invoices.filter(i => i.projectId === projectId && !i.isDeleted),
  getTeamMemberById: (id) => get().teamMembers.find(m => m.id === id && !m.isDeleted),
  getTeamMemberByRole: (role) => get().teamMembers.find(m => m.role === role && m.status === "active" && !m.isDeleted),
  
  getProjectsForTeamMember: (memberId) => {
    const member = get().teamMembers.find(m => m.id === memberId);
    if (!member) return [];
    const projectIds = member.assignedProjects || [];
    return get().projects.filter(p => projectIds.includes(p.id) && !p.isDeleted);
  },
  
  getTasksForTeamMember: (memberId) => {
    const member = get().teamMembers.find(m => m.id === memberId);
    return member?.assignedTasks || [];
  },
  
  getMessagesForRole: (role, memberId) => {
    const messages = get().messages.filter(m => !m.isDeleted);
    if (role === "Customer Rep" || role === "Super Admin") {
      return messages;
    }
    return messages.filter(m => m.fromId === memberId || m.toId === memberId);
  },
  
  // =========================================================================
  // Client actions
  // =========================================================================
  addClient: (clientData) => {
    const newClient: Client = {
      ...clientData,
      id: generateId(),
      projectCount: 0,
      totalSpent: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    set(state => ({ clients: [newClient, ...state.clients] }));
    get().addLog({ user: "Admin", action: `Created client: ${clientData.name}`, type: "client" });
  },
  
  updateClient: (id, data) => {
    set(state => ({
      clients: state.clients.map(c => c.id === id ? { ...c, ...data } : c)
    }));
    get().addLog({ user: "Admin", action: `Updated client: ${id}`, type: "client" });
  },
  
  toggleClientStatus: (id) => {
    set(state => ({
      clients: state.clients.map(c => 
        c.id === id ? { ...c, status: c.status === "active" ? "inactive" : "active" } : c
      )
    }));
  },
  
  deleteClient: (id) => {
    const client = get().getClientById(id);
    set(state => ({ clients: state.clients.filter(c => c.id !== id) }));
    if (client) {
      get().addLog({ user: "Admin", action: `Deleted client: ${client.name}`, type: "client" });
    }
  },
  
  // =========================================================================
  // Project actions
  // =========================================================================
  addProject: (projectData) => {
    const projectId = `PRJ-${String(get().projects.length + 1).padStart(3, '0')}`;
    const newProject: Project = {
      ...projectData,
      id: projectId,
      createdAt: new Date().toISOString().split('T')[0],
    };
    set(state => ({ projects: [newProject, ...state.projects] }));
    
    const client = get().getClientById(projectData.clientId);
    if (client) {
      get().updateClient(projectData.clientId, { projectCount: client.projectCount + 1 });
    }
    
    get().addLog({ user: "Admin", action: `Created project: ${projectData.title}`, type: "project" });
  },
  
  updateProject: (id, data) => {
    set(state => ({
      projects: state.projects.map(p => p.id === id ? { ...p, ...data } : p)
    }));
    get().addLog({ user: "Admin", action: `Updated project: ${id}`, type: "project" });
  },
  
  updateProjectStatus: (id, status) => {
    let progress = 0;
    switch (status) {
      case "not-started": progress = 0; break;
      case "planning": progress = 10; break;
      case "in-progress": progress = 50; break;
      case "review": progress = 85; break;
      case "completed": progress = 100; break;
      default: progress = 0;
    }
    
    set(state => ({
      projects: state.projects.map(p => p.id === id ? { ...p, status, progress } : p)
    }));
    get().addLog({ user: "Admin", action: `Project ${id} status changed to ${status}`, type: "project" });
  },
  
  deleteProject: (id) => {
    const project = get().getProjectById(id);
    // Soft delete
    set(state => ({ 
      projects: state.projects.map(p => 
        p.id === id ? { ...p, isDeleted: true, deletedAt: new Date().toISOString() } : p
      ) 
    }));
    if (project) {
      get().addLog({ user: "Admin", action: `Deleted project: ${project.title}`, type: "project" });
    }
  },
  
  assignProjectToTeam: (projectId, memberIds) => {
    set(state => ({
      projects: state.projects.map(p => 
        p.id === projectId ? { ...p, assignedTeamMembers: memberIds } : p
      ),
      teamMembers: state.teamMembers.map(m => 
        memberIds.includes(m.id) 
          ? { ...m, assignedProjects: [...new Set([...(m.assignedProjects || []), projectId])] }
          : m
      )
    }));
    get().addLog({ user: "Admin", action: `Assigned project ${projectId} to team members`, type: "project" });
  },
  
  approveInternalProject: (projectId, approvedBy) => {
    set(state => ({
      projects: state.projects.map(p => 
        p.id === projectId ? { ...p, internalApproved: true, approvedBy, status: "planning" as const } : p
      )
    }));
    get().addLog({ user: approvedBy, action: `Approved internal project ${projectId}`, type: "project" });
  },
  
  // =========================================================================
  // Invoice actions
  // =========================================================================
  addInvoice: (invoiceData) => {
    const newInvoice: Invoice = {
      ...invoiceData,
      id: generateId(),
      number: generateInvoiceNumber(get().invoices),
      amountPaid: 0,
    };
    set(state => ({ invoices: [newInvoice, ...state.invoices] }));
    get().addLog({ user: "Admin", action: `Invoice ${newInvoice.number} created`, type: "invoice" });
  },
  
  updateInvoice: (id, data) => {
    set(state => ({
      invoices: state.invoices.map(i => i.id === id ? { ...i, ...data } : i)
    }));
  },
  
  confirmInvoicePrices: (id) => {
    set(state => ({
      invoices: state.invoices.map(i => 
        i.id === id ? { 
          ...i, 
          adminConfirmed: true,
          items: i.items.map(item => ({ ...item, confirmed: true }))
        } : i
      )
    }));
    get().addLog({ user: "Admin", action: `Invoice ${id} prices confirmed`, type: "invoice" });
  },
  
  markInvoicePaid: (id, paymentDetails) => {
    const invoice = get().invoices.find(i => i.id === id);
    if (!invoice) return;
    
    const paymentAmount = paymentDetails.amount || invoice.total;
    const newAmountPaid = (invoice.amountPaid || 0) + paymentAmount;
    const isFullyPaid = newAmountPaid >= invoice.total;
    
    const paymentRecord = {
      date: new Date().toISOString(),
      amount: paymentAmount,
      method: paymentDetails.method,
      reference: paymentDetails.reference,
      notes: paymentDetails.notes,
      confirmedBy: "Admin",
    };
    
    set(state => ({
      invoices: state.invoices.map(i => 
        i.id === id ? { 
          ...i, 
          status: isFullyPaid ? "paid" : "partial",
          amountPaid: newAmountPaid,
          paidDate: isFullyPaid ? new Date().toISOString().split('T')[0] : undefined,
          paymentHistory: [...(i.paymentHistory || []), paymentRecord],
        } : i
      )
    }));
    
    get().addLog({ user: "Admin", action: `Invoice ${invoice.number} payment recorded: $${paymentAmount}`, type: "payment" });
  },
  
  deleteInvoice: (id) => {
    const invoice = get().invoices.find(i => i.id === id);
    set(state => ({ invoices: state.invoices.filter(i => i.id !== id) }));
    if (invoice) {
      get().addLog({ user: "Admin", action: `Deleted invoice: ${invoice.number}`, type: "invoice" });
    }
  },
  
  softDeleteInvoice: (id) => {
    const invoice = get().invoices.find(i => i.id === id);
    set(state => ({ 
      invoices: state.invoices.map(i => 
        i.id === id ? { ...i, isDeleted: true, deletedAt: new Date().toISOString() } : i
      ) 
    }));
    if (invoice) {
      get().addLog({ user: "Admin", action: `Soft deleted invoice: ${invoice.number}`, type: "invoice" });
    }
  },
  
  submitBankPaymentEvidence: (invoiceId, evidence) => {
    const newEvidence: BankPaymentEvidence = {
      ...evidence,
      id: generateId(),
      status: "pending",
      submittedAt: new Date().toISOString(),
    };
    
    set(state => ({
      invoices: state.invoices.map(i => 
        i.id === invoiceId ? {
          ...i,
          bankPaymentEvidences: [...(i.bankPaymentEvidences || []), newEvidence],
        } : i
      )
    }));
    
    get().addLog({ user: "Client", action: `Bank payment evidence submitted for invoice ${invoiceId}`, type: "payment" });
  },
  
  approveBankPayment: (invoiceId, evidenceId, amount) => {
    set(state => ({
      invoices: state.invoices.map(i => {
        if (i.id !== invoiceId) return i;
        
        const updatedEvidences = i.bankPaymentEvidences?.map(e => 
          e.id === evidenceId ? { ...e, status: "approved" as const, reviewedAt: new Date().toISOString(), reviewedBy: "Admin" } : e
        );
        
        const newAmountPaid = (i.amountPaid || 0) + amount;
        const isFullyPaid = newAmountPaid >= i.total;
        
        const paymentRecord = {
          date: new Date().toISOString(),
          amount,
          method: "Bank Transfer",
          reference: updatedEvidences?.find(e => e.id === evidenceId)?.reference,
          confirmedBy: "Admin",
        };
        
        return {
          ...i,
          bankPaymentEvidences: updatedEvidences,
          amountPaid: newAmountPaid,
          status: isFullyPaid ? "paid" : "partial",
          paidDate: isFullyPaid ? new Date().toISOString().split('T')[0] : undefined,
          paymentHistory: [...(i.paymentHistory || []), paymentRecord],
        };
      })
    }));
    
    get().addLog({ user: "Admin", action: `Bank payment approved for invoice ${invoiceId}: $${amount}`, type: "payment" });
  },
  
  rejectBankPayment: (invoiceId, evidenceId, reason) => {
    set(state => ({
      invoices: state.invoices.map(i => 
        i.id === invoiceId ? {
          ...i,
          bankPaymentEvidences: i.bankPaymentEvidences?.map(e => 
            e.id === evidenceId ? { 
              ...e, 
              status: "rejected" as const, 
              reviewedAt: new Date().toISOString(), 
              reviewedBy: "Admin",
              rejectionReason: reason 
            } : e
          ),
        } : i
      )
    }));
    
    get().addLog({ user: "Admin", action: `Bank payment rejected for invoice ${invoiceId}: ${reason}`, type: "payment" });
  },
  
  requestClarification: (invoiceId, evidenceId, message) => {
    set(state => ({
      invoices: state.invoices.map(i => 
        i.id === invoiceId ? {
          ...i,
          bankPaymentEvidences: i.bankPaymentEvidences?.map(e => 
            e.id === evidenceId ? { 
              ...e, 
              status: "clarification_requested" as const, 
              reviewedAt: new Date().toISOString(), 
              reviewedBy: "Admin",
              clarificationMessage: message 
            } : e
          ),
        } : i
      )
    }));
    
    get().addLog({ user: "Admin", action: `Clarification requested for bank payment on invoice ${invoiceId}`, type: "payment" });
  },
  
  createStripeCheckoutSession: async (invoiceId) => {
    const invoice = get().invoices.find(i => i.id === invoiceId);
    if (!invoice) throw new Error("Invoice not found");
    
    const simulatedSessionId = `cs_${generateId()}`;
    
    set(state => ({
      invoices: state.invoices.map(i => 
        i.id === invoiceId ? { ...i, stripeCheckoutSessionId: simulatedSessionId, status: "pending" } : i
      )
    }));
    
    get().addLog({ user: "System", action: `Stripe checkout session created for invoice ${invoice.number}`, type: "payment" });
    
    return `https://checkout.stripe.com/pay/${simulatedSessionId}`;
  },
  
  // =========================================================================
  // Message actions
  // =========================================================================
  addMessage: (message) => {
    // BLOCK SELF-MESSAGE BUG: If sender === receiver AND not system, abort
    if (message.fromId && message.toId && message.fromId === message.toId && message.fromRole !== "system") {
      console.warn("BLOCKED: Self-message detected", { fromId: message.fromId, toId: message.toId, fromRole: message.fromRole });
      return;
    }

    const newMessage: Message = {
      ...message,
      id: generateId(),
    };
    console.log("MESSAGE CREATED:", newMessage);
    set(state => ({ messages: [newMessage, ...state.messages] }));
    get().addLog({ user: message.from, action: `Message sent: ${message.subject}`, type: "message" });
  },
  
  markMessageRead: (id) => {
    set(state => ({
      messages: state.messages.map(m => m.id === id ? { ...m, read: true } : m)
    }));
  },
  
  toggleMessageStar: (id) => {
    set(state => ({
      messages: state.messages.map(m => m.id === id ? { ...m, starred: !m.starred } : m)
    }));
  },
  
  moveMessage: (id, folder) => {
    set(state => ({
      messages: state.messages.map(m => m.id === id ? { ...m, folder } : m)
    }));
  },
  
  deleteMessage: (id) => {
    set(state => ({ messages: state.messages.filter(m => m.id !== id) }));
  },
  
  softDeleteMessage: (id) => {
    set(state => ({
      messages: state.messages.map(m => 
        m.id === id ? { ...m, isDeleted: true, deletedAt: new Date().toISOString(), folder: "trash" as const } : m
      )
    }));
  },
  
  // =========================================================================
  // Service actions
  // =========================================================================
  addServiceCategory: (category) => {
    const newCategory: ServiceCategory = {
      ...category,
      id: generateId(),
    };
    set(state => ({ serviceCategories: [...state.serviceCategories, newCategory] }));
  },
  
  updateServiceCategory: (id, data) => {
    set(state => ({
      serviceCategories: state.serviceCategories.map(c => c.id === id ? { ...c, ...data } : c)
    }));
  },
  
  deleteServiceCategory: (id) => {
    set(state => ({ serviceCategories: state.serviceCategories.filter(c => c.id !== id) }));
  },
  
  addService: (categoryId, service) => {
    const newService: ServiceItem = {
      ...service,
      id: `${categoryId}-${generateId()}`,
    };
    set(state => ({
      serviceCategories: state.serviceCategories.map(c => 
        c.id === categoryId ? { ...c, services: [...c.services, newService] } : c
      )
    }));
  },
  
  updateService: (categoryId, serviceId, data) => {
    set(state => ({
      serviceCategories: state.serviceCategories.map(c => 
        c.id === categoryId ? {
          ...c,
          services: c.services.map(s => s.id === serviceId ? { ...s, ...data } : s)
        } : c
      )
    }));
  },
  
  deleteService: (categoryId, serviceId) => {
    set(state => ({
      serviceCategories: state.serviceCategories.map(c => 
        c.id === categoryId ? {
          ...c,
          services: c.services.filter(s => s.id !== serviceId)
        } : c
      )
    }));
  },
  
  // =========================================================================
  // Team actions
  // =========================================================================
  addTeamMember: (member) => {
    const inviteToken = generateId();
    const memberId = generateId();
    const newMember: TeamMember = {
      ...member,
      id: memberId,
      // Invite links always go through Suite (amineva.com) first for authentication
      inviteLink: `https://amineva.com/invite/agis?token=${inviteToken}`,
      invitedAt: new Date().toISOString(),
    };
    set(state => ({ teamMembers: [...state.teamMembers, newMember] }));
    get().addLog({ user: "Admin", action: `Invited team member: ${member.email}`, type: "auth" });
  },
  
  updateTeamMember: (id, data) => {
    set(state => ({
      teamMembers: state.teamMembers.map(m => m.id === id ? { ...m, ...data } : m)
    }));
  },
  
  toggleTeamMemberStatus: (id) => {
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === id ? { ...m, status: m.status === "active" ? "inactive" : "active" } : m
      )
    }));
  },
  
  deleteTeamMember: (id) => {
    const member = get().teamMembers.find(m => m.id === id);
    set(state => ({ teamMembers: state.teamMembers.filter(m => m.id !== id) }));
    if (member) {
      get().addLog({ user: "Admin", action: `Removed team member: ${member.name}`, type: "auth" });
    }
  },
  
  softDeleteTeamMember: (id) => {
    const member = get().teamMembers.find(m => m.id === id);
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === id ? { ...m, isDeleted: true, deletedAt: new Date().toISOString(), status: "inactive" as const } : m
      )
    }));
    if (member) {
      get().addLog({ user: "Admin", action: `Soft deleted team member: ${member.name}`, type: "auth" });
    }
  },
  
  assignTaskToMember: (memberId, task) => {
    const newTask: TeamTask = {
      ...task,
      id: generateId(),
      assignedAt: new Date().toISOString(),
    };
    
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? { 
          ...m, 
          assignedTasks: [...(m.assignedTasks || []), newTask],
          assignedProjects: [...new Set([...(m.assignedProjects || []), task.projectId])]
        } : m
      )
    }));
    
    get().addLog({ user: "Admin", action: `Task assigned to ${memberId}: ${task.title}`, type: "task" });
  },
  
  updateTaskStatus: (memberId, taskId, status) => {
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? {
          ...m,
          assignedTasks: m.assignedTasks?.map(t => 
            t.id === taskId ? { 
              ...t, 
              status,
              completedAt: status === "completed" ? new Date().toISOString() : undefined
            } : t
          )
        } : m
      )
    }));
    
    const member = get().teamMembers.find(m => m.id === memberId);
    get().addLog({ 
      user: member?.name || "Team Member", 
      userId: memberId,
      userRole: member?.role,
      action: `Task ${taskId} status updated to ${status}`, 
      type: "task" 
    });
  },
  
  updateTaskStage: (memberId, taskId, stage, note) => {
    const stageUpdate = {
      stage,
      updatedAt: new Date().toISOString(),
      note
    };
    
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? {
          ...m,
          assignedTasks: m.assignedTasks?.map(t => {
            if (t.id !== taskId) return t;
            const stages = t.workflowStages || [];
            const stageIndex = stages.indexOf(stage);
            const newCurrentStage = stageIndex >= 0 ? stageIndex + 1 : t.currentStage;
            const isCompleted = newCurrentStage !== undefined && newCurrentStage >= stages.length;
            return {
              ...t,
              stageUpdates: [...(t.stageUpdates || []), stageUpdate],
              currentStage: newCurrentStage,
              status: isCompleted ? "completed" as const : t.status,
              completedAt: isCompleted ? new Date().toISOString() : t.completedAt
            };
          })
        } : m
      )
    }));
    
    const member = get().teamMembers.find(m => m.id === memberId);
    get().addLog({ 
      user: member?.name || "Team Member", 
      userId: memberId,
      userRole: member?.role,
      action: `Task stage updated: ${stage}`, 
      type: "task" 
    });
  },
  
  addTaskUpload: (memberId, taskId, upload) => {
    const member = get().teamMembers.find(m => m.id === memberId);
    const newUpload: TaskUpload = {
      ...upload,
      id: generateId(),
      uploadedAt: new Date().toISOString(),
      uploadedBy: member?.name,
      uploadedByRole: member?.role,
    };
    
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? {
          ...m,
          assignedTasks: m.assignedTasks?.map(t => 
            t.id === taskId ? { ...t, uploads: [...(t.uploads || []), newUpload] } : t
          )
        } : m
      )
    }));
    
    // Auto-advance stage if upload triggers completion (Evidence Collection stage)
    const task = member?.assignedTasks?.find(t => t.id === taskId);
    if (task && task.serviceType === "Field Project Inspections" && task.currentStage === 2) {
      get().updateTaskStage(memberId, taskId, "Evidence Collection", "Evidence uploaded");
    }
    
    get().addLog({ 
      user: member?.name || "Team Member", 
      userId: memberId,
      userRole: member?.role,
      action: `File uploaded: ${upload.name}`, 
      type: "file" 
    });
  },
  
  removeTaskUpload: (memberId, taskId, uploadId) => {
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? {
          ...m,
          assignedTasks: m.assignedTasks?.map(t => 
            t.id === taskId ? { 
              ...t, 
              uploads: t.uploads?.map(u => 
                u.id === uploadId ? { ...u, isDeleted: true } : u
              ) 
            } : t
          )
        } : m
      )
    }));
  },
  
  addTaskNote: (memberId, taskId, note) => {
    const member = get().teamMembers.find(m => m.id === memberId);
    const newNote: TaskNote = {
      ...note,
      id: generateId(),
      createdAt: new Date().toISOString(),
      createdByRole: member?.role,
    };
    
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? {
          ...m,
          assignedTasks: m.assignedTasks?.map(t => 
            t.id === taskId ? { ...t, notes: [...(t.notes || []), newNote] } : t
          )
        } : m
      )
    }));
  },
  
  approvePasswordReset: (memberId) => {
    set(state => ({
      teamMembers: state.teamMembers.map(m => 
        m.id === memberId ? { ...m, passwordResetApproved: true, passwordResetRequested: false } : m
      )
    }));
    get().addLog({ user: "Admin", action: `Password reset approved for team member ${memberId}`, type: "auth" });
  },

  // =========================================================================
  // Client-facing actions (client portal workflow)
  // =========================================================================

  /**
   * Create a new client request.
   * 1. Saves request to the store (→ DB when backend connected).
   * 2. Auto-generates a SYSTEM message to the client confirming receipt.
   * 3. Blocks self-messages (sender === receiver for system msg is OK only if fromRole=system).
   */
  createRequest: (payload) => {
    const { currentUser, addMessage } = get();
    if (!currentUser) {
      console.error("Cannot create request: no authenticated user");
      return null;
    }

    const request: ClientRequest = {
      id: generateId(),
      clientId: currentUser.id,
      status: "pending",
      assignedTo: null,
      createdAt: new Date().toISOString(),
      title: payload.title,
      description: payload.description,
    };

    set((s) => ({ requests: [...s.requests, request] }));
    console.log("REQUEST CREATED:", request);

    // Auto-generate system confirmation message to the client
    addMessage({
      from: "AGIS Team",
      fromId: "system",
      fromRole: "system",
      email: "system@agis.app",
      to: currentUser.name,
      toId: currentUser.id,
      toRole: "client",
      subject: "Request Received",
      body: "Your request has been received and is under review.",
      preview: "Your request has been received and is under review.",
      date: new Date().toISOString(),
      read: false,
      starred: false,
      folder: "inbox",
      threadId: request.id,
      isClientMessage: false,
    });

    return request;
  },

  /**
   * Send a message from the client to admin.
   * Uses the new Message shape with fromId/toId/fromRole.
   */
  sendClientMessage: (payload) => {
    const { currentUser, addMessage } = get();
    if (!currentUser) {
      console.error("Cannot send message: no authenticated user");
      return;
    }

    addMessage({
      from: currentUser.name,
      fromId: currentUser.id,
      fromRole: "client",
      email: currentUser.email,
      to: "AGIS Team",
      toId: "admin",
      toRole: "admin",
      subject: "Message",
      body: payload.content,
      preview: payload.content,
      date: new Date().toISOString(),
      read: false,
      starred: false,
      folder: "sent",
      threadId: payload.threadId,
      isClientMessage: true,
    });

    console.log("MESSAGE SENT:", {
      fromId: currentUser.id,
      fromRole: "client",
      content: payload.content,
    });
  },

  /**
   * Admin assigns a request to a team member.
   * Updates request status and sends notification message to client.
   */
  assignRequest: (requestId, teamMemberId) => {
    const request = get().requests.find(r => r.id === requestId);
    if (!request) return;

    set(state => ({
      requests: state.requests.map(r =>
        r.id === requestId ? { ...r, assignedTo: teamMemberId, status: "assigned" as const } : r
      ),
    }));

    // Notify client
    get().addMessage({
      from: "AGIS Team",
      fromId: "admin",
      fromRole: "admin",
      email: "admin@agis.app",
      to: request.clientId,
      toId: request.clientId,
      toRole: "client",
      subject: "Request Assigned",
      body: "Your request has been assigned to a project manager.",
      preview: "Your request has been assigned to a project manager.",
      date: new Date().toISOString(),
      read: false,
      starred: false,
      folder: "inbox",
      threadId: requestId,
      isClientMessage: false,
    });

    get().addLog({ user: "Admin", action: `Request ${requestId} assigned to ${teamMemberId}`, type: "project" });
  },

  updateUserProfile: async (name, profileImage) => {
    set((s) => ({
      currentUser: s.currentUser
        ? { ...s.currentUser, name, profileImage: profileImage ?? s.currentUser.profileImage }
        : null,
    }));
  },

  sendPasswordResetEmail: async (_email) => {
    // Stub — replace with real auth provider call
  },
  
  // =========================================================================
  // Logging
  // =========================================================================
  addLog: (log) => {
    const newLog: SystemLog = {
      ...log,
      id: generateId(),
      date: new Date().toISOString(),
    };
    set(state => ({ systemLogs: [newLog, ...state.systemLogs] }));
  },
  
  // =========================================================================
  // Pricing
  // =========================================================================
  calculateEstimatedPrice: (serviceId, project) => {
    const allServices = get().serviceCategories.flatMap(c => c.services);
    const service = allServices.find(s => s.id === serviceId);
    if (!service) return 0;
    
    let price = service.basePrice || 1000;
    const pricingFactors = get().pricingFactors;
    
    pricingFactors.forEach(factor => {
      if (factor.appliesTo.includes("all") || factor.appliesTo.includes(serviceId)) {
        if (factor.name.includes("Large Sample") && (project.sampleSize || 0) > 500) {
          price = factor.type === "multiplier" ? price * factor.value : price + factor.value;
        }
        if (factor.name.includes("Multi-Country") && project.location?.includes(",")) {
          price = factor.type === "multiplier" ? price * factor.value : price + factor.value;
        }
        if (factor.name.includes("Remote") && project.projectSize === "large") {
          price = factor.type === "multiplier" ? price * factor.value : price + factor.value;
        }
      }
    });
    
    return Math.round(price);
  },
    }),
    {
      name: 'amineva-admin-storage',
      partialize: (state) => ({
        clients: state.clients,
        projects: state.projects,
        invoices: state.invoices,
        messages: state.messages,
        teamMembers: state.teamMembers,
        systemLogs: state.systemLogs,
        requests: state.requests,
        currentUser: state.currentUser,
      }),
    }
  )
);

// =============================================================================
// adminStore.ts — Zustand-style store stub for AGIS client/admin data
// Replace internals with real Supabase calls once backend is connected.
// =============================================================================
import { create } from "zustand";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type InvoiceItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

export type BankPaymentEvidence = {
  id: string;
  amount: number;
  reference: string;
  date: string;
  notes?: string;
  evidenceUrl?: string;
  status: "pending" | "approved" | "rejected";
};

export type PaymentHistoryEntry = {
  date: string;
  method: string;
  amount: number;
};

export type Invoice = {
  id: string;
  number: string;
  project: string;
  client: string;
  date: string;
  dueDate: string;
  status: "paid" | "unpaid" | "overdue" | "partial";
  currency: string;
  total: number;
  amountPaid: number;
  items: InvoiceItem[];
  bankPaymentEvidences?: BankPaymentEvidence[];
  paymentHistory?: PaymentHistoryEntry[];
};

export type Project = {
  id: string;
  title: string;
  service: string;
  status: string;
  createdAt: string;
  progress: number;
};

export type Message = {
  id: string;
  conversationId?: string;
  folder: "inbox" | "sent";
  from: string;
  subject: string;
  preview: string;
  body?: string;
  date: string;
  read: boolean;
  senderId: string;
  senderRole: "client" | "admin" | "system";
  receiverId: string;
};

export type ClientRequest = {
  id: string;
  clientId: string;
  status: "pending" | "assigned" | "completed";
  assignedTo: string | null;
  createdAt: string;
  title?: string;
  description?: string;
};

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  company?: string;
  joinedDate?: string;
  profileImage?: string;
};

// ---------------------------------------------------------------------------
// Store interface
// ---------------------------------------------------------------------------
interface AdminStore {
  invoices: Invoice[];
  projects: Project[];
  messages: Message[];
  requests: ClientRequest[];
  currentUser: CurrentUser | null;

  // Actions
  addMessage: (payload: {
    content: string;
    conversationId?: string;
    senderId?: string;
    senderRole?: "client" | "admin" | "system";
    receiverId?: string;
  }) => void;

  /**
   * Create a new client request.
   * 1. Saves request to the store (→ DB when backend connected).
   * 2. Auto-generates a SYSTEM message to the client confirming receipt.
   * 3. Blocks self-messages (sender === receiver for system msg is OK only if senderRole=system).
   */
  createRequest: (payload: {
    title?: string;
    description?: string;
  }) => ClientRequest | null;

  submitBankPaymentEvidence: (
    invoiceId: string,
    evidence: {
      amount: number;
      reference: string;
      date: string;
      notes?: string;
      evidenceUrl?: string;
    }
  ) => void;

  createStripeCheckoutSession: (invoiceId: string) => Promise<string>;
  updateUserProfile: (name: string, profileImage?: string) => Promise<void>;
  sendPasswordResetEmail: (email: string) => Promise<void>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

// ---------------------------------------------------------------------------
// Store implementation
// ---------------------------------------------------------------------------
export const useAdminStore = create<AdminStore>((set, get) => ({
  invoices: [],
  projects: [],
  messages: [],
  requests: [],
  currentUser: null,

  // ── Add message with sender validation ──────────────────────────────────
  addMessage: (payload) => {
    const { currentUser } = get();
    const senderId = payload.senderId ?? currentUser?.id ?? "unknown";
    const senderRole = payload.senderRole ?? "client";
    const receiverId = payload.receiverId ?? "admin";

    // BLOCK SELF-MESSAGE BUG: If sender === receiver AND not system, abort
    if (senderId === receiverId && senderRole !== "system") {
      console.warn("BLOCKED: Self-message detected", { senderId, receiverId, senderRole });
      return;
    }

    const msg: Message = {
      id: uuid(),
      conversationId: payload.conversationId ?? uuid(),
      folder: senderRole === "client" ? "sent" : "inbox",
      from: senderRole === "system" || senderRole === "admin" ? "AGIS Team" : currentUser?.name ?? "Client",
      subject: "Message",
      preview: payload.content,
      body: payload.content,
      date: now(),
      read: false,
      senderId,
      senderRole,
      receiverId,
    };

    console.log("MESSAGE CREATED:", msg);
    set((s) => ({ messages: [...s.messages, msg] }));
  },

  // ── Create request → DB + system message ────────────────────────────────
  createRequest: (payload) => {
    const { currentUser, addMessage } = get();
    if (!currentUser) {
      console.error("Cannot create request: no authenticated user");
      return null;
    }

    const request: ClientRequest = {
      id: uuid(),
      clientId: currentUser.id,
      status: "pending",
      assignedTo: null,
      createdAt: now(),
      title: payload.title,
      description: payload.description,
    };

    set((s) => ({ requests: [...s.requests, request] }));
    console.log("REQUEST CREATED:", request);

    // Auto-generate system confirmation message to the client
    addMessage({
      content: "Your request has been received and is under review.",
      senderId: "system",
      senderRole: "system",
      receiverId: currentUser.id,
      conversationId: request.id, // Link message thread to request
    });

    return request;
  },

  submitBankPaymentEvidence: (invoiceId, evidence) => {
    const eid = uuid();
    set((s) => ({
      invoices: s.invoices.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              bankPaymentEvidences: [
                ...(inv.bankPaymentEvidences ?? []),
                { ...evidence, id: eid, status: "pending" as const },
              ],
            }
          : inv
      ),
    }));
  },

  createStripeCheckoutSession: async (_invoiceId) => {
    // Stub — replace with real Stripe integration
    return "https://checkout.stripe.com/stub-session";
  },

  updateUserProfile: async (name, profileImage) => {
    set((s) => ({
      currentUser: s.currentUser ? { ...s.currentUser, name, profileImage: profileImage ?? s.currentUser.profileImage } : null,
    }));
  },

  sendPasswordResetEmail: async (_email) => {
    // Stub — replace with real auth provider call
  },
}));

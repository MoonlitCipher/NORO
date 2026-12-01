import { api, supportApi } from "../api/client";

export const DEMO_TICKETS_KEY = "noro.demoTickets";

/** Read locally cached support tickets stored when backend auth is unavailable. */
export function readDemoTickets() {
  try {
    const raw = localStorage.getItem(DEMO_TICKETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Persist local support ticket submissions for offline/demo operator console viewing. */
export function saveDemoTickets(list) {
  try {
    localStorage.setItem(DEMO_TICKETS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

/**
 * Verify that a ticket record belongs strictly to the user who raised it,
 * preventing solved ticket notes or demo entries from surfacing to other users.
 */
export function isTicketOwnedByUser(ticket, user) {
  if (!ticket || !user) return false;
  const ownerId = ticket.userId || ticket.user?.id;
  if (user.id && ownerId) {
    return ownerId === user.id;
  }
  const ownerPhone = ticket.user?.phone;
  const ownerRole = ticket.user?.role;
  if (user.phone && ownerPhone) {
    return ownerPhone === user.phone && (!user.role || !ownerRole || ownerRole === user.role);
  }
  const ownerEmail = ticket.user?.email;
  if (user.email && ownerEmail) {
    return ownerEmail.toLowerCase() === user.email.toLowerCase();
  }
  return false;
}

/**
 * Submit a customer or partner support ticket via the backend API when authenticated,
 * falling back to local demo storage when unauthenticated or offline so Admin/Operations
 * still receives every submitted ticket.
 */
export async function submitSupportTicket({
  subject,
  message,
  orderId,
  trackingNumber,
  priority = "MEDIUM",
  user,
}) {
  const cleanSubject = String(subject || "Support request").trim();
  const cleanMessage = String(message || cleanSubject).trim();
  const orderRef = orderId || trackingNumber || undefined;

  if (api.getToken()) {
    try {
      const created = await supportApi.createTicket({
        subject: cleanSubject,
        message: cleanMessage,
        orderId: orderRef,
        priority,
      });
      return { ticket: created, isLocalDemo: false };
    } catch (err) {
      console.warn("Falling back to local demo ticket store after API error:", err);
    }
  }

  const shortCode = `SUP-${Math.floor(1000 + Math.random() * 9000)}`;
  const demoTicket = {
    id: `local-${Date.now()}`,
    code: shortCode,
    userId: user?.id || null,
    subject: cleanSubject,
    message: cleanMessage,
    priority,
    status: "OPEN",
    createdAt: new Date().toISOString(),
    isLocalDemo: true,
    user: {
      id: user?.id || null,
      name: user?.name || "NORO User",
      phone: user?.phone || "",
      email: user?.email || "",
      role: user?.role || "CUSTOMER",
    },
    order: trackingNumber || orderId ? { trackingNumber: trackingNumber || orderId } : null,
  };

  saveDemoTickets([demoTicket, ...readDemoTickets()]);
  return { ticket: demoTicket, isLocalDemo: true };
}

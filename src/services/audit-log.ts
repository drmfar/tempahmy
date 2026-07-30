/**
 * Simple audit log (MVP: console-based).
 *
 * Records admin actions on reservations for audit trail purposes.
 * In production, this would write to a dedicated `audit_logs` table.
 */

export interface AuditEntry {
  action: "approve" | "reject" | "override" | "cancel";
  adminId: string;
  reservationId: string;
  reason?: string;
  details?: Record<string, unknown>;
}

export function logAuditAction(entry: AuditEntry): void {
  const log = {
    ...entry,
    timestamp: new Date().toISOString(),
    source: "admin-reservations",
  };
  console.log("[AUDIT]", JSON.stringify(log));
}

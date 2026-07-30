import { createClient } from "@/lib/supabase/client";
import type { Reservation } from "@/types/database";

// ─── Types ───────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  extendedProps: {
    reservationId: string;
    status: Reservation["status"];
    roomId: string;
    roomName: string;
    userId: string;
    userName: string;
    class: string | null;
    subject: string | null;
    purpose: string | null;
    date: string;
    startTime: string;
    endTime: string;
  };
}

// ─── Status Colors ────────────────────────────────────────────────────────

const STATUS_COLORS: Record<
  Reservation["status"],
  { bg: string; border: string; text: string }
> = {
  approved: { bg: "#ef4444", border: "#dc2626", text: "#ffffff" },
  pending: { bg: "#eab308", border: "#ca8a04", text: "#ffffff" },
  rejected: { bg: "#9ca3af", border: "#6b7280", text: "#ffffff" },
  cancelled: { bg: "#9ca3af", border: "#6b7280", text: "#ffffff" },
  completed: { bg: "#9ca3af", border: "#6b7280", text: "#ffffff" },
};

/**
 * Get display colors for a given reservation status.
 */
export function getEventColors(status: Reservation["status"]) {
  return STATUS_COLORS[status] ?? { bg: "#9ca3af", border: "#6b7280", text: "#ffffff" };
}

// ─── Status Labels ────────────────────────────────────────────────────────

const STATUS_LABELS: Record<Reservation["status"], string> = {
  approved: "Diluluskan",
  pending: "Menunggu",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  completed: "Selesai",
};

/**
 * Get Malay display label for a given reservation status.
 */
export function getStatusLabel(status: Reservation["status"]): string {
  return STATUS_LABELS[status] ?? "Tidak diketahui";
}

// ─── Event Transformation ─────────────────────────────────────────────────

/**
 * Transform a list of Reservation objects into FullCalendar event objects.
 * Only includes reservations that are active (not cancelled/rejected).
 */
export function transformReservationsToEvents(
  reservations: Reservation[]
): CalendarEvent[] {
  return reservations
    .filter((r) => r.status !== "cancelled" && r.status !== "rejected")
    .map((r) => {
      const colors = getEventColors(r.status);
      return {
        id: r.id,
        title: r.purpose ?? r.subject ?? r.class ?? "Tempahan",
        start: `${r.date}T${r.start_time}`,
        end: `${r.date}T${r.end_time}`,
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textColor: colors.text,
        extendedProps: {
          reservationId: r.id,
          status: r.status,
          roomId: r.room_id,
          roomName: r.rooms?.name ?? "",
          userId: r.user_id,
          userName: r.profiles?.name ?? "",
          class: r.class,
          subject: r.subject,
          purpose: r.purpose,
          date: r.date,
          startTime: r.start_time,
          endTime: r.end_time,
        },
      };
    });
}

// ─── Fetch Operations ─────────────────────────────────────────────────────

/**
 * Fetch reservations for a specific room within a date range.
 * Includes joined profile and room name data.
 */
export async function fetchCalendarEvents(
  roomId: string,
  startDate: string,
  endDate: string
): Promise<Reservation[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("reservations")
    .select("*, profiles(name), rooms(name)")
    .eq("room_id", roomId)
    .gte("date", startDate)
    .lte("date", endDate)
    .not("status", "in", '("cancelled","rejected")')
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Error fetching calendar events:", error.message);
    return [];
  }

  return (data as unknown as Reservation[]) ?? [];
}

// ─── Status Update ────────────────────────────────────────────────────────

export interface UpdateStatusResult {
  success: boolean;
  error?: string;
}

/**
 * Update the status of a reservation (admin action).
 * Used for approve, reject, and cancel actions from the calendar.
 */
export async function updateReservationStatus(
  reservationId: string,
  status: "approved" | "rejected" | "cancelled",
  rejectionReason?: string
): Promise<UpdateStatusResult> {
  const supabase = createClient();

  const updateData: Record<string, unknown> = { status };

  if (status === "rejected" && rejectionReason) {
    updateData.rejection_reason = rejectionReason;
  }

  const { error } = await supabase
    .from("reservations")
    .update(updateData)
    .eq("id", reservationId);

  if (error) {
    console.error("Error updating reservation status:", error.message);
    return { success: false, error: "Gagal mengemaskini status" };
  }

  return { success: true };
}

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasConflict, findNextAvailableSlot } from "@/lib/conflict-detection";
import { shouldAutoComplete } from "@/lib/reservation-utils";
import { logAuditAction } from "@/services/audit-log";
import { createNotification } from "@/services/notifications";
import { validateReservationLimits } from "@/services/settings";
import type { Reservation } from "@/types/database";

// ─── Zod Schemas ───────────────────────────────────────────────────────

export const reservationFormSchema = z
  .object({
    room_id: z.string().min(1, "Bilik diperlukan"),
    date: z.string().min(1, "Tarikh diperlukan"),
    start_time: z.string().min(1, "Masa mula diperlukan"),
    end_time: z.string().min(1, "Masa tamat diperlukan"),
    class: z.string().optional(),
    subject: z.string().optional(),
    purpose: z.string().optional(),
  })
  .refine(
    (data) => {
      // Validate that end_time is after start_time
      const [startH, startM] = data.start_time.split(":").map(Number);
      const [endH, endM] = data.end_time.split(":").map(Number);
      const startMinutes = (startH ?? 0) * 60 + (startM ?? 0);
      const endMinutes = (endH ?? 0) * 60 + (endM ?? 0);
      return endMinutes > startMinutes;
    },
    {
      message: "Masa tamat mesti selepas masa mula",
      path: ["end_time"],
    }
  );

export type ReservationFormValues = z.infer<typeof reservationFormSchema>;

// ─── Types ─────────────────────────────────────────────────────────────

export interface CreateReservationResult {
  success: boolean;
  reservation?: Reservation;
  error?: string;
  field?: string;
  /** If a conflict was detected, this will contain the suggested next slot */
  conflictSuggestion?: { start: string; end: string };
}

// ─── Read Operations ───────────────────────────────────────────────────

/**
 * Fetch all reservations for a specific room on a specific date.
 * Excludes Cancelled and Rejected reservations.
 */
export async function getReservationsByRoomAndDate(
  roomId: string,
  date: string
): Promise<Reservation[]> {
  "use server";
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("reservations")
    .select("*")
    .eq("room_id", roomId)
    .eq("date", date)
    .not("status", "in", '("cancelled","rejected")')
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Error fetching reservations:", error.message);
    return [];
  }

  return (data as Reservation[]) ?? [];
}

/**
 * Fetch all reservations for the current user.
 * Lazily auto-completes any pending/approved reservations that have passed their end time.
 */
export async function getMyReservations(): Promise<Reservation[]> {
  "use server";
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("reservations")
    .select("*, rooms(name)")
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Error fetching my reservations:", error.message);
    return [];
  }

  const reservations = (data as Reservation[]) ?? [];

  // Lazy auto-complete: update any expired pending/approved reservations
  const toComplete = reservations.filter((r) => shouldAutoComplete(r));

  if (toComplete.length > 0) {
    const ids = toComplete.map((r) => r.id);
    await supabase
      .from("reservations")
      .update({ status: "completed" })
      .in("id", ids);

    // Update in-memory copies
    for (const r of reservations) {
      if (ids.includes(r.id)) {
        r.status = "completed";
      }
    }
  }

  return reservations;
}

/**
 * Fetch reservations for the current user filtered by status.
 */
export async function getReservationsByStatus(
  status: Reservation["status"]
): Promise<Reservation[]> {
  "use server";
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("reservations")
    .select("*, rooms(name)")
    .eq("user_id", user.id)
    .eq("status", status)
    .order("date", { ascending: false })
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Error fetching reservations by status:", error.message);
    return [];
  }

  return (data as Reservation[]) ?? [];
}

// ─── Admin Read Operations ─────────────────────────────────────────────

export interface ReservationFilters {
  status?: Reservation["status"] | "all";
  dateFrom?: string;
  dateTo?: string;
  roomId?: string;
}

/**
 * Fetch all reservations (admin only).
 * Supports optional filters for status, date range, and room.
 */
export async function getAllReservations(
  filters?: ReservationFilters
): Promise<Reservation[]> {
  "use server";
  const supabase = await createClient();

  // Authenticate
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  // Admin check
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return [];

  let query = supabase
    .from("reservations")
    .select("*, rooms(name), profiles(name)")
    .order("date", { ascending: false })
    .order("start_time", { ascending: true });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters?.dateFrom) {
    query = query.gte("date", filters.dateFrom);
  }

  if (filters?.dateTo) {
    query = query.lte("date", filters.dateTo);
  }

  if (filters?.roomId) {
    query = query.eq("room_id", filters.roomId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching all reservations:", error.message);
    return [];
  }

  return (data as Reservation[]) ?? [];
}

// ─── Admin Mutation Operations ────────────────────────────────────────

export interface AdminActionResult {
  success: boolean;
  error?: string;
  /** Conflicting reservations found (for override flow) */
  conflicts?: Reservation[];
}

/**
 * Approve a pending reservation (admin only).
 * Checks for conflicts before approving.
 */
export async function approveReservation(
  id: string
): Promise<AdminActionResult> {
  "use server";
  const supabase = await createClient();

  // Auth & admin check
  const adminCheck = await checkAdminRole(supabase);
  if (!adminCheck.isAdmin) return adminCheck.errorResult;

  // Fetch the reservation
  const { data: reservation, error: fetchError } = await supabase
    .from("reservations")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !reservation) {
    return { success: false, error: "Tempahan tidak dijumpai" };
  }

  if (reservation.status !== "pending") {
    return {
      success: false,
      error: `Tempahan tidak boleh diluluskan (status: ${reservation.status})`,
    };
  }

  // Check for conflicts with approved reservations
  const { data: existing, error: existingError } = await supabase
    .from("reservations")
    .select("*")
    .eq("room_id", reservation.room_id)
    .eq("date", reservation.date);

  if (existingError) {
    return { success: false, error: "Gagal menyemak konflik" };
  }

  const existingReservations = (existing as Reservation[]) ?? [];
  const conflicts = existingReservations.filter(
    (r) =>
      r.id !== id &&
      r.status === "approved" &&
      r.room_id === reservation.room_id &&
      r.date === reservation.date &&
      r.start_time < reservation.end_time &&
      r.end_time > reservation.start_time
  );

  // If conflicts exist, return them without approving (admin must use override)
  if (conflicts.length > 0) {
    return {
      success: false,
      error:
        "Konflik dikesan. Gunakan 'Paksa Lulus' untuk meluluskan walaupun terdapat konflik.",
      conflicts,
    };
  }

  // No conflicts — approve
  const { error: updateError } = await supabase
    .from("reservations")
    .update({ status: "approved", updated_at: new Date().toISOString() })
    .eq("id", id);

  if (updateError) {
    console.error("Error approving reservation:", updateError.message);
    return { success: false, error: "Gagal meluluskan tempahan" };
  }

  logAuditAction({
    action: "approve",
    adminId: adminCheck.userId,
    reservationId: id,
  });

  // Notify guru about approval
  await createNotification(
    reservation.user_id,
    `Tempahan anda untuk ${reservation.date} (${reservation.start_time} - ${reservation.end_time}) telah diluluskan`
  );

  revalidatePath("/reservations");
  return { success: true };
}

/**
 * Reject a pending reservation with reason (admin only).
 */
export async function rejectReservation(
  id: string,
  reason: string
): Promise<AdminActionResult> {
  "use server";
  const supabase = await createClient();

  // Auth & admin check
  const adminCheck = await checkAdminRole(supabase);
  if (!adminCheck.isAdmin) return adminCheck.errorResult;

  if (!reason.trim()) {
    return { success: false, error: "Sebab penolakan diperlukan" };
  }

  // Fetch reservation to get user_id for notification
  const { data: reservation, error: fetchError } = await supabase
    .from("reservations")
    .select("user_id, date, start_time, end_time, room_id")
    .eq("id", id)
    .single();

  if (fetchError) {
    return { success: false, error: "Tempahan tidak dijumpai" };
  }

  const { error } = await supabase
    .from("reservations")
    .update({
      status: "rejected",
      rejection_reason: reason.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("Error rejecting reservation:", error.message);
    return { success: false, error: "Gagal menolak tempahan" };
  }

  logAuditAction({
    action: "reject",
    adminId: adminCheck.userId,
    reservationId: id,
    reason: reason.trim(),
  });

  // Notify guru about rejection
  await createNotification(
    reservation.user_id,
    `Tempahan anda untuk ${reservation.date} (${reservation.start_time} - ${reservation.end_time}) telah ditolak. Sebab: ${reason.trim()}`
  );

  revalidatePath("/reservations");
  return { success: true };
}

/**
 * Force-approve a reservation even when conflicts exist (admin only).
 * Also known as "Paksa Lulus".
 */
export async function overrideReservation(
  id: string
): Promise<AdminActionResult> {
  "use server";
  const supabase = await createClient();

  // Auth & admin check
  const adminCheck = await checkAdminRole(supabase);
  if (!adminCheck.isAdmin) return adminCheck.errorResult;

  // Fetch the reservation
  const { data: reservation, error: fetchError } = await supabase
    .from("reservations")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !reservation) {
    return { success: false, error: "Tempahan tidak dijumpai" };
  }

  // Fetch conflicting reservations (for logging)
  const { data: existing } = await supabase
    .from("reservations")
    .select("*")
    .eq("room_id", reservation.room_id)
    .eq("date", reservation.date);

  const existingReservations = (existing as Reservation[]) ?? [];
  const conflicts = existingReservations.filter(
    (r) =>
      r.id !== id &&
      r.status === "approved" &&
      r.room_id === reservation.room_id &&
      r.date === reservation.date &&
      r.start_time < reservation.end_time &&
      r.end_time > reservation.start_time
  );

  // Approve regardless of conflicts
  const { error } = await supabase
    .from("reservations")
    .update({ status: "approved", updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("Error overriding reservation:", error.message);
    return { success: false, error: "Gagal melakukan paksa lulus" };
  }

  logAuditAction({
    action: "override",
    adminId: adminCheck.userId,
    reservationId: id,
    details: {
      overriddenConflicts: conflicts.map((c) => ({
        id: c.id,
        user_id: c.user_id,
        start_time: c.start_time,
        end_time: c.end_time,
      })),
    },
  });

  revalidatePath("/reservations");

  // Notify guru about approval (override)
  await createNotification(
    reservation.user_id,
    `Tempahan anda untuk ${reservation.date} (${reservation.start_time} - ${reservation.end_time}) telah diluluskan (Paksa Lulus)`
  );

  return { success: true };
}

/**
 * Cancel any reservation (admin only).
 */
export async function cancelReservation(
  id: string
): Promise<AdminActionResult> {
  "use server";
  const supabase = await createClient();

  // Auth & admin check
  const adminCheck = await checkAdminRole(supabase);
  if (!adminCheck.isAdmin) return adminCheck.errorResult;

  // Fetch reservation to get user_id for notification
  const { data: reservation, error: fetchError } = await supabase
    .from("reservations")
    .select("user_id, date, start_time, end_time, room_id")
    .eq("id", id)
    .single();

  if (fetchError) {
    return { success: false, error: "Tempahan tidak dijumpai" };
  }

  const { error } = await supabase
    .from("reservations")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("Error cancelling reservation:", error.message);
    return { success: false, error: "Gagal membatalkan tempahan" };
  }

  logAuditAction({
    action: "cancel",
    adminId: adminCheck.userId,
    reservationId: id,
  });

  // Notify guru about cancellation
  await createNotification(
    reservation.user_id,
    `Tempahan anda untuk ${reservation.date} (${reservation.start_time} - ${reservation.end_time}) telah dibatalkan oleh admin`
  );

  revalidatePath("/reservations");
  return { success: true };
}

// ─── Admin Helpers ─────────────────────────────────────────────────────

interface AdminCheckResult {
  isAdmin: boolean;
  userId: string;
  errorResult: AdminActionResult;
}

async function checkAdminRole(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<AdminCheckResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      isAdmin: false,
      userId: "",
      errorResult: { success: false, error: "Anda perlu log masuk" },
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return {
      isAdmin: false,
      userId: user.id,
      errorResult: {
        success: false,
        error: "Hanya admin boleh melakukan tindakan ini",
      },
    };
  }

  return { isAdmin: true, userId: user.id, errorResult: { success: false } };
}

/**
 * Get all admin user IDs for sending notifications.
 */
async function getAdminUserIds(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<string[]> {
  const { data: admins, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "admin");

  if (error || !admins) {
    console.error("Error fetching admin IDs:", error?.message);
    return [];
  }

  return admins.map((a: { id: string }) => a.id);
}

// ─── Notification Helpers ─────────────────────────────────────────────

/**
 * Notify all admins about a reservation event.
 */
async function notifyAdmins(
  supabase: Awaited<ReturnType<typeof createClient>>,
  message: string
): Promise<void> {
  const adminIds = await getAdminUserIds(supabase);
  await Promise.all(adminIds.map((id) => createNotification(id, message)));
}

// ─── Mutation Operations ───────────────────────────────────────────────

/**
 * Create a new reservation with conflict detection and limit enforcement.
 *
 * Flow:
 * 1. Validate form data with Zod
 * 2. Check user is authenticated
 * 3. Check room exists and fetch its operating hours
 * 4. Validate against operating hours
 * 5. Check daily/weekly reservation limits
 * 6. Fetch existing reservations for same room + date
 * 7. Build reservation object for conflict checking
 * 8. Check for conflicts
 * 9. If conflict, return error with suggested slot
 * 10. If no conflict, insert reservation (status: pending)
 */
export async function createReservation(
  formData: ReservationFormValues
): Promise<CreateReservationResult> {
  "use server";
  const supabase = await createClient();

  // ── 1. Authenticate ──────────────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Anda perlu log masuk" };
  }

  // ── 2. Validate form data ────────────────────────────────────────────
  const parsed = reservationFormSchema.safeParse(formData);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message ?? "Data tidak sah",
      field: firstIssue?.path.join("."),
    };
  }

  const { room_id, date, start_time, end_time, class: kelas, subject, purpose } = parsed.data;

  // ── 3. Fetch room operating hours ────────────────────────────────────
  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id, name, status, operating_hours")
    .eq("id", room_id)
    .single();

  if (roomError || !room) {
    return { success: false, error: "Bilik tidak dijumpai" };
  }

  if (room.status !== "active") {
    return { success: false, error: "Bilik tidak tersedia untuk tempahan" };
  }

  const operatingHours = room.operating_hours as { start: string; end: string } | null;
  if (!operatingHours) {
    return { success: false, error: "Waktu operasi bilik tidak ditetapkan" };
  }

  // ── 4. Check operating hours ─────────────────────────────────────────
  const [startH, startM] = start_time.split(":").map(Number);
  const [endH, endM] = end_time.split(":").map(Number);
  const startMinutes = (startH ?? 0) * 60 + (startM ?? 0);
  const endMinutes = (endH ?? 0) * 60 + (endM ?? 0);
  const [opStartH, opStartM] = operatingHours.start.split(":").map(Number);
  const [opEndH, opEndM] = operatingHours.end.split(":").map(Number);
  const opStartMinutes = (opStartH ?? 0) * 60 + (opStartM ?? 0);
  const opEndMinutes = (opEndH ?? 0) * 60 + (opEndM ?? 0);

  if (startMinutes < opStartMinutes || endMinutes > opEndMinutes) {
    return {
      success: false,
      error: `Masa tempahan mesti dalam waktu operasi bilik (${operatingHours.start} - ${operatingHours.end})`,
      field: "start_time",
    };
  }

  // ── 5. Check daily/weekly reservation limits ─────────────────────────
  const limitsCheck = await validateReservationLimits(user.id, date);
  if (!limitsCheck.success) {
    return {
      success: false,
      error: limitsCheck.error ?? "Had tempahan telah dicapai",
    };
  }

  // ── 6. Fetch existing reservations ───────────────────────────────────
  const { data: existingReservations, error: fetchError } = await supabase
    .from("reservations")
    .select("*")
    .eq("room_id", room_id)
    .eq("date", date);

  if (fetchError) {
    console.error("Error fetching existing reservations:", fetchError.message);
    return { success: false, error: "Gagal menyemak konflik tempahan" };
  }

  const existing = (existingReservations as Reservation[]) ?? [];

  // ── 7. Build a Reservation-like object for conflict checking ─────────
  const newReservation: Reservation = {
    id: "", // new reservation, no ID yet
    user_id: user.id,
    room_id,
    date,
    start_time,
    end_time,
    class: kelas ?? null,
    subject: subject ?? null,
    purpose: purpose ?? null,
    status: "pending",
    rejection_reason: null,
    created_at: "",
    updated_at: "",
  };

  // ── 8. Check for conflicts ───────────────────────────────────────────
  if (hasConflict(newReservation, existing)) {
    // Try to find a suggested slot
    const suggestion = findNextAvailableSlot(
      room_id,
      date,
      endMinutes - startMinutes,
      existing,
      operatingHours,
      start_time // preferred time: the user's desired start time
    );

    return {
      success: false,
      error: "Konflik: Masa yang dipilih bertindih dengan tempahan sedia ada",
      field: "start_time",
      conflictSuggestion: suggestion ?? undefined,
    };
  }

  // ── 9. Insert reservation ────────────────────────────────────────────
  const { data: insertedReservation, error: insertError } = await supabase
    .from("reservations")
    .insert({
      user_id: user.id,
      room_id,
      date,
      start_time,
      end_time,
      class: kelas ?? null,
      subject: subject ?? null,
      purpose: purpose ?? null,
      status: "pending",
    })
    .select()
    .single();

  if (insertError) {
    console.error("Error creating reservation:", insertError.message);
    return { success: false, error: "Gagal membuat tempahan" };
  }

  revalidatePath("/reservations");

  // Notify admins about new reservation
  const roomName = (room as { name?: string }).name ?? room_id;
  await notifyAdmins(
    supabase,
    `Tempahan baharu untuk ${roomName} pada ${date} (${start_time} - ${end_time})`
  );

  return { success: true, reservation: insertedReservation as Reservation };
}

/**
 * Cancel the current user's own reservation (Guru self-cancel).
 * Only the owner can cancel, and only if the reservation status is pending or approved
 * and the start time has not passed.
 */
export async function cancelMyReservation(
  reservationId: string
): Promise<{ success: boolean; error?: string }> {
  "use server";
  const supabase = await createClient();

  // ── 1. Authenticate ──────────────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Anda perlu log masuk" };
  }

  // ── 2. Fetch the reservation ─────────────────────────────────────────
  const { data: reservation, error: fetchError } = await supabase
    .from("reservations")
    .select("*")
    .eq("id", reservationId)
    .single();

  if (fetchError || !reservation) {
    return { success: false, error: "Tempahan tidak dijumpai" };
  }

  // ── 3. Check ownership ───────────────────────────────────────────────
  if (reservation.user_id !== user.id) {
    return { success: false, error: "Anda tidak boleh membatalkan tempahan ini" };
  }

  // ── 4. Check status ──────────────────────────────────────────────────
  if (reservation.status !== "pending" && reservation.status !== "approved") {
    return {
      success: false,
      error: "Hanya tempahan Menunggu atau Diluluskan yang boleh dibatalkan",
    };
  }

  // ── 5. Check time - cannot cancel if already started ──────────────────
  if (shouldAutoComplete(reservation as Reservation)) {
    return {
      success: false,
      error: "Tempahan telah tamat dan tidak boleh dibatalkan",
    };
  }

  // ── 6. Update status ─────────────────────────────────────────────────
  const { error: updateError } = await supabase
    .from("reservations")
    .update({ status: "cancelled" })
    .eq("id", reservationId);

  if (updateError) {
    console.error("Error cancelling reservation:", updateError.message);
    return { success: false, error: "Gagal membatalkan tempahan" };
  }

  revalidatePath("/reservations");

  // If the reservation was approved, notify admins about cancellation
  if (reservation.status === "approved") {
    await notifyAdmins(
      supabase,
      `Tempahan untuk ${reservation.date} (${reservation.start_time} - ${reservation.end_time}) telah dibatalkan oleh guru`
    );
  }

  return { success: true };
}

"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSystemLimits, updateSystemLimits, type SystemLimits } from "@/lib/settings-store";
import type { Room, Reservation } from "@/types/database";

// ─── Types ─────────────────────────────────────────────────────────────

export interface OperatingHours {
  start: string;
  end: string;
}

export interface OperatingHoursResult {
  success: boolean;
  operatingHours?: OperatingHours;
  error?: string;
}

export interface UpdateOperatingHoursResult {
  success: boolean;
  room?: Room;
  error?: string;
}

export interface SystemLimitsResult {
  success: boolean;
  limits?: SystemLimits;
  error?: string;
}

export interface ReservationLimitsValidation {
  success: boolean;
  error?: string;
  /** Number of reservations the user already has today */
  todayCount?: number;
  /** Number of reservations the user already has this week */
  weekCount?: number;
  /** The configured daily limit */
  dailyLimit?: number;
  /** The configured weekly limit */
  weeklyLimit?: number;
}

// ─── Zod Schemas ───────────────────────────────────────────────────────

const operatingHoursSchema = z
  .object({
    start: z.string().regex(/^\d{2}:\d{2}$/, "Format masa tidak sah (HH:mm)"),
    end: z.string().regex(/^\d{2}:\d{2}$/, "Format masa tidak sah (HH:mm)"),
  })
  .refine(
    (data) => {
      const [startH, startM] = data.start.split(":").map(Number);
      const [endH, endM] = data.end.split(":").map(Number);
      const startMinutes = (startH ?? 0) * 60 + (startM ?? 0);
      const endMinutes = (endH ?? 0) * 60 + (endM ?? 0);
      return endMinutes > startMinutes;
    },
    { message: "Masa tamat mesti selepas masa mula", path: ["end"] }
  );

// ─── Admin Check Helper ────────────────────────────────────────────────

async function requireAdmin(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<{ authorized: boolean; error?: string }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { authorized: false, error: "Anda perlu log masuk" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { authorized: false, error: "Hanya admin boleh melakukan tindakan ini" };
  }

  return { authorized: true };
}

// ─── Operating Hours Operations ────────────────────────────────────────

/**
 * Fetch a room's operating hours.
 */
export async function getRoomOperatingHours(
  roomId: string
): Promise<OperatingHoursResult> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("rooms")
    .select("id, operating_hours")
    .eq("id", roomId)
    .single();

  if (error || !data) {
    console.error("Error fetching room operating hours:", error?.message);
    return { success: false, error: "Bilik tidak dijumpai" };
  }

  const hours = data.operating_hours as { start: string; end: string } | null;
  if (!hours) {
    return { success: false, error: "Waktu operasi bilik tidak ditetapkan" };
  }

  return { success: true, operatingHours: hours };
}

/**
 * Update a room's operating hours (admin only).
 */
export async function updateRoomOperatingHours(
  roomId: string,
  hours: { start: string; end: string }
): Promise<UpdateOperatingHoursResult> {
  const supabase = await createClient();

  // Admin check
  const admin = await requireAdmin(supabase);
  if (!admin.authorized) {
    return { success: false, error: admin.error };
  }

  // Validate
  const parsed = operatingHoursSchema.safeParse(hours);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message ?? "Data waktu operasi tidak sah",
    };
  }

  const { data, error } = await supabase
    .from("rooms")
    .update({ operating_hours: parsed.data, updated_at: new Date().toISOString() })
    .eq("id", roomId)
    .select()
    .single();

  if (error) {
    console.error("Error updating operating hours:", error.message);
    return { success: false, error: "Gagal mengemaskini waktu operasi" };
  }

  revalidatePath("/settings");
  return { success: true, room: data as Room };
}

// ─── System Limits Operations ──────────────────────────────────────────

/**
 * Fetch system-wide reservation limits.
 * For MVP, these are stored in-memory with defaults.
 */
export async function getSystemLimitsAction(): Promise<SystemLimitsResult> {
  const supabase = await createClient();

  // Admin check
  const admin = await requireAdmin(supabase);
  if (!admin.authorized) {
    return { success: false, error: admin.error };
  }

  return { success: true, limits: getSystemLimits() };
}

/**
 * Update system-wide reservation limits (admin only).
 * For MVP, these are stored in-memory.
 */
export async function updateSystemLimitsAction(
  limits: { maxReservationsPerDay: number; maxReservationsPerWeek: number }
): Promise<SystemLimitsResult> {
  const supabase = await createClient();

  // Admin check
  const admin = await requireAdmin(supabase);
  if (!admin.authorized) {
    return { success: false, error: admin.error };
  }

  // Validate
  if (limits.maxReservationsPerDay < 1) {
    return { success: false, error: "Had harian mesti sekurang-kurangnya 1" };
  }
  if (limits.maxReservationsPerWeek < 1) {
    return { success: false, error: "Had mingguan mesti sekurang-kurangnya 1" };
  }
  if (limits.maxReservationsPerWeek < limits.maxReservationsPerDay) {
    return {
      success: false,
      error: "Had mingguan tidak boleh kurang daripada had harian",
    };
  }

  const updated = updateSystemLimits(limits);
  return { success: true, limits: updated };
}

// ─── Reservation Limits Validation ─────────────────────────────────────

/**
 * Parse a "YYYY-MM-DD" string into a Date object safely (avoids timezone shifts).
 */
function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year!, (month ?? 1) - 1, day!);
}

/**
 * Get the start of the week (Monday) for a given date.
 */
function getWeekStart(dateStr: string): string {
  const date = parseDate(dateStr);
  const day = date.getDay();
  // Convert Sunday (0) -> 6, Monday (1) -> 0, etc.
  const diff = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diff);
  return formatDate(date);
}

/**
 * Get the end of the week (Sunday) for a given date.
 */
function getWeekEnd(dateStr: string): string {
  const date = parseDate(dateStr);
  const day = date.getDay();
  const diff = day === 0 ? 0 : 7 - day;
  date.setDate(date.getDate() + diff);
  return formatDate(date);
}

/**
 * Format a Date object back to "YYYY-MM-DD".
 */
function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Validate that a user hasn't exceeded daily/weekly reservation limits.
 *
 * Counts the user's non-cancelled, non-rejected reservations for the
 * given day and week, and checks against configured limits.
 */
export async function validateReservationLimits(
  userId: string,
  date: string
): Promise<ReservationLimitsValidation> {
  const supabase = await createClient();
  const limits = getSystemLimits();

  // Count today's reservations (excluding cancelled/rejected)
  const { data: todayData, error: todayError } = await supabase
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("date", date)
    .not("status", "in", '("cancelled","rejected")');

  if (todayError) {
    console.error("Error counting today's reservations:", todayError.message);
    // Non-critical — don't block the reservation, just skip validation
    return { success: true };
  }

  const todayCount = todayData?.length ?? 0;

  if (todayCount >= limits.maxReservationsPerDay) {
    return {
      success: false,
      error: `Anda telah mencapai had tempahan harian (${limits.maxReservationsPerDay} tempahan sehari)`,
      todayCount,
      dailyLimit: limits.maxReservationsPerDay,
    };
  }

  // Count this week's reservations
  const weekStart = getWeekStart(date);
  const weekEnd = getWeekEnd(date);

  const { data: weekData, error: weekError } = await supabase
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("date", weekStart)
    .lte("date", weekEnd)
    .not("status", "in", '("cancelled","rejected")');

  if (weekError) {
    console.error("Error counting weekly reservations:", weekError.message);
    // Non-critical
    return { success: true };
  }

  const weekCount = weekData?.length ?? 0;

  if (weekCount >= limits.maxReservationsPerWeek) {
    return {
      success: false,
      error: `Anda telah mencapai had tempahan mingguan (${limits.maxReservationsPerWeek} tempahan seminggu)`,
      weekCount,
      weeklyLimit: limits.maxReservationsPerWeek,
    };
  }

  return { success: true, todayCount, weekCount, dailyLimit: limits.maxReservationsPerDay, weeklyLimit: limits.maxReservationsPerWeek };
}

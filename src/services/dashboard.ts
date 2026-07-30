"use server";

import { createClient } from "@/lib/supabase/server";
import { format } from "date-fns";
import type { Reservation } from "@/types/database";

// ─── Types ──────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalRooms: number;
  todayReservations: number;
  pendingCount: number;
}

export interface RoomUsageItem {
  roomName: string;
  count: number;
}

export interface RecentActivityItem {
  id: string;
  status: Reservation["status"];
  userName: string;
  roomName: string;
  created_at: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────

function todayDateStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

function thirtyDaysAgoDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return format(d, "yyyy-MM-dd");
}

// ─── Services ───────────────────────────────────────────────────────────

/**
 * Fetch aggregated stats for the admin dashboard.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { totalRooms: 0, todayReservations: 0, pendingCount: 0 };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { totalRooms: 0, todayReservations: 0, pendingCount: 0 };
  }

  const today = todayDateStr();

  const [
    { count: totalRooms },
    { count: todayReservations },
    { count: pendingCount },
  ] = await Promise.all([
    supabase.from("rooms").select("*", { count: "exact", head: true }),
    supabase
      .from("reservations")
      .select("*", { count: "exact", head: true })
      .eq("date", today)
      .not("status", "in", '("cancelled","rejected")'),
    supabase
      .from("reservations")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  return {
    totalRooms: totalRooms ?? 0,
    todayReservations: todayReservations ?? 0,
    pendingCount: pendingCount ?? 0,
  };
}

/**
 * Fetch reservation counts per room for the last 30 days.
 */
export async function getRoomUsage(): Promise<RoomUsageItem[]> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return [];

  const fromDate = thirtyDaysAgoDateStr();
  const today = todayDateStr();

  // Fetch all active reservations in the date range with room name
  const { data, error } = await supabase
    .from("reservations")
    .select("room_id, rooms(name)")
    .gte("date", fromDate)
    .lte("date", today)
    .not("status", "in", '("cancelled","rejected")');

  if (error) {
    console.error("Error fetching room usage:", error.message);
    return [];
  }

  const reservations = data as unknown as (Reservation & { rooms: { name: string } | null })[];

  // Aggregate by room
  const counts = new Map<string, number>();
  for (const r of reservations) {
    const roomName = r.rooms?.name ?? "Tidak Diketahui";
    counts.set(roomName, (counts.get(roomName) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([roomName, count]) => ({ roomName, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Fetch the latest 10 reservations for the activity feed.
 */
export async function getRecentActivity(): Promise<RecentActivityItem[]> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return [];

  const { data, error } = await supabase
    .from("reservations")
    .select("id, status, created_at, profiles(name), rooms(name)")
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("Error fetching recent activity:", error.message);
    return [];
  }

  const reservations = data as unknown as (Pick<Reservation, "id" | "status" | "created_at"> & {
    profiles: { name: string } | null;
    rooms: { name: string } | null;
  })[];

  return reservations.map((r) => ({
    id: r.id,
    status: r.status,
    userName: r.profiles?.name ?? "Tidak Diketahui",
    roomName: r.rooms?.name ?? "Tidak Diketahui",
    created_at: r.created_at,
  }));
}

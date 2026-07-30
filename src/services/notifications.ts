"use server";

import { createClient } from "@/lib/supabase/server";
import type { Notification } from "@/types/database";

// ─── Read Operations ───────────────────────────────────────────────────

/**
 * Fetch all notifications for the current user, newest first.
 */
export async function getMyNotifications(): Promise<Notification[]> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Error fetching notifications:", error.message);
    return [];
  }

  return (data as Notification[]) ?? [];
}

/**
 * Get the count of unread notifications for the current user.
 */
export async function getUnreadCount(): Promise<number> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("read", false);

  if (error) {
    console.error("Error fetching unread count:", error.message);
    return 0;
  }

  return count ?? 0;
}

// ─── Mutation Operations ───────────────────────────────────────────────

/**
 * Mark a single notification as read.
 */
export async function markAsRead(id: string): Promise<boolean> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error marking notification as read:", error.message);
    return false;
  }

  return true;
}

/**
 * Mark all notifications as read for the current user.
 */
export async function markAllAsRead(): Promise<boolean> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", user.id)
    .eq("read", false);

  if (error) {
    console.error("Error marking all notifications as read:", error.message);
    return false;
  }

  return true;
}

/**
 * Create a notification for a specific user.
 * Used internally by other server actions (e.g., reservation actions).
 */
export async function createNotification(
  userId: string,
  message: string
): Promise<boolean> {
  const supabase = await createClient();

  const { error } = await supabase.from("notifications").insert({
    user_id: userId,
    message,
    read: false,
  });

  if (error) {
    console.error("Error creating notification:", error.message);
    return false;
  }

  return true;
}

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Notification } from "@/types/database";

const REFRESH_INTERVAL = 30_000; // 30 seconds

/**
 * Hook to fetch and manage notifications for the current user.
 * Auto-refreshes every 30 seconds.
 */
export function useNotifications(userId: string | undefined) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = useRef(createClient());

  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.current
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        console.error("Error fetching notifications:", error.message);
        return;
      }

      setNotifications((data as Notification[]) ?? []);
    } catch (err) {
      console.error("Error in useNotifications fetch:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  return { notifications, loading, refresh: fetchNotifications };
}

/**
 * Hook to get the count of unread notifications.
 * Auto-refreshes every 30 seconds.
 */
export function useUnreadCount(userId: string | undefined) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const supabase = useRef(createClient());

  const fetchCount = useCallback(async () => {
    if (!userId) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    try {
      const { count, error } = await supabase.current
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false);

      if (error) {
        console.error("Error fetching unread count:", error.message);
        return;
      }

      setUnreadCount(count ?? 0);
    } catch (err) {
      console.error("Error in useUnreadCount fetch:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchCount();

    const interval = setInterval(fetchCount, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchCount]);

  return { unreadCount, loading, refresh: fetchCount };
}

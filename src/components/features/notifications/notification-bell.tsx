"use client";

import { useState, useCallback } from "react";
import { Bell } from "lucide-react";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NotificationPanel } from "@/components/features/notifications/notification-panel";
import { useNotifications, useUnreadCount } from "@/hooks/use-notifications";
import {
  markAsRead,
  markAllAsRead,
} from "@/services/notifications";
import type { Notification } from "@/types/database";

interface NotificationBellProps {
  userId: string | undefined;
}

export function NotificationBell({ userId }: NotificationBellProps) {
  const [open, setOpen] = useState(false);

  const { notifications, loading, refresh } = useNotifications(userId);
  const { unreadCount, refresh: refreshCount } = useUnreadCount(userId);

  const handleMarkAsRead = useCallback(
    async (id: string) => {
      await markAsRead(id);
      refresh();
      refreshCount();
    },
    [refresh, refreshCount]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    await markAllAsRead();
    refresh();
    refreshCount();
  }, [refresh, refreshCount]);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      setOpen(newOpen);
    },
    []
  );

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="relative"
            aria-label="Notifikasi"
          >
            <Bell />
            {!loading && unreadCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            )}
          </Button>
        }
      />
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
      />
    </Popover>
  );
}

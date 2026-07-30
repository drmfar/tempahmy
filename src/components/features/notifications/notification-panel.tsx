"use client";

import { useCallback } from "react";
import { PopoverContent, PopoverHeader, PopoverTitle } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCheck, BellOff } from "lucide-react";
import type { Notification } from "@/types/database";

/**
 * Format a date as relative time ago (in Malay).
 */
function timeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "Baru sahaja";
  if (diffMin < 60) return `${diffMin} minit lalu`;
  if (diffHour < 24) return `${diffHour} jam lalu`;
  if (diffDay < 7) return `${diffDay} hari lalu`;

  return date.toLocaleDateString("ms-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface NotificationPanelProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
}

export function NotificationPanel({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
}: NotificationPanelProps) {
  const handleNotificationClick = useCallback(
    async (id: string) => {
      await onMarkAsRead(id);
    },
    [onMarkAsRead]
  );

  return (
    <PopoverContent
      align="end"
      side="bottom"
      sideOffset={8}
      className="w-80 max-h-80 p-0"
    >
      <PopoverHeader className="flex items-center justify-between p-3 border-b">
        <PopoverTitle>Notifikasi</PopoverTitle>
        {notifications.some((n) => !n.read) && (
          <Button
            variant="ghost"
            size="xs"
            onClick={onMarkAllAsRead}
            className="text-xs gap-1"
          >
            <CheckCheck className="size-3" />
            Tandakan Semua Dibaca
          </Button>
        )}
      </PopoverHeader>

      <div className="overflow-y-auto max-h-64">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 px-4 text-muted-foreground">
            <BellOff className="size-8 opacity-50" />
            <span className="text-sm">Tiada notifikasi</span>
          </div>
        ) : (
          <div className="divide-y">
            {notifications.map((notification) => (
              <button
                key={notification.id}
                onClick={() => handleNotificationClick(notification.id)}
                className={`
                  w-full text-left px-3 py-2.5 transition-colors hover:bg-muted/50
                  ${!notification.read ? "bg-primary/5" : ""}
                `}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm leading-snug flex-1">
                    {notification.message}
                  </p>
                  {!notification.read && (
                    <Badge variant="secondary" className="shrink-0 text-[10px] h-4 px-1.5">
                      Baharu
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {timeAgo(notification.created_at)}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </PopoverContent>
  );
}

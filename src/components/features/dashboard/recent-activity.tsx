"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ms } from "date-fns/locale/ms";
import type { Reservation } from "@/types/database";

// ─── Types ──────────────────────────────────────────────────────────────

export interface RecentActivityItem {
  id: string;
  status: Reservation["status"];
  userName: string;
  roomName: string;
  created_at: string;
}

interface RecentActivityProps {
  activities: RecentActivityItem[];
  className?: string;
}

// ─── Status action labels ───────────────────────────────────────────────

const STATUS_LABELS: Record<Reservation["status"], string> = {
  pending: "mencipta tempahan",
  approved: "telah diluluskan untuk",
  rejected: "ditolak untuk",
  cancelled: "dibatalkan untuk",
  completed: "diselesaikan untuk",
};

const STATUS_COLORS: Record<Reservation["status"], string> = {
  pending: "text-amber-600 dark:text-amber-400",
  approved: "text-emerald-600 dark:text-emerald-400",
  rejected: "text-red-600 dark:text-red-400",
  cancelled: "text-gray-500 dark:text-gray-400",
  completed: "text-blue-600 dark:text-blue-400",
};

// ─── Component ──────────────────────────────────────────────────────────

export function RecentActivity({ activities, className }: RecentActivityProps) {
  if (activities.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base font-medium">
            Aktiviti Terkini
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            Tiada aktiviti terkini
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Aktiviti Terkini
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {activities.map((activity) => (
            <li
              key={activity.id}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="mt-0.5 flex-shrink-0">
                <Clock className="size-4 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-medium">{activity.userName}</span>{" "}
                  <span
                    className={cn(
                      "text-xs font-medium",
                      STATUS_COLORS[activity.status]
                    )}
                  >
                    {STATUS_LABELS[activity.status]}
                  </span>{" "}
                  <span className="font-medium">{activity.roomName}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(activity.created_at), {
                    addSuffix: true,
                    locale: ms,
                  })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

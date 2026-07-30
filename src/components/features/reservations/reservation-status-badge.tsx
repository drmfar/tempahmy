"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Reservation } from "@/types/database";

// ─── Status Config ──────────────────────────────────────────────────────

const STATUS_LABELS: Record<Reservation["status"], string> = {
  pending: "Menunggu",
  approved: "Diluluskan",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  completed: "Selesai",
};

const STATUS_STYLES: Record<
  Reservation["status"],
  { variant: "default" | "secondary" | "destructive" | "outline" | "ghost" | "link"; className: string }
> = {
  pending: {
    variant: "outline",
    className:
      "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  approved: {
    variant: "default",
    className: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  rejected: {
    variant: "destructive",
    className: "",
  },
  cancelled: {
    variant: "secondary",
    className: "",
  },
  completed: {
    variant: "outline",
    className:
      "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-300",
  },
};

// ─── Component ──────────────────────────────────────────────────────────

interface ReservationStatusBadgeProps {
  status: Reservation["status"];
  className?: string;
}

export function ReservationStatusBadge({
  status,
  className,
}: ReservationStatusBadgeProps) {
  const config = STATUS_STYLES[status];

  return (
    <Badge
      variant={config.variant}
      className={cn(config.className, className)}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}

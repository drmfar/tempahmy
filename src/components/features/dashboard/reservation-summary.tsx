"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Clock, CheckCircle2, XCircle, Ban, CircleCheck } from "lucide-react";
import type { Reservation } from "@/types/database";

// ─── Types ─────────────────────────────────────────────────────────────

export interface ReservationCounts {
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
  completed: number;
}

interface ReservationSummaryProps {
  counts: ReservationCounts;
}

// ─── Config ────────────────────────────────────────────────────────────

const SUMMARY_ITEMS: {
  key: keyof ReservationCounts;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconWrapperClasses: string;
}[] = [
  {
    key: "pending",
    label: "Menunggu",
    icon: Clock,
    iconWrapperClasses:
      "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300",
  },
  {
    key: "approved",
    label: "Diluluskan",
    icon: CheckCircle2,
    iconWrapperClasses:
      "text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300",
  },
  {
    key: "rejected",
    label: "Ditolak",
    icon: XCircle,
    iconWrapperClasses:
      "text-red-600 bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800 dark:text-red-300",
  },
  {
    key: "cancelled",
    label: "Dibatalkan",
    icon: Ban,
    iconWrapperClasses:
      "text-slate-600 bg-slate-50 border-slate-200 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300",
  },
  {
    key: "completed",
    label: "Selesai",
    icon: CircleCheck,
    iconWrapperClasses:
      "text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-300",
  },
];

// ─── Component ──────────────────────────────────────────────────────────

export function ReservationSummary({ counts }: ReservationSummaryProps) {
  return (
    <div
      data-testid="reservation-summary"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {SUMMARY_ITEMS.map((item) => {
        const Icon = item.icon;
        const count = counts[item.key];

        return (
          <Card
            key={item.key}
            size="sm"
            data-testid={`summary-card-${item.key}`}
          >
            <CardContent className="flex items-center gap-3 p-3">
              <div
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg border ${item.iconWrapperClasses}`}
              >
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold leading-none tabular-nums">
                  {count}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.label}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

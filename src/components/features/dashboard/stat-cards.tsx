"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DoorOpen, CalendarDays, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────────────────

export interface StatCardData {
  label: string;
  value: number;
  icon: React.ElementType;
  href?: string;
  highlight?: boolean;
}

interface StatCardsProps {
  stats: StatCardData[];
  className?: string;
}

// ─── Single Stat Card ───────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, href, highlight }: StatCardData) {
  const content = (
    <Card
      className={cn(
        "transition-shadow hover:shadow-md",
        href && "cursor-pointer",
        highlight && "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950"
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <Icon
          className={cn(
            "size-4 text-muted-foreground",
            highlight && "text-amber-600 dark:text-amber-400"
          )}
        />
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            "text-2xl font-bold",
            highlight && "text-amber-700 dark:text-amber-300"
          )}
        >
          {value}
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <a href={href} className="block">
        {content}
      </a>
    );
  }

  return content;
}

// ─── Grid ───────────────────────────────────────────────────────────────

export function StatCards({ stats, className }: StatCardsProps) {
  if (stats.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
        className
      )}
    >
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </div>
  );
}

// ─── Predefined helper ──────────────────────────────────────────────────

export function createDashboardStats(
  totalRooms: number,
  todayReservations: number,
  pendingCount: number
): StatCardData[] {
  return [
    {
      label: "Jumlah Bilik",
      value: totalRooms,
      icon: DoorOpen,
    },
    {
      label: "Tempahan Hari Ini",
      value: todayReservations,
      icon: CalendarDays,
    },
    {
      label: "Menunggu Kelulusan",
      value: pendingCount,
      icon: Clock,
      highlight: pendingCount > 0,
      href: "/reservations?status=pending",
    },
  ];
}

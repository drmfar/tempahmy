"use client";

import { StatCards, createDashboardStats } from "./stat-cards";
import { RoomUsageChart } from "./room-usage-chart";
import { RecentActivity } from "./recent-activity";
import type { DashboardStats, RoomUsageItem, RecentActivityItem } from "@/services/dashboard";
import type { Profile } from "@/types/database";

// ─── Types ──────────────────────────────────────────────────────────────

interface AdminDashboardProps {
  profile: Profile;
  stats: DashboardStats;
  roomUsage: RoomUsageItem[];
  recentActivity: RecentActivityItem[];
}

// ─── Component ──────────────────────────────────────────────────────────

export function AdminDashboard({
  profile,
  stats,
  roomUsage,
  recentActivity,
}: AdminDashboardProps) {
  const cards = createDashboardStats(
    stats.totalRooms,
    stats.todayReservations,
    stats.pendingCount
  );

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold">
          Selamat datang, {profile.name}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Peranan: Admin | {profile.email}
        </p>
      </div>

      {/* Stat cards */}
      <StatCards stats={cards} />

      {/* Room usage chart + Recent activity grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <RoomUsageChart data={roomUsage} />
        <RecentActivity activities={recentActivity} />
      </div>
    </div>
  );
}

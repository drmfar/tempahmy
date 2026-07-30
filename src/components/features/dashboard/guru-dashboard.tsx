"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ReservationSummary,
  type ReservationCounts,
} from "./reservation-summary";
import { TodayReservations } from "./today-reservations";
import { UpcomingReservations } from "./upcoming-reservations";
import { categoriseReservation } from "@/lib/reservation-utils";
import { CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Profile, Reservation } from "@/types/database";

// ─── Types ─────────────────────────────────────────────────────────────

interface GuruDashboardProps {
  profile: Profile;
  reservations: Reservation[];
}

// ─── Helpers ───────────────────────────────────────────────────────────

/** Count reservations by status */
function countByStatus(reservations: Reservation[]): ReservationCounts {
  const counts: ReservationCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0,
  };

  for (const r of reservations) {
    if (r.status in counts) {
      counts[r.status as keyof ReservationCounts]++;
    }
  }

  return counts;
}

// ─── Component ──────────────────────────────────────────────────────────

export function GuruDashboard({ profile, reservations }: GuruDashboardProps) {
  const router = useRouter();
  const counts = countByStatus(reservations);

  // Categorize reservations into today / upcoming
  const now = new Date();
  const todayReservations: Reservation[] = [];
  const upcomingReservations: Reservation[] = [];

  for (const r of reservations) {
    const category = categoriseReservation(r, now);
    if (category === "today") {
      todayReservations.push(r);
    } else if (category === "upcoming") {
      upcomingReservations.push(r);
    }
  }

  // Build the count summary text
  const summaryParts: string[] = [];
  if (counts.pending > 0)
    summaryParts.push(`${counts.pending} menunggu`);
  if (counts.approved > 0)
    summaryParts.push(`${counts.approved} diluluskan`);
  const summaryText =
    summaryParts.length > 0
      ? summaryParts.join(", ")
      : "Tiada tempahan aktif";

  return (
    <div data-testid="guru-dashboard" className="space-y-6">
      {/* ── Welcome & Actions ─────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Papan Pemuka</h1>
          <p className="text-sm text-muted-foreground">
            Selamat datang, {profile.name}
          </p>
        </div>
        <Button
          data-testid="buat-tempahan-btn"
          size="lg"
          onClick={() => router.push("/rooms")}
        >
          <CalendarPlus className="size-4" />
          Buat Tempahan
        </Button>
      </div>

      {/* ── Count summary strip ────────────────────────────────── */}
      <Card size="sm">
        <CardContent className="px-4 py-3">
          <p className="text-sm">
            <span className="font-medium">Ringkasan:</span>{" "}
            <span className="text-muted-foreground">{summaryText}</span>
          </p>
        </CardContent>
      </Card>

      {/* ── Reservation Summary Cards ──────────────────────────── */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Ringkasan Status
        </h2>
        <ReservationSummary counts={counts} />
      </div>

      {/* ── Today's Reservations ────────────────────────────────── */}
      <TodayReservations reservations={todayReservations} />

      {/* ── Upcoming Reservations ───────────────────────────────── */}
      <UpcomingReservations reservations={upcomingReservations} />
    </div>
  );
}

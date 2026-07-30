"use client";

import { useState, useMemo } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReservationCard } from "@/components/features/reservations/reservation-card";
import { CalendarX, Clock, History } from "lucide-react";
import type { Reservation } from "@/types/database";
import { categoriseReservation } from "@/lib/reservation-utils";

// ─── Types ──────────────────────────────────────────────────────────────

interface MyReservationsViewProps {
  reservations: Reservation[];
}

// ─── Constants ──────────────────────────────────────────────────────────

const TAB_ICONS = {
  today: Clock,
  upcoming: CalendarX,
  history: History,
} as const;

const TAB_LABELS = {
  today: "Hari Ini",
  upcoming: "Akan Datang",
  history: "Sejarah",
} as const;

type TabKey = keyof typeof TAB_LABELS;

const TABS: TabKey[] = ["today", "upcoming", "history"];

// ─── Component ──────────────────────────────────────────────────────────

export function MyReservationsView({
  reservations,
}: MyReservationsViewProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("today");
  const [refreshKey, setRefreshKey] = useState(0);

  // Categorise reservations
  const grouped = useMemo(() => {
    const groups: Record<TabKey, Reservation[]> = {
      today: [],
      upcoming: [],
      history: [],
    };

    for (const res of reservations) {
      const group = categoriseReservation(res);
      groups[group].push(res);
    }

    return groups;
  }, [reservations, refreshKey]);

  const handleCancelled = () => {
    // Trigger a refresh by incrementing the key
    setRefreshKey((k) => k + 1);
  };

  const currentGroup = grouped[activeTab];
  const isEmpty = currentGroup.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tempahan Saya</h1>
        <p className="text-sm text-muted-foreground">
          Urus semua tempahan bilik anda
        </p>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as TabKey)}
      >
        <TabsList variant="default">
          {TABS.map((tab) => {
            const Icon = TAB_ICONS[tab];
            const count = grouped[tab].length;
            return (
              <TabsTrigger key={tab} value={tab}>
                <Icon className="size-3.5" />
                <span>{TAB_LABELS[tab]}</span>
                {count > 0 && (
                  <span className="ml-1 rounded-full bg-muted-foreground/15 px-1.5 py-0.5 text-xs font-medium tabular-nums">
                    {count}
                  </span>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Tab Contents */}
        {TABS.map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-4">
            {isEmpty ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                <div className="mb-3 rounded-full bg-muted p-3">
                  {(() => {
                    const Icon = TAB_ICONS[tab];
                    return <Icon className="size-6 text-muted-foreground" />;
                  })()}
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  Tiada tempahan di sini
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tab === "today"
                    ? "Anda tiada tempahan untuk hari ini"
                    : tab === "upcoming"
                      ? "Anda tiada tempahan akan datang"
                      : "Anda tiada sejarah tempahan"}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {currentGroup.map((reservation) => (
                  <ReservationCard
                    key={reservation.id}
                    reservation={reservation}
                    onCancelled={handleCancelled}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { useRouter } from "next/navigation";
import {
  getAllReservations,
} from "@/services/reservations";
import type { ReservationFilters as ServiceFilters } from "@/services/reservations";
import { ReservationFilters, getDateRangeFromFilter } from "@/components/features/reservations/reservation-filters";
import { ReservationAdminTable } from "@/components/features/reservations/reservation-admin-table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert, Clock, Loader2, RefreshCw } from "lucide-react";
import type { Reservation, Room } from "@/types/database";
import type { ReservationFilterValues } from "@/components/features/reservations/reservation-filters";

interface AdminReservationsViewProps {
  rooms: Room[];
}

// ─── Main Component ─────────────────────────────────────────────────────

export function AdminReservationsView({ rooms }: AdminReservationsViewProps) {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReservationFilterValues>({
    status: "all",
    dateFilter: "all",
    roomId: "all",
  });

  // ── Redirect non-admin ────────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && (!profile || profile.role !== "admin")) {
      router.replace("/dashboard");
    }
  }, [profile, authLoading, router]);

  // ── Fetch reservations with filters ───────────────────────────────────
  const fetchReservations = useCallback(async () => {
    setLoading(true);
    setActionError(null);

    try {
      const serviceFilters: ServiceFilters = {};

      if (filters.status !== "all") {
        serviceFilters.status = filters.status;
      }

      const dateRange = getDateRangeFromFilter(filters.dateFilter);
      if (dateRange.dateFrom) serviceFilters.dateFrom = dateRange.dateFrom;
      if (dateRange.dateTo) serviceFilters.dateTo = dateRange.dateTo;

      if (filters.roomId !== "all") {
        serviceFilters.roomId = filters.roomId;
      }

      const data = await getAllReservations(serviceFilters);
      setReservations(data);
    } catch {
      setActionError("Gagal memuatkan senarai tempahan");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (profile?.role === "admin") {
      fetchReservations();
    }
  }, [profile, fetchReservations]);

  // ── Action handlers ───────────────────────────────────────────────────
  const handleActionSuccess = useCallback(
    async (message: string) => {
      setActionSuccess(message);
      setActionError(null);
      await fetchReservations();
      setTimeout(() => setActionSuccess(null), 3000);
    },
    [fetchReservations]
  );

  const handleActionError = useCallback((message: string) => {
    setActionError(message);
    setActionSuccess(null);
    setTimeout(() => setActionError(null), 5000);
  }, []);

  // ── Split reservations ────────────────────────────────────────────────
  const pendingReservations = reservations.filter(
    (r) => r.status === "pending"
  );
  const otherReservations = reservations.filter(
    (r) => r.status !== "pending"
  );

  // ── Auth loading state ────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  // ── Not admin ─────────────────────────────────────────────────────────
  if (!profile || profile.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <ShieldAlert className="size-12 text-muted-foreground" />
        <p className="text-muted-foreground">
          Anda tidak mempunyai akses ke halaman ini
        </p>
        <Button variant="outline" onClick={() => router.push("/dashboard")}>
          Kembali ke Papan Pemuka
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Pengurusan Tempahan
          </h1>
          <p className="text-sm text-muted-foreground">
            Lulus, tolak, atau urus semua tempahan bilik
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchReservations} disabled={loading}>
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Segar Semula
        </Button>
      </div>

      {/* Success / Error messages */}
      {actionSuccess && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
          {actionSuccess}
        </div>
      )}
      {actionError && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {actionError}
        </div>
      )}

      {/* Filters */}
      <ReservationFilters
        rooms={rooms}
        filters={filters}
        onChange={setFilters}
      />

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Memuatkan tempahan...
        </div>
      )}

      {/* Pending reservations — highlighted section */}
      {!loading && pendingReservations.length > 0 && (
        <Card className="border-amber-200 dark:border-amber-800">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4 text-amber-500" />
              Menunggu Kelulusan ({pendingReservations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ReservationAdminTable
              reservations={pendingReservations}
              onError={handleActionError}
              onSuccess={handleActionSuccess}
            />
          </CardContent>
        </Card>
      )}

      {/* All other reservations */}
      {!loading && pendingReservations.length === 0 && otherReservations.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <p>Tiada tempahan dijumpai</p>
        </div>
      )}

      {!loading && otherReservations.length > 0 && (
        <>
          {pendingReservations.length > 0 && (
            <h2 className="text-lg font-semibold">Semua Tempahan</h2>
          )}
          <ReservationAdminTable
            reservations={otherReservations}
            onError={handleActionError}
            onSuccess={handleActionSuccess}
          />
        </>
      )}
    </div>
  );
}

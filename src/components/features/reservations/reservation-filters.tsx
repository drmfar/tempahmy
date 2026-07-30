"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Filter, X } from "lucide-react";
import { useState, useCallback } from "react";
import type { Room } from "@/types/database";
import type { Reservation } from "@/types/database";

export interface ReservationFilterValues {
  status: Reservation["status"] | "all";
  dateFilter: "today" | "week" | "month" | "all";
  roomId: "all" | string;
}

const STATUS_OPTIONS: { value: ReservationFilterValues["status"]; label: string }[] = [
  { value: "all", label: "Semua Status" },
  { value: "pending", label: "Menunggu" },
  { value: "approved", label: "Diluluskan" },
  { value: "rejected", label: "Ditolak" },
  { value: "cancelled", label: "Dibatalkan" },
  { value: "completed", label: "Selesai" },
];

const DATE_OPTIONS: { value: ReservationFilterValues["dateFilter"]; label: string }[] = [
  { value: "all", label: "Semua Tarikh" },
  { value: "today", label: "Hari Ini" },
  { value: "week", label: "Minggu Ini" },
  { value: "month", label: "Bulan Ini" },
];

interface ReservationFiltersProps {
  rooms: Room[];
  filters: ReservationFilterValues;
  onChange: (filters: ReservationFilterValues) => void;
}

/**
 * Compute the date range from a date filter selection.
 */
export function getDateRangeFromFilter(
  dateFilter: ReservationFilterValues["dateFilter"]
): { dateFrom?: string; dateTo?: string } {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  switch (dateFilter) {
    case "today":
      return { dateFrom: todayStr, dateTo: todayStr };
    case "week": {
      const dayOfWeek = today.getDay();
      const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const monday = new Date(today);
      monday.setDate(diff);
      const mondayStr = monday.toISOString().split("T")[0];
      return { dateFrom: mondayStr, dateTo: todayStr };
    }
    case "month": {
      const firstDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
      return { dateFrom: firstDay, dateTo: todayStr };
    }
    default:
      return {};
  }
}

export function ReservationFilters({
  rooms,
  filters,
  onChange,
}: ReservationFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const hasActiveFilters =
    filters.status !== "all" ||
    filters.dateFilter !== "all" ||
    filters.roomId !== "all";

  const updateFilter = useCallback(
    <K extends keyof ReservationFilterValues>(
      key: K,
      value: ReservationFilterValues[K]
    ) => {
      onChange({ ...filters, [key]: value });
    },
    [filters, onChange]
  );

  const clearFilters = useCallback(() => {
    onChange({ status: "all", dateFilter: "all", roomId: "all" });
  }, [onChange]);

  return (
    <div className="flex flex-col gap-3">
      {/* Toggle button */}
      <div className="flex items-center gap-2">
        <Button
          variant={isExpanded ? "secondary" : "outline"}
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <Filter className="size-3.5" />
          Penapis
          {hasActiveFilters && (
            <span className="ml-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              !
            </span>
          )}
        </Button>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="size-3.5" />
            Kosongkan
          </Button>
        )}
      </div>

      {/* Filter controls */}
      {isExpanded && (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-muted/30 p-3">
          {/* Status filter */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Status</Label>
            <Select
              value={filters.status}
              onValueChange={(v) =>
                updateFilter("status", (v as ReservationFilterValues["status"]) ?? "all")
              }
            >
              <SelectTrigger size="sm" className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date filter */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Tarikh</Label>
            <Select
              value={filters.dateFilter}
              onValueChange={(v) =>
                updateFilter(
                  "dateFilter",
                  (v as ReservationFilterValues["dateFilter"]) ?? "all"
                )
              }
            >
              <SelectTrigger size="sm" className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DATE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Room filter */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Bilik</Label>
            <Select
              value={filters.roomId}
              onValueChange={(v) => updateFilter("roomId", v ?? "all")}
            >
              <SelectTrigger size="sm" className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Bilik</SelectItem>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    {room.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, Clock, X } from "lucide-react";
import { format } from "date-fns";
import { ms } from "date-fns/locale";
import {
  computeAvailabilitySlots,
  fetchReservationsClient,
} from "@/services/rooms-client";
import type { Room } from "@/types/database";
import type { AvailabilitySlot } from "@/services/rooms-client";

interface RoomAvailabilityProps {
  room: Room;
}

export function RoomAvailability({ room }: RoomAvailabilityProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(false);

  const dateString = selectedDate
    ? selectedDate.toISOString().split("T")[0]!
    : null;

  const loadSlots = useCallback(async () => {
    if (!dateString) return;
    setLoading(true);
    try {
      const reservations = await fetchReservationsClient(room.id, dateString);
      const computed = computeAvailabilitySlots(room, reservations);
      setSlots(computed);
    } catch (error) {
      console.error("Error loading availability:", error);
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }, [room, dateString]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const formattedDate = selectedDate
    ? format(selectedDate, "dd MMM yyyy", { locale: ms })
    : "Pilih tarikh";

  const freeCount = slots.filter((s) => s.status === "free").length;

  return (
    <div className="space-y-4">
      {/* Date picker header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-5 text-muted-foreground" />
          <span className="text-sm font-medium">{formattedDate}</span>
        </div>
        <Popover>
          <PopoverTrigger
            render={
              <Button variant="outline" size="sm" className="gap-2">
                <CalendarDays className="size-4" />
                Pilih Tarikh
              </Button>
            }
          />
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              locale={ms}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Summary */}
      {!loading && slots.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-sm bg-emerald-500" />
            <span>
              <strong>{freeCount}</strong> slot bebas
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-sm bg-red-500" />
            <span>
              <strong>{slots.filter((s) => s.status === "booked").length}</strong>{" "}
              ditempah
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-sm bg-amber-500" />
            <span>
              <strong>{slots.filter((s) => s.status === "pending").length}</strong>{" "}
              menunggu
            </span>
          </div>
        </div>
      )}

      {/* Timeline slots */}
      <div className="space-y-1.5">
        {loading ? (
          // Skeleton loading state
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-1.5">
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-8 flex-1" />
            </div>
          ))
        ) : slots.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
            <Clock className="size-8 opacity-50" />
            <p className="text-sm">
              {selectedDate
                ? "Tiada data ketersediaan untuk tarikh ini"
                : "Pilih tarikh untuk melihat ketersediaan"}
            </p>
          </div>
        ) : (
          slots.map((slot) => (
            <div
              key={slot.start}
              className="flex items-center gap-3 rounded-md border px-3 py-2"
            >
              {/* Time label */}
              <span className="w-14 shrink-0 text-xs font-medium text-muted-foreground">
                {slot.start}
              </span>

              {/* Slot bar */}
              <div
                className={`h-7 flex-1 rounded-sm ${
                  slot.status === "free"
                    ? "bg-emerald-500/20 border border-emerald-500/40"
                    : slot.status === "pending"
                      ? "bg-amber-500/20 border border-amber-500/40"
                      : "bg-red-500/20 border border-red-500/40"
                }`}
              >
                {slot.reservation && (
                  <div className="flex h-full items-center justify-between px-2 text-xs">
                    <span className="truncate font-medium">
                      {slot.reservation.purpose ?? slot.reservation.subject ?? "Ditempah"}
                    </span>
                    <Badge
                      variant={
                        slot.status === "pending" ? "secondary" : "destructive"
                      }
                      className="ml-2 shrink-0"
                    >
                      {slot.status === "pending" ? "Menunggu" : "Ditempah"}
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

"use client";

import { useState, useCallback, useEffect } from "react";
import { CalendarView } from "@/components/features/calendar/calendar-view";
import { RoomSelector } from "@/components/features/calendar/room-selector";
import { EventDetails } from "@/components/features/calendar/event-details";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReservationForm } from "@/components/features/reservations/reservation-form";
import { fetchRoomsClient } from "@/services/rooms-client";
import { toast } from "@/components/ui/toast";
import { format } from "date-fns";
import type { CalendarEvent } from "@/services/calendar";
import type { Room, Reservation } from "@/types/database";
import { CalendarDays, RefreshCw } from "lucide-react";

export default function CalendarPage() {
  // ── State ──────────────────────────────────────────────────────────────
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showReservationForm, setShowReservationForm] = useState(false);
  const [prefillStart, setPrefillStart] = useState<Date | null>(null);
  const [prefillEnd, setPrefillEnd] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // ── Load rooms ────────────────────────────────────────────────────────
  useEffect(() => {
    fetchRoomsClient().then((data) => {
      setRooms(data.filter((r) => r.status === "active"));
      // Auto-select first room if none selected
      if (data.length > 0 && !selectedRoomId) {
        setSelectedRoomId(data[0]!.id);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──────────────────────────────────────────────────────────
  const handleRoomChange = useCallback((roomId: string) => {
    setSelectedRoomId(roomId || null);
  }, []);

  const handleSelectSlot = useCallback(
    (start: Date, end: Date, _roomId: string) => {
      setPrefillStart(start);
      setPrefillEnd(end);
      setShowReservationForm(true);
    },
    []
  );

  const handleEventClick = useCallback((event: CalendarEvent) => {
    setSelectedEvent(event);
  }, []);

  const handleCloseEventDetails = useCallback(() => {
    setSelectedEvent(null);
  }, []);

  const handleReservationSuccess = useCallback((_reservation: Reservation) => {
    setShowReservationForm(false);
    setPrefillStart(null);
    setPrefillEnd(null);
    setRefreshKey((k) => k + 1);

    // Show success toast
    toast.add({
      type: "success",
      title: "Tempahan Berjaya",
      description: "Tempahan anda telah dihantar untuk kelulusan.",
      timeout: 3000,
    });
  }, []);

  const handleCloseReservationForm = useCallback(() => {
    setShowReservationForm(false);
    setPrefillStart(null);
    setPrefillEnd(null);
  }, []);

  const handleStatusChanged = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  // ── Compute pre-fill time values ──────────────────────────────────────
  const prefillDate = prefillStart
    ? format(prefillStart, "yyyy-MM-dd")
    : undefined;

  const prefillStartTime = prefillStart
    ? format(prefillStart, "HH:mm")
    : undefined;

  const prefillEndTime = prefillEnd
    ? format(prefillEnd, "HH:mm")
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      {/* Page header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-semibold tracking-tight flex items-center gap-2">
            <CalendarDays className="size-6 text-primary" />
            Kalendar
          </h1>
          <p className="text-sm text-muted-foreground">
            Lihat dan urus tempahan bilik mengikut kalendar
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Room selector */}
          <RoomSelector value={selectedRoomId} onChange={handleRoomChange} />

          {/* Refresh button */}
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setRefreshKey((k) => k + 1)}
            aria-label="Segar semula kalendar"
          >
            <RefreshCw className="size-4" />
          </Button>
        </div>
      </div>

      {/* Selected room indicator */}
      {selectedRoomId && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            {rooms.find((r) => r.id === selectedRoomId)?.name ?? selectedRoomId}
          </Badge>
        </div>
      )}

      {/* Calendar */}
      <div key={refreshKey} className="rounded-xl border bg-background p-4">
        <CalendarView
          selectedRoomId={selectedRoomId}
          rooms={rooms}
          onSelectSlot={handleSelectSlot}
          onEventClick={handleEventClick}
        />
      </div>

      {/* Event Details Dialog */}
      <EventDetails
        event={selectedEvent}
        onClose={handleCloseEventDetails}
        onStatusChanged={handleStatusChanged}
      />

      {/* Reservation Form Dialog (new booking from empty slot) */}
      <Dialog
        open={showReservationForm}
        onOpenChange={(open) => {
          if (!open) handleCloseReservationForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Buat Tempahan Baru</DialogTitle>
          </DialogHeader>
          <ReservationForm
            rooms={rooms}
            preSelectedRoomId={selectedRoomId ?? undefined}
            onSuccess={handleReservationSuccess}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

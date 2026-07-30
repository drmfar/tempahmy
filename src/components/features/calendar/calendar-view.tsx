"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import type { EventClickInfo, DateSelectInfo } from "@fullcalendar/react";
import { Skeleton } from "@/components/ui/skeleton";
import "@fullcalendar/react/skeleton.css";
import {
  fetchCalendarEvents,
  transformReservationsToEvents,
  type CalendarEvent,
} from "@/services/calendar";
import type { Room } from "@/types/database";

interface CalendarViewProps {
  /** Currently selected room */
  selectedRoomId: string | null;
  /** Available rooms (for displaying names) */
  rooms: Room[];
  /** Called when an empty slot is clicked (date selection) */
  onSelectSlot?: (start: Date, end: Date, roomId: string) => void;
  /** Called when an existing event is clicked */
  onEventClick?: (event: CalendarEvent) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────

const HEADER_TOOLBAR = {
  left: "prev,next today",
  center: "title",
  right: "dayGridMonth,timeGridWeek,timeGridDay",
} as const;

const MALAY_LOCALE = {
  code: "ms",
  buttonText: {
    today: "Hari Ini",
    month: "Bulan",
    week: "Minggu",
    day: "Hari",
  },
  allDayText: "Sepanjang Hari",
  moreLinkText: "Lagi",
  noEventsText: "Tiada tempahan",
} as const;

// ─── Empty State Component ────────────────────────────────────────────────

function NoRoomSelected() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <svg
        className="mb-4 size-16 opacity-30"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <p className="text-lg font-medium">Pilih Bilik</p>
      <p className="text-sm">Sila pilih bilik untuk melihat kalendar tempahan</p>
    </div>
  );
}

// ─── Loading State Component ──────────────────────────────────────────────

function CalendarSkeleton() {
  return (
    <div className="space-y-3 pt-2">
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-[500px] w-full" />
    </div>
  );
}

// ─── Legend Component ─────────────────────────────────────────────────────

function CalendarLegend() {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      <div className="flex items-center gap-1.5">
        <span
          className="inline-block size-3 rounded-sm"
          style={{ backgroundColor: "#22c55e" }}
        />
        <span>Slot Bebas</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="inline-block size-3 rounded-sm"
          style={{ backgroundColor: "#ef4444" }}
        />
        <span>Ditempah / Diluluskan</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="inline-block size-3 rounded-sm"
          style={{ backgroundColor: "#eab308" }}
        />
        <span>Menunggu</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="inline-block size-3 rounded-sm"
          style={{ backgroundColor: "#9ca3af" }}
        />
        <span>Disekat</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────

/**
 * CalendarView wraps FullCalendar with events fetched from Supabase.
 * Handles date navigation, view switching, and responsive layout.
 */
export function CalendarView({
  selectedRoomId,
  rooms: _rooms,
  onSelectSlot,
  onEventClick,
}: CalendarViewProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Load events when room or visible date range changes ────────────
  const loadEvents = useCallback(
    async (startStr: string, endStr: string) => {
      if (!selectedRoomId) {
        setEvents([]);
        return;
      }

      setLoading(true);
      try {
        const reservations = await fetchCalendarEvents(
          selectedRoomId,
          startStr,
          endStr
        );
        setEvents(transformReservationsToEvents(reservations));
      } catch (error) {
        console.error("Error loading calendar events:", error);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    },
    [selectedRoomId]
  );

  // Reload events when the selected room changes
  useEffect(() => {
    if (!selectedRoomId) {
      setEvents([]);
      return;
    }

    // Fetch a broad range initially (current month ± buffer)
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 0);
    loadEvents(start.toISOString().split("T")[0]!, end.toISOString().split("T")[0]!);
  }, [selectedRoomId, loadEvents]);

  // ── Event handlers ─────────────────────────────────────────────────
  const handleDateSelect = useCallback(
    (selectInfo: DateSelectInfo) => {
      const roomId = selectedRoomId;
      if (!roomId) return;

      // Deselect after handling to clear the selection styling
      const calendarApi = selectInfo.view.calendar;
      calendarApi.unselect();

      onSelectSlot?.(selectInfo.start, selectInfo.end, roomId);
    },
    [selectedRoomId, onSelectSlot]
  );

  const handleEventClick = useCallback(
    (clickInfo: EventClickInfo) => {
      const fcEvent = clickInfo.event;
      const extendedProps = fcEvent.extendedProps as CalendarEvent["extendedProps"];

      const calendarEvent: CalendarEvent = {
        id: fcEvent.id,
        title: fcEvent.title,
        start: fcEvent.startStr,
        end: fcEvent.endStr,
        backgroundColor: fcEvent.color,
        borderColor: fcEvent.color,
        textColor: fcEvent.contrastColor,
        extendedProps,
      };

      onEventClick?.(calendarEvent);
    },
    [onEventClick]
  );

  // ── Dates render callback (load more events on navigation) ─────────
  const handleDatesSet = useCallback(
    (dateInfo: { start: Date; end: Date }) => {
      if (!selectedRoomId) return;
      const startStr = dateInfo.start.toISOString().split("T")[0]!;
      const endStr = dateInfo.end.toISOString().split("T")[0]!;
      loadEvents(startStr, endStr);
    },
    [selectedRoomId, loadEvents]
  );

  // ── All hooks must be above any conditional returns ───────────────

  // Malay locale for FullCalendar
  const malayLocale = useMemo(() => MALAY_LOCALE, []);

  // Header toolbar configuration
  const headerToolbar = useMemo(() => HEADER_TOOLBAR, []);

  // ── No room selected ───────────────────────────────────────────────
  if (!selectedRoomId) {
    return <NoRoomSelected />;
  }

  // ── Loading state ──────────────────────────────────────────────────
  if (loading && events.length === 0) {
    return <CalendarSkeleton />;
  }

  // ── Calendar view ──────────────────────────────────────────────────
  return (
    <div className="calendar-container">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={headerToolbar}
        events={events}
        selectable={true}
        selectMirror={true}
        dayMaxEvents={true}
        weekends={true}
        locale={malayLocale}
        height="auto"
        slotMinTime="07:00:00"
        slotMaxTime="19:00:00"
        allDaySlot={false}
        nowIndicator={true}
        select={handleDateSelect}
        eventClick={handleEventClick}
        datesSet={handleDatesSet}
      />

      <CalendarLegend />
    </div>
  );
}

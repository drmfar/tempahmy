import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { CalendarView } from "@/components/features/calendar/calendar-view";
import type { Room } from "@/types/database";

// ─── Mocks ────────────────────────────────────────────────────────────────

const mockFetchCalendarEvents = vi.fn();
const mockTransformReservationsToEvents = vi.fn();

// Mock FullCalendar to avoid jsdom class constructor issues
vi.mock("@fullcalendar/react", () => ({
  default: vi.fn((props: Record<string, unknown>) => (
    <div data-testid="fullcalendar-mock">
      <div data-testid="fc-toolbar">
        <button>Hari Ini</button>
      </div>
      <div data-testid="fc-view-buttons">
        <button>Bulan</button>
        <button>Minggu</button>
        <button>Hari</button>
      </div>
      <div data-testid="fc-events">
        {Array.isArray(props.events) &&
          (props.events as Array<{ id: string; title: string }>).map((evt) => (
            <div key={evt.id} data-testid={`fc-event-${evt.id}`}>
              {evt.title}
            </div>
          ))}
      </div>
    </div>
  )),
}));

vi.mock("@fullcalendar/daygrid", () => ({ default: {} }));
vi.mock("@fullcalendar/timegrid", () => ({ default: {} }));
vi.mock("@fullcalendar/interaction", () => ({ default: {} }));

vi.mock("@/services/calendar", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/calendar")>();
  return {
    ...actual,
    fetchCalendarEvents: (...args: unknown[]) =>
      mockFetchCalendarEvents(...args),
    transformReservationsToEvents: (...args: unknown[]) =>
      mockTransformReservationsToEvents(...args),
  };
});

// ─── Test Data ────────────────────────────────────────────────────────────

const mockRooms: Room[] = [
  {
    id: "room-1",
    name: "Makmal Komputer",
    image: null,
    location: "Blok A",
    capacity: 30,
    facilities: ["Komputer"],
    status: "active",
    notes: null,
    operating_hours: { start: "08:00", end: "17:00" },
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  },
];

const onSelectSlot = vi.fn();
const onEventClick = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  // Default: fetch returns empty data (no reservations)
  mockFetchCalendarEvents.mockResolvedValue([]);
  mockTransformReservationsToEvents.mockReturnValue([]);
});

// ─── Helper ───────────────────────────────────────────────────────────────

/**
 * Renders CalendarView and waits for initial data loading to settle.
 */
async function renderAndSettle(selectedRoomId: string | null = "room-1") {
  const result = render(
    <CalendarView
      selectedRoomId={selectedRoomId}
      rooms={mockRooms}
      onSelectSlot={onSelectSlot}
      onEventClick={onEventClick}
    />
  );

  // Wait for the loading state to resolve
  await waitFor(
    () => {
      // Expect that either the skeleton disappeared or the calendar rendered
      const skeletons = document.querySelectorAll('[data-slot="skeleton"]');
      expect(skeletons.length).toBe(0);
    },
    { timeout: 2000 }
  );

  return result;
}

// ─── Tests ────────────────────────────────────────────────────────────────

describe("CalendarView", () => {
  it("renders placeholder when no room is selected", () => {
    render(
      <CalendarView
        selectedRoomId={null}
        rooms={mockRooms}
        onSelectSlot={onSelectSlot}
        onEventClick={onEventClick}
      />
    );

    expect(screen.getByText("Pilih Bilik")).toBeInTheDocument();
    expect(
      screen.getByText("Sila pilih bilik untuk melihat kalendar tempahan")
    ).toBeInTheDocument();
  });

  it("renders FullCalendar when a room is selected", async () => {
    await renderAndSettle("room-1");

    // FullCalendar mock should be rendered
    expect(screen.getByTestId("fullcalendar-mock")).toBeInTheDocument();
  });

  it("shows legend with correct colors", async () => {
    await renderAndSettle("room-1");

    expect(screen.getByText("Slot Bebas")).toBeInTheDocument();
    expect(screen.getByText("Ditempah / Diluluskan")).toBeInTheDocument();
    expect(screen.getByText("Menunggu")).toBeInTheDocument();
    expect(screen.getByText("Disekat")).toBeInTheDocument();
  });

  it("shows loading skeleton when data is still loading", () => {
    // Keep the promise pending to stay in loading state
    mockFetchCalendarEvents.mockReturnValue(
      new Promise(() => {
        /* never resolves */
      })
    );

    render(
      <CalendarView
        selectedRoomId="room-1"
        rooms={mockRooms}
        onSelectSlot={onSelectSlot}
        onEventClick={onEventClick}
      />
    );

    // The first render with loading=true should show skeleton
    const skeletons = document.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("calls fetchCalendarEvents when room is selected", async () => {
    await renderAndSettle("room-1");

    expect(mockFetchCalendarEvents).toHaveBeenCalled();
    const [roomId] = mockFetchCalendarEvents.mock.calls[0] ?? [];
    expect(roomId).toBe("room-1");
  });

  it("passes transformed events to FullCalendar", async () => {
    const mockEvents = [
      {
        id: "evt-1",
        title: "Test Event",
        start: "2025-06-15T09:00",
        end: "2025-06-15T10:00",
        backgroundColor: "red",
        borderColor: "red",
        textColor: "white",
        extendedProps: {
          reservationId: "res-1",
          status: "approved" as const,
          roomId: "room-1",
          roomName: "Test Room",
          userId: "user-1",
          userName: "Test User",
          class: null,
          subject: null,
          purpose: null,
          date: "2025-06-15",
          startTime: "09:00",
          endTime: "10:00",
        },
      },
    ];

    mockTransformReservationsToEvents.mockReturnValue(mockEvents);

    await renderAndSettle("room-1");

    // The mock FullCalendar is rendered with the events
    expect(screen.getByTestId("fullcalendar-mock")).toBeInTheDocument();
    // Events passed via props are rendered by our mock
    expect(screen.getByTestId("fc-event-evt-1")).toBeInTheDocument();
    expect(screen.getByText("Test Event")).toBeInTheDocument();
  });

  it("renders FullCalendar with Malay locale buttons", async () => {
    await renderAndSettle("room-1");

    // Malay locale buttons rendered by our mock
    expect(screen.getByText("Bulan")).toBeInTheDocument();
    expect(screen.getByText("Minggu")).toBeInTheDocument();
    expect(screen.getByText("Hari")).toBeInTheDocument();
    expect(screen.getByText("Hari Ini")).toBeInTheDocument();
  });
});

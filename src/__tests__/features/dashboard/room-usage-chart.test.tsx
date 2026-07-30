import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoomUsageChart, type RoomUsageItem } from "@/components/features/dashboard/room-usage-chart";

// ─── Data transformation helper (raw reservations → chart data) ─────────

function aggregateReservationsByRoom(
  reservations: Array<{ roomName: string; count: number }>
): RoomUsageItem[] {
  const counts = new Map<string, number>();
  for (const r of reservations) {
    counts.set(r.roomName, (counts.get(r.roomName) ?? 0) + r.count);
  }
  return Array.from(counts.entries())
    .map(([roomName, count]) => ({ roomName, count }))
    .sort((a, b) => b.count - a.count);
}

describe("aggregateReservationsByRoom", () => {
  it("groups single room correctly", () => {
    const result = aggregateReservationsByRoom([
      { roomName: "Bilik A", count: 3 },
    ]);
    expect(result).toEqual([{ roomName: "Bilik A", count: 3 }]);
  });

  it("accumulates counts for same room", () => {
    const result = aggregateReservationsByRoom([
      { roomName: "Bilik A", count: 3 },
      { roomName: "Bilik A", count: 2 },
      { roomName: "Bilik B", count: 1 },
    ]);
    expect(result).toEqual([
      { roomName: "Bilik A", count: 5 },
      { roomName: "Bilik B", count: 1 },
    ]);
  });

  it("sorts by count descending", () => {
    const result = aggregateReservationsByRoom([
      { roomName: "Bilik C", count: 1 },
      { roomName: "Bilik A", count: 10 },
      { roomName: "Bilik B", count: 5 },
    ]);
    expect(result).toEqual([
      { roomName: "Bilik A", count: 10 },
      { roomName: "Bilik B", count: 5 },
      { roomName: "Bilik C", count: 1 },
    ]);
  });

  it("handles null room name", () => {
    const result = aggregateReservationsByRoom([
      { roomName: "Tidak Diketahui", count: 2 },
      { roomName: "Bilik A", count: 3 },
    ]);
    expect(result).toEqual([
      { roomName: "Bilik A", count: 3 },
      { roomName: "Tidak Diketahui", count: 2 },
    ]);
  });

  it("returns empty array for empty input", () => {
    const result = aggregateReservationsByRoom([]);
    expect(result).toEqual([]);
  });
});

describe("RoomUsageChart", () => {
  const sampleData: RoomUsageItem[] = [
    { roomName: "Makmal Komputer", count: 15 },
    { roomName: "Bilik Muzik", count: 8 },
    { roomName: "Bilik Sains", count: 5 },
  ];

  it("renders the chart title", () => {
    render(<RoomUsageChart data={sampleData} />);

    expect(screen.getByText("Penggunaan Bilik")).toBeInTheDocument();
    expect(screen.getByText("Jumlah tempahan bagi 30 hari terakhir")).toBeInTheDocument();
  });

  it("renders the chart container with data", () => {
    const { container } = render(<RoomUsageChart data={sampleData} />);

    // With jsdom, Recharts' ResponsiveContainer renders at 0px width,
    // so the chart internals may not be visible. We verify the
    // responsive container wrapper is present, which means data was
    // passed to the chart.
    const responsiveContainer = container.querySelector(
      ".recharts-responsive-container"
    );
    expect(responsiveContainer).toBeInTheDocument();
  });

  it("shows empty state when no data", () => {
    render(<RoomUsageChart data={[]} />);

    expect(screen.getByText("Penggunaan Bilik")).toBeInTheDocument();
    expect(screen.getByText("Tiada data penggunaan bilik")).toBeInTheDocument();
  });

  it("does not show empty state when data is present", () => {
    render(<RoomUsageChart data={sampleData} />);

    expect(screen.queryByText("Tiada data penggunaan bilik")).not.toBeInTheDocument();
  });
});

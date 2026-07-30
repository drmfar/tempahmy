import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  ReservationSummary,
  type ReservationCounts,
} from "@/components/features/dashboard/reservation-summary";

describe("ReservationSummary", () => {
  const baseCounts: ReservationCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0,
  };

  it("renders all five status cards", () => {
    render(<ReservationSummary counts={baseCounts} />);

    expect(screen.getByText("Menunggu")).toBeInTheDocument();
    expect(screen.getByText("Diluluskan")).toBeInTheDocument();
    expect(screen.getByText("Ditolak")).toBeInTheDocument();
    expect(screen.getByText("Dibatalkan")).toBeInTheDocument();
    expect(screen.getByText("Selesai")).toBeInTheDocument();
  });

  it("displays zero counts when no reservations exist", () => {
    render(<ReservationSummary counts={baseCounts} />);

    // Each card should show "0"
    const zeroElements = screen.getAllByText("0");
    expect(zeroElements).toHaveLength(5);
  });

  it("displays correct counts for each status", () => {
    const counts: ReservationCounts = {
      pending: 3,
      approved: 5,
      rejected: 1,
      cancelled: 2,
      completed: 7,
    };

    render(<ReservationSummary counts={counts} />);

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("has correct data-testid on the container", () => {
    render(<ReservationSummary counts={baseCounts} />);

    expect(screen.getByTestId("reservation-summary")).toBeInTheDocument();
  });

  it("renders individual card test ids", () => {
    render(<ReservationSummary counts={baseCounts} />);

    expect(screen.getByTestId("summary-card-pending")).toBeInTheDocument();
    expect(screen.getByTestId("summary-card-approved")).toBeInTheDocument();
    expect(screen.getByTestId("summary-card-rejected")).toBeInTheDocument();
    expect(screen.getByTestId("summary-card-cancelled")).toBeInTheDocument();
    expect(screen.getByTestId("summary-card-completed")).toBeInTheDocument();
  });

  it("renders icons for each status", () => {
    const { container } = render(<ReservationSummary counts={baseCounts} />);

    // Each card should have a lucide icon (svg)
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThanOrEqual(5);
  });
});

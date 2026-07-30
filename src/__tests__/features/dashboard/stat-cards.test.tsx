import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatCards, createDashboardStats, type StatCardData } from "@/components/features/dashboard/stat-cards";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("createDashboardStats", () => {
  it("returns three stat cards", () => {
    const stats = createDashboardStats(12, 5, 3);
    expect(stats).toHaveLength(3);
  });

  it("sets correct labels", () => {
    const stats = createDashboardStats(10, 7, 2);
    expect(stats[0]!.label).toBe("Jumlah Bilik");
    expect(stats[1]!.label).toBe("Tempahan Hari Ini");
    expect(stats[2]!.label).toBe("Menunggu Kelulusan");
  });

  it("sets correct values", () => {
    const stats = createDashboardStats(10, 7, 2);
    expect(stats[0]!.value).toBe(10);
    expect(stats[1]!.value).toBe(7);
    expect(stats[2]!.value).toBe(2);
  });

  it("sets highlight on pending when > 0", () => {
    const stats = createDashboardStats(10, 7, 2);
    expect(stats[2]!.highlight).toBe(true);
  });

  it("does not highlight pending when 0", () => {
    const stats = createDashboardStats(10, 7, 0);
    expect(stats[2]!.highlight).toBe(false);
  });

  it("sets href for pending card", () => {
    const stats = createDashboardStats(10, 7, 2);
    expect(stats[2]!.href).toBe("/reservations?status=pending");
  });

  it("does not set href for total rooms and today cards", () => {
    const stats = createDashboardStats(10, 7, 2);
    expect(stats[0]!.href).toBeUndefined();
    expect(stats[1]!.href).toBeUndefined();
  });
});

describe("StatCards", () => {
  const sampleStats: StatCardData[] = createDashboardStats(12, 5, 3);

  it("renders all three cards", () => {
    render(<StatCards stats={sampleStats} />);

    expect(screen.getByText("Jumlah Bilik")).toBeInTheDocument();
    expect(screen.getByText("Tempahan Hari Ini")).toBeInTheDocument();
    expect(screen.getByText("Menunggu Kelulusan")).toBeInTheDocument();
  });

  it("renders numeric values in each card", () => {
    render(<StatCards stats={sampleStats} />);

    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("renders a link for the pending card", () => {
    render(<StatCards stats={sampleStats} />);

    const link = screen.getByText("Menunggu Kelulusan").closest("a");
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/reservations?status=pending");
  });

  it("renders nothing when stats array is empty", () => {
    const { container } = render(<StatCards stats={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders all values as text", () => {
    render(<StatCards stats={sampleStats} />);

    // Each value should appear in a bold text element
    const values = screen.getAllByText(/^\d+$/);
    expect(values).toHaveLength(3);
    expect(values[0]).toHaveTextContent("12");
    expect(values[1]).toHaveTextContent("5");
    expect(values[2]).toHaveTextContent("3");
  });
});

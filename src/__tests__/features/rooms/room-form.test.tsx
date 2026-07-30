import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RoomForm } from "@/components/features/rooms/room-form";
import type { Room } from "@/types/database";

const mockRoom: Room = {
  id: "room-1",
  name: "Bilik Muzik",
  image: "https://example.com/muzik.jpg",
  location: "Blok A",
  capacity: 30,
  facilities: ["Projektor", "Pembesar Suara"],
  status: "active",
  notes: "Bilik khas untuk muzik",
  operating_hours: { start: "08:00", end: "17:00" },
  created_at: "2025-01-01",
  updated_at: "2025-01-01",
};

describe("RoomForm", () => {
  it("renders the form with empty default values in create mode", () => {
    const onSubmit = vi.fn();

    render(
      <RoomForm
        onSubmit={onSubmit}
        submitLabel="Tambah"
        isSubmitting={false}
      />
    );

    expect(screen.getByLabelText(/Nama/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Gambar/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Lokasi/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Kapasiti/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Kemudahan/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nota/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mula/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tamat/)).toBeInTheDocument();
  });

  it("renders pre-filled values in edit mode", () => {
    const onSubmit = vi.fn();

    render(
      <RoomForm
        room={mockRoom}
        onSubmit={onSubmit}
        submitLabel="Simpan"
        isSubmitting={false}
      />
    );

    const nameInput = screen.getByLabelText(/Nama/) as HTMLInputElement;
    const imageInput = screen.getByLabelText(/Gambar/) as HTMLInputElement;
    const locationInput = screen.getByLabelText(/Lokasi/) as HTMLInputElement;
    const notesInput = screen.getByLabelText(/Nota/) as HTMLTextAreaElement;

    expect(nameInput.value).toBe("Bilik Muzik");
    expect(imageInput.value).toBe("https://example.com/muzik.jpg");
    expect(locationInput.value).toBe("Blok A");
    expect(notesInput.value).toBe("Bilik khas untuk muzik");
  });

  it("shows validation error when name is empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <RoomForm onSubmit={onSubmit} submitLabel="Tambah" isSubmitting={false} />
    );

    const nameInput = screen.getByLabelText(/Nama/);
    await user.clear(nameInput);

    const submitButton = screen.getByRole("button", { name: /Tambah/ });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("Nama bilik diperlukan")).toBeInTheDocument();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("calls onSubmit with form data when valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <RoomForm onSubmit={onSubmit} submitLabel="Tambah" isSubmitting={false} />
    );

    await user.type(screen.getByLabelText(/Nama/), "Bilik Sains");
    await user.type(screen.getByLabelText(/Lokasi/), "Blok B");

    const submitButton = screen.getByRole("button", { name: /Tambah/ });
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    // React Hook Form passes (values, event) - check the values (first arg)
    const [formValues] = onSubmit.mock.calls[0] as [
      Record<string, unknown>,
      unknown,
    ];
    expect(formValues).toEqual(
      expect.objectContaining({
        name: "Bilik Sains",
        location: "Blok B",
      })
    );
  });

  it("disables submit button when submitting", () => {
    const onSubmit = vi.fn();

    render(
      <RoomForm
        onSubmit={onSubmit}
        submitLabel="Simpan"
        isSubmitting={true}
      />
    );

    const submitButton = screen.getByRole("button", { name: /Simpan/ });
    expect(submitButton).toBeDisabled();
  });
});

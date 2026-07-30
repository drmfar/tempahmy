"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Room } from "@/types/database";

// ─── Zod Schemas (Admin CRUD) ──────────────────────────────────────────

export const roomFormSchema = z.object({
  name: z.string().min(1, "Nama bilik diperlukan"),
  image: z.string().nullable().optional(),
  location: z.string().optional(),
  capacity: z.coerce
    .number()
    .int("Kapasiti mestilah nombor bulat")
    .min(0, "Kapasiti mestilah 0 atau lebih")
    .nullable()
    .optional(),
  facilities: z.array(z.string()).optional(),
  status: z.enum(["active", "inactive", "maintenance"]).optional(),
  notes: z.string().optional(),
  operating_hours_start: z.string().optional(),
  operating_hours_end: z.string().optional(),
});

export type RoomFormValues = z.infer<typeof roomFormSchema>;

const roomInsertSchema = z.object({
  name: z.string().min(1),
  image: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  capacity: z.number().int().min(0).nullable().optional(),
  facilities: z.array(z.string()).nullable().optional(),
  status: z.enum(["active", "inactive", "maintenance"]),
  notes: z.string().nullable().optional(),
  operating_hours: z.object({
    start: z.string(),
    end: z.string(),
  }),
});

// ─── Helpers ────────────────────────────────────────────────────────────

const FORM_DEFAULTS = {
  status: "active" as const,
  facilities: [] as string[],
  location: "",
  notes: "",
  operating_hours_start: "08:00",
  operating_hours_end: "17:00",
};

function mapFormToInsert(rawData: RoomFormValues) {
  // Parse through the form schema first to validate
  const data = roomFormSchema.parse(rawData);
  return roomInsertSchema.parse({
    name: data.name,
    image: data.image ?? null,
    location: data.location || FORM_DEFAULTS.location || null,
    capacity: data.capacity ?? null,
    facilities:
      data.facilities && data.facilities.length > 0
        ? data.facilities
        : null,
    status: data.status ?? FORM_DEFAULTS.status,
    notes: data.notes || null,
    operating_hours: {
      start: data.operating_hours_start ?? FORM_DEFAULTS.operating_hours_start,
      end: data.operating_hours_end ?? FORM_DEFAULTS.operating_hours_end,
    },
  });
}

// ─── Read Operations ────────────────────────────────────────────────────

export async function getRooms(): Promise<Room[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching rooms:", error.message);
    throw new Error("Gagal mengambil senarai bilik");
  }

  return (data as Room[]) ?? [];
}

export async function getRoomById(id: string): Promise<Room | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching room:", error.message);
    return null;
  }

  return data as Room;
}

// ─── Admin CRUD Operations ──────────────────────────────────────────────

export async function createRoom(
  formData: RoomFormValues
): Promise<{ success: boolean; room?: Room; error?: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Anda perlu log masuk" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { success: false, error: "Hanya admin boleh menambah bilik" };
  }

  const parsed = mapFormToInsert(formData);

  const { data, error } = await supabase
    .from("rooms")
    .insert(parsed)
    .select()
    .single();

  if (error) {
    console.error("Error creating room:", error.message);
    return { success: false, error: "Gagal menambah bilik" };
  }

  revalidatePath("/rooms");
  return { success: true, room: data as Room };
}

export async function updateRoom(
  id: string,
  formData: RoomFormValues
): Promise<{ success: boolean; room?: Room; error?: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Anda perlu log masuk" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { success: false, error: "Hanya admin boleh mengemaskini bilik" };
  }

  const parsed = mapFormToInsert(formData);

  const { data, error } = await supabase
    .from("rooms")
    .update(parsed)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating room:", error.message);
    return { success: false, error: "Gagal mengemaskini bilik" };
  }

  revalidatePath("/rooms");
  return { success: true, room: data as Room };
}

export async function deleteRoom(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Anda perlu log masuk" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { success: false, error: "Hanya admin boleh memadam bilik" };
  }

  const { error } = await supabase.from("rooms").delete().eq("id", id);

  if (error) {
    console.error("Error deleting room:", error.message);
    return { success: false, error: "Gagal memadam bilik" };
  }

  revalidatePath("/rooms");
  return { success: true };
}

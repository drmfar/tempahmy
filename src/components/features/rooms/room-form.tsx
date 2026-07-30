"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { roomFormSchema, type RoomFormValues } from "@/services/rooms";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import type { Room } from "@/types/database";

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Tidak Aktif" },
  { value: "maintenance", label: "Penyelenggaraan" },
] as const;

interface RoomFormProps {
  defaultValues?: Partial<RoomFormValues>;
  room?: Room | null;
  onSubmit: (values: RoomFormValues) => Promise<void>;
  submitLabel: string;
  isSubmitting: boolean;
}

function mapRoomToFormValues(room: Room): RoomFormValues {
  return {
    name: room.name,
    image: room.image,
    location: room.location ?? "",
    capacity: room.capacity,
    facilities: room.facilities ?? [],
    status: room.status,
    notes: room.notes ?? "",
    operating_hours_start: room.operating_hours?.start ?? "08:00",
    operating_hours_end: room.operating_hours?.end ?? "17:00",
  };
}

export function RoomForm({
  defaultValues,
  room,
  onSubmit,
  submitLabel,
  isSubmitting,
}: RoomFormProps) {
  const resolvedDefaults = room
    ? mapRoomToFormValues(room)
    : defaultValues ?? {
        name: "",
        image: null,
        location: "",
        capacity: null,
        facilities: [],
        status: "active" as const,
        notes: "",
        operating_hours_start: "08:00",
        operating_hours_end: "17:00",
      };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: resolvedDefaults,
  });

  const status = watch("status");
  const facilitiesRaw = watch("facilities") ?? [];

  const handleFacilitiesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const list = value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setValue("facilities", list);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {/* Name */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">
          Nama <span className="text-destructive">*</span>
        </Label>
        <Input
          id="name"
          placeholder="cth. Bilik Muzik"
          {...register("name")}
          aria-invalid={!!errors.name}
        />
        {errors.name && (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        )}
      </div>

      {/* Image URL */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="image">Gambar (URL)</Label>
        <Input
          id="image"
          placeholder="https://example.com/gambar.jpg"
          {...register("image")}
        />
      </div>

      {/* Location */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="location">Lokasi</Label>
        <Input
          id="location"
          placeholder="cth. Blok A, Tingkat 1"
          {...register("location")}
        />
      </div>

      {/* Capacity */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="capacity">Kapasiti</Label>
        <Input
          id="capacity"
          type="number"
          min={0}
          placeholder="cth. 30"
          {...register("capacity", { valueAsNumber: true })}
          aria-invalid={!!errors.capacity}
        />
        {errors.capacity && (
          <p className="text-xs text-destructive">
            {errors.capacity.message}
          </p>
        )}
      </div>

      {/* Facilities */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="facilities">Kemudahan</Label>
        <Input
          id="facilities"
          placeholder="Projektor, Pembesar Suara, Penghawa Dingin"
          value={(facilitiesRaw as string[]).join(", ")}
          onChange={handleFacilitiesChange}
        />
        {facilitiesRaw.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {(facilitiesRaw as string[]).map((f, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium"
              >
                {f}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Status */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="status">Status</Label>
        <Select
          value={status}
          onValueChange={(v) =>
            setValue("status", v as RoomFormValues["status"])
          }
        >
          <SelectTrigger id="status" className="w-full">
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

      {/* Operating Hours */}
      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-sm leading-none font-medium">
          Waktu Operasi
        </legend>
        <div className="flex items-center gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="operating_hours_start" className="text-xs">
              Mula
            </Label>
            <Input
              id="operating_hours_start"
              type="time"
              {...register("operating_hours_start")}
            />
          </div>
          <span className="mt-4 text-muted-foreground">—</span>
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="operating_hours_end" className="text-xs">
              Tamat
            </Label>
            <Input
              id="operating_hours_end"
              type="time"
              {...register("operating_hours_end")}
            />
          </div>
        </div>
      </fieldset>

      {/* Notes */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Nota</Label>
        <Textarea
          id="notes"
          rows={3}
          placeholder="Maklumat tambahan..."
          {...register("notes")}
        />
      </div>

      {/* Submit */}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting && <Loader2 className="animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}

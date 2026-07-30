"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  reservationFormSchema,
  createReservation,
  type ReservationFormValues,
  type CreateReservationResult,
} from "@/services/reservations";
import { fetchReservationsClient } from "@/services/rooms-client";
import { hasConflict, findNextAvailableSlot } from "@/lib/conflict-detection";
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
import { ConflictAlert } from "@/components/features/reservations/conflict-alert";
import { Loader2, CalendarPlus } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import type { Room, Reservation } from "@/types/database";
import type { UseFormReturn } from "react-hook-form";

// ─── Types ─────────────────────────────────────────────────────────────

interface ReservationFormProps {
  /** Pre-fill the room selection */
  preSelectedRoomId?: string;
  /** Available rooms for the dropdown */
  rooms: Room[];
  /** Callback on successful reservation creation */
  onSuccess?: (reservation: Reservation) => void;
  /** Callback on error */
  onError?: (error: string) => void;
}

// ─── Helper: duration in minutes ───────────────────────────────────────

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function getDurationMinutes(start: string, end: string): number {
  return timeToMinutes(end) - timeToMinutes(start);
}

// ─── Room Select component ─────────────────────────────────────────────

function RoomSelect({
  rooms,
  value,
  onChange,
  error,
  disabled,
}: {
  rooms: Room[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="room_id">
        Bilik <span className="text-destructive">*</span>
      </Label>
      <Select
        value={value || null}
        onValueChange={(v) => onChange(v ?? "")}
        disabled={disabled}
      >
        <SelectTrigger id="room_id" className="w-full">
          <SelectValue placeholder="Pilih bilik..." />
        </SelectTrigger>
        <SelectContent>
          {rooms.map((room) => (
            <SelectItem key={room.id} value={room.id}>
              {room.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

// ─── Conflict Checker Hook ─────────────────────────────────────────────

/**
 * Performs client-side conflict checking whenever the selected room,
 * date, start_time, or end_time changes.
 */
function useConflictCheck(
  form: UseFormReturn<ReservationFormValues>,
  rooms: Room[]
) {
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [conflictSuggestion, setConflictSuggestion] = useState<{
    start: string;
    end: string;
  } | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const roomId = form.watch("room_id");
  const date = form.watch("date");
  const startTime = form.watch("start_time");
  const endTime = form.watch("end_time");

  // Also watch for errors to clear conflict state
  const errors = form.formState.errors;

  // Clear conflict state when any field changes or when there are validation errors
  useEffect(() => {
    // Don't clear if we're in the middle of checking
    if (isChecking) return;

    // Don't show conflict if the form has basic validation errors
    if (!roomId || !date || !startTime || !endTime) {
      setConflictMessage(null);
      setConflictSuggestion(null);
      return;
    }

    // Validate end > start before checking
    const duration = getDurationMinutes(startTime, endTime);
    if (duration <= 0) {
      setConflictMessage(null);
      setConflictSuggestion(null);
      return;
    }

    // Debounced conflict check
    const timer = setTimeout(async () => {
      setIsChecking(true);

      try {
        const existingReservations = await fetchReservationsClient(
          roomId,
          date
        );

        const newReservation: Reservation = {
          id: "", // new reservation
          user_id: "",
          room_id: roomId,
          date,
          start_time: startTime,
          end_time: endTime,
          class: null,
          subject: null,
          purpose: null,
          status: "pending",
          rejection_reason: null,
          created_at: "",
          updated_at: "",
        };

        if (hasConflict(newReservation, existingReservations)) {
          // Find the appropriate room for operating hours
          const room = rooms.find((r) => r.id === roomId);
          const operatingHours = room?.operating_hours ?? {
            start: "08:00",
            end: "17:00",
          };

          const suggestion = findNextAvailableSlot(
            roomId,
            date,
            duration,
            existingReservations,
            operatingHours,
            startTime // preferred time
          );

          setConflictMessage(
            "Konflik: Masa yang dipilih bertindih dengan tempahan sedia ada"
          );
          setConflictSuggestion(suggestion);
        } else {
          // Also check operating hours
          const room = rooms.find((r) => r.id === roomId);
          if (room?.operating_hours) {
            const s = timeToMinutes(startTime);
            const e = timeToMinutes(endTime);
            const ops = timeToMinutes(room.operating_hours.start);
            const ope = timeToMinutes(room.operating_hours.end);

            if (s < ops || e > ope) {
              setConflictMessage(
                `Masa tempahan mesti dalam waktu operasi bilik (${room.operating_hours.start} - ${room.operating_hours.end})`
              );
              setConflictSuggestion(null);
              return;
            }
          }

          setConflictMessage(null);
          setConflictSuggestion(null);
        }
      } catch {
        // Silently fail conflict check - don't block the user
        setConflictMessage(null);
        setConflictSuggestion(null);
      } finally {
        setIsChecking(false);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timer);
  }, [roomId, date, startTime, endTime, rooms, isChecking]);

  // Clear when validation errors exist
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      setConflictMessage(null);
      setConflictSuggestion(null);
    }
  }, [errors]);

  const handleUseSuggestion = useCallback(
    (suggestion: { start: string; end: string }) => {
      form.setValue("start_time", suggestion.start, {
        shouldValidate: true,
      });
      form.setValue("end_time", suggestion.end, {
        shouldValidate: true,
      });
      setConflictMessage(null);
      setConflictSuggestion(null);
    },
    [form]
  );

  // Expose setters for server-side conflict handling
  const setConflictManually = useCallback(
    (message: string | null, suggestion: { start: string; end: string } | null) => {
      setConflictMessage(message);
      setConflictSuggestion(suggestion);
    },
    []
  );

  return {
    conflictMessage,
    conflictSuggestion,
    isChecking,
    handleUseSuggestion,
    setConflictManually,
  };
}

// ─── Main Component ────────────────────────────────────────────────────

export function ReservationForm({
  preSelectedRoomId,
  rooms,
  onSuccess,
  onError,
}: ReservationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationFormSchema),
    defaultValues: {
      room_id: preSelectedRoomId ?? "",
      date: "",
      start_time: "",
      end_time: "",
      class: "",
      subject: "",
      purpose: "",
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const {
    conflictMessage,
    conflictSuggestion,
    isChecking,
    handleUseSuggestion,
    setConflictManually,
  } = useConflictCheck(form, rooms);

  const roomId = watch("room_id");
  const date = watch("date");

  // Get today's date in YYYY-MM-DD format for min date
  const today = new Date().toISOString().split("T")[0]!;

  // ── Submit handler ───────────────────────────────────────────────────
  const onSubmit = useCallback(
    async (values: ReservationFormValues) => {
      // Don't submit if there's a conflict
      if (conflictMessage) return;

      setIsSubmitting(true);
      setServerError(null);

      try {
        const result: CreateReservationResult = await createReservation(values);

        if (result.success && result.reservation) {
          onSuccess?.(result.reservation);
        } else {
          // Handle server-side conflict suggestion
          if (result.conflictSuggestion) {
            setConflictManually(
              result.error ?? "Konflik dikesan",
              result.conflictSuggestion
            );
          } else {
            setServerError(result.error ?? "Gagal membuat tempahan");
            onError?.(result.error ?? "Gagal membuat tempahan");
          }
        }
      } catch {
        setServerError("Ralat tidak dijangka berlaku");
      } finally {
        setIsSubmitting(false);
      }
    },
    [conflictMessage, onSuccess, onError]
  );

  // ── Find selected room for operating hours display ───────────────────
  const selectedRoom = rooms.find((r) => r.id === roomId);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
    >
      {/* Room */}
      <RoomSelect
        rooms={rooms}
        value={roomId}
        onChange={(v) =>
          setValue("room_id", v, { shouldValidate: true })
        }
        error={errors.room_id?.message}
      />

      {/* Date */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="date">
          Tarikh <span className="text-destructive">*</span>
        </Label>
        <Input
          id="date"
          type="date"
          min={today}
          {...register("date")}
          aria-invalid={!!errors.date}
        />
        {errors.date && (
          <p className="text-xs text-destructive">{errors.date.message}</p>
        )}
      </div>

      {/* Start Time & End Time side-by-side */}
      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-sm leading-none font-medium">
          Masa Tempahan <span className="text-destructive">*</span>
        </legend>
        <div className="flex items-center gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="start_time" className="text-xs">
              Masa Mula
            </Label>
            <Input
              id="start_time"
              type="time"
              {...register("start_time")}
              aria-invalid={!!errors.start_time}
            />
          </div>
          <span className="mt-4 text-muted-foreground">—</span>
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="end_time" className="text-xs">
              Masa Tamat
            </Label>
            <Input
              id="end_time"
              type="time"
              {...register("end_time")}
              aria-invalid={!!errors.end_time}
            />
          </div>
        </div>
        {errors.start_time && (
          <p className="text-xs text-destructive">
            {errors.start_time.message}
          </p>
        )}
        {errors.end_time && !errors.start_time && (
          <p className="text-xs text-destructive">
            {errors.end_time.message}
          </p>
        )}

        {/* Operating hours hint */}
        {selectedRoom?.operating_hours && (
          <p className="text-xs text-muted-foreground">
            Waktu Operasi: {selectedRoom.operating_hours.start} -{" "}
            {selectedRoom.operating_hours.end}
          </p>
        )}

        {/* Checking indicator */}
        {isChecking && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" />
            Menyemak konflik...
          </p>
        )}
      </fieldset>

      {/* Class */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="class">Kelas</Label>
        <Input
          id="class"
          placeholder="cth. 5 Amanah"
          {...register("class")}
        />
      </div>

      {/* Subject */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="subject">Mata Pelajaran</Label>
        <Input
          id="subject"
          placeholder="cth. Matematik"
          {...register("subject")}
        />
      </div>

      {/* Purpose */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="purpose">Tujuan</Label>
        <Textarea
          id="purpose"
          rows={3}
          placeholder="cth. Kelas tambahan Matematik untuk Tahun 5"
          {...register("purpose")}
        />
      </div>

      {/* Conflict Alert */}
      {conflictMessage && (
        <ConflictAlert
          message={conflictMessage}
          suggestion={conflictSuggestion}
          onUseSuggestion={handleUseSuggestion}
        />
      )}

      {/* Server error */}
      {serverError && (
        <p className="text-sm text-destructive" role="alert">
          {serverError}
        </p>
      )}

      {/* Submit */}
      <Button
        type="submit"
        disabled={isSubmitting || isChecking || !!conflictMessage}
        className="w-full"
        size="lg"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="animate-spin" />
            Menyimpan...
          </>
        ) : (
          <>
            <CalendarPlus className="size-4" />
            Buat Tempahan
          </>
        )}
      </Button>
    </form>
  );
}

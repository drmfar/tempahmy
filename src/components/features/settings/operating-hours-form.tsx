"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export interface OperatingHoursFormValues {
  start: string;
  end: string;
}

interface OperatingHoursFormProps {
  /** Initial operating hours values */
  initialHours?: OperatingHoursFormValues;
  /** Room name for display */
  roomName: string;
  /** Callback on save */
  onSave: (hours: OperatingHoursFormValues) => Promise<void>;
  /** Callback on cancel */
  onCancel?: () => void;
  /** Whether the form is currently submitting */
  isSubmitting?: boolean;
  /** Validation error message */
  error?: string;
}

/**
 * Time picker form for editing a room's operating hours.
 * Validates that end time is after start time.
 */
export function OperatingHoursForm({
  initialHours,
  roomName,
  onSave,
  onCancel,
  isSubmitting = false,
  error,
}: OperatingHoursFormProps) {
  const [start, setStart] = useState(initialHours?.start ?? "08:00");
  const [end, setEnd] = useState(initialHours?.end ?? "17:00");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (initialHours) {
      setStart(initialHours.start);
      setEnd(initialHours.end);
    }
  }, [initialHours]);

  const validate = (): boolean => {
    if (!start || !end) {
      setValidationError("Sila isi kedua-dua masa mula dan masa tamat");
      return false;
    }

    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);
    const startMinutes = (startH ?? 0) * 60 + (startM ?? 0);
    const endMinutes = (endH ?? 0) * 60 + (endM ?? 0);

    if (endMinutes <= startMinutes) {
      setValidationError("Masa tamat mesti selepas masa mula");
      return false;
    }

    setValidationError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await onSave({ start, end });
  };

  const displayError = validationError ?? error;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-sm font-medium">
        {roomName}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="op-start">Masa Mula</Label>
          <Input
            id="op-start"
            type="time"
            value={start}
            onChange={(e) => {
              setStart(e.target.value);
              setValidationError(null);
            }}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="op-end">Masa Tamat</Label>
          <Input
            id="op-end"
            type="time"
            value={end}
            onChange={(e) => {
              setEnd(e.target.value);
              setValidationError(null);
            }}
            required
          />
        </div>
      </div>

      {displayError && (
        <p className="text-sm text-destructive">{displayError}</p>
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Batal
          </Button>
        )}
      </div>
    </form>
  );
}

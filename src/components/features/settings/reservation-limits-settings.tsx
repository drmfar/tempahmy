"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateSystemLimitsAction } from "@/services/settings";
import { toast } from "@/components/ui/toast";
import type { SystemLimits } from "@/lib/settings-store";

interface ReservationLimitsSettingsProps {
  /** Current system limits */
  initialLimits?: SystemLimits;
}

/**
 * Reservation limits configuration panel.
 * Allows admin to set max reservations per day/week per Guru.
 */
export function ReservationLimitsSettings({
  initialLimits,
}: ReservationLimitsSettingsProps) {
  const [maxPerDay, setMaxPerDay] = useState(
    String(initialLimits?.maxReservationsPerDay ?? 3)
  );
  const [maxPerWeek, setMaxPerWeek] = useState(
    String(initialLimits?.maxReservationsPerWeek ?? 10)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);

    const dayNum = parseInt(maxPerDay, 10);
    const weekNum = parseInt(maxPerWeek, 10);

    if (isNaN(dayNum) || dayNum < 1) {
      setError("Had harian mesti sekurang-kurangnya 1");
      return;
    }
    if (isNaN(weekNum) || weekNum < 1) {
      setError("Had mingguan mesti sekurang-kurangnya 1");
      return;
    }
    if (weekNum < dayNum) {
      setError("Had mingguan tidak boleh kurang daripada had harian");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await updateSystemLimitsAction({
        maxReservationsPerDay: dayNum,
        maxReservationsPerWeek: weekNum,
      });

      if (result.success) {
        toast.add({
          type: "success",
          title: "Had tempahan berjaya dikemaskini",
        });
      } else {
        setError(result.error ?? "Gagal mengemaskini had tempahan");
      }
    } catch {
      setError("Ralat tidak dijangka berlaku");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Had Tempahan</CardTitle>
        <CardDescription>
          Tetapkan had bilangan tempahan bagi setiap Guru.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="limit-day">Had Harian</Label>
            <Input
              id="limit-day"
              type="number"
              min={1}
              value={maxPerDay}
              onChange={(e) => {
                setMaxPerDay(e.target.value);
                setError(null);
              }}
              placeholder="Cth: 3"
            />
            <p className="text-xs text-muted-foreground">
              Bilangan maksimum tempahan sehari bagi seorang Guru
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="limit-week">Had Mingguan</Label>
            <Input
              id="limit-week"
              type="number"
              min={1}
              value={maxPerWeek}
              onChange={(e) => {
                setMaxPerWeek(e.target.value);
                setError(null);
              }}
              placeholder="Cth: 10"
            />
            <p className="text-xs text-muted-foreground">
              Bilangan maksimum tempahan seminggu bagi seorang Guru
            </p>
          </div>
        </div>

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        <Button onClick={handleSave} disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan"}
        </Button>
      </CardContent>
    </Card>
  );
}

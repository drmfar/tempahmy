"use client";

import { AlertTriangle, Lightbulb, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ConflictAlertProps {
  /** The conflict error message */
  message: string;
  /** Suggested next available slot, if any */
  suggestion?: { start: string; end: string } | null;
  /** Callback when user clicks "use suggested slot" */
  onUseSuggestion?: (suggestion: { start: string; end: string }) => void;
  className?: string;
}

/**
 * ConflictAlert displays a warning when a reservation conflict is detected.
 * If a suggested time slot is available, it offers the user the option to
 * use that slot instead.
 */
export function ConflictAlert({
  message,
  suggestion,
  onUseSuggestion,
  className,
}: ConflictAlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/50",
        className
      )}
    >
      {/* Error message */}
      <div className="flex items-start gap-2">
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
          {message}
        </p>
      </div>

      {/* Suggestion */}
      {suggestion && (
        <div className="flex flex-col gap-2 rounded-md border border-amber-300/50 bg-amber-100/50 p-3 dark:border-amber-700/50 dark:bg-amber-900/30">
          <div className="flex items-start gap-2">
            <Lightbulb
              className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                Cadangan
              </p>
              <p className="text-sm text-amber-800 dark:text-amber-200">
                Slot tersedia:{" "}
                <span className="font-semibold tabular-nums">
                  {suggestion.start}
                </span>{" "}
                -{" "}
                <span className="font-semibold tabular-nums">
                  {suggestion.end}
                </span>
              </p>
            </div>
          </div>

          {onUseSuggestion && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-1 w-fit border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-200 dark:hover:bg-amber-800"
              onClick={() => onUseSuggestion(suggestion)}
            >
              Guna slot ini
              <ArrowRight className="size-3.5" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Simple in-memory settings store (MVP).
 *
 * Stores system-wide reservation limits. In production, these would be
 * persisted to a `settings` table in Supabase. For MVP, we use an
 * in-memory store that resets on server restart.
 */

export interface SystemLimits {
  /** Maximum reservations per user per day */
  maxReservationsPerDay: number;
  /** Maximum reservations per user per week */
  maxReservationsPerWeek: number;
}

const DEFAULT_LIMITS: SystemLimits = {
  maxReservationsPerDay: 3,
  maxReservationsPerWeek: 10,
};

let currentLimits: SystemLimits = { ...DEFAULT_LIMITS };

export function getSystemLimits(): SystemLimits {
  return { ...currentLimits };
}

export function updateSystemLimits(limits: Partial<SystemLimits>): SystemLimits {
  currentLimits = {
    ...currentLimits,
    ...limits,
  };
  return { ...currentLimits };
}

export function resetSystemLimits(): SystemLimits {
  currentLimits = { ...DEFAULT_LIMITS };
  return { ...currentLimits };
}

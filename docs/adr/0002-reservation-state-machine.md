# Reservation state machine

Reservations follow a strict lifecycle: Pending → Approved/Rejected → Completed, or Pending/Guru → Cancelled.

Key decisions:
- Guru can cancel their own reservations at any point before the reservation time, including after approval.
- Admin can cancel any reservation at any point.
- Admin can override: force-approve a reservation that conflicts with an existing Approved reservation. The conflicting reservation is NOT automatically bumped — admin handles that manually. All overrides are logged in the audit log.
- Auto-complete: a background job (or lazy check on read) marks reservations as Completed when their end time has passed.
- Admin can reject a Pending reservation at any point.

Alternatives considered: automatic bump on override (rejected — too aggressive, admin should decide), time-limited cancellation window (rejected — adds complexity with little value for school context).

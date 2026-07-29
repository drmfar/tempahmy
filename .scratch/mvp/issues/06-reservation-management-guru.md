# 06 — Reservation Management (Guru)

**What to build:** A Guru can view all their Reservations, see the status of each (Pending, Approved, Rejected, Cancelled, Completed), cancel their own Reservations before the reservation time, and view their Reservation history.

**Blocked by:** 05 — Reservation Creation + Conflict Detection

**Status:** ready-for-agent

- [ ] Create "My Reservations" page showing all Guru's reservations
- [ ] Display reservation status with visual indicators (colors/badges)
- [ ] Separate view for: Today's reservations, Upcoming reservations, Past reservations
- [ ] Implement cancel reservation functionality with confirmation dialog
- [ ] Guru can only cancel their own reservations (enforced via RLS + UI)
- [ ] Show reservation details: Room name, date, time, class, subject, purpose, status
- [ ] Handle auto-complete: reservations with end time passed show as Completed
- [ ] Set up RLS: Guru can read all reservations but only update (cancel) their own
- [ ] Test that Guru can view and cancel their own reservations

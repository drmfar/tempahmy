# 05 — Reservation Creation + Conflict Detection

**What to build:** A Guru can create a Reservation by selecting a Room, date, start time, end time, and filling in class, subject, and purpose. The system checks for Conflicts before submitting. If a Conflict is detected, the system suggests the next available slot on the same day. The Reservation starts in Pending status.

**Blocked by:** 03 — Room CRUD (Admin), 04 — Room List & Details (Guru)

**Status:** ready-for-agent

- [ ] Create reservation form with fields: Room (pre-selected or chosen), date, start time, end time, class, subject, purpose
- [ ] Implement conflict detection logic: check for overlapping Approved/Pending reservations for the same Room on the same date
- [ ] Adjacent Reservations (end time = start time of next) must be allowed — not a Conflict
- [ ] When Conflict detected, show error message and suggest next available time slot on same day
- [ ] Validate that reservation time is within Room's operating hours
- [ ] Set reservation status to "Pending" on creation
- [ ] Store reservation in `reservations` table with correct fields
- [ ] Show success confirmation after submission
- [ ] Set up RLS: Guru can only create reservations for themselves; can read all reservations
- [ ] Test conflict detection: overlapping blocked, adjacent allowed, only Pending/Approved cause conflicts

# 08 — Calendar View

**What to build:** A user can see a Calendar View of Reservations with color-coded slots. Green = Available, Red = Booked, Yellow = Pending, Grey = Blocked. Clicking a slot initiates a Reservation for that time.

**Blocked by:** 05 — Reservation Creation + Conflict Detection

**Status:** ready-for-agent

- [ ] Integrate FullCalendar library into the project
- [ ] Build calendar page showing Reservations for a selected Room
- [ ] Color-code slots: green (available), red (booked/Approved), yellow (Pending), grey (Blocked)
- [ ] Implement date navigation (week/month views)
- [ ] Room selector to switch between Rooms on the calendar
- [ ] Click on empty slot to open reservation form pre-filled with Room and time
- [ ] Click on existing reservation to view details
- [ ] Show operating hours as the calendar boundaries
- [ ] Make calendar responsive for mobile (simplified day view)
- [ ] Test that calendar accurately reflects reservation statuses

# 12 — Settings (Operating Hours & Limits)

**What to build:** An Admin can set Operating Hours for each Room (e.g., 7:00 AM - 5:00 PM), set maximum Reservations per day per Guru, and set maximum Reservations per week per Guru. These settings enforce fair usage and prevent booking outside school hours.

**Blocked by:** 03 — Room CRUD (Admin)

**Status:** ready-for-agent

- [ ] Create Admin settings page
- [ ] Implement per-Room operating hours settings (start time, end time)
- [ ] Reservation creation validates against operating hours — reject if outside
- [ ] Implement max reservations per day per Guru setting (system-wide)
- [ ] Implement max reservations per week per Guru setting (system-wide)
- [ ] Show current limits on the settings page
- [ ] Validate that new reservations don't exceed limits before allowing submission
- [ ] Set up RLS: only Admin can read/update settings
- [ ] Test operating hours enforcement
- [ ] Test max reservation limits enforcement

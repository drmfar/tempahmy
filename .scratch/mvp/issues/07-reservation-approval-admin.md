# 07 — Reservation Approval (Admin)

**What to build:** An Admin can see a list of Pending Reservations, approve them, reject them with a reason, override Conflicts (force-approve even when there's a conflict), and cancel any Reservation at any point. Overrides are logged.

**Blocked by:** 05 — Reservation Creation + Conflict Detection

**Status:** ready-for-agent

- [ ] Create Admin reservation management page showing all reservations with filters
- [ ] Show Pending reservations prominently with approve/reject actions
- [ ] Implement approve reservation: change status from Pending to Approved
- [ ] Implement reject reservation: change status from Rejected, require a rejection reason
- [ ] Implement override: Admin can force-approve a reservation that conflicts with an existing Approved/Pending reservation
- [ ] When overriding, the conflicting reservation is NOT automatically cancelled — Admin handles manually
- [ ] Log all overrides (who, when, which reservation, what was overridden)
- [ ] Admin can cancel any reservation at any point
- [ ] Set up RLS: Admin can read/update all reservations
- [ ] Test approve, reject, override, and cancel flows

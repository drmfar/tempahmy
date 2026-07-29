# 09 — Notifications

**What to build:** Users receive in-app notifications for reservation events. Guru gets notified when their reservation is Approved, Rejected, or Cancelled. Admin gets notified when a new reservation is submitted or when a Guru cancels an Approved reservation.

**Blocked by:** 05 — Reservation Creation + Conflict Detection, 06 — Reservation Management (Guru), 07 — Reservation Approval (Admin)

**Status:** ready-for-agent

- [ ] Create `notifications` table with fields: id, user_id, message, read, created_at
- [ ] Implement notification creation on reservation events:
  - Guru notified on: Approved, Rejected, Cancelled (by Admin)
  - Admin notified on: New reservation submitted, Guru cancelled Approved reservation
- [ ] Build notification bell icon in Topbar with unread count badge
- [ ] Build notification dropdown/panel showing recent notifications
- [ ] Mark notifications as read when viewed
- [ ] Set up RLS: users can only read their own notifications
- [ ] Test notification creation and display for all event types

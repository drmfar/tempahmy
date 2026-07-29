# Sistem Tempahan Bilik Khas Sekolah

A digital room reservation system for Malaysian schools, replacing manual booking books with a web application for teachers and administrators.

## Language

**Reservation**:
The act of reserving a school room for a specific time, date, and purpose. This is the core entity of the system.
_Avoid_: Booking, tempahan (use only in UI/translation context)

**Room**:
A physical, indoor space in the school that can be reserved (e.g., computer lab, library, meeting room). Always a fixed location with a door.
_Avoid_: Venue, space, bilik (use only in UI/translation context)

**Reservation Status**:
The lifecycle state of a reservation. Valid states: Pending, Approved, Rejected, Cancelled, Completed.
_Avoid_: Booking status, tempahan status

**Pending**:
Initial state when a Guru submits a reservation. Awaiting Admin approval.
_Avoid_: Menunggu (use only in UI)

**Approved**:
Admin has approved the reservation. The Guru has confirmed access to the room.
_Avoid_: Diluluskan (use only in UI)

**Rejected**:
Admin has rejected the reservation.
_Avoid_: Ditolak (use only in UI)

**Cancelled**:
Reservation was cancelled by the Guru or Admin before the reservation time.
_Avoid_: Dibatalkan (use only in UI)

**Completed**:
Reservation time has passed. Auto-set by system when the reservation window closes.
_Avoid_: Selesai (use only in UI)

**Conflict**:
Two reservations for the same room with overlapping time ranges. Only Approved and Pending reservations can cause conflicts. Rejected, Cancelled, and Completed reservations do not block new bookings.
_Avoid_: Overlap, pertindihan (use only in UI/translation context)

**Adjacent Reservation**:
Two reservations where one ends exactly when the next begins (e.g., 9:00-10:00 and 10:00-11:00). This is NOT a conflict — back-to-back bookings are allowed.
_Avoid_: Back-to-back, berturut-turut (use only in UI)

**Conflict Suggestion**:
When a conflict is detected, the system suggests the next available time slot on the same day for the same room. Not a different day or different room.
_Avoid_: Alternative slot, cadangan (use only in UI)

**Override**:
Admin force-approves a reservation that conflicts with an existing Approved/Pending reservation. The existing reservation is NOT automatically cancelled — admin handles that manually. All overrides are logged in the audit log.
_Avoid_: Force approve, terpaksa (use only in UI)

**Operating Hours**:
The time window during which a room is available for reservation (e.g., 7:00 AM - 5:00 PM). Set by admin per room.
_Avoid_: Room hours, waktu operasi (use only in UI/translation context)

**Time Slot**:
A specific start and end time chosen by the teacher within the room's operating hours. Not a fixed period — can be any duration (e.g., 7:45-8:15).
_Avoid_: Period, session, slot (overloaded term)

**Guru (Teacher)**:
A school teacher who can view rooms, make reservations, and manage their own reservations. This is the primary user role.
_Avoid_: User, teacher, pengguna (use only in UI/translation context)

**Admin**:
A user with elevated privileges who can approve/reject reservations, manage rooms, manage users, and view statistics. A user can be both Guru and Admin simultaneously.
_Avoid_: Administrator, pentadbir (use only in UI/translation context)

**User**:
A generic term for any authenticated person in the system. Always prefer Guru or Admin when the specific role is known.
_Avoid_: Using "User" when Guru or Admin is more precise

**Notification**:
An in-app alert sent to users when a relevant event occurs (e.g., reservation approved, cancelled). Notifications are stored in the database and displayed in the app.
_Avoid_: Alert, pop-up, notifikasi (use only in UI)

**Reminder**:
A notification sent to the Guru on the morning of their reservation day. Not 24 hours before — morning-of is more useful for school schedules.
_Avoid_: Pengingatan (use only in UI)

**Email Notification**:
An optional email sent alongside in-app notifications. User-level opt-in toggle. Implemented as a future feature.
_Avoid_: E-mel (use only in UI)

**Recurring Reservation**:
A reservation pattern that repeats on a schedule (e.g., every Monday 9-10 AM for 8 weeks). Stored as a parent record with individual instance rows in the reservations table. First admin approval approves the entire series.
_Avoid_: Repeat booking, tempahan berulang (use only in UI)

**Reservation Instance**:
A single occurrence within a recurring reservation series. Each instance is a separate row in the reservations table with its own status. Individual instances can be cancelled without affecting the rest of the series.
_Avoid_: Occurrence, instance (only use "instance" internally)

**Room Block**:
A date (or date range) when a specific room is unavailable for reservation. Set by admin for maintenance, events, or other reasons. Stored in the `blocked_dates` table with scope `room`.
_Avoid_: Block tarikh, room unavailable (use only in UI)

**Holiday**:
A school-wide date when NO rooms can be reserved. Set by admin or auto-imported from school calendar. Stored in the `blocked_dates` table with scope `school`.
_Avoid_: Cuti, public holiday (use only in UI)

**Blocked Date**:
A record in the `blocked_dates` table representing either a Room Block (scope: room) or a Holiday (scope: school). Both block reservations, but at different scopes.
_Avoid_: Block, blocked (use "Blocked Date" as the full term)

**Reservation Template**:
A saved combination of room, time range, subject, class, and purpose. Allows a Guru to pre-fill the reservation form with one click. The Guru still picks the date when using a template.
_Avoid_: Booking template, template tempahan (use only in UI)

**Favourite Room**:
A quick-access bookmark for frequently used rooms. Shows availability for that room. Does not pre-fill any reservation details — it's a shortcut to view the room, not to book it.
_Avoid_: Bilik kegemaran, bookmark (use only in UI)

**TV Mode**:
A public, read-only display mounted outside a room's door. Shows the current reservation and next reservation for that room. Auto-refreshes every 30 seconds. No login required. No navigation — purely informational.
_Avoid_: Kiosk mode, paparan TV (use only in UI)

**QR Code**:
A scannable code on the room's door that links to that room's reservation page. Admin generates and prints it. When scanned, the Guru sees the room's details, availability calendar, and can initiate a reservation.
_Avoid_: Barcode, kod QR (use only in UI)

**Activity Log**:
A chronological record of all significant system events (reservations created/approved/cancelled/overridden, rooms managed, roles changed, blocks applied). Admin sees all activity. Guru sees only activity related to their own reservations. Retained for the current school year plus 1 year.
_Avoid_: Audit log, audit trail (use "Activity Log" as the canonical term)

**Announcement**:
A message posted by Admin visible to all users. Displayed as a banner on the dashboard and on a dedicated Announcements page. Can have an optional expiry date (auto-hides when expired) and optional priority level (urgent = red banner, normal = blue banner).
_Avoid_: Pengumuman, notice (use only in UI)

## Rules

- Language terms are defined in English. Malay translations appear in UI only.
- Domain model terms must match the database schema naming.
- The DB table is `reservations`, not `bookings`.

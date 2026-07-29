# Sistem Tempahan Bilik Khas Sekolah — MVP Spec

Status: ready-for-agent

## Problem Statement

Malaysian schools currently manage room reservations using manual booking books. This process is error-prone, slow, and lacks visibility. Teachers cannot easily see room availability, admins cannot efficiently approve or track reservations, and there is no audit trail for disputes. The school needs a digital system that replaces the manual process with a modern, mobile-friendly web application.

## Solution

A Next.js + Supabase web application that allows teachers (Guru) to view rooms, check availability, and submit reservations, while admins can approve/reject reservations, manage rooms, and view a dashboard. The system includes a calendar view with conflict detection, real-time status updates, and role-based access control.

## User Stories

### Authentication

1. As a Guru, I want to log in using my Google account, so that I don't need to remember another password
2. As an Admin, I want to log in using my Google account, so that authentication is consistent across the school
3. As a logged-in user, I want to see my name and role in the topbar, so that I know which account I'm using
4. As a logged-in user, I want to log out securely, so that my session is terminated

### Room Management (Guru)

5. As a Guru, I want to see a list of all Rooms, so that I know what spaces are available
6. As a Guru, I want to see Room details (name, image, location, capacity, facilities, notes), so that I can choose the right Room for my needs
7. As a Guru, I want to see Room availability on a specific date, so that I can find an empty time slot
8. As a Guru, I want to filter Rooms by availability, so that I only see Rooms that are free when I need them

### Room Management (Admin)

9. As an Admin, I want to add a new Room with name, image, location, capacity, facilities, and notes, so that the school can register all bookable spaces
10. As an Admin, I want to edit Room details, so that I can keep information up to date
11. As an Admin, I want to delete a Room, so that I can remove spaces that are no longer available
12. As an Admin, I want to set Operating Hours for each Room (e.g., 7:00 AM - 5:00 PM), so that reservations are only allowed during school hours

### Reservation Creation

13. As a Guru, I want to select a Room, pick a date, and choose a start and end time, so that I can reserve the space I need
14. As a Guru, I want the system to check for Conflicts before submitting, so that I don't accidentally double-book
15. As a Guru, I want to see a Conflict Suggestion (next available slot on the same day) when a Conflict is detected, so that I can quickly find an alternative
16. As a Guru, I want to fill in my class, subject, and purpose when making a Reservation, so that the Admin has context for approval
17. As a Guru, I want my Reservation to start in Pending status after submission, so that I know it's awaiting approval
18. As a Guru, I want to see Adjacent Reservations (back-to-back bookings) allowed, so that I can book immediately after another reservation ends

### Reservation Management (Guru)

19. As a Guru, I want to see all my Reservations on a dashboard, so that I have an overview of my bookings
20. As a Guru, I want to see my Reservations for today, so that I know what's happening now
21. As a Guru, I want to see my upcoming Reservations, so that I can plan ahead
22. As a Guru, I want to see the status of each Reservation (Pending, Approved, Rejected, Cancelled, Completed), so that I know where things stand
23. As a Guru, I want to cancel my own Reservation at any point before the reservation time, so that I can free up the Room if my plans change
24. As a Guru, I want to see my Reservation history, so that I can review past bookings

### Reservation Approval (Admin)

25. As an Admin, I want to see a list of Pending Reservations, so that I can review and act on them
26. As an Admin, I want to approve a Reservation, so that the Guru gets confirmed access to the Room
27. As an Admin, I want to reject a Reservation with a reason, so that the Guru understands why it was denied
28. As an Admin, I want to Override a Conflict (force-approve a Reservation that overlaps with an existing Approved/Pending Reservation), so that I can handle exceptional situations
29. As an Admin, I want to cancel any Reservation at any point, so that I can manage Room allocation
30. As an Admin, I want Overrides to be logged in the Activity Log, so that there is an audit trail

### Calendar View

31. As a user, I want to see a Calendar View of Reservations, so that I can visualise Room usage over time
32. As a user, I want the Calendar to show green for Available, red for Booked, yellow for Pending, and grey for Blocked, so that I can quickly understand Room status
33. As a user, I want to click a Calendar slot to initiate a Reservation for that time, so that the workflow is intuitive

### Conflict Detection

34. As a system, I must prevent two Reservations with overlapping time ranges for the same Room, so that double-booking is impossible
35. As a system, I must allow Adjacent Reservations (end time equals start time of next), so that back-to-back bookings work
36. As a system, I must only consider Approved and Pending Reservations as potential Conflicts, so that Rejected, Cancelled, and Completed Reservations don't block new bookings
37. As a system, I must suggest the next available time slot on the same day for the same Room when a Conflict is detected

### Notifications

38. As a Guru, I want to receive an in-app Notification when my Reservation is Approved, so that I know I can use the Room
39. As a Guru, I want to receive an in-app Notification when my Reservation is Rejected, so that I know to try a different time
40. As a Guru, I want to receive an in-app Notification when my Reservation is Cancelled by Admin, so that I'm aware of the change
41. As an Admin, I want to receive an in-app Notification when a new Reservation is submitted, so that I can review it promptly
42. As an Admin, I want to receive an in-app Notification when a Guru cancels an Approved Reservation, so that I know the Room is freed up

### Dashboard (Guru)

43. As a Guru, I want to see today's Reservations on my dashboard, so that I know what's happening today
44. As a Guru, I want to see upcoming Reservations on my dashboard, so that I can plan ahead
45. As a Guru, I want a shortcut to create a new Reservation from the dashboard, so that I can quickly access the most common action

### Dashboard (Admin)

46. As an Admin, I want to see total number of Rooms, so that I know the school's capacity
47. As an Admin, I want to see total Reservations today, so that I can monitor daily usage
48. As an Admin, I want to see count of Pending Reservations, so that I know my approval workload
49. As an Admin, I want to see a chart of Room usage, so that I can identify trends and optimise allocation

### Settings (Admin)

50. As an Admin, I want to set Operating Hours for each Room, so that Reservations are only allowed during school hours
51. As an Admin, I want to set maximum Reservations per day per Guru, so that no single teacher monopolises Rooms
52. As an Admin, I want to set maximum Reservations per week per Guru, so that usage is distributed fairly

## Implementation Decisions

### Architecture

- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript throughout
- **Styling**: TailwindCSS + Shadcn UI components
- **State Management**: Zustand for client-side state, TanStack Query for server state
- **Forms**: React Hook Form + Zod validation
- **Backend**: Supabase (Auth, Database, Storage, Row Level Security)
- **Database**: PostgreSQL via Supabase
- **Charts**: Recharts for Admin dashboard statistics

### Domain Terms

All code uses the canonical domain vocabulary from CONTEXT.md:
- `Reservation` (not Booking) — DB table is `reservations`
- `Room` — physical, indoor space
- `Guru` and `Admin` — role-based access (multiple roles per user allowed)
- `Blocked Date` — single `blocked_dates` table with `scope` field (`room` or `school`)

### State Machine

Reservations follow this lifecycle (from ADR-0002):

```
[Pending] ──Admin──→ [Approved] ──time passes──→ [Completed]
    │                      │
    │                      └──Admin/Guru──→ [Cancelled]
    │
    └──Admin──→ [Rejected]

[Guru can cancel at any point before reservation time, including after approval]
[Admin can cancel any reservation at any point]
[Admin can Override: force-approve even with conflicts — logged in Activity Log]
[Auto-complete: lazy check on read marks reservations Completed when end time passes]
```

### Conflict Detection

- Overlapping time ranges for the same Room = Conflict
- Adjacent Reservations (end = start) = Allowed, not a Conflict
- Only Approved and Pending Reservations cause Conflicts
- Rejected, Cancelled, Completed Reservations do not block
- Conflict Suggestion: next available slot on same day, same Room

### Authentication

- Google OAuth via Supabase Auth
- Admin can set user roles in the system
- Row Level Security (RLS) enforces: Guru can only edit their own Reservations; Admin can edit all

### Database Schema (Core Tables)

- `users` — id, email, name, role (managed by Supabase Auth + profiles table)
- `rooms` — id, name, image, location, capacity, facilities, status, notes, operating_hours
- `reservations` — id, user_id, room_id, date, start_time, end_time, class, subject, purpose, status, created_at, updated_at
- `notifications` — id, user_id, message, read, created_at
- `blocked_dates` — id, scope (room|school), room_id (nullable), date, reason, created_by

### API Boundaries (Seams)

The primary seam for testing is the **Supabase client boundary**. All data access flows through Supabase queries, making this the natural integration test seam:

1. **Auth Seam**: Google login → Supabase Auth → session/user profile
2. **Room CRUD Seam**: Create/Read/Update/Delete rooms → Supabase database + RLS
3. **Reservation Seam**: Create/Read/Update/Cancel reservations with conflict detection → Supabase database + RLS
4. **Dashboard Seam**: Aggregated queries for stats → Supabase database
5. **Notification Seam**: Create/read notifications → Supabase database

### UI Structure

- Sidebar navigation (role-aware: Guru sees limited menu, Admin sees full menu)
- Topbar with user info and notification bell
- Card-based layouts for Room lists and Reservation lists
- Responsive design: mobile-first for teacher phone usage
- Light mode default; dark mode as future enhancement

## Testing Decisions

### Philosophy

Tests should verify **external behaviour**, not implementation details. A good test answers: "Can the user do X?" — not "Does function Y call Z?"

### Test Layers

1. **Unit Tests**: Conflict detection logic, time validation, status transitions
2. **Integration Tests**: Supabase queries with test database — verify CRUD operations, RLS policies, conflict prevention
3. **E2E Tests**: Critical user flows — login, create reservation, approve reservation, view calendar

### Priority Test Cases

- Conflict detection: overlapping times blocked, adjacent allowed
- Reservation state machine: valid transitions, invalid transitions blocked
- RLS: Guru cannot edit another Guru's reservation; Admin can edit any
- Operating Hours: reservation outside hours rejected

### Prior Art

No existing tests in the codebase. Testing strategy will be established alongside implementation.

## Out of Scope

The following features are explicitly OUT of scope for MVP. They will be considered for Phase 2 (3-6 months post-MVP):

- Recurring Reservations
- Reservation Templates
- Favourite Rooms
- TV Mode
- QR Code generation
- Activity Log
- Announcements
- Room Blocks / Holidays
- Report Export (PDF, Excel, CSV)
- Statistics Charts (beyond basic Admin dashboard counts)
- Email Notifications
- Mobile PWA
- Dark Mode
- School Holiday Integration

## Further Notes

- **Language**: UI text is in Malay. Domain model and code use English terms from CONTEXT.md.
- **Deployment**: Local testing first (Supabase local via Docker). Deployment to be determined after MVP is validated.
- **Timeline**: MVP target is ~2.5 months (10 weeks) from project init to deployment-ready.
- **Tech Debt**: This is an MVP. Clean architecture is encouraged but pragmatism is expected. Refactoring opportunities will be identified post-MVP.

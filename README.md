# TempahMy

**Sistem Tempahan Bilik Khas Sekolah** — digital room reservation system for Malaysian schools, replacing manual booking books.

> **Version:** 0.1.0 (MVP)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router) + TypeScript |
| Backend | [Supabase](https://supabase.com) (Auth, Database, Storage, RLS) |
| Styling | [TailwindCSS v4](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) (base-nova style) |
| Forms | React Hook Form + [Zod](https://zod.dev) validation |
| Data Fetching | [TanStack Query](https://tanstack.com/query) + [Zustand](https://zustand.docs.pmnd.rs) |
| Calendar | [FullCalendar](https://fullcalendar.io) |
| Charts | [Recharts](https://recharts.org) (admin dashboard) |
| Testing | [Vitest](https://vitest.dev) + [Testing Library](https://testing-library.com) |

---

## Prerequisites

- **Node.js** 20+
- **Docker** (for local Supabase)
- **Supabase CLI**

---

## Getting Started

```bash
# 1. Clone the repository
git clone <repo-url> tempahmy-app
cd tempahmy-app

# 2. Install dependencies
npm install

# 3. Start local Supabase (requires Docker)
supabase start

# 4. Copy environment variables (already configured for local Supabase)
cp .env.local.example .env.local

# 5. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest test suite |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Google OAuth Setup

To enable Google login for teachers:

1. Go to Supabase Dashboard → **Authentication** → **Providers** → **Google**
2. Enable the Google provider
3. Add your Google Cloud OAuth credentials (**Client ID** + **Secret**)
4. Add `http://localhost:3000/auth/callback` to authorized redirect URIs in Google Cloud Console

> Google OAuth is already configured in the app. Only the provider credentials are needed.

---

## Database Schema

Five tables with Row-Level Security (RLS) policies:

| Table | Description |
|---|---|
| `profiles` | Linked to Supabase Auth; stores `name`, `email`, `role` (`guru` / `admin`) |
| `rooms` | `name`, `image`, `location`, `capacity`, `facilities`, `operating_hours` |
| `reservations` | `user_id`, `room_id`, `date`, `start_time` / `end_time`, `status` (`pending` / `approved` / `rejected` / `cancelled` / `completed`) |
| `notifications` | In-app notifications for reservation events |
| `blocked_dates` | Room blocks and school holidays |

---

## Features (MVP — 12 issues implemented)

### Guru (Teacher)

- Google OAuth login
- Browse rooms with cards, details, and availability check
- Create reservations with conflict detection
- View today's, upcoming, and past reservations
- Cancel own reservations
- Calendar view with colour-coded time slots
- In-app notifications

### Admin

- Approve / reject reservations with reason
- Override conflicts (force-approve with audit)
- Room CRUD (create, edit, delete)
- Dashboard with stats, room usage chart, recent activity
- Operating hours settings per room
- Daily / weekly reservation limits per Guru

### System

- Role-based access control (RLS policies)
- Conflict detection (overlap blocked, adjacent allowed)
- Auto-complete reservations when time passes
- Malay UI labels throughout

---

## Project Structure

```
src/
├── app/
│   ├── (dashboard)/          # Protected dashboard routes
│   │   ├── dashboard/        # Guru + Admin dashboards
│   │   ├── rooms/            # Room list, detail, and admin CRUD
│   │   ├── reservations/     # My reservations, admin approval, create
│   │   ├── calendar/         # FullCalendar view
│   │   └── settings/         # Admin settings
│   ├── auth/callback/        # OAuth callback handler
│   └── login/                # Login page
├── components/
│   ├── features/             # Feature-specific components
│   ├── layout/               # Topbar, Sidebar
│   ├── shared/               # Shared providers
│   └── ui/                   # shadcn/ui components
├── hooks/                    # Custom React hooks
├── lib/
│   ├── conflict-detection.ts # Pure conflict detection logic
│   ├── reservation-utils.ts  # Reservation helpers
│   ├── settings-store.ts     # In-memory settings store
│   └── supabase/             # Supabase client configuration
├── services/                 # Server actions (data access layer)
├── types/                    # TypeScript type definitions
└── __tests__/                # Vitest test suite
```

---

## Testing

**380 tests** across **29 test files**.

```bash
npm test              # Run full suite
npm run test:watch    # Watch mode
```

---

## Out of Scope (Phase 2)

Recurring reservations, QR codes, email notifications, dark mode, PWA, report export, activity log.

---

## License

Private — for internal school use.

# 01 — Project Setup & Supabase Local

**What to build:** A running Next.js application with Supabase running locally via Docker. The database schema is created with all core tables (users, rooms, reservations, notifications, blocked_dates). The project structure follows clean architecture with separate directories for components, features, hooks, lib, types, and utils.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] Initialize Next.js 14+ project with TypeScript, TailwindCSS, App Router
- [ ] Install and configure Shadcn UI, React Hook Form, Zod, TanStack Query, Zustand
- [ ] Install Supabase CLI and initialize Supabase local project
- [ ] Create Docker Compose for Supabase local (PostgreSQL, Auth, Storage, Realtime)
- [ ] Design and apply database schema: users, rooms, reservations, notifications, blocked_dates tables
- [ ] Set up Supabase client library (browser + server clients)
- [ ] Configure environment variables (.env.local)
- [ ] Create basic project structure: src/app, src/components, src/features, src/hooks, src/lib, src/types, src/utils
- [ ] Verify app runs locally with `npm run dev`
- [ ] Verify Supabase local runs with `supabase start`

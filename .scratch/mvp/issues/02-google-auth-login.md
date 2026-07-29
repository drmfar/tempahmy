# 02 — Google Auth Login

**What to build:** A user can log in using their Google account via Supabase Auth. After login, they see their name and role in the topbar. They can log out securely. The user profile is stored in a `profiles` table linked to Supabase Auth.

**Blocked by:** 01 — Project Setup & Supabase Local

**Status:** ready-for-agent

- [ ] Create `profiles` table linked to Supabase Auth users (id, email, name, role, created_at)
- [ ] Set up Google OAuth provider in Supabase Auth
- [ ] Create login page with Google sign-in button
- [ ] Implement auth callback route to handle OAuth redirect
- [ ] Create auth context/hook to manage session state
- [ ] Build Topbar component showing user name and role
- [ ] Implement logout functionality
- [ ] Set up Row Level Security: Guru can only edit own reservations; Admin can edit all
- [ ] Seed at least one test user (Admin role) for development

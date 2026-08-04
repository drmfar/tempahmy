-- ─── GRANT Permissions ───────────────────────────────────────────────────
-- Grant necessary permissions to Supabase API roles
-- This fixes "permission denied for table profiles" errors

-- Grant schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Profiles: authenticated can read all, update own
GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE ON profiles TO authenticated;

-- Rooms: authenticated can read
GRANT SELECT ON rooms TO authenticated;

-- Reservations: authenticated can read/insert/update
GRANT SELECT, INSERT, UPDATE ON reservations TO authenticated;

-- Notifications: authenticated can read/update own
GRANT SELECT, UPDATE ON notifications TO authenticated;

-- Blocked Dates: authenticated can read
GRANT SELECT ON blocked_dates TO authenticated;

-- Service role gets full access (bypasses RLS)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- Sequences need grants for inserts with default uuid values
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

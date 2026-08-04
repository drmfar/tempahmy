-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table (linked to Supabase Auth)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  role text not null default 'guru' check (role in ('guru', 'admin')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Rooms table
create table rooms (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  image text,
  location text,
  capacity integer,
  facilities text[],
  status text not null default 'active' check (status in ('active', 'inactive', 'maintenance')),
  notes text,
  operating_hours jsonb default '{"start": "07:00", "end": "17:00"}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Reservations table
create table reservations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  room_id uuid not null references rooms(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  class text,
  subject text,
  purpose text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
  rejection_reason text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint valid_time_range check (start_time < end_time)
);

-- Notifications table
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  message text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- Blocked Dates table
create table blocked_dates (
  id uuid primary key default uuid_generate_v4(),
  scope text not null check (scope in ('room', 'school')),
  room_id uuid references rooms(id) on delete cascade,
  date date not null,
  reason text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  constraint room_scope_requires_room_id check (
    (scope = 'room' and room_id is not null) or
    (scope = 'school' and room_id is null)
  )
);

-- Create indexes
create index idx_reservations_user_id on reservations(user_id);
create index idx_reservations_room_id on reservations(room_id);
create index idx_reservations_date on reservations(date);
create index idx_reservations_status on reservations(status);
create index idx_notifications_user_id on notifications(user_id);
create index idx_notifications_read on notifications(read);
create index idx_blocked_dates_scope on blocked_dates(scope);
create index idx_blocked_dates_room_id on blocked_dates(room_id);
create index idx_blocked_dates_date on blocked_dates(date);

-- Create updated_at trigger function
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply updated_at trigger to tables
create trigger update_profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at_column();

create trigger update_rooms_updated_at
  before update on rooms
  for each row execute function update_updated_at_column();

create trigger update_reservations_updated_at
  before update on reservations
  for each row execute function update_updated_at_column();

-- Enable Row Level Security
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table reservations enable row level security;
alter table notifications enable row level security;
alter table blocked_dates enable row level security;

-- RLS Policies

-- Profiles: users can read all profiles, update only their own
create policy "Profiles: users can view all"
  on profiles for select
  to authenticated
  using (true);

create policy "Profiles: users can update own"
  on profiles for update
  to authenticated
  using (auth.uid() = id);

-- Rooms: all authenticated can read, only admin can modify
create policy "Rooms: authenticated can view"
  on rooms for select
  to authenticated
  using (true);

create policy "Rooms: admin can insert"
  on rooms for insert
  to authenticated
  with check (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Rooms: admin can update"
  on rooms for update
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Rooms: admin can delete"
  on rooms for delete
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Reservations: authenticated can view all, users can insert their own, users can update own (cancel), admin can update all
create policy "Reservations: authenticated can view"
  on reservations for select
  to authenticated
  using (true);

create policy "Reservations: users can insert own"
  on reservations for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Reservations: users can update own"
  on reservations for update
  to authenticated
  using (
    auth.uid() = user_id or
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Notifications: users can view their own
create policy "Notifications: users can view own"
  on notifications for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Notifications: users can update own"
  on notifications for update
  to authenticated
  using (auth.uid() = user_id);

-- Blocked Dates: authenticated can view, admin can modify
create policy "Blocked Dates: authenticated can view"
  on blocked_dates for select
  to authenticated
  using (true);

create policy "Blocked Dates: admin can insert"
  on blocked_dates for insert
  to authenticated
  with check (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Blocked Dates: admin can delete"
  on blocked_dates for delete
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Create a trigger to auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', new.email));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─── GRANT Permissions ───────────────────────────────────────────────────
-- Grant necessary permissions to Supabase API roles

-- Grant schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Profiles: authenticated can read all, update own
GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE ON profiles TO authenticated;

-- Rooms: authenticated can read, admin can modify (via RLS)
GRANT SELECT ON rooms TO authenticated;
GRANT ALL ON rooms TO service_role;

-- Reservations: authenticated can read/insert/update own
GRANT SELECT, INSERT, UPDATE ON reservations TO authenticated;

-- Notifications: authenticated can read/update own
GRANT SELECT, UPDATE ON notifications TO authenticated;

-- Blocked Dates: authenticated can read, admin can modify (via RLS)
GRANT SELECT ON blocked_dates TO authenticated;

-- Service role gets full access (bypasses RLS)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- Sequences need grants too for inserts with default uuid values
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

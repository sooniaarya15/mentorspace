-- Run this whole file once in Supabase -> SQL Editor -> New query -> Run

create extension if not exists "pgcrypto";

-- 1) Profiles: one row per user, holds the role (mentor or student)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null check (role in ('mentor', 'student')),
  created_at timestamptz not null default now()
);

-- 2) Sessions: one row per mentoring session
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete set null,
  title text not null default 'Mentoring session',
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'ended')),
  language text not null default 'javascript',
  code text not null default '',
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3) Messages: chat messages of a session
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text,
  content text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_session_created_idx on public.messages (session_id, created_at);
create index if not exists sessions_mentor_idx on public.sessions (mentor_id);
create index if not exists sessions_student_idx on public.sessions (student_id);

-- Automatically create a profile when someone signs up.
-- The role and full name come from the signup form (user metadata).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    case when new.raw_user_meta_data->>'role' = 'mentor' then 'mentor' else 'student' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security: the browser may only read its own profile.
-- Sessions and messages are accessed ONLY through our Express backend (service role key).
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles to authenticated;
grant all on public.profiles, public.sessions, public.messages to service_role;
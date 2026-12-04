-- Veltrix AI schema. Run in Supabase SQL Editor.
create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, avatar_url text, plan text not null default 'free',
  created_at timestamptz default now()
);
create table public.user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  default_model text default 'claude-sonnet-5-5', default_temperature numeric default 0.7,
  updated_at timestamptz default now()
);
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null, description text default '', icon text default 'Bot',
  system_prompt text default '', model text default 'claude-sonnet-5-5',
  temperature numeric default 0.7, max_iterations int default 6,
  memory_enabled boolean default true,
  brain_mode text not null default 'custom' check (brain_mode in ('custom','all')),
  brains text[] not null default '{}',          -- agent_brains: selected brain ids
  brain_settings jsonb not null default '{}',   -- per-brain configuration
  graph jsonb not null default '{}',            -- visual layout (nodes/edges)
  active boolean default true,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  agent_id uuid references public.agents on delete cascade,  -- null = Veltrix assistant
  title text default 'New conversation', created_at timestamptz default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null, tools_used jsonb default '[]', created_at timestamptz default now()
);
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  provider text not null, status text not null default 'connected',
  config_encrypted text, created_at timestamptz default now(),
  unique (user_id, provider)
);
create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  agent_id uuid not null references public.agents on delete cascade,
  key text not null, value text not null, created_at timestamptz default now()
);
create table public.workflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null, nodes jsonb not null default '[]', edges jsonb not null default '[]',
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table public.execution_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('agent','workflow','tool')),
  ref_id uuid, name text, status text not null, detail text,
  created_at timestamptz default now()
);

-- Row Level Security: every user only touches their own rows
do $$ declare t text; begin
  foreach t in array array['user_settings','agents','conversations','messages','integrations','memories','workflows','execution_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid());

-- Auto-create profile + settings on signup
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Plan limits: free = 3 agents, pro = 50
create or replace function public.enforce_agent_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare p text; c int; lim int;
begin
  select plan into p from public.profiles where id = new.user_id;
  select count(*) into c from public.agents where user_id = new.user_id;
  lim := case p when 'pro' then 50 when 'team' then 500 else 3 end;
  if c >= lim then raise exception 'Agent limit reached for your plan (%)', lim; end if;
  return new;
end $$;
create trigger agent_limit before insert on public.agents for each row execute function public.enforce_agent_limit();

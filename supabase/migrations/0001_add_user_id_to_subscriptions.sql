-- Add a user_id column to subscriptions that references the auth.users table.
-- Run this in the Supabase SQL editor (or via the Supabase CLI).

-- 1. Add the column referencing auth.users.
alter table public.subscriptions
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

-- 2. Default new rows to the currently authenticated user.
alter table public.subscriptions
  alter column user_id set default auth.uid();

-- 3. Index for fast per-user lookups.
create index if not exists subscriptions_user_id_idx
  on public.subscriptions (user_id);

-- 4. Enable Row Level Security so users can only access their own rows.
alter table public.subscriptions enable row level security;

-- 5. Policies: each user can only see and modify their own subscriptions.
create policy "Users can view their own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own subscriptions"
  on public.subscriptions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own subscriptions"
  on public.subscriptions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own subscriptions"
  on public.subscriptions for delete
  using (auth.uid() = user_id);

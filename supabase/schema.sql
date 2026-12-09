-- Nihongo Flashcard: accounts, roles and cloud sync.
-- Run the whole file once in Supabase → SQL Editor (running it again is safe).
--
-- Roles: the FIRST account ever registered becomes super_admin; everyone after
-- is a normal user. A super_admin can make users admin (and back), lock,
-- unlock and delete accounts. An admin can see every account and lock or
-- unlock normal users. A locked account can still sign in but cannot sync.

-- ===== Profiles =====

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  role text not null default 'user' check (role in ('super_admin', 'admin', 'user')),
  status text not null default 'active' check (status in ('active', 'disabled')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

alter table public.profiles enable row level security;

-- Role of the signed-in user, only while their account is active.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

-- New sign-ups get a profile; the very first one is the super admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  is_first boolean;
begin
  -- Serialise sign-ups so two people registering at once cannot both be first.
  perform pg_advisory_xact_lock(hashtext('nihongo_first_user'));
  select not exists (select 1 from public.profiles) into is_first;
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, ''), '@', 1)), 40),
    case when is_first then 'super_admin' else 'user' end
  )
  on conflict (id) do nothing;
  return new;
end
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that existed before this file was run get a profile too (oldest first = super admin).
do $$
declare
  u record;
  is_first boolean;
begin
  for u in select id, email, raw_user_meta_data, created_at from auth.users order by created_at loop
    select not exists (select 1 from public.profiles) into is_first;
    insert into public.profiles (id, email, display_name, role, created_at)
    values (u.id, coalesce(u.email, ''), left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(u.email, ''), '@', 1)), 40),
            case when is_first then 'super_admin' else 'user' end, u.created_at)
    on conflict (id) do nothing;
  end loop;
end
$$;

-- Everyone reads their own profile; admins read all. Changes go through the functions below.
drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.my_role() in ('admin', 'super_admin'));

-- ===== Learning data (one row per learner) =====

create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

drop policy if exists "own row: read" on public.user_data;
create policy "own row: read" on public.user_data
  for select using (auth.uid() = user_id);

-- Only active accounts can save.
drop policy if exists "own row: insert" on public.user_data;
create policy "own row: insert" on public.user_data
  for insert with check (auth.uid() = user_id and public.my_role() is not null);

drop policy if exists "own row: update" on public.user_data;
create policy "own row: update" on public.user_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id and public.my_role() is not null);

-- ===== Functions for the signed-in user =====

create or replace function public.update_my_profile(p_display_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  if length(trim(coalesce(p_display_name, ''))) not between 1 and 40 then
    raise exception 'Tên hiển thị cần 1–40 ký tự';
  end if;
  update public.profiles set display_name = trim(p_display_name) where id = auth.uid();
end
$$;

create or replace function public.touch_last_seen() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_seen_at = now() where id = auth.uid()
$$;

-- ===== Functions for admins =====

create or replace function public.admin_list_users()
returns table (
  id uuid, email text, display_name text, role text, status text,
  created_at timestamptz, last_seen_at timestamptz, learned integer, synced_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.my_role() not in ('admin', 'super_admin') then raise exception 'Không có quyền'; end if;
  return query
    select p.id, p.email, p.display_name, p.role, p.status, p.created_at, p.last_seen_at,
           coalesce((select count(*)::integer from jsonb_each(d.data -> 'progress' -> 'cards') c
                     where coalesce((c.value ->> 'reps')::integer, 0) > 0), 0),
           d.updated_at
    from public.profiles p
    left join public.user_data d on d.user_id = p.id
    order by p.created_at;
end
$$;

create or replace function public.admin_set_role(p_target uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() <> 'super_admin' then raise exception 'Chỉ Super Admin được đổi vai trò'; end if;
  if p_target = auth.uid() then raise exception 'Không thể đổi vai trò của chính bạn'; end if;
  if p_role not in ('admin', 'user') then raise exception 'Vai trò không hợp lệ'; end if;
  if (select role from public.profiles where id = p_target) = 'super_admin' then raise exception 'Không thể đổi vai trò Super Admin'; end if;
  update public.profiles set role = p_role where id = p_target;
end
$$;

create or replace function public.admin_set_status(p_target uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare
  actor text := public.my_role();
  target_role text;
begin
  if actor not in ('admin', 'super_admin') then raise exception 'Không có quyền'; end if;
  if p_target = auth.uid() then raise exception 'Không thể khoá chính bạn'; end if;
  if p_status not in ('active', 'disabled') then raise exception 'Trạng thái không hợp lệ'; end if;
  select role into target_role from public.profiles where id = p_target;
  if target_role = 'super_admin' then raise exception 'Không thể khoá Super Admin'; end if;
  if actor = 'admin' and target_role <> 'user' then raise exception 'Admin chỉ khoá được tài khoản thường'; end if;
  update public.profiles set status = p_status where id = p_target;
end
$$;

create or replace function public.admin_delete_user(p_target uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if public.my_role() <> 'super_admin' then raise exception 'Chỉ Super Admin được xoá tài khoản'; end if;
  if p_target = auth.uid() then raise exception 'Không thể xoá chính bạn'; end if;
  if (select role from public.profiles where id = p_target) = 'super_admin' then raise exception 'Không thể xoá Super Admin'; end if;
  -- Removes the login; profile and learning data go with it (on delete cascade).
  delete from auth.users where id = p_target;
end
$$;

-- Only signed-in users may call these; the checks inside decide the rest.
revoke all on function public.update_my_profile(text) from public, anon;
revoke all on function public.touch_last_seen() from public, anon;
revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_set_role(uuid, text) from public, anon;
revoke all on function public.admin_set_status(uuid, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.update_my_profile(text) to authenticated;
grant execute on function public.touch_last_seen() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_status(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- Nihongo Flashcard: accounts, roles and cloud sync.
-- Run the whole file once in Supabase → SQL Editor (running it again is safe).
--
-- Roles: the FIRST account ever registered becomes super_admin; everyone after
-- is a normal user. A super_admin can make users admin (and back), lock,
-- unlock and delete accounts. An admin can see every account and lock or
-- unlock normal users. A locked account can still sign in but cannot sync.
-- Admins can also create ready-to-use accounts and edit them, without e-mail.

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

-- Shared permission check for editing someone else's account (same rule as locking).
create or replace function public.can_manage(p_target uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  actor text := public.my_role();
  target_role text;
begin
  if actor is null or p_target = auth.uid() then return false; end if;
  select role into target_role from public.profiles where id = p_target;
  if target_role is null or target_role = 'super_admin' then return false; end if;
  return actor = 'super_admin' or (actor = 'admin' and target_role = 'user');
end
$$;

create or replace function public.check_new_credentials(p_email text, p_password text) returns void
language plpgsql immutable as $$
begin
  if p_email is null or p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Email chưa đúng định dạng'; end if;
  if p_password is not null and (length(p_password) < 8 or p_password !~ '[A-Za-z]' or p_password !~ '[0-9]') then
    raise exception 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';
  end if;
end
$$;

-- An admin creates a ready-to-use account: confirmed e-mail, no e-mail is sent.
-- Super admin may create admins; admins create learners only.
create or replace function public.admin_create_user(p_email text, p_password text, p_display_name text, p_role text default 'user')
returns uuid
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  actor text := public.my_role();
  mail text := lower(trim(p_email));
  new_id uuid := gen_random_uuid();
begin
  if actor not in ('admin', 'super_admin') then raise exception 'Không có quyền'; end if;
  if p_role not in ('admin', 'user') then raise exception 'Vai trò không hợp lệ'; end if;
  if p_role = 'admin' and actor <> 'super_admin' then raise exception 'Chỉ Super Admin được tạo Admin'; end if;
  if p_password is null then raise exception 'Hãy nhập mật khẩu'; end if;
  perform public.check_new_credentials(mail, p_password);
  if length(trim(coalesce(p_display_name, ''))) not between 1 and 40 then raise exception 'Tên hiển thị cần 1–40 ký tự'; end if;
  if exists (select 1 from auth.users where lower(email) = mail) then raise exception 'Email này đã có tài khoản'; end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated', mail,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('display_name', trim(p_display_name)), now(), now(),
    '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), new_id, new_id::text,
          jsonb_build_object('sub', new_id::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());

  -- The sign-up trigger has made the profile; set the chosen role.
  update public.profiles set role = p_role, display_name = trim(p_display_name) where id = new_id;
  return new_id;
end
$$;

-- Edit another account: name, e-mail (stays confirmed) and, if given, a new password.
create or replace function public.admin_update_user(p_target uuid, p_email text, p_display_name text, p_password text default null)
returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  mail text := lower(trim(p_email));
begin
  if not public.can_manage(p_target) then raise exception 'Bạn không có quyền sửa tài khoản này'; end if;
  perform public.check_new_credentials(mail, nullif(p_password, ''));
  if length(trim(coalesce(p_display_name, ''))) not between 1 and 40 then raise exception 'Tên hiển thị cần 1–40 ký tự'; end if;
  if exists (select 1 from auth.users where lower(email) = mail and id <> p_target) then raise exception 'Email này đã có tài khoản'; end if;

  update auth.users set
    email = mail,
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    encrypted_password = case when coalesce(p_password, '') <> '' then extensions.crypt(p_password, extensions.gen_salt('bf')) else encrypted_password end,
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('display_name', trim(p_display_name)),
    updated_at = now()
  where id = p_target;
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', mail), updated_at = now()
  where user_id = p_target and provider = 'email';
  update public.profiles set email = mail, display_name = trim(p_display_name) where id = p_target;
end
$$;

-- Only signed-in users may call these; the checks inside decide the rest.
revoke all on function public.update_my_profile(text) from public, anon;
revoke all on function public.touch_last_seen() from public, anon;
revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_set_role(uuid, text) from public, anon;
revoke all on function public.admin_set_status(uuid, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
revoke all on function public.can_manage(uuid) from public, anon;
revoke all on function public.admin_create_user(text, text, text, text) from public, anon;
revoke all on function public.admin_update_user(uuid, text, text, text) from public, anon;
grant execute on function public.update_my_profile(text) to authenticated;
grant execute on function public.touch_last_seen() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_status(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.can_manage(uuid) to authenticated;
grant execute on function public.admin_create_user(text, text, text, text) to authenticated;
grant execute on function public.admin_update_user(uuid, text, text, text) to authenticated;

-- Make the API see new or changed functions right away.
notify pgrst, 'reload schema';

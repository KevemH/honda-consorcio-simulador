-- Honda Consórcio Platform
-- Execute no SQL Editor do Supabase antes de liberar o cadastro.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  slug text not null unique,
  whatsapp text not null default '',
  city text not null default '',
  bio text not null default '',
  avatar_url text not null default '',
  cover_url text not null default '',
  theme_primary text not null default '#ff2948',
  profile_symbol text not null default 'bike',
  theme_background text not null default '#f5f5f6',
  theme_text text not null default '#191919',
  button_text text not null default 'Montar minha proposta',
  role text not null default 'vendor' check (role in ('vendor', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

alter table public.profiles add column if not exists profile_symbol text not null default 'bike';

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

create or replace function public.protect_profile_access_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_platform_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status then
      raise exception 'Somente a administração pode alterar função ou aprovação.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists protect_profile_access_fields on public.profiles;
create trigger protect_profile_access_fields
before update on public.profiles
for each row execute function public.protect_profile_access_fields();

create or replace function public.handle_new_vendor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_slug text;
begin
  requested_slug := lower(trim(coalesce(new.raw_user_meta_data ->> 'slug', '')));
  insert into public.profiles (id, display_name, slug, whatsapp, city, status, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    requested_slug,
    coalesce(new.raw_user_meta_data ->> 'whatsapp', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    'pending',
    'vendor'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_vendor on auth.users;
create trigger on_auth_user_created_vendor
after insert on auth.users
for each row execute procedure public.handle_new_vendor();

alter table public.profiles enable row level security;

drop policy if exists "Profiles visible to owner admin and public approved" on public.profiles;
create policy "Profiles visible to owner admin and public approved"
on public.profiles for select
using (
  id = auth.uid()
  or public.is_platform_admin()
  or (status = 'approved' and role = 'vendor')
);

drop policy if exists "Vendors update own profile" on public.profiles;
create policy "Vendors update own profile"
on public.profiles for update
using (id = auth.uid() or public.is_platform_admin())
with check (id = auth.uid() or public.is_platform_admin());

-- Após criar sua conta pelo site, promova-a a administrador no SQL Editor:
-- update public.profiles
-- set role = 'admin', status = 'approved'
-- where id = (select id from auth.users where email = 'SEU-EMAIL-AQUI');

-- IMPORTANTE:
-- Não exponha a service_role key no frontend.
-- A chave anon/public é adequada apenas com RLS habilitado.
-- Configure também Auth > URL Configuration no Supabase para o domínio de produção.
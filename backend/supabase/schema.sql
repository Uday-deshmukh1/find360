-- Find360 - Supabase schema (free tier)
-- Run this whole file in Supabase > SQL Editor. Safe to re-run.

-- ===== 1. TABLES =====

create table if not exists public.users (
    id uuid primary key references auth.users(id) on delete cascade,
    name text default '',
    email text,
    profile_photo_url text default '',
    role text not null default 'user' check (role in ('user', 'admin', 'agent')),
    banned boolean not null default false,
    created_at timestamptz not null default now()
);

alter table public.users add column if not exists banned boolean not null default false;

create table if not exists public.properties (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    price bigint not null,
    location text not null,
    property_type text not null default 'Rent' check (property_type in ('Rent', 'Buy')),
    bhk text default '',
    description text default '',
    image_urls text[] default '{}',
    amenities text[] default '{}',
    owner_id uuid references public.users(id) on delete set null,
    owner_name text default '',
    owner_email text default '',
    owner_mobile text default '',
    alt_mobile text default '',
    verified boolean default false,
    is_sample boolean not null default false,
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    created_at timestamptz not null default now()
);

alter table public.properties add column if not exists status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected'));
alter table public.properties add column if not exists property_type text not null default 'Rent'
    check (property_type in ('Rent', 'Buy'));
alter table public.properties add column if not exists amenities text[] default '{}';
alter table public.properties add column if not exists owner_name text default '';
alter table public.properties add column if not exists owner_email text default '';
alter table public.properties add column if not exists owner_mobile text default '';
alter table public.properties add column if not exists alt_mobile text default '';
alter table public.properties add column if not exists is_sample boolean not null default false;

create table if not exists public.likes (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.users(id) on delete cascade,
    property_id uuid not null references public.properties(id) on delete cascade,
    created_at timestamptz not null default now(),
    unique (user_id, property_id)
);

-- ===== 2. INDEXES =====

create index if not exists idx_properties_location on public.properties(location);
create index if not exists idx_properties_price on public.properties(price);
create index if not exists idx_properties_owner on public.properties(owner_id);
create index if not exists idx_properties_status on public.properties(status);
create index if not exists idx_likes_user on public.likes(user_id);
create index if not exists idx_likes_property on public.likes(property_id);

-- ===== 3. HELPERS (SECURITY DEFINER so RLS never blocks them) =====

create or replace function public.is_admin()
returns boolean language sql security definer stable as $$
    select exists (
        select 1 from public.users where id = auth.uid() and role = 'admin'
    );
$$;

create or replace function public.is_banned()
returns boolean language sql security definer stable as $$
    select coalesce((select banned from public.users where id = auth.uid()), false);
$$;

-- Supabase writes auth.users, never public.users. This trigger creates the
-- profile row and decides the role. First account becomes administrator.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
    v_role text;
    v_name text;
begin
    if exists (select 1 from public.users where id = new.id) then
        return new;
    end if;

    if (select count(*) from public.users) = 0 then
        v_role := 'admin';
    else
        v_role := 'user';
    end if;

    v_name := coalesce(
        nullif(new.raw_user_meta_data ->> 'full_name', ''),
        nullif(split_part(new.email, '@', 1), ''),
        'User'
    );

    insert into public.users (id, name, email, role, created_at)
    values (new.id, left(v_name, 100), new.email, v_role, now())
    on conflict (id) do nothing;

    return new;
end;
$$;

drop trigger if exists trg_new_user_role on public.users;
drop trigger if exists trg_new_user_role on auth.users;
create trigger trg_new_user_role
after insert on auth.users
for each row execute function public.handle_new_user();

-- ===== 4. ROW LEVEL SECURITY =====

alter table public.users enable row level security;
alter table public.properties enable row level security;
alter table public.likes enable row level security;

-- USERS
drop policy if exists "Users can view own profile" on public.users;
create policy "Users can view own profile" on public.users
    for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Only admins can update users" on public.users;
create policy "Only admins can update users" on public.users
    for update using (public.is_admin());

drop policy if exists "Enable insert for signup" on public.users;
create policy "Enable insert for signup" on public.users
    for insert with check (auth.uid() = id);

drop policy if exists "Only admins can delete users" on public.users;
create policy "Only admins can delete users" on public.users
    for delete using (public.is_admin());

-- PROPERTIES
-- Everyone sees approved listings; owners see their own; admins see everything.
drop policy if exists "Anyone can view properties" on public.properties;
drop policy if exists "Anyone can view approved properties" on public.properties;
create policy "Anyone can view approved properties" on public.properties
    for select using (status = 'approved' or auth.uid() = owner_id or public.is_admin());

drop policy if exists "Authenticated users can insert properties" on public.properties;
drop policy if exists "Users can list their own properties" on public.properties;
create policy "Users can list their own properties" on public.properties
    for insert with check (
        public.is_admin() or (auth.uid() = owner_id and not public.is_banned())
    );

drop policy if exists "Owners can update their properties" on public.properties;
create policy "Owners can update their properties" on public.properties
    for update using (
        public.is_admin() or (auth.uid() = owner_id and not public.is_banned())
    );

drop policy if exists "Owners can delete their properties" on public.properties;
create policy "Owners can delete their properties" on public.properties
    for delete using (
        public.is_admin() or (auth.uid() = owner_id and not public.is_banned())
    );

-- LIKES
drop policy if exists "Users can view own likes" on public.likes;
create policy "Users can view own likes" on public.likes
    for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can add likes" on public.likes;
create policy "Users can add likes" on public.likes
    for insert with check (auth.uid() = user_id);

drop policy if exists "Users can remove likes" on public.likes;
create policy "Users can remove likes" on public.likes
    for delete using (auth.uid() = user_id);

-- ===== 5. STORAGE (property photos) =====

insert into storage.buckets (id, name, public)
values ('property-photos', 'property-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public photos are readable" on storage.objects;
create policy "Public photos are readable" on storage.objects
    for select using (bucket_id = 'property-photos');

drop policy if exists "Signed-in users can upload photos" on storage.objects;
create policy "Signed-in users can upload photos" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'property-photos' and not public.is_banned());

drop policy if exists "Owners can delete their photos" on storage.objects;
create policy "Owners can delete their photos" on storage.objects
    for delete to authenticated
    using (bucket_id = 'property-photos');

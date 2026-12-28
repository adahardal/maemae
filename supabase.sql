-- maemae: ortak koleksiyon, arkadaşlar ve takas
-- Supabase → SQL Editor → bu dosyanın tamamını yapıştır → Run

create extension if not exists pgcrypto;

-- ---------- tablolar ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Kedi sever',
  code text unique not null default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table if not exists public.friends (
  user_id uuid not null references public.profiles on delete cascade,
  friend_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);

create table if not exists public.binders (
  owner uuid not null references public.profiles on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.cards (
  id text primary key,
  owner uuid not null references public.profiles on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists cards_owner_idx on public.cards (owner);

create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles on delete cascade,
  to_user uuid not null references public.profiles on delete cascade,
  offer_card text not null,
  want_card text,
  offer_name text,
  want_name text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- uygulamanın (giriş yapmış kullanıcıların) tablolara erişimi ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.profiles, public.friends, public.binders, public.cards, public.trades
  to authenticated;

-- ---------- yeni kullanıcıya otomatik profil ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- yardımcı ----------
create or replace function public.is_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friends where user_id = a and friend_id = b);
$$;

-- ---------- güvenlik (herkes sadece kendini ve arkadaşını görür) ----------
alter table public.profiles enable row level security;
alter table public.friends  enable row level security;
alter table public.binders  enable row level security;
alter table public.cards    enable row level security;
alter table public.trades   enable row level security;

drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_friend(auth.uid(), id));
create policy "profiles update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "friends read"   on public.friends;
drop policy if exists "friends delete" on public.friends;
create policy "friends read" on public.friends for select to authenticated
  using (user_id = auth.uid());
create policy "friends delete" on public.friends for delete to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());

drop policy if exists "binders read"  on public.binders;
drop policy if exists "binders write" on public.binders;
create policy "binders read" on public.binders for select to authenticated
  using (owner = auth.uid() or public.is_friend(auth.uid(), owner));
create policy "binders write" on public.binders for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "cards read"  on public.cards;
drop policy if exists "cards write" on public.cards;
create policy "cards read" on public.cards for select to authenticated
  using (owner = auth.uid() or public.is_friend(auth.uid(), owner));
create policy "cards write" on public.cards for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "trades read"   on public.trades;
drop policy if exists "trades create" on public.trades;
create policy "trades read" on public.trades for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());
create policy "trades create" on public.trades for insert to authenticated
  with check (
    from_user = auth.uid() and status = 'pending'
    and public.is_friend(auth.uid(), to_user)
    and exists (select 1 from public.cards where id = offer_card and owner = auth.uid())
    and (want_card is null or exists (select 1 from public.cards where id = want_card and owner = to_user))
  );

-- ---------- arkadaş ekleme (koduyla) ----------
create or replace function public.add_friend(friend_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  select id into fid from public.profiles where code = upper(trim(friend_code));
  if fid is null then raise exception 'Bu kodla kimse bulunamadı'; end if;
  if fid = auth.uid() then raise exception 'Bu senin kendi kodun 🙂'; end if;
  insert into public.friends (user_id, friend_id)
    values (auth.uid(), fid), (fid, auth.uid())
    on conflict do nothing;
  return fid;
end $$;

-- ---------- takası kabul et / reddet ----------
create or replace function public.respond_trade(trade_id uuid, accept boolean) returns text
language plpgsql security definer set search_path = public as $$
declare t public.trades;
begin
  select * into t from public.trades where id = trade_id for update;
  if not found or t.status <> 'pending' then raise exception 'Bu teklif artık geçerli değil'; end if;
  if t.to_user <> auth.uid() then raise exception 'Bu teklif sana gelmemiş'; end if;

  if not accept then
    update public.trades set status = 'declined', updated_at = now() where id = trade_id;
    return 'declined';
  end if;

  if not exists (select 1 from public.cards where id = t.offer_card and owner = t.from_user)
     or (t.want_card is not null and not exists (select 1 from public.cards where id = t.want_card and owner = t.to_user)) then
    update public.trades set status = 'failed', updated_at = now() where id = trade_id;
    return 'failed';
  end if;

  update public.cards
    set owner = t.to_user, data = jsonb_set(data, '{binderId}', '"inbox"'), updated_at = now()
    where id = t.offer_card;
  if t.want_card is not null then
    update public.cards
      set owner = t.from_user, data = jsonb_set(data, '{binderId}', '"inbox"'), updated_at = now()
      where id = t.want_card;
  end if;

  update public.trades set status = 'accepted', updated_at = now() where id = trade_id;
  -- aynı kartları içeren diğer bekleyen teklifler geçersiz olur
  update public.trades set status = 'failed', updated_at = now()
    where status = 'pending' and id <> trade_id
      and (offer_card in (t.offer_card, t.want_card) or want_card in (t.offer_card, t.want_card));
  return 'accepted';
end $$;

-- ---------- gönderdiğin teklifi geri al ----------
create or replace function public.cancel_trade(trade_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.trades set status = 'cancelled', updated_at = now()
    where id = trade_id and from_user = auth.uid() and status = 'pending';
end $$;

-- ---------- fonksiyonları çalıştırma izni ----------
grant execute on function public.is_friend(uuid, uuid) to authenticated;
grant execute on function public.add_friend(text) to authenticated;
grant execute on function public.respond_trade(uuid, boolean) to authenticated;
grant execute on function public.cancel_trade(uuid) to authenticated;

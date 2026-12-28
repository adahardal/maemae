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

-- ---------- v2: kartla not, sürpriz paket, kedi avı ----------
alter table public.trades add column if not exists note text;

create table if not exists public.packs (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles on delete cascade,
  to_user uuid not null references public.profiles on delete cascade,
  cards text[] not null,
  note text,
  status text not null default 'pending' check (status in ('pending', 'opened', 'cancelled', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hunts (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles on delete cascade,
  to_user uuid not null references public.profiles on delete cascade,
  card_id text not null,
  lat double precision not null,
  lng double precision not null,
  radius int not null default 100 check (radius between 30 and 1000),
  clues text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'found', 'cancelled', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- adds {from, text, at} to the card's notes list (used when a card changes hands)
create or replace function public.with_note(d jsonb, sender uuid, msg text) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when coalesce(trim(msg), '') = '' then d
    else jsonb_set(d, '{notes}', coalesce(d->'notes', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'from', (select name from public.profiles where id = sender), 'text', left(msg, 200), 'at', now())))
  end;
$$;

-- ---------- uygulamanın (giriş yapmış kullanıcıların) tablolara erişimi ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.profiles, public.friends, public.binders, public.cards, public.trades, public.packs, public.hunts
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
    set owner = t.to_user, data = public.with_note(jsonb_set(data, '{binderId}', '"inbox"'), t.from_user, t.note), updated_at = now()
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

-- ---------- v2 güvenlik ----------
alter table public.packs enable row level security;
alter table public.hunts enable row level security;

drop policy if exists "packs read"   on public.packs;
drop policy if exists "packs create" on public.packs;
create policy "packs read" on public.packs for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());
create policy "packs create" on public.packs for insert to authenticated
  with check (
    from_user = auth.uid() and status = 'pending' and public.is_friend(auth.uid(), to_user)
    and cardinality(cards) between 1 and 5
    and (select count(*) from public.cards where id = any(cards) and owner = auth.uid()) = cardinality(cards)
  );

-- the hider sees the hunt; the seeker only gets clues and distances through the functions below
drop policy if exists "hunts read"   on public.hunts;
drop policy if exists "hunts create" on public.hunts;
create policy "hunts read" on public.hunts for select to authenticated
  using (from_user = auth.uid());
create policy "hunts create" on public.hunts for insert to authenticated
  with check (
    from_user = auth.uid() and status = 'active' and public.is_friend(auth.uid(), to_user)
    and exists (select 1 from public.cards where id = card_id and owner = auth.uid())
  );

-- ---------- sürpriz paket ----------
create or replace function public.open_pack(pack_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare p public.packs;
begin
  select * into p from public.packs where id = pack_id for update;
  if not found or p.status <> 'pending' then raise exception 'Bu paket artık yok'; end if;
  if p.to_user <> auth.uid() then raise exception 'Bu paket sana gelmemiş'; end if;
  if (select count(*) from public.cards where id = any(p.cards) and owner = p.from_user) <> cardinality(p.cards) then
    update public.packs set status = 'failed', updated_at = now() where id = pack_id;
    return 'failed';
  end if;
  update public.cards
    set owner = p.to_user, data = public.with_note(jsonb_set(data, '{binderId}', '"inbox"'), p.from_user, p.note), updated_at = now()
    where id = any(p.cards);
  update public.packs set status = 'opened', updated_at = now() where id = pack_id;
  update public.trades set status = 'failed', updated_at = now()
    where status = 'pending' and (offer_card = any(p.cards) or want_card = any(p.cards));
  return 'opened';
end $$;

create or replace function public.cancel_pack(pack_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.packs set status = 'cancelled', updated_at = now()
    where id = pack_id and from_user = auth.uid() and status = 'pending';
end $$;

-- ---------- kedi avı ----------
create or replace function public.my_hunts()
returns table (id uuid, from_user uuid, from_name text, rarity text, clues text[], radius int, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select h.id, h.from_user, p.name, c.data->>'rarity', h.clues, h.radius, h.status, h.created_at
  from public.hunts h
  join public.profiles p on p.id = h.from_user
  left join public.cards c on c.id = h.card_id
  where h.to_user = auth.uid()
  order by h.created_at desc
  limit 20;
$$;

-- tells the seeker how far away they are; inside the circle the prize card is theirs
create or replace function public.hunt_ping(hunt_id uuid, plat double precision, plng double precision) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h public.hunts; d double precision;
begin
  select * into h from public.hunts where id = hunt_id for update;
  if not found or h.to_user <> auth.uid() then raise exception 'Böyle bir av yok'; end if;
  if h.status <> 'active' then return jsonb_build_object('status', h.status); end if;
  d := 2 * 6371000 * asin(sqrt(
    power(sin(radians(plat - h.lat) / 2), 2) +
    cos(radians(h.lat)) * cos(radians(plat)) * power(sin(radians(plng - h.lng) / 2), 2)));
  if d > h.radius then return jsonb_build_object('status', 'active', 'distance', round(d)); end if;
  if not exists (select 1 from public.cards where id = h.card_id and owner = h.from_user) then
    update public.hunts set status = 'failed', updated_at = now() where id = hunt_id;
    return jsonb_build_object('status', 'failed');
  end if;
  update public.cards
    set owner = h.to_user, data = public.with_note(jsonb_set(data, '{binderId}', '"inbox"'), h.from_user, '🔎 Kedi avında buldun!'), updated_at = now()
    where id = h.card_id;
  update public.hunts set status = 'found', updated_at = now() where id = hunt_id;
  update public.trades set status = 'failed', updated_at = now()
    where status = 'pending' and (offer_card = h.card_id or want_card = h.card_id);
  return jsonb_build_object('status', 'found', 'distance', round(d));
end $$;

create or replace function public.cancel_hunt(hunt_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.hunts set status = 'cancelled', updated_at = now()
    where id = hunt_id and from_user = auth.uid() and status = 'active';
end $$;

grant execute on function public.open_pack(uuid) to authenticated;
grant execute on function public.cancel_pack(uuid) to authenticated;
grant execute on function public.my_hunts() to authenticated;
grant execute on function public.hunt_ping(uuid, double precision, double precision) to authenticated;
grant execute on function public.cancel_hunt(uuid) to authenticated;

-- =====================================================================
-- v3: hesap kurtarma, ilerleme yedeği, bildirimler
-- =====================================================================
alter table public.profiles add column if not exists extra jsonb;   -- rozetler, haklar, görevler… (telefon değişince geri gelsin)

-- kurtarma kodunun sadece şifrelenmiş hali; kimse okuyamaz, sadece aşağıdaki fonksiyonlar kullanır
create table if not exists public.recovery (
  user_id uuid primary key references public.profiles on delete cascade,
  hash text not null,
  created_at timestamptz not null default now()
);
alter table public.recovery enable row level security;

create or replace function public.set_recovery(code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if length(code) < 12 then raise exception 'Kod çok kısa'; end if;
  insert into public.recovery (user_id, hash) values (auth.uid(), extensions.crypt(upper(code), extensions.gen_salt('bf')))
    on conflict (user_id) do update set hash = excluded.hash, created_at = now();
end $$;

-- yeni telefonda: eski hesabın her şeyini bu telefonun hesabına taşır
create or replace function public.claim_account(code text) returns uuid
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare old uuid; nw uuid := auth.uid(); oldcode text;
begin
  -- "code" is both this function's argument and a column of profiles: the argument is always written claim_account.code
  select r.user_id into old from public.recovery r where r.hash = extensions.crypt(upper(claim_account.code), r.hash);
  if old is null then raise exception 'Kurtarma kodu yanlış'; end if;
  if old = nw then return old; end if;
  update public.cards set owner = nw where owner = old;
  delete from public.binders where owner = nw and id in (select id from public.binders where owner = old);
  update public.binders set owner = nw where owner = old;
  delete from public.friends where user_id = nw or friend_id = nw;
  update public.friends set user_id = nw where user_id = old;
  update public.friends set friend_id = nw where friend_id = old;
  update public.trades set from_user = nw where from_user = old;
  update public.trades set to_user = nw where to_user = old;
  update public.packs set from_user = nw where from_user = old;
  update public.packs set to_user = nw where to_user = old;
  update public.hunts set from_user = nw where from_user = old;
  update public.hunts set to_user = nw where to_user = old;
  delete from public.push_subs where user_id = old;
  select p.code into oldcode from public.profiles p where p.id = old;
  update public.profiles p set code = upper(substr(md5(gen_random_uuid()::text), 1, 7)) where p.id = old;   -- frees the friend code
  update public.profiles n set name = o.name, extra = o.extra, code = oldcode from public.profiles o where n.id = nw and o.id = old;
  delete from public.recovery where user_id = nw;
  update public.recovery set user_id = nw where user_id = old;
  return old;
end $$;

-- bildirim abonelikleri (her telefon kendi satırını görür)
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references public.profiles on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
grant select, insert, update, delete on public.push_subs to authenticated;
drop policy if exists "push own" on public.push_subs;
create policy "push own" on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- aynı bildirim iki kez gitmesin
create table if not exists public.push_log (key text primary key, at timestamptz not null default now());
alter table public.push_log enable row level security;

-- yeni teklif / paket / av olunca "push" sunucu fonksiyonunu dürtür
create extension if not exists pg_net;
create or replace function public.notify_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://xtelbnvbdhshyomfowae.supabase.co/functions/v1/push',
    body := jsonb_build_object('table', TG_TABLE_NAME, 'id', NEW.id),
    headers := '{"Content-Type": "application/json"}'::jsonb);
  return NEW;
end $$;
drop trigger if exists push_trades on public.trades;
drop trigger if exists push_packs on public.packs;
drop trigger if exists push_hunts on public.hunts;
create trigger push_trades after insert or update of status on public.trades for each row execute function public.notify_push();
create trigger push_packs after insert on public.packs for each row execute function public.notify_push();
create trigger push_hunts after insert or update of status on public.hunts for each row execute function public.notify_push();

grant execute on function public.set_recovery(text) to authenticated;
grant execute on function public.claim_account(text) to authenticated;

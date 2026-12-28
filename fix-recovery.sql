-- maemae: hesap kurtarma düzeltmesi (sadece bu fonksiyon)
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

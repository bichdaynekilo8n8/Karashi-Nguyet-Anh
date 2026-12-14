begin;
create table public.profiles(id uuid primary key references auth.users on delete cascade, created_at timestamptz default now());
create table public.save_slots(
 owner_id uuid references public.profiles on delete cascade, slot int check(slot between 1 and 3),
 revision bigint not null check(revision>0), payload jsonb not null check(octet_length(payload::text)<=65536),
 updated_at timestamptz default now(), primary key(owner_id,slot));
create table public.characters(
 id bigint generated always as identity primary key, owner_id uuid not null,slot int not null,
 unique(owner_id,slot), foreign key(owner_id,slot) references public.save_slots on delete cascade);
create table public.character_stats(character_id bigint primary key references public.characters on delete cascade,
 xp int not null check(xp between 0 and 1000000), gold int not null check(gold between 0 and 1000000));
create table public.quests(code text primary key,goal int check(goal>0));
insert into public.quests values ('kills',15),('parries',3),('chests',3);
create table public.settings(character_id bigint primary key references public.characters on delete cascade, prefs jsonb not null);
create table public.inventory(character_id bigint references public.characters on delete cascade, item text, qty int not null check(qty between 0 and 999),primary key(character_id,item));
create table public.equipment(character_id bigint references public.characters on delete cascade, part text, item text not null, primary key(character_id,part));
create table public.skills(character_id bigint references public.characters on delete cascade, skill text, rank int not null check(rank between 0 and 5),primary key(character_id,skill));
create table public.quest_progress(character_id bigint references public.characters on delete cascade, code text references public.quests,progress int not null check(progress>=0),primary key(character_id,code));
create table public.achievements(character_id bigint references public.characters on delete cascade, code text,primary key(character_id,code));
-- Reserved for verified scores. Single player clients cannot publish ranks.
create table public.leaderboards(character_id bigint references public.characters on delete cascade,stage int,score int not null check(score>=0),primary key(character_id,stage));
create index by_score on public.leaderboards(stage,score desc);
do $$
declare t text;
begin
 foreach t in array array['profiles','save_slots','characters','character_stats','quests','settings','inventory','equipment','skills','quest_progress','achievements','leaderboards'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 if t not in ('profiles','save_slots','characters','quests') then
 execute format('create policy mine on public.%I for select to authenticated using (character_id in (select id from public.characters where owner_id=auth.uid()))',t);
 end if;
 end loop;
end$$;
create policy mine on public.profiles for select to authenticated using(id=auth.uid());
create policy mine on public.save_slots for select to authenticated using(owner_id=auth.uid());
create policy mine on public.characters for select to authenticated using(owner_id=auth.uid());
create policy catalog on public.quests for select to authenticated using(true);
create function public.save_game(n int, expected bigint, doc jsonb) returns bigint
language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); rev bigint; cid bigint;
begin
 if u is null or expected is null or expected<0 or doc is null or
 (jsonb_typeof(doc)='object' and doc->>'version'='2' and
 jsonb_array_length(doc->'best')=3 and (doc->>'open')::int between 0 and 2 and
 jsonb_array_length(doc->'items')=4 and jsonb_array_length(doc->'talents')=3
 and doc->>'gear' in ('0','1') and jsonb_typeof(doc->'prefs')='object') is not true
 then raise exception 'invalid save'; end if;
 insert into public.profiles(id) values(u) on conflict do nothing;
 if expected=0 then
 insert into public.save_slots(owner_id,slot,revision,payload) values(u,n,1,doc)
 on conflict do nothing returning revision into rev;
 else
 update public.save_slots set payload=doc,revision=revision+1,updated_at=now()
 where owner_id=u and slot=n and revision=expected returning revision into rev;
 end if;
 if rev is null then raise exception 'save conflict' using errcode='PT409'; end if;
 insert into public.characters(owner_id,slot) values(u,n) on conflict(owner_id,slot) do nothing;
 select id into cid from public.characters where owner_id=u and slot=n;
 insert into public.character_stats values(cid,(doc->>'xp')::int,(doc->>'gold')::int)
 on conflict(character_id) do update set xp=excluded.xp,gold=excluded.gold;
 insert into public.settings values(cid,doc->'prefs') on conflict(character_id) do update set prefs=excluded.prefs;
 insert into public.equipment values(cid,'blade',doc->>'gear') on conflict(character_id,part) do update set item=excluded.item;
 insert into public.inventory select cid,i::text,v::int from jsonb_array_elements_text(doc->'items') with ordinality as x(v,i)
 on conflict(character_id,item) do update set qty=excluded.qty;
 insert into public.skills select cid,i::text,v::int from jsonb_array_elements_text(doc->'talents') with ordinality as x(v,i)
 on conflict(character_id,skill) do update set rank=excluded.rank;
 insert into public.quest_progress select cid,code,(doc->>code)::int from public.quests
 on conflict(character_id,code) do update set progress=excluded.progress;
 delete from public.achievements where character_id=cid;
 insert into public.achievements select cid,value from jsonb_array_elements_text(doc->'claimed');
 return rev;
end$$;
revoke execute on function public.save_game(int,bigint,jsonb) from public,anon;
grant execute on function public.save_game(int,bigint,jsonb) to authenticated;
commit;

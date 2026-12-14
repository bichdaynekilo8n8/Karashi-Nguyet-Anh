-- Run only on a disposable project after creating two test accounts.
begin;
do $$
declare users uuid[];
begin
 select array_agg(id) into users from (select id from auth.users order by id limit 2) a;
 if coalesce(array_length(users,1),0)<2 then raise exception 'Create two test accounts first'; end if;
 perform set_config('test.uid1',users[1]::text,true);
 perform set_config('test.uid2',users[2]::text,true);
end$$;
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('test.uid1'),true);
do $$
declare doc jsonb:='{"version":2,"best":[0,0,0],"open":0,"items":[1,2,3,4],"talents":[0,0,0],"gear":0,"prefs":{},"gold":7,"xp":0,"kills":0,"parries":0,"chests":0,"claimed":[]}';
begin
 if public.save_game(3,0,doc)<>1 then raise exception 'create'; end if;
 if public.save_game(3,1,doc)<>2 then raise exception 'update'; end if;
 begin
  perform public.save_game(3,1,doc);
  raise exception 'conflict not detected';
 exception when sqlstate 'PT409' then null;
 end;
 begin
  perform public.save_game(3,2,doc||'{"gold":-1}'::jsonb);
  raise exception 'negative balance';
 exception when check_violation then null;
 end;
 if not exists(select from public.save_slots where slot=3 and revision=2) then raise exception 'rollback';end if;
end$$;
select set_config('request.jwt.claim.sub',current_setting('test.uid2'),true);
do $$
begin
 if exists(select from public.save_slots where owner_id=current_setting('test.uid1')::uuid)
 or exists(select from public.characters where owner_id=current_setting('test.uid1')::uuid)
 then raise exception 'RLS isolation';end if;
end$$;
rollback;

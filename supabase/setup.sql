-- 매일 성경읽기: 로그인 없이 "동기화 키"로 읽고 쓰는 저장소
-- Supabase의 SQL Editor에 전체를 붙여 넣고 Run을 누르세요. 여러 번 실행해도 기록은 지워지지 않습니다.
--
-- 표는 밖에서 직접 볼 수 없는 곳(private)에 두고, 아래 bible_sync 함수로만 드나듭니다.
-- 키는 그대로 저장하지 않고 해시만 저장합니다.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.bible_vaults (
  id text primary key,
  rev bigint not null default 0,
  created_at timestamptz not null default now(),
  used_at timestamptz not null default now()
);

create table if not exists private.bible_items (
  vault text not null references private.bible_vaults (id) on delete cascade,
  id text not null,
  value jsonb,                 -- null이면 삭제된 항목
  rev bigint not null,
  updated_at timestamptz not null default now(),
  primary key (vault, id)
);
create index if not exists bible_items_rev on private.bible_items (vault, rev);

alter table private.bible_vaults enable row level security;
alter table private.bible_items enable row level security;
revoke all on private.bible_vaults, private.bible_items from public, anon, authenticated;

-- 바꾼 것(p_changes)을 저장하고, p_since 뒤에 바뀐 것을 모두 돌려줍니다.
create or replace function public.bible_sync(
  p_key text,
  p_since bigint default 0,
  p_changes jsonb default '{}'::jsonb,
  p_create boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vault text;
  v_rev bigint;
  v_id text;
  v_value jsonb;
  v_old private.bible_items%rowtype;
  v_items jsonb;
begin
  if p_key is null or p_key !~ '^[0-9A-HJKMNP-TV-Z]{26}$' then
    raise exception 'bad_key';
  end if;
  if p_changes is null or jsonb_typeof(p_changes) <> 'object' or octet_length(p_changes::text) > 5000000 then
    raise exception 'bad_changes';
  end if;
  v_vault := encode(sha256(convert_to(p_key, 'UTF8')), 'hex');

  if not exists (select 1 from private.bible_vaults where id = v_vault) then
    if not p_create then
      raise exception 'unknown_key';
    end if;
    -- 공개된 앱이므로, 모르는 사람이 저장 공간을 채우지 못하게 개수를 제한합니다.
    if (select count(*) from private.bible_vaults) >= 30 then
      raise exception 'vaults_full';
    end if;
    insert into private.bible_vaults (id) values (v_vault) on conflict do nothing;
  end if;

  -- 같은 기록을 동시에 바꾸지 못하도록 잠급니다.
  select rev into v_rev from private.bible_vaults where id = v_vault for update;

  if p_changes <> '{}'::jsonb then
    v_rev := v_rev + 1;
    for v_id, v_value in select key, value from jsonb_each(p_changes) loop
      if v_id !~ '^(read|log|note|set)\|.{1,150}$' or octet_length(v_value::text) > 200000 then
        raise exception 'bad_changes';
      end if;
      if jsonb_typeof(v_value) = 'null' then
        v_value := null;
      end if;
      select * into v_old from private.bible_items where vault = v_vault and id = v_id;

      -- 이 기기가 아직 모르는 사이에 다른 기기가 같은 노트를 고친 경우: 어느 쪽도 버리지 않습니다.
      if found and v_id like 'note|%' and v_old.rev > p_since and v_old.value is not null
         and v_old.value is distinct from v_value then
        if v_value is null then
          continue;
        end if;
        insert into private.bible_items (vault, id, value, rev)
        values (
          v_vault, left(v_id, 120) || '-r' || v_old.rev,
          jsonb_set(v_old.value, '{title}', to_jsonb('(다른 기기에서 쓴 내용) ' || coalesce(v_old.value ->> 'title', ''))),
          v_rev
        ) on conflict do nothing;
      end if;

      insert into private.bible_items (vault, id, value, rev)
      values (v_vault, v_id, v_value, v_rev)
      on conflict (vault, id) do update
        set value = excluded.value, rev = excluded.rev, updated_at = now();
    end loop;

    if (select sum(octet_length(id) + coalesce(octet_length(value::text), 0)) from private.bible_items where vault = v_vault) > 10000000 then
      raise exception 'vault_full';
    end if;
  end if;

  update private.bible_vaults set rev = v_rev, used_at = now() where id = v_vault;

  select coalesce(jsonb_object_agg(id, value), '{}'::jsonb) into v_items
  from private.bible_items where vault = v_vault and rev > p_since;
  return jsonb_build_object('rev', v_rev, 'items', v_items);
end;
$$;

revoke all on function public.bible_sync(text, bigint, jsonb, boolean) from public;
grant execute on function public.bible_sync(text, bigint, jsonb, boolean) to anon, authenticated;

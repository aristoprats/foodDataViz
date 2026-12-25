create function public.normalize_tags() returns trigger
  language plpgsql
  set search_path = ''
as $$
begin
  new.tags := array(
    select distinct lower(trim(tag))
    from unnest(new.tags) as tag
    where trim(tag) <> ''
    order by 1
  );
  return new;
end;
$$;

create function public.stamp_row() returns trigger
  language plpgsql
  set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := auth.uid();
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := old.updated_at;
    new.updated_by := old.updated_by;
    if new is not distinct from old then
      return new;
    end if;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create function public.log_change() returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  before_row jsonb := to_jsonb(old);
  after_row jsonb := to_jsonb(new);
begin
  if before_row = after_row then
    return null;
  end if;
  insert into public.change_log (table_name, row_id, action, changed_by, before, after)
  values (
    tg_table_name,
    coalesce(after_row, before_row) ->> 'id',
    case
      when tg_op <> 'UPDATE' then lower(tg_op)
      when before_row ->> 'deleted_at' is null and after_row ->> 'deleted_at' is not null then 'trash'
      when before_row ->> 'deleted_at' is not null and after_row ->> 'deleted_at' is null then 'restore'
      else 'update'
    end,
    auth.uid(),
    before_row,
    after_row
  );
  return null;
end;
$$;

revoke execute on function public.normalize_tags(), public.stamp_row(), public.log_change()
  from public;

-- BEFORE triggers fire in name order: tags must be cleaned before stamp_row compares old and new.
create trigger places_normalize_tags before insert or update on public.places
  for each row execute function public.normalize_tags();
create trigger places_stamp_row before insert or update on public.places
  for each row execute function public.stamp_row();

create trigger places_log_change after insert or update or delete on public.places
  for each row execute function public.log_change();
create trigger place_types_log_change after insert or update or delete on public.place_types
  for each row execute function public.log_change();
create trigger settings_log_change after insert or update or delete on public.settings
  for each row execute function public.log_change();

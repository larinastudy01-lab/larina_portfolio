-- V8 reuses content_items, taxonomy, admin_roles and article_revisions.
begin;
create table public.journal_working_copies (
  article_id uuid primary key references public.content_items(id) on delete cascade,
  payload jsonb not null check(jsonb_typeof(payload)='object'),
  updated_at timestamptz not null default now()
);
alter table public.journal_working_copies enable row level security;
revoke all on public.journal_working_copies from anon,authenticated;
grant select,insert,update,delete on public.journal_working_copies to authenticated;
create policy journal_copies_admin on public.journal_working_copies for all to authenticated
  using((select public.is_admin())) with check((select public.is_admin()));
create trigger touch_updated before update on public.journal_working_copies for each row execute function private.touch_updated();

create table public.journal_media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique check(path ~ '^[a-f0-9-]{36}\.(webp|png|jpg)$'),
  name text not null check(length(name) between 1 and 254),
  alt text not null default '', caption text not null default '',
  bytes integer not null check(bytes between 1 and 5242880),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
alter table public.journal_media enable row level security;
revoke all on public.journal_media from anon,authenticated;
grant select on public.journal_media to anon,authenticated;
grant insert,update,delete on public.journal_media to authenticated;

create function public.journal_media_is_public(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.content_items c where c.kind='article'
  and c.status='published' and c.visibility='public' and c.published_at<=now()
  and coalesce(c.data->'media_ids','[]'::jsonb) ? p_id::text);
$$;
revoke all on function public.journal_media_is_public(uuid) from public;
grant execute on function public.journal_media_is_public(uuid) to anon,authenticated,service_role;
create policy journal_media_read on public.journal_media for select to anon,authenticated
 using((select public.is_admin()) or public.journal_media_is_public(id));
create policy journal_media_admin on public.journal_media for all to authenticated
 using((select public.is_admin())) with check((select public.is_admin()));
create trigger touch_updated before update on public.journal_media for each row execute function private.touch_updated();

create function public.journal_path_readable(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.journal_media m where m.path=p_path and public.journal_media_is_public(m.id));
$$;
create function public.journal_path_in_use(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.journal_media m where m.path=p_path and (
  exists(select 1 from public.content_items c where coalesce(c.data->'media_ids','[]'::jsonb) ? m.id::text)
  or exists(select 1 from public.journal_working_copies w where coalesce(w.payload->'data'->'media_ids','[]'::jsonb) ? m.id::text)));
$$;
revoke all on function public.journal_path_readable(text),public.journal_path_in_use(text) from public;
grant execute on function public.journal_path_readable(text) to anon,authenticated,service_role;
grant execute on function public.journal_path_in_use(text) to authenticated,service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('journal-media','journal-media',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy journal_storage_read on storage.objects for select to anon,authenticated
 using(bucket_id='journal-media' and ((select public.is_admin()) or public.journal_path_readable(name)));
create policy journal_storage_insert on storage.objects for insert to authenticated
 with check(bucket_id='journal-media' and (select public.is_admin()));
create policy journal_storage_delete on storage.objects for delete to authenticated
 using(bucket_id='journal-media' and (select public.is_admin()) and not public.journal_path_in_use(name));
-- No UPDATE policy: every upload gets an immutable UUID path.
create function private.guard_journal_media_delete() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if public.journal_path_in_use(old.path) then raise exception 'Media is still referenced by an article or working copy'; end if;
 return old;
end $$;
create trigger journal_media_delete before delete on public.journal_media for each row execute function private.guard_journal_media_delete();

-- Taxonomy created for a private draft must not reveal its name to visitors.
drop policy public_read on public.taxonomy;
create policy published_taxonomy on public.taxonomy for select to anon,authenticated using(
 (select public.is_admin()) or exists(select 1 from public.content_items c
 where c.kind='article' and c.status='published' and c.visibility='public' and c.published_at<=now()
 and ((taxonomy.kind='category' and c.category=taxonomy.name) or (taxonomy.kind='tag' and taxonomy.name=any(c.tags)))));

create function public.journal_list(p_category text default '',p_tag text default '',p_query text default '',p_offset integer default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 with matching as (
 select c.id,c.slug,c.title,c.summary,c.category,c.tags,c.cover_url,c.published_at,c.updated_at,
 jsonb_build_object('subtitle',c.data->'subtitle','reading_time',c.data->'reading_time','cover_media_id',c.data->'cover_media_id') as data
 from public.content_items c where c.kind='article' and c.status='published' and c.visibility='public'
 and c.show_in_list and c.published_at<=now()
 and (p_category='' or c.category=p_category) and (p_tag='' or p_tag=any(c.tags))
 and (p_query='' or position(lower(left(p_query,200)) in lower(c.title::text||' '||c.summary::text||' '||array_to_string(c.tags,' ')||' '||coalesce(c.data->>'subtitle','')))>0)
 ), page as (select * from matching order by published_at desc,slug limit 13 offset greatest(0,least(p_offset,100000)))
 select jsonb_build_object('total',(select count(*) from matching),'items',coalesce((select jsonb_agg(to_jsonb(page)) from page),'[]'::jsonb));
$$;
revoke all on function public.journal_list(text,text,text,integer) from public;
grant execute on function public.journal_list(text,text,text,integer) to anon,authenticated,service_role;

insert into public.taxonomy(kind,name,sort_order) values
 ('category','科技與智慧',0),('category','醫療與人',1),('category','認知與學習',2),
 ('category','設計與互動',3),('category','地方與社會',4),('category','藝術與日常',5)
 on conflict(kind,name) do nothing;
grant all on public.journal_media,public.journal_working_copies to service_role;
create function public.journal_taxonomy_change(p_id uuid,p_replacement text default null) returns void
language plpgsql security definer set search_path='' as $$
declare t public.taxonomy; w record; replacement text; newtags jsonb;
begin
 if not public.is_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into t from public.taxonomy where id=p_id for update;
 if t.id is null then raise exception 'Taxonomy not found'; end if;
 replacement:=nullif(trim(p_replacement),'');
 if replacement=t.name then return; end if;
 if replacement is null then
  if exists(select 1 from public.content_items c where c.kind='article' and
    ((t.kind='category' and c.category=t.name) or (t.kind='tag' and t.name=any(c.tags))))
   or exists(select 1 from public.journal_working_copies c where
    ((t.kind='category' and c.payload->>'category'=t.name) or (t.kind='tag' and (c.payload->'tags') ? t.name)))
  then raise exception 'Choose a replacement for taxonomy still in use'; end if;
 else
  insert into public.taxonomy(kind,name,sort_order) values(t.kind,replacement,t.sort_order) on conflict(kind,name) do nothing;
  if t.kind='category' then
   update public.content_items set category=replacement where kind='article' and category=t.name;
   update public.journal_working_copies set payload=jsonb_set(payload,'{category}',to_jsonb(replacement)) where payload->>'category'=t.name;
  else
   update public.content_items c set tags=array(select distinct case when v=t.name then replacement else v end from unnest(c.tags) v)
    where c.kind='article' and t.name=any(c.tags);
   for w in select * from public.journal_working_copies where (payload->'tags') ? t.name loop
    select jsonb_agg(distinct case when v=t.name then replacement else v end) into newtags from jsonb_array_elements_text(w.payload->'tags') v;
    update public.journal_working_copies set payload=jsonb_set(payload,'{tags}',newtags) where article_id=w.article_id;
   end loop;
  end if;
 end if;
 delete from public.taxonomy where id=t.id;
end $$;
revoke all on function public.journal_taxonomy_change(uuid,text) from public;
grant execute on function public.journal_taxonomy_change(uuid,text) to authenticated,service_role;
commit;

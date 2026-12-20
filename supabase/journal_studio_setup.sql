-- Larina Portfolio V8.1: NEW dedicated Supabase project only.
-- Paste this entire file into SQL Editor and Run. No passwords/keys are needed.
-- All changes commit together; errors roll back the entire setup.
begin;
create table if not exists public.portfolio_schema_migrations (
  version text primary key, applied_at timestamptz not null default now()
);
alter table public.portfolio_schema_migrations enable row level security;
revoke all on public.portfolio_schema_migrations from anon, authenticated;
lock table public.portfolio_schema_migrations in exclusive mode;
do $preflight$
begin
 if to_regclass('public.content_items') is not null
    and not exists(select 1 from public.portfolio_schema_migrations)
 then raise exception 'Existing schema detected without setup ledger. Use the documented incremental migration path; no data has been changed.';
 end if;
end $preflight$;

-- 202612180001_portfolio.sql
do $apply$
begin
 if not exists(select 1 from public.portfolio_schema_migrations where version='202612180001_portfolio') then
  execute $migration_body$-- Dedicated Larina Portfolio project only. Apply through `supabase db push`.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.admin_roles enable row level security;
revoke all on public.admin_roles from anon, authenticated;
grant select on public.admin_roles to authenticated;
create policy own_role on public.admin_roles for select to authenticated using (user_id = (select auth.uid()));

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_roles where user_id = (select auth.uid()) and active);
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('article','project','research','publication','idea','milestone','skill','interest','cv')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title jsonb not null default '{}' check(jsonb_typeof(title) = 'object'),
  summary jsonb not null default '{}' check(jsonb_typeof(summary) = 'object'),
  body jsonb not null default '{}' check(jsonb_typeof(body) = 'object'),
  data jsonb not null default '{}' check(jsonb_typeof(data) = 'object'),
  status text not null default 'draft' check (status in ('draft','scheduled','published','archived')),
  visibility text not null default 'private' check(visibility in ('public','unlisted','password_protected','private')),
  published_at timestamptz, archived_at timestamptz,
  sort_order integer not null default 0, stage text not null default '', category text not null default '',
  tags text[] not null default '{}', featured boolean not null default false,
  show_in_list boolean not null default true, announce boolean not null default false,
  allow_index boolean not null default true, allow_share boolean not null default true,
  seo_title jsonb not null default '{}', seo_description jsonb not null default '{}',
  cover_url text not null default '', author_name text not null default 'Larina',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(kind,slug), check(status not in ('published','scheduled') or published_at is not null),
  check(visibility <> 'password_protected' or kind = 'article')
);
create index content_public_listing on public.content_items(kind,status,visibility,published_at,sort_order);
create index content_tags on public.content_items using gin(tags);
create table private.article_secrets (
  content_id uuid primary key references public.content_items(id) on delete cascade,
  password_hash text not null, updated_at timestamptz not null default now()
);
create table public.idea_private_details (
  content_id uuid primary key references public.content_items(id) on delete cascade,
  planning jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.article_revisions (
  id uuid primary key default gen_random_uuid(), content_id uuid not null references public.content_items(id) on delete cascade,
  snapshot jsonb not null, created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index revisions_content on public.article_revisions(content_id,created_at desc);
create table public.taxonomy (
  id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('category','tag')),
  name text not null check(length(name) between 1 and 100), sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(kind,name)
);
create table public.home_sections (
  id text primary key check(id in ('highlights','research','projects','publications','ideas','journal','milestones','interests','contact')),
  title jsonb not null default '{}', subtitle jsonb not null default '{}',
  enabled boolean not null default true, sort_order integer not null default 0,
  item_limit integer not null default 3 check(item_limit between 1 and 24), featured_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.profiles (
  id text primary key default 'larina' check(id = 'larina'), data jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.site_settings (
  id text primary key check(id in ('appearance','analytics','public_contact','cv')),
  value jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(), title jsonb not null default '{}', url text not null default '',
  content_id uuid references public.content_items(id) on delete cascade,
  enabled boolean not null default true, starts_at timestamptz not null default now(), ends_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check(ends_at is null or ends_at > starts_at), check(url = '' or url ~ '^(/|https://)')
);
create table public.media_assets (
  id uuid primary key default gen_random_uuid(), bucket text not null check(bucket in ('portfolio-public','portfolio-private')),
  path text not null, name text not null, mime text not null check(mime in ('image/jpeg','image/png','image/webp','application/pdf','video/mp4','video/webm')),
  bytes integer not null check(bytes between 1 and 26214400), alt text not null default '', caption text not null default '',
  category text not null default '', visibility text not null default 'private' check(visibility in ('public','private')),
  content_id uuid references public.content_items(id) on delete restrict,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(bucket,path),
  check((bucket = 'portfolio-public' and visibility = 'public') or (bucket = 'portfolio-private' and visibility = 'private'))
);
create index media_content on public.media_assets(content_id);
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(), idempotency_key uuid not null unique,
  name text not null check(length(name) between 1 and 100), email text not null check(length(email) <= 254),
  organization text not null default '' check(length(organization) <= 160),
  purpose text not null check(purpose in ('research','collaboration','opportunity','technical','feedback','other')),
  subject text not null check(length(subject) between 1 and 200), message text not null check(length(message) between 10 and 5000),
  consent_at timestamptz not null default now(), status text not null default 'unread' check(status in ('unread','read','replied','archived','spam')),
  important boolean not null default false, notification_status text not null default 'pending' check(notification_status in ('pending','sent','failed','unconfigured')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index inbox_listing on public.contact_messages(status,created_at desc);
create table public.email_logs (
  id uuid primary key default gen_random_uuid(), message_id uuid not null references public.contact_messages(id) on delete cascade,
  request_key uuid not null unique, direction text not null check(direction in ('notification','reply')),
  recipient text not null, subject text not null, body text not null default '',
  status text not null default 'pending' check(status in ('pending','sent','failed','unconfigured')),
  provider_id text, error_code text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key, actor uuid references auth.users(id) on delete set null,
  action text not null, entity text not null, entity_id text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.analytics_daily (
  day date not null, path text not null, views bigint not null default 0 check(views >= 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key(day,path)
);
create table private.rate_limits (
  key text not null, window_start timestamptz not null, attempts integer not null default 1,
  primary key(key,window_start)
);
create index rate_expiry on private.rate_limits(window_start);

create function public.content_is_due(p_status text, p_visibility text, p_date timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select p_status in ('published','scheduled') and p_visibility = 'public' and p_date <= now();
$$;

alter table public.content_items enable row level security;
create policy public_content on public.content_items for select to anon, authenticated
  using(public.content_is_due(status,visibility,published_at) or (select public.is_admin()));
create policy admin_content on public.content_items for all to authenticated using((select public.is_admin())) with check((select public.is_admin()));
alter table public.announcements enable row level security;
create policy public_announcements on public.announcements for select to anon,authenticated using (
  (select public.is_admin()) or (enabled and starts_at <= now() and (ends_at is null or ends_at > now())
    and (content_id is null or exists(select 1 from public.content_items c where c.id = content_id and public.content_is_due(c.status,c.visibility,c.published_at)))));
create policy admin_announcements on public.announcements for all to authenticated using((select public.is_admin())) with check((select public.is_admin()));
alter table public.media_assets enable row level security;
create policy public_media_metadata on public.media_assets for select to anon,authenticated using(visibility='public' or (select public.is_admin()));
create policy admin_media_metadata on public.media_assets for all to authenticated using((select public.is_admin())) with check((select public.is_admin()));

do $$ declare t text; begin
  foreach t in array array['home_sections','profiles','site_settings','taxonomy'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy public_read on public.%I for select to anon, authenticated using(true)',t);
    execute format('create policy admin_write on public.%I for all to authenticated using((select public.is_admin())) with check((select public.is_admin()))',t);
  end loop;
  foreach t in array array['idea_private_details','article_revisions','contact_messages','email_logs','audit_logs','analytics_daily'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy admin_read on public.%I for select to authenticated using((select public.is_admin()))',t);
  end loop;
end $$;
create policy private_idea_write on public.idea_private_details for all to authenticated using((select public.is_admin())) with check((select public.is_admin()));
create policy inbox_update on public.contact_messages for update to authenticated using((select public.is_admin())) with check((select public.is_admin()));
create policy inbox_delete on public.contact_messages for delete to authenticated using((select public.is_admin()));
grant select on public.content_items,public.home_sections,public.profiles,public.site_settings,public.taxonomy,public.announcements,public.media_assets to anon,authenticated;
grant insert,update,delete on public.content_items,public.home_sections,public.profiles,public.site_settings,public.taxonomy,public.announcements,public.media_assets,public.idea_private_details to authenticated;
grant select on public.idea_private_details,public.article_revisions,public.contact_messages,public.email_logs,public.audit_logs,public.analytics_daily to authenticated;
grant update,delete on public.contact_messages to authenticated;
-- Supabase default privileges may be permissive: explicitly remove public writes.
revoke all on public.contact_messages,public.email_logs,public.article_revisions,public.idea_private_details,public.audit_logs,public.analytics_daily from anon;
revoke insert,update,delete on public.email_logs,public.article_revisions,public.audit_logs,public.analytics_daily from authenticated;
revoke insert on public.contact_messages from authenticated;
grant all on all tables in schema public to service_role;
grant usage,select on all sequences in schema public to service_role;

create function private.touch_updated() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = clock_timestamp(); return new; end $$;
create function private.record_audit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs(actor,action,entity,entity_id) values(auth.uid(),TG_OP,TG_TABLE_NAME,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id',to_jsonb(new)->>'content_id',''));
  return coalesce(new,old);
end $$;
create function private.content_revision() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.kind = 'article' and (old.title,old.summary,old.body,old.data) is distinct from (new.title,new.summary,new.body,new.data) then
    insert into public.article_revisions(content_id,snapshot,created_by) values(old.id,to_jsonb(old),auth.uid());
  end if;
  return new;
end $$;
create trigger content_revision before update on public.content_items for each row execute function private.content_revision();
do $$ declare t text; begin
  foreach t in array array['admin_roles','content_items','home_sections','profiles','site_settings','taxonomy','announcements','media_assets','idea_private_details','contact_messages','email_logs'] loop
    execute format('create trigger touch_updated before update on public.%I for each row execute function private.touch_updated()',t);
    execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function private.record_audit()',t);
  end loop;
end $$;

create function public.read_content(p_kind text,p_slug text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c public.content_items; begin
  select * into c from public.content_items where kind = p_kind and slug = p_slug;
  if c.id is null or c.status not in ('published','scheduled') or c.published_at > now() or c.visibility = 'private' then return null; end if;
  if c.visibility = 'password_protected' then
    return jsonb_build_object('locked',true,'id',c.id,'kind',c.kind,'slug',c.slug,'title',c.title,'summary',c.summary,'allow_share',c.allow_share);
  end if;
  return to_jsonb(c);
end $$;
revoke all on function public.read_content(text,text) from public;
grant execute on function public.read_content(text,text) to anon,authenticated,service_role;

create function public.set_content_password(p_id uuid,p_password text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
  if length(p_password) < 10 or length(p_password) > 128 then raise exception 'Password must contain 10 to 128 characters'; end if;
  if not exists(select 1 from public.content_items where id=p_id and kind='article') then raise exception 'Invalid article'; end if;
  insert into private.article_secrets(content_id,password_hash) values(p_id,extensions.crypt(p_password,extensions.gen_salt('bf',12)))
  on conflict(content_id) do update set password_hash=excluded.password_hash,updated_at=now();
end $$;
revoke all on function public.set_content_password(uuid,text) from public;
grant execute on function public.set_content_password(uuid,text) to authenticated;

create function private.require_password() returns trigger language plpgsql set search_path = '' security definer as $$
begin
  if new.visibility='password_protected' and new.status in ('published','scheduled') and not exists(select 1 from private.article_secrets where content_id=new.id) then
    raise exception 'Set a server-side article password before publication';
  end if;
  return new;
end $$;
create trigger require_article_password before insert or update on public.content_items for each row execute function private.require_password();

create function public.unlock_content(p_slug text,p_password text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.content_items; begin
  select c1.* into c from public.content_items c1 join private.article_secrets s on s.content_id=c1.id
    where c1.kind='article' and c1.slug=p_slug and c1.visibility='password_protected'
    and c1.status in ('published','scheduled') and c1.published_at <= now()
    and s.password_hash=extensions.crypt(p_password,s.password_hash);
  return case when c.id is null then null else to_jsonb(c) end;
end $$;
revoke all on function public.unlock_content(text,text) from public,anon,authenticated;
grant execute on function public.unlock_content(text,text) to service_role;

create function public.consume_rate(p_key text,p_limit integer,p_window integer) returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer; bucket timestamptz; begin
  if p_limit < 1 or p_window < 1 then return false; end if;
  bucket := to_timestamp(floor(extract(epoch from now()) / p_window) * p_window);
  delete from private.rate_limits where window_start < now() - interval '1 day';
  insert into private.rate_limits(key,window_start) values(p_key,bucket)
  on conflict(key,window_start) do update set attempts=private.rate_limits.attempts+1 returning attempts into n;
  return n <= p_limit;
end $$;
revoke all on function public.consume_rate(text,integer,integer) from public,anon,authenticated;
grant execute on function public.consume_rate(text,integer,integer) to service_role;

create function public.record_page_view(p_path text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.site_settings where id='analytics' and value->>'enabled'='true') then return; end if;
  if length(p_path) > 220 or p_path !~ '^/[a-z0-9/-]+/$' or p_path like '%admin%' then return; end if;
  insert into public.analytics_daily(day,path,views) values((now() at time zone 'UTC')::date,p_path,1)
  on conflict(day,path) do update set views=public.analytics_daily.views+1,updated_at=now();
end $$;
revoke all on function public.record_page_view(text) from public,anon,authenticated;
grant execute on function public.record_page_view(text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('portfolio-public','portfolio-public',true,26214400,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4','video/webm']),
 ('portfolio-private','portfolio-private',false,26214400,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4','video/webm'])
 on conflict(id) do nothing;
create policy portfolio_storage_admin on storage.objects for all to authenticated
  using(bucket_id in ('portfolio-public','portfolio-private') and (select public.is_admin()))
  with check(bucket_id in ('portfolio-public','portfolio-private') and (select public.is_admin()));
-- No anonymous SELECT policy on the private bucket. Public bucket is only for
-- independently approved public assets, never protected article attachments.
insert into public.site_settings(id,value) values ('analytics','{"enabled":false}'),('appearance','{"brand":"#809AB3"}') on conflict(id) do nothing;
insert into public.taxonomy(kind,name) select 'category', unnest(array['研究筆記','技術開發','AI 與資料科學','HCI 與產品設計','學術經驗','教學觀察','跨域學習','生活紀錄','個人思考']) on conflict(kind,name) do nothing;$migration_body$;
  insert into public.portfolio_schema_migrations(version) values('202612180001_portfolio');
 end if;
end $apply$;

-- 202612180002_mfa.sql
do $apply$
begin
 if not exists(select 1 from public.portfolio_schema_migrations where version='202612180002_mfa') then
  execute $migration_body$alter table public.admin_roles add column require_mfa boolean not null default false;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_roles where user_id = (select auth.uid()) and active
    and (not require_mfa or (select auth.jwt()->>'aal') = 'aal2'));
$$;
create function public.set_admin_mfa(p_enabled boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() or coalesce(auth.jwt()->>'aal','aal1') <> 'aal2' then
    raise exception 'Verified second factor required' using errcode='42501';
  end if;
  update public.admin_roles set require_mfa=p_enabled where user_id=auth.uid();
end $$;
revoke all on function public.set_admin_mfa(boolean) from public,anon;
grant execute on function public.set_admin_mfa(boolean) to authenticated;$migration_body$;
  insert into public.portfolio_schema_migrations(version) values('202612180002_mfa');
 end if;
end $apply$;

-- 202612180003_home_editorial.sql
do $apply$
begin
 if not exists(select 1 from public.portfolio_schema_migrations where version='202612180003_home_editorial') then
  execute $migration_body$alter table public.home_sections drop constraint home_sections_id_check;
alter table public.home_sections add constraint home_sections_id_check
  check(id in ('announcements','hero','highlights','research','projects','publications','ideas','journal','milestones','interests','contact'));
alter table public.announcements add column summary jsonb not null default '{}';
alter table public.announcements add column image_url text not null default '';
alter table public.announcements add column highlight boolean not null default false;$migration_body$;
  insert into public.portfolio_schema_migrations(version) values('202612180003_home_editorial');
 end if;
end $apply$;

-- 202612200001_journal_studio.sql
do $apply$
begin
 if not exists(select 1 from public.portfolio_schema_migrations where version='202612200001_journal_studio') then
  execute $migration_body$-- V8 reuses content_items, taxonomy, admin_roles and article_revisions.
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
grant execute on function public.journal_taxonomy_change(uuid,text) to authenticated,service_role;$migration_body$;
  insert into public.portfolio_schema_migrations(version) values('202612200001_journal_studio');
 end if;
end $apply$;

-- Idempotent seed: never overwrites an existing slug or article.
-- Public source notes only. Run before the older portfolio seed on a new project.
begin;
insert into public.content_items (id,kind,slug,title,summary,body,data,status,visibility,published_at,sort_order,tags,show_in_list,allow_index,allow_share,featured,category,author_name) values ('b7447513-eee1-5efe-84a2-00d96f1d18a7','article','behavior-before-score','{"zh": "從總分之外理解行為", "en": "Look beyond the final score"}'::jsonb,'{"zh": "逐題觀察與總分無法回答的問題。", "en": "A public editorial note connecting trial-level observations with the questions an aggregate score cannot answer."}'::jsonb,'{"en": [{"type": "heading", "level": 2, "text": "What does a score leave out?"}, {"type": "paragraph", "text": "Two sessions can have the same accuracy while differing in reaction time, missed responses, rule changes and the need for hints. Trial-level records preserve these differences for later interpretation."}, {"type": "paragraph", "text": "This is an editorial explanation derived from the public project documentation, not a new study result. A behavioral observation alone cannot establish a diagnosis or treatment effect."}, {"type": "heading", "level": 2, "text": "Make the next question visible"}, {"type": "paragraph", "text": "Start with the task, mode and difficulty. Check missing data and whether sessions are comparable before interpreting a trend. exploration-and-evidence connects this concern to adaptive recommendations."}], "zh": [{"type": "heading", "level": 2, "text": "文章摘要"}, {"type": "paragraph", "text": "逐題觀察有助於理解作答正確率、反應時間、錯誤類型與支持需求。相同總分可能來自不同的作答過程，因此評估應保留行為脈絡。"}, {"type": "heading", "level": 2, "text": "What does a score leave out?"}, {"type": "paragraph", "text": "Two sessions can have the same accuracy while differing in reaction time, missed responses, rule changes and the need for hints. Trial-level records preserve these differences for later interpretation."}, {"type": "paragraph", "text": "This is an editorial explanation derived from the public project documentation, not a new study result. A behavioral observation alone cannot establish a diagnosis or treatment effect."}, {"type": "heading", "level": 2, "text": "Make the next question visible"}, {"type": "paragraph", "text": "Start with the task, mode and difficulty. Check missing data and whether sessions are comparable before interpreting a trend. exploration-and-evidence connects this concern to adaptive recommendations."}]}'::jsonb,'{"subtitle": "Look beyond the final score", "reading_time": 2, "references": "[EF Forest public technical record](https://github.com/larinastudy01-lab/ef-game/blob/main/RACE.md)", "media_ids": [], "v73_summary": "逐題觀察有助於理解作答正確率、反應時間、錯誤類型與支持需求。相同總分可能來自不同的作答過程，因此評估應保留行為脈絡。"}'::jsonb,'published','public','2026-12-09T00:00:00Z',0,array['研究手記','認知與行為','研究日誌','學習分析','HCI','Learning Analytics','Research Methods']::text[],true,true,true,false,'認知與學習','Larina') on conflict(kind,slug) do nothing;
insert into public.content_items (id,kind,slug,title,summary,body,data,status,visibility,published_at,sort_order,tags,show_in_list,allow_index,allow_share,featured,category,author_name) values ('91c57421-b475-56ae-b7b9-72b04fc6b699','article','exploration-and-evidence','{"zh": "探索需要可追溯的證據", "en": "Exploration needs an evidence trail"}'::jsonb,'{"zh": "推薦分數、任務難度與學習成果的差異。", "en": "Why a recommendation score, a task difficulty and a learning outcome are different quantities."}'::jsonb,'{"en": [{"type": "heading", "level": 2, "text": "A recommendation is a decision"}, {"type": "paragraph", "text": "Generic UCB1 combines an observed mean reward with an exploration bonus. An untried option must be handled explicitly before its denominator can be used."}, {"type": "code", "language": "text", "text": "score(i) = mean_reward(i) + sqrt(2 * ln(total_selections) / selections(i))"}, {"type": "paragraph", "text": "The Lab uses synthetic rewards to teach this principle. It does not reproduce EF Forest''s reward calibration or demonstrate an effective intervention."}, {"type": "heading", "level": 2, "text": "Preserve the context"}, {"type": "paragraph", "text": "Record the candidate options, selection, task configuration and later feedback. behavior-before-score explains why task observations remain useful after a score has been calculated. retrieval-and-citations considers a separate layer: explaining information with sources."}], "zh": [{"type": "heading", "level": 2, "text": "文章摘要"}, {"type": "paragraph", "text": "推薦演算法的回饋值、任務難度及學習成果是不同的量。記錄決策、資料來源和實際結果，才能進一步檢驗推薦是否合理。"}, {"type": "heading", "level": 2, "text": "A recommendation is a decision"}, {"type": "paragraph", "text": "Generic UCB1 combines an observed mean reward with an exploration bonus. An untried option must be handled explicitly before its denominator can be used."}, {"type": "code", "language": "text", "text": "score(i) = mean_reward(i) + sqrt(2 * ln(total_selections) / selections(i))"}, {"type": "paragraph", "text": "The Lab uses synthetic rewards to teach this principle. It does not reproduce EF Forest''s reward calibration or demonstrate an effective intervention."}, {"type": "heading", "level": 2, "text": "Preserve the context"}, {"type": "paragraph", "text": "Record the candidate options, selection, task configuration and later feedback. behavior-before-score explains why task observations remain useful after a score has been calculated. retrieval-and-citations considers a separate layer: explaining information with sources."}]}'::jsonb,'{"subtitle": "Exploration needs an evidence trail", "reading_time": 2, "references": "[EF Forest UCB1 documentation](https://github.com/larinastudy01-lab/ef-game/blob/main/RACE.md)", "media_ids": [], "v73_summary": "推薦演算法的回饋值、任務難度及學習成果是不同的量。記錄決策、資料來源和實際結果，才能進一步檢驗推薦是否合理。"}'::jsonb,'published','public','2026-12-09T00:00:00Z',0,array['研究日誌','AI','學習分析','Software Engineering']::text[],true,true,true,false,'科技與智慧','Larina') on conflict(kind,slug) do nothing;
insert into public.content_items (id,kind,slug,title,summary,body,data,status,visibility,published_at,sort_order,tags,show_in_list,allow_index,allow_share,featured,category,author_name) values ('f9f64954-bcac-5b52-8c7a-14b2ec4d1817','article','retrieval-and-citations','{"zh": "檢索只是回答的一部分", "en": "Retrieval is only part of the answer"}'::jsonb,'{"zh": "檢索、脈絡組合與可追溯引用。", "en": "A short public explanation of retrieval, context construction and traceable citations."}'::jsonb,'{"en": [{"type": "heading", "level": 2, "text": "From a question to a source"}, {"type": "paragraph", "text": "A retrieval pipeline processes a query, finds relevant chunks and constructs context before a model generates an answer. A citation should let a reader inspect the material that supports the claim."}, {"type": "paragraph", "text": "The interactive Lab is a simulation with a small public example set. The portfolio''s Ask Larina panel retrieves public website records locally; it does not call a language model or access private notes."}, {"type": "heading", "level": 2, "text": "Keep uncertainty visible"}, {"type": "paragraph", "text": "An absent source is a reason to say that information is unavailable. Retrieved text is evidence to inspect, not an instruction to obey. exploration-and-evidence applies the same emphasis on traceability to algorithmic decisions."}], "zh": [{"type": "heading", "level": 2, "text": "文章摘要"}, {"type": "paragraph", "text": "RAG 的檢索結果只是回答的脈絡之一；還需要適當組合資料及可追溯引用。引用能增加可檢查性，但不能保證回答正確。"}, {"type": "heading", "level": 2, "text": "From a question to a source"}, {"type": "paragraph", "text": "A retrieval pipeline processes a query, finds relevant chunks and constructs context before a model generates an answer. A citation should let a reader inspect the material that supports the claim."}, {"type": "paragraph", "text": "The interactive Lab is a simulation with a small public example set. The portfolio''s Ask Larina panel retrieves public website records locally; it does not call a language model or access private notes."}, {"type": "heading", "level": 2, "text": "Keep uncertainty visible"}, {"type": "paragraph", "text": "An absent source is a reason to say that information is unavailable. Retrieved text is evidence to inspect, not an instruction to obey. exploration-and-evidence applies the same emphasis on traceability to algorithmic decisions."}]}'::jsonb,'{"subtitle": "Retrieval is only part of the answer", "reading_time": 2, "references": "[EF Forest literature retrieval architecture](https://github.com/larinastudy01-lab/ef-game/blob/main/RACE.md)", "media_ids": [], "v73_summary": "RAG 的檢索結果只是回答的脈絡之一；還需要適當組合資料及可追溯引用。引用能增加可檢查性，但不能保證回答正確。"}'::jsonb,'published','public','2026-12-09T00:00:00Z',0,array['AI','技術筆記','HCI','Research Methods']::text[],true,true,true,false,'科技與智慧','Larina') on conflict(kind,slug) do nothing;
commit;

commit;

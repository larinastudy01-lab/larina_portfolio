-- Dedicated Larina Portfolio project only. Apply through `supabase db push`.
begin;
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
insert into public.taxonomy(kind,name) select 'category', unnest(array['研究筆記','技術開發','AI 與資料科學','HCI 與產品設計','學術經驗','教學觀察','跨域學習','生活紀錄','個人思考']) on conflict(kind,name) do nothing;
commit;

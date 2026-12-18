begin;
alter table public.home_sections drop constraint home_sections_id_check;
alter table public.home_sections add constraint home_sections_id_check
  check(id in ('announcements','hero','highlights','research','projects','publications','ideas','journal','milestones','interests','contact'));
alter table public.announcements add column summary jsonb not null default '{}';
alter table public.announcements add column image_url text not null default '';
alter table public.announcements add column highlight boolean not null default false;
commit;

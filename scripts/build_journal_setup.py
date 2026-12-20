"""Produce a paste-ready, transactional and repeatable setup for a NEW project."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build():
    parts = ["""-- Larina Portfolio V8.1: NEW dedicated Supabase project only.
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
"""]
    for path in sorted((ROOT / 'supabase/migrations').glob('*.sql')):
        sql = path.read_text(encoding='utf-8').strip()
        # Each original migration has one outer transaction. The bundle owns it.
        lines = sql.splitlines()
        sql = '\n'.join(line for line in lines if line.strip().lower() not in {'begin;', 'commit;'})
        parts.append(f"""
-- {path.name}
do $apply$
begin
 if not exists(select 1 from public.portfolio_schema_migrations where version='{path.stem}') then
  execute $migration_body${sql}$migration_body$;
  insert into public.portfolio_schema_migrations(version) values('{path.stem}');
 end if;
end $apply$;
""")
    parts.append('\n-- Idempotent seed: never overwrites an existing slug or article.\n')
    parts.append((ROOT / 'supabase/seeds/journal_v8.sql').read_text(encoding='utf-8'))
    parts.append('\ncommit;\n')
    return ''.join(parts)


if __name__ == '__main__':
    target = ROOT / 'supabase/journal_studio_setup.sql'
    target.write_text(build(), encoding='utf-8', newline='\n')
    print(f'Generated {target.relative_to(ROOT)} from existing migrations and V8 seed')

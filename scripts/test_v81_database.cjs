/* Execute the exact SQL Editor bundle in isolated PostgreSQL, never a cloud DB. */
const {PGlite}=require('../tmp/v2-vendor/node_modules/@electric-sql/pglite');
const {pgcrypto}=require('../tmp/v2-vendor/node_modules/@electric-sql/pglite/dist/contrib/pgcrypto.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const report={environment:'isolated PostgreSQL WASM; not hosted Supabase',checks:[]};let pg;
async function check(name,fn){await fn();report.checks.push({name,status:'PASS'});console.log('PASS',name);}
(async()=>{
 pg=new PGlite({extensions:{pgcrypto}});await pg.waitReady;
 await pg.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 grant usage on schema auth to anon,authenticated,service_role;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant all on storage.objects to anon,authenticated,service_role;`);
 const setup=fs.readFileSync('supabase/journal_studio_setup.sql','utf8');
 await check('Complete SQL Editor bundle executes atomically and seeds three articles',async()=>{await pg.exec(setup);assert.equal((await pg.query('select count(*)::int n from portfolio_schema_migrations')).rows[0].n,4);assert.equal((await pg.query("select count(*)::int n from content_items where kind='article'")).rows[0].n,3);const categories=(await pg.query("select name from taxonomy where kind='category'")).rows.map(r=>r.name);for(const name of ['科技與智慧','醫療與人','認知與學習','設計與互動','地方與社會','藝術與日常'])assert.ok(categories.includes(name));});
 await check('Repeating entire bundle preserves edited text, private state and unique slugs',async()=>{await pg.exec("update content_items set title='{\"zh\":\"Admin edited text\"}',status='draft',visibility='private' where slug='behavior-before-score'");await pg.exec(setup);const rows=(await pg.query("select title,status,visibility from content_items where slug='behavior-before-score'")).rows;assert.equal(rows.length,1);assert.equal(rows[0].title.zh,'Admin edited text');assert.equal(rows[0].status,'draft');assert.equal(rows[0].visibility,'private');});
 await check('Anonymous direct API role cannot read draft, revisions, working copies or setup ledger',async()=>{await pg.exec('set role anon');assert.equal((await pg.query("select slug from content_items where slug='behavior-before-score'")).rows.length,0);for(const table of ['article_revisions','journal_working_copies','portfolio_schema_migrations']){let denied=false;try{await pg.query('select * from '+table);}catch{denied=true;}assert.ok(denied,table);}await pg.exec('reset role');});
 await check('Private storage bucket and RLS exist after repeated bundle',async()=>{assert.equal((await pg.query("select public from storage.buckets where id='journal-media'")).rows[0].public,false);const protectedTables=(await pg.query("select relname from pg_class where relname in ('content_items','admin_roles','journal_media','journal_working_copies','article_revisions','taxonomy','portfolio_schema_migrations') and relrowsecurity")).rows;assert.equal(protectedTables.length,7);});
 await pg.close();pg=new PGlite({extensions:{pgcrypto}});await pg.waitReady;
 await check('Existing unrelated schema is rejected without modifying existing data',async()=>{await pg.exec("create role anon;create role authenticated;create table content_items(marker text);insert into content_items values('keep-me')");let denied=false;try{await pg.exec(setup);}catch{denied=true;await pg.exec('rollback');}assert.ok(denied);assert.equal((await pg.query('select marker from content_items')).rows[0].marker,'keep-me');assert.equal((await pg.query("select to_regclass('public.portfolio_schema_migrations') as t")).rows[0].t,null);});
 await pg.close();pg=null;
 fs.mkdirSync('reports/v8.1',{recursive:true});fs.writeFileSync('reports/v8.1/database.json',JSON.stringify(report,null,2)+'\n');
})().catch(async e=>{console.error(e);if(pg)await pg.close();process.exitCode=1;});

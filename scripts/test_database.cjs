/* Execute the actual migration and RLS in isolated PostgreSQL WASM, never production. */
const {PGlite}=require('../tmp/v2-vendor/node_modules/@electric-sql/pglite');
const {pgcrypto}=require('../tmp/v2-vendor/node_modules/@electric-sql/pglite/dist/contrib/pgcrypto.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const results=[];let pg;
async function check(name,fn){await fn();results.push({name,status:'PASS'});console.log('PASS',name);}
(async()=>{
 pg=new PGlite({extensions:{pgcrypto}});await pg.waitReady;
 await pg.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 grant usage on schema auth to anon,authenticated,service_role;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant all on storage.objects to anon,authenticated,service_role;
 insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');`);
 await check('Actual migrations execute with PostgreSQL and pgcrypto',async()=>{for(const file of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await pg.exec(fs.readFileSync('supabase/migrations/'+file,'utf8'));});
 await check('Seed is idempotent and retains all 14 original projects',async()=>{const sql=fs.readFileSync('supabase/seeds/portfolio.sql','utf8');await pg.exec(sql);const before=(await pg.query('select count(*)::int n from public.content_items')).rows[0].n;await pg.exec(sql);assert.equal((await pg.query('select count(*)::int n from public.content_items')).rows[0].n,before);assert.equal((await pg.query("select count(*)::int n from public.content_items where kind='project'")).rows[0].n,14);});
 // Materialize only anonymous seed rows for the static migration rehearsal.
 await pg.exec('set role anon;');const snapshot={format:'larina-public-v2',content:(await pg.query('select * from public.content_items')).rows};
 for(const table of ['home_sections','profiles','site_settings','announcements'])snapshot[table]=(await pg.query('select * from public.'+table)).rows;
 fs.mkdirSync('tmp',{recursive:true});fs.writeFileSync('tmp/v2-seed-snapshot.json',JSON.stringify(snapshot));await pg.exec('reset role;');
 await pg.exec(`insert into public.admin_roles(user_id) values('11111111-1111-4111-8111-111111111111');
 insert into public.content_items(kind,slug,title,body,status,visibility,published_at) values
 ('article','test-public','{"en":"Public fixture"}','{"en":[{"type":"paragraph","text":"public-body"}]}','published','public',now()-interval '1 hour'),
 ('article','test-private','{"en":"Private fixture"}','{"en":[{"type":"paragraph","text":"private-body"}]}','published','private',now()-interval '1 hour'),
 ('article','test-unlisted','{"en":"Unlisted fixture"}','{"en":[{"type":"paragraph","text":"unlisted-body"}]}','published','unlisted',now()-interval '1 hour'),
 ('article','test-future','{"en":"Future fixture"}','{"en":[{"type":"paragraph","text":"future-body"}]}','scheduled','public',now()+interval '1 day'),
 ('article','test-due','{"en":"Due fixture"}','{}','scheduled','public',now()-interval '1 hour'),
 ('article','test-draft','{"en":"Draft fixture"}','{"en":[{"type":"paragraph","text":"draft-body"}]}','draft','public',null),
 ('article','test-locked','{"en":"Protected fixture"}','{"en":[{"type":"paragraph","text":"protected-body"}]}','draft','password_protected',null);
 insert into storage.objects(bucket_id,name) values('portfolio-private','secret.pdf');`);
 const role=async(name,id='')=>{await pg.exec(`reset role;select set_config('request.jwt.claim.sub','${id}',false);set role ${name};`);};
 await role('anon');
 await check('Anonymous direct API sees only due public records',async()=>{const slugs=(await pg.query("select slug from public.content_items where slug like 'test-%' order by slug")).rows.map(r=>r.slug);assert.deepEqual(slugs,['test-due','test-public']);});
 await check('Unlisted is link-readable, absent from anonymous listing',async()=>{const r=(await pg.query("select public.read_content('article','test-unlisted') item")).rows[0].item;assert.equal(r.slug,'test-unlisted');assert.match(JSON.stringify(r.body),/unlisted-body/);});
 await check('Private, future and draft bodies are unavailable through public RPC',async()=>{for(const slug of ['test-private','test-future','test-draft'])assert.equal((await pg.query('select public.read_content($1,$2) item',['article',slug])).rows[0].item,null);});
 await check('Anonymous cannot write or read private inbox, revisions, planning, audit or secrets',async()=>{for(const sql of ["insert into public.content_items(kind,slug) values('article','attack')",'select * from public.contact_messages','select * from public.email_logs','select * from public.article_revisions','select * from public.idea_private_details','select * from public.audit_logs','select * from private.article_secrets',"select public.unlock_content('test-locked','incorrect')","select public.consume_rate('x',1,60)"])await assert.rejects(()=>pg.exec(sql));});
 await check('Anonymous private storage object access is denied',async()=>assert.equal((await pg.query('select * from storage.objects')).rows.length,0));
 await role('authenticated','22222222-2222-4222-8222-222222222222');
 await check('Authenticated non-admin cannot escalate roles or write content',async()=>{assert.equal((await pg.query('select public.is_admin() ok')).rows[0].ok,false);await assert.rejects(()=>pg.exec("insert into public.admin_roles(user_id) values(auth.uid())"));await assert.rejects(()=>pg.exec("insert into public.content_items(kind,slug) values('article','nonadmin-write')"));assert.equal((await pg.query('select * from public.contact_messages')).rows.length,0);});
 await role('authenticated','11111111-1111-4111-8111-111111111111');
 const locked=(await pg.query("select id from public.content_items where slug='test-locked'")).rows[0].id;
 await check('Admin can edit; real revisions and audit rows are generated',async()=>{assert.equal((await pg.query('select public.is_admin() ok')).rows[0].ok,true);await pg.exec("update public.content_items set title='{}' where slug='test-private'");assert.ok((await pg.query('select * from public.article_revisions')).rows.length);assert.ok((await pg.query('select * from public.audit_logs')).rows.length);});
 await check('Protected publication requires a server-side hash',async()=>{await assert.rejects(()=>pg.query("update public.content_items set status='published',published_at=now() where id=$1",[locked]));await pg.query('select public.set_content_password($1,$2)',[locked,'a-safe-fixture-password']);await pg.query("update public.content_items set status='published',published_at=now()-interval '1 minute' where id=$1",[locked]);});
 await role('anon');
 await check('Protected RPC returns metadata without a body or hash',async()=>{const r=(await pg.query("select public.read_content('article','test-locked') item")).rows[0].item;assert.equal(r.locked,true);assert.equal(r.body,undefined);assert.doesNotMatch(JSON.stringify(r),/protected-body|password_hash/);});
 await role('service_role');
 await check('Wrong password fails; correct bcrypt password unlocks the body',async()=>{assert.equal((await pg.query('select public.unlock_content($1,$2) item',['test-locked','wrong'])).rows[0].item,null);const r=(await pg.query('select public.unlock_content($1,$2) item',['test-locked','a-safe-fixture-password'])).rows[0].item;assert.match(JSON.stringify(r.body),/protected-body/);});
 await check('Atomic server rate limit rejects attempts after the limit',async()=>{for(let i=0;i<6;i++){const r=(await pg.query('select public.consume_rate($1,5,900) ok',['fixture-limit'])).rows[0].ok;assert.equal(r,i<5);}});
 await pg.exec('reset role;');
 await check('Password storage contains a bcrypt hash and no plaintext',async()=>{const row=(await pg.query('select password_hash from private.article_secrets')).rows[0];assert.match(row.password_hash,/^\$2/);assert.notEqual(row.password_hash,'a-safe-fixture-password');});
 await role('authenticated','11111111-1111-4111-8111-111111111111');
 await check('Enforced MFA rejects first-factor tokens and permits verified aal2',async()=>{
   await pg.exec(`select set_config('request.jwt.claims','{}',false)`);await assert.rejects(()=>pg.query('select public.set_admin_mfa(true)'));
   await pg.exec(`select set_config('request.jwt.claims','{"aal":"aal1"}',false)`);
   await assert.rejects(()=>pg.query('select public.set_admin_mfa(true)'));
   await pg.exec(`select set_config('request.jwt.claims','{"aal":"aal2"}',false)`);await pg.query('select public.set_admin_mfa(true)');
   await pg.exec(`select set_config('request.jwt.claims','{"aal":"aal1"}',false)`);assert.equal((await pg.query('select public.is_admin() ok')).rows[0].ok,false);
   await pg.exec(`select set_config('request.jwt.claims','{"aal":"aal2"}',false)`);assert.equal((await pg.query('select public.is_admin() ok')).rows[0].ok,true);
 });
 fs.writeFileSync('reports/v2-database.json',JSON.stringify({engine:'PGlite PostgreSQL + pgcrypto; isolated auth/storage schema fixtures',cloudVerified:false,results},null,2));await pg.close();
})().catch(async e=>{console.error(e.message);await pg?.close();process.exitCode=1;});

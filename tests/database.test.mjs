import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
test('schema reruns and demo import executes twice without duplicate records',async()=>{
 const db=new PGlite();
 try {
 await db.exec(`
 create schema auth; create schema storage;
 create role authenticated; create role anon;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
 create table storage.buckets(id text primary key,name text,public boolean);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,owner uuid);
 `);
 const schema=readFileSync(new URL('../backend/supabase/schema.sql',import.meta.url),'utf8');
 await db.exec(schema);await db.exec(schema);
 await db.exec("insert into auth.users(id,email) values ('11111111-1111-1111-1111-111111111111','test@example.invalid')");
 const profile=await db.query('select role from public.users');
 assert.equal(profile.rows[0].role,'admin');
 const seed=readFileSync(new URL('../backend/supabase/seeds/properties.sql',import.meta.url),'utf8');
 await db.exec(seed);
 const first=await db.query('select count(*)::int as n from public.properties');
 assert.ok(first.rows[0].n>0);
 await db.exec(seed);
 const second=await db.query('select count(*)::int as n from public.properties');
 assert.equal(second.rows[0].n,first.rows[0].n);
 console.log('Validated '+first.rows[0].n+' seed properties.');
 }finally{await db.close();}
});

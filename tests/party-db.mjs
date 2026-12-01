import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

export const parentId = '9016fc50-9b23-4ab6-9319-51d2674afb26';
export const guestId = 'dd620ce5-329a-46bb-99e2-719ebcbb9c47';

export async function testDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as 'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
    grant usage on schema auth to authenticated;
    insert into auth.users values ('${parentId}'), ('${guestId}');
  `);
  await db.exec(await readFile(new URL('../supabase/migrations/202611300001_party.sql', import.meta.url), 'utf8'));
  await db.query('insert into public.party_hosts values ($1)', [parentId]);
  return db;
}

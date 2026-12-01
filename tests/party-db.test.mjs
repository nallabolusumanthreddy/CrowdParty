import test from 'node:test';
import assert from 'node:assert/strict';
import { parentId, guestId, testDatabase } from './party-db.mjs';

test('migration protects tables and serializes party and team state', async () => {
  const db = await testDatabase();
  try {
    await db.exec('set role anon');
    for (const sql of [
      'select * from public.party_teams',
      'update public.party_teams set stage = 5',
      "update public.party_session set status = 'reveal'",
      'select public.party_snapshot(null)',
      "select public.party_join('token', 'Unauthorized', 'pink')",
      "select public.party_progress('token', 1, 0, false)",
      "select public.party_control(null, 'start')",
    ]) await assert.rejects(db.exec(sql), { code: '42501' });

    await db.exec('set role authenticated');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [guestId]);
    assert.deepEqual((await db.query('select user_id from public.party_hosts')).rows, []);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [parentId]);
    assert.deepEqual((await db.query('select user_id from public.party_hosts')).rows, [{ user_id: parentId }]);
    await assert.rejects(db.query('insert into public.party_hosts values ($1)', [guestId]), { code: '42501' });
    await assert.rejects(db.query("select public.party_control($1, 'reveal')", [parentId]), { code: '42501' });
    await db.exec('set role service_role');
    await assert.rejects(db.query("select public.party_control($1, 'start')", [guestId]), { code: '42501' });

    async function view(token) {
      return (await db.query('select public.party_snapshot($1) as data', [token])).rows[0].data;
    }
    await db.exec("select public.party_join('one', 'Pink Detectives', 'pink'), public.party_join('two', 'Blue Detectives', 'blue')");
    await assert.rejects(db.exec("select public.party_join('three', 'pink detectives', 'blue')"), { code: '23505' });
    await assert.rejects(db.exec("select public.party_progress('one', 1, 0, false)"), { code: 'P0001' });
    const control = action => db.query('select public.party_control($1, $2)', [parentId, action]);
    await control('start');
    await assert.rejects(db.exec("select public.party_progress('one', 1, 0, true)"), { code: 'P0001' });
    await db.exec("select public.party_progress('one', 1, 0, false)");
    await assert.rejects(db.exec("select public.party_progress('one', 1, 0, false)"), { code: 'P0001' });
    assert.equal((await view('one')).team.question, 1);
    assert.equal((await view('two')).team.question, 0);
    assert.equal((await view('unknown')).team, null);
    assert.deepEqual(Object.keys((await view('one')).teams[0]).sort(), ['id', 'name', 'side', 'stage']);
    await control('pause');
    const remaining = (await view(null)).party.remaining_ms;
    assert.equal((await view(null)).party.deadline, null);
    await assert.rejects(db.exec("select public.party_progress('one', 1, 1, false)"), { code: 'P0001' });
    await control('start');
    assert.ok(Date.parse((await view(null)).party.deadline) - Date.now() <= remaining + 20);
    await control('reveal');
    const first = await view('one');
    const second = await view('two');
    assert.equal(first.party.reveal_at, second.party.reveal_at);
    assert.ok(Date.parse(first.party.reveal_at) - Date.parse(first.serverNow) > 4800);
    assert.ok(!JSON.stringify(first).includes('gender'));
    await assert.rejects(control('reveal'), { code: 'P0001' });
    await control('reset');
    assert.deepEqual((await view('one')).teams, []);
    assert.equal((await view('one')).party.round, 2);
    await db.exec("select public.party_join('one', 'New Team', 'pink')");
    await control('start');
    await assert.rejects(db.exec("select public.party_progress('one', 1, 0, false)"), { code: 'P0001' });
  } finally {
    await db.close();
  }
});

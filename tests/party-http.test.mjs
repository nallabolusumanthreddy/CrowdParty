import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { guestId, parentId, testDatabase } from './party-db.mjs';

const fixtureGender = 'girl';
const secretKey = 'sb_secret_integration_test';
const password = 'test-password';
let db, upstream, next, origin;
let output = '';

const users = Object.fromEntries([parentId, guestId].map((id, index) => [id, {
  id, aud: 'authenticated', role: 'authenticated', email: index ? 'guest@example.test' : 'parent@example.test',
  app_metadata: { provider: 'email' }, user_metadata: {}, created_at: new Date().toISOString(),
}]));
const tokens = Object.fromEntries(Object.values(users).map(user => {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + 3600,
  })}.dGVzdA`;
  return [token, user];
}));
const args = {
  party_snapshot: ['p_token'], party_join: ['p_token', 'p_name', 'p_side'],
  party_progress: ['p_token', 'p_round', 'p_revision', 'p_study'], party_control: ['p_user', 'p_action'],
};

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise(resolve => server.close(resolve));
}

async function upstreamRequest(request, response) {
  const url = new URL(request.url, 'http://127.0.0.1');
  function send(status, data) {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(data));
  }
  try {
    if (url.pathname === '/auth/v1/token') {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = JSON.parse(Buffer.concat(chunks).toString());
      const entry = Object.entries(tokens).find(([, user]) => user.email === body.email);
      if (!entry || body.password !== password) return send(400, { message: 'Invalid credentials' });
      const [access_token, user] = entry;
      return send(200, { user, access_token, refresh_token: user.id, expires_in: 3600, token_type: 'bearer' });
    }
    if (url.pathname === '/auth/v1/user' || url.pathname === '/auth/v1/logout') {
      const token = request.headers.authorization?.replace('Bearer ', '');
      if (!tokens[token]) return send(401, { message: 'Invalid token' });
      return send(200, url.pathname.endsWith('/user') ? tokens[token] : {});
    }
    if (request.headers.apikey !== secretKey) return send(401, { message: 'Service key required' });
    if (url.pathname === '/rest/v1/party_hosts') {
      const id = url.searchParams.get('user_id').slice(3);
      return send(200, (await db.query('select user_id from public.party_hosts where user_id = $1', [id])).rows);
    }
    const name = url.pathname.split('/').at(-1);
    if (!Object.hasOwn(args, name)) return send(404, { message: 'Unknown endpoint' });
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString());
    const values = args[name].map(key => body[key]);
    const parameters = values.map((_, index) => `$${index + 1}`).join(',');
    const result = await db.query(`select public.${name}(${parameters}) as data`, values);
    return send(200, name === 'party_snapshot' ? result.rows[0].data : null);
  } catch (error) {
    return send(error.code === '42501' ? 403 : error.code === '23505' ? 409 : 400, {
      code: error.code, message: error.message,
    });
  }
}

before(async () => {
  db = await testDatabase();
  upstream = createServer((request, response) => void upstreamRequest(request, response));
  const upstreamPort = await listen(upstream);
  const reservation = createServer();
  const appPort = await listen(reservation);
  await close(reservation);
  origin = `http://127.0.0.1:${appPort}`;
  next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(appPort)], {
    env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${upstreamPort}`,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_integration_test',
      SUPABASE_SECRET_KEY: secretKey, BABY_GENDER: fixtureGender, PARTY_PUBLIC_URL: origin },
  });
  next.stdout.on('data', data => { output += data; });
  next.stderr.on('data', data => { output += data; });
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(`${origin}/api/party`);
      if (response.ok) return;
      if (response.status === 503) break;
    } catch { /* Wait for Next to bind. */ }
    if (next.exitCode !== null) break;
    await delay(100);
  }
  throw new Error(`The built Next.js server did not start against the test service:\n${output.slice(-4000)}`);
});

after(async () => {
  if (next && next.exitCode === null && next.signalCode === null) next.kill();
  if (upstream) {
    upstream.closeAllConnections();
    await close(upstream);
  }
  await db?.close();
});

function browser() {
  const cookies = new Map();
  return {
    async call(body, status = 200, from = origin) {
      const headers = { cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; ') };
      const response = await fetch(`${origin}/api/party`, body ? {
        method: 'POST', headers: { ...headers, origin: from, 'content-type': 'application/json' }, body: JSON.stringify(body),
      } : { headers });
      for (const cookie of response.headers.getSetCookie()) {
        assert.match(cookie, /HttpOnly/i);
        const entry = cookie.split(';')[0];
        const separator = entry.indexOf('=');
        if (/Max-Age=0(?:;|$)/i.test(cookie)) cookies.delete(entry.slice(0, separator));
        else cookies.set(entry.slice(0, separator), entry.slice(separator + 1));
      }
      const data = await response.json();
      assert.equal(response.status, status, JSON.stringify(data));
      assert.match(response.headers.get('cache-control'), /no-store/);
      return data;
    },
  };
}

test('Next.js API protects team progress and synchronizes the host-controlled reveal', async () => {
  const pink = browser(), blue = browser(), tv = browser(), parent = browser(), ordinaryAccount = browser();
  const noGender = state => assert.equal(Object.hasOwn(state, 'gender'), false);
  noGender(await tv.call());
  for (const action of ['start', 'pause', 'reset', 'reveal']) await tv.call({ action }, 401);
  await parent.call({ action: 'signin', email: 'parent@example.test', password: 'wrong' }, 401);
  await ordinaryAccount.call({ action: 'signin', email: 'guest@example.test', password }, 403);
  await ordinaryAccount.call({ action: 'reveal' }, 401);
  await parent.call({ action: 'signin', email: 'parent@example.test', password });
  await parent.call({ action: 'host' });
  await parent.call({ action: 'start' }, 403, 'https://unrelated.example');
  const a = await pink.call({ action: 'join', name: 'Pink Team', side: 'pink' });
  const b = await blue.call({ action: 'join', name: 'Blue Team', side: 'blue' });
  const lobby = await tv.call();
  assert.equal(lobby.team, null);
  assert.deepEqual(lobby.teams.map(team => team.side).sort(), ['blue', 'pink']);
  assert.equal((await pink.call({ action: 'join', name: 'Replacement', side: 'blue' })).team.id, a.team.id);
  await pink.call({ action: 'answer', answer: 'baby bottle', round: a.party.round, revision: 0 }, 409);
  await parent.call({ action: 'start' });
  await tv.call({ action: 'answer', answer: 'baby bottle', teamId: a.team.id }, 401);
  await pink.call({ action: 'study', round: a.party.round, revision: 0 }, 409);
  await pink.call({ action: 'answer', answer: '4729', stage: 4, round: a.party.round, revision: 99 }, 409);
  assert.equal((await pink.call({ action: 'answer', answer: '4729', stage: 4, round: a.party.round, revision: 0 })).correct, false);
  let state = a;
  async function submit(answer) {
    state = await pink.call({ action: 'answer', answer, teamId: b.team.id, round: state.party.round, revision: state.team.revision });
    assert.equal(state.correct, true);
  }
  await submit('A baby bottle');
  assert.equal((await blue.call()).team.question, 0);
  assert.equal((await pink.call()).team.question, 1);
  await parent.call({ action: 'pause' });
  const paused = await tv.call();
  await pink.call({ action: 'answer', answer: 'rubber duck', round: state.party.round, revision: state.team.revision }, 409);
  assert.equal((await tv.call()).party.remaining_ms, paused.party.remaining_ms);
  await parent.call({ action: 'start' });
  for (const answer of ['rubber duck', 'teddy bear', 'car seat', 'diaper', 'crib', 'onesie', 'rattle', 'stroller', 'bib', 'pacifier', 'blanket']) {
    await submit(answer);
  }
  assert.equal(state.team.stage, 3);
  assert.equal((await pink.call({ action: 'answer', answer: 'Bottle', round: state.party.round, revision: state.team.revision })).correct, false);
  state = await pink.call({ action: 'study', round: state.party.round, revision: state.team.revision });
  assert.equal(state.puzzle.pictures.length, 6);
  assert.equal((await pink.call({ action: 'answer', answer: 'Bottle', round: state.party.round, revision: state.team.revision })).correct, false);
  await parent.call({ action: 'pause' });
  assert.equal((await pink.call()).puzzle.pictures.length, 6);
  await parent.call({ action: 'start' });
  await delay(15050);
  assert.equal((await pink.call()).puzzle.options.length, 6);
  for (const answer of ['Bottle', 'Moon', 'Star', '4729']) await submit(answer);
  assert.equal(state.team.stage, 5);
  noGender(state);
  const leaderboard = await tv.call();
  assert.deepEqual(leaderboard.teams.map(team => team.stage), [5, 0]);
  assert.equal(leaderboard.puzzle, null);

  const qr = await fetch(`${origin}/api/guest-qr`);
  assert.equal(qr.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await qr.arrayBuffer()).subarray(1, 4).toString(), 'PNG');
  noGender(await parent.call({ action: 'reveal' }));
  const screens = await Promise.all([tv.call(), pink.call(), blue.call()]);
  for (const screen of screens) {
    noGender(screen);
    assert.equal(screen.party.reveal_at, screens[0].party.reveal_at);
    assert.ok(Date.parse(screen.party.reveal_at) - Date.parse(screen.serverNow) > 4600);
  }
  await delay(Date.parse(screens[0].party.reveal_at) - Date.now() + 100);
  for (const screen of await Promise.all([tv.call(), pink.call(), blue.call()])) assert.equal(screen.gender, fixtureGender);
  await parent.call({ action: 'reset' });
  const reset = await pink.call();
  noGender(reset);
  assert.equal(reset.team, null);
  assert.equal(reset.party.status, 'waiting');
  await parent.call({ action: 'signout' });
  await parent.call({ action: 'reveal' }, 401);
});

import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import type { SetAllCookies } from '@supabase/ssr';
import { authClient, correctAnswer, database, publicView, readTeamToken, requestOrigin, revealGender, snapshot, TEAM_COOKIE, tokenHash } from '../../../lib/party-server';
import { remainingTime } from '../../../lib/party';

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function failure(error: string, status: number) {
  return reply({ error }, status);
}

export async function GET(request: NextRequest) {
  try {
    return reply(publicView(await snapshot(database(), readTeamToken(request))));
  } catch (error) {
    console.error('Party read failed', error);
    return failure('The party connection is unavailable.', 503);
  }
}

async function host(request: NextRequest, body: Record<string, unknown>) {
  const cookies: Parameters<SetAllCookies>[0] = [];
  const auth = authClient(request, updated => { cookies.push(...updated); });
  function send(data: unknown, status = 200) {
    const response = reply(data, status);
    for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
    return response;
  }

  if (body.action === 'signin') {
    if (typeof body.email !== 'string' || body.email.length > 254 ||
      typeof body.password !== 'string' || body.password.length > 1024) {
      return send({ error: 'Enter your parent email and password.' }, 400);
    }
    const { error } = await auth.auth.signInWithPassword({ email: body.email.trim(), password: body.password });
    if (error) return send({ error: 'Parent sign-in failed.' }, error.status === 429 ? 429 : 401);
  }
  if (body.action === 'signout') {
    const { error } = await auth.auth.signOut({ scope: 'local' });
    if (error) return send({ error: 'Could not sign out. Try again.' }, 503);
    return send({ authorized: false });
  }

  const { data: { user }, error: authError } = await auth.auth.getUser();
  if (authError || !user) return send({ error: 'Parent sign-in required.' }, 401);
  const db = database();
  const { data: allowed, error: allowError } = await db.from('party_hosts').select('user_id').eq('user_id', user.id).maybeSingle();
  if (allowError) throw allowError;
  if (!allowed) {
    if (body.action === 'signin') await auth.auth.signOut({ scope: 'local' });
    return send({ error: 'This account is not authorized to host the party.' }, 403);
  }
  if (body.action === 'signin' || body.action === 'host') return send({ authorized: true });
  if (body.action === 'reveal' && !revealGender()) {
    return send({ error: 'Set BABY_GENDER on the server before starting the reveal.' }, 409);
  }
  const { error } = await db.rpc('party_control', { p_user: user.id, p_action: body.action });
  if (error?.code === '42501') return send({ error: 'Host access required.' }, 403);
  if (error?.code === 'P0001') return send({ error: 'This control is unavailable in the current state.' }, 409);
  if (error) throw error;
  return send({ authorized: true });
}

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== requestOrigin(request)) return failure('Request origin rejected.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return failure('JSON required.', 415);
  const raw = await request.text();
  if (raw.length > 4096) return failure('Request is too large.', 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error();
  } catch {
    return failure('Invalid request.', 400);
  }
  const { action } = body;
  try {
    if (['host', 'signin', 'signout', 'start', 'pause', 'reset', 'reveal'].some(value => value === action)) {
      return await host(request, body);
    }
    if (action !== 'join' && action !== 'answer' && action !== 'study') return failure('Unknown action.', 400);
    const db = database();
    const token = readTeamToken(request);
    const state = await snapshot(db, token);
    if (action === 'join') {
      if (state.team) return reply(publicView(state));
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const side = body.side;
      if (!name || [...name].length > 40 || /[\u0000-\u001f\u007f]/.test(name) || (side !== 'pink' && side !== 'blue')) {
        return failure('Enter a team name and choose Team Pink or Team Blue.', 400);
      }
      const nextToken = token ?? randomBytes(32).toString('hex');
      const { error } = await db.rpc('party_join', { p_token: tokenHash(nextToken), p_name: name, p_side: side });
      if (error?.code === '23505') return failure('That team name is already taken.', 409);
      if (error?.code === 'P0001') return failure('Registration is closed.', 409);
      if (error) throw error;
      const response = reply(publicView(await snapshot(db, nextToken)));
      response.cookies.set(TEAM_COOKIE, nextToken, {
        httpOnly: true, sameSite: 'strict', secure: request.nextUrl.protocol === 'https:', path: '/', maxAge: 604800,
      });
      return response;
    }
    if (!token || !state.team) return failure('Join the current party first.', 401);
    if (body.round !== state.party.round || body.revision !== state.team.revision) {
      return failure('The puzzle changed. Try again with the current clue.', 409);
    }
    const remaining = remainingTime(state.party, Date.parse(state.serverNow));
    if (state.party.status !== 'running' || !remaining || state.team.stage >= 5) {
      return failure('The game is not accepting answers right now.', 409);
    }
    if (action === 'answer') {
      if (typeof body.answer !== 'string' || !body.answer.trim() || body.answer.length > 60) {
        return failure('Enter an answer first.', 400);
      }
      if (!correctAnswer(state.team, body.answer, remaining)) {
        return reply({ ...publicView(state), correct: false });
      }
    }
    const { error } = await db.rpc('party_progress', {
      p_token: tokenHash(token), p_round: state.party.round, p_revision: state.team.revision, p_study: action === 'study',
    });
    if (error?.code === 'P0001') return failure('The game changed. Try again with the current clue.', 409);
    if (error) throw error;
    return reply({ ...publicView(await snapshot(db, token)), correct: true });
  } catch (error) {
    console.error('Party action failed', error);
    return failure('The party connection is unavailable.', 503);
  }
}

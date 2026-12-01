import 'server-only';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createServerClient, type SetAllCookies } from '@supabase/ssr';
import type { NextRequest } from 'next/server';
import { matchesAnswer, DIGITS, MEMORY_QUESTIONS, PICTURES, QUESTION_SETS, TITLES } from './game';
import { remainingTime, type PartySnapshot, type PartyView, type Team } from './party';

export const TEAM_COOKIE = 'baby-mystery-team';

export function requestOrigin(request: NextRequest) {
  const host = request.headers.get('host') ?? request.nextUrl.host;
  return `${request.nextUrl.protocol}//${host}`;
}

export function database() {
  // Read project settings at runtime so a build can be reused with another project.
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (!url || !key) throw new Error('Supabase database credentials are missing');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function authClient(request: NextRequest, write: SetAllCookies) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  if (!url || !key) throw new Error('Supabase Auth credentials are missing');
  const cookies = new Map(request.cookies.getAll().map(({ name, value }) => [name, value]));
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: 'strict', secure: request.nextUrl.protocol === 'https:', path: '/' },
    cookies: {
      getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
      setAll: (updated, headers) => {
        for (const { name, value, options } of updated) {
          if (options.maxAge === 0) cookies.delete(name);
          else cookies.set(name, value);
        }
        return write(updated, headers);
      },
    },
  });
}

export function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function readTeamToken(request: NextRequest) {
  const token = request.cookies.get(TEAM_COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export async function snapshot(db: ReturnType<typeof database>, token: string | null): Promise<PartySnapshot> {
  const { data, error } = await db.rpc('party_snapshot', { p_token: token ? tokenHash(token) : null });
  if (error || !data) throw new Error('Party snapshot unavailable', { cause: error });
  return data;
}

export function revealGender() {
  const value = process.env.BABY_GENDER?.trim().toLowerCase();
  return value === 'boy' || value === 'girl' ? value : undefined;
}

export function publicView(state: PartySnapshot): PartyView {
  const { party, team } = state;
  const view: PartyView = { ...state, puzzle: null };
  const now = Date.parse(state.serverNow);
  if (party.status === 'reveal' && party.reveal_at && now >= Date.parse(party.reveal_at)) {
    const gender = revealGender();
    if (gender) view.gender = gender;
  }
  if (!team) return view;
  const { stage, question } = team;
  view.puzzle = { title: TITLES[stage] ?? 'Mystery Solved!', digits: DIGITS.slice(0, stage) };
  if (stage < 3) {
    const clue = QUESTION_SETS[stage][question];
    Object.assign(view.puzzle, { prompt: clue.prompt, hint: clue.hint, count: QUESTION_SETS[stage].length });
  }
  if (stage === 3 && team.memory_until !== null) {
    if (team.memory_until < remainingTime(party, now)) view.puzzle.pictures = PICTURES;
    else Object.assign(view.puzzle, {
      prompt: MEMORY_QUESTIONS[question].prompt, count: MEMORY_QUESTIONS.length,
      options: [...PICTURES].sort((left, right) => left.label.localeCompare(right.label)),
    });
  }
  return view;
}

export function correctAnswer(team: Team, answer: string, remaining: number) {
  return matchesAnswer(team.stage, team.question, answer, team.memory_until !== null && remaining <= team.memory_until);
}

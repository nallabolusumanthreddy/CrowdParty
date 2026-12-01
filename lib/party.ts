export type Side = 'pink' | 'blue';

export type Standing = { id: string; name: string; side: Side; stage: number };
export type Team = Standing & { question: number; memory_until: number | null; revision: number };
export type Picture = { icon: string; label: string };
export type Puzzle = {
  title: string;
  digits: string[];
  count?: number;
  prompt?: string;
  hint?: string;
  pictures?: Picture[];
  options?: Picture[];
};

export type PartySnapshot = {
  party: { round: number; status: 'waiting' | 'running' | 'paused' | 'reveal'; remaining_ms: number;
    deadline: string | null; reveal_at: string | null };
  serverNow: string;
  teams: Standing[];
  team: Team | null;
};

export type PartyView = PartySnapshot & { puzzle: Puzzle | null; gender?: 'boy' | 'girl' };

export function remainingTime(party: PartySnapshot['party'], now: number) {
  return party.deadline ? Math.max(0, Date.parse(party.deadline) - now) : party.remaining_ms;
}

export function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
}

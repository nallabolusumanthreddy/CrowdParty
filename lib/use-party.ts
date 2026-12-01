'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PartyView } from './party';

export async function partyAction<T = PartyView>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/party', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export function useParty() {
  const [view, setView] = useState<PartyView | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  const clock = useRef({ server: 0, received: 0 });
  const accept = useCallback((next: PartyView, travel = 0) => {
    const server = Date.parse(next.serverNow);
    if (server < clock.current.server) return;
    clock.current = { server, received: performance.now() - travel / 2 };
    setNow(server + travel / 2);
    setView(next);
    setError('');
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let nextPoll: ReturnType<typeof setTimeout>;
    async function refresh() {
      const start = performance.now();
      let pollDelay = 750;
      try {
        const response = await fetch('/api/party', { cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (!controller.signal.aborted) {
          accept(data, performance.now() - start);
          if (data.party.status === 'reveal' && !data.gender) {
            const countdown = Date.parse(data.party.reveal_at) - Date.parse(data.serverNow);
            pollDelay = countdown > 0 ? Math.min(750, Math.max(50, countdown - (performance.now() - start))) : 750;
          }
        }
      } catch {
        if (!controller.signal.aborted) setError('Could not reach the party. Reconnecting…');
      } finally {
        if (!controller.signal.aborted) nextPoll = setTimeout(refresh, pollDelay);
      }
    }
    void refresh();
    const timer = setInterval(() => {
      if (clock.current.server) setNow(clock.current.server + performance.now() - clock.current.received);
    }, 125);
    return () => {
      controller.abort();
      clearTimeout(nextPoll);
      clearInterval(timer);
    };
  }, [accept]);
  return { view, now, error, accept };
}

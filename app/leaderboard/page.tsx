'use client';

import { Trophy } from 'lucide-react';
import { useParty } from '../../lib/use-party';
import { PartyStatus, Predictions, Standings } from '../party-widgets';

export default function LeaderboardPage() {
  const { view, now, error } = useParty();
  return <section className="panel game-panel">
    <div className="eyebrow"><Trophy size={17} /> Live standings</div>
    <h1>Leaderboard</h1>
    {view && <><PartyStatus view={view} now={now} /><Predictions teams={view.teams} /><Standings teams={view.teams} /></>}
    {(!view || error) && <p role="status">{error || 'Loading standings…'}</p>}
  </section>;
}

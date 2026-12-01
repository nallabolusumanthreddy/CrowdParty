'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Play, Users } from 'lucide-react';
import type { Side } from '../lib/party';
import { partyAction, useParty } from '../lib/use-party';

export default function TeamForm() {
  const [name, setName] = useState('');
  const [side, setSide] = useState<Side>('pink');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { view, now, error: connectionError } = useParty();
  const saved = view?.team;
  const closed = view?.party.status === 'reveal' ||
    (view?.party.deadline && Date.parse(view.party.deadline) <= now);

  return <section className="panel join" aria-labelledby="join-title">
    <div className="join-heading"><span className="tile"><Users size={22} /></span><div><h2 id="join-title">Join the mystery</h2><p>Pick a team name and choose your side.</p></div></div>
    {connectionError && <p role="status">{connectionError}</p>}
    {saved ? <div className="resume"><span>Registered as <strong>{saved.name}</strong></span><button type="button" onClick={() => router.push('/play')}>Open your game</button></div>
    : closed ? <p>Registration for this round has closed.</p>
    : <form onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      setBusy(true);
      setError('');
      try {
        await partyAction({ action: 'join', name, side });
        router.push('/play');
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Could not register your team.');
      } finally {
        setBusy(false);
      }
    }}>
      <label className="field-label" htmlFor="team-name">Team name</label>
      <input id="team-name" value={name} maxLength={40} onChange={event => setName(event.target.value)} placeholder="e.g. The Tiny Detectives" required />
      <fieldset><legend className="field-label">Choose a side</legend>
        <div className="choices">{(['pink', 'blue'] as const).map(value => <label key={value} className={`choice ${value}`}>
          <input type="radio" name="side" value={value} checked={side === value} onChange={() => setSide(value)} />
          <Heart size={19} fill="currentColor" /> Team {value === 'pink' ? 'Pink' : 'Blue'}
        </label>)}</div>
      </fieldset>
      {error && <p className="feedback" role="alert">{error}</p>}
      <button className="primary full" disabled={!view || !!connectionError || busy}><Play size={17} fill="currentColor" /> Join the Mystery</button>
    </form>}
  </section>;
}

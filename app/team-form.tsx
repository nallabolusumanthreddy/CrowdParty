'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Play, Users } from 'lucide-react';
import { newGame, readGame, SAVE_KEY, type Game, type Side } from '../lib/game';

export default function TeamForm() {
  const [name, setName] = useState('');
  const [side, setSide] = useState<Side>('pink');
  const [saved, setSaved] = useState<Game | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    try { setSaved(readGame(localStorage.getItem(SAVE_KEY))); }
    catch { setError('Enable browser storage to save your game.'); }
    setReady(true);
  }, []);

  return <section className="panel join" aria-labelledby="join-title">
    <div className="join-heading"><span className="tile"><Users size={22} /></span><div><h2 id="join-title">Join the mystery</h2><p>Pick a team name and choose your side.</p></div></div>
    {saved && <div className="resume"><span>Saved game for <strong>{saved.name}</strong></span><button type="button" onClick={() => router.push('/play')}>Open saved game</button></div>}
    <form onSubmit={event => {
      event.preventDefault();
      if (!name.trim()) { setError('Enter a team name to get started.'); return; }
      if (saved && !saved.solvedAt && saved.deadline > Date.now() && !window.confirm('Replace your saved game and start a new round?')) return;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(newGame(name, side, Date.now()))); }
      catch { setError('Enable browser storage to start the game.'); return; }
      router.push('/play');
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
      <button className="primary full" disabled={!ready}><Play size={17} fill="currentColor" /> Start the Mystery</button>
    </form>
  </section>;
}

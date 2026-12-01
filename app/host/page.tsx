'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { partyAction, useParty } from '../../lib/use-party';
import { PartyStatus, Predictions, Reveal, Standings } from '../party-widgets';

export default function HostPage() {
  const [access, setAccess] = useState<'checking' | 'signedout' | 'authorized'>('checking');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    partyAction({ action: 'host' }).then(() => {
      if (active) setAccess('authorized');
    }, () => {
      if (active) setAccess('signedout');
    });
    return () => { active = false; };
  }, []);

  if (access === 'authorized') return <Dashboard onSignOut={() => setAccess('signedout')} />;
  return <section className="panel game-panel">
    <h1>Parent sign-in</h1>
    {access === 'checking' ? <p role="status">Checking your session…</p> : <form onSubmit={async event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      setBusy(true);
      setMessage('');
      try {
        await partyAction({ action: 'signin', email: fields.get('email'), password: fields.get('password') });
        setAccess('authorized');
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Could not sign in.');
      } finally {
        setBusy(false);
      }
    }}>
      <label className="field-label" htmlFor="email">Email</label>
      <input id="email" name="email" type="email" maxLength={254} autoComplete="username" required />
      <label className="field-label" htmlFor="password">Password</label>
      <input id="password" name="password" type="password" maxLength={1024} autoComplete="current-password" required />
      <button className="primary" disabled={busy}>Sign in</button>
      {message && <p className="feedback" role="alert">{message}</p>}
    </form>}
  </section>;
}

function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const { view, now, error } = useParty();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const status = view?.party.status;
  const expired = view?.party.deadline && Date.parse(view.party.deadline) <= now;

  async function control(action: string) {
    setBusy(true);
    setMessage('');
    try {
      await partyAction({ action });
      if (action === 'signout') onSignOut();
      else setMessage('Party updated.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The control failed.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel game-panel">
    <h1>Parent dashboard</h1>
    <div className="actions"><Link href="/display" className="secondary">Open TV display</Link>
      <button className="secondary" disabled={busy} onClick={() => void control('signout')}>Sign out</button></div>
    {view && <>
      <PartyStatus view={view} now={now} />
      <div className="actions" aria-label="Party controls">
        {(status === 'waiting' || status === 'paused') && <button className="primary" disabled={busy || !!error}
          onClick={() => void control('start')}>{status === 'paused' ? 'Resume game' : 'Start game'}</button>}
        {status === 'running' && !expired && <button className="secondary" disabled={busy || !!error}
          onClick={() => void control('pause')}>Pause game</button>}
        <button className="secondary" disabled={busy || !!error} onClick={() => {
          if (window.confirm('Reset the party and remove all registered teams and scores?')) void control('reset');
        }}>Reset party</button>
        {status !== 'reveal' && <button className="primary" disabled={busy || !!error} onClick={() => {
          if (window.confirm('Start the five-second reveal countdown on every screen?')) void control('reveal');
        }}>Start reveal</button>}
      </div>
      {status === 'reveal' && <Reveal view={view} now={now} />}
      <Predictions teams={view.teams} /><Standings teams={view.teams} />
    </>}
    {error && <p role="status">{error}</p>}
    {message && <p role="status" className="feedback">{message}</p>}
  </section>;
}

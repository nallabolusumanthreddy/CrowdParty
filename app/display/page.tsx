'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { useParty } from '../../lib/use-party';
import { PartyStatus, Predictions, Reveal } from '../party-widgets';

export default function DisplayPage() {
  const { view, now, error } = useParty();
  return <section className="panel game-panel centered display">
    {view?.party.status === 'reveal' ? <Reveal view={view} now={now} /> : <>
      <div className="eyebrow"><Sparkles size={16} /> Baby Mystery</div>
      <h1>Crack the code together</h1>
      {view && <><PartyStatus view={view} now={now} /><Predictions teams={view.teams} /></>}
      <Link href="/" className="join-qr">
        {/* The QR image is generated locally with the party’s guest URL. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/api/guest-qr" width={184} height={184} alt="QR code to join Baby Mystery" />
        <span>Scan or open to join</span>
      </Link>
    </>}
    {error && <p role="status">{error}</p>}
  </section>;
}

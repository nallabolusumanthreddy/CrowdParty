'use client';

import Image from 'next/image';
import { clock, remainingTime, type PartyView, type Standing } from '../lib/party';

export function PartyStatus({ view, now }: { view: PartyView; now: number }) {
  const timeLeft = remainingTime(view.party, now);
  const status = view.party.status;
  return <p>{status === 'waiting' ? 'Waiting for the host to start' : status === 'reveal' ? 'Reveal started' :
    status === 'paused' ? `Paused · ${clock(timeLeft)} remaining` : timeLeft ? `${clock(timeLeft)} remaining` : 'Time’s up!'}</p>;
}

export function Predictions({ teams }: { teams: Standing[] }) {
  const pink = teams.filter(team => team.side === 'pink').length;
  return <dl className="preview-stats" aria-label="Team predictions">
    <div><dt>Team Pink</dt><dd>{pink}</dd></div><div><dt>Team Blue</dt><dd>{teams.length - pink}</dd></div>
  </dl>;
}

export function Standings({ teams }: { teams: Standing[] }) {
  if (!teams.length) return <p>No teams have joined this round.</p>;
  return <table aria-label="Team standings"><thead><tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Solved</th></tr></thead>
    <tbody>{teams.map((team, index) => <tr key={team.id}><td>{index + 1}</td>
      <td><strong>{team.name}</strong><span className={`side-label ${team.side}`}>Team {team.side === 'pink' ? 'Pink' : 'Blue'}</span></td>
      <td>{team.stage} / 5</td></tr>)}</tbody></table>;
}

export function Reveal({ view, now }: { view: PartyView; now: number }) {
  const seconds = Math.min(5, Math.max(0, Math.ceil((Date.parse(view.party.reveal_at) - now) / 1000)));
  if (!view.gender) return <>
    <h1>The big reveal</h1>
    <p className="reveal-count" role="status" aria-atomic="true">{seconds || 'Revealing…'}</p>
  </>;
  return <div className={`reveal-result ${view.gender}`}>
    <div role="status"><h1 className="reveal-heading">It’s a {view.gender}!</h1></div>
    {/* Preserve the supplied JPEG bytes and show the full frame. */}
    <Image className="reveal-media" src="/reveal-photo.jpg" width={1122} height={1402}
      alt="Expectant parents on a beach at sunset with an ultrasound image in the sky" unoptimized loading="eager" />
  </div>;
}

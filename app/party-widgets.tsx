'use client';

import Image from 'next/image';
import { useState, useSyncExternalStore } from 'react';
import { clock, remainingTime, type PartyView, type Standing } from '../lib/party';

const motionQuery = '(prefers-reduced-motion: reduce)';
const gardenPoster = '/reveal-garden.webp';
const giftOpeningTime = 4.2;

function subscribeToMotionPreference(notify: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

function prefersReducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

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
  return <GardenReveal key={view.party.round} gender={view.gender} />;
}

function GardenReveal({ gender }: { gender: NonNullable<PartyView['gender']> }) {
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, prefersReducedMotion, () => true);
  const [showResult, setShowResult] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const usePoster = reducedMotion || videoFailed;
  const revealed = usePoster || showResult;

  return <div className={`reveal-result${revealed ? ` ${gender}` : ''}`}>
    <div role="status"><h1 key={String(revealed)} className={revealed ? 'reveal-heading' : undefined}>
      {revealed ? `It’s a ${gender}!` : 'The big reveal'}
    </h1></div>
    {usePoster ? <Image className="reveal-media" src={gardenPoster} width={960} height={540}
      alt="Parents in a sari and kurta opening a gift box in a flowering garden" unoptimized loading="eager" />
      : <video className="reveal-media" width={960} height={540} src="/reveal-garden.mp4"
        aria-label="Animated parents meeting and opening a gift box in a flowering garden"
        autoPlay muted playsInline controls
        onTimeUpdate={event => { if (event.currentTarget.currentTime >= giftOpeningTime) setShowResult(true); }}
        onEnded={() => setShowResult(true)} onError={() => setVideoFailed(true)} />}
    {!usePoster && <div className="reveal-skip">
      {!revealed && <button className="text-button" type="button"
        onClick={() => setShowResult(true)}>Show result now</button>}
    </div>}
  </div>;
}

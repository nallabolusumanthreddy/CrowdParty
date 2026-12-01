'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Clock3, KeyRound, Lightbulb, LockKeyhole, Sparkles } from 'lucide-react';
import { clock, remainingTime, type PartyView } from '../../lib/party';
import { partyAction, useParty } from '../../lib/use-party';
import { Reveal } from '../party-widgets';

export default function PlayPage() {
  const { view, now, error, accept } = useParty();
  const [busy, setBusy] = useState(false);
  if (!view) return <section className="panel game-panel"><p role="status">{error || 'Loading your mystery…'}</p></section>;
  const { team, puzzle, party } = view;
  if (party.status === 'reveal') return <section className="panel game-panel centered display">
    <Reveal view={view} now={now} />{error && <p role="status">{error}</p>}
  </section>;
  if (!team) return <section className="panel game-panel centered"><h1>Join the current party</h1>
    <p>Choose a team name and prediction to play.</p><Link href="/" className="primary">Back to welcome</Link>
  </section>;

  const timeLeft = remainingTime(party, now);
  const expired = timeLeft <= 0;
  const complete = team.stage === 5;
  const active = party.status === 'running' && !expired;

  async function submit(action: 'study' | 'answer', answer?: string) {
    setBusy(true);
    try {
      const next = await partyAction<PartyView & { correct: boolean }>({ action, answer, round: party.round, revision: team.revision });
      accept(next);
      if (next.correct) requestAnimationFrame(() => document.getElementById('puzzle-title')?.focus());
      return next.correct ? '' : 'Good try! Take another look and try again.';
    } catch (error) {
      return error instanceof Error ? error.message : 'Could not submit. Try again.';
    } finally {
      setBusy(false);
    }
  }

  return <div className="play-wrap">
    <section className="panel score" aria-label="Game progress">
      <div className="score-top"><div><strong>{team.name}</strong><span className={`side-label ${team.side}`}>Team {team.side === 'pink' ? 'Pink' : 'Blue'}</span></div>
        <span className="clock" aria-label={`Time remaining ${clock(timeLeft)}`}><Clock3 size={20} aria-hidden="true" />{clock(timeLeft)}</span></div>
      <div className="progress-label"><span>Puzzle progress</span><strong>{team.stage} of 5 solved</strong></div>
      <progress max={5} value={team.stage} aria-label="Puzzles solved" />
      <div className="digits" aria-label="Collected digits"><KeyRound size={18} aria-hidden="true" />
        {Array.from({ length: 4 }, (_, index) => <span key={index} aria-label={puzzle?.digits[index] ?? 'Hidden digit'}>
          {puzzle?.digits[index] ?? <LockKeyhole size={16} aria-hidden="true" />}</span>)}</div>
    </section>
    <section className={`panel game-panel ${!active || complete ? 'centered' : ''}`}>
      {error && <p role="status">{error}</p>}
      {complete ? <>
        <div className="chest chest-open" aria-hidden="true"><i /><Sparkles size={25} /></div>
        <h1 id="puzzle-title" tabIndex={-1}>Mystery Solved!</h1><h2>Gather everyone for the big reveal!</h2>
        <p>You unlocked the treasure chest. The parents will start the reveal when everyone is ready.</p>
        <Link className="primary" href="/display">Open TV Display</Link>
      </> : expired ? <>
        <h1>Time’s up!</h1><p>You solved {team.stage} of 5 puzzles. Stay here for the reveal.</p>
      </> : party.status === 'waiting' ? <>
        <h1>You’re registered!</h1><p>The first puzzle will open when the host starts the game.</p>
      </> : <>
        {party.status === 'paused' && <p className="feedback" role="status">The host paused the game. Your progress is saved.</p>}
        {puzzle && <PuzzleForm key={`${party.round}:${team.revision}`} view={view} timeLeft={timeLeft}
          disabled={!active || busy || !!error} submit={submit} />}
      </>}
    </section>
  </div>;
}

function PuzzleForm({ view, timeLeft, disabled, submit }: {
  view: PartyView; timeLeft: number; disabled: boolean;
  submit: (action: 'study' | 'answer', answer?: string) => Promise<string>;
}) {
  const { team, puzzle } = view;
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState('');
  const isCode = team.stage === 4;
  const isMemory = team.stage === 3;
  const studyLeft = team.memory_until === null ? 0 : Math.max(0, timeLeft - team.memory_until);
  async function send(action: 'study' | 'answer', value?: string) {
    setFeedback(await submit(action, value));
  }
  return <>
    <div className="eyebrow"><Sparkles size={15} /> Puzzle {team.stage + 1} of 5</div>
    <h1 id="puzzle-title" tabIndex={-1}>{puzzle.title}</h1>
    {puzzle.count && <p>Question {team.question + 1} of {puzzle.count}</p>}
    {puzzle.prompt && <p className={`clue ${team.stage < 2 ? 'large-clue' : ''}`}>{puzzle.prompt}</p>}
    {isMemory ? team.memory_until === null ? <>
      <p>Study the grid for 15 seconds, then answer three questions about where the pictures were.</p>
      <button className="primary" disabled={disabled} onClick={() => void send('study')}>Show pictures</button>
    </> : studyLeft > 0 && puzzle.pictures ? <>
      <span className="clock" aria-label="Study time remaining">{clock(studyLeft)}</span>
      <div className="memory-grid">{puzzle.pictures.map(picture => <div key={picture.label}><span aria-hidden="true">{picture.icon}</span>{picture.label}</div>)}</div>
    </> : puzzle.options ? <>
      <div className="memory-options">{puzzle.options.map(picture => <button key={picture.label} className="secondary"
        disabled={disabled} onClick={() => void send('answer', picture.label)}><span aria-hidden="true">{picture.icon}</span>{picture.label}</button>)}</div>
      <button className="text-button" disabled={disabled} onClick={() => void send('study')}>Study pictures again and restart this puzzle</button>
    </> : <p role="status">Loading the memory question…</p> : <>
      {isCode && <><div className="chest" aria-hidden="true"><i /><LockKeyhole size={25} /></div>
        <p className="clue">Enter the four digits in the order you collected them to open the chest.</p></>}
      <form onSubmit={event => { event.preventDefault(); if (!disabled) void send('answer', answer); }}>
        <label className="field-label" htmlFor="answer">{isCode ? 'Four-digit code' : 'Your answer'}</label>
        <input id="answer" value={answer} inputMode={isCode ? 'numeric' : 'text'} pattern={isCode ? '[0-9]{4}' : undefined}
          maxLength={isCode ? 4 : 60} onChange={event => setAnswer(isCode ? event.target.value.replace(/\D/g, '') : event.target.value)}
          disabled={disabled} required autoComplete="off" />
        <div className="actions"><button className="primary" disabled={disabled}>{isCode ? 'Unlock the chest' : 'Check answer'}</button>
          {puzzle.hint && <button type="button" className="secondary" aria-expanded={hint} onClick={() => setHint(!hint)}>
            <Lightbulb size={17} /> {hint ? 'Hide hint' : 'Show hint'}</button>}</div>
      </form>
      {hint && <p className="hint">{puzzle.hint}</p>}
    </>}
    <div role="status">{feedback && <p className="feedback">{feedback}</p>}</div>
  </>;
}

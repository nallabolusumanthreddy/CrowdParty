'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Clock3, KeyRound, Lightbulb, LockKeyhole, Sparkles, Trophy } from 'lucide-react';
import { advance, clock, DIGITS, MEMORY_MS, MEMORY_QUESTIONS, PICTURES, QUESTION_SETS, readGame, SAVE_KEY, TITLES, type Game } from '../../lib/game';

function Confetti() {
  return <div className="confetti" aria-hidden="true">{Array.from({ length: 20 }, (_, index) =>
    <i key={index} style={{ left: `${index * 5 + 2}%`, animationDelay: `${(index % 5) * 0.065}s` }} />)}</div>;
}

export default function PlayPage() {
  const [game, setGame] = useState<Game | null>(null);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    try { setGame(readGame(localStorage.getItem(SAVE_KEY))); }
    catch { setStorageError(true); }
    setNow(Date.now());
    setReady(true);
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, []);

  function save(next: Game) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)); }
    catch { setStorageError(true); }
    setGame(next);
  }

  if (!ready) return <section className="panel game-panel"><p role="status">Loading your mystery…</p></section>;
  if (!game) return <section className="panel game-panel centered"><h1>Join a team first</h1><p>{storageError ? 'Enable browser storage to save and resume your game.' : 'Choose a team name and side to start the mystery.'}</p><Link href="/" className="primary">Back to welcome</Link></section>;

  const active = game;
  const expired = now >= active.deadline;
  const stage = active.stage;
  const complete = Boolean(active.solvedAt);
  const memorizing = stage === 3 && active.memoryUntil > now;
  const question = stage < 3 ? QUESTION_SETS[stage][active.question] : null;
  const memory = stage === 3 ? MEMORY_QUESTIONS[active.question] : null;
  const questionCount = stage < 3 ? QUESTION_SETS[stage].length : MEMORY_QUESTIONS.length;

  function submit(value: string) {
    const next = advance(active, value, Date.now());
    if (next === active) {
      setFeedback('Good try! Take another look and try again.');
      return;
    }
    const finishedPuzzle = next.stage !== active.stage;
    save(next);
    setAnswer('');
    setHint(false);
    setCelebrate(finishedPuzzle);
    setFeedback(finishedPuzzle ? (next.solvedAt ? '' : `Puzzle solved! You found digit ${DIGITS[active.stage]}.`) : 'Correct! Here’s your next clue.');
    window.requestAnimationFrame(() => document.getElementById('puzzle-title')?.focus());
  }

  return <div className="play-wrap">
    <section className="panel score" aria-label="Game progress">
      <div className="score-top"><div><strong>{active.name}</strong><span className={`side-label ${active.side}`}>Team {active.side === 'pink' ? 'Pink' : 'Blue'}</span></div><span className="clock" aria-label="Time remaining"><Clock3 size={20} />{clock(active.deadline - (active.solvedAt || now))}</span></div>
      <div className="progress-label"><span>Puzzle progress</span><strong>{stage} of 5 solved</strong></div>
      <progress max={5} value={stage} aria-label="Puzzles solved" />
      <div className="digits" aria-label="Collected digits"><KeyRound size={18} />{DIGITS.map((digit, index) => <span key={index} aria-label={index < stage ? digit : 'Hidden digit'}>{index < stage ? digit : <LockKeyhole size={16} />}</span>)}</div>
    </section>
    <section className={`panel game-panel ${complete || expired ? 'centered' : ''}`}>
      {celebrate && <Confetti key={stage} />}
      {storageError && <p role="alert" className="feedback">Browser storage is unavailable. Keep this page open to continue.</p>}
      {complete ? <>
        <div className="chest chest-open" aria-hidden="true"><i /><Sparkles size={25} /></div><h1 id="puzzle-title" tabIndex={-1}>Mystery Solved!</h1><h2>Gather Everyone for the Big Reveal!</h2>
        <p>You unlocked the treasure chest. It’s time for the parents to share the surprise.</p><Link className="primary" href="/display"><Trophy size={18} /> Open TV Display</Link>
      </> : expired ? <>
        <div className="result-icon" aria-hidden="true">⏰</div><h1>Time’s up!</h1><p>You solved {stage} of 5 puzzles. Start a fresh round for another try.</p><Link className="primary" href="/">Back to welcome</Link>
      </> : <>
        <div className="eyebrow"><Sparkles size={15} /> Puzzle {stage + 1} of 5</div>
        <h1 id="puzzle-title" tabIndex={-1}>{TITLES[stage]}</h1>
        {stage !== 4 && <p>{stage === 3 && !active.memoryUntil ? 'Study the picture grid for 15 seconds. Then answer three questions about where the pictures were.' : memorizing ? 'Remember each picture and its position.' : `Question ${active.question + 1} of ${questionCount}`}</p>}
        {question && <>
          <p className={`clue ${stage < 2 ? 'large-clue' : ''}`}>{question.prompt}</p>
          <form onSubmit={event => { event.preventDefault(); submit(answer); }}>
            <label className="field-label" htmlFor="answer">Your answer</label><input id="answer" value={answer} maxLength={60} onChange={event => setAnswer(event.target.value)} required autoComplete="off" />
            <div className="actions"><button className="primary">Check answer</button><button type="button" className="secondary" aria-expanded={hint} onClick={() => setHint(!hint)}><Lightbulb size={17} /> {hint ? 'Hide hint' : 'Show hint'}</button></div>
          </form>
          {hint && <p className="hint">{question.hint}</p>}
        </>}
        {memory && (!active.memoryUntil ? <button className="primary" onClick={() => {
          const start = Date.now();
          if (start >= active.deadline) return;
          setNow(start);
          setFeedback('');
          save({ ...active, memoryUntil: start + MEMORY_MS });
        }}>Show pictures</button> : memorizing ? <>
          <span className="clock"><Clock3 size={18} />{clock(active.memoryUntil - now)}</span>
          <div className="memory-grid">{PICTURES.map(picture => <div key={picture.label}><span aria-hidden="true">{picture.icon}</span>{picture.label}</div>)}</div>
        </> : <>
          <p className="clue">{memory.prompt}</p>
          <div className="memory-options">{PICTURES.map(picture => <button key={picture.label} className="secondary" onClick={() => submit(picture.label)}><span aria-hidden="true">{picture.icon}</span>{picture.label}</button>)}</div>
          <button className="text-button" onClick={() => {
            const start = Date.now();
            if (start >= active.deadline) return;
            setNow(start);
            setFeedback('');
            save({ ...active, question: 0, memoryUntil: start + MEMORY_MS });
          }}>Study pictures again and restart this puzzle</button>
        </>)}
        {stage === 4 && <>
          <div className="chest" aria-hidden="true"><i /><LockKeyhole size={25} /></div>
          <p className="clue">Read the four digits above in the order you collected them, from the emoji puzzle to picture memory. Enter the code to open the chest.</p>
          <form onSubmit={event => { event.preventDefault(); submit(answer); }}>
            <label className="field-label" htmlFor="code">Four-digit code</label>
            <input id="code" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={answer} onChange={event => setAnswer(event.target.value.replace(/\D/g, ''))} required autoComplete="off" />
            <div className="actions"><button className="primary"><KeyRound size={17} /> Unlock the chest</button></div>
          </form>
        </>}
        <div role="status" aria-live="polite">{feedback && <p className="feedback">{celebrate && <Check size={18} />}{feedback}</p>}</div>
      </>}
    </section>
  </div>;
}

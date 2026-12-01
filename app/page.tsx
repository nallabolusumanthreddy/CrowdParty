import { Clock3, KeyRound, Puzzle, Sparkles } from 'lucide-react';
import TeamForm from './team-form';

export default function Welcome() {
  return <>
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><Sparkles size={15} /> A baby reveal party game</div>
        <h1>Baby Mystery<span>Crack the Code.</span></h1>
        <p>Gather your team, solve five baby-themed puzzles, and unlock the treasure chest before time runs out!</p>
        <div className="facts"><span><Clock3 size={17} /> 25 minutes</span><span><Puzzle size={17} /> 5 puzzles</span><span><KeyRound size={17} /> 4 secret digits</span></div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" />
        <span className="cloud cloud-one" /><span className="cloud cloud-two" />
        <span className="star star-one">✦</span><span className="star star-two">✧</span><span className="star star-three">✦</span>
        <span className="prints">👣</span>
        <div className="bear"><i className="ear ear-left"/><i className="ear ear-right"/><i className="bear-body"/><i className="paw paw-left"/><i className="paw paw-right"/><i className="bear-head"><b/><b/><em/></i><i className="bow">♥</i></div>
      </div>
    </section>
    <TeamForm />
  </>;
}

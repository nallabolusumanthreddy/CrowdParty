import { Sparkles } from 'lucide-react';

export default function DisplayPage() {
  return <section className="panel game-panel centered display">
    <div className="eyebrow"><Sparkles size={16} /> The big reveal</div>
    <div className="result-icon" aria-hidden="true">🧸</div>
    <h1>Gather everyone!</h1>
    <p>The parents will share the surprise when they’re ready.</p>
  </section>;
}

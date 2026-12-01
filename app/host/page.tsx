import { LockKeyhole } from 'lucide-react';

export default function HostPage() {
  return <section className="panel game-panel centered">
    <div className="result-icon"><LockKeyhole aria-hidden="true" size={32} /></div>
    <h1>Parent dashboard preview</h1>
    <p>This Phase 1 preview uses sample data. Private sign-in and live team progress are planned for a future phase.</p>
    <dl className="preview-stats"><div><dt>Sample teams</dt><dd>3</dd></div><div><dt>Sample puzzles solved</dt><dd>10</dd></div></dl>
    <p>When you’re ready, gather your guests and share the surprise in person.</p>
  </section>;
}

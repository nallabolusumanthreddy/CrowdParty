import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart, Sparkles } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Baby Mystery – Crack the Code',
  description: 'A five-puzzle baby shower adventure. Gather your team and crack the code.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <header className="site-header"><nav className="shell nav" aria-label="Main navigation">
      <Link className="brand" href="/"><span className="brand-icon"><Heart size={18} fill="currentColor" /></span> Baby Mystery</Link>
      <div className="nav-links"><Link href="/leaderboard">Leaderboard</Link><Link href="/display">TV Display</Link></div>
    </nav></header>
    <main className="shell">{children}</main>
    <footer className="shell footer"><span><Sparkles size={15} /> Baby Mystery</span><Link href="/host">Parent dashboard</Link></footer>
  </body></html>;
}

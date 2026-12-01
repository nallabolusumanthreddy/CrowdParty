import { Trophy } from 'lucide-react';

const teams = [
  { name: 'The Tiny Detectives', side: 'Pink', puzzles: 5 },
  { name: 'The Little Rascals', side: 'Blue', puzzles: 3 },
  { name: 'The Teddy Crew', side: 'Pink', puzzles: 2 },
];

export default function LeaderboardPage() {
  return <section className="panel game-panel">
    <div className="eyebrow"><Trophy size={17} /> Sample standings</div>
    <h1>Leaderboard</h1>
    <p>Preview of the team standings.</p>
    <table><thead><tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Solved</th></tr></thead>
      <tbody>{teams.map((team, index) => <tr key={team.name}><td>{index + 1}</td><td><strong>{team.name}</strong><span className={`side-label ${team.side.toLowerCase()}`}>Team {team.side}</span></td><td>{team.puzzles} / 5</td></tr>)}</tbody>
    </table>
  </section>;
}

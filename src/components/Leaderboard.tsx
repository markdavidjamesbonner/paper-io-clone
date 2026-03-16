interface LeaderboardProps {
  entries: { name: string; percent: number }[];
  playerName: string;
}

export function Leaderboard({ entries, playerName }: LeaderboardProps) {
  return (
    <div className="leaderboard">
      {entries.map((entry, i) => (
        <div
          key={`${entry.name}-${i}`}
          className={`leaderboard-entry ${entry.name === playerName ? 'leaderboard-self' : ''}`}
        >
          <span className="leaderboard-rank">{i + 1}</span>
          <span className="leaderboard-name">{entry.name}</span>
          <span className="leaderboard-percent">{entry.percent.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
}

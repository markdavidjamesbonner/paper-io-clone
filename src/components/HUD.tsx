interface HUDProps {
  percent: number;
  kills: number;
  timeSurvived: number;
}

export function HUD({ percent, kills, timeSurvived }: HUDProps) {
  const minutes = Math.floor(timeSurvived / 60);
  const seconds = Math.floor(timeSurvived % 60);
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="hud">
      <div className="hud-item hud-percent">
        <div className="hud-progress-bar">
          <div
            className="hud-progress-fill"
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
        <span className="hud-percent-text">{percent.toFixed(1)}%</span>
      </div>
      <div className="hud-stats">
        <div className="hud-item">
          <span className="hud-label">Kills</span>
          <span className="hud-value">{kills}</span>
        </div>
        <div className="hud-item">
          <span className="hud-label">Time</span>
          <span className="hud-value">{timeStr}</span>
        </div>
      </div>
    </div>
  );
}

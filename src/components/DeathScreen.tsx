import type { Skin } from '../game/types';

interface DeathScreenProps {
  percent: number;
  kills: number;
  timeSurvived: number;
  onRetry: (name: string, skin: Skin) => void;
  onMenu: () => void;
  lastSkin: Skin;
  lastName: string;
}

export function DeathScreen({
  percent,
  kills,
  timeSurvived,
  onRetry,
  onMenu,
  lastSkin,
  lastName,
}: DeathScreenProps) {
  const minutes = Math.floor(timeSurvived / 60);
  const seconds = Math.floor(timeSurvived % 60);
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="overlay death-screen">
      <div className="death-panel">
        <h2 className="death-title">GAME OVER</h2>

        <div className="death-stats">
          <div className="death-stat">
            <span className="death-stat-value">{percent.toFixed(1)}%</span>
            <span className="death-stat-label">Territory</span>
          </div>
          <div className="death-stat">
            <span className="death-stat-value">{kills}</span>
            <span className="death-stat-label">Kills</span>
          </div>
          <div className="death-stat">
            <span className="death-stat-value">{timeStr}</span>
            <span className="death-stat-label">Survived</span>
          </div>
        </div>

        <div className="death-buttons">
          <button
            className="start-button"
            onClick={() => onRetry(lastName, lastSkin)}
          >
            TRY AGAIN
          </button>
          <button className="menu-button" onClick={onMenu}>
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}

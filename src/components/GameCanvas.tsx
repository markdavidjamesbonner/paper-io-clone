import { useRef } from 'react';
import { useGameState } from '../hooks/useGameState';
import { HUD } from './HUD';
import { Leaderboard } from './Leaderboard';
import { StartScreen } from './StartScreen';
import { DeathScreen } from './DeathScreen';

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { state, startGame, restartMenu } = useGameState(canvasRef);

  return (
    <div className="game-container">
      <canvas
        ref={canvasRef}
        className="game-canvas"
      />

      {state.phase === 'menu' && (
        <StartScreen onStart={startGame} />
      )}

      {state.phase === 'playing' && state.humanPlayer && (
        <>
          <HUD
            percent={state.mapCoverage}
            kills={state.humanPlayer.kills}
            timeSurvived={state.timeSurvived}
          />
          <Leaderboard entries={state.leaderboard} playerName={state.humanPlayer.name} />
        </>
      )}

      {state.phase === 'dead' && state.humanPlayer && (
        <DeathScreen
          percent={state.mapCoverage}
          kills={state.humanPlayer.kills}
          timeSurvived={state.timeSurvived}
          onRetry={(name, skin) => startGame(name, skin)}
          onMenu={restartMenu}
          lastSkin={state.humanPlayer.skin}
          lastName={state.humanPlayer.name}
        />
      )}
    </div>
  );
}

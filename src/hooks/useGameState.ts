import { useEffect, useRef, useState, useCallback } from 'react';
import { Game } from '../game/Game';
import type { GameState, Skin } from '../game/types';

const INITIAL_STATE: GameState = {
  phase: 'menu',
  players: [],
  humanPlayer: null,
  leaderboard: [],
  mapCoverage: 0,
  timeSurvived: 0,
};

export function useGameState(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const gameRef = useRef<Game | null>(null);
  const [state, setState] = useState<GameState>(INITIAL_STATE);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const game = new Game(canvas);
    gameRef.current = game;

    const unsubscribe = game.subscribe((newState) => {
      setState(newState);
    });

    game.startMenuAnimation();

    return () => {
      unsubscribe();
      game.stop();
      gameRef.current = null;
    };
  }, [canvasRef]);

  const startGame = useCallback((playerName: string, skin: Skin) => {
    gameRef.current?.startGame(playerName, skin);
  }, []);

  const restartMenu = useCallback(() => {
    gameRef.current?.startMenuAnimation();
  }, []);

  return { state, startGame, restartMenu, gameRef };
}

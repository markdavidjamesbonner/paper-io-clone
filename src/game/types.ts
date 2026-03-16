export enum Direction {
  Up = 'up',
  Down = 'down',
  Left = 'left',
  Right = 'right',
}

export interface Position {
  x: number;
  y: number;
}

export interface GridPosition {
  col: number;
  row: number;
}

export interface Skin {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  trail: string;
  territory: string;
}

export interface PlayerState {
  id: string;
  name: string;
  skin: Skin;
  position: Position;
  direction: Direction;
  trail: GridPosition[];
  alive: boolean;
  kills: number;
  territoryPercent: number;
}

export interface GameState {
  phase: 'menu' | 'playing' | 'dead';
  players: PlayerState[];
  humanPlayer: PlayerState | null;
  leaderboard: { name: string; percent: number }[];
  mapCoverage: number;
  timeSurvived: number;
}

export type GameStateListener = (state: GameState) => void;

export interface ScorePopup {
  x: number;
  y: number;
  text: string;
  opacity: number;
  createdAt: number;
}

export interface KillEffect {
  playerId: string;
  positions: GridPosition[];
  opacity: number;
  createdAt: number;
}

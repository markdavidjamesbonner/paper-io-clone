import type { Skin } from './types';

export const GRID_SIZE = 200;
export const CELL_SIZE = 20;
export const MAP_SIZE = GRID_SIZE * CELL_SIZE;

export const PLAYER_SPEED = 200; // pixels per second
export const PLAYER_SIZE = CELL_SIZE * 0.8;

export const TICK_RATE = 20;
export const TICK_INTERVAL = 1000 / TICK_RATE;

export const INITIAL_TERRITORY_RADIUS = 3;
export const BOT_COUNT = 6;
export const BOT_RESPAWN_DELAY = 3000;

export const CAMERA_LERP_SPEED = 0.08;
export const MINIMAP_SIZE = 160;
export const MINIMAP_PADDING = 12;

export const DIRECTION_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} as const;

export const OPPOSITE_DIRECTION = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
} as const;

export const BOT_NAMES = [
  'Pixel', 'Nova', 'Blitz', 'Echo', 'Vex',
  'Zephyr', 'Neon', 'Spark', 'Drift', 'Bolt',
  'Glitch', 'Pulse', 'Frost', 'Ember', 'Shade',
];

export const SKINS: Skin[] = [
  { id: 'blue', name: 'Ocean', primary: '#4A90D9', secondary: '#2C5F8A', trail: '#6BB5FF', territory: 'rgba(74,144,217,0.35)' },
  { id: 'red', name: 'Crimson', primary: '#D94A4A', secondary: '#8A2C2C', trail: '#FF6B6B', territory: 'rgba(217,74,74,0.35)' },
  { id: 'green', name: 'Forest', primary: '#4AD97A', secondary: '#2C8A4E', trail: '#6BFF9E', territory: 'rgba(74,217,122,0.35)' },
  { id: 'purple', name: 'Amethyst', primary: '#9B59B6', secondary: '#6C3483', trail: '#BB8FCE', territory: 'rgba(155,89,182,0.35)' },
  { id: 'orange', name: 'Sunset', primary: '#E67E22', secondary: '#A35A18', trail: '#F0A04B', territory: 'rgba(230,126,34,0.35)' },
  { id: 'cyan', name: 'Arctic', primary: '#1ABC9C', secondary: '#148F77', trail: '#48D1B5', territory: 'rgba(26,188,156,0.35)' },
  { id: 'pink', name: 'Blossom', primary: '#E84393', secondary: '#A3306A', trail: '#F06EAF', territory: 'rgba(232,67,147,0.35)' },
  { id: 'yellow', name: 'Solar', primary: '#F1C40F', secondary: '#B7950B', trail: '#F7DC6F', territory: 'rgba(241,196,15,0.35)' },
  { id: 'teal', name: 'Lagoon', primary: '#00B894', secondary: '#008A6E', trail: '#55D4B5', territory: 'rgba(0,184,148,0.35)' },
  { id: 'indigo', name: 'Nebula', primary: '#6C5CE7', secondary: '#4B3EA5', trail: '#9B8FEF', territory: 'rgba(108,92,231,0.35)' },
  { id: 'coral', name: 'Reef', primary: '#FF6B6B', secondary: '#C44D4D', trail: '#FF9999', territory: 'rgba(255,107,107,0.35)' },
  { id: 'lime', name: 'Acid', primary: '#A8E06C', secondary: '#7BAF42', trail: '#C5F08C', territory: 'rgba(168,224,108,0.35)' },
];

export const EMPTY_CELL = -1;
export const TRAIL_CELL_OFFSET = 1000; // trail owner = playerId + TRAIL_CELL_OFFSET

export const BACKGROUND_COLOR = '#1a1a2e';
export const GRID_LINE_COLOR = 'rgba(255,255,255,0.04)';
export const BORDER_COLOR = '#e74c3c';

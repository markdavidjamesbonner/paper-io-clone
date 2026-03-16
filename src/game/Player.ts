import { Direction, type GridPosition, type Position, type Skin } from './types';
import {
  CELL_SIZE,
  DIRECTION_VECTORS,
  GRID_SIZE,
  INITIAL_TERRITORY_RADIUS,
  OPPOSITE_DIRECTION,
  PLAYER_SPEED,
} from './constants';
import type { Grid } from './Grid';

export class Player {
  id: number;
  name: string;
  skin: Skin;
  position: Position;
  direction: Direction;
  nextDirection: Direction | null = null;
  trail: GridPosition[] = [];
  killMarkers: Map<string, string> = new Map();
  alive = true;
  kills = 0;
  isBot: boolean;

  private lastGridPos: GridPosition;

  constructor(id: number, name: string, skin: Skin, startCol: number, startRow: number, isBot: boolean) {
    this.id = id;
    this.name = name;
    this.skin = skin;
    this.isBot = isBot;
    this.position = {
      x: startCol * CELL_SIZE + CELL_SIZE / 2,
      y: startRow * CELL_SIZE + CELL_SIZE / 2,
    };
    this.direction = Direction.Right;
    this.lastGridPos = this.gridPosition();
  }

  gridPosition(): GridPosition {
    return {
      col: Math.floor(this.position.x / CELL_SIZE),
      row: Math.floor(this.position.y / CELL_SIZE),
    };
  }

  setDirection(dir: Direction): void {
    if (OPPOSITE_DIRECTION[dir] === this.direction) return;
    this.nextDirection = dir;
  }

  update(dt: number, grid: Grid): { enteredNewCell: boolean; newCell: GridPosition } {
    if (!this.alive) return { enteredNewCell: false, newCell: this.lastGridPos };

    if (this.nextDirection) {
      const currentGrid = this.gridPosition();
      const cellCenterX = currentGrid.col * CELL_SIZE + CELL_SIZE / 2;
      const cellCenterY = currentGrid.row * CELL_SIZE + CELL_SIZE / 2;
      const distToCenter = Math.abs(this.position.x - cellCenterX) + Math.abs(this.position.y - cellCenterY);

      if (distToCenter < PLAYER_SPEED * dt * 1.5) {
        this.position.x = cellCenterX;
        this.position.y = cellCenterY;
        this.direction = this.nextDirection;
        this.nextDirection = null;
      }
    }

    const vec = DIRECTION_VECTORS[this.direction];
    this.position.x += vec.x * PLAYER_SPEED * dt;
    this.position.y += vec.y * PLAYER_SPEED * dt;

    this.position.x = Math.max(CELL_SIZE / 2, Math.min(GRID_SIZE * CELL_SIZE - CELL_SIZE / 2, this.position.x));
    this.position.y = Math.max(CELL_SIZE / 2, Math.min(GRID_SIZE * CELL_SIZE - CELL_SIZE / 2, this.position.y));

    const newGridPos = this.gridPosition();
    const enteredNewCell =
      newGridPos.col !== this.lastGridPos.col || newGridPos.row !== this.lastGridPos.row;

    if (enteredNewCell) {
      this.lastGridPos = newGridPos;
    }

    return { enteredNewCell, newCell: newGridPos };
  }

  isOnOwnTerritory(grid: Grid): boolean {
    const gp = this.gridPosition();
    return grid.isOwnedBy(gp.col, gp.row, this.id);
  }

  isAtMapEdge(): boolean {
    const gp = this.gridPosition();
    return gp.col <= 0 || gp.col >= GRID_SIZE - 1 || gp.row <= 0 || gp.row >= GRID_SIZE - 1;
  }

  die(): void {
    this.alive = false;
    this.killMarkers.clear();
  }

  respawn(grid: Grid): void {
    const col = INITIAL_TERRITORY_RADIUS + 2 + Math.floor(Math.random() * (GRID_SIZE - 2 * INITIAL_TERRITORY_RADIUS - 4));
    const row = INITIAL_TERRITORY_RADIUS + 2 + Math.floor(Math.random() * (GRID_SIZE - 2 * INITIAL_TERRITORY_RADIUS - 4));

    this.position = {
      x: col * CELL_SIZE + CELL_SIZE / 2,
      y: row * CELL_SIZE + CELL_SIZE / 2,
    };
    this.direction = Direction.Right;
    this.nextDirection = null;
    this.trail = [];
    this.killMarkers.clear();
    this.alive = true;
    this.lastGridPos = this.gridPosition();

    grid.spawnTerritory(col, row, INITIAL_TERRITORY_RADIUS, this.id);
  }
}

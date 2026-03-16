import { GRID_SIZE, EMPTY_CELL, TRAIL_CELL_OFFSET } from './constants';
import type { GridPosition } from './types';

export class Grid {
  cells: Int16Array;
  width: number;
  height: number;

  constructor() {
    this.width = GRID_SIZE;
    this.height = GRID_SIZE;
    this.cells = new Int16Array(this.width * this.height).fill(EMPTY_CELL);
  }

  index(col: number, row: number): number {
    return row * this.width + col;
  }

  get(col: number, row: number): number {
    if (!this.inBounds(col, row)) return EMPTY_CELL;
    return this.cells[this.index(col, row)];
  }

  set(col: number, row: number, value: number): void {
    if (this.inBounds(col, row)) {
      this.cells[this.index(col, row)] = value;
    }
  }

  inBounds(col: number, row: number): boolean {
    return col >= 0 && col < this.width && row >= 0 && row < this.height;
  }

  isOwnedBy(col: number, row: number, playerId: number): boolean {
    return this.get(col, row) === playerId;
  }

  isTrailOf(col: number, row: number, playerId: number): boolean {
    return this.get(col, row) === playerId + TRAIL_CELL_OFFSET;
  }

  setTerritory(col: number, row: number, playerId: number): void {
    this.set(col, row, playerId);
  }

  setTrail(col: number, row: number, playerId: number): void {
    this.set(col, row, playerId + TRAIL_CELL_OFFSET);
  }

  clearTrail(playerId: number): void {
    const trailValue = playerId + TRAIL_CELL_OFFSET;
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] === trailValue) {
        this.cells[i] = EMPTY_CELL;
      }
    }
  }

  clearPlayer(playerId: number): void {
    const trailValue = playerId + TRAIL_CELL_OFFSET;
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] === playerId || this.cells[i] === trailValue) {
        this.cells[i] = EMPTY_CELL;
      }
    }
  }

  countTerritory(playerId: number): number {
    let count = 0;
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] === playerId) count++;
    }
    return count;
  }

  totalCells(): number {
    return this.width * this.height;
  }

  getPlayerTerritoryCells(playerId: number): GridPosition[] {
    const cells: GridPosition[] = [];
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (this.cells[this.index(col, row)] === playerId) {
          cells.push({ col, row });
        }
      }
    }
    return cells;
  }

  spawnTerritory(centerCol: number, centerRow: number, radius: number, playerId: number): void {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const c = centerCol + dx;
        const r = centerRow + dy;
        if (this.inBounds(c, r)) {
          this.setTerritory(c, r, playerId);
        }
      }
    }
  }
}

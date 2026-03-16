import { CAMERA_LERP_SPEED, MAP_SIZE } from './constants';
import type { Position } from './types';

export class Camera {
  x = 0;
  y = 0;
  viewportWidth = 0;
  viewportHeight = 0;

  setViewport(width: number, height: number): void {
    this.viewportWidth = width;
    this.viewportHeight = height;
  }

  follow(target: Position, instant = false): void {
    const targetX = target.x - this.viewportWidth / 2;
    const targetY = target.y - this.viewportHeight / 2;

    if (instant) {
      this.x = targetX;
      this.y = targetY;
    } else {
      this.x += (targetX - this.x) * CAMERA_LERP_SPEED;
      this.y += (targetY - this.y) * CAMERA_LERP_SPEED;
    }

    this.x = Math.max(0, Math.min(MAP_SIZE - this.viewportWidth, this.x));
    this.y = Math.max(0, Math.min(MAP_SIZE - this.viewportHeight, this.y));
  }

  worldToScreen(wx: number, wy: number): Position {
    return { x: wx - this.x, y: wy - this.y };
  }

  /** Returns the grid cell range visible on screen with a small buffer. */
  visibleRange(cellSize: number): { minCol: number; maxCol: number; minRow: number; maxRow: number } {
    const buffer = 2;
    return {
      minCol: Math.max(0, Math.floor(this.x / cellSize) - buffer),
      maxCol: Math.min(Math.ceil((this.x + this.viewportWidth) / cellSize) + buffer, MAP_SIZE / cellSize),
      minRow: Math.max(0, Math.floor(this.y / cellSize) - buffer),
      maxRow: Math.min(Math.ceil((this.y + this.viewportHeight) / cellSize) + buffer, MAP_SIZE / cellSize),
    };
  }
}

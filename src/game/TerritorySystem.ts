import type { Grid } from './Grid';
import type { Player } from './Player';
import type { GridPosition } from './types';
import { EMPTY_CELL, TRAIL_CELL_OFFSET } from './constants';

export class TerritorySystem {
  /**
   * When a player returns to their territory, capture all area enclosed by the trail.
   * Uses inverse flood fill: flood from edges, anything not reached (and not owned by
   * another player) is captured.
   */
  captureTerritory(player: Player, grid: Grid): GridPosition[] {
    const trail = player.trail;
    if (trail.length < 2) return [];

    // 1. Convert trail cells to territory
    for (const cell of trail) {
      grid.setTerritory(cell.col, cell.row, player.id);
    }
    player.trail = [];
    player.killMarkers.clear();

    // 2. Find bounding box of player's territory + trail for perf
    let minCol = grid.width, maxCol = 0, minRow = grid.height, maxRow = 0;
    for (let row = 0; row < grid.height; row++) {
      for (let col = 0; col < grid.width; col++) {
        if (grid.isOwnedBy(col, row, player.id)) {
          minCol = Math.min(minCol, col);
          maxCol = Math.max(maxCol, col);
          minRow = Math.min(minRow, row);
          maxRow = Math.max(maxRow, row);
        }
      }
    }

    // Expand bounding box by 1
    minCol = Math.max(0, minCol - 1);
    maxCol = Math.min(grid.width - 1, maxCol + 1);
    minRow = Math.max(0, minRow - 1);
    maxRow = Math.min(grid.height - 1, maxRow + 1);

    const bw = maxCol - minCol + 1;
    const bh = maxRow - minRow + 1;

    // 3. Flood fill from edges of bounding box to find exterior cells
    const visited = new Uint8Array(bw * bh);
    const queue: number[] = [];

    const localIdx = (c: number, r: number) => (r - minRow) * bw + (c - minCol);

    // Seed flood from all edge cells of the bounding box that aren't owned by this player
    for (let c = minCol; c <= maxCol; c++) {
      for (const r of [minRow, maxRow]) {
        if (!grid.isOwnedBy(c, r, player.id)) {
          const li = localIdx(c, r);
          if (!visited[li]) {
            visited[li] = 1;
            queue.push(c, r);
          }
        }
      }
    }
    for (let r = minRow + 1; r < maxRow; r++) {
      for (const c of [minCol, maxCol]) {
        if (!grid.isOwnedBy(c, r, player.id)) {
          const li = localIdx(c, r);
          if (!visited[li]) {
            visited[li] = 1;
            queue.push(c, r);
          }
        }
      }
    }

    // BFS flood fill
    let qi = 0;
    while (qi < queue.length) {
      const c = queue[qi++];
      const r = queue[qi++];

      const neighbors = [
        [c - 1, r],
        [c + 1, r],
        [c, r - 1],
        [c, r + 1],
      ];

      for (const [nc, nr] of neighbors) {
        if (nc < minCol || nc > maxCol || nr < minRow || nr > maxRow) continue;
        const li = localIdx(nc, nr);
        if (visited[li]) continue;
        if (grid.isOwnedBy(nc, nr, player.id)) continue;
        visited[li] = 1;
        queue.push(nc, nr);
      }
    }

    // 4. Everything inside bounding box that wasn't reached and isn't another player's territory = captured
    const captured: GridPosition[] = [];
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const li = localIdx(c, r);
        if (!visited[li] && !grid.isOwnedBy(c, r, player.id)) {
          const cellValue = grid.get(c, r);
          // Don't steal another player's base territory during capture
          // But DO capture empty cells and trail cells
          if (cellValue === EMPTY_CELL || cellValue >= TRAIL_CELL_OFFSET) {
            grid.setTerritory(c, r, player.id);
            captured.push({ col: c, row: r });
          }
        }
      }
    }

    // Also add the trail cells as "captured" for effects
    for (const cell of trail) {
      captured.push(cell);
    }

    return captured;
  }

  /** Add current grid position to the player's trail if they're outside their territory. */
  updateTrail(player: Player, grid: Grid): void {
    const gp = player.gridPosition();
    if (grid.isOwnedBy(gp.col, gp.row, player.id)) return;

    // Don't double-add the same cell
    const last = player.trail[player.trail.length - 1];
    if (last && last.col === gp.col && last.row === gp.row) return;

    player.trail.push(gp);
    grid.setTrail(gp.col, gp.row, player.id);
  }
}

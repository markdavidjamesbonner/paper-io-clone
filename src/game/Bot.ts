import { Direction, type GridPosition } from './types';
import type { Player } from './Player';
import type { Grid } from './Grid';
import { DIRECTION_VECTORS, OPPOSITE_DIRECTION, TRAIL_CELL_OFFSET } from './constants';

enum BotState {
  Expand,
  Return,
  Evade,
}

export class BotController {
  private state = BotState.Expand;
  private expandSteps = 0;
  private maxExpandSteps: number;
  private changeTimer = 0;
  private changeInterval: number;

  constructor(private difficulty: number = 0.5) {
    this.maxExpandSteps = Math.floor(8 + difficulty * 12);
    this.changeInterval = 400 + Math.random() * 600;
  }

  update(player: Player, grid: Grid, allPlayers: Player[], dt: number): void {
    if (!player.alive) return;

    this.changeTimer += dt * 1000;

    const gp = player.gridPosition();
    const onOwn = grid.isOwnedBy(gp.col, gp.row, player.id);

    // State transitions
    if (this.state === BotState.Expand) {
      this.expandSteps++;
      if (this.expandSteps >= this.maxExpandSteps) {
        this.state = BotState.Return;
      }

      if (this.shouldEvade(player, grid, allPlayers)) {
        this.state = BotState.Evade;
      }
    } else if (this.state === BotState.Return) {
      if (onOwn && player.trail.length > 0) {
        // Made it back, switch to expand
        this.state = BotState.Expand;
        this.expandSteps = 0;
        this.maxExpandSteps = Math.floor(6 + this.difficulty * 15 + Math.random() * 5);
      }
    } else if (this.state === BotState.Evade) {
      if (!this.shouldEvade(player, grid, allPlayers)) {
        this.state = player.trail.length > 2 ? BotState.Return : BotState.Expand;
      }
    }

    // Reset if been expanding too long with no trail (somehow on own territory still)
    if (onOwn && player.trail.length === 0 && this.state === BotState.Return) {
      this.state = BotState.Expand;
      this.expandSteps = 0;
    }

    if (this.changeTimer < this.changeInterval) return;
    this.changeTimer = 0;
    this.changeInterval = 200 + Math.random() * 400;

    let targetDir: Direction;

    switch (this.state) {
      case BotState.Expand:
        targetDir = this.pickExpandDirection(player, grid);
        break;
      case BotState.Return:
        targetDir = this.pickReturnDirection(player, grid);
        break;
      case BotState.Evade:
        targetDir = this.pickEvadeDirection(player, grid, allPlayers);
        break;
    }

    player.setDirection(targetDir);
  }

  private shouldEvade(player: Player, grid: Grid, allPlayers: Player[]): boolean {
    const gp = player.gridPosition();
    const checkRadius = 4;

    for (const other of allPlayers) {
      if (other.id === player.id || !other.alive) continue;
      const ogp = other.gridPosition();
      const dist = Math.abs(ogp.col - gp.col) + Math.abs(ogp.row - gp.row);

      if (dist < checkRadius && player.trail.length > 0) {
        return true;
      }
    }
    return false;
  }

  private pickExpandDirection(player: Player, grid: Grid): Direction {
    const gp = player.gridPosition();
    const dirs = this.getValidDirections(player);

    // Prefer directions that lead away from own territory
    const scoredDirs = dirs.map((dir) => {
      const vec = DIRECTION_VECTORS[dir];
      let score = Math.random() * 2;
      const lookAhead = 5;

      for (let i = 1; i <= lookAhead; i++) {
        const nc = gp.col + vec.x * i;
        const nr = gp.row + vec.y * i;

        if (!grid.inBounds(nc, nr)) {
          score -= 5;
          break;
        }
        if (grid.isOwnedBy(nc, nr, player.id)) {
          score -= 0.5;
        }
        if (grid.isTrailOf(nc, nr, player.id)) {
          score -= 10;
        }
        const cell = grid.get(nc, nr);
        if (cell >= TRAIL_CELL_OFFSET && cell - TRAIL_CELL_OFFSET !== player.id) {
          score -= 3;
        }
      }

      return { dir, score };
    });

    scoredDirs.sort((a, b) => b.score - a.score);
    return scoredDirs[0]?.dir ?? player.direction;
  }

  private pickReturnDirection(player: Player, grid: Grid): Direction {
    const gp = player.gridPosition();
    const dirs = this.getValidDirections(player);

    // Find nearest own territory cell
    let nearestDist = Infinity;
    let nearestPos: GridPosition | null = null;
    const searchRadius = 20;

    for (let dr = -searchRadius; dr <= searchRadius; dr++) {
      for (let dc = -searchRadius; dc <= searchRadius; dc++) {
        const c = gp.col + dc;
        const r = gp.row + dr;
        if (grid.inBounds(c, r) && grid.isOwnedBy(c, r, player.id)) {
          const dist = Math.abs(dc) + Math.abs(dr);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestPos = { col: c, row: r };
          }
        }
      }
    }

    if (!nearestPos) return this.pickExpandDirection(player, grid);

    const dx = nearestPos.col - gp.col;
    const dy = nearestPos.row - gp.row;

    // Prefer direction toward territory, avoiding own trail
    const scoredDirs = dirs.map((dir) => {
      const vec = DIRECTION_VECTORS[dir];
      let score = 0;

      if ((dx > 0 && vec.x > 0) || (dx < 0 && vec.x < 0)) score += 3;
      if ((dy > 0 && vec.y > 0) || (dy < 0 && vec.y < 0)) score += 3;

      // Avoid own trail
      const nc = gp.col + vec.x;
      const nr = gp.row + vec.y;
      if (grid.isTrailOf(nc, nr, player.id)) score -= 20;
      if (!grid.inBounds(nc, nr)) score -= 20;

      score += Math.random();
      return { dir, score };
    });

    scoredDirs.sort((a, b) => b.score - a.score);
    return scoredDirs[0]?.dir ?? player.direction;
  }

  private pickEvadeDirection(player: Player, grid: Grid, allPlayers: Player[]): Direction {
    const gp = player.gridPosition();
    const dirs = this.getValidDirections(player);

    // Move away from nearest threat
    let threatX = 0, threatY = 0;
    for (const other of allPlayers) {
      if (other.id === player.id || !other.alive) continue;
      const ogp = other.gridPosition();
      const dist = Math.abs(ogp.col - gp.col) + Math.abs(ogp.row - gp.row);
      if (dist < 6) {
        threatX += ogp.col - gp.col;
        threatY += ogp.row - gp.row;
      }
    }

    const scoredDirs = dirs.map((dir) => {
      const vec = DIRECTION_VECTORS[dir];
      let score = 0;

      // Move away from threat
      score -= vec.x * threatX + vec.y * threatY;

      const nc = gp.col + vec.x;
      const nr = gp.row + vec.y;
      if (grid.isTrailOf(nc, nr, player.id)) score -= 20;
      if (!grid.inBounds(nc, nr)) score -= 20;
      if (grid.isOwnedBy(nc, nr, player.id)) score += 2;

      score += Math.random();
      return { dir, score };
    });

    scoredDirs.sort((a, b) => b.score - a.score);
    return scoredDirs[0]?.dir ?? player.direction;
  }

  private getValidDirections(player: Player): Direction[] {
    const opposite = OPPOSITE_DIRECTION[player.direction];
    return [Direction.Up, Direction.Down, Direction.Left, Direction.Right].filter(
      (d) => d !== opposite,
    );
  }
}

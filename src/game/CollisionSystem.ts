import type { Grid } from './Grid';
import type { Player } from './Player';
import { GRID_SIZE, TRAIL_CELL_OFFSET } from './constants';

export interface KillEvent {
  killer: Player;
  victim: Player;
}

export class CollisionSystem {
  checkCollisions(players: Player[], grid: Grid): KillEvent[] {
    const kills: KillEvent[] = [];

    for (const player of players) {
      if (!player.alive) continue;

      const gp = player.gridPosition();

      // Boundary death
      if (gp.col < 0 || gp.col >= GRID_SIZE || gp.row < 0 || gp.row >= GRID_SIZE) {
        kills.push({ killer: player, victim: player });
        continue;
      }

      const cellValue = grid.get(gp.col, gp.row);

      // Check if stepped on someone else's trail
      if (cellValue >= TRAIL_CELL_OFFSET) {
        const trailOwnerId = cellValue - TRAIL_CELL_OFFSET;
        if (trailOwnerId !== player.id) {
          const victim = players.find((p) => p.id === trailOwnerId);
          if (victim && victim.alive) {
            kills.push({ killer: player, victim });
          }
        }
      }

      // Self-collision: player steps on own trail (but not on first few cells to avoid instant death)
      if (player.trail.length > 3) {
        // Check if current position matches any trail cell except the last 2
        for (let i = 0; i < player.trail.length - 2; i++) {
          const tc = player.trail[i];
          if (tc.col === gp.col && tc.row === gp.row) {
            kills.push({ killer: player, victim: player });
            break;
          }
        }
      }
    }

    // Check head-to-head collisions (two players on same cell)
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i];
        const b = players[j];
        if (!a.alive || !b.alive) continue;

        const ga = a.gridPosition();
        const gb = b.gridPosition();

        if (ga.col === gb.col && ga.row === gb.row) {
          // Both outside territory = both die
          const aOnOwn = a.isOnOwnTerritory(grid);
          const bOnOwn = b.isOnOwnTerritory(grid);

          if (!aOnOwn && !bOnOwn) {
            kills.push({ killer: a, victim: b });
            kills.push({ killer: b, victim: a });
          } else if (!aOnOwn) {
            kills.push({ killer: b, victim: a });
          } else if (!bOnOwn) {
            kills.push({ killer: a, victim: b });
          }
        }
      }
    }

    return kills;
  }
}

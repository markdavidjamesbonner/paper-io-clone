import { Grid } from './Grid';
import { Player } from './Player';
import { BotController } from './Bot';
import { Camera } from './Camera';
import { Renderer } from './Renderer';
import { Input } from './Input';
import { TerritorySystem } from './TerritorySystem';
import { CollisionSystem } from './CollisionSystem';
import type { GameState, GameStateListener, GridPosition, Skin, ScorePopup, KillEffect } from './types';
import {
  GRID_SIZE,
  CELL_SIZE,
  INITIAL_TERRITORY_RADIUS,
  BOT_COUNT,
  BOT_RESPAWN_DELAY,
  BOT_NAMES,
  SKINS,
} from './constants';

export class Game {
  grid: Grid;
  players: Player[] = [];
  humanPlayer!: Player;
  camera: Camera;
  renderer: Renderer;
  input: Input;
  territorySystem: TerritorySystem;
  collisionSystem: CollisionSystem;

  private botControllers: Map<number, BotController> = new Map();
  private botRespawnTimers: Map<number, number> = new Map();
  private running = false;
  private lastTime = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 20; // 20 ticks/sec
  private animFrameId = 0;
  private listeners: Set<GameStateListener> = new Set();
  private nextPlayerId = 0;
  private startTime = 0;
  private lastNotifyTime = 0;
  private readonly notifyInterval = 100; // Throttle React updates to ~10fps

  scorePopups: ScorePopup[] = [];
  killEffects: KillEffect[] = [];

  phase: 'menu' | 'playing' | 'dead' = 'menu';

  constructor(canvas: HTMLCanvasElement) {
    this.grid = new Grid();
    this.camera = new Camera();
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.territorySystem = new TerritorySystem();
    this.collisionSystem = new CollisionSystem();

    this.renderer.resize();
    this.camera.setViewport(this.renderer.width, this.renderer.height);

    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.camera.setViewport(this.renderer.width, this.renderer.height);
    });
  }

  subscribe(listener: GameStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }

  getState(): GameState {
    // Pre-compute territory counts once per frame instead of per-player
    const total = this.grid.totalCells();
    const percents = new Map<number, number>();
    for (const p of this.players) {
      percents.set(p.id, (this.grid.countTerritory(p.id) / total) * 100);
    }

    const sorted = [...this.players]
      .filter((p) => p.alive)
      .map((p) => ({
        name: p.name,
        percent: percents.get(p.id) ?? 0,
      }))
      .sort((a, b) => b.percent - a.percent);

    const humanPercent = this.humanPlayer ? (percents.get(this.humanPlayer.id) ?? 0) : 0;

    return {
      phase: this.phase,
      players: this.players.map((p) => ({
        id: String(p.id),
        name: p.name,
        skin: p.skin,
        position: p.position,
        direction: p.direction,
        trail: p.trail,
        alive: p.alive,
        kills: p.kills,
        territoryPercent: percents.get(p.id) ?? 0,
      })),
      humanPlayer: this.humanPlayer
        ? {
            id: String(this.humanPlayer.id),
            name: this.humanPlayer.name,
            skin: this.humanPlayer.skin,
            position: this.humanPlayer.position,
            direction: this.humanPlayer.direction,
            trail: this.humanPlayer.trail,
            alive: this.humanPlayer.alive,
            kills: this.humanPlayer.kills,
            territoryPercent: humanPercent,
          }
        : null,
      leaderboard: sorted.slice(0, 8),
      mapCoverage: humanPercent,
      timeSurvived: this.humanPlayer ? (performance.now() - this.startTime) / 1000 : 0,
    };
  }

  startGame(playerName: string, skin: Skin): void {
    // Reset
    this.grid = new Grid();
    this.players = [];
    this.botControllers.clear();
    this.botRespawnTimers.clear();
    this.scorePopups = [];
    this.killEffects = [];
    this.nextPlayerId = 0;

    // Create human player near center
    const centerCol = Math.floor(GRID_SIZE / 2);
    const centerRow = Math.floor(GRID_SIZE / 2);
    this.humanPlayer = this.createPlayer(playerName, skin, centerCol, centerRow, false);
    this.input.bind(this.humanPlayer);

    // Create bots
    for (let i = 0; i < BOT_COUNT; i++) {
      this.spawnBot();
    }

    this.phase = 'playing';
    this.startTime = performance.now();
    this.camera.follow(this.humanPlayer.position, true);
    this.input.attach();

    if (!this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this.accumulator = 0;
      this.loop(this.lastTime);
    }

    this.notify();
  }

  private createPlayer(name: string, skin: Skin, col: number, row: number, isBot: boolean): Player {
    const id = this.nextPlayerId++;
    const player = new Player(id, name, skin, col, row, isBot);
    this.grid.spawnTerritory(col, row, INITIAL_TERRITORY_RADIUS, id);
    this.players.push(player);
    return player;
  }

  private spawnBot(): Player {
    const margin = INITIAL_TERRITORY_RADIUS + 5;
    const col = margin + Math.floor(Math.random() * (GRID_SIZE - 2 * margin));
    const row = margin + Math.floor(Math.random() * (GRID_SIZE - 2 * margin));
    const name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    const difficulty = 0.3 + Math.random() * 0.5;

    const bot = this.createPlayer(name, skin, col, row, true);
    this.botControllers.set(bot.id, new BotController(difficulty));
    return bot;
  }

  stop(): void {
    this.running = false;
    this.input.detach();
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
  }

  /** Starts the menu animation loop (bots playing in background). */
  startMenuAnimation(): void {
    this.grid = new Grid();
    this.players = [];
    this.botControllers.clear();
    this.nextPlayerId = 0;
    this.scorePopups = [];
    this.killEffects = [];

    for (let i = 0; i < BOT_COUNT; i++) {
      this.spawnBot();
    }

    this.phase = 'menu';

    // Center camera on map center
    this.camera.follow(
      { x: (GRID_SIZE * CELL_SIZE) / 2, y: (GRID_SIZE * CELL_SIZE) / 2 },
      true,
    );

    if (!this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this.accumulator = 0;
      this.loop(this.lastTime);
    }
  }

  private loop = (time: number): void => {
    if (!this.running) return;

    const dt = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;
    this.accumulator += dt;

    // Fixed timestep updates
    while (this.accumulator >= this.fixedDt) {
      this.tick(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    // Render at screen refresh rate
    this.renderer.render(
      this.grid,
      this.players,
      this.camera,
      this.scorePopups,
      this.killEffects,
      time,
    );

    // Update camera
    if (this.phase === 'playing' && this.humanPlayer?.alive) {
      this.camera.follow(this.humanPlayer.position);
    } else if (this.phase === 'menu' && this.players.length > 0) {
      // Follow a random alive bot in menu
      const aliveBots = this.players.filter((p) => p.alive);
      if (aliveBots.length > 0) {
        this.camera.follow(aliveBots[0].position);
      }
    }

    // Clean up old effects
    this.scorePopups = this.scorePopups.filter((p) => time - p.createdAt < 1500);
    this.killEffects = this.killEffects.filter((e) => time - e.createdAt < 800);

    // Throttled React state sync
    if (time - this.lastNotifyTime > this.notifyInterval) {
      this.lastNotifyTime = time;
      this.notify();
    }

    this.animFrameId = requestAnimationFrame(this.loop);
  };

  private tick(dt: number): void {
    // Update bots AI
    for (const player of this.players) {
      if (!player.alive || !player.isBot) continue;
      const controller = this.botControllers.get(player.id);
      controller?.update(player, this.grid, this.players, dt);
    }

    // Phase 1: Move all players, record who entered a new cell
    const moveResults = new Map<number, { enteredNewCell: boolean; newCell: GridPosition }>();
    for (const player of this.players) {
      if (!player.alive) continue;
      moveResults.set(player.id, player.update(dt, this.grid));
    }

    // Phase 2: Check collisions BEFORE laying trail (so existing trail cells aren't overwritten)
    const kills = this.collisionSystem.checkCollisions(this.players, this.grid);
    for (const { killer, victim } of kills) {
      if (!victim.alive) continue;

      if (victim.trail.length > 0) {
        this.killEffects.push({
          playerId: String(victim.id),
          positions: [...victim.trail],
          opacity: 1,
          createdAt: performance.now(),
        });
      }

      this.grid.clearTrail(victim.id);
      this.grid.clearPlayer(victim.id);
      victim.die();
      victim.trail = [];

      if (killer.id !== victim.id) {
        killer.kills++;
        const kp = killer.gridPosition();
        killer.killMarkers.set(`${kp.col},${kp.row}`, victim.skin.trail);
      }

      if (victim === this.humanPlayer) {
        this.phase = 'dead';
        this.notify();
      }

      if (victim.isBot) {
        this.botRespawnTimers.set(victim.id, performance.now() + BOT_RESPAWN_DELAY);
      }
    }

    // Phase 3: Update trails and territory for surviving players
    for (const player of this.players) {
      if (!player.alive) continue;
      const result = moveResults.get(player.id);
      if (!result?.enteredNewCell) continue;

      const { newCell } = result;
      const onOwn = this.grid.isOwnedBy(newCell.col, newCell.row, player.id);

      if (onOwn && player.trail.length > 0) {
        const captured = this.territorySystem.captureTerritory(player, this.grid);
        if (captured.length > 0) {
          const percent = ((captured.length / this.grid.totalCells()) * 100).toFixed(1);
          this.scorePopups.push({
            x: player.position.x,
            y: player.position.y,
            text: `+${percent}%`,
            opacity: 1,
            createdAt: performance.now(),
          });
        }
      } else if (!onOwn) {
        this.territorySystem.updateTrail(player, this.grid);
      }
    }

    // Handle bot respawns
    const now = performance.now();
    for (const [botId, respawnTime] of this.botRespawnTimers) {
      if (now >= respawnTime) {
        this.botRespawnTimers.delete(botId);
        const bot = this.players.find((p) => p.id === botId);
        if (bot) {
          bot.respawn(this.grid);
        }
      }
    }

    // Keep bot count stable in menu mode
    if (this.phase === 'menu') {
      const aliveBots = this.players.filter((p) => p.alive && p.isBot).length;
      if (aliveBots < BOT_COUNT - 2) {
        this.spawnBot();
      }
    }
  }
}

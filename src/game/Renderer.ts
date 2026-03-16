import type { Camera } from './Camera';
import type { Grid } from './Grid';
import type { Player } from './Player';
import type { ScorePopup, KillEffect } from './types';
import {
  CELL_SIZE,
  MAP_SIZE,
  GRID_SIZE,
  PLAYER_SIZE,
  EMPTY_CELL,
  TRAIL_CELL_OFFSET,
  BACKGROUND_COLOR,
  GRID_LINE_COLOR,
  BORDER_COLOR,
  MINIMAP_SIZE,
  MINIMAP_PADDING,
  DIRECTION_VECTORS,
} from './constants';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: OffscreenCanvas;
  private minimapCtx: OffscreenCanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.minimapCanvas = new OffscreenCanvas(MINIMAP_SIZE, MINIMAP_SIZE);
    this.minimapCtx = this.minimapCanvas.getContext('2d')!;
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);
  }

  get width(): number {
    return this.canvas.getBoundingClientRect().width;
  }

  get height(): number {
    return this.canvas.getBoundingClientRect().height;
  }

  render(
    grid: Grid,
    players: Player[],
    camera: Camera,
    scorePopups: ScorePopup[],
    killEffects: KillEffect[],
    now: number,
  ): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, w, h);

    const range = camera.visibleRange(CELL_SIZE);

    // Territory cells
    this.drawTerritory(grid, camera, range, players);

    // Grid lines
    this.drawGridLines(camera, range, w, h);

    // Trails
    this.drawTrails(grid, camera, range, players, now);

    // Kill effects
    this.drawKillEffects(killEffects, camera, now);

    // Players
    for (const player of players) {
      if (!player.alive) continue;
      this.drawPlayer(player, camera);
    }

    // Map border
    this.drawMapBorder(camera, w, h);

    // Score popups
    this.drawScorePopups(scorePopups, camera, now);

    // Minimap
    this.drawMinimap(grid, players, w, h);
  }

  private drawTerritory(
    grid: Grid,
    camera: Camera,
    range: ReturnType<Camera['visibleRange']>,
    players: Player[],
  ): void {
    const ctx = this.ctx;

    const skinMap = new Map<number, string>();
    for (const p of players) {
      skinMap.set(p.id, p.skin.territory);
    }

    for (let row = range.minRow; row < range.maxRow; row++) {
      for (let col = range.minCol; col < range.maxCol; col++) {
        const cell = grid.get(col, row);
        if (cell === EMPTY_CELL || cell >= TRAIL_CELL_OFFSET) continue;

        const color = skinMap.get(cell);
        if (!color) continue;

        const screen = camera.worldToScreen(col * CELL_SIZE, row * CELL_SIZE);
        ctx.fillStyle = color;
        ctx.fillRect(screen.x, screen.y, CELL_SIZE, CELL_SIZE);
      }
    }
  }

  private drawGridLines(
    camera: Camera,
    range: ReturnType<Camera['visibleRange']>,
    w: number,
    h: number,
  ): void {
    const ctx = this.ctx;
    ctx.strokeStyle = GRID_LINE_COLOR;
    ctx.lineWidth = 0.5;

    ctx.beginPath();
    for (let col = range.minCol; col <= range.maxCol; col++) {
      const screen = camera.worldToScreen(col * CELL_SIZE, 0);
      ctx.moveTo(screen.x, 0);
      ctx.lineTo(screen.x, h);
    }
    for (let row = range.minRow; row <= range.maxRow; row++) {
      const screen = camera.worldToScreen(0, row * CELL_SIZE);
      ctx.moveTo(0, screen.y);
      ctx.lineTo(w, screen.y);
    }
    ctx.stroke();
  }

  private drawTrails(
    grid: Grid,
    camera: Camera,
    range: ReturnType<Camera['visibleRange']>,
    players: Player[],
    now: number,
  ): void {
    const ctx = this.ctx;
    const pulse = 0.6 + 0.2 * Math.sin(now / 200);

    const trailColorMap = new Map<number, string>();
    for (const p of players) {
      trailColorMap.set(p.id + TRAIL_CELL_OFFSET, p.skin.trail);
    }

    for (let row = range.minRow; row < range.maxRow; row++) {
      for (let col = range.minCol; col < range.maxCol; col++) {
        const cell = grid.get(col, row);
        if (cell < TRAIL_CELL_OFFSET) continue;

        const color = trailColorMap.get(cell);
        if (!color) continue;

        const screen = camera.worldToScreen(col * CELL_SIZE, row * CELL_SIZE);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = color;
        ctx.fillRect(screen.x + 1, screen.y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        ctx.globalAlpha = 1;
      }
    }

    // Kill markers: diamond pip in victim's color on the killer's trail
    const half = CELL_SIZE / 2;
    for (const p of players) {
      if (p.killMarkers.size === 0) continue;
      for (const [key, color] of p.killMarkers) {
        const [c, r] = key.split(',');
        const col = Number(c);
        const row = Number(r);
        if (col < range.minCol || col >= range.maxCol || row < range.minRow || row >= range.maxRow) continue;

        const screen = camera.worldToScreen(col * CELL_SIZE, row * CELL_SIZE);
        const cx = screen.x + half;
        const cy = screen.y + half;
        const sz = half * 0.6;

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx, cy - sz);
        ctx.lineTo(cx + sz, cy);
        ctx.lineTo(cx, cy + sz);
        ctx.lineTo(cx - sz, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawPlayer(player: Player, camera: Camera): void {
    const ctx = this.ctx;
    const screen = camera.worldToScreen(player.position.x, player.position.y);
    const halfSize = PLAYER_SIZE / 2;

    // Player body
    ctx.fillStyle = player.skin.primary;
    ctx.shadowColor = player.skin.primary;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(screen.x - halfSize, screen.y - halfSize, PLAYER_SIZE, PLAYER_SIZE, 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Direction indicator
    const vec = DIRECTION_VECTORS[player.direction];
    ctx.fillStyle = player.skin.secondary;
    const dotX = screen.x + vec.x * halfSize * 0.5;
    const dotY = screen.y + vec.y * halfSize * 0.5;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
    ctx.fill();

    // Name label
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(player.name, screen.x, screen.y - halfSize - 6);
  }

  private drawMapBorder(camera: Camera, w: number, h: number): void {
    const ctx = this.ctx;
    const tl = camera.worldToScreen(0, 0);
    const br = camera.worldToScreen(MAP_SIZE, MAP_SIZE);

    ctx.strokeStyle = BORDER_COLOR;
    ctx.lineWidth = 4;
    ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
  }

  private drawScorePopups(popups: ScorePopup[], camera: Camera, now: number): void {
    const ctx = this.ctx;
    for (const popup of popups) {
      const age = (now - popup.createdAt) / 1000;
      const alpha = Math.max(0, 1 - age / 1.5);
      const screen = camera.worldToScreen(popup.x, popup.y - age * 40);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(popup.text, screen.x, screen.y);
      ctx.globalAlpha = 1;
    }
  }

  private drawKillEffects(effects: KillEffect[], camera: Camera, now: number): void {
    const ctx = this.ctx;
    for (const effect of effects) {
      const age = (now - effect.createdAt) / 1000;
      const alpha = Math.max(0, 1 - age / 0.8);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(255,50,50,0.6)';
      for (const cell of effect.positions) {
        const screen = camera.worldToScreen(cell.col * CELL_SIZE, cell.row * CELL_SIZE);
        const expand = age * 4;
        ctx.fillRect(
          screen.x - expand,
          screen.y - expand,
          CELL_SIZE + expand * 2,
          CELL_SIZE + expand * 2,
        );
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawMinimap(grid: Grid, players: Player[], canvasW: number, canvasH: number): void {
    const mCtx = this.minimapCtx;
    const size = MINIMAP_SIZE;
    const scale = size / GRID_SIZE;

    // Clear
    mCtx.fillStyle = 'rgba(20,20,40,0.85)';
    mCtx.fillRect(0, 0, size, size);

    // Downsampled territory -- sample every few cells
    const step = Math.max(1, Math.floor(GRID_SIZE / size));
    for (let r = 0; r < GRID_SIZE; r += step) {
      for (let c = 0; c < GRID_SIZE; c += step) {
        const cell = grid.get(c, r);
        if (cell === EMPTY_CELL || cell >= TRAIL_CELL_OFFSET) continue;

        const player = players.find((p) => p.id === cell);
        if (!player) continue;

        mCtx.fillStyle = player.skin.primary;
        mCtx.fillRect(
          Math.floor(c * scale),
          Math.floor(r * scale),
          Math.ceil(step * scale),
          Math.ceil(step * scale),
        );
      }
    }

    // Player dots
    for (const p of players) {
      if (!p.alive) continue;
      const px = (p.position.x / (GRID_SIZE * CELL_SIZE)) * size;
      const py = (p.position.y / (GRID_SIZE * CELL_SIZE)) * size;

      mCtx.fillStyle = p.isBot ? p.skin.primary : '#fff';
      mCtx.beginPath();
      mCtx.arc(px, py, p.isBot ? 2 : 3, 0, Math.PI * 2);
      mCtx.fill();
    }

    // Draw minimap onto main canvas
    const ctx = this.ctx;
    const mx = canvasW - size - MINIMAP_PADDING;
    const my = canvasH - size - MINIMAP_PADDING;

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx - 1, my - 1, size + 2, size + 2);
    ctx.drawImage(this.minimapCanvas, mx, my);
  }
}

import { Direction } from './types';
import type { Player } from './Player';

export class Input {
  private player: Player | null = null;
  private attached = false;
  private touchStartX = 0;
  private touchStartY = 0;
  private readonly SWIPE_THRESHOLD = 30;

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.player) return;

    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        this.player.setDirection(Direction.Up);
        e.preventDefault();
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        this.player.setDirection(Direction.Down);
        e.preventDefault();
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        this.player.setDirection(Direction.Left);
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        this.player.setDirection(Direction.Right);
        e.preventDefault();
        break;
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    const touch = e.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (!this.player) return;
    const touch = e.touches[0];
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;

    if (Math.abs(dx) < this.SWIPE_THRESHOLD && Math.abs(dy) < this.SWIPE_THRESHOLD) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.player.setDirection(dx > 0 ? Direction.Right : Direction.Left);
    } else {
      this.player.setDirection(dy > 0 ? Direction.Down : Direction.Up);
    }

    // Reset start point for continuous swiping
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    e.preventDefault();
  };

  bind(player: Player): void {
    this.player = player;
  }

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    window.addEventListener('touchmove', this.handleTouchMove, { passive: false });
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('touchstart', this.handleTouchStart);
    window.removeEventListener('touchmove', this.handleTouchMove);
  }
}

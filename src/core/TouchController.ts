import { prop, reactive } from "@vicimpa/decorators";
import type { Game } from "./Game";

export type TouchOptions = {
  step: number;
  deadzone: number;
  tapTime: number;
  tapDist: number;
  holdDist: number;
  flickTime: number;
  flickDist: number;
};

const INTERACTIVE = 'button, a, input, textarea, select, .modal, .range';

@reactive()
export class TouchController {
  @prop options: TouchOptions = {
    step: 26,
    deadzone: 8,
    tapTime: 250,
    tapDist: 12,
    holdDist: 60,
    flickTime: 250,
    flickDist: 48,
  };

  attach(target: Window | HTMLElement, game: Game) {
    let active = false;
    let axis: 'x' | 'y' | null = null;
    let moved = false;
    let startX = 0, startY = 0, startT = 0;
    let refX = 0, refY = 0;

    const onStart = (e: TouchEvent) => {
      if (game.isEnd || game.isStop) return;
      if ((e.target as HTMLElement)?.closest?.(INTERACTIVE)) return;

      if (e.touches.length >= 2) {
        active = false;
        game.pause();
        return;
      }

      const t = e.touches[0];
      active = true;
      axis = null;
      moved = false;
      startX = refX = t.clientX;
      startY = refY = t.clientY;
      startT = performance.now();
    };

    const onMove = (e: TouchEvent) => {
      if (!active) return;

      const { step, deadzone } = this.options;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!axis) {
        if (Math.abs(dx) < deadzone && Math.abs(dy) < deadzone) return;
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }

      e.preventDefault();

      if (axis === 'x') {
        while (t.clientX - refX >= step) { game.move(1, 0); refX += step; moved = true; }
        while (refX - t.clientX >= step) { game.move(-1, 0); refX -= step; moved = true; }
      } else {
        while (t.clientY - refY >= step) { game.move(0, -1); refY += step; moved = true; }
      }
    };

    const onEnd = (e: TouchEvent) => {
      if (!active) return;
      active = false;

      const { tapTime, tapDist, holdDist, flickTime, flickDist } = this.options;
      const t = e.changedTouches[0];
      const dt = performance.now() - startT;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      const adx = Math.abs(dx), ady = Math.abs(dy);

      if (!moved && dt < tapTime && adx < tapDist && ady < tapDist)
        return void game.rotate();

      if (dy < 0 && ady > holdDist && ady > adx)
        return void game.hold();

      if (dy > flickDist && ady > adx && dt < flickTime)
        return void game.dash();
    };

    target.addEventListener('touchstart', onStart as EventListener, { passive: true });
    target.addEventListener('touchmove', onMove as EventListener, { passive: false });
    target.addEventListener('touchend', onEnd as EventListener, { passive: true });
    target.addEventListener('touchcancel', onEnd as EventListener, { passive: true });

    return () => {
      target.removeEventListener('touchstart', onStart as EventListener);
      target.removeEventListener('touchmove', onMove as EventListener);
      target.removeEventListener('touchend', onEnd as EventListener);
      target.removeEventListener('touchcancel', onEnd as EventListener);
    };
  }
}

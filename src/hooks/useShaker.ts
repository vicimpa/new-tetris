import type { Game } from "&core/Game";
import type { Direction } from "&core/HeldMotion";
import { effects } from "&data/config";
import { filter } from "&utils/filter";
import { dispose } from "&utils/function";
import { looper } from "&utils/looper";
import { clamp, rand } from "&utils/math";
import { useEffect, type RefObject } from "react";
import { effect, signal, untracked } from "@preact/signals-react";

type Movement = { horizontal: Direction; softDrop: boolean };

export function useShaker(game: Game, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    const board = target.querySelector<HTMLElement>('.board-shell');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let stopLoop: (() => void) | undefined;
    let y = 0;
    let rumble = 0;
    let lean = 0;
    let depth = 0;
    let phase = 0;
    let pushX = 0;
    let pushY = 0;
    let wallX = 0;
    let wallY = 0;
    let heldX = 0;
    let heldY = 0;
    let releaseX = 0;
    let releaseY = 0;
    let noiseX = filter(3);
    let noiseY = filter(3);

    const reset = () => {
      stopLoop?.();
      stopLoop = undefined;
      y = rumble = lean = depth = phase = 0;
      pushX = pushY = wallX = wallY = releaseX = releaseY = 0;
      noiseX = filter(3);
      noiseY = filter(3);
      delete target.dataset.shaking;
      target.style.removeProperty('--shake-x');
      target.style.removeProperty('--shake-y');
      target.style.removeProperty('--shake-pitch');
      target.style.removeProperty('--shake-yaw');
      target.style.removeProperty('--shake-depth');
    };

    const enabled = () => !motion.matches && effects.shaker.peek() > 0;
    const run = () => {
      if (stopLoop) return;
      const scale = clamp((board?.clientWidth ?? 280) / 280, .52, 1.2);
      target.dataset.shaking = '';
      stopLoop = looper((delta, time) => {
        const strength = effects.shaker.peek() * scale;
        const ease = 1 - Math.exp(-delta / 36);
        if (time >= releaseX) wallX = 0;
        if (time >= releaseY) wallY = 0;
        const targetX = heldX || wallX;
        const targetY = heldY || wallY;
        pushX += (targetX - pushX) * ease;
        pushY += (targetY - pushY) * ease;
        const remaining = Math.abs(y) + rumble + Math.abs(lean) + depth + Math.abs(pushX) + Math.abs(pushY);
        if (!strength || motion.matches || (remaining < .3 && !targetX && !targetY)) {
          reset();
          return;
        }

        const rebound = Math.cos(phase);
        const px = (pushX + noiseX(rand(-rumble, rumble))) * strength;
        const py = (pushY + y * rebound + noiseY(rand(-rumble, rumble))) * strength;
        const pitch = clamp(-y * rebound * .18 * strength, -6, 6);
        const yaw = clamp((lean * rebound + pushX * .19) * strength, -5, 5);
        target.style.setProperty('--shake-x', `${px.toFixed(2)}px`);
        target.style.setProperty('--shake-y', `${py.toFixed(2)}px`);
        target.style.setProperty('--shake-pitch', `${pitch.toFixed(2)}deg`);
        target.style.setProperty('--shake-yaw', `${yaw.toFixed(2)}deg`);
        target.style.setProperty('--shake-depth', `${Math.min(42, depth * strength).toFixed(2)}px`);
        const damping = Math.exp(-delta / 91);
        y *= damping;
        lean *= damping;
        depth *= Math.exp(-delta / 106);
        rumble *= Math.exp(-delta / 76);
        phase += delta * .039;
      }, 100, 'shake');
    };

    const kick = (dy: number, noise: number, side = 0) => {
      if (!enabled()) return;
      y = clamp(y + dy, -54, 54);
      rumble = Math.min(56, rumble + noise);
      lean = clamp(lean + side * 4.6, -5, 5);
      depth = Math.min(44, depth + Math.abs(dy) * .73 + noise * .18);
      phase = 0;
      run();
    };

    const sources = new Map<object, Movement>();
    const intent = signal<Movement>({ horizontal: 0, softDrop: false });

    const stopContact = effect(() => {
      heldX = heldY = 0;
      const { horizontal, softDrop } = intent.value;
      if ((!horizontal && !softDrop) || game.isStop || game.isEnd || !game.now) return;
      const { now, x, y, map } = game;
      if (horizontal && now.collide(x + horizontal, y, map)) heldX = horizontal * 6;
      if (softDrop && now.collide(x, y - 1, map)) heldY = 4;
      if (heldX || heldY) untracked(() => { if (enabled()) run(); });
    });

    return dispose(stopContact, reset, game.subscribeMany({
      setHeldMovement(input, horizontal, softDrop) {
        if (horizontal || softDrop) sources.set(input, { horizontal, softDrop });
        else sources.delete(input);

        let nextHorizontal: Direction = 0;
        let nextSoftDrop = false;
        for (const state of sources.values()) {
          nextHorizontal = state.horizontal || nextHorizontal;
          nextSoftDrop ||= state.softDrop;
        }
        const previous = intent.peek();
        if (previous.horizontal !== nextHorizontal || previous.softDrop !== nextSoftDrop) {
          intent.value = { horizontal: nextHorizontal, softDrop: nextSoftDrop };
        }
      },
      move(dx, dy, moved) {
        if (game.isStop || game.isEnd || (!dx && !dy) || !enabled()) return;
        const { horizontal, softDrop } = intent.peek();
        const release = performance.now() + 85;
        if (dx) {
          wallX = moved || horizontal === Math.sign(dx) ? 0 : Math.sign(dx) * 6;
          releaseX = release;
        }
        if (dy) {
          wallY = moved || (softDrop && dy < 0) ? 0 : -Math.sign(dy) * 4;
          releaseY = release;
        }
        if (wallX || wallY) run();
      },
      fix(locked) {
        if (locked) kick(4.5, 2.3);
      },
      dropLines(_map, rows) {
        if (rows.size) kick(-3 * rows.size, 5 + 5.5 * rows.size);
      },
      dash(drop) {
        if (!drop) return;
        const [piece, x, y, landing] = drop;
        const distance = y - landing;
        if (distance <= 0) return;
        const { left, width } = piece.rect();
        const side = 2 * (x + left + width / 2) / game.width - 1;
        kick(Math.min(28, 6 + distance * 1.25), 4 + distance * .22, side);
      },
      finish(result) {
        if (result === 'lost') kick(30, 46);
      },
    }));
  }, [game, ref]);
}

import type { Figure } from "./Figure";
import type { Game } from "./Game";

type Gesture = {
  pointer: number;
  figure: Figure;
  x: number;
  y: number;
  time: number;
  step: number;
  axis: 'x' | 'y' | null;
  lastX: number;
  distanceY: number;
  softSteps: number;
};

const TAP_TIME = 260;
const FLICK_TIME = 180;

export class TouchController {
  attach(target: HTMLElement, game: Game) {
    let gesture: Gesture | null = null;
    let softTimer: number | undefined;

    const clear = () => {
      window.clearTimeout(softTimer);
      softTimer = undefined;
      gesture = null;
    };

    const matches = (drag: Gesture) => drag === gesture && drag.figure === game.now && !game.isStop && !game.isEnd;

    const softDrop = (drag: Gesture) => {
      if (!matches(drag)) return;
      const steps = Math.floor(drag.distanceY / drag.step);
      while (drag.softSteps < steps) {
        game.move(0, -1);
        drag.softSteps++;
      }
    };

    const onStart = (event: PointerEvent) => {
      const { pointerId, pointerType, clientX, clientY, timeStamp } = event;
      if (pointerType === 'mouse' || game.isEnd || game.isStop || !game.now) return;
      if (gesture && gesture.pointer !== pointerId) {
        clear();
        game.pause();
        return;
      }
      if (!event.isPrimary) return;

      target.setPointerCapture(pointerId);
      gesture = {
        pointer: pointerId, figure: game.now, x: clientX, y: clientY, time: timeStamp,
        step: Math.max(12, target.clientWidth / game.width * .8), axis: null,
        lastX: clientX, distanceY: 0, softSteps: 0,
      };
    };

    const read = (drag: Gesture, event: PointerEvent) => {
      const dx = event.clientX - drag.x;
      const dy = drag.distanceY = event.clientY - drag.y;
      if (!drag.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 7)
        drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';

      if (drag.axis === 'x') {
        let distance = event.clientX - drag.lastX;
        while (Math.abs(distance) >= drag.step) {
          const direction = Math.sign(distance);
          game.move(direction, 0);
          drag.lastX += direction * drag.step;
          distance = event.clientX - drag.lastX;
        }
      }
      return dy;
    };

    const onMove = (event: PointerEvent) => {
      const drag = gesture;
      if (!drag || drag.pointer !== event.pointerId || !matches(drag)) return;
      read(drag, event);
      if (drag.axis !== 'y') return;

      const remaining = FLICK_TIME - (event.timeStamp - drag.time);
      if (remaining <= 0) {
        softDrop(drag);
      } else if (softTimer === undefined) {
        softTimer = window.setTimeout(() => {
          softTimer = undefined;
          softDrop(drag);
        }, remaining);
      }
    };

    const onEnd = (event: PointerEvent) => {
      const drag = gesture;
      if (!drag || drag.pointer !== event.pointerId) return;
      if (matches(drag)) {
        const dy = read(drag, event);
        const elapsed = event.timeStamp - drag.time;
        if (!drag.axis && elapsed < TAP_TIME) game.rotate(1);
        else if (drag.axis === 'y') {
          if (dy <= -Math.max(34, drag.step * 1.7) && !drag.softSteps) game.hold();
          else if (dy >= Math.max(32, drag.step * 1.85) && elapsed < FLICK_TIME && !drag.softSteps) game.dash();
          else softDrop(drag);
        }
      }
      clear();
    };

    const onCancel = ({ pointerId }: PointerEvent) => {
      if (gesture?.pointer === pointerId) clear();
    };

    target.addEventListener('pointerdown', onStart);
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onEnd);
    target.addEventListener('pointercancel', onCancel);
    target.addEventListener('lostpointercapture', onCancel);
    return () => {
      clear();
      target.removeEventListener('pointerdown', onStart);
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onEnd);
      target.removeEventListener('pointercancel', onCancel);
      target.removeEventListener('lostpointercapture', onCancel);
    };
  }
}

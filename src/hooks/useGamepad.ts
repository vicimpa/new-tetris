import type { Game } from "&core/Game";
import { GamepadController, type GamepadStatus, type MenuInput } from "&core/GamepadController";
import { useEffect, useMemo, useState, type RefObject } from "react";
import { useLooper } from "./useLooper";
import { readRepeatTiming } from "&data/config";

function navigate(root: HTMLElement, dialog: HTMLDialogElement | undefined, input: MenuInput, togglePause: () => void, canResume: boolean) {
  root.dataset.input = 'gamepad';

  if (input === 'back') {
    if (dialog) dialog.close();
    else if (canResume) togglePause();
    return;
  }
  if (input === 'start') {
    if (!dialog) root.querySelector<HTMLButtonElement>('.primary-action')?.click();
    return;
  }

  const item = document.activeElement;
  if (item instanceof HTMLInputElement && item.type === 'range' && dialog?.contains(item)) {
    if (input === 'left' || input === 'right') {
      item.stepUp(input === 'right' ? 1 : -1);
      item.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
  }

  const room = dialog ?? root;
  const selector = dialog ? 'button:not([disabled]), input[type="range"]:not([disabled])'
    : '.board-overlay button:not([disabled]), .toolbar > button:not([disabled])';
  const controls = [...room.querySelectorAll<HTMLButtonElement | HTMLInputElement>(selector)]
    .filter(element => element.getClientRects().length && getComputedStyle(element).visibility === 'visible');
  if (!controls.length) return;

  const index = controls.findIndex(control => control === item);
  if (input === 'select') {
    (index === -1 ? controls[0] : controls[index]).click();
    return;
  }

  const direction = input === 'up' || input === 'left' ? -1 : 1;
  const next = index < 0 ? 0 : (index + direction + controls.length) % controls.length;
  controls[next].focus();
}

export function useGamepad(game: Game, root: RefObject<HTMLElement | null>, togglePause: () => void, gameplay = true, replayEnded = false) {
  const reader = useMemo(() => new GamepadController(readRepeatTiming), []);
  const [status, setStatus] = useState<GamepadStatus>('waiting');

  useEffect(() => {
    const reset = () => { if (root.current) delete root.current.dataset.input; };
    window.addEventListener('pointerdown', reset, true);
    window.addEventListener('keydown', reset, true);
    return () => {
      window.removeEventListener('pointerdown', reset, true);
      window.removeEventListener('keydown', reset, true);
    };
  }, [root]);

  useLooper((_delta, now) => {
    const element = root.current;
    if (!element || document.hidden || !document.hasFocus()) return;
    const inMenu = game.isStop || game.isEnd || replayEnded;
    const dialog = inMenu ? [...element.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1) : undefined;
    const next = reader.update(game, now, inMenu, input => (
      navigate(element, dialog, input, togglePause, game.hasStarted && game.isStop && !game.isEnd && !replayEnded)
    ), gameplay);
    if (next !== status) setStatus(next);
  }, { maxDelta: Infinity, task: 'gamepad' });

  return status;
}

import type { Game } from "&core/Game";
import { HeldMotion, type Direction } from "&core/HeldMotion";
import { readRepeatTiming } from "&data/config";
import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { useEvent } from "&hooks/useEvent";
import { useLooper } from "&hooks/useLooper";

function TouchButton({ label, children, action, disabled, className, onHeldChange }: {
  label: string;
  children: ReactNode;
  action: () => unknown;
  disabled: boolean;
  className?: string;
  onHeldChange?: (held: boolean) => void;
}) {
  const pointer = useRef<number | null>(null);
  const handled = useRef(false);
  const releaseHold = useRef<() => void>(undefined);
  const run = useEvent(action);

  function stop() {
    pointer.current = null;
    releaseHold.current?.();
    releaseHold.current = undefined;
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    if (pointer.current === event.pointerId) stop();
  }

  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <button
      className={className}
      disabled={disabled}
      aria-label={label}
      onPointerDown={event => {
        if (event.pointerType === 'mouse') {
          handled.current = false;
          return;
        }
        if (pointer.current !== null) return;
        event.preventDefault();
        pointer.current = event.pointerId;
        handled.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        if (onHeldChange) {
          onHeldChange(true);
          releaseHold.current = () => onHeldChange(false);
        } else run();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onClick={event => {
        if (!handled.current || event.detail === 0) run();
        handled.current = false;
      }}
    >
      {children}
    </button>
  );
}

export function TouchPad({ game }: { game: Game }) {
  useSignals();
  const stopped = game.isStop || game.isEnd;
  const controls = useMemo(() => ({ motion: new HeldMotion(readRepeatTiming), held: new Set<Direction>() }), [game]);
  const { motion, held } = controls;
  useEffect(() => () => { held.clear(); motion.reset(); }, [held, motion]);
  useLooper((_delta, now) => motion.update(game, now), { maxDelta: Infinity, enabled: !stopped, task: 'touch' });

  function hold(direction: Direction, pressed: boolean) {
    if (pressed) held.add(direction);
    else held.delete(direction);
    let horizontal: Direction = 0;
    for (const button of held) {
      if (button) horizontal = button;
    }
    motion.set(game, horizontal, held.has(0));
  }

  return (
    <div className="touch-pad" aria-label="Touch controls" role="group">
      <div className="touch-movement" role="group" aria-label="Movement">
        <TouchButton label="Move left" action={() => game.move(-1, 0)} disabled={stopped}
          onHeldChange={pressed => hold(-1, pressed)}>←</TouchButton>
        <TouchButton label="Move right" action={() => game.move(1, 0)} disabled={stopped}
          onHeldChange={pressed => hold(1, pressed)}>→</TouchButton>
        <TouchButton className="touch-soft" label="Soft drop" action={() => game.move(0, -1)} disabled={stopped}
          onHeldChange={pressed => hold(0, pressed)}>
          <span aria-hidden="true">↓</span> Soft
        </TouchButton>
      </div>
      <div className="touch-actions" role="group" aria-label="Piece actions">
        <TouchButton label="Rotate left" action={() => game.rotate(-1)} disabled={stopped}>↶</TouchButton>
        <TouchButton label="Rotate right" action={() => game.rotate(1)} disabled={stopped}>↷</TouchButton>
        <TouchButton label="Hold" action={() => game.hold()} disabled={stopped || !game.canHold}>Hold</TouchButton>
        <TouchButton className="touch-drop" label="Drop" action={() => game.dash()} disabled={stopped}>Drop</TouchButton>
      </div>
    </div>
  );
}

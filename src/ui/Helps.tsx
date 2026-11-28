import type { Controller } from "&core/Controller";
import type { GamepadStatus } from "&core/GamepadController";
import { keyCode } from "&utils/keyCode";
import { useSignals } from "@preact/signals-react/runtime";
import { Menu } from "./Menu";

const gamepadMessages: Record<GamepadStatus, string> = {
  connected: 'Gamepad connected.',
  waiting: 'Connect a gamepad and press a button.',
  unmapped: 'This gamepad has no standard mapping in your browser.',
  unavailable: 'Gamepad input is unavailable in this browser.',
};

export function Helps({ ctrl, gamepad, onOpen }: { ctrl: Controller; gamepad: GamepadStatus; onOpen: () => void }) {
  useSignals();

  return (
    <Menu title="Controls" icon="⌨" onOpen={onOpen}>
      <h3>Keyboard</h3>
      <dl className="control-list">
        <div><dt>Move</dt><dd>{keyCode(ctrl.moveLeftKey)} · {keyCode(ctrl.moveRightKey)}</dd></div>
        <div><dt>Rotate right</dt><dd>{keyCode(ctrl.rotateKey)}</dd></div>
        <div><dt>Rotate left</dt><dd>{keyCode(ctrl.rotateLeftKey)}</dd></div>
        <div><dt>Soft drop</dt><dd>{keyCode(ctrl.softDropKey)}</dd></div>
        <div><dt>Hard drop</dt><dd>{keyCode(ctrl.hardDropKey)}</dd></div>
        <div><dt>Hold</dt><dd>{keyCode(ctrl.holdKey)}</dd></div>
        <div><dt>Pause</dt><dd>Esc</dd></div>
      </dl>
      <h3>Touch</h3>
      <dl className="control-list">
        <div><dt>Move</dt><dd>Drag sideways</dd></div>
        <div><dt>Rotate right</dt><dd>Tap the board</dd></div>
        <div><dt>Soft drop</dt><dd>Drag down slowly</dd></div>
        <div><dt>Hard drop</dt><dd>Flick down</dd></div>
        <div><dt>Hold</dt><dd>Swipe up</dd></div>
        <div><dt>Pause</dt><dd>Touch with two fingers</dd></div>
      </dl>
      <h3>Gamepad</h3>
      <p className="gamepad-help" role="status">{gamepadMessages[gamepad]}</p>
      <dl className="control-list">
        <div><dt>Move</dt><dd>D-pad or left stick ← →</dd></div>
        <div><dt>Soft drop</dt><dd>D-pad or left stick ↓</dd></div>
        <div><dt>Hard drop</dt><dd>D-pad ↑ or Y / Triangle</dd></div>
        <div><dt>Rotate right</dt><dd>A / Cross</dd></div>
        <div><dt>Rotate left</dt><dd>X / Square</dd></div>
        <div><dt>Hold</dt><dd>LB / RB or L1 / R1</dd></div>
        <div><dt>Pause / resume</dt><dd>Start / Options</dd></div>
        <div><dt>Menus</dt><dd>D-pad / stick · A select · B back</dd></div>
      </dl>
    </Menu>
  );
}

export function KeyHints({ ctrl }: { ctrl: Controller }) {
  useSignals();

  return (
    <dl className="key-hints" aria-label="Keyboard shortcuts">
      <div><dt>Move left</dt><dd>{keyCode(ctrl.moveLeftKey)}</dd></div>
      <div><dt>Move right</dt><dd>{keyCode(ctrl.moveRightKey)}</dd></div>
      <div><dt>Rotate right</dt><dd>{keyCode(ctrl.rotateKey)}</dd></div>
      <div><dt>Rotate left</dt><dd>{keyCode(ctrl.rotateLeftKey)}</dd></div>
      <div><dt>Soft drop</dt><dd>{keyCode(ctrl.softDropKey)}</dd></div>
      <div><dt>Hard drop</dt><dd>{keyCode(ctrl.hardDropKey)}</dd></div>
      <div><dt>Hold</dt><dd>{keyCode(ctrl.holdKey)}</dd></div>
    </dl>
  );
}

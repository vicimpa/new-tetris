import type { Controller } from "&core/Controller";
import { isTouchDevice } from "&utils/dom";
import { keyCode } from "&utils/keyCode";
import { useSignals } from "@preact/signals-react/runtime";
import type { FC } from "react";

export type HelpsProps = {
  ctrl: Controller;
};

// TODO: Перенеси представление на Controller


export const Helps: FC<HelpsProps> = ({ ctrl }) => {
  useSignals();

  if (isTouchDevice())
    return (
      <div className="helps">
        <p>Move<br /><b>Drag ←→</b></p>
        <p>Soft drop<br /><b>Drag ↓</b></p>
        <p>Hard drop<br /><b>Flick ↓</b></p>
        <p>Rotate<br /><b>Tap</b></p>
        <p>Hold<br /><b>Swipe ↑</b></p>
        <p>Pause<br /><b>2 fingers</b></p>
      </div>
    );

  return (
    <div className="helps">
      <p>Move left<br /><b>{keyCode(ctrl.moveLeftKey)}</b></p>
      <p>Move right<br /><b>{keyCode(ctrl.moveRightKey)}</b></p>
      <p>Rotate<br /><b>{keyCode(ctrl.rotateKey)}</b></p>
      <p>Soft down<br /><b>{keyCode(ctrl.softDropKey)}</b></p>
      <p>Hard down<br /><b>{keyCode(ctrl.hardDropKey)}</b></p>
      <p>To hold<br /><b>{keyCode(ctrl.holdKey)}</b></p>
    </div>
  );
};
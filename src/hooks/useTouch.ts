import type { Game } from "&core/Game";
import { TouchController } from "&core/TouchController";
import { isTouchDevice } from "&utils/dom";
import { useEffect, useMemo } from "react";

export function useTouch(game: Game) {
  const ctrl = useMemo(() => isTouchDevice() ? new TouchController() : null, []);

  useEffect(() => ctrl?.attach(window, game), [ctrl, game]);

  return ctrl;
}

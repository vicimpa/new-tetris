import { Controller } from "&core/Controller";
import type { Game } from "&core/Game";
import { useEffect, useMemo } from "react";
import { useLooper } from "./useLooper";
import { useSignalEffect } from "@preact/signals-react";
import { useEvent } from "./useEvent";

export function useController(game: Game, onPause: () => void, gameplay = true) {
  const ctrl = useMemo(() => new Controller(), []);
  const togglePause = useEvent(onPause);

  useEffect(() => ctrl.attach(game, togglePause, gameplay), [ctrl, game, togglePause, gameplay]);
  useLooper((_delta, now) => ctrl.update(game, now), { maxDelta: Infinity, enabled: gameplay, task: 'keyboard' });
  useSignalEffect(() => ctrl.save());

  return ctrl;
}

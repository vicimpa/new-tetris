import { type FrameLoop, looper } from "&utils/looper";
import type { RenderTask } from "&utils/renderProfile";
import { useEffect } from "react";
import { useEvent } from "./useEvent";

export function useLooper(fn: FrameLoop, { maxDelta = 100, enabled = true, task }: {
  maxDelta?: number;
  enabled?: boolean;
  task?: RenderTask;
} = {}) {
  const fnRef = useEvent(fn);
  useEffect(() => {
    if (enabled) return looper(fnRef, maxDelta, task);
  }, [fnRef, maxDelta, enabled, task]);
}

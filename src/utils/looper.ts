import { beginRenderFrame, finishRenderFrame, measureRender, type RenderTask } from "./renderProfile";

export type FrameLoop = (delta: number, time: number) => unknown;

const loops = new Set<(time: number) => void>();
const paints = new Map<() => void, RenderTask | undefined>();
let frame: number | undefined;
let running = false;

function schedule() {
  if (!running && frame === undefined && (loops.size || paints.size)) {
    frame = requestAnimationFrame(tick);
  }
}

function cancelIdleFrame() {
  if (!loops.size && !paints.size && frame !== undefined) {
    cancelAnimationFrame(frame);
    frame = undefined;
  }
}

function tick(now: number) {
  frame = undefined;
  running = true;
  beginRenderFrame();
  for (const loop of [...loops]) {
    if (!loops.has(loop)) continue;
    try {
      loop(now);
    } catch (error) {
      reportError(error);
    }
  }

  // Input and simulation can invalidate canvases while the current frame is still open.
  const jobs = [...paints];
  paints.clear();
  for (const [paint, task] of jobs) {
    try {
      measureRender(task, paint);
    } catch (error) {
      reportError(error);
    }
  }
  finishRenderFrame(now);
  running = false;
  schedule();
}

export function invalidatePaint(paint: () => void, task?: RenderTask) {
  paints.set(paint, task);
  schedule();
}

export function cancelPaint(paint: () => void) {
  paints.delete(paint);
  cancelIdleFrame();
}

export function looper(fn: FrameLoop, maxDelta = 100, task?: RenderTask) {
  let time: number | undefined;
  const loop = (now: number) => {
    const delta = time === undefined ? 0 : now - time;
    time = now;
    if (delta > 0 && delta <= maxDelta) measureRender(task, fn, delta, now);
  };
  loops.add(loop);
  schedule();
  return () => {
    loops.delete(loop);
    cancelIdleFrame();
  };
}

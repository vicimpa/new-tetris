import { signal } from "@preact/signals-react";

export const renderTasks = {
  game: 'Game update',
  keyboard: 'Keyboard repeat',
  gamepad: 'Gamepad polling',
  touch: 'Touch repeat',
  stack: 'Stack',
  piece: 'Active piece',
  particles: 'Particles',
  mesh: 'Mesh',
  shake: 'Camera shake',
} as const;
export type RenderTask = keyof typeof renderTasks;

type Work = { ms: number; calls: number };
type Sample = { ms: number; work: Map<RenderTask, Work> };
type Profile = {
  fps: number;
  p95: number;
  worst: number;
  slowFrames: number;
  rows: { name: string; average: number; peak: number; calls: number }[];
};

const tasks = Object.keys(renderTasks) as RenderTask[];
const samples: Sample[] = [];
let work: Map<RenderTask, Work> | undefined;
let previousFrame: number | undefined;
let publishedAt = 0;
let elapsed = 0;

export const renderProfileEnabled = signal(false);
export const renderProfile = signal<Profile | null>(null);

function reset() {
  samples.length = 0;
  work = undefined;
  previousFrame = undefined;
  publishedAt = 0;
  elapsed = 0;
}

export function toggleRenderProfile() {
  const enabled = !renderProfileEnabled.peek();
  reset();
  renderProfile.value = null;
  renderProfileEnabled.value = enabled;
  if (enabled) document.addEventListener('visibilitychange', reset);
  else document.removeEventListener('visibilitychange', reset);
}

export function beginRenderFrame() {
  if (renderProfileEnabled.peek() && !document.hidden) work = new Map();
}

export function measureRender<Args extends unknown[], Result>(
  task: RenderTask | undefined, run: (...args: Args) => Result, ...args: Args
): Result {
  const current = work;
  if (!task || !current) return run(...args);
  const start = performance.now();
  const result = run(...args);
  if (result === false) return result;
  const ms = performance.now() - start;
  const sample = current.get(task);
  if (sample) {
    sample.ms += ms;
    sample.calls++;
  } else {
    current.set(task, { ms, calls: 1 });
  }
  return result;
}

export function finishRenderFrame(now: number) {
  const current = work;
  if (!current) return;
  work = undefined;
  const before = previousFrame;
  previousFrame = now;
  if (before === undefined) {
    publishedAt = now;
    return;
  }

  const ms = now - before;
  elapsed += ms;
  samples.push({ ms, work: current });
  while (samples.length > 1 && (samples.length > 360 || elapsed - samples[0].ms >= 2000)) {
    elapsed -= samples.shift()!.ms;
  }
  if (now - publishedAt < 400) return;
  publishedAt = now;

  const times = samples.map(sample => sample.ms).sort((a, b) => a - b);
  renderProfile.value = {
    fps: 1000 * times.length / elapsed,
    p95: times[Math.ceil(times.length * .95) - 1],
    worst: times[times.length - 1],
    slowFrames: times.filter(ms => ms > 25).length,
    rows: tasks.map(task => {
      let sum = 0;
      let peak = 0;
      let calls = 0;
      for (const sample of samples) {
        const timing = sample.work.get(task);
        if (!timing) continue;
        sum += timing.ms;
        calls += timing.calls;
        peak = Math.max(peak, timing.ms);
      }
      return { name: renderTasks[task], average: sum / samples.length, peak, calls };
    }),
  };
}

import type { Game } from "&core/Game";
import type { Render } from "&core/Render";
import { cellColor } from "&data/colors";
import { meshMotion } from "&data/config";
import { dispose } from "&utils/function";
import { clamp, makeRandom } from "&utils/math";
import { effect } from "@preact/signals-react";
import { useSignals } from "@preact/signals-react/runtime";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Canvas } from "./Canvas";

type Point = {
  baseX: number; baseY: number; phase: number; seed: number;
  x: number; y: number; light: number; flux: number;
};
type Edge = { a: Point; b: Point; runner: boolean };
type Face = { a: Point; b: Point; c: Point; tint: number };
type Pulse = {
  x: number; y: number; born: number; lifetime: number;
  color: string; reach: number; strength: number; lines: number;
};
type Origin = { x: number; y: number; cellWidth: number; cellHeight: number };

const COLUMN = 236;
const ROW = 191;
const BUFFER_STEP = 128;
const PIXEL_BUDGET = 3_000_000;
const FRAME_INTERVAL = 1000 / 30;
const PULSE_LIFETIME = 1240;
const clearColors = ['#70cde5', '#83ace7', '#ab96e2', '#7bdbc0'];

const palette = {
  clear: { faces: ['#241b49', '#153d55', '#403270'], seam: '#34305a', ridge: '#5b75a3', light: '#a0d0fc' },
  warning: { faces: ['#43304a', '#61352f', '#6f4d42'], seam: '#65464d', ridge: '#ae795a', light: '#ffd798' },
  critical: { faces: ['#4b2642', '#6a2835', '#70384d'], seam: '#70394f', ridge: '#c65e70', light: '#ffa5a9' },
  lost: { faces: ['#34182d', '#501927', '#5c2639'], seam: '#593040', ridge: '#9b5468', light: '#ff8d9a' },
  cleared: { faces: ['#473541', '#4b3829', '#555043'], seam: '#63543c', ridge: '#ae884b', light: '#ffe4a8' },
};

function bufferSize(length: number, current = 0) {
  if (length <= current && length > current - 2 * BUFFER_STEP) return current;
  return Math.ceil((length + 48) / BUFFER_STEP) * BUFFER_STEP;
}

function makeMesh(width: number, height: number) {
  const columns = Math.ceil(width / 2 / COLUMN) + 2;
  const rows = Math.ceil(height / 2 / ROW) + 2;
  const grid: Point[][] = [];

  for (let row = -rows; row <= rows; row++) {
    const line: Point[] = [];
    for (let col = -columns; col <= columns; col++) {
      const seed = 3271 ^ Math.imul(row, 17389631) ^ Math.imul(col, 44129327);
      const random = makeRandom(seed);
      const baseX = (col + (row & 1) * .5) * COLUMN + (random() - .5) * 97;
      const baseY = row * ROW + (random() - .5) * 78;
      line.push({ baseX, baseY, x: baseX, y: baseY, phase: random() * 8, seed: random(), light: 0, flux: 0 });
    }
    grid.push(line);
  }

  const edges: Edge[] = [];
  const faces: Face[] = [];
  const halfWidth = width / 2 + 36;
  const halfHeight = height / 2 + 40;
  function visible(a: Point, b: Point, c = b) {
    return Math.min(a.baseX, b.baseX, c.baseX) < halfWidth &&
      Math.max(a.baseX, b.baseX, c.baseX) > -halfWidth &&
      Math.min(a.baseY, b.baseY, c.baseY) < halfHeight &&
      Math.max(a.baseY, b.baseY, c.baseY) > -halfHeight;
  }
  function edge(a: Point, b: Point, flavor: number) {
    const selection = (a.seed * flavor + b.seed * 7) % 1;
    if (selection > .57 || !visible(a, b)) return;
    edges.push({ a, b, runner: selection < .105 });
  }
  function face(a: Point, b: Point, c: Point, seed: number) {
    if (visible(a, b, c)) faces.push({ a, b, c, tint: Math.floor(seed * 3) });
  }

  for (let row = 0; row < grid.length - 1; row++) {
    for (let col = 0; col < grid[row].length - 1; col++) {
      const a = grid[row][col];
      const b = grid[row][col + 1];
      const c = grid[row + 1][col];
      const d = grid[row + 1][col + 1];
      edge(a, b, 13);
      edge(a, c, 11);
      if ((row - rows) & 1) {
        edge(a, d, 19);
        face(a, b, d, b.seed);
        face(a, d, c, c.seed);
      } else {
        edge(b, c, 17);
        face(a, b, c, a.seed);
        face(b, d, c, d.seed);
      }
    }
  }

  return { points: grid.flat(), edges, faces };
}

type Scene = ReturnType<typeof makeMesh> & { width: number; height: number; ratio: number };

function fillFace(ctx: Render, a: Point, b: Point, c: Point) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.fill();
}

function paintMesh(
  ctx: Render, scene: Scene, clock: number, amount: number, colors: typeof palette.clear,
) {
  const { points, edges, faces } = scene;
  for (const p of points) {
    const wave = p.baseX * .0058 + p.baseY * .0065 - clock * 1.25;
    const lift = Math.sin(wave);
    const ripple = Math.sin(clock * 1.6 + p.phase);
    p.x = p.baseX + (lift * 24 + ripple * 12) * amount;
    p.y = p.baseY + (Math.cos(wave) * 30 + ripple * 10) * amount;
    const exposure = .54 + .46 * Math.min(1, Math.abs(p.baseX) / 370);
    p.light = exposure * (.16 + Math.max(0, lift) ** 2 * .84);
  }

  for (const { a, b, c, tint } of faces) {
    const light = (a.light + b.light + c.light) / 3;
    ctx.globalAlpha = .16 + light * (.24 + amount * .30);
    ctx.fillStyle = colors.faces[tint];
    fillFace(ctx, a, b, c);
  }

  ctx.globalAlpha = .38;
  ctx.strokeStyle = colors.seam;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const { a, b } of edges) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colors.ridge;
  ctx.fillStyle = colors.light;
  for (const { a, b, runner } of edges) {
    const light = Math.min(a.light, b.light);
    if (light >= .53) {
      ctx.globalAlpha = (light - .4) * amount;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (!runner) continue;
    const travel = clock * .37 + a.phase;
    const t = travel - Math.floor(travel);
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    ctx.globalAlpha = Math.sin(t * Math.PI) ** 2 * (.18 + light * .48) * amount;
    ctx.fillRect(x - 1.4, y - 1.4, 2.8, 2.8);
  }
}

function paintPulse(ctx: Render, scene: Scene, pulse: Pulse, origin: Origin, now: number, amount: number) {
  const progress = clamp((now - pulse.born) / pulse.lifetime, 0, 1);
  const clearing = pulse.lines > 0;
  const x = origin.x + pulse.x * origin.cellWidth;
  const y = origin.y - pulse.y * origin.cellHeight;
  const radius = pulse.reach * (clearing ? 1 - (1 - progress) ** 2 : progress);
  const intensity = pulse.strength * amount * (1 - progress) ** (clearing ? 1.05 : 1.2);
  const band = clearing ? 164 + 19 * pulse.lines : 180;
  const stretchX = clearing ? .66 : 1;
  const stretchY = clearing ? 1.28 : 1;

  for (const p of scene.points) {
    const distance = Math.hypot((p.x - x) * stretchX, (p.y - y) * stretchY);
    const crest = Math.max(0, 1 - Math.abs(distance - radius) / band) ** 2;
    const wake = clearing ? Math.max(0, 1 - distance / (radius + band)) * .22 : 0;
    p.flux = Math.max(crest, wake);
  }
  ctx.strokeStyle = ctx.fillStyle = pulse.color;
  for (const { a, b, c } of scene.faces) {
    const flux = (a.flux + b.flux + c.flux) / 3;
    const exposure = clearing
      ? Math.max(0, .52 * flux + .48 * Math.max(a.flux, b.flux, c.flux) - .13) * .62
      : Math.max(0, flux - .3) * .24;
    if (!exposure) continue;
    ctx.globalAlpha = Math.min(clearing ? .46 : .76, exposure * intensity);
    fillFace(ctx, a, b, c);
  }
  ctx.lineWidth = clearing ? 2.9 + pulse.lines * .28 : 2.8;
  for (const { a, b } of scene.edges) {
    const flux = (a.flux + b.flux) / 2;
    if (flux < .08) continue;
    ctx.globalAlpha = Math.min(clearing ? .68 : .93, flux * intensity);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const p of scene.points) {
    if (p.flux < .3) continue;
    const size = 2 + 4 * p.flux;
    ctx.globalAlpha = Math.min(clearing ? .72 : .96, p.flux * intensity);
    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  }
}

export function Mesh({ game, board }: { game: Game; board: RefObject<HTMLDivElement | null> }) {
  useSignals();
  const amount = meshMotion.value;
  const plane = useRef<HTMLDivElement>(null);
  const viewport = useRef({ width: 0, height: 0, originDirty: true });
  const scene = useRef<Scene>(null);
  const origin = useRef<Origin | null>(null);
  const media = useRef<MediaQueryList>(null);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pulses = useRef<Pulse[]>([]);
  const lastFrame = useRef(0);

  useEffect(() => {
    const preference = media.current = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      setReduced(preference.matches);
      if (preference.matches) pulses.current = [];
    };
    const element = plane.current;
    if (!element) return;

    const markOrigin = () => { viewport.current.originDirty = true; };
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = element;
      viewport.current = { width, height, originDirty: true };
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    if (board.current) observer.observe(board.current);
    preference.addEventListener('change', onChange);
    window.addEventListener('scroll', markOrigin, { passive: true });
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', onChange);
      window.removeEventListener('scroll', markOrigin);
    };
  }, [board]);

  useEffect(() => {
    pulses.current = [];
    let clearAt = -1;
    let clearY: number | undefined;
    const pulse = (x: number, y: number, color: string, reach: number, strength: number, lines = 0) => {
      if (media.current?.matches || !meshMotion.peek()) return;
      if (lines) pulses.current = pulses.current.filter(active => !active.lines);
      if (pulses.current.length >= 8) pulses.current.shift();
      const lifetime = PULSE_LIFETIME + lines * 65;
      pulses.current.push({ x, y, born: performance.now(), color, reach, strength, lifetime, lines });
      viewport.current.originDirty = true;
    };

    let previous: Game['pressure'] = 'clear';
    const stopPressure = effect(() => {
      const pressure = game.pressure;
      if (pressure === 'critical' && previous !== 'critical')
        pulse(game.width / 2, game.topOutY, '#ff6478', 940, .9);
      else if (pressure === 'warning' && previous === 'clear')
        pulse(game.width / 2, game.topOutY, '#eab169', 730, .67);
      previous = pressure;
    });

    const stopClear = game.stats.subscribe('lock', (count, _spin, _perfect, _level, combo) => {
      const y = clearY;
      clearY = undefined;
      if (!count || y === undefined) return;
      clearAt = game.stats.fixed;
      const lines = Math.min(count, clearColors.length);
      const streak = Math.min(combo, 4);
      pulse(game.width / 2, y, clearColors[lines - 1],
        640 + 80 * lines + 34 * streak, .54 + .10 * lines + .055 * streak, lines);
    });

    return dispose(stopPressure, stopClear, game.subscribeMany({
      dash(drop) {
        if (!drop || game.isEnd || clearAt === game.stats.fixed) return;
        const [figure, x, y, landing] = drop;
        if (y - landing < 3) return;
        const rect = figure.rect();
        const color = cellColor(figure.raw.flat().find(Boolean)!);
        pulse(x + rect.left + rect.width / 2, landing + rect.y, color, 480, .52);
      },
      dropLines(_map, rows) {
        if (!rows.size) return;
        let sum = 0;
        for (const row of rows.keys()) sum += row + .5;
        clearY = sum / rows.size;
      },
      finish(result) {
        pulses.current = [];
        if (result === 'lost') pulse(game.width / 2, game.topOutY, '#ff536d', 1190, 1.1);
        else pulse(game.width / 2, 1, '#ffd882', 1050, 1.05);
      },
    }));
  }, [game, board]);

  const running = useCallback(() => Boolean(meshMotion.value) && !reduced, [reduced]);

  function drawMesh(ctx: Render, _delta: number, now: number) {
    const view = viewport.current;
    if (!view.width || !view.height) return false;
    const previous = scene.current;
    const width = bufferSize(view.width, previous?.width);
    const height = bufferSize(view.height, previous?.height);
    const ratio = Math.min(1.5, devicePixelRatio, Math.sqrt(PIXEL_BUDGET / (width * height)));
    const resized = previous?.width !== width || previous.height !== height || previous.ratio !== ratio;
    if (!resized && now - lastFrame.current < FRAME_INTERVAL) return false;
    lastFrame.current = now - ((now - lastFrame.current) % FRAME_INTERVAL);

    const current = previous?.width === width && previous.height === height
      ? previous
      : { ...makeMesh(width, height), width, height, ratio };
    if (resized) {
      current.ratio = ratio;
      scene.current = current;
      // Keep a centered buffer at its native CSS size. Resize and repaint it in one frame.
      ctx.canvas.style.width = `${width}px`;
      ctx.canvas.style.height = `${height}px`;
      ctx.canvas.width = Math.round(width * ratio);
      ctx.canvas.height = Math.round(height * ratio);
    }

    ctx.setTransform(ctx.width / width, 0, 0, ctx.height / height, ctx.width / 2, ctx.height / 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#00060e';
    ctx.fillRect(-width / 2, -height / 2, width, height);
    paintMesh(ctx, current, now / 1000, amount, palette[game.result ?? game.pressure]);

    pulses.current = pulses.current.filter(pulse => now - pulse.born < pulse.lifetime);
    if (!pulses.current.length) return;
    if (view.originDirty) {
      const field = board.current?.getBoundingClientRect();
      const bounds = plane.current?.getBoundingClientRect();
      origin.current = field && bounds ? {
        x: field.left - (bounds.left + bounds.width / 2),
        y: field.bottom - (bounds.top + bounds.height / 2),
        cellWidth: field.width / game.width,
        cellHeight: field.height / game.visibleHeight,
      } : null;
      view.originDirty = false;
    }
    if (!origin.current) return;
    for (const pulse of pulses.current) paintPulse(ctx, current, pulse, origin.current, now, amount);
  }

  return (
    <div ref={plane} className="mesh-plane" aria-hidden="true">
      <Canvas className="mesh-background" hidden={!amount} loopWhen={running} loop={drawMesh} profile="mesh" />
    </div>
  );
}

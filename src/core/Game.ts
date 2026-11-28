import { prop, reactive } from "@vicimpa/decorators";
import { Queue } from "./Queue";
import { figures, makeFigureSource } from "&data/figures";
import { WARNING_ROWS } from "&data/danger";
import { Figure } from "./Figure";
import { Matrix } from "./Matrix";
import { clone } from "&utils/clone";
import { makeRandom } from "&utils/math";
import { batch } from "@preact/signals-react";
import { observe, Observer } from "./Observer";
import { Stats, type Spin } from "./Stats";
import { kickTests } from "./rotation";
import type { Direction } from "./HeldMotion";

export const gameModes = {
  marathon: { name: 'Marathon', detail: 'Speed rises every 10 lines' },
  sprint: { name: '40-line Sprint', detail: 'Clear 40 lines against the clock' },
  zen: { name: 'Zen', detail: 'Play at your own pace, without gravity' },
} as const;
export type GameMode = keyof typeof gameModes;
export const SPRINT_LINES = 40;
export const GAME_VERSION = 2;
export type GameVersion = 1 | typeof GAME_VERSION;

type Block = { x: number; y: number };
const MAX_LOCK_RESETS = 15;

@reactive()
export class Game extends Observer {
  readonly width = 10;
  readonly visibleHeight = 20;
  readonly height: number;
  readonly topOutY: number;
  readonly stats = new Stats();
  readonly queue: Queue<Figure>;

  @prop map: Matrix;
  @prop now: Figure | null = null;
  @prop holded: Figure | null = null;
  @prop canHold = true;
  @prop isStop: boolean;
  @prop hasStarted: boolean;
  @prop result: 'lost' | 'cleared' | null = null;
  @prop time = 0;
  @prop waitTime = 0;
  @prop x = 0;
  @prop y = 0;

  private gravityTime = 0;
  private lockResets = 0;
  private lastKick: number | null = null;

  constructor(readonly seed: number, readonly mode: GameMode = 'marathon', play = false, readonly version: GameVersion = GAME_VERSION) {
    super();
    this.height = version === 1 ? 24 : 30;
    this.topOutY = this.visibleHeight + (version === 1 ? 0 : 2);
    this.map = new Matrix(this.width, this.height);
    this.queue = new Queue(5, makeFigureSource(makeRandom(seed)));
    this.isStop = !play;
    this.hasStarted = play;
  }

  @prop get isEnd() {
    return this.result !== null;
  }

  @prop get stackHeight() {
    return this.map.raw.findLastIndex(row => row.some(Boolean)) + 1;
  }

  @prop get pressure() {
    if (!this.hasStarted || this.isEnd || this.mode === 'zen') return 'clear';
    const freeRows = this.rowsToTopOut;
    return freeRows <= 2 ? 'critical' : freeRows <= WARNING_ROWS ? 'warning' : 'clear';
  }

  @prop get rowsToTopOut() {
    return Math.max(0, this.topOutY - this.stackHeight);
  }

  @prop get isLastY() {
    return this.now?.collide(this.x, this.y - 1, this.map) ?? false;
  }

  @prop get lastY() {
    const { now, x, map } = this;
    let y = this.y;
    if (now) {
      while (!now.collide(x, y - 1, map))
        y--;
    }
    return y;
  }

  get tickDelay() {
    if (this.mode === 'zen') return Infinity;
    return this.mode === 'sprint' ? 1000 : Math.max(65, Math.round(1000 * .78 ** (this.stats.level - 1)));
  }

  get fixDelay() {
    return this.mode === 'zen' ? Infinity : 500;
  }

  setNow(newNow: Figure = this.queue.shift()) {
    const x = Math.floor((this.width - newNow.size) / 2);
    const highestCell = newNow.rect().bottom;
    const lastSpawnRow = this.height - 1 - highestCell;
    let y = this.version === 1 ? this.visibleHeight - highestCell - 1 : this.visibleHeight;
    if (this.version === GAME_VERSION) {
      while (y < lastSpawnRow && newNow.collide(x, y, this.map)) y++;
    }
    this.waitTime = this.gravityTime = this.lockResets = 0;
    this.lastKick = null;

    if (newNow.collide(x, y, this.map)) {
      if (this.mode === 'zen') {
        this.map = new Matrix(this.width, this.height);
        if (this.version === GAME_VERSION) y = this.visibleHeight;
      } else {
        this.x = x;
        this.y = y;
        this.now = null;
        this.finish('lost');
        return false;
      }
    }

    this.x = x;
    this.y = y;
    this.now = newNow;
    return true;
  }

  @observe
  setHeldMovement(_source: object, _horizontal: Direction, _softDrop: boolean) {}

  @observe
  move(moveX: number, moveY: number) {
    const { now, x, y, map } = this;
    if (!now || this.isStop || this.isEnd || (!moveX && !moveY))
      return false;
    if (now.collide(x + moveX, y + moveY, map))
      return false;

    batch(() => {
      if (moveX) this.resetLock();
      this.x += moveX;
      this.y += moveY;
      this.lastKick = null;
      if (moveY < 0) {
        this.gravityTime = 0;
        this.stats.score -= moveY;
      }
    });
    return true;
  }

  @observe
  rotate(dir: 1 | -1) {
    const { now, x, y, map } = this;
    if (!now || now.kind === 'O' || this.isStop || this.isEnd)
      return false;

    const rotated = clone(now).rotate(dir);
    for (const [i, [dx, dy]] of kickTests(now, dir).entries()) {
      if (rotated.collide(x + dx, y + dy, map))
        continue;

      batch(() => {
        this.resetLock();
        this.now = rotated;
        this.x = x + dx;
        this.y = y + dy;
        this.lastKick = i;
      });
      return true;
    }
    return false;
  }

  private resetLock() {
    if (!this.isLastY || this.lockResets >= MAX_LOCK_RESETS) return;
    this.waitTime = 0;
    this.lockResets++;
  }

  @observe
  hold() {
    const { now, holded } = this;
    if (!now || !this.canHold || this.isStop || this.isEnd)
      return false;

    batch(() => {
      this.holded = figures[now.kind];
      this.canHold = false;
      this.setNow(holded ?? undefined);
    });
    return true;
  }

  @observe
  dash() {
    const { now, x, y, lastY } = this;
    if (!now || this.isStop || this.isEnd) return null;

    batch(() => {
      this.y = lastY;
      if (lastY !== y) this.lastKick = null;
      this.scoreHardDrop(now, x, lastY, y - lastY);
      this.fix();
    });
    return [now, x, y, lastY] as const;
  }

  @observe
  scoreHardDrop(_figure: Figure, _x: number, _landing: number, distance: number) {
    const points = distance * 2;
    this.stats.score += points;
    return points;
  }

  private spin(): Spin {
    if (this.now?.kind !== 'T' || this.lastKick === null) return null;
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([dx, dy]) => {
      const x = this.x + 1 + dx;
      const y = this.y + 1 + dy;
      return x < 0 || x >= this.width || y < 0 || y >= this.height || this.map.get(x, y) !== 0;
    });
    if (corners.filter(Boolean).length < 3) return null;
    const right = this.now.rotation;
    const left = (right + 3) % 4;
    return (corners[left] && corners[right]) || this.lastKick === 4 ? 'full' : 'mini';
  }

  @observe
  fix() {
    const { now, x, y } = this;
    if (!now || !this.isLastY) return false;

    const spin = this.spin();
    const placed: Block[] = [];
    const map = clone(this.map);
    now.each((value, dx, dy) => {
      if (!value) return;
      map.set(x + dx, y + dy, value);
      placed.push({ x: x + dx, y: y + dy });
    });
    const rows = this.dropLines(map);
    const cleared = [...rows.keys()];
    cleared.forEach((row, i) => map.dropRow(row - i));

    const remaining = placed
      .filter(block => !rows.has(block.y))
      .map(block => ({ x: block.x, y: block.y - cleared.filter(row => row < block.y).length }));
    const level = this.mode === 'marathon' ? this.stats.level : 1;
    this.map = map;
    this.canHold = true;
    this.stats.lock(rows.size, spin === 'mini' && rows.size > 2 ? 'full' : spin, map.empty(), level);
    this.newBlocks(remaining);

    const toppedOut = this.version === 1
      ? this.mode !== 'zen' && remaining.length === placed.length && remaining.every(block => block.y >= this.visibleHeight)
      : this.stackHeight > this.topOutY;

    if (this.isEnd) {
      this.now = null;
    } else if (this.mode === 'sprint' && this.stats.lines >= SPRINT_LINES) {
      this.now = null;
      this.finish('cleared');
    } else if (toppedOut && this.mode !== 'zen') {
      this.now = null;
      this.finish('lost');
    } else {
      if (toppedOut) this.map = new Matrix(this.width, this.height);
      this.setNow();
    }
    return true;
  }

  @observe
  dropLines(map: Matrix) {
    const cleared = new Map<number, number[]>();
    for (let y = 0; y < map.height; y++) {
      const row = map.getRow(y);
      if (row.every(Boolean)) cleared.set(y, row);
    }
    return cleared;
  }

  @observe
  newBlocks(blocks: Block[]) {
    return blocks;
  }

  @observe
  finish(result: NonNullable<Game['result']>) {
    this.result = result;
  }

  @observe
  pause() {
    if (this.isEnd) return this.isStop;
    this.isStop = !this.isStop;
    if (!this.isStop) this.hasStarted = true;
    return this.isStop;
  }

  update(delta: number) {
    if (this.isEnd || this.isStop || !this.now || delta <= 0) return;

    batch(() => {
      while (delta > 0 && !this.isEnd) {
        const grounded = this.isLastY;
        const untilStep = grounded ? this.fixDelay - this.waitTime : this.tickDelay - this.gravityTime;
        const elapsed = Math.min(delta, untilStep);
        this.time += elapsed;
        delta -= elapsed;

        if (grounded) this.waitTime += elapsed;
        else this.gravityTime += elapsed;
        if (elapsed < untilStep) break;

        if (grounded) {
          this.fix();
        } else {
          this.gravityTime = 0;
          this.y--;
          this.lastKick = null;
        }
      }
    });
  }
}

export function createGame(seed: number, mode?: GameMode, play?: boolean, version?: GameVersion) {
  const game = new Game(seed, mode, play, version);
  game.setNow();
  return game;
}

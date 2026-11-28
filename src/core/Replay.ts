import { batch, signal } from "@preact/signals-react";
import { createGame, gameModes, GAME_VERSION, type Game, type GameMode, type GameVersion } from "./Game";

const inputs = ['left', 'right', 'down', 'cw', 'ccw', 'hold', 'drop'] as const;
type Input = typeof inputs[number];
type Entry = readonly [time: number, input: Input];

export type Replay = {
  version: GameVersion;
  mode: GameMode;
  seed: number;
  duration: number;
  inputs: Entry[];
};

const MAX_INPUTS = 100_000;
const MAX_DURATION = 24 * 60 * 60 * 1000;

export function parseReplay(text: string): Replay {
  if (text.length > 3_000_000) throw new Error('Replay file is too large.');
  const value = JSON.parse(text) as Partial<Replay> | null;
  if (!value || (value.version !== 1 && value.version !== GAME_VERSION) || !Object.hasOwn(gameModes, value.mode ?? '') ||
    typeof value.seed !== 'number' || value.seed !== (value.seed | 0) ||
    typeof value.duration !== 'number' || !Number.isInteger(value.duration) ||
    value.duration < 0 || value.duration > MAX_DURATION ||
    !Array.isArray(value.inputs) || value.inputs.length > MAX_INPUTS) {
    throw new Error('Unrecognized replay format.');
  }

  let previous = 0;
  for (const entry of value.inputs) {
    if (!Array.isArray(entry) || entry.length !== 2 || !Number.isInteger(entry[0]) ||
      entry[0] < previous || entry[0] > value.duration || !inputs.includes(entry[1])) {
      throw new Error('Invalid replay input.');
    }
    previous = entry[0];
  }
  return value as Replay;
}

export class ReplayRecorder {
  private entries: Entry[] = [];
  private full = false;

  constructor(readonly game: Game) {}

  attach(onFinish: (replay: Replay) => void) {
    const add = (input: Input) => {
      if (this.entries.length >= MAX_INPUTS) {
        this.full = true;
        return;
      }
      this.entries.push([this.game.time, input]);
    };
    return this.game.subscribeMany({
      move(x, y, moved) {
        if (moved) add(y < 0 ? 'down' : x < 0 ? 'left' : 'right');
      },
      rotate(direction, rotated) {
        if (rotated) add(direction === 1 ? 'cw' : 'ccw');
      },
      hold(held) {
        if (held) add('hold');
      },
      dash(landed) {
        if (landed) add('drop');
      },
      finish: () => {
        // A finishing hard drop is appended by its observer after the nested lock.
        queueMicrotask(() => {
          const replay = this.snapshot();
          if (replay) onFinish(replay);
        });
      },
    });
  }

  snapshot(): Replay | null {
    const { seed, mode, time, hasStarted, version } = this.game;
    if (!hasStarted || this.full || time > MAX_DURATION) return null;
    return { version, mode, seed, duration: time, inputs: [...this.entries] };
  }
}

const apply: Record<Input, (game: Game) => void> = {
  left: game => { game.move(-1, 0); },
  right: game => { game.move(1, 0); },
  down: game => { game.move(0, -1); },
  cw: game => { game.rotate(1); },
  ccw: game => { game.rotate(-1); },
  hold: game => { game.hold(); },
  drop: game => { game.dash(); },
};

export class ReplayPlayer {
  readonly game: Game;
  readonly done = signal(false);
  private cursor = 0;

  constructor(readonly replay: Replay) {
    this.game = createGame(replay.seed, replay.mode, true, replay.version);
  }

  update(delta: number) {
    const { game, replay } = this;
    if (game.isStop || this.done.peek()) return;
    batch(() => {
      const end = Math.min(game.time + delta, replay.duration);
      while (this.cursor < replay.inputs.length && replay.inputs[this.cursor][0] <= end && !game.isEnd) {
        const [time, input] = replay.inputs[this.cursor++];
        game.update(time - game.time);
        apply[input](game);
      }
      game.update(end - game.time);
      if (end === replay.duration || game.isEnd) this.done.value = true;
    });
  }
}

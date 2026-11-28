import { describe, expect, test } from 'bun:test';
import { Game } from '../src/core/Game';
import { Matrix } from '../src/core/Matrix';
import { Stats } from '../src/core/Stats';
import { figures, makeFigureSource } from '../src/data/figures';
import { makeRandom } from '../src/utils/math';
import { clone } from '../src/utils/clone';
import { HeldMotion } from '../src/core/HeldMotion';

function start(seed = 4321) {
  return new Game(seed, 'marathon', true);
}

describe('pieces and gravity', () => {
  test('uses the original upper reserve for spawn, rotation, and gravity', () => {
    const game = start();
    expect(game.height).toBe(30);
    expect(game.map.height).toBe(30);
    game.setNow(figures.I);
    expect(game.y).toBe(20);
    expect(game.y + game.now!.rect().y).toBeGreaterThanOrEqual(game.visibleHeight);
    expect(game.rotate(1)).toBe(true);
    expect(game.y + game.now!.rect().bottom).toBe(23);
    game.update(999);
    expect(game.y).toBe(20);
    game.update(1);
    expect(game.y).toBe(19);
  });

  test('each bag has seven unique pieces and games do not share RNG state', () => {
    const next = makeFigureSource(makeRandom(42));
    const sequence = Array.from({ length: 70 }, () => next().kind);
    for (let i = 0; i < sequence.length; i += 7) {
      expect(new Set(sequence.slice(i, i + 7)).size).toBe(7);
    }

    const first = start(42);
    const second = start(42);
    const unrelated = start(198);
    for (let i = 0; i < 30; i++) {
      first.setNow();
      unrelated.setNow();
      unrelated.setNow();
      second.setNow();
      expect(first.now?.kind).toBe(second.now?.kind);
    }
  });

  test('retains gravity remainder and scores only manual drops', () => {
    const game = start();
    game.setNow(figures.O);
    const spawn = game.y;
    game.update(1005);
    game.update(995);
    expect(game.y).toBe(spawn - 2);
    expect(game.stats.score).toBe(0);
    game.move(0, -1);
    const landing = game.lastY;
    const distance = game.y - landing;
    const events: string[] = [];
    game.subscribe('scoreHardDrop', (piece, x, y, travel, points) => {
      expect([piece, x, y, travel]).toEqual([figures.O, game.x, landing, distance]);
      expect(game.y).toBe(landing);
      expect(points).toBe(distance * 2);
      expect(game.stats.score).toBe(1 + points);
      events.push('impact');
    });
    game.stats.subscribe('lock', () => { events.push('lock'); });
    game.dash();
    expect(events).toEqual(['impact', 'lock']);
    expect(game.stats.score).toBe(1 + distance * 2);
    game.pause();
    game.update(1000);
    expect(game.time).toBe(2000);
  });

  test('applies an I-piece SRS wall kick', () => {
    const game = start();
    game.setNow(figures.I);
    expect(game.rotate(1)).toBe(true);
    while (game.move(-1, 0)) { /* reach the wall */ }
    const previousX = game.x;
    expect(game.rotate(-1)).toBe(true);
    expect(game.x).toBe(previousX + 2);
    expect(game.now?.collide(game.x, game.y, game.map)).toBe(false);
  });

  test('holds the unrotated piece once per lock', () => {
    const game = start();
    game.setNow(figures.T);
    game.rotate(1);
    expect(game.hold()).toBe(true);
    expect(game.holded?.kind).toBe('T');
    expect(game.holded?.rotation).toBe(0);
    expect(game.hold()).toBe(false);
    game.dash();
    expect(game.hold()).toBe(true);
    expect(game.now?.kind).toBe('T');
  });

  test('lock delay has a cap on grounded resets', () => {
    const game = start();
    game.setNow(figures.O);
    game.y = 0;
    for (let i = 0; i < 15; i++) {
      game.update(490);
      game.move(i % 2 ? -1 : 1, 0);
      expect(game.waitTime).toBe(0);
    }
    game.update(450);
    game.move(-1, 0);
    expect(game.waitTime).toBe(450);
    game.update(50);
    expect(game.stats.fixed).toBe(1);
  });
});

describe('scoring and game modes', () => {
  test('empty matrices and perfect clears use the post-clear board', () => {
    const game = start();
    expect(game.map.empty()).toBe(true);
    game.map = new Matrix(game.width, game.height).fill((_, x, y) => y < 4 && x !== 4 ? 1 : 0);
    expect(game.map.empty()).toBe(false);
    game.setNow(clone(figures.I).rotate(1));
    game.x = 2;
    game.y = 0;
    game.dash();
    expect(game.stats.lines).toBe(4);
    expect(game.stats.score).toBe(2800);
    expect(game.stats.lastClear?.name).toBe('Perfect clear');
    expect(game.map.empty()).toBe(true);
  });

  test('awards a T-spin after a rotation into three occupied corners', () => {
    const game = start();
    game.setNow(clone(figures.T).rotate(-1));
    game.y = 0;
    const snug = new Matrix(game.width, game.height);
    snug.set(game.x, 0, 1);
    snug.set(game.x, 2, 1);
    snug.set(game.x + 2, 2, 1);
    game.map = snug;
    expect(game.rotate(1)).toBe(true);
    game.dash();
    expect(game.stats.lastClear?.name).toBe('T-spin');
    expect(game.stats.score).toBe(400);
  });

  test('empty locks preserve back-to-back but end a combo', () => {
    const stats = new Stats();
    stats.lock(4, null, false, 1);
    stats.lock(0, null, false, 1);
    stats.lock(4, null, false, 1);
    expect(stats.score).toBe(2000);
    expect(stats.lastClear?.backToBack).toBe(true);
    expect(stats.lastClear?.combo).toBe(0);
    stats.lock(2, null, false, 1);
    expect(stats.backToBack).toBe(0);
    expect(stats.lastClear?.combo).toBe(1);
    expect(stats.level).toBe(2);
  });

  test('Sprint ends on the fortieth line and stops the timer', () => {
    const game = new Game(42, 'sprint', true);
    game.setNow(figures.O);
    game.update(250);
    game.stats.lines = 39;
    game.map = new Matrix(game.width, game.height).fill((_, x, y) => y === 0 && x !== 4 && x !== 5 ? 1 : 0);
    game.dash();
    expect(game.result).toBe('cleared');
    expect(game.now).toBeNull();
    game.update(1000);
    expect(game.time).toBe(250);
  });

  test('Marathon speeds up and top-outs when spawn is blocked', () => {
    const game = start();
    const delay = game.tickDelay;
    game.stats.lines = 10;
    expect(game.tickDelay).toBeLessThan(delay);
    game.map = new Matrix(game.width, game.height).fill((_, x, y) => x === 4 && y >= 20 ? 1 : 0);
    expect(game.setNow(figures.O)).toBe(false);
    expect(game.result).toBe('lost');
  });

  test('Zen skips gravity and lock delay and clears the stack on a blocked spawn', () => {
    const game = new Game(42, 'zen', true);
    game.setNow(figures.O);
    const y = game.y;
    game.update(10_000);
    expect(game.y).toBe(y);
    game.y = 0;
    game.update(10_000);
    expect(game.stats.fixed).toBe(0);
    game.dash();
    game.map = new Matrix(game.width, game.height).fill((_, x, y) => x === 4 && y >= 20 ? 1 : 0);
    expect(game.setNow(figures.O)).toBe(true);
    expect(game.map.empty()).toBe(true);
    expect(game.isEnd).toBe(false);
    expect(game.stats.fixed).toBe(1);
  });

  test('two upper rows can hold blocks and the next row triggers top-out', () => {
    const game = start();
    game.map = new Matrix(game.width, game.height).fill((_, x, y) => x === 4 && y === 19 ? 1 : 0);
    game.setNow(figures.O);
    game.dash();
    expect(game.stackHeight).toBe(22);
    expect(game.pressure).toBe('critical');
    expect(game.isEnd).toBe(false);
    expect(game.setNow(figures.O)).toBe(true);
    expect(game.y).toBe(22);
    game.dash();
    expect(game.result).toBe('lost');
  });

  test('a line clear can pull locked cells back below the top-out line', () => {
    const game = start();
    game.map = new Matrix(game.width, game.height).fill((_, x, y) =>
      (y === 20 && x === 4) || (y === 21 && x !== 4 && x !== 5) ? 1 : 0
    );
    expect(game.setNow(figures.O)).toBe(true);
    expect(game.y).toBe(21);
    game.dash();
    expect(game.stats.lines).toBe(1);
    expect(game.stackHeight).toBe(22);
    expect(game.isEnd).toBe(false);
  });

  test('pressure and headroom follow the highest occupied row', () => {
    const game = start();
    const stack = new Matrix(game.width, game.height);
    stack.set(4, 15, 1);
    game.map = stack;
    expect(game.pressure).toBe('warning');
    expect(game.rowsToTopOut).toBe(6);
    game.map = new Matrix(game.width, game.height).fill((_, x, y) => x === 4 && y === 21 ? 1 : 0);
    expect(game.pressure).toBe('critical');
    expect(game.rowsToTopOut).toBe(0);
    game.map = new Matrix(game.width, game.height);
    expect(game.pressure).toBe('clear');
  });
});

test('observers deliver the result before the next action mutates the game', () => {
  const game = start();
  game.setNow(figures.O);
  const states: number[] = [];
  const stop = game.subscribe('move', function (_x, _y, moved) {
    if (moved) states.push(this.x);
  });
  game.move(1, 0);
  game.move(1, 0);
  expect(states).toEqual([5, 6]);
  stop();
  game.move(-1, 0);
  expect(states).toEqual([5, 6]);
});

test('DAS/ARR support a custom delay and instant movement', () => {
  const game = start();
  game.setNow(figures.O);
  let das = 100;
  let arr = 10;
  const input = new HeldMotion(() => ({ das, arr }));
  const startX = game.x;
  input.set(game, -1, false, 0);
  input.update(game, 99);
  expect(game.x).toBe(startX - 1);
  input.update(game, 100);
  expect(game.x).toBe(startX - 2);
  input.update(game, 109);
  expect(game.x).toBe(startX - 2);
  input.update(game, 110);
  expect(game.x).toBe(startX - 3);
  arr = 0;
  input.set(game, 1, false, 120);
  input.update(game, 220);
  expect(game.x).toBe(game.width - 2);

  das = 0;
  arr = 10;
  input.set(game, -1, false, 230);
  input.update(game, 230);
  expect(game.x).toBe(game.width - 3);
  input.update(game, 240);
  expect(game.x).toBe(game.width - 4);
});

test('held input keeps its timing as gravity speeds up and skips missed repeats', () => {
  const game = start();
  game.setNow(figures.O);
  const input = new HeldMotion();
  const moves: [number, number, boolean][] = [];
  game.subscribe('move', (x, y, moved) => { moves.push([x, y, moved]); });
  input.set(game, -1, true, 20);
  game.stats.lines = 120;
  expect(game.tickDelay).toBe(65);
  input.update(game, 114);
  expect(moves).toEqual([[-1, 0, true], [0, -1, true]]);

  moves.length = 0;
  input.update(game, 159);
  expect(moves).toEqual([[0, -1, true]]);
  input.update(game, 160);
  expect(moves.at(-1)).toEqual([-1, 0, true]);

  moves.length = 0;
  input.update(game, 410);
  input.update(game, 425);
  expect(moves).toEqual([[-1, 0, true], [0, -1, true]]);
  input.update(game, 448);
  expect(moves.at(-1)).toEqual([-1, 0, true]);
  expect(game.x).toBe(0);
});

test('movement intent persists across blocked repeats and releases on input changes', () => {
  const game = start();
  game.setNow(figures.O);
  game.x = 0;
  const input = new HeldMotion();
  const changes: [number, boolean][] = [];
  game.subscribe('setHeldMovement', (_source, horizontal, softDrop) => {
    changes.push([horizontal, softDrop]);
  });

  input.set(game, -1, false, 0);
  input.set(game, -1, false, 0);
  input.update(game, 85);
  input.update(game, 185);
  expect(game.x).toBe(0);
  expect(changes).toEqual([[-1, false]]);

  input.set(game, 0, false, 190);
  input.set(game, -1, false, 200);
  input.reset();
  expect(changes).toEqual([[-1, false], [0, false], [-1, false], [0, false]]);
});

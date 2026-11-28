import { expect, test } from 'bun:test';
import { createGame } from '../src/core/Game';
import { parseReplay, ReplayPlayer, ReplayRecorder, type Replay } from '../src/core/Replay';

test('deterministic replay includes the finishing drop and reproduces a run with different frame lengths', async () => {
  const game = createGame(1989, 'marathon', true);
  let finished: Replay | null = null;
  const stop = new ReplayRecorder(game).attach(replay => { finished = replay; });
  game.move(-1, 0);
  game.update(1010);
  game.move(0, -1);
  game.rotate(-1);
  game.update(2221);
  game.hold();
  game.update(17);

  for (let i = 0; !game.isEnd && i < 100; i++) {
    game.update(223);
    game.dash();
  }
  await Promise.resolve();
  expect(game.isEnd).toBe(true);
  expect(finished).not.toBeNull();
  const recording = parseReplay(JSON.stringify(finished));
  expect(recording.version).toBe(2);
  expect(recording.inputs.at(-1)?.[1]).toBe('drop');
  const player = new ReplayPlayer(recording);
  for (let i = 0; !player.done.peek() && i < 2000; i++) player.update(31);

  expect(player.done.peek()).toBe(true);
  expect(player.game.map.raw).toEqual(game.map.raw);
  expect(player.game.stats.score).toBe(game.stats.score);
  expect(player.game.stats.fixed).toBe(game.stats.fixed);
  expect(player.game.time).toBe(game.time);
  expect(player.game.result).toBe(game.result);
  stop();
});

test('version-one replays keep their original spawn and hard-drop score', () => {
  const replay = parseReplay('{"version":1,"mode":"marathon","seed":4321,"duration":0,"inputs":[[0,"drop"]]}');
  const player = new ReplayPlayer(replay);
  expect(player.game.height).toBe(24);
  expect(player.game.y + player.game.now!.rect().bottom).toBe(19);
  player.update(16);
  expect(player.game.stats.score).toBe(36);
  expect(player.done.peek()).toBe(true);
});

test('replay validation rejects invalid actions, times, modes, and versions', () => {
  const valid = { version: 1, mode: 'zen', seed: 9, duration: 100, inputs: [[0, 'left'], [99, 'drop']] };
  expect(parseReplay(JSON.stringify(valid)).duration).toBe(100);

  for (const invalid of [
    { version: 999 }, { mode: '__proto__' }, { duration: Infinity },
    { inputs: [[50, 'hold'], [49, 'drop']] }, { inputs: [[101, 'drop']] },
    { inputs: [[50, 'garbage']] },
  ]) {
    expect(() => parseReplay(JSON.stringify({ ...valid, ...invalid }))).toThrow();
  }
});

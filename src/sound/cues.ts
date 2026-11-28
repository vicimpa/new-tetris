import type { Spin } from '&core/Stats';
import { playSound } from './index';

export function moveSound(down: boolean, pan: number) {
  playSound(down ? [
    { frequency: 192, end: 127, duration: .02, level: .040 },
  ] : [
    { noise: 1880, end: 1040, duration: .023, level: .09, attack: .001 },
    { frequency: 302, end: 192, duration: .02, level: .044, attack: .001 },
  ], { pan });
}

export function rotateSound(direction: 1 | -1) {
  const high = direction === 1;
  playSound([
    { noise: 2500, end: 1280, duration: .028, level: .087, attack: .001 },
    { frequency: high ? 380 : 530, end: high ? 540 : 320, duration: .036, level: .094 },
  ]);
}

export function holdSound() {
  playSound([
    { frequency: 298, end: 187, duration: .043, level: .10 },
    { frequency: 448, duration: .065, offset: .029, level: .093 },
  ]);
}

export function settleSound(locked: boolean) {
  playSound(locked ? [
    { frequency: 153, end: 78, duration: .066, level: .136 },
    { noise: 1360, end: 390, duration: .048, level: .12, attack: .001 },
  ] : [{ frequency: 205, end: 145, duration: .026, level: .044 }]);
}

export function dropSound(distance: number, pan: number) {
  const weight = Math.min(distance / 18, 1);
  playSound([
    { noise: 950 + weight * 950, end: 390, duration: .038 + weight * .049, level: .13 + weight * .14, attack: .001 },
    { frequency: 178 - weight * 48, end: 60 - weight * 12, duration: .064 + weight * .037, level: .126 + weight * .15 },
  ], { pan });
}

export function clearSound(count: number, spin: Spin, perfect: boolean, combo: number, levelUp = false, delay = 0) {
  const accents = perfect ? [440, 659, 880] : spin ? [392, 587, 784] : [330, 495, 660, 880].slice(0, count);
  const lift = 2 ** (Math.min(combo, 6) / 18);
  playSound([
    { noise: 2670, end: 1100, duration: .045 + count * .008, level: .12, attack: .001 },
    ...accents.map((frequency, step) => ({
      frequency: frequency * lift,
      offset: step * .025,
      duration: .063 + (step === accents.length - 1 ? .013 * count : 0),
      level: perfect ? .13 : .1,
    })),
    ...(levelUp ? [
      { frequency: 988, offset: .127, duration: .061, level: .092 },
      { frequency: 1318, offset: .167, duration: .14, level: .11 },
    ] : []),
  ], { delay });
}

export function pauseSound(paused: boolean) {
  playSound([
    { frequency: paused ? 494 : 330, duration: .061, level: .08 },
    { frequency: paused ? 330 : 494, offset: .05, duration: .075, level: .085 },
  ]);
}

export function resultSound(result: 'lost' | 'cleared') {
  if (result === 'lost') {
    playSound([
      { frequency: 229, end: 75, duration: .24, level: .16 },
      { frequency: 115, end: 54, offset: .081, duration: .27, level: .12, wave: 'sine' },
      { noise: 780, end: 180, duration: .13, level: .10 },
    ], { delay: .09 });
  } else {
    playSound([392, 494, 587, 784].map((frequency, step) => ({
      frequency, offset: step * .065, duration: .13, level: .12,
    })), { delay: .14 });
  }
}

export function dangerSound(critical: boolean, rows: number, gain: number) {
  if (!critical) return playSound([
    { frequency: 370, duration: .102, level: .12 },
    { frequency: 277, offset: .083, duration: .118, level: .10 },
  ], { gain });

  return playSound([
    { frequency: 109, end: 60, duration: .13, level: .25, wave: 'sine' },
    { frequency: 230, end: 143, duration: .068, level: .10 },
    { frequency: 99, end: 54, offset: rows > 1 ? .19 : .15, duration: .12, level: .17, wave: 'sine' },
  ], { gain });
}

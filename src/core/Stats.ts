import { prop, reactive } from "@vicimpa/decorators";
import { observe, Observer } from "./Observer";

export type Spin = 'mini' | 'full' | null;

const clearPoints = [0, 100, 300, 500, 800];
const spinPoints = [400, 800, 1200, 1600];
const miniPoints = [100, 200, 400];
const perfectPoints = [0, 800, 1200, 1800, 2000];
const clearNames = ['', 'Single', 'Double', 'Triple', 'Quad'];

@reactive()
export class Stats extends Observer {
  @prop score = 0;
  @prop lines = 0;
  @prop fixed = 0;
  @prop combo = 0;
  @prop backToBack = 0;
  @prop lastClear: { name: string; piece: number; points: number; combo: number; backToBack: boolean } | null = null;

  @prop get level() {
    return 1 + Math.floor(this.lines / 10);
  }

  @observe
  lock(count: number, spin: Spin, perfectClear: boolean, level: number) {
    const difficult = count > 0 && (count === 4 || spin !== null);
    const continued = difficult && this.backToBack > 0;
    const base = spin === 'full' ? spinPoints[count] : spin === 'mini' ? miniPoints[count] : clearPoints[count];

    this.fixed++;
    this.lines += count;
    this.combo = count ? this.combo + 1 : 0;
    if (count)
      this.backToBack = difficult ? this.backToBack + 1 : 0;

    const combo = Math.max(0, this.combo - 1);
    const points = (
      base * (continued ? 1.5 : 1) + 50 * combo + (perfectClear ? perfectPoints[count] : 0)
    ) * level;
    this.score += points;

    if (points) {
      const clear = clearNames[count];
      const name = perfectClear ? 'Perfect clear' :
        spin ? ['T-spin', spin === 'mini' && 'mini', clear].filter(Boolean).join(' ') : clear;
      this.lastClear = { name, piece: this.fixed, points, combo, backToBack: continued };
    }

    return combo;
  }
}

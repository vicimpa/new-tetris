import type { Game } from "./Game";
import { batch } from "@preact/signals-react";

export type Direction = -1 | 0 | 1;
export type RepeatTiming = { das: number; arr: number };
export const defaultRepeatTiming: RepeatTiming = { das: 140, arr: 38 };

export class HeldMotion {
  private game: Game | undefined;
  private horizontal: Direction = 0;
  private down = false;
  private moveAt = 0;
  private dropAt = 0;

  constructor(private timing = () => defaultRepeatTiming) {}

  set(game: Game, horizontal: Direction, down: boolean, now = performance.now()) {
    if (this.game !== game) this.reset();
    if (this.horizontal === horizontal && this.down === down) return;
    this.game = horizontal || down ? game : undefined;
    game.setHeldMovement(this, horizontal, down);

    if (horizontal && horizontal !== this.horizontal) {
      game.move(horizontal, 0);
      const { das, arr } = this.timing();
      this.moveAt = now + (das || arr);
    }
    if (down && !this.down) {
      game.move(0, -1);
      this.dropAt = now + 95;
    }
    this.horizontal = horizontal;
    this.down = down;
  }

  reset() {
    this.game?.setHeldMovement(this, 0, false);
    this.game = undefined;
    this.horizontal = 0;
    this.down = false;
  }

  update(game: Game, now: number) {
    if (this.game !== game || game.isEnd || game.isStop) return false;
    if (this.horizontal && now >= this.moveAt) {
      const interval = this.timing().arr;
      this.moveAt = now + interval;
      if (interval === 0) {
        batch(() => {
          while (game.move(this.horizontal, 0)) { /* move to the wall */ }
        });
      } else game.move(this.horizontal, 0);
    }
    if (this.down && now >= this.dropAt) {
      this.dropAt = now + 42;
      game.move(0, -1);
    }
  }
}

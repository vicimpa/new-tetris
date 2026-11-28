import type { Game } from "./Game";
import { HeldMotion, type Direction, type RepeatTiming } from "./HeldMotion";

// Physical button positions in the Standard Gamepad mapping.
const south = 0;
const east = 1;
const west = 2;
const north = 3;
const leftShoulder = 4;
const rightShoulder = 5;
const back = 8;
const start = 9;
const up = 12;
const down = 13;
const left = 14;
const right = 15;

export type MenuInput = 'up' | 'down' | 'left' | 'right' | 'select' | 'back' | 'start';
export type GamepadStatus = 'waiting' | 'connected' | 'unmapped' | 'unavailable';

function axis(value: number, previous: Direction): Direction {
  if (value < -(previous === -1 ? .35 : .55)) return -1;
  if (value > (previous === 1 ? .35 : .55)) return 1;
  return 0;
}

export class GamepadController {
  private held: HeldMotion;
  private index: number | null = null;
  private buttons = 0;
  private stickX: Direction = 0;
  private stickY: Direction = 0;
  private x: Direction = 0;
  private y: Direction = 0;
  private ready = false;
  private playing = false;
  private lastGame: Game | null = null;
  private unavailable = false;

  constructor(timing?: () => RepeatTiming) {
    this.held = new HeldMotion(timing);
  }

  update(game: Game, now: number, inMenu: boolean, onMenu: (input: MenuInput) => void, gameplay = true): GamepadStatus {
    let pads: (Gamepad | null)[];
    try {
      if (this.unavailable || typeof navigator.getGamepads !== 'function') return 'unavailable';
      pads = navigator.getGamepads();
    } catch {
      this.unavailable = true;
      return 'unavailable';
    }

    const pad = this.index === null ? null : pads.find(device =>
      device?.index === this.index && device.connected && device.mapping === 'standard'
    );
    if (this.index !== null && !pad) {
      this.index = null;
      this.ready = false;
      this.held.reset();
      if (this.lastGame === game && !game.isStop && !game.isEnd) game.pause();
      this.lastGame = null;
    }

    const available = pad ?? pads.find(device => device?.connected && device.mapping === 'standard');
    if (!available) return pads.some(device => device?.connected) ? 'unmapped' : 'waiting';
    this.index = available.index;

    let buttons = 0;
    for (let i = 0; i <= right; i++) {
      if (available.buttons[i]?.pressed) buttons |= 1 << i;
    }
    const pressed = (i: number) => (buttons & (1 << i)) !== 0;
    const justPressed = (i: number) => pressed(i) && (this.buttons & (1 << i)) === 0;
    this.stickX = axis(available.axes[0], this.stickX);
    this.stickY = axis(available.axes[1], this.stickY);
    const x = pressed(left) || pressed(right) ? Number(pressed(right)) - Number(pressed(left)) as Direction : this.stickX;
    const y = pressed(up) || pressed(down) ? Number(pressed(down)) - Number(pressed(up)) as Direction : this.stickY;

    // A held button that exposed a device or survived a menu transition must be released first.
    if (!this.ready || this.playing === inMenu) {
      this.held.reset();
      this.ready = !buttons && !x && !y;
      this.playing = !inMenu;
    } else if (inMenu) {
      if (justPressed(east) || justPressed(back)) onMenu('back');
      else if (justPressed(start)) onMenu('start');
      else if (justPressed(south)) onMenu('select');
      else if (y && y !== this.y) onMenu(y < 0 ? 'up' : 'down');
      else if (x && x !== this.x) onMenu(x < 0 ? 'left' : 'right');
      if (!game.isStop && !game.isEnd) this.lastGame = game;
    } else if (justPressed(start) || justPressed(back)) {
      this.lastGame = game;
      game.pause();
    } else if (gameplay) {
      const softDrop = pressed(down) || (this.stickY > 0 && !pressed(up));
      this.held.set(game, x, softDrop, now);
      this.held.update(game, now);
      if (x || softDrop) this.lastGame = game;

      if (justPressed(leftShoulder) || justPressed(rightShoulder)) {
        this.lastGame = game;
        game.hold();
      } else if (justPressed(up) || justPressed(north)) {
        this.lastGame = game;
        game.dash();
      } else if (justPressed(south) || justPressed(west)) {
        this.lastGame = game;
        game.rotate(justPressed(south) ? 1 : -1);
      }
    }

    this.buttons = buttons;
    this.x = x;
    this.y = y;
    return 'connected';
  }
}

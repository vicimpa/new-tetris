import type { Game } from "./Game";
import { HeldMotion, type Direction } from "./HeldMotion";
import { prop, reactive } from "@vicimpa/decorators";
import { signalPackedStore } from "&utils/signals";
import { t } from "@vicimpa/data-pack";
import { readRepeatTiming } from "&data/config";

const store = await signalPackedStore('controlls', t.obj({
  moveLeftKey: t.array(t.str()),
  moveRightKey: t.array(t.str()),
  softDropKey: t.array(t.str()),
  hardDropKey: t.array(t.str()),
  rotateKey: t.array(t.str()),
  holdKey: t.array(t.str()),
}), {
  moveLeftKey: ['ArrowLeft', 'KeyA'],
  moveRightKey: ['ArrowRight', 'KeyD'],
  softDropKey: ['ArrowDown', 'KeyS'],
  hardDropKey: ['Space', 'KeyX'],
  rotateKey: ['ArrowUp', 'KeyW'],
  holdKey: ['Enter', 'KeyC']
});

const rotateLeftStore = await signalPackedStore('rotateLeftKey', t.array(t.str()), ['KeyZ', 'KeyQ']);

@reactive()
export class Controller {
  @prop moveLeftKey = store.value.moveLeftKey;
  @prop moveRightKey = store.value.moveRightKey;
  @prop softDropKey = store.value.softDropKey;
  @prop hardDropKey = store.value.hardDropKey;
  @prop rotateKey = store.value.rotateKey;
  @prop rotateLeftKey = rotateLeftStore.value;
  @prop holdKey = store.value.holdKey;

  private held = new Set<string>();
  private motion = new HeldMotion(readRepeatTiming);

  private syncMovement(game: Game) {
    let direction: Direction = 0;
    let softDrop = false;
    for (const key of this.held) {
      if (this.moveLeftKey.includes(key)) direction = -1;
      else if (this.moveRightKey.includes(key)) direction = 1;
      else if (this.softDropKey.includes(key)) softDrop = true;
    }

    this.motion.set(game, direction, softDrop);
  }

  attach(game: Game, togglePause: () => void, gameplay = true) {
    const reset = () => {
      this.held.clear();
      this.motion.reset();
    };

    const onDown = (event: KeyboardEvent) => {
      const { code, target } = event;
      if (document.querySelector('dialog[open]')) return;
      if (code === 'Escape' && !game.isEnd) {
        if (!event.repeat) {
          reset();
          togglePause();
        }
        return;
      }
      if (!gameplay || game.isStop || game.isEnd || event.altKey || event.ctrlKey || event.metaKey) return;
      if (target instanceof Element && (target.closest('input, textarea, select, [contenteditable="true"]') ||
          ((code === 'Space' || code === 'Enter') && target.closest('button, a')))) return;

      const action = this.hardDropKey.includes(code) ? () => game.dash() :
        this.holdKey.includes(code) ? () => game.hold() :
        this.rotateKey.includes(code) ? () => game.rotate(1) :
        this.rotateLeftKey.includes(code) ? () => game.rotate(-1) : null;
      const motion = [this.moveLeftKey, this.moveRightKey, this.softDropKey].some(keys => keys.includes(code));

      if (!action && !motion) return;
      event.preventDefault();
      if (event.repeat) return;
      if (action) {
        action();
      } else {
        this.held.add(code);
        this.syncMovement(game);
      }
    };

    const onUp = ({ code }: KeyboardEvent) => {
      if (this.held.delete(code)) this.syncMovement(game);
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', reset);
    const unsubscribe = game.subscribe('pause', reset);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', reset);
      unsubscribe();
      reset();
    };
  }

  update(game: Game, now: number) {
    return this.motion.update(game, now);
  }

  save() {
    store.value = {
      moveLeftKey: this.moveLeftKey,
      moveRightKey: this.moveRightKey,
      rotateKey: this.rotateKey,
      hardDropKey: this.hardDropKey,
      softDropKey: this.softDropKey,
      holdKey: this.holdKey,
    };
    rotateLeftStore.value = this.rotateLeftKey;
  }
}

import type { Game } from "&core/Game";
import type { Figure } from "&core/Figure";
import { dangerInterval } from "&data/danger";
import { dangerVolume, volume } from "&sound";
import { clearSound, dangerSound, dropSound, holdSound, moveSound, pauseSound, resultSound, rotateSound, settleSound } from "&sound/cues";
import { dispose } from "&utils/function";
import { clamp } from "&utils/math";
import { useEffect } from "react";
import { effect, untracked } from "@preact/signals-react";

export function useSounds(game: Game, replayEnded = false) {
  useEffect(() => {
    if (replayEnded) return;
    let previous: Game['pressure'] = 'clear';
    return effect(() => {
      const pressure = game.pressure;
      const enabled = !game.isStop && pressure !== 'clear' && dangerVolume.value > 0 && volume.value > 0;
      if (!enabled) {
        previous = 'clear';
        return;
      }
      const changed = previous !== pressure;
      previous = pressure;
      let timer: number | undefined;
      let cancel: (() => void) | undefined;
      const beat = () => {
        const rows = game.rowsToTopOut;
        cancel = dangerSound(true, rows, dangerVolume.peek());
        timer = window.setTimeout(beat, dangerInterval(rows));
      };

      untracked(() => {
        if (pressure === 'critical') beat();
        else if (changed) cancel = dangerSound(false, game.rowsToTopOut, dangerVolume.peek());
      });
      return () => {
        window.clearTimeout(timer);
        cancel?.();
      };
    });
  }, [game, replayEnded]);

  useEffect(() => {
    let lastStep = -Infinity;
    let impactAt = -1;
    let clearAt = -1;
    let touching: Figure | null = null;
    const pan = (center: number) => clamp(1.2 * (center / game.width - .5), -.6, .6);
    return dispose(
      effect(() => {
        if (game.isStop) return;
        const landed = !game.isEnd && game.mode !== 'zen' && game.isLastY ? game.now : null;
        if (landed && landed !== touching) untracked(() => settleSound(false));
        touching = landed;
      }),
      game.subscribeMany({
        pause: pauseSound,
        move(_x, y, moved) {
          if (!moved || (y < 0 && game.mode !== 'zen' && game.isLastY)) return;
          const now = performance.now();
          if (now - lastStep < (y < 0 ? 44 : 24)) return;
          lastStep = now;
          moveSound(y < 0, pan(game.x + (game.now?.size ?? 0) / 2));
        },
        rotate(direction, rotated) {
          if (rotated) rotateSound(direction);
        },
        finish: resultSound,
        hold(held) {
          if (held) holdSound();
        },
        fix(locked) {
          if (locked && impactAt !== game.stats.fixed && clearAt !== game.stats.fixed) settleSound(true);
        },
        scoreHardDrop(piece, x, _landing, distance) {
          if (!distance) return;
          impactAt = game.stats.fixed + 1;
          const { left, width } = piece.rect();
          dropSound(distance, pan(x + left + width / 2));
        },
      }),
      game.stats.subscribe('lock', (count, spin, perfect, level, combo) => {
        if (!count && !spin) return;
        clearAt = game.stats.fixed;
        const levelUp = game.mode === 'marathon' && game.stats.level > level;
        clearSound(count, spin, perfect, combo, levelUp, impactAt === clearAt ? .028 : 0);
      }),
    );
  }, [game]);
}

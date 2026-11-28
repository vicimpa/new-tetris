import type { Game } from "&core/Game";
import { signalPackedStore } from "&utils/signals";
import { t } from "@vicimpa/data-pack";
import { useSignalEffect } from "@preact/signals-react";

const hiscore = await signalPackedStore('hiscore', t.uint(), 0);
const sprintBest = await signalPackedStore('sprintBest', t.uint(), 0);

export function useStats(game: Game, saveRecords = true) {
  useSignalEffect(() => {
    if (!saveRecords) return;
    if (game.mode === 'marathon') {
      const score = game.stats.score;
      if (score > hiscore.peek()) hiscore.value = score;
    } else if (game.result === 'cleared') {
      const time = Math.round(game.time);
      const best = sprintBest.peek();
      if (!best || time < best) sprintBest.value = time;
    }
  });

  return { hiscore, sprintBest };
}

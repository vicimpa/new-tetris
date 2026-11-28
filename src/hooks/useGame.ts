import { createGame, type GameMode } from "&core/Game";
import { ReplayPlayer, ReplayRecorder, type Replay } from "&core/Replay";
import { newSeed, readSeed, writeSeed } from "&data/random";
import { saveReplay } from "&data/replays";
import { useEffect, useState } from "react";
import { useLooper } from "./useLooper";

export function useGame() {
  const [recorder, setRecorder] = useState(() => new ReplayRecorder(createGame(readSeed())));
  const [player, setPlayer] = useState<ReplayPlayer | null>(null);
  const liveGame = recorder.game;
  const game = player?.game ?? liveGame;

  useEffect(() => {
    writeSeed(liveGame.seed);
    return recorder.attach(saveReplay);
  }, [recorder, liveGame]);

  useEffect(() => {
    function pauseOnBlur() {
      if (!game.isEnd && !game.isStop && !player?.done.peek()) game.pause();
    }

    function onVisibilityChange() {
      if (document.hidden) pauseOnBlur();
    }

    window.addEventListener('blur', pauseOnBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('blur', pauseOnBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [game, player]);

  useLooper((delta, now) => {
    const elapsed = Math.floor(now) - Math.floor(now - delta);
    if (player) player.update(elapsed);
    else game.update(elapsed);
  }, { maxDelta: Infinity, task: 'game' });

  return {
    game, player,
    restart(mode: GameMode = liveGame.mode, shuffle = false, play = liveGame.hasStarted) {
      setRecorder(new ReplayRecorder(createGame(shuffle ? newSeed() : liveGame.seed, mode, play)));
    },
    snapshot: () => recorder.snapshot(),
    watch: (replay: Replay) => setPlayer(new ReplayPlayer(replay)),
    stopWatching: () => setPlayer(null),
  };
}

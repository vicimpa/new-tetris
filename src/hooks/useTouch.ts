import type { Game } from "&core/Game";
import { TouchController } from "&core/TouchController";
import { useEffect, type RefObject } from "react";

export function useTouch(game: Game, board: RefObject<HTMLDivElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled || !board.current) return;
    return new TouchController().attach(board.current, game);
  }, [board, game, enabled]);
}

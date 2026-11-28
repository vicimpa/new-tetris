import { gameModes, type Game } from "&core/Game";
import { clamp } from "&utils/math";
import { useSignals } from "@preact/signals-react/runtime";
import type { CSSProperties } from "react";

export function BoardHeading({ game, active, status }: { game: Game; active: boolean; status: string }) {
  useSignals();
  const piece = game.hasStarted && game.now;
  let left = 0;
  let right = 0;
  if (piece) {
    const bounds = piece.rect();
    const rise = clamp((game.y + bounds.bottom + 1 - game.visibleHeight) / 2, 0, 1);
    if (rise) {
      const leftSpace = game.x + bounds.left;
      const rightSpace = game.width - (game.x + bounds.right + 1);
      left = rise * (1 - .54 * clamp(leftSpace / 4, 0, 1));
      right = rise * (1 - .54 * clamp(rightSpace / 4, 0, 1));
    }
  }

  return (
    <div className="board-heading" style={{ '--heading-left': left, '--heading-right': right } as CSSProperties}>
      <h2>{gameModes[game.mode].name}</h2>
      <span className={active ? 'play-state live' : 'play-state'}><i />{status}</span>
    </div>
  );
}

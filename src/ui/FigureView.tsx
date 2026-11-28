import type { Figure } from "&core/Figure";
import { colors } from "&data/colors";
import type { CSSProperties } from "react";

export function FigureView({ figure }: { figure?: Figure | null }) {
  if (!figure) return <span className="empty-piece" aria-label="Empty">—</span>;

  const { width, height, left, y: bottom } = figure.rect();
  const blocks = [];
  const color = colors[figure.raw.flat().find(Boolean)! - 1];
  for (let y = bottom + height - 1; y >= bottom; y--) {
    for (let x = left; x < left + width; x++) {
      const value = figure.get(x, y);
      blocks.push(<i key={`${x}:${y}`} className={value ? 'mini-block' : ''} />);
    }
  }

  return (
    <span
      className="mini-piece"
      role="img"
      aria-label={`${figure.kind} piece`}
      style={{ '--columns': width, '--piece-color': color } as CSSProperties}
    >
      {blocks}
    </span>
  );
}

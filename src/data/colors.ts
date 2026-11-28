import { Figure } from "&core/Figure";

export const colors = Figure.colors;

export function cellColor(value: number) {
  return colors[value - 1];
}

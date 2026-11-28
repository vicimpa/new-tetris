import type { Figure } from "./Figure";

type Offset = readonly [number, number];

// The rotation states are 0, clockwise, 180°, counterclockwise. Positive Y is up.
const standardRight: readonly Offset[] = [[-1, 0], [-1, 1], [0, -2], [-1, -2]];
const fromRight: readonly Offset[] = [[1, 0], [1, -1], [0, 2], [1, 2]];
const standardLeft: readonly Offset[] = [[1, 0], [1, 1], [0, -2], [1, -2]];
const fromLeft: readonly Offset[] = [[-1, 0], [-1, -1], [0, 2], [-1, 2]];

const standard = [
  [standardRight, standardLeft],
  [fromRight, fromRight],
  [standardLeft, standardRight],
  [fromLeft, fromLeft],
];

const long = [
  [[[-2, 0], [1, 0], [-2, -1], [1, 2]], [[-1, 0], [2, 0], [-1, 2], [2, -1]]],
  [[[-1, 0], [2, 0], [-1, 2], [2, -1]], [[2, 0], [-1, 0], [2, 1], [-1, -2]]],
  [[[2, 0], [-1, 0], [2, 1], [-1, -2]], [[1, 0], [-2, 0], [1, -2], [-2, 1]]],
  [[[1, 0], [-2, 0], [1, -2], [-2, 1]], [[-2, 0], [1, 0], [-2, -1], [1, 2]]],
] as const;

export function kickTests(figure: Figure, direction: 1 | -1): readonly Offset[] {
  const table = figure.kind === 'I' ? long : standard;
  return [[0, 0], ...table[figure.rotation][direction === 1 ? 0 : 1]];
}

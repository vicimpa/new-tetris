export const WARNING_ROWS = 6;

export const dangerInterval = (rows: number) => rows <= 0 ? 820 : rows === 1 ? 1030 : 1270;

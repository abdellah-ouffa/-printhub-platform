const RAIL_ROWS = 3
const FEWEST_PER_ROW = 5

export function splitIntoRows<T>(items: readonly T[]): T[][] {
  const rows = items.length >= RAIL_ROWS * FEWEST_PER_ROW ? RAIL_ROWS : 1
  return Array.from({ length: rows }, (_, row) => items.filter((_, index) => index % rows === row))
}

export function canMove(rows: readonly (readonly unknown[])[]): boolean {
  return rows.every((row) => row.length >= FEWEST_PER_ROW)
}

export function copiesToFill(listWidth: number, viewportWidth: number): number {
  return listWidth > 0 ? Math.max(1, Math.ceil(viewportWidth / listWidth)) : 1
}

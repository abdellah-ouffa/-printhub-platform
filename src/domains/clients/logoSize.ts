const LOGO_AREA = 6400
const MAX_HEIGHT = 64
const MAX_WIDTH = 176

type Size = { width: number; height: number }

export function fitLogo(natural: Size, opticalScale: number): Size {
  const ratio = natural.width / natural.height
  const height = Math.sqrt(LOGO_AREA / ratio) * opticalScale
  const width = height * ratio
  const reduction = Math.min(1, MAX_HEIGHT / height, MAX_WIDTH / width)
  return { width: Math.round(width * reduction), height: Math.round(height * reduction) }
}

export function balancedColumns(count: number): number {
  if (count <= 6) return Math.max(1, count)
  const emptyCells = (columns: number) => Math.ceil(count / columns) * columns - count
  return [6, 5, 4].reduce((best, columns) =>
    emptyCells(columns) < emptyCells(best) ? columns : best,
  )
}

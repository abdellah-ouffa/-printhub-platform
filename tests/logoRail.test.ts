import { describe, expect, it } from 'vitest'
import { toRoman } from '@/components/home/serviceNumeral'
import { canMove, copiesToFill, splitIntoRows } from '@/domains/clients/logoRows'
import { balancedColumns, fitLogo } from '@/domains/clients/logoSize'

describe('client logos', () => {
  it('moves three rows once there are enough logos', () => {
    const logos = Array.from({ length: 24 }, (_, index) => index)
    expect(splitIntoRows(logos).map((row) => row.length)).toEqual([8, 8, 8])
    expect(splitIntoRows(logos.slice(0, 8))).toHaveLength(1)
    expect(canMove(splitIntoRows(logos))).toBe(true)
    expect(canMove(splitIntoRows(logos.slice(0, 3)))).toBe(false)
  })

  it('repeats a row until it fills the screen', () => {
    expect(copiesToFill(1856, 1920)).toBe(2)
    expect(copiesToFill(1856, 1440)).toBe(1)
  })

  it('preserves proportions within the maximum size', () => {
    const { width, height } = fitLogo({ width: 600, height: 100 }, 1)
    expect(width).toBeLessThanOrEqual(176)
    expect(width / height).toBeCloseTo(6, 0)
  })

  it('fills complete rows', () => {
    expect([3, 8, 10, 12].map(balancedColumns)).toEqual([3, 4, 5, 6])
  })
})

describe('service numbering', () => {
  it('continues past the first six services', () => {
    expect([1, 4, 9, 14].map(toRoman)).toEqual(['i', 'iv', 'ix', 'xiv'])
  })
})

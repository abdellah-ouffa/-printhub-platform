import { describe, expect, it } from 'vitest'
import { toMenuPages } from '@/components/navigation/menuPages'

const group = (id: string, count: number) => ({
  id,
  title: id,
  items: Array.from({ length: count }, (_, index) => ({
    id: `${id}-${index}`,
    label: `${id} ${index}`,
    description: null,
    badge: null,
    href: '/',
    image: null,
  })),
})
const shape = (counts: number[]) =>
  toMenuPages(counts.map((count, index) => group(`g${index}`, count))).map((page) =>
    page.map((column) => column.map(({ items }) => items.length)),
  )

describe('product menu pages', () => {
  it('puts two groups side by side', () => {
    expect(shape([4, 3])).toEqual([[[4], [3]]])
  })
  it('stacks a third group in the shortest column', () => {
    expect(shape([2, 2, 2])).toEqual([[[2, 2], [2]]])
  })
  it('splits a long group and adds pages without losing products', () => {
    expect(shape([20])).toEqual([
      [[6], [6]],
      [[6], [2]],
    ])
  })
})

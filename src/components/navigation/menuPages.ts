import type { MenuGroup } from '@/domains/navigation/productMenuQuery'

const COLUMNS = 2
const COLUMN_ROWS = 8
const HEADING_ROWS = 2
const MAX_ITEMS = COLUMN_ROWS - HEADING_ROWS

export type MenuPage = MenuGroup[][]

function splitLongGroup(group: MenuGroup): MenuGroup[] {
  const parts = Math.ceil(group.items.length / MAX_ITEMS)
  return Array.from({ length: parts }, (_, part) => ({
    ...group,
    items: group.items.slice(part * MAX_ITEMS, (part + 1) * MAX_ITEMS),
  }))
}

const rowsOf = (column: MenuGroup[]) =>
  column.reduce((rows, { items }) => rows + HEADING_ROWS + items.length, 0)

const emptyPage = (): MenuPage => Array.from({ length: COLUMNS }, () => [])

export function toMenuPages(groups: MenuGroup[]): MenuPage[] {
  const pages = [emptyPage()]
  for (const group of groups.flatMap(splitLongGroup)) {
    const columns = pages[pages.length - 1] ?? []
    const heights = columns.map(rowsOf)
    const shortest = columns[heights.indexOf(Math.min(...heights))]
    if (shortest && rowsOf([...shortest, group]) <= COLUMN_ROWS) {
      shortest.push(group)
    } else {
      const page = emptyPage()
      page[0]?.push(group)
      pages.push(page)
    }
  }
  return pages
}

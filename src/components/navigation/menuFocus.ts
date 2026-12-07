export function findNextFocus(menu: HTMLElement, isBackward: boolean): HTMLElement | null {
  const tabs = [...menu.querySelectorAll<HTMLElement>('.products__tab')]
  const openTab = tabs.findIndex((tab) => tab.getAttribute('aria-expanded') === 'true')
  if (openTab < 0) return null
  const controls = [
    ...menu.querySelectorAll<HTMLElement>('.products__pane:not([inert]) :is(a, button)'),
  ]
  const focused = document.activeElement
  if (!isBackward && focused === tabs[openTab]) return controls[0] ?? null
  if (!isBackward && focused === controls[controls.length - 1]) return tabs[openTab + 1] ?? null
  if (isBackward && focused === controls[0]) return tabs[openTab] ?? null
  return null
}

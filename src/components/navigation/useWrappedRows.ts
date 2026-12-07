import { useEffect, type RefObject } from 'react'

export function useWrappedRows(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const list = bar.current
    if (!list) return
    const observer = new ResizeObserver(() => {
      list.removeAttribute('data-wrapped')
      const tabs = [...list.children].map((tab) => tab.getBoundingClientRect().top)
      if (Math.max(...tabs) > Math.min(...tabs)) list.setAttribute('data-wrapped', '')
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [bar])
}

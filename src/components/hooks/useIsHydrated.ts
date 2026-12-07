import { useSyncExternalStore } from 'react'

const neverChanges = () => () => undefined

export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  )
}

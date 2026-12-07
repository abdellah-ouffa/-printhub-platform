import { useCallback, useSyncExternalStore } from 'react'

const STORAGE_KEY = 'printhub-clients-paused'
const CHANGE_EVENT = 'printhub-clients-pause-change'
let pausedWithoutStorage = false

function readPreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return pausedWithoutStorage
  }
}

function writePreference(isPaused: boolean): void {
  pausedWithoutStorage = isPaused
  try {
    if (isPaused) window.localStorage.setItem(STORAGE_KEY, '1')
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    pausedWithoutStorage = isPaused
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(notify: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, notify)
  return () => window.removeEventListener(CHANGE_EVENT, notify)
}

export function usePausePreference(): [boolean, () => void] {
  const isPaused = useSyncExternalStore(subscribe, readPreference, () => false)
  const toggle = useCallback(() => writePreference(!readPreference()), [])
  return [isPaused, toggle]
}

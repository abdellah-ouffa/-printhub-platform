export class GateClosedError extends Error {
  constructor() {
    super('gate-closed')
    this.name = 'GateClosedError'
  }
}

type Waiter = { resolve: () => void; timer: ReturnType<typeof setTimeout> }

export type GateLimits = { concurrent: number; queued: number; waitMs: number }

export function createGate({ concurrent, queued, waitMs }: GateLimits) {
  let active = 0
  const waiting: Waiter[] = []

  const release = () => {
    const next = waiting.shift()
    if (!next) {
      active -= 1
      return
    }
    clearTimeout(next.timer)
    next.resolve()
  }

  const enter = (): Promise<void> => {
    if (active < concurrent) {
      active += 1
      return Promise.resolve()
    }
    if (waiting.length >= queued) return Promise.reject(new GateClosedError())
    return new Promise((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        timer: setTimeout(() => {
          waiting.splice(waiting.indexOf(waiter), 1)
          reject(new GateClosedError())
        }, waitMs),
      }
      waiting.push(waiter)
    })
  }

  return async function run<T>(task: () => Promise<T>): Promise<T> {
    await enter()
    try {
      return await task()
    } finally {
      release()
    }
  }
}

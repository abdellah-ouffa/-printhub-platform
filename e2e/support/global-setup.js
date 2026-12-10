import { verifyDisposableStack } from './disposable.js'

export default function globalSetup() {
  verifyDisposableStack()
}

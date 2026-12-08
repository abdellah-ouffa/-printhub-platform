import http from 'node:http'
import { CLIENT_ADDRESS_HEADER, resolveClientAddress, trustedProxies } from './client-address.mjs'
import { requestProblem } from './request-limits.mjs'

function refuse(response, { status, error }) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    Connection: 'close',
  })
  response.end(JSON.stringify({ error }))
}

export function installRequestGuard({ trustedProxySetting }) {
  const proxies = trustedProxies(trustedProxySetting)
  const createServer = http.createServer
  http.createServer = function createGuardedServer(...args) {
    const position = args.findIndex((argument) => typeof argument === 'function')
    if (position !== -1) {
      const listener = args[position]
      args[position] = function guardRequest(request, response) {
        request.headers[CLIENT_ADDRESS_HEADER] = resolveClientAddress(
          request.socket.remoteAddress,
          request.headers['x-forwarded-for'],
          proxies,
        )
        const problem = requestProblem(request.method, request.url, request.headers)
        if (problem) return refuse(response, problem)
        return listener.call(this, request, response)
      }
    }
    return createServer.apply(this, args)
  }
}

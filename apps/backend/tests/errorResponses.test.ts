import { describe, it, expect } from 'bun:test'
import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { appRouter } from '../src/router.js'
import { makeCtx } from './helpers.js'

function call(path: string, init?: RequestInit) {
  return fetchRequestHandler({
    endpoint: '/api/trpc',
    req: new Request(`http://localhost/api/trpc/${path}`, init),
    router: appRouter,
    createContext: () => makeCtx(),
  })
}

// tRPC adds stack traces unless NODE_ENV is "production", which tests never set,
// so these fail if hiding them ever depends on the environment again.
describe('API error responses — no internal stack traces', () => {
  it.each([
    ['unauthenticated query', 'lists.list', undefined, 401, 'UNAUTHORIZED'],
    ['invalid input', 'auth.login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }, 400, 'BAD_REQUEST'],
    ['unknown procedure', 'no.such', undefined, 404, 'NOT_FOUND'],
  ] as [string, string, RequestInit | undefined, number, string][])('%s', async (_name, path, init, status, code) => {
    const res = await call(path, init)
    expect(res.status).toBe(status)
    const { error } = await res.json() as { error: { message: string; data: Record<string, unknown> } }
    expect(error.data.code).toBe(code)
    expect(error.message).toBeTruthy()
    expect(error.data).not.toHaveProperty('stack')
  })
})

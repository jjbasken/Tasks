import { createTRPCClient, httpBatchLink } from '@trpc/client'
import { createTRPCContext } from '@trpc/tanstack-react-query'
import type { AppRouter } from '../../../backend/src/router.js'
import { createBoundedFetch } from './boundedFetch.js'

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext<AppRouter>()
const boundedFetch = createBoundedFetch()

export function createTrpcClient(getToken: () => string | null) {
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: '/api/trpc',
        fetch: boundedFetch,
        headers: () => {
          const token = getToken()
          return token ? { authorization: `Bearer ${token}` } : {}
        },
      }),
    ],
  })
}

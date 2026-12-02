import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTRPC, useTRPCClient } from '../lib/trpc.js'
import { useEffect } from 'react'
import { unwrapListKey, readListName, encryptListName } from '../lib/listCrypto.js'
import { useAuth } from './useAuth.js'
import { session } from '../lib/session.js'

export type DecryptedList = {
  id: string
  name: string
  isShared: boolean
  isPersonal: boolean
  isOwner: boolean
  encryptedListKey: string
  /** The tab this list opens on for the current user. */
  defaultView: 'now' | 'calendar'
  needsNameMigration?: boolean
}

// Rows cached by an older build may lack the field; anything unknown opens in Now.
function viewOf(row: { defaultView?: unknown }): 'now' | 'calendar' {
  return row.defaultView === 'calendar' ? 'calendar' : 'now'
}

export function useListsList() {
  const { isLoggedIn } = useAuth()
  const trpc = useTRPC()
  const client = useTRPCClient()
  const queryClient = useQueryClient()
  const query = useQuery(trpc.lists.list.queryOptions(undefined, {
    enabled: isLoggedIn,
    select: (rows): DecryptedList[] => {
      const stretchKey = session.getStretchKey()
      const privateKey = session.getPrivateKey()
      const publicKey = session.getPublicKey()
      if (!stretchKey || !privateKey || !publicKey) return []
      const keys = { stretchKey, privateKey, publicKey }
      return rows.map(row => {
        try {
          const listKey = unwrapListKey(row.encryptedListKey, keys)
          const { name, needsMigration } = readListName(row.encryptedName, listKey, keys, row.isOwner)
          return { ...row, defaultView: viewOf(row), name, needsNameMigration: needsMigration }
        } catch {
          return { ...row, defaultView: viewOf(row), name: 'Unable to decrypt list' }
        }
      })
    },
  }))
  useEffect(() => {
    if (!navigator.onLine) return
    const stretchKey = session.getStretchKey()
    const privateKey = session.getPrivateKey()
    const publicKey = session.getPublicKey()
    if (!stretchKey || !privateKey || !publicKey) return
    const keys = { stretchKey, privateKey, publicKey }
    const migrations = query.data?.filter(row => row.isOwner && row.needsNameMigration)
    if (!migrations?.length) return
    Promise.all(migrations.map(row => client.lists.rename.mutate({ listId: row.id, encryptedName: encryptListName(row.name, unwrapListKey(row.encryptedListKey, keys)) })))
      .then(() => queryClient.invalidateQueries({ queryKey: trpc.lists.list.queryKey() }))
      .catch(() => { /* Retry migration on the next successful list fetch. */ })
  }, [query.data, client, queryClient, trpc])
  return query
}

export function useCreateList() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  return useMutation(trpc.lists.create.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.lists.list.queryKey() }),
  }))
}

export function useInviteToList() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  return useMutation(trpc.lists.invite.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.lists.list.queryKey() }),
  }))
}

export function useDeleteList() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  return useMutation(trpc.lists.delete.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.lists.list.queryKey() }),
  }))
}

export function useLeaveList() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  return useMutation(trpc.lists.leave.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.lists.list.queryKey() }),
  }))
}

export function useSetListDefaultView() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const listKey = trpc.lists.list.queryKey()
  const mutationKey = trpc.lists.setDefaultView.mutationKey()
  // The mutation cache outlives TasksPage, including when the user switches routes.
  const isPending = useIsMutating({ mutationKey, exact: true }) > 0
  const mutation = useMutation(trpc.lists.setDefaultView.mutationOptions({
    onMutate: async ({ listId, view }) => {
      await queryClient.cancelQueries({ queryKey: listKey })
      const previous = queryClient.getQueryData(listKey)
      queryClient.setQueryData(listKey, rows => rows?.map(r => (r.id === listId ? { ...r, defaultView: view } : r)))
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(listKey, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKey }),
  }))

  function mutate(...args: Parameters<typeof mutation.mutate>) {
    if (queryClient.isMutating({ mutationKey, exact: true }) > 0) return
    mutation.mutate(...args)
  }

  return { mutate, isPending }
}

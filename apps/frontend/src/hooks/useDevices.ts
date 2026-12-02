import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTRPC } from '../lib/trpc.js'

export function useDeviceList() {
  const trpc = useTRPC()
  return useQuery(trpc.devices.list.queryOptions())
}

export function usePendingDevices() {
  const trpc = useTRPC()
  return useQuery(trpc.devices.listPending.queryOptions(undefined, { refetchInterval: 10_000 }))
}

export function useApproveDevice() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  return useMutation(trpc.devices.approve.mutationOptions({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: trpc.devices.listPending.queryKey() })
      queryClient.invalidateQueries({ queryKey: trpc.devices.list.queryKey() })
    },
  }))
}

export function useRevokeDevice() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  return useMutation(trpc.devices.revoke.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.devices.list.queryKey() }),
  }))
}

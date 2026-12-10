import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import type { FilterMutations } from '../../../common/types'
import { invalidateFilterVersionQueries, mutateFilterSnapshot } from '../admin/filterVersions/filterSnapshotApi'
import { clearPendingEdits } from '../admin/filterVersions/pendingFilterEdits'
import { reviewPending, settlePending } from './pendingReview'
import useEditingPayload from './useEditingPayload'

const usePendingChanges = (versionId: number | null) => {
  const queryClient = useQueryClient()
  const { saved, staged, batches, setBatches } = useEditingPayload(versionId)

  const review = useMemo(() => (saved ? reviewPending(saved, batches) : null), [saved, batches])

  const update = (next: FilterMutations[]) => {
    if (saved) {
      setBatches(settlePending(saved, next))
    }
  }

  const apply = useMutation({
    mutationFn: async () => {
      if (versionId !== null) {
        await mutateFilterSnapshot(versionId, batches)
      }
    },
    onSuccess: async () => {
      queryClient.setQueryData(['filter-snapshots-payload', versionId], staged)
      clearPendingEdits()
      await invalidateFilterVersionQueries(queryClient)
    },
  })

  return { review, count: review?.count ?? 0, batches, update, apply, discardAll: clearPendingEdits }
}

export default usePendingChanges

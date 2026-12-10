import { useQuery } from '@tanstack/react-query'
import { useMemo, useSyncExternalStore } from 'react'

import { mergeFilterMutations } from '../../../common/filterWordings'
import type { FilterMutations } from '../../../common/types'
import { fetchFilterSnapshotPayload } from '../admin/filterVersions/filterSnapshotApi'
import { readPendingEdits, subscribePendingEdits, writePendingEdits } from '../admin/filterVersions/pendingFilterEdits'
import { settlePending } from './pendingReview'

const NO_BATCHES: FilterMutations[] = []

const useEditingPayload = (versionId: number | null) => {
  const { data: saved, isLoading } = useQuery({
    queryKey: ['filter-snapshots-payload', versionId],
    queryFn: () => fetchFilterSnapshotPayload(versionId as number),
    enabled: versionId !== null,
  })

  const batches = useSyncExternalStore(subscribePendingEdits, () =>
    versionId === null ? NO_BATCHES : readPendingEdits(versionId)
  )

  const staged = useMemo(() => (saved ? batches.reduce(mergeFilterMutations, saved) : undefined), [saved, batches])

  const setBatches = (next: FilterMutations[]) => {
    if (versionId !== null) {
      writePendingEdits(versionId, next)
    }
  }

  const stage = (batch: FilterMutations) => {
    if (versionId !== null && saved) {
      writePendingEdits(versionId, settlePending(saved, [...readPendingEdits(versionId), batch]))
    }
  }

  return { saved, staged, batches, isLoading, stage, setBatches }
}

export default useEditingPayload

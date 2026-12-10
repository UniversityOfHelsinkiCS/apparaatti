import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { diffFilterPayloads, mergeFilterMutations } from '../../../common/filterWordings'
import type {
  FilterMutations,
  FilterSettingChange,
  FilterSettingsMutation,
  FilterTextChange,
} from '../../../common/types'
import {
  fetchFilterSnapshotPayload,
  invalidateFilterVersionQueries,
  mutateFilterSnapshot,
} from '../admin/filterVersions/filterSnapshotApi'
import { readEditingBaseline } from '../admin/filterVersions/filterVersionState'
import { undoSettingMutation } from './settingUndo'
import { undoTextMutation } from './wordingMutations'

const useSessionUndo = (versionId: number | null, open: boolean) => {
  const queryClient = useQueryClient()

  const { data: current } = useQuery({
    queryKey: ['filter-snapshots-payload', versionId],
    queryFn: () => fetchFilterSnapshotPayload(versionId as number),
    enabled: open && versionId !== null,
  })

  const baseline = versionId === null ? null : readEditingBaseline(versionId)
  const diff = open && current ? diffFilterPayloads(baseline ?? current, current) : null

  const undo = useMutation({
    mutationFn: async (mutations: FilterMutations) => {
      if (versionId !== null) {
        await mutateFilterSnapshot(versionId, mutations)
      }
    },
    onSuccess: () => invalidateFilterVersionQueries(queryClient),
  })

  const textMutations = (change: FilterTextChange): FilterMutations => ({
    wordings: [undoTextMutation(change)],
    settings: [],
  })

  const settingMutations = (change: FilterSettingChange): FilterMutations | null => {
    const mutation = baseline && current ? undoSettingMutation(change, baseline, current) : null
    return mutation ? { wordings: [], settings: [mutation] } : null
  }

  const allMutations = (): FilterMutations | null => {
    if (!diff || !baseline || !current) {
      return null
    }
    const settings: FilterSettingsMutation[] = []
    let working = current
    for (const change of diff.changedSettings) {
      const mutation = undoSettingMutation(change, baseline, working)
      if (mutation) {
        settings.push(mutation)
        working = mergeFilterMutations(working, { wordings: [], settings: [mutation] })
      }
    }
    const wordings = diff.changedTexts.map(undoTextMutation)
    return wordings.length + settings.length > 0 ? { wordings, settings } : null
  }

  return { diff, textMutations, settingMutations, allMutations, undo }
}

export default useSessionUndo

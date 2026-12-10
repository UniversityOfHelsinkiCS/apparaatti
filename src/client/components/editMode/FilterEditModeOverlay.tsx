import { useEffect, useState } from 'react'

import type { FilterSnapshotMeta } from '../../../common/types'
import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import useApi from '../../util/useApi'
import { fetchFilterSnapshotPayload } from '../admin/filterVersions/filterSnapshotApi'
import {
  readEditingBaseline,
  readVariantPickPending,
  storeEditingBaseline,
  storeVariantPickPending,
} from '../admin/filterVersions/filterVersionState'
import ChangeVariantDialog from './ChangeVariantDialog'
import EditModePanel from './EditModePanel'
import EditModeSavedSnackbar from './EditModeSavedSnackbar'
import ExitEditModeDialog from './ExitEditModeDialog'
import FilterOverviewDialog from './FilterOverviewDialog'
import WordingEditDialog from './WordingEditDialog'

const FilterEditModeOverlay = () => {
  const { isEditMode, editingVersionId, exitEditMode } = useFilterEditMode()
  const [isHiddenOpen, setIsHiddenOpen] = useState(false)
  const [isExitOpen, setIsExitOpen] = useState(false)
  const [isPickOpen, setIsPickOpen] = useState(readVariantPickPending)
  const { data: snapshots } = useApi<FilterSnapshotMeta[]>(
    'filter-snapshots',
    '/api/admin/filter-config/snapshots',
    'GET'
  )

  useEffect(() => {
    if (editingVersionId === null || readEditingBaseline(editingVersionId)) {
      return
    }
    void fetchFilterSnapshotPayload(editingVersionId).then(payload =>
      storeEditingBaseline({ versionId: editingVersionId, payload })
    )
  }, [editingVersionId])

  if (!isEditMode) {
    return null
  }

  const versionName =
    (snapshots ?? []).find(snapshot => snapshot.id === editingVersionId)?.name ?? String(editingVersionId)

  return (
    <>
      <EditModePanel
        versionName={versionName}
        onOpenHiddenWordings={() => setIsHiddenOpen(true)}
        onExit={() => setIsExitOpen(true)}
      />
      <FilterOverviewDialog open={isHiddenOpen} onClose={() => setIsHiddenOpen(false)} />
      <ExitEditModeDialog
        open={isExitOpen}
        versionId={editingVersionId}
        versionName={versionName}
        onClose={() => setIsExitOpen(false)}
        onConfirm={() => {
          setIsExitOpen(false)
          exitEditMode()
        }}
      />
      {isPickOpen && (
        <ChangeVariantDialog
          mustPick
          onClose={() => {
            storeVariantPickPending(false)
            setIsPickOpen(false)
          }}
        />
      )}
      <EditModeSavedSnackbar />
      <WordingEditDialog />
    </>
  )
}

export default FilterEditModeOverlay

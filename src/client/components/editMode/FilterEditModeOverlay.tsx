import { useEffect, useState } from 'react'

import type { FilterSnapshotMeta } from '../../../common/types'
import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import useApi from '../../util/useApi'
import { readVariantPickPending, storeVariantPickPending } from '../admin/filterVersions/filterVersionState'
import { readPendingVersion } from '../admin/filterVersions/pendingFilterEdits'
import ChangeVariantDialog from './ChangeVariantDialog'
import EditModeLeaveDialog from './EditModeLeaveDialog'
import EditModePanel from './EditModePanel'
import EditModeSavedSnackbar from './EditModeSavedSnackbar'
import FilterOverviewDialog from './FilterOverviewDialog'
import PendingChangesDialog from './PendingChangesDialog'
import useOtherEditors from './useOtherEditors'
import usePendingChanges from './usePendingChanges'
import WordingEditDialog from './WordingEditDialog'

type OpenDialog = 'overview' | 'review' | 'exit' | null

const FilterEditModeOverlay = () => {
  const { isEditMode, editingVersionId, exitEditMode, requestLeave } = useFilterEditMode()
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null)
  const [isPickOpen, setIsPickOpen] = useState(readVariantPickPending)
  const { data: snapshots } = useApi<FilterSnapshotMeta[]>(
    'filter-snapshots',
    '/api/admin/filter-config/snapshots',
    'GET'
  )
  const otherEditors = useOtherEditors(editingVersionId)
  const { count } = usePendingChanges(editingVersionId)

  useEffect(() => {
    if (!isEditMode) {
      return
    }
    const warn = (event: BeforeUnloadEvent) => {
      if (readPendingVersion() !== null) {
        event.preventDefault()
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isEditMode])

  if (!isEditMode) {
    return null
  }

  const versionName =
    (snapshots ?? []).find(snapshot => snapshot.id === editingVersionId)?.name ?? String(editingVersionId)
  const closeDialog = () => setOpenDialog(null)
  const exit = () => {
    closeDialog()
    exitEditMode()
  }

  return (
    <>
      <EditModePanel
        versionName={versionName}
        otherEditors={otherEditors}
        pendingCount={count}
        onOpenHiddenWordings={() => setOpenDialog('overview')}
        onApply={() => setOpenDialog('review')}
        onExit={() => setOpenDialog('exit')}
        onBackToAdmin={() => requestLeave(() => window.location.assign('/admin'))}
      />
      <FilterOverviewDialog open={openDialog === 'overview'} onClose={closeDialog} />
      <PendingChangesDialog
        open={openDialog === 'review'}
        mode="review"
        versionId={editingVersionId}
        versionName={versionName}
        onClose={closeDialog}
        onExit={exit}
      />
      <PendingChangesDialog
        open={openDialog === 'exit'}
        mode="exit"
        versionId={editingVersionId}
        versionName={versionName}
        onClose={closeDialog}
        onExit={exit}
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
      <EditModeLeaveDialog pendingCount={count} />
      <WordingEditDialog />
    </>
  )
}

export default FilterEditModeOverlay

import { Alert, Dialog, DialogContent, DialogTitle, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { FilterMutations } from '../../../common/types'
import { FilterMutateError } from '../admin/filterVersions/filterSnapshotApi'
import EditModeConfirmDialog from './EditModeConfirmDialog'
import PendingChangesActions, { type PendingDialogMode } from './PendingChangesActions'
import PendingChangesList from './PendingChangesList'
import usePendingChanges from './usePendingChanges'

type PendingChangesDialogProps = {
  open: boolean
  mode: PendingDialogMode
  versionId: number | null
  versionName: string
  onClose: () => void
  onExit: () => void
}

type PendingDrop = { kind: 'one'; next: FilterMutations[] } | { kind: 'all' }

const PendingChangesDialog = ({ open, mode, versionId, versionName, onClose, onExit }: PendingChangesDialogProps) => {
  const { t } = useTranslation()
  const { review, count, batches, update, apply, discardAll } = usePendingChanges(versionId)
  const [drop, setDrop] = useState<PendingDrop | null>(null)
  const disabled = !open || apply.isPending
  const isForbidden = apply.error instanceof FilterMutateError && apply.error.status === 403

  const close = () => {
    apply.reset()
    onClose()
  }

  const applyAll = () => {
    apply.mutate(undefined, { onSuccess: mode === 'exit' ? onExit : close })
  }

  const confirmDrop = () => {
    if (drop?.kind === 'one') {
      update(drop.next)
    }
    if (drop?.kind === 'all') {
      discardAll()
      if (mode === 'exit') onExit()
    }
    setDrop(null)
  }

  const confirmKey = drop?.kind === 'all' ? 'dropAllConfirm' : 'dropConfirm'

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="md"
      data-testid={mode === 'exit' ? 'exit-edit-mode-dialog' : 'pending-review-dialog'}
    >
      <DialogTitle>{t(`v2:filterWordings.pending.${mode}Title`)}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          {t('v2:filterWordings.pending.description', { name: versionName })}
        </Typography>
        {apply.isError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {t(isForbidden ? 'v2:filterWordings.pending.applyForbidden' : 'v2:filterWordings.pending.applyFailed')}
          </Alert>
        )}
        <PendingChangesList
          review={review}
          batches={batches}
          disabled={disabled}
          onDrop={next => setDrop({ kind: 'one', next })}
        />
      </DialogContent>
      <PendingChangesActions
        mode={mode}
        count={count}
        disabled={disabled}
        onClose={close}
        onDiscardAll={() => setDrop({ kind: 'all' })}
        onApply={applyAll}
        onExit={onExit}
      />
      <EditModeConfirmDialog
        open={drop !== null}
        title={t(`v2:filterWordings.pending.${confirmKey}.title`)}
        description={t(`v2:filterWordings.pending.${confirmKey}.description`)}
        confirmLabel={t(drop?.kind === 'all' ? 'v2:filterWordings.pending.discardAll' : 'v2:filterVersions.diff.undo')}
        cancelLabel={t('v2:filterWordings.pending.back')}
        onClose={() => setDrop(null)}
        onConfirm={confirmDrop}
      />
    </Dialog>
  )
}

export default PendingChangesDialog

import { DialogActions } from '@mui/material'
import { useTranslation } from 'react-i18next'

import BlackContainedButton from '../common/BlackContainedButton'
import BlackOutlinedButton from '../common/BlackOutlinedButton'

export type PendingDialogMode = 'review' | 'exit'

type PendingChangesActionsProps = {
  mode: PendingDialogMode
  count: number
  disabled: boolean
  onClose: () => void
  onDiscardAll: () => void
  onApply: () => void
  onExit: () => void
}

const PendingChangesActions = ({
  mode,
  count,
  disabled,
  onClose,
  onDiscardAll,
  onApply,
  onExit,
}: PendingChangesActionsProps) => {
  const { t } = useTranslation()
  const isExit = mode === 'exit'
  const hasChanges = count > 0

  return (
    <DialogActions>
      <BlackOutlinedButton type="button" onClick={onClose} disabled={disabled}>
        {t('v2:filterWordings.pending.continue')}
      </BlackOutlinedButton>
      {hasChanges && (
        <BlackOutlinedButton type="button" onClick={onDiscardAll} disabled={disabled}>
          {t(isExit ? 'v2:filterWordings.pending.discardAndExit' : 'v2:filterWordings.pending.discardAll')}
        </BlackOutlinedButton>
      )}
      {hasChanges && (
        <BlackContainedButton type="button" onClick={onApply} disabled={disabled}>
          {t(isExit ? 'v2:filterWordings.pending.applyAndExit' : 'v2:filterWordings.pending.apply')}
        </BlackContainedButton>
      )}
      {isExit && !hasChanges && (
        <BlackContainedButton type="button" onClick={onExit} disabled={disabled}>
          {t('v2:filterWordings.pending.exit')}
        </BlackContainedButton>
      )}
    </DialogActions>
  )
}

export default PendingChangesActions

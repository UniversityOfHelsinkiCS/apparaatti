import { Button, CircularProgress, DialogActions } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import BlackOutlinedButton from '../common/BlackOutlinedButton'
import EditModeConfirmDialog from './EditModeConfirmDialog'

type WordingTextActionsProps = {
  isSaving: boolean
  saveDisabled: boolean
  onUseShared?: () => void
  onCancel: () => void
  onSave: () => void
}

const WordingTextActions = ({ isSaving, saveDisabled, onUseShared, onCancel, onSave }: WordingTextActionsProps) => {
  const { t } = useTranslation()
  const [isConfirmingShared, setIsConfirmingShared] = useState(false)

  const confirmShared = () => {
    setIsConfirmingShared(false)
    onUseShared?.()
  }

  return (
    <DialogActions>
      <BlackOutlinedButton type="button" onClick={onCancel} disabled={isSaving}>
        {t('v2:filterWordings.popover.cancel')}
      </BlackOutlinedButton>
      {onUseShared && (
        <BlackOutlinedButton type="button" onClick={() => setIsConfirmingShared(true)} disabled={isSaving}>
          {t('v2:filterWordings.popover.useShared')}
        </BlackOutlinedButton>
      )}
      <Button
        variant="contained"
        color="secondary"
        onClick={onSave}
        disabled={isSaving || saveDisabled}
        startIcon={isSaving ? <CircularProgress size={16} /> : null}
      >
        {t('v2:filterWordings.popover.save')}
      </Button>
      <EditModeConfirmDialog
        open={isConfirmingShared}
        title={t('v2:filterWordings.useSharedConfirm.title')}
        description={t('v2:filterWordings.useSharedConfirm.description')}
        confirmLabel={t('v2:filterWordings.popover.useShared')}
        cancelLabel={t('v2:filterWordings.popover.cancel')}
        onClose={() => setIsConfirmingShared(false)}
        onConfirm={confirmShared}
      />
    </DialogActions>
  )
}

export default WordingTextActions

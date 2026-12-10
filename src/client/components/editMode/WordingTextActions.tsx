import { Button, DialogActions } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import BlackOutlinedButton from '../common/BlackOutlinedButton'
import EditModeConfirmDialog from './EditModeConfirmDialog'

type WordingTextActionsProps = {
  saveDisabled: boolean
  onUseShared?: () => void
  onCancel: () => void
  onSave: () => void
}

const WordingTextActions = ({ saveDisabled, onUseShared, onCancel, onSave }: WordingTextActionsProps) => {
  const { t } = useTranslation()
  const [isConfirmingShared, setIsConfirmingShared] = useState(false)

  const confirmShared = () => {
    setIsConfirmingShared(false)
    onUseShared?.()
  }

  return (
    <DialogActions>
      <BlackOutlinedButton type="button" onClick={onCancel}>
        {t('v2:filterWordings.popover.cancel')}
      </BlackOutlinedButton>
      {onUseShared && (
        <BlackOutlinedButton type="button" onClick={() => setIsConfirmingShared(true)}>
          {t('v2:filterWordings.popover.useShared')}
        </BlackOutlinedButton>
      )}
      <Button variant="contained" color="secondary" onClick={onSave} disabled={saveDisabled}>
        {t('v2:filterWordings.addToChanges')}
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

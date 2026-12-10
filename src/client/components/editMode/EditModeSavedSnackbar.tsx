import { Alert, Snackbar } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import usePendingChanges from './usePendingChanges'

const EditModeSavedSnackbar = () => {
  const { t } = useTranslation()
  const { editingVersionId, isStagedNoticeOpen, clearStaged } = useFilterEditMode()
  const { count } = usePendingChanges(editingVersionId)

  return (
    <Snackbar
      open={isStagedNoticeOpen}
      autoHideDuration={3000}
      onClose={clearStaged}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
    >
      <Alert severity="success" onClose={clearStaged} variant="filled">
        {t('v2:filterWordings.staged', { count })}
      </Alert>
    </Snackbar>
  )
}

export default EditModeSavedSnackbar

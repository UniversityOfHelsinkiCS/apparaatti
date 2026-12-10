import { useTranslation } from 'react-i18next'

import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import { clearPendingEdits } from '../admin/filterVersions/pendingFilterEdits'
import EditModeConfirmDialog from './EditModeConfirmDialog'

const EditModeLeaveDialog = ({ pendingCount }: { pendingCount: number }) => {
  const { t } = useTranslation()
  const { leaveRequest, cancelLeave } = useFilterEditMode()

  const leave = () => {
    clearPendingEdits()
    cancelLeave()
    leaveRequest?.()
  }

  return (
    <EditModeConfirmDialog
      open={leaveRequest !== null}
      title={t('v2:filterWordings.pending.leaveConfirm.title')}
      description={t('v2:filterWordings.pending.leaveConfirm.description', { count: pendingCount })}
      confirmLabel={t('v2:filterWordings.pending.leaveConfirm.confirm')}
      cancelLabel={t('v2:filterWordings.pending.back')}
      onClose={cancelLeave}
      onConfirm={leave}
    />
  )
}

export default EditModeLeaveDialog

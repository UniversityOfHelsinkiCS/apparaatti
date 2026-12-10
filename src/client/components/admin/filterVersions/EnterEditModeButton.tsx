import { useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'

import BlackOutlinedButton from '../../common/BlackOutlinedButton.tsx'
import EditModeConfirmDialog from '../../editMode/EditModeConfirmDialog.tsx'
import { storeEditingFilterVersionId, storeVariantPickPending } from './filterVersionState.ts'
import { clearPendingEdits, readPendingVersion, subscribePendingEdits } from './pendingFilterEdits.ts'

const EnterEditModeButton = ({ selectedId }: { selectedId: number | null }) => {
  const { t } = useTranslation()
  const pendingVersionId = useSyncExternalStore(subscribePendingEdits, readPendingVersion)
  const [isConfirming, setIsConfirming] = useState(false)

  const enter = (versionId: number) => {
    storeEditingFilterVersionId(versionId)
    storeVariantPickPending(true)
    window.location.assign('/')
  }

  const requestEnter = () => {
    if (selectedId === null) {
      return
    }
    if (pendingVersionId !== null && pendingVersionId !== selectedId) {
      setIsConfirming(true)
      return
    }
    enter(selectedId)
  }

  const discardAndEnter = () => {
    clearPendingEdits()
    setIsConfirming(false)
    if (selectedId !== null) {
      enter(selectedId)
    }
  }

  return (
    <>
      <BlackOutlinedButton type="button" onClick={requestEnter} disabled={selectedId === null}>
        {t('v2:filterVersions.enterEditMode')}
      </BlackOutlinedButton>
      <EditModeConfirmDialog
        open={isConfirming}
        title={t('v2:filterVersions.discardPendingConfirm.title')}
        description={t('v2:filterVersions.discardPendingConfirm.description')}
        confirmLabel={t('v2:filterVersions.discardPendingConfirm.confirm')}
        cancelLabel={t('v2:filterWordings.pending.back')}
        onClose={() => setIsConfirming(false)}
        onConfirm={discardAndEnter}
      />
    </>
  )
}

export default EnterEditModeButton

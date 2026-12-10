import { Alert } from '@mui/material'
import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'

import type { FilterSnapshotMeta } from '../../../../common/types.ts'
import { readPendingVersion, subscribePendingEdits } from './pendingFilterEdits.ts'

const FilterPendingEditsAlert = ({ versions }: { versions: FilterSnapshotMeta[] }) => {
  const { t } = useTranslation()
  const pendingVersionId = useSyncExternalStore(subscribePendingEdits, readPendingVersion)

  if (pendingVersionId === null) {
    return null
  }

  const name = versions.find(version => version.id === pendingVersionId)?.name ?? String(pendingVersionId)

  return (
    <Alert severity="warning" data-testid="version-pending-edits-warning">
      {t('v2:filterVersions.pendingIn', { name })}
    </Alert>
  )
}

export default FilterPendingEditsAlert

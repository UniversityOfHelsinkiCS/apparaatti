import { Alert } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { fetchOtherFilterEditors } from './filterSnapshotApi.ts'

const FilterVersionEditorsAlert = ({ versionId }: { versionId: number }) => {
  const { t } = useTranslation()
  const { data } = useQuery({
    queryKey: ['filter-edit-editors', versionId],
    queryFn: () => fetchOtherFilterEditors(versionId),
  })
  const otherEditors = data?.otherEditors ?? 0

  if (otherEditors === 0) {
    return null
  }

  return (
    <Alert severity="warning" data-testid="version-other-editors-warning">
      {t('v2:filterVersions.otherEditors', { count: otherEditors })}
    </Alert>
  )
}

export default FilterVersionEditorsAlert

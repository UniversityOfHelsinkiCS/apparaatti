import { Alert, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../common/types'
import FilterOrderRow from './FilterOrderRow'
import { flagMutations, orderMutations } from './filterSettingsMutations'
import useEditingPayload from './useEditingPayload'

const byDisplayOrder = (a: FilterConfig, b: FilterConfig) => a.displayOrder - b.displayOrder

const FilterOrderList = ({ versionId }: { versionId: number }) => {
  const { t } = useTranslation()
  const { staged, stage } = useEditingPayload(versionId)

  const filters = [...(staged?.filters ?? [])].sort(byDisplayOrder)

  const move = (index: number, direction: 1 | -1) => {
    const reordered = [...filters]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(index + direction, 0, moved)
    stage(orderMutations(reordered.map(filter => filter.id)))
  }

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">{t('v2:filterSettings.listTitle')}</Typography>
      <Alert severity="info">{t('v2:filterSettings.allVariantsNote')}</Alert>
      {filters.map((filter, index) => (
        <FilterOrderRow
          key={filter.id}
          filter={filter}
          isFirst={index === 0}
          isLast={index === filters.length - 1}
          onMove={direction => move(index, direction)}
          onToggleFlag={patch => stage(flagMutations(filter.id, patch))}
        />
      ))}
    </Stack>
  )
}

export default FilterOrderList

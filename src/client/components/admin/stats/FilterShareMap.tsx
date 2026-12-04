import { Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../../common/types.ts'
import FilterTreemap from './FilterTreemap.tsx'
import type { TileOf } from './FilterTreemapSector.tsx'
import { type FilterUsageTotals, heatCellSx } from './filterUsageData.ts'
import { percentageOf } from './statsChartData.ts'

type FilterShareMapProps = { configs: FilterConfig[]; total: FilterUsageTotals }

const FilterShareMap = ({ configs, total }: FilterShareMapProps) => {
  const { t } = useTranslation()
  const allOptionUsers = total.filters.flatMap(usage => usage.options).reduce((sum, option) => sum + option.users, 0)

  const tileOf: TileOf = (_filterId, _optionId, users) => {
    const share = percentageOf(users, allOptionUsers)
    const tile = { caption: `${share} %`, sx: heatCellSx(share) }
    return tile
  }

  return (
    <>
      <Typography variant="body2" sx={{ mb: 1 }}>
        {t('v2:admin.stats.filterUsage.shareHint')}
      </Typography>
      <FilterTreemap configs={configs} filters={total.filters} tileOf={tileOf} />
    </>
  )
}

export default FilterShareMap

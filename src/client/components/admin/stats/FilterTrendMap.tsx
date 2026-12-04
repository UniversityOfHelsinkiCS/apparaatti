import { Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../../common/types.ts'
import FilterTreemap from './FilterTreemap.tsx'
import type { TileOf } from './FilterTreemapSector.tsx'
import { type FilterUsageTotals, trendTileSx } from './filterUsageData.ts'
import { percentageOf } from './statsChartData.ts'

type FilterTrendMapProps = { configs: FilterConfig[]; total: FilterUsageTotals; previous: FilterUsageTotals }

const FilterTrendMap = ({ configs, total, previous }: FilterTrendMapProps) => {
  const { t } = useTranslation()

  const changeOf = (filterId: string, optionId: string, users: number) => {
    const previousFilter = previous.filters.find(usage => usage.filterId === filterId)
    const previousUsers = previousFilter?.options.find(option => option.optionId === optionId)?.users ?? 0
    const difference = percentageOf(users, total.visitors) - percentageOf(previousUsers, previous.visitors)
    return Number(difference.toFixed(1))
  }

  const changes = total.filters.flatMap(usage =>
    usage.options.map(option => changeOf(usage.filterId, option.optionId, option.users))
  )
  const largestChange = Math.max(0, ...changes.map(Math.abs))

  const tileOf: TileOf = (filterId, optionId, users) => {
    const change = changeOf(filterId, optionId, users)
    const tile = { caption: `${change > 0 ? '+' : ''}${change} pp`, sx: trendTileSx(change, largestChange) }
    return tile
  }

  return (
    <>
      <Typography variant="body2" sx={{ mb: 1 }}>
        {t('v2:admin.stats.filterUsage.trendHint')}
      </Typography>
      <FilterTreemap configs={configs} filters={total.filters} tileOf={tileOf} />
    </>
  )
}

export default FilterTrendMap

import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../../common/types.ts'
import FilterTreemapSector, { MAP_HEIGHT, MAP_WIDTH, type TileOf } from './FilterTreemapSector.tsx'
import type { FilterUsageTotal } from './filterUsageData.ts'
import { squarify } from './treemapLayout.ts'

type FilterTreemapProps = { configs: FilterConfig[]; filters: FilterUsageTotal[]; tileOf: TileOf }

const FilterTreemap = ({ configs, filters, tileOf }: FilterTreemapProps) => {
  const { t } = useTranslation()
  const sizeOf = (usage: FilterUsageTotal) => usage.options.reduce((sum, option) => sum + option.users, 0)
  const items = filters.map(usage => ({ key: usage.filterId, value: sizeOf(usage) }))
  const rects = squarify(items, MAP_WIDTH, MAP_HEIGHT)

  if (rects.length === 0) {
    return <Typography align="center">{t('v2:admin.stats.filterUsage.empty')}</Typography>
  }

  return (
    <Box sx={{ position: 'relative', width: '100%', aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
      {rects.map(rect => {
        const config = configs.find(candidate => candidate.id === rect.key)
        const usage = filters.find(candidate => candidate.filterId === rect.key)
        const sector =
          config && usage ? (
            <FilterTreemapSector key={rect.key} rect={rect} config={config} usage={usage} tileOf={tileOf} />
          ) : null
        return sector
      })}
    </Box>
  )
}

export default FilterTreemap

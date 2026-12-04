import { Box, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { memo } from 'react'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../../common/types.ts'
import {
  filterNameOf,
  type FilterUsageResponse,
  type FilterUsageTotal,
  heatCellSx,
  optionNameOf,
} from './filterUsageData.ts'
import { percentageOf } from './statsChartData.ts'

type FilterOptionRowProps = { config: FilterConfig; usage: FilterUsageTotal | undefined; visitors: number }

const FilterOptionRow = memo(function FilterOptionRow({ config, usage, visitors }: FilterOptionRowProps) {
  const used = percentageOf(usage?.users ?? 0, visitors)
  const options = [...(usage?.options ?? [])].sort((a, b) => b.users - a.users)

  return (
    <TableRow>
      <TableCell component="th" scope="row">
        {filterNameOf(config)}
      </TableCell>
      <TableCell sx={heatCellSx(used)}>{used} %</TableCell>
      <TableCell>
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }}>
          {options.map(option => {
            const percentage = percentageOf(option.users, visitors)
            const cell = (
              <Box key={option.optionId} sx={{ ...heatCellSx(percentage), px: 1, py: 0.5 }}>
                {optionNameOf(config, option.optionId)} {percentage} %
              </Box>
            )
            return cell
          })}
        </Stack>
      </TableCell>
    </TableRow>
  )
})

type FilterOptionHeatmapProps = { configs: FilterConfig[]; total: FilterUsageResponse['total'] }

const FilterOptionHeatmap = ({ configs, total }: FilterOptionHeatmapProps) => {
  const { t } = useTranslation()

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{t('v2:admin.stats.filterUsage.filter')}</TableCell>
            <TableCell>{t('v2:admin.stats.filterUsage.used')}</TableCell>
            <TableCell>{t('v2:admin.stats.filterUsage.optionsColumn')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {configs.map(config => (
            <FilterOptionRow
              key={config.id}
              config={config}
              usage={total.filters.find(usage => usage.filterId === config.id)}
              visitors={total.visitors}
            />
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

export default FilterOptionHeatmap

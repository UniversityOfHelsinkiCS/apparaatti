import { Box, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { memo } from 'react'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../../common/types.ts'
import { filterNameOf, type FilterUsageGroup, heatCellSx } from './filterUsageData.ts'
import { percentageOf } from './statsChartData.ts'

type FilterPeriodRowProps = { config: FilterConfig; groups: FilterUsageGroup[] }

const FilterPeriodRow = memo(function FilterPeriodRow({ config, groups }: FilterPeriodRowProps) {
  return (
    <TableRow>
      <TableCell component="th" scope="row" sx={{ whiteSpace: 'nowrap' }}>
        {filterNameOf(config)}
      </TableCell>
      {groups.map(group => {
        const users = group.filters.find(usage => usage.filterId === config.id)?.users ?? 0
        const percentage = percentageOf(users, group.visitors)
        const cell = (
          <TableCell key={group.label} sx={heatCellSx(percentage)}>
            {percentage} %
          </TableCell>
        )
        return cell
      })}
    </TableRow>
  )
})

type FilterPeriodHeatmapProps = { configs: FilterConfig[]; groups: FilterUsageGroup[] }

const FilterPeriodHeatmap = ({ configs, groups }: FilterPeriodHeatmapProps) => {
  const { t } = useTranslation()

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{t('v2:admin.stats.filterUsage.filter')}</TableCell>
            {groups.map(group => (
              <TableCell key={group.label} sx={{ whiteSpace: 'nowrap' }}>
                {group.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {configs.map(config => (
            <FilterPeriodRow key={config.id} config={config} groups={groups} />
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

export default FilterPeriodHeatmap

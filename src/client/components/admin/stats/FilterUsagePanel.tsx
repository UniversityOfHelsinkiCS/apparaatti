import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { GroupBy } from '../../../../common/datelabels.ts'
import type { FilterConfig } from '../../../../common/types.ts'
import useApi from '../../../util/useApi.tsx'
import FilterOptionHeatmap from './FilterOptionHeatmap.tsx'
import FilterPeriodHeatmap from './FilterPeriodHeatmap.tsx'
import FilterShareMap from './FilterShareMap.tsx'
import FilterTrendMap from './FilterTrendMap.tsx'
import type { FilterUsageResponse } from './filterUsageData.ts'

type FilterUsageView = 'heatmap' | 'trend' | 'usage'

type FilterUsagePanelProps = { startDateTime: string; endDateTime: string; groupBy: GroupBy; includeAdmins: boolean }

const FilterUsagePanel = ({ startDateTime, endDateTime, groupBy, includeAdmins }: FilterUsagePanelProps) => {
  const { t } = useTranslation()
  const [view, setView] = useState<FilterUsageView>('heatmap')
  const endpoint = `/api/admin/stats/filters?start=${encodeURIComponent(startDateTime)}&end=${encodeURIComponent(endDateTime)}&groupBy=${encodeURIComponent(groupBy)}&includeAdmins=${includeAdmins}`
  const { data, isLoading } = useApi<FilterUsageResponse>(
    `admin-stats-filters-${startDateTime}-${endDateTime}-${groupBy}-${includeAdmins}`,
    endpoint,
    'GET'
  )
  const { data: configs } = useApi<FilterConfig[]>('admin-filter-config', '/api/admin/filter-config', 'GET')

  if (isLoading || !data || !configs) {
    return <Typography align="center">{t('v2:admin.stats.loading')}</Typography>
  }

  return (
    <>
      <Typography variant="h4" align="center" sx={{ mb: 2 }}>
        {t('v2:admin.stats.filterUsage.title')}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={view}
          onChange={(_event, value: FilterUsageView | null) => value && setView(value)}
        >
          <ToggleButton value="heatmap">{t('v2:admin.stats.filterUsage.views.heatmap')}</ToggleButton>
          <ToggleButton value="trend">{t('v2:admin.stats.filterUsage.views.trend')}</ToggleButton>
          <ToggleButton value="usage">{t('v2:admin.stats.filterUsage.views.usage')}</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      {view === 'heatmap' && (
        <>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            {t('v2:admin.stats.filterUsage.byOption')}
          </Typography>
          <FilterOptionHeatmap configs={configs} total={data.total} />
          <Typography variant="subtitle1" sx={{ mt: 4, mb: 1 }}>
            {t('v2:admin.stats.filterUsage.byPeriod')}
          </Typography>
          <FilterPeriodHeatmap configs={configs} groups={data.groups} />
        </>
      )}
      {view === 'trend' && <FilterTrendMap configs={configs} total={data.total} previous={data.previous} />}
      {view === 'usage' && <FilterShareMap configs={configs} total={data.total} />}
    </>
  )
}

export default FilterUsagePanel

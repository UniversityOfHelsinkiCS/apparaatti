import { Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { GroupBy } from '../../../../common/datelabels.ts'
import type { FilterConfig } from '../../../../common/types.ts'
import useApi from '../../../util/useApi.tsx'
import FilterOptionHeatmap from './FilterOptionHeatmap.tsx'
import FilterPeriodHeatmap from './FilterPeriodHeatmap.tsx'
import type { FilterUsageResponse } from './filterUsageData.ts'

type FilterUsagePanelProps = { startDateTime: string; endDateTime: string; groupBy: GroupBy }

const FilterUsagePanel = ({ startDateTime, endDateTime, groupBy }: FilterUsagePanelProps) => {
  const { t } = useTranslation()
  const endpoint = `/api/admin/stats/filters?start=${encodeURIComponent(startDateTime)}&end=${encodeURIComponent(endDateTime)}&groupBy=${encodeURIComponent(groupBy)}`
  const { data, isLoading } = useApi<FilterUsageResponse>(
    `admin-stats-filters-${startDateTime}-${endDateTime}-${groupBy}`,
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
      <Typography variant="subtitle1" sx={{ mb: 1 }}>
        {t('v2:admin.stats.filterUsage.byOption')}
      </Typography>
      <FilterOptionHeatmap configs={configs} total={data.total} />
      <Typography variant="subtitle1" sx={{ mt: 4, mb: 1 }}>
        {t('v2:admin.stats.filterUsage.byPeriod')}
      </Typography>
      <FilterPeriodHeatmap configs={configs} groups={data.groups} />
    </>
  )
}

export default FilterUsagePanel

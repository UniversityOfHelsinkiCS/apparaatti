import { Box, Typography } from '@mui/material'
import { BarChart } from '@mui/x-charts/BarChart'
import { useTranslation } from 'react-i18next'

import { hy } from '../../common/hy/hyTokens.ts'
import type { StatsFilters, StatsResponse, StatsRow } from './organisationGroups.ts'
import { conversionOf } from './statsChartData.ts'

const CHART_HEIGHT = 320

type ConversionRateProps = {
  rows: StatsRow[]
  total: StatsResponse['total'] | undefined
  filters: StatsFilters
  isLoading: boolean
}

const ConversionRate = ({ rows, total, filters, isLoading }: ConversionRateProps) => {
  const { t } = useTranslation()
  const overall = conversionOf(total?.visitors ?? [], total?.clickers ?? [], filters)
  const perRow = rows.map(row => conversionOf(row.visitors, row.clickers ?? [], filters))

  if (isLoading) {
    return <Typography align="center">{t('v2:admin.stats.loading')}</Typography>
  }

  return (
    <Box>
      <Typography variant="h4" align="center" sx={{ mb: 1 }}>
        {t('v2:admin.stats.conversion.title')}
      </Typography>
      <Typography variant="h5" component="p" align="center" sx={{ mb: 2 }}>
        {t('v2:admin.stats.conversion.summary', overall)}
      </Typography>
      <BarChart
        height={CHART_HEIGHT}
        margin={{ top: 20, right: 20, bottom: 60, left: 50 }}
        xAxis={[{ scaleType: 'band', data: rows.map(row => row.label) }]}
        yAxis={[{ min: 0, max: 100 }]}
        series={[
          {
            data: perRow.map(conversion => conversion.percentage),
            label: t('v2:admin.stats.conversion.series'),
            color: hy.bgColor.primary,
            valueFormatter: (value: number | null, { dataIndex }: { dataIndex: number }) =>
              `${value ?? 0} % (${perRow[dataIndex]?.clickers ?? 0} / ${perRow[dataIndex]?.visitors ?? 0})`,
          },
        ]}
        slotProps={{ tooltip: { trigger: 'axis' } }}
      />
    </Box>
  )
}

export default ConversionRate

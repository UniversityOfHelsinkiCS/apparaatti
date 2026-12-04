import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { PieChart } from '@mui/x-charts/PieChart'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { StatsFilters, StatsPhase, StatsResponse, StatsVisitorGroup } from './organisationGroups.ts'
import ProgrammeLegend from './ProgrammeLegend.tsx'
import { programmePie } from './statsChartData.ts'

const PIE_HEIGHT = 320
const PIE_CENTER = PIE_HEIGHT / 2
const SERIES_ID = 'programmes'

type ProgrammePieProps = {
  visitors: StatsVisitorGroup[]
  programmeNames: StatsResponse['programmeNames']
  filters: StatsFilters
  isLoading: boolean
  onToggleProgramme: (phase: StatsPhase, programmeKey: string) => void
}

const ProgrammePie = ({ visitors, programmeNames, filters, isLoading, onToggleProgramme }: ProgrammePieProps) => {
  const { t } = useTranslation()
  const [phase, setPhase] = useState<StatsPhase>('phase1')
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null)

  const pie = programmePie(visitors, filters, phase, programmeNames, t('v2:admin.stats.programmes.unknown'))
  const hiddenProgrammes = phase === 'phase1' ? filters.phase1 : filters.phase2
  const isEmpty = isLoading || pie.data.length === 0
  const toggle = useCallback(
    (programmeKey: string) => onToggleProgramme(phase, programmeKey),
    [onToggleProgramme, phase]
  )

  return (
    <>
      <Typography variant="subtitle1" align="center" sx={{ mb: 1 }}>
        {t('v2:admin.stats.programmes.title')}
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={phase}
          onChange={(_event, value: StatsPhase | null) => value && setPhase(value)}
        >
          <ToggleButton value="phase1">{t('v2:admin.stats.programmes.phase1')}</ToggleButton>
          <ToggleButton value="phase2">{t('v2:admin.stats.programmes.phase2')}</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Box sx={{ height: PIE_HEIGHT, position: 'relative' }}>
        {isEmpty ? (
          <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography>{isLoading ? t('v2:admin.stats.loading') : t('v2:admin.stats.programmes.noData')}</Typography>
          </Box>
        ) : (
          <>
            <PieChart
              height={PIE_HEIGHT}
              hideLegend
              margin={{ top: 0, bottom: 0, left: 0, right: 0 }}
              highlightedItem={highlightedIndex === null ? null : { seriesId: SERIES_ID, dataIndex: highlightedIndex }}
              onHighlightChange={item => setHighlightedIndex(item?.dataIndex ?? null)}
              onItemClick={(_event, _pieItem, item: { id?: string | number }) => toggle(String(item.id))}
              sx={{ '& .MuiPieChart-arc': { cursor: 'pointer' } }}
              series={[
                {
                  id: SERIES_ID,
                  data: pie.data,
                  valueFormatter: pie.valueFormatter,
                  cy: PIE_CENTER,
                  innerRadius: 70,
                  outerRadius: PIE_CENTER - 10,
                  highlightScope: { fade: 'global', highlight: 'item' },
                },
              ]}
            />
            {pie.total > 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <Typography variant="h4">{pie.total}</Typography>
              </Box>
            )}
          </>
        )}
      </Box>

      {!isEmpty && (
        <ProgrammeLegend
          key={phase}
          data={pie.data}
          total={pie.total}
          hiddenProgrammes={hiddenProgrammes}
          highlightedIndex={highlightedIndex}
          onHighlight={setHighlightedIndex}
          onToggle={toggle}
        />
      )}
    </>
  )
}

export default ProgrammePie

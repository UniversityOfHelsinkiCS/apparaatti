import { Box, List, ListItemButton, TextField, Typography } from '@mui/material'
import { memo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { percentageOf } from './statsChartData.ts'

const LIST_HEIGHT = 240

type LegendSlice = { id: string; value: number; label: string; color: string }

type ProgrammeLegendRowProps = {
  slice: LegendSlice
  index: number
  total: number
  isHidden: boolean
  isHighlighted: boolean
  onHighlight: (index: number | null) => void
  onToggle: (programmeKey: string) => void
}

const ProgrammeLegendRow = memo(function ProgrammeLegendRow({
  slice,
  index,
  total,
  isHidden,
  isHighlighted,
  onHighlight,
  onToggle,
}: ProgrammeLegendRowProps) {
  return (
    <ListItemButton
      dense
      selected={isHighlighted}
      onClick={() => onToggle(slice.id)}
      onMouseEnter={() => onHighlight(index)}
      onMouseLeave={() => onHighlight(null)}
      onFocus={() => onHighlight(index)}
      onBlur={() => onHighlight(null)}
      sx={{ gap: 1, opacity: isHidden ? 0.35 : 1, textDecoration: isHidden ? 'line-through' : 'none' }}
    >
      <Box sx={{ width: 12, height: 12, borderRadius: '50%', flexShrink: 0, backgroundColor: slice.color }} />
      <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>
        {slice.label}
      </Typography>
      <Typography variant="body2" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {slice.value} ({percentageOf(slice.value, total)} %)
      </Typography>
    </ListItemButton>
  )
})

type ProgrammeLegendProps = {
  data: LegendSlice[]
  total: number
  hiddenProgrammes: string[]
  highlightedIndex: number | null
  onHighlight: (index: number | null) => void
  onToggle: (programmeKey: string) => void
}

const ProgrammeLegend = ({
  data,
  total,
  hiddenProgrammes,
  highlightedIndex,
  onHighlight,
  onToggle,
}: ProgrammeLegendProps) => {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')

  const query = search.trim().toLocaleLowerCase()
  const rows = data
    .map((slice, index) => ({ slice, index }))
    .filter(({ slice }) => slice.label.toLocaleLowerCase().includes(query))

  return (
    <Box sx={{ mt: 1 }}>
      <TextField
        size="small"
        fullWidth
        label={t('v2:admin.stats.programmes.search')}
        value={search}
        onChange={event => setSearch(event.target.value)}
      />
      <List dense disablePadding sx={{ height: LIST_HEIGHT, overflowY: 'auto', mt: 1 }}>
        {rows.map(({ slice, index }) => (
          <ProgrammeLegendRow
            key={slice.id}
            slice={slice}
            index={index}
            total={total}
            isHidden={hiddenProgrammes.includes(slice.id)}
            isHighlighted={highlightedIndex === index}
            onHighlight={onHighlight}
            onToggle={onToggle}
          />
        ))}
        {rows.length === 0 && (
          <Typography variant="body2" sx={{ p: 1 }}>
            {t('v2:admin.stats.programmes.noMatches')}
          </Typography>
        )}
      </List>
    </Box>
  )
}

export default ProgrammeLegend

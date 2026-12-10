import { Chip, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import BlackOutlinedButton from '../../common/BlackOutlinedButton.tsx'
import { DIFF_ROW_SX } from './DiffLine.tsx'

type FilterDiffRowFrameProps = {
  filterId: string
  fieldLabel: string
  variantName: string | null
  optionId: string | null
  onUndo?: () => void
  undoDisabled: boolean
  children: ReactNode
}

const FilterDiffRowFrame = ({
  filterId,
  fieldLabel,
  variantName,
  optionId,
  onUndo,
  undoDisabled,
  children,
}: FilterDiffRowFrameProps) => {
  const { t } = useTranslation()

  return (
    <Stack spacing={0.5} sx={DIFF_ROW_SX} data-testid="filter-diff-row">
      <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
        <Typography variant="subtitle2">{filterId}</Typography>
        <Chip size="small" label={fieldLabel} />
        {variantName && <Chip size="small" variant="outlined" label={variantName} />}
        {optionId && <Chip size="small" variant="outlined" label={optionId} />}
        {onUndo && (
          <BlackOutlinedButton type="button" size="small" onClick={onUndo} disabled={undoDisabled} sx={{ ml: 'auto' }}>
            {t('v2:filterVersions.diff.undo')}
          </BlackOutlinedButton>
        )}
      </Stack>
      {children}
    </Stack>
  )
}

export default FilterDiffRowFrame

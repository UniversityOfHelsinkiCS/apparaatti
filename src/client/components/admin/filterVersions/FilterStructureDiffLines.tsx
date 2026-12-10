import { Box, Stack } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterPayloadDiff } from '../../../../common/types.ts'
import BlackOutlinedButton from '../../common/BlackOutlinedButton.tsx'
import { DIFF_ROW_SX, DiffLine } from './DiffLine.tsx'

export type StructureDiffRow = {
  kind: 'addedVariant' | 'removedVariant' | 'addedOption' | 'removedOption'
  filterId: string
  variantName: string
  optionId: string | null
}

type FilterStructureDiffLinesProps = {
  diff: FilterPayloadDiff
  onDrop?: (row: StructureDiffRow) => (() => void) | undefined
  dropDisabled?: boolean
}

const structureRows = (diff: FilterPayloadDiff): StructureDiffRow[] => [
  ...diff.addedVariants.map(row => ({ kind: 'addedVariant' as const, ...row, optionId: null })),
  ...diff.removedVariants.map(row => ({ kind: 'removedVariant' as const, ...row, optionId: null })),
  ...diff.addedOptions.map(row => ({ kind: 'addedOption' as const, ...row })),
  ...diff.removedOptions.map(row => ({ kind: 'removedOption' as const, ...row })),
]

const FilterStructureDiffLines = ({ diff, onDrop, dropDisabled = false }: FilterStructureDiffLinesProps) => {
  const { t } = useTranslation()

  const describe = (row: StructureDiffRow) =>
    t(`v2:filterVersions.diff.${row.kind}`, { filter: row.filterId, variant: row.variantName, option: row.optionId })

  return (
    <>
      {structureRows(diff).map(row => {
        const drop = onDrop?.(row)
        const sign = row.kind.startsWith('added') ? '+' : '-'
        return (
          <Stack
            key={`${row.kind}-${row.filterId}-${row.variantName}-${row.optionId}`}
            direction="row"
            spacing={1}
            alignItems="center"
            sx={DIFF_ROW_SX}
            data-testid="filter-structure-diff-row"
          >
            <Box sx={{ flexGrow: 1 }}>
              <DiffLine sign={sign} parts={[{ text: describe(row), kind: 'same' }]} />
            </Box>
            {drop && (
              <BlackOutlinedButton type="button" size="small" onClick={drop} disabled={dropDisabled}>
                {t('v2:filterVersions.diff.undo')}
              </BlackOutlinedButton>
            )}
          </Stack>
        )
      })}
    </>
  )
}

export default FilterStructureDiffLines

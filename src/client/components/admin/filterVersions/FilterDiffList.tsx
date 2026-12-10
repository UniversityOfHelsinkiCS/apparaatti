import { Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterPayloadDiff, FilterSettingChange, FilterTextChange } from '../../../../common/types.ts'
import FilterSettingDiffRow from './FilterSettingDiffRow.tsx'
import FilterStructureDiffLines, { type StructureDiffRow } from './FilterStructureDiffLines.tsx'
import FilterTextDiffRow from './FilterTextDiffRow.tsx'

type FilterDiffListProps = {
  diff: FilterPayloadDiff | null
  emptyMessage?: string
  textUndo?: (change: FilterTextChange) => (() => void) | undefined
  settingUndo?: (change: FilterSettingChange) => (() => void) | undefined
  structureUndo?: (row: StructureDiffRow) => (() => void) | undefined
  undoDisabled?: boolean
}

const FilterDiffList = ({
  diff,
  emptyMessage,
  textUndo,
  settingUndo,
  structureUndo,
  undoDisabled = false,
}: FilterDiffListProps) => {
  const { t } = useTranslation()

  if (!diff) {
    return <Typography variant="body2">{t('v2:filterVersions.diff.loading')}</Typography>
  }

  const isEmpty =
    diff.addedVariants.length === 0 &&
    diff.removedVariants.length === 0 &&
    diff.addedOptions.length === 0 &&
    diff.removedOptions.length === 0 &&
    diff.changedTexts.length === 0 &&
    diff.changedSettings.length === 0

  if (isEmpty) {
    return <Typography variant="body2">{emptyMessage ?? t('v2:filterVersions.diff.empty')}</Typography>
  }

  return (
    <Stack spacing={0.5}>
      <FilterStructureDiffLines diff={diff} onDrop={structureUndo} dropDisabled={undoDisabled} />
      {diff.changedTexts.map((change, index) => (
        <FilterTextDiffRow
          key={`${change.filterId}-${change.field}-${change.variantName}-${change.optionId}-${index}`}
          change={change}
          onUndo={textUndo?.(change)}
          undoDisabled={undoDisabled}
        />
      ))}
      {diff.changedSettings.map((change, index) => (
        <FilterSettingDiffRow
          key={`${change.filterId}-${change.field}-${change.variantName}-${change.optionId}-${index}`}
          change={change}
          onUndo={settingUndo?.(change)}
          undoDisabled={undoDisabled}
        />
      ))}
    </Stack>
  )
}

export default FilterDiffList

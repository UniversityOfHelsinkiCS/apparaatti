import { useTranslation } from 'react-i18next'

import type { FilterSettingChange } from '../../../../common/types.ts'
import { WordDiffLines } from './DiffLine.tsx'
import FilterDiffRowFrame from './FilterDiffRowFrame.tsx'

type FilterSettingDiffRowProps = { change: FilterSettingChange; onUndo?: () => void; undoDisabled: boolean }

const FilterSettingDiffRow = ({ change, onUndo, undoDisabled }: FilterSettingDiffRowProps) => {
  const { t } = useTranslation()

  return (
    <FilterDiffRowFrame
      filterId={change.filterId}
      fieldLabel={t(`v2:filterSettings.field.${change.field}`, { defaultValue: change.field })}
      variantName={change.variantName}
      optionId={change.optionId}
      onUndo={onUndo}
      undoDisabled={undoDisabled}
    >
      <WordDiffLines before={change.from ?? '—'} after={change.to ?? '—'} />
    </FilterDiffRowFrame>
  )
}

export default FilterSettingDiffRow

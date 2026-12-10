import { useTranslation } from 'react-i18next'

import type { FilterTextChange, Language } from '../../../../common/types.ts'
import { WordDiffLines } from './DiffLine.tsx'
import FilterDiffRowFrame from './FilterDiffRowFrame.tsx'

const LANGUAGES: Language[] = ['fi', 'sv', 'en']

type FilterTextDiffRowProps = { change: FilterTextChange; onUndo?: () => void; undoDisabled: boolean }

const FilterTextDiffRow = ({ change, onUndo, undoDisabled }: FilterTextDiffRowProps) => {
  const { t } = useTranslation()
  const changedLanguages = LANGUAGES.filter(
    language => (change.from?.[language] ?? '') !== (change.to?.[language] ?? '')
  )

  return (
    <FilterDiffRowFrame
      filterId={change.filterId}
      fieldLabel={t(`v2:filterWordings.field.${change.field}`)}
      variantName={change.variantName}
      optionId={change.optionId}
      onUndo={onUndo}
      undoDisabled={undoDisabled}
    >
      {changedLanguages.map(language => (
        <WordDiffLines
          key={language}
          label={language}
          before={change.from?.[language] ?? ''}
          after={change.to?.[language] ?? ''}
        />
      ))}
    </FilterDiffRowFrame>
  )
}

export default FilterTextDiffRow

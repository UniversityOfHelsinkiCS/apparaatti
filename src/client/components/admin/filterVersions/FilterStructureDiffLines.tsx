import { useTranslation } from 'react-i18next'

import type { FilterPayloadDiff } from '../../../../common/types.ts'
import { DiffLine } from './DiffLine.tsx'

const FilterStructureDiffLines = ({ diff }: { diff: FilterPayloadDiff }) => {
  const { t } = useTranslation()
  const line = (sign: '-' | '+', text: string) => <DiffLine sign={sign} parts={[{ text, kind: 'same' }]} />

  return (
    <>
      {diff.addedVariants.map(added => (
        <span key={`added-${added.filterId}-${added.variantName}`}>
          {line('+', t('v2:filterVersions.diff.addedVariant', { filter: added.filterId, variant: added.variantName }))}
        </span>
      ))}
      {diff.removedVariants.map(removed => (
        <span key={`removed-${removed.filterId}-${removed.variantName}`}>
          {line(
            '-',
            t('v2:filterVersions.diff.removedVariant', { filter: removed.filterId, variant: removed.variantName })
          )}
        </span>
      ))}
      {diff.addedOptions.map(added => (
        <span key={`added-${added.filterId}-${added.variantName}-${added.optionId}`}>
          {line(
            '+',
            t('v2:filterVersions.diff.addedOption', {
              filter: added.filterId,
              variant: added.variantName,
              option: added.optionId,
            })
          )}
        </span>
      ))}
      {diff.removedOptions.map(removed => (
        <span key={`removed-${removed.filterId}-${removed.variantName}-${removed.optionId}`}>
          {line(
            '-',
            t('v2:filterVersions.diff.removedOption', {
              filter: removed.filterId,
              variant: removed.variantName,
              option: removed.optionId,
            })
          )}
        </span>
      ))}
    </>
  )
}

export default FilterStructureDiffLines

import { Box, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterMutations } from '../../../common/types'
import { DIFF_ROW_SX, DiffLine } from '../admin/filterVersions/DiffLine'
import FilterDiffList from '../admin/filterVersions/FilterDiffList'
import BlackOutlinedButton from '../common/BlackOutlinedButton'
import { dropOrder, dropRename, dropSetting, dropStructureRow, dropText, type PendingReview } from './pendingReview'

type PendingChangesListProps = {
  review: PendingReview | null
  batches: FilterMutations[]
  disabled: boolean
  onDrop: (next: FilterMutations[]) => void
}

const PendingChangesList = ({ review, batches, disabled, onDrop }: PendingChangesListProps) => {
  const { t } = useTranslation()

  if (!review) {
    return <Typography variant="body2">{t('v2:filterVersions.diff.loading')}</Typography>
  }
  if (review.count === 0) {
    return <Typography variant="body2">{t('v2:filterWordings.pending.empty')}</Typography>
  }

  const askFor = (next: FilterMutations[]) => (next === batches ? undefined : () => onDrop(next))
  const extraRows = review.renames.length + (review.orderChanged ? 1 : 0)

  const row = (testId: string, text: string, drop: () => void) => (
    <Stack key={text} direction="row" spacing={1} alignItems="center" sx={DIFF_ROW_SX} data-testid={testId}>
      <Box sx={{ flexGrow: 1 }}>
        <DiffLine sign="+" parts={[{ text, kind: 'same' }]} />
      </Box>
      <BlackOutlinedButton type="button" size="small" onClick={drop} disabled={disabled}>
        {t('v2:filterVersions.diff.undo')}
      </BlackOutlinedButton>
    </Stack>
  )

  return (
    <Stack spacing={0.5}>
      {review.renames.map(rename =>
        row(
          'pending-rename-row',
          t('v2:filterWordings.pending.renamed', { filter: rename.filterId, from: rename.from, to: rename.to }),
          () => onDrop(dropRename(batches, rename))
        )
      )}
      {review.orderChanged &&
        row('pending-order-row', t('v2:filterWordings.pending.orderChanged'), () => onDrop(dropOrder(batches)))}
      {review.count > extraRows && (
        <FilterDiffList
          diff={review.diff}
          textUndo={change => askFor(dropText(batches, change))}
          settingUndo={change => askFor(dropSetting(batches, review, change))}
          structureUndo={structureRow => askFor(dropStructureRow(batches, structureRow))}
          undoDisabled={disabled}
        />
      )}
    </Stack>
  )
}

export default PendingChangesList

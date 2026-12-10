import { Alert, Box, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { FilterMutations } from '../../../common/types'
import FilterDiffList from '../admin/filterVersions/FilterDiffList'
import BlackContainedButton from '../common/BlackContainedButton'
import BlackOutlinedButton from '../common/BlackOutlinedButton'
import EditModeConfirmDialog from './EditModeConfirmDialog'
import useSessionUndo from './useSessionUndo'

interface ExitEditModeDialogProps {
  open: boolean
  versionId: number | null
  versionName: string
  onClose: () => void
  onConfirm: () => void
}

type PendingUndo = { mutations: FilterMutations; isAll: boolean }

const ExitEditModeDialog = ({ open, versionId, versionName, onClose, onConfirm }: ExitEditModeDialogProps) => {
  const { t } = useTranslation()
  const { diff, textMutations, settingMutations, allMutations, undo } = useSessionUndo(versionId, open)
  const [pending, setPending] = useState<PendingUndo | null>(null)

  const ask = (mutations: FilterMutations | null, isAll: boolean) =>
    mutations ? () => setPending({ mutations, isAll }) : undefined

  const confirmUndo = () => {
    if (pending) {
      undo.mutate(pending.mutations)
    }
    setPending(null)
  }

  const undoAll = ask(allMutations(), true)
  const confirmKey = pending?.isAll ? 'undoAllConfirm' : 'undoConfirm'

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" data-testid="exit-edit-mode-dialog">
      <DialogTitle>{t('v2:filterWordings.exit.title')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          {t('v2:filterWordings.exit.description', { name: versionName })}
        </Typography>
        {undo.isError && <Alert severity="error">{t('v2:filterWordings.exit.undoFailed')}</Alert>}
        {undoAll && (
          <Box sx={{ mb: 1 }}>
            <BlackOutlinedButton type="button" onClick={undoAll} disabled={undo.isPending}>
              {t('v2:filterWordings.exit.undoAll')}
            </BlackOutlinedButton>
          </Box>
        )}
        <FilterDiffList
          diff={diff}
          emptyMessage={t('v2:filterWordings.exit.empty')}
          textUndo={change => ask(textMutations(change), false)}
          settingUndo={change => ask(settingMutations(change), false)}
          undoDisabled={undo.isPending}
        />
      </DialogContent>
      <DialogActions>
        <BlackOutlinedButton type="button" onClick={onClose}>
          {t('v2:filterWordings.exit.stay')}
        </BlackOutlinedButton>
        <BlackContainedButton type="button" onClick={onConfirm}>
          {t('v2:filterWordings.exit.confirm')}
        </BlackContainedButton>
      </DialogActions>
      <EditModeConfirmDialog
        open={pending !== null}
        title={t(`v2:filterWordings.exit.${confirmKey}.title`)}
        description={t(`v2:filterWordings.exit.${confirmKey}.description`)}
        confirmLabel={t(pending?.isAll ? 'v2:filterWordings.exit.undoAll' : 'v2:filterVersions.diff.undo')}
        cancelLabel={t('v2:filterWordings.exit.undoBack')}
        onClose={() => setPending(null)}
        onConfirm={confirmUndo}
      />
    </Dialog>
  )
}

export default ExitEditModeDialog

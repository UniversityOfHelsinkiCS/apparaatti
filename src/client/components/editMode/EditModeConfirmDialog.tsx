import { Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'

import BlackContainedButton from '../common/BlackContainedButton'
import BlackOutlinedButton from '../common/BlackOutlinedButton'

type EditModeConfirmDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  onClose: () => void
  onConfirm: () => void
}

const EditModeConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onClose,
  onConfirm,
}: EditModeConfirmDialogProps) => (
  <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth data-testid="edit-mode-confirm-dialog">
    <DialogTitle>{title}</DialogTitle>
    <DialogContent>
      <Typography variant="body2">{description}</Typography>
    </DialogContent>
    <DialogActions>
      <BlackOutlinedButton type="button" onClick={onClose} disabled={!open}>
        {cancelLabel}
      </BlackOutlinedButton>
      <BlackContainedButton type="button" onClick={onConfirm} disabled={!open}>
        {confirmLabel}
      </BlackContainedButton>
    </DialogActions>
  </Dialog>
)

export default EditModeConfirmDialog

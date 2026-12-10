import { Alert, Paper, Stack, Typography } from '@mui/material'
import { Settings } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useFilterContext } from '../../contexts/filterContext'
import BlackContainedButton from '../common/BlackContainedButton'
import BlackOutlinedButton from '../common/BlackOutlinedButton'
import HyIconButton from '../common/hy/HyIconButton'
import VariantSwitchRow from './VariantSwitchRow'

type EditModePanelProps = {
  versionName: string
  otherEditors: number
  pendingCount: number
  onOpenHiddenWordings: () => void
  onApply: () => void
  onExit: () => void
  onBackToAdmin: () => void
}

/** The box fixed to the bottom right while edit mode is on. */
const EditModePanel = ({
  versionName,
  otherEditors,
  pendingCount,
  onOpenHiddenWordings,
  onApply,
  onExit,
  onBackToAdmin,
}: EditModePanelProps) => {
  const { t } = useTranslation()
  const { variantQuery } = useFilterContext()

  return (
    <Paper
      elevation={6}
      data-testid="filter-edit-mode-overlay"
      sx={{ position: 'fixed', right: 16, bottom: 16, zIndex: 1300, p: 2, maxWidth: 360 }}
    >
      <Stack spacing={1}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Typography variant="subtitle2">{t('v2:filterWordings.overlay.title')}</Typography>
          <HyIconButton onClick={onOpenHiddenWordings} aria-label={t('v2:filterSettings.openOverview')}>
            <Settings />
          </HyIconButton>
        </Stack>
        <Typography variant="body2">{t('v2:filterWordings.overlay.version', { name: versionName })}</Typography>
        {otherEditors > 0 && (
          <Alert severity="warning" data-testid="other-editors-warning">
            {t('v2:filterWordings.overlay.otherEditors', { count: otherEditors })}
          </Alert>
        )}
        <VariantSwitchRow variantQuery={variantQuery} />
        <Typography variant="caption">{t('v2:filterWordings.overlay.hint')}</Typography>
        <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
          <Typography variant="body2" data-testid="pending-count">
            {t('v2:filterWordings.overlay.pendingCount', { count: pendingCount })}
          </Typography>
          <BlackContainedButton type="button" onClick={onApply} disabled={pendingCount === 0}>
            {t('v2:filterWordings.overlay.apply')}
          </BlackContainedButton>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
          <BlackOutlinedButton type="button" onClick={onExit}>
            {t('v2:filterWordings.overlay.exit')}
          </BlackOutlinedButton>
          <BlackOutlinedButton type="button" onClick={onBackToAdmin}>
            {t('v2:filterWordings.overlay.backToAdmin')}
          </BlackOutlinedButton>
        </Stack>
      </Stack>
    </Paper>
  )
}

export default EditModePanel

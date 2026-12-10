import { Alert, Box, DialogContent, Stack, TextField, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { Language, LocalizedText } from '../../../common/types'
import BlackOutlinedButton from '../common/BlackOutlinedButton'
import { hy } from '../common/hy/hyTokens'
import WordingTextActions from './WordingTextActions'

const LANGUAGES: Language[] = ['fi', 'sv', 'en']

type WordingTextFormProps = {
  /** Variant fields: what "Muokattava variantti:" shows, e.g. "Yleinen oletusteksti". */
  targetLabel?: string
  /** Variant fields: goes back to the variant step. */
  onChangeTarget?: () => void
  /** Filter-wide fields: explains that the text is shared by every variant. */
  note?: string
  text: LocalizedText
  onChangeText: (language: Language, value: string) => void
  /** Warns that the edit changes the catch-all text every variant falls back to. */
  showDefaultWarning: boolean
  isSaving: boolean
  saveFailed: boolean
  saveDisabled?: boolean
  blankWarning?: string
  onUseShared?: () => void
  onCancel: () => void
  onSave: () => void
}

/** Step 2 of the wording editor: one text field per language plus cancel/save. */
const WordingTextForm = ({
  targetLabel,
  onChangeTarget,
  note,
  text,
  onChangeText,
  showDefaultWarning,
  isSaving,
  saveFailed,
  saveDisabled = false,
  blankWarning,
  onUseShared,
  onCancel,
  onSave,
}: WordingTextFormProps) => {
  const { t } = useTranslation()

  return (
    <>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {targetLabel !== undefined && (
            <Box
              sx={{
                p: 1.5,
                border: '2px solid',
                borderColor: hy.borderColor.info,
                backgroundColor: hy.bgColor.info,
                borderRadius: '2px',
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: hy.textColor.info, fontWeight: 600 }}>
                    {t('v2:filterWordings.target.variant')}
                  </Typography>
                  <Typography
                    variant="h6"
                    component="p"
                    sx={{ fontSize: '1.125rem', fontWeight: 700, overflowWrap: 'anywhere' }}
                    data-testid="wording-edit-target"
                  >
                    {targetLabel}
                  </Typography>
                </Stack>
                {onChangeTarget && (
                  <BlackOutlinedButton type="button" size="small" onClick={onChangeTarget} disabled={isSaving}>
                    {t('v2:filterWordings.target.change')}
                  </BlackOutlinedButton>
                )}
              </Stack>
            </Box>
          )}
          {note && (
            <Typography variant="body2" data-testid="wording-edit-note">
              {note}
            </Typography>
          )}

          {showDefaultWarning && <Alert severity="warning">{t('v2:filterWordings.popover.defaultWarning')}</Alert>}

          {LANGUAGES.map(language => (
            <TextField
              key={language}
              size="small"
              multiline
              minRows={2}
              label={t(`v2:filterWordings.popover.language.${language}`)}
              value={text[language] ?? ''}
              onChange={event => onChangeText(language, event.target.value)}
            />
          ))}

          {blankWarning && <Alert severity="warning">{blankWarning}</Alert>}

          {saveFailed && <Alert severity="error">{t('v2:filterWordings.popover.saveFailed')}</Alert>}
        </Stack>
      </DialogContent>
      <WordingTextActions
        isSaving={isSaving}
        saveDisabled={saveDisabled}
        onUseShared={onUseShared}
        onCancel={onCancel}
        onSave={onSave}
      />
    </>
  )
}

export default WordingTextForm

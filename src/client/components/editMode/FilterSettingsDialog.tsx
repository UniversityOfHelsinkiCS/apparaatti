import { Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { FilterConfig } from '../../../common/types'
import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import BlackContainedButton from '../common/BlackContainedButton'
import BlackOutlinedButton from '../common/BlackOutlinedButton'
import FilterBasicSettingsTab from './FilterBasicSettingsTab'
import FilterSettingsTabs from './FilterSettingsTabs'
import FilterStructureSettingsTab from './FilterStructureSettingsTab'
import FilterTextsSettingsTab from './FilterTextsSettingsTab'
import useEditingPayload from './useEditingPayload'
import useFilterSettingsDraft from './useFilterSettingsDraft'

type FilterSettingsDialogProps = {
  filter: FilterConfig
  variantName: string
  onClose: () => void
}

const FilterSettingsDialog = ({ filter, variantName, onClose }: FilterSettingsDialogProps) => {
  const { t } = useTranslation()
  const { editingVersionId, notifyStaged } = useFilterEditMode()
  const [tab, setTab] = useState(0)
  const variant = filter.variants.find(candidate => candidate.name === variantName) ?? filter.variants[0]
  const options = variant?.options ?? []
  const draft = useFilterSettingsDraft(filter, variant)
  const { stage } = useEditingPayload(editingVersionId)

  const save = () => {
    const mutations = draft.mutations()
    if (mutations.wordings.length + mutations.settings.length > 0) {
      stage(mutations)
      notifyStaged()
    }
    onClose()
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" data-testid="filter-settings-dialog">
      <DialogTitle>{t('v2:filterSettings.title', { filter: filter.id })}</DialogTitle>
      <DialogContent>
        <FilterSettingsTabs value={tab} onChange={setTab} />
        {tab === 0 && <FilterBasicSettingsTab filter={filter} variant={variant} options={options} draft={draft} />}
        {tab === 1 && <FilterTextsSettingsTab filter={filter} variant={variant} />}
        {tab === 2 && <FilterStructureSettingsTab filter={filter} variant={variant} options={options} draft={draft} />}
      </DialogContent>
      <DialogActions>
        <BlackOutlinedButton type="button" onClick={onClose}>
          {t('v2:filterSettings.cancel')}
        </BlackOutlinedButton>
        <BlackContainedButton type="button" onClick={save}>
          {t('v2:filterWordings.addToChanges')}
        </BlackContainedButton>
      </DialogActions>
    </Dialog>
  )
}

export default FilterSettingsDialog

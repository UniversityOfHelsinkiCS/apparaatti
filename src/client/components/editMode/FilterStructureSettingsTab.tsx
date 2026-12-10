import { Alert, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterConfig, FilterOption, FilterVariant } from '../../../common/types'
import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import FilterOptionStructureRow from './FilterOptionStructureRow'
import FilterVariantsSection from './FilterVariantsSection'
import FilterWiringFields from './FilterWiringFields'
import type { FilterSettingsDraft } from './useFilterSettingsDraft'

type FilterStructureSettingsTabProps = {
  filter: FilterConfig
  variant: FilterVariant
  options: FilterOption[]
  draft: FilterSettingsDraft
}

const FilterStructureSettingsTab = ({ filter, variant, options, draft }: FilterStructureSettingsTabProps) => {
  const { t } = useTranslation()
  const { isSuperuser } = useFilterEditMode()

  const tab = (
    <Stack spacing={3}>
      <Alert severity={isSuperuser ? 'warning' : 'info'}>
        {isSuperuser ? t('v2:filterSettings.structureWarning') : t('v2:filterSettings.superuserNote')}
      </Alert>

      <Stack spacing={1}>
        <Typography variant="subtitle2">{t('v2:filterSettings.wiringSection')}</Typography>
        <Typography variant="caption">{t('v2:filterSettings.allVariantsNote')}</Typography>
        <FilterWiringFields filter={filter} patch={draft.patch} onPatch={draft.setPatch} />
      </Stack>

      <FilterVariantsSection
        variants={filter.variants}
        drafts={draft.variantDrafts}
        scope="structure"
        onChange={draft.patchVariant}
      />

      <Stack spacing={1}>
        <Typography variant="subtitle2">
          {t('v2:filterSettings.optionsSection', { variant: variant?.name ?? '' })}
        </Typography>
        <Typography variant="caption">{t('v2:filterSettings.thisVariantNote')}</Typography>
        {options.length === 0 && <Typography variant="body2">{t('v2:filterSettings.noOptions')}</Typography>}
        {options.map(option => (
          <FilterOptionStructureRow
            key={option.id}
            option={option}
            draft={draft.optionDrafts[option.id]}
            isDeleted={draft.deletedOptions.includes(option.id)}
            onChange={change => draft.patchOption(option, change)}
            onDelete={() => draft.toggleDeletedOption(option)}
          />
        ))}
      </Stack>
    </Stack>
  )

  return tab
}

export default FilterStructureSettingsTab

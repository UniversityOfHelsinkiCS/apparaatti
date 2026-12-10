import { Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { FilterConfig, FilterOption, FilterVariant } from '../../../common/types'
import FilterOptionAddRow from './FilterOptionAddRow'
import FilterOptionSettingsRow from './FilterOptionSettingsRow'
import FilterSettingsFlags from './FilterSettingsFlags'
import FilterVariantsSection from './FilterVariantsSection'
import type { FilterSettingsDraft } from './useFilterSettingsDraft'

type FilterBasicSettingsTabProps = {
  filter: FilterConfig
  variant: FilterVariant
  options: FilterOption[]
  draft: FilterSettingsDraft
}

const FilterBasicSettingsTab = ({ filter, variant, options, draft }: FilterBasicSettingsTabProps) => {
  const { t } = useTranslation()

  const tab = (
    <Stack spacing={3}>
      <Stack spacing={1}>
        <Typography variant="subtitle2">{t('v2:filterSettings.filterSection')}</Typography>
        <Typography variant="caption">{t('v2:filterSettings.allVariantsNote')}</Typography>
        <FilterSettingsFlags filter={filter} patch={draft.patch} onPatch={draft.setPatch} />
      </Stack>

      <FilterVariantsSection
        variants={filter.variants}
        drafts={draft.variantDrafts}
        scope="basic"
        onChange={draft.patchVariant}
      />

      <Stack spacing={1}>
        <Typography variant="subtitle2">
          {t('v2:filterSettings.optionsSection', { variant: variant?.name ?? '' })}
        </Typography>
        <Typography variant="caption">{t('v2:filterSettings.thisVariantNote')}</Typography>
        {options.length === 0 && <Typography variant="body2">{t('v2:filterSettings.noOptions')}</Typography>}
        {options.map(option => (
          <FilterOptionSettingsRow
            key={option.id}
            option={option}
            draft={draft.optionDrafts[option.id]}
            onChange={change => draft.patchOption(option, change)}
          />
        ))}
        {draft.addedOptions.map(added => (
          <Typography variant="body2" key={added.optionId}>
            {t('v2:filterSettings.pendingOption', { option: added.optionId })}
          </Typography>
        ))}
        <FilterOptionAddRow onAdd={draft.addOption} />
      </Stack>
    </Stack>
  )

  return tab
}

export default FilterBasicSettingsTab

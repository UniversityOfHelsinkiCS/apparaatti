import { type Dispatch, type SetStateAction, useState } from 'react'

import type {
  FilterConfig,
  FilterMutations,
  FilterOption,
  FilterOptionSettings,
  FilterSettingsPatch,
  FilterVariant,
  LocalizedText,
} from '../../../common/types'
import { type AddedOption, optionChanges, settingsMutations, variantChanges } from './filterSettingsMutations'
import { toVariantDraft, type VariantDraft } from './FilterVariantSettingsRow'

export type FilterSettingsDraft = {
  patch: FilterSettingsPatch
  setPatch: Dispatch<SetStateAction<FilterSettingsPatch>>
  optionDrafts: Record<string, FilterOptionSettings>
  deletedOptions: string[]
  addedOptions: AddedOption[]
  variantDrafts: Record<string, VariantDraft>
  patchOption: (option: FilterOption, change: Partial<FilterOptionSettings>) => void
  toggleDeletedOption: (option: FilterOption) => void
  patchVariant: (variant: FilterVariant, change: Partial<VariantDraft>) => void
  addOption: (optionId: string, name: LocalizedText) => void
  mutations: () => FilterMutations
}

const toSettings = (option: FilterOption): FilterOptionSettings => ({
  id: option.id,
  valueOverride: option.valueOverride ?? null,
  selectedByDefault: option.selectedByDefault ?? false,
})

const useFilterSettingsDraft = (filter: FilterConfig, variant: FilterVariant): FilterSettingsDraft => {
  const [patch, setPatch] = useState<FilterSettingsPatch>({})
  const [optionDrafts, setOptionDrafts] = useState<Record<string, FilterOptionSettings>>({})
  const [deletedOptions, setDeletedOptions] = useState<string[]>([])
  const [addedOptions, setAddedOptions] = useState<AddedOption[]>([])
  const [variantDrafts, setVariantDrafts] = useState<Record<string, VariantDraft>>(() =>
    Object.fromEntries(filter.variants.map(candidate => [candidate.name, toVariantDraft(candidate)]))
  )

  const patchOption = (option: FilterOption, change: Partial<FilterOptionSettings>) => {
    setOptionDrafts(current => ({
      ...current,
      [option.id]: { ...(current[option.id] ?? toSettings(option)), ...change },
    }))
  }

  const toggleDeletedOption = (option: FilterOption) => {
    setDeletedOptions(current =>
      current.includes(option.id) ? current.filter(id => id !== option.id) : [...current, option.id]
    )
  }

  const patchVariant = (target: FilterVariant, change: Partial<VariantDraft>) => {
    setVariantDrafts(current => ({
      ...current,
      [target.name]: { ...(current[target.name] ?? toVariantDraft(target)), ...change },
    }))
  }

  const addOption = (optionId: string, name: LocalizedText) => {
    setAddedOptions(current => [...current, { optionId, name }])
  }

  const mutations = () => {
    const options = optionChanges(variant.name, addedOptions, optionDrafts, deletedOptions)
    return settingsMutations(filter.id, patch, options, variantChanges(filter.variants, variantDrafts))
  }

  const draft = {
    patch,
    setPatch,
    optionDrafts,
    deletedOptions,
    addedOptions,
    variantDrafts,
    patchOption,
    toggleDeletedOption,
    patchVariant,
    addOption,
    mutations,
  }
  return draft
}

export default useFilterSettingsDraft

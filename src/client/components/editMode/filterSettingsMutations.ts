import { type MatchConditions, sameConditions } from '../../../common/conditionMatching'
import type {
  FilterMutations,
  FilterOptionSettings,
  FilterSettingsMutation,
  FilterSettingsPatch,
  FilterVariant,
  LocalizedText,
} from '../../../common/types'
import type { ConditionDraft } from '../admin/backendLocaleEdit/backendLocaleUtils'
import type { VariantDraft } from './FilterVariantSettingsRow'

export type OptionChange =
  | { kind: 'settings'; variantName: string; optionId: string; settings: FilterOptionSettings }
  | { kind: 'add'; variantName: string; optionId: string; name: LocalizedText }
  | { kind: 'delete'; variantName: string; optionId: string }

export type VariantChange = {
  variantName: string
  conditions: MatchConditions | null
  skipped: boolean | null
  extraInfoDisabled: boolean | null
  newName: string | null
  deleted: boolean
}

export type AddedOption = { optionId: string; name: LocalizedText }

const toConditions = (draft: ConditionDraft): MatchConditions => ({
  organisationCode: draft.organisationCode || null,
  lang: draft.lang || null,
  primaryLanguage: draft.primaryLanguage || null,
  primaryLanguageSpecification: draft.primaryLanguageSpecification || null,
})

export const optionChanges = (
  variantName: string,
  added: AddedOption[],
  drafts: Record<string, FilterOptionSettings>,
  deleted: string[]
): OptionChange[] => {
  const changes: OptionChange[] = []
  for (const option of added) {
    changes.push({ kind: 'add', variantName, optionId: option.optionId, name: option.name })
  }
  for (const [optionId, settings] of Object.entries(drafts)) {
    if (!deleted.includes(optionId)) {
      changes.push({ kind: 'settings', variantName, optionId, settings })
    }
  }
  for (const optionId of deleted) {
    changes.push({ kind: 'delete', variantName, optionId })
  }
  return changes
}

export const variantChanges = (variants: FilterVariant[], drafts: Record<string, VariantDraft>): VariantChange[] =>
  variants.map(variant => {
    const draft = drafts[variant.name]
    const conditions = toConditions(draft.conditions)
    const change: VariantChange = {
      variantName: variant.name,
      conditions: sameConditions(conditions, variant) ? null : conditions,
      skipped: draft.skipped === (variant.skipped ?? false) ? null : draft.skipped,
      extraInfoDisabled:
        draft.extraInfoDisabled === (variant.extraInfoDisabled ?? false) ? null : draft.extraInfoDisabled,
      newName: draft.name === variant.name ? null : draft.name,
      deleted: draft.deleted,
    }
    return change
  })

export const FILTER_FLAGS = [
  'enabled',
  'mandatory',
  'showInWelcomeModal',
  'hideInFilterSidebar',
  'hideInCurrentFiltersDisplay',
  'hideInRecommendationReasons',
] as const

export type FilterFlag = (typeof FILTER_FLAGS)[number]

export const settingsMutations = (
  filterId: string,
  settings: FilterSettingsPatch,
  options: OptionChange[],
  variants: VariantChange[]
): FilterMutations => {
  const ops: FilterSettingsMutation[] = []
  if (Object.keys(settings).length > 0) {
    ops.push({ op: 'filterSettings', filterId, settings })
  }

  const pushOption = (change: OptionChange) => {
    if (change.kind === 'add') {
      ops.push({
        op: 'addOption',
        filterId,
        variantName: change.variantName,
        optionId: change.optionId,
        name: change.name,
      })
      return
    }

    if (change.kind === 'delete') {
      ops.push({ op: 'deleteOption', filterId, variantName: change.variantName, optionId: change.optionId })
      return
    }

    ops.push({
      op: 'optionSettings',
      filterId,
      variantName: change.variantName,
      optionId: change.optionId,
      settings: change.settings,
    })
  }

  const pushVariant = (change: VariantChange) => {
    if (change.deleted) {
      ops.push({ op: 'deleteVariant', filterId, variantName: change.variantName })
      return
    }

    if (change.conditions !== null) {
      ops.push({ op: 'variantConditions', filterId, variantName: change.variantName, conditions: change.conditions })
    }

    if (change.skipped !== null) {
      ops.push({ op: 'variantSkipped', filterId, variantName: change.variantName, skipped: change.skipped })
    }

    if (change.extraInfoDisabled !== null) {
      ops.push({
        op: 'variantExtraInfoDisabled',
        filterId,
        variantName: change.variantName,
        disabled: change.extraInfoDisabled,
      })
    }

    if (change.newName !== null) {
      ops.push({ op: 'renameVariant', filterId, variantName: change.variantName, newName: change.newName })
    }
  }

  for (const change of options) {
    pushOption(change)
  }

  for (const change of variants) {
    pushVariant(change)
  }

  return { wordings: [], settings: ops }
}

export const orderMutations = (order: string[]): FilterMutations => ({
  wordings: [],
  settings: [{ op: 'filterOrder', order }],
})

export const flagMutations = (filterId: string, settings: FilterSettingsPatch): FilterMutations => ({
  wordings: [],
  settings: [{ op: 'filterSettings', filterId, settings }],
})

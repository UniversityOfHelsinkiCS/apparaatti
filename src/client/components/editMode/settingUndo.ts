import type { MatchConditions } from '../../../common/conditionMatching'
import type {
  FilterConfig,
  FilterOption,
  FilterSettingChange,
  FilterSettingsMutation,
  FilterSettingsPatch,
  FilterSnapshotPayload,
  FilterVariant,
} from '../../../common/types'

const filterPatch = (field: string, before: FilterConfig): FilterSettingsPatch | null => {
  if (field === 'enabled') {
    return { enabled: before.enabled }
  }
  if (field === 'mandatory') {
    return { mandatory: before.mandatory }
  }
  if (field === 'showInWelcomeModal') {
    return { showInWelcomeModal: before.showInWelcomeModal }
  }
  if (field === 'hideInFilterSidebar') {
    return { hideInFilterSidebar: before.hideInFilterSidebar }
  }
  if (field === 'hideInCurrentFiltersDisplay') {
    return { hideInCurrentFiltersDisplay: before.hideInCurrentFiltersDisplay }
  }
  if (field === 'hideInRecommendationReasons') {
    return { hideInRecommendationReasons: before.hideInRecommendationReasons }
  }
  if (field === 'displayType') {
    return { displayType: before.displayType ?? null }
  }
  if (field === 'parentFilterId') {
    return { parentFilterId: before.parentFilterId ?? null }
  }
  if (field === 'coordinateKey') {
    return { coordinateKey: before.coordinateKey ?? null }
  }
  return null
}

const variantConditions = (field: string, before: FilterVariant, after: FilterVariant): MatchConditions => {
  const conditions: MatchConditions = {
    organisationCode: after.organisationCode,
    lang: after.lang,
    primaryLanguage: after.primaryLanguage,
    primaryLanguageSpecification: after.primaryLanguageSpecification,
  }
  if (field === 'organisationCode') {
    conditions.organisationCode = before.organisationCode
  }
  if (field === 'lang') {
    conditions.lang = before.lang
  }
  if (field === 'primaryLanguage') {
    conditions.primaryLanguage = before.primaryLanguage
  }
  if (field === 'primaryLanguageSpecification') {
    conditions.primaryLanguageSpecification = before.primaryLanguageSpecification
  }
  return conditions
}

const variantMutation = (
  change: FilterSettingChange,
  before: FilterVariant,
  after: FilterVariant
): FilterSettingsMutation => {
  const target = { filterId: change.filterId, variantName: after.name }
  if (change.field === 'skipped') {
    return { op: 'variantSkipped', ...target, skipped: before.skipped ?? false }
  }
  if (change.field === 'extraInfoDisabled') {
    return { op: 'variantExtraInfoDisabled', ...target, disabled: before.extraInfoDisabled ?? false }
  }
  return { op: 'variantConditions', ...target, conditions: variantConditions(change.field, before, after) }
}

const optionMutation = (
  change: FilterSettingChange,
  variantName: string,
  before: FilterOption,
  after: FilterOption
): FilterSettingsMutation => {
  const isValue = change.field === 'valueOverride'
  const isDefault = change.field === 'selectedByDefault'
  const settings = {
    id: after.id,
    valueOverride: (isValue ? before.valueOverride : after.valueOverride) ?? null,
    selectedByDefault: (isDefault ? before.selectedByDefault : after.selectedByDefault) ?? false,
  }
  return { op: 'optionSettings', filterId: change.filterId, variantName, optionId: after.id, settings }
}

export const undoSettingMutation = (
  change: FilterSettingChange,
  baseline: FilterSnapshotPayload,
  current: FilterSnapshotPayload
): FilterSettingsMutation | null => {
  const beforeConfig = baseline.filters.find(config => config.id === change.filterId)
  const afterConfig = current.filters.find(config => config.id === change.filterId)
  if (!beforeConfig || !afterConfig) {
    return null
  }
  if (change.variantName === null) {
    const patch = filterPatch(change.field, beforeConfig)
    return patch ? { op: 'filterSettings', filterId: change.filterId, settings: patch } : null
  }
  const beforeVariant = beforeConfig.variants.find(variant => variant.name === change.variantName)
  const afterVariant = afterConfig.variants.find(variant => variant.name === change.variantName)
  if (!beforeVariant || !afterVariant) {
    return null
  }
  if (change.optionId === null) {
    return variantMutation(change, beforeVariant, afterVariant)
  }
  const beforeOption = beforeVariant.options?.find(option => option.id === change.optionId)
  const afterOption = afterVariant.options?.find(option => option.id === change.optionId)
  if (!beforeOption || !afterOption) {
    return null
  }
  return optionMutation(change, afterVariant.name, beforeOption, afterOption)
}

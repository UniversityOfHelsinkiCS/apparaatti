import type {
  FilterConfig,
  FilterLevelSettingField,
  FilterMutations,
  FilterOption,
  FilterOptionSettings,
  FilterPayloadDiff,
  FilterSettingChange,
  FilterSettingsMutation,
  FilterSnapshotPayload,
  FilterTextChange,
  FilterVariant,
  FilterWordingMutation,
  LocalizedText,
  OptionSettingField,
  VariantSettingField,
} from './types.ts'

export const emptyFilterMutations: FilterMutations = { wordings: [], settings: [] }

const withVariant = (
  config: FilterConfig,
  variantName: string,
  fromVariantName: string,
  conditions: Pick<FilterVariant, 'organisationCode' | 'lang' | 'primaryLanguage' | 'primaryLanguageSpecification'>
): FilterConfig => {
  if (config.variants.some(variant => variant.name === variantName)) {
    return config
  }

  const source =
    config.variants.find(variant => variant.name === fromVariantName) ??
    config.variants.find(variant => variant.name === 'default') ??
    config.variants[0]

  if (!source) {
    return config
  }

  const created: FilterVariant = {
    ...source,
    ...conditions,
    name: variantName,
    options: source.options ? source.options.map(option => ({ ...option })) : undefined,
  }

  return { ...config, variants: [...config.variants, created] }
}

const patchVariant = (
  config: FilterConfig,
  variantName: string,
  patch: (variant: FilterVariant) => FilterVariant
): FilterConfig => ({
  ...config,
  variants: config.variants.map(variant => (variant.name === variantName ? patch(variant) : variant)),
})

const patchOptionName = (variant: FilterVariant, optionId: string, text: LocalizedText): FilterVariant => ({
  ...variant,
  options: (variant.options ?? []).map(option => (option.id === optionId ? { ...option, name: text } : option)),
})

const applyWording = (config: FilterConfig, mutation: FilterWordingMutation): FilterConfig => {
  if (mutation.op === 'createVariant') {
    return withVariant(config, mutation.variantName, mutation.fromVariantName, {
      organisationCode: mutation.organisationCode,
      lang: mutation.lang,
      primaryLanguage: mutation.primaryLanguage,
      primaryLanguageSpecification: mutation.primaryLanguageSpecification,
    })
  }

  if (mutation.op === 'shortName') {
    return { ...config, shortName: mutation.text }
  }

  if (mutation.op === 'extraInfo') {
    return { ...config, extraInfo: mutation.text ?? undefined }
  }

  if (mutation.op === 'filterExplanation') {
    return { ...config, explanation: mutation.text ?? undefined }
  }

  if (mutation.op === 'variantQuestion') {
    return patchVariant(config, mutation.variantName, variant => ({ ...variant, question: mutation.text }))
  }

  if (mutation.op === 'variantExplanation') {
    return patchVariant(config, mutation.variantName, variant => ({
      ...variant,
      explanation: mutation.text ?? undefined,
    }))
  }

  if (mutation.op === 'variantShortName') {
    return patchVariant(config, mutation.variantName, variant => ({
      ...variant,
      shortName: mutation.text ?? undefined,
    }))
  }

  if (mutation.op === 'variantExtraInfo') {
    return patchVariant(config, mutation.variantName, variant => ({
      ...variant,
      extraInfo: mutation.text ?? undefined,
    }))
  }

  return patchVariant(config, mutation.variantName, variant =>
    patchOptionName(variant, mutation.optionId, mutation.text)
  )
}

const patchOptionSettings = (
  variant: FilterVariant,
  optionId: string,
  settings: FilterOptionSettings
): FilterVariant => ({
  ...variant,
  options: (variant.options ?? []).map(option => (option.id === optionId ? { ...option, ...settings } : option)),
})

const removeVariant = (config: FilterConfig, variantName: string): FilterConfig => {
  const remaining = config.variants.filter(variant => variant.name !== variantName)
  if (remaining.length === 0) {
    return config
  }
  return { ...config, variants: remaining }
}

const addOption = (variant: FilterVariant, optionId: string, name: LocalizedText): FilterVariant => {
  const options = variant.options ?? []
  if (options.some(option => option.id === optionId)) {
    return variant
  }
  const created: FilterOption = { id: optionId, name, valueOverride: null, selectedByDefault: false }
  return { ...variant, options: [...options, created] }
}

const removeOption = (variant: FilterVariant, optionId: string): FilterVariant => ({
  ...variant,
  options: (variant.options ?? []).filter(option => option.id !== optionId),
})

const applySettings = (config: FilterConfig, mutation: FilterSettingsMutation): FilterConfig => {
  if (mutation.op === 'filterSettings') {
    return { ...config, ...mutation.settings }
  }

  if (mutation.op === 'filterOrder') {
    const index = mutation.order.indexOf(config.id)
    return index === -1 ? config : { ...config, displayOrder: index }
  }

  if (mutation.op === 'variantConditions') {
    return patchVariant(config, mutation.variantName, variant => ({ ...variant, ...mutation.conditions }))
  }

  if (mutation.op === 'variantSkipped') {
    return patchVariant(config, mutation.variantName, variant => ({ ...variant, skipped: mutation.skipped }))
  }

  if (mutation.op === 'variantExtraInfoDisabled') {
    return patchVariant(config, mutation.variantName, variant => ({
      ...variant,
      extraInfoDisabled: mutation.disabled,
    }))
  }

  if (mutation.op === 'renameVariant') {
    return patchVariant(config, mutation.variantName, variant => ({ ...variant, name: mutation.newName }))
  }

  if (mutation.op === 'deleteVariant') {
    return removeVariant(config, mutation.variantName)
  }

  if (mutation.op === 'addOption') {
    return patchVariant(config, mutation.variantName, variant => addOption(variant, mutation.optionId, mutation.name))
  }

  if (mutation.op === 'deleteOption') {
    return patchVariant(config, mutation.variantName, variant => removeOption(variant, mutation.optionId))
  }

  return patchVariant(config, mutation.variantName, variant =>
    patchOptionSettings(variant, mutation.optionId, mutation.settings)
  )
}

export function mergeFilterMutations(base: FilterSnapshotPayload, mutations: FilterMutations): FilterSnapshotPayload {
  const filters = base.filters.map(config => {
    const wordings = mutations.wordings.filter(mutation => mutation.filterId === config.id)
    const settings = (mutations.settings ?? []).filter(
      mutation => mutation.op === 'filterOrder' || mutation.filterId === config.id
    )
    return settings.reduce(applySettings, wordings.reduce(applyWording, config))
  })

  return { exportedAt: new Date().toISOString(), filters }
}

export const enabledFiltersInOrder = (payload: FilterSnapshotPayload): FilterConfig[] =>
  payload.filters.filter(config => config.enabled).sort((a, b) => a.displayOrder - b.displayOrder)

const sameText = (a: LocalizedText | null | undefined, b: LocalizedText | null | undefined): boolean => {
  if (!a && !b) {
    return true
  }
  if (!a || !b) {
    return false
  }
  return a.fi === b.fi && a.sv === b.sv && a.en === b.en
}

const optionById = (options: FilterOption[] | undefined, id: string): FilterOption | undefined =>
  (options ?? []).find(option => option.id === id)

type SettingValue = string | number | boolean | null | undefined

const describeValue = (value: SettingValue): string | null =>
  value === null || value === undefined ? null : String(value)

export function diffFilterPayloads(from: FilterSnapshotPayload, to: FilterSnapshotPayload): FilterPayloadDiff {
  const addedVariants: FilterPayloadDiff['addedVariants'] = []
  const removedVariants: FilterPayloadDiff['removedVariants'] = []
  const addedOptions: FilterPayloadDiff['addedOptions'] = []
  const removedOptions: FilterPayloadDiff['removedOptions'] = []
  const changedTexts: FilterTextChange[] = []
  const changedSettings: FilterSettingChange[] = []

  const pushSetting = (change: FilterSettingChange) => {
    if (change.from !== change.to) {
      changedSettings.push(change)
    }
  }

  const filterSetting = (
    filterId: string,
    field: FilterLevelSettingField,
    before: SettingValue,
    after: SettingValue
  ) => {
    pushSetting({
      filterId,
      variantName: null,
      optionId: null,
      field,
      from: describeValue(before),
      to: describeValue(after),
    })
  }

  const variantSetting = (
    filterId: string,
    variantName: string,
    field: VariantSettingField,
    before: SettingValue,
    after: SettingValue
  ) => {
    pushSetting({ filterId, variantName, optionId: null, field, from: describeValue(before), to: describeValue(after) })
  }

  const optionSetting = (
    filterId: string,
    variantName: string,
    optionId: string,
    field: OptionSettingField,
    before: SettingValue,
    after: SettingValue
  ) => {
    pushSetting({ filterId, variantName, optionId, field, from: describeValue(before), to: describeValue(after) })
  }

  const change = (
    filterId: string,
    variantName: string | null,
    field: FilterTextChange['field'],
    optionId: string | null,
    before: LocalizedText | null | undefined,
    after: LocalizedText | null | undefined
  ) => {
    if (sameText(before, after)) {
      return
    }
    changedTexts.push({ filterId, variantName, field, optionId, from: before ?? null, to: after ?? null })
  }

  const diffFilterLevel = (previous: FilterConfig, config: FilterConfig) => {
    change(config.id, null, 'shortName', null, previous.shortName, config.shortName)
    change(config.id, null, 'extraInfo', null, previous.extraInfo, config.extraInfo)
    change(config.id, null, 'filterExplanation', null, previous.explanation, config.explanation)
    filterSetting(config.id, 'enabled', previous.enabled, config.enabled)
    filterSetting(config.id, 'displayOrder', previous.displayOrder, config.displayOrder)
    filterSetting(config.id, 'mandatory', previous.mandatory, config.mandatory)
    filterSetting(config.id, 'showInWelcomeModal', previous.showInWelcomeModal, config.showInWelcomeModal)
    filterSetting(config.id, 'hideInFilterSidebar', previous.hideInFilterSidebar, config.hideInFilterSidebar)
    filterSetting(
      config.id,
      'hideInCurrentFiltersDisplay',
      previous.hideInCurrentFiltersDisplay,
      config.hideInCurrentFiltersDisplay
    )
    filterSetting(
      config.id,
      'hideInRecommendationReasons',
      previous.hideInRecommendationReasons,
      config.hideInRecommendationReasons
    )
    filterSetting(config.id, 'displayType', previous.displayType, config.displayType)
    filterSetting(config.id, 'parentFilterId', previous.parentFilterId, config.parentFilterId)
    filterSetting(config.id, 'coordinateKey', previous.coordinateKey, config.coordinateKey)
  }

  const diffOptions = (filterId: string, previousVariant: FilterVariant, variant: FilterVariant) => {
    for (const option of variant.options ?? []) {
      const previousOption = optionById(previousVariant.options, option.id)
      if (!previousOption) {
        addedOptions.push({ filterId, variantName: variant.name, optionId: option.id })
        continue
      }
      change(filterId, variant.name, 'option', option.id, previousOption.name, option.name)
      optionSetting(
        filterId,
        variant.name,
        option.id,
        'valueOverride',
        previousOption.valueOverride,
        option.valueOverride
      )
      optionSetting(
        filterId,
        variant.name,
        option.id,
        'selectedByDefault',
        previousOption.selectedByDefault ?? false,
        option.selectedByDefault ?? false
      )
    }
  }

  const diffVariant = (filterId: string, previousVariant: FilterVariant, variant: FilterVariant) => {
    change(filterId, variant.name, 'question', null, previousVariant.question, variant.question)
    change(filterId, variant.name, 'explanation', null, previousVariant.explanation, variant.explanation)
    change(filterId, variant.name, 'variantShortName', null, previousVariant.shortName, variant.shortName)
    change(filterId, variant.name, 'variantExtraInfo', null, previousVariant.extraInfo, variant.extraInfo)
    variantSetting(filterId, variant.name, 'skipped', previousVariant.skipped ?? false, variant.skipped ?? false)
    variantSetting(
      filterId,
      variant.name,
      'extraInfoDisabled',
      previousVariant.extraInfoDisabled ?? false,
      variant.extraInfoDisabled ?? false
    )
    variantSetting(
      filterId,
      variant.name,
      'organisationCode',
      previousVariant.organisationCode,
      variant.organisationCode
    )
    variantSetting(filterId, variant.name, 'lang', previousVariant.lang, variant.lang)
    variantSetting(filterId, variant.name, 'primaryLanguage', previousVariant.primaryLanguage, variant.primaryLanguage)
    variantSetting(
      filterId,
      variant.name,
      'primaryLanguageSpecification',
      previousVariant.primaryLanguageSpecification,
      variant.primaryLanguageSpecification
    )
    diffOptions(filterId, previousVariant, variant)
  }

  const diffRemoved = (previous: FilterConfig, config: FilterConfig) => {
    for (const previousVariant of previous.variants) {
      const current = config.variants.find(candidate => candidate.name === previousVariant.name)
      if (!current) {
        removedVariants.push({ filterId: config.id, variantName: previousVariant.name })
        continue
      }
      for (const option of previousVariant.options ?? []) {
        if (!optionById(current.options, option.id)) {
          removedOptions.push({ filterId: config.id, variantName: previousVariant.name, optionId: option.id })
        }
      }
    }
  }

  const fromById = new Map(from.filters.map(config => [config.id, config]))

  for (const config of to.filters) {
    const previous = fromById.get(config.id)
    if (!previous) {
      continue
    }
    diffFilterLevel(previous, config)
    for (const variant of config.variants) {
      const previousVariant = previous.variants.find(candidate => candidate.name === variant.name)
      if (!previousVariant) {
        addedVariants.push({ filterId: config.id, variantName: variant.name })
        continue
      }
      diffVariant(config.id, previousVariant, variant)
    }
    diffRemoved(previous, config)
  }

  return { addedVariants, removedVariants, addedOptions, removedOptions, changedTexts, changedSettings }
}

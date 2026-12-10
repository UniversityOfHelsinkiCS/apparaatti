import { Alert, Button, DialogActions, DialogContent, Stack } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  defaultVariant,
  describeConditions,
  isCatchAll,
  sameConditions,
  type VariantQuery,
} from '../../../common/conditionMatching'
import type { FilterVariant } from '../../../common/types'
import type { ConditionDraft } from '../admin/backendLocaleEdit/backendLocaleUtils'
import ConditionSelectors from '../admin/backendLocaleEdit/ConditionSelectors'
import LabeledSelect from '../admin/LabeledSelect'
import BlackOutlinedButton from '../common/BlackOutlinedButton'
import { describeFilterVariant } from './changeVariant'
import type { PickedTarget } from './wordingMutations'

const NEW_VARIANT = '__new__'
const CURRENT_NEW = '__current__'

type OptionLabels = {
  defaultLabel: string
  current: (variant: string) => string
  currentNew: (variant: string) => string
  createNew: string
}

const variantOptions = (filterVariants: FilterVariant[], current: PickedTarget, labels: OptionLabels) => {
  const describe = (variant: FilterVariant) => describeFilterVariant(variant, labels.defaultLabel)
  const isCurrent = (variant: FilterVariant) => current.mode === 'existing' && variant.name === current.variantName
  const currentOptions =
    current.mode === 'new'
      ? [{ value: CURRENT_NEW, label: labels.currentNew(describeConditions(current.conditions)) }]
      : filterVariants
          .filter(isCurrent)
          .map(variant => ({ value: variant.name, label: labels.current(describe(variant)) }))
  const ordered = [...filterVariants.filter(isCatchAll), ...filterVariants.filter(variant => !isCatchAll(variant))]
  const otherOptions = ordered
    .filter(variant => !isCurrent(variant))
    .map(variant => ({ value: variant.name, label: describe(variant) }))
  const options = [...currentOptions, ...otherOptions, { value: NEW_VARIANT, label: labels.createNew }]
  return options
}

const selectionFrom = (picked: PickedTarget, filterVariants: FilterVariant[], current: PickedTarget): string => {
  if (picked.mode === 'new' && current.mode === 'new' && sameConditions(picked.conditions, current.conditions)) {
    return CURRENT_NEW
  }
  if (picked.mode === 'new') {
    return NEW_VARIANT
  }
  const known = filterVariants.some(variant => variant.name === picked.variantName)
  return known ? picked.variantName : (defaultVariant(filterVariants)?.name ?? picked.variantName)
}

const draftFrom = (picked: PickedTarget, variantQuery: VariantQuery): ConditionDraft =>
  picked.mode === 'new'
    ? {
        organisationCode: picked.conditions.organisationCode ?? '',
        lang: picked.conditions.lang ?? '',
        primaryLanguage: picked.conditions.primaryLanguage ?? '',
        primaryLanguageSpecification: picked.conditions.primaryLanguageSpecification ?? '',
      }
    : variantQuery

type VariantStepProps = {
  filterVariants: FilterVariant[]
  variantQuery: VariantQuery
  picked: PickedTarget
  current: PickedTarget
  hasUnsavedChanges: boolean
  onCancel: () => void
  onContinue: (picked: PickedTarget) => void
}

/** Step 1 of the wording editor: confirm, or change, which variant the text is saved to. */
const VariantStep = ({
  filterVariants,
  variantQuery,
  picked,
  current,
  hasUnsavedChanges,
  onCancel,
  onContinue,
}: VariantStepProps) => {
  const { t } = useTranslation()
  const [selected, setSelected] = useState(() => selectionFrom(picked, filterVariants, current))
  const [draft, setDraft] = useState<ConditionDraft>(() => draftFrom(picked, variantQuery))

  const selectedVariant = filterVariants.find(variant => variant.name === selected)
  const options = variantOptions(filterVariants, current, {
    defaultLabel: t('v2:filterWordings.choice.default'),
    current: variant => t('v2:filterWordings.choice.current', { variant }),
    currentNew: variant => t('v2:filterWordings.choice.currentNew', { variant }),
    createNew: t('v2:filterWordings.choice.createNew'),
  })

  const continueWithSelection = () => {
    if (selected === CURRENT_NEW && current.mode === 'new') {
      onContinue(current)
      return
    }
    if (selected !== NEW_VARIANT) {
      onContinue({ mode: 'existing', variantName: selected })
      return
    }
    onContinue({
      mode: 'new',
      conditions: {
        organisationCode: draft.organisationCode || null,
        lang: draft.lang || null,
        primaryLanguage: draft.primaryLanguage || null,
        primaryLanguageSpecification: draft.primaryLanguageSpecification || null,
      },
    })
  }

  return (
    <>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {hasUnsavedChanges && <Alert severity="warning">{t('v2:filterWordings.target.unsavedWarning')}</Alert>}

          <LabeledSelect
            label={t('v2:filterWordings.target.variant')}
            value={selected}
            options={options}
            onChange={setSelected}
          />

          {selected === NEW_VARIANT && (
            <ConditionSelectors draft={draft} onChange={patch => setDraft(current => ({ ...current, ...patch }))} />
          )}

          {selectedVariant && isCatchAll(selectedVariant) && (
            <Alert severity="warning">{t('v2:filterWordings.popover.defaultWarning')}</Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <BlackOutlinedButton type="button" onClick={onCancel}>
          {t('v2:filterWordings.popover.cancel')}
        </BlackOutlinedButton>
        <Button variant="contained" color="secondary" onClick={continueWithSelection}>
          {t('v2:filterWordings.choice.continue')}
        </Button>
      </DialogActions>
    </>
  )
}

export default VariantStep

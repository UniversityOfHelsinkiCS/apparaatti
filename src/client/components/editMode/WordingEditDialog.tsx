import { Dialog, DialogTitle } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { isCatchAll, sameConditions } from '../../../common/conditionMatching'
import type { Language, LocalizedText } from '../../../common/types'
import type { EditTarget } from '../../contexts/filterEditModeContext'
import { useFilterEditMode } from '../../contexts/filterEditModeContext'
import useEditingPayload from './useEditingPayload'
import VariantStep from './VariantStep'
import {
  currentTarget,
  describePickedTarget,
  hasOwnText,
  hasSharedFallback,
  isBlank,
  isDefaultVariant,
  isShortNameField,
  isVariantField,
  type PickedTarget,
  textForVariant,
  wordingMutations,
} from './wordingMutations'
import WordingTextForm from './WordingTextForm'

const sameTarget = (a: PickedTarget, b: PickedTarget) => {
  if (a.mode === 'existing' && b.mode === 'existing') {
    return a.variantName === b.variantName
  }
  if (a.mode === 'new' && b.mode === 'new') {
    return sameConditions(a.conditions, b.conditions)
  }
  return false
}

/**
 * The wording editor wizard, in one modal:
 * 1. confirm (or change) which variant the text is saved to – only for variant-specific fields
 * 2. edit the text and save
 */
const WordingEditor = ({ target }: { target: EditTarget }) => {
  const { t } = useTranslation()
  const { closeTarget, editingVersionId, notifyStaged } = useFilterEditMode()
  const isPerVariant = isVariantField(target.field)
  const [step, setStep] = useState<'variant' | 'text'>(isPerVariant ? 'variant' : 'text')
  const current = currentTarget(target)
  const [picked, setPicked] = useState<PickedTarget>(current)
  const [text, setText] = useState<LocalizedText>(target.current)
  const [isDirty, setIsDirty] = useState(false)

  const { stage } = useEditingPayload(editingVersionId)

  const save = (next: LocalizedText | null) => {
    stage(wordingMutations(target, next, picked))
    notifyStaged()
    closeTarget()
  }

  const textForPicked = (next: PickedTarget): LocalizedText => {
    if (next.mode === 'new') {
      return target.current
    }
    return textForVariant(
      target,
      target.filterVariants.find(variant => variant.name === next.variantName)
    )
  }

  const confirmTarget = (next: PickedTarget) => {
    if (!sameTarget(next, picked)) {
      setPicked(next)
      setIsDirty(false)
      setText(textForPicked(next))
    }
    setStep('text')
  }

  const changeText = (language: Language, value: string) => {
    setIsDirty(true)
    setText(current => ({ ...current, [language]: value }))
  }

  const pickedVariant =
    picked.mode === 'existing' ? target.filterVariants.find(variant => variant.name === picked.variantName) : undefined
  const targetLabel = isPerVariant
    ? describePickedTarget(picked, target.filterVariants, {
        defaultLabel: t('v2:filterWordings.choice.default'),
        newVariant: variantKey => t('v2:filterWordings.target.newVariant', { variant: variantKey }),
      })
    : undefined
  const note = isPerVariant ? undefined : t(`v2:filterWordings.target.sharedNote.${target.field}`)
  const blocked = isShortNameField(target.field) && isBlank(text)
  const canClear =
    hasSharedFallback(target.field) &&
    picked.mode === 'existing' &&
    !isDefaultVariant(target.filterVariants, picked.variantName) &&
    hasOwnText(target, picked.variantName)

  return (
    <Dialog open onClose={closeTarget} maxWidth="sm" fullWidth data-testid="wording-edit-dialog">
      <DialogTitle>{t(`v2:filterWordings.field.${target.field}`)}</DialogTitle>
      {step === 'variant' ? (
        <VariantStep
          filterVariants={target.filterVariants}
          variantQuery={target.variantQuery}
          picked={picked}
          current={current}
          hasUnsavedChanges={isDirty}
          onCancel={closeTarget}
          onContinue={confirmTarget}
        />
      ) : (
        <WordingTextForm
          targetLabel={targetLabel}
          note={note}
          onChangeTarget={isPerVariant ? () => setStep('variant') : undefined}
          text={text}
          onChangeText={changeText}
          showDefaultWarning={isPerVariant && pickedVariant !== undefined && isCatchAll(pickedVariant)}
          saveDisabled={blocked}
          blankWarning={blocked ? t('v2:filterWordings.popover.shortNameRequired') : undefined}
          onUseShared={canClear ? () => save(null) : undefined}
          onCancel={closeTarget}
          onSave={() => save(text)}
        />
      )}
    </Dialog>
  )
}

/** Opens the wording editor for the text clicked in edit mode; a new click starts a fresh wizard. */
const WordingEditDialog = () => {
  const { target } = useFilterEditMode()

  if (!target) {
    return null
  }

  return <WordingEditor key={`${target.filterId}:${target.field}:${target.optionId ?? ''}`} target={target} />
}

export default WordingEditDialog

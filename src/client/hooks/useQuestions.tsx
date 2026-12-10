import { TFunction } from 'i18next'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { isCatchAll, resolveBest, type VariantQuery } from '../../common/conditionMatching'
import { enabledFiltersInOrder } from '../../common/filterWordings'
import { FilterConfig, Question, Variant } from '../../common/types'
import useEditingPayload from '../components/editMode/useEditingPayload'
import { useFilterEditMode } from '../contexts/filterEditModeContext'
import { toQuestion } from '../util/filterConfigAdapter'
import useApi from '../util/useApi'

export type { VariantQuery }

// organisationCode: the student's faculty ("tiedekunta")
// lang: the language taught in the course ("mikä kieli kurssilla opetetaan")
// primaryLanguage: school lang
// primaryLanguageSpecification: what communication the course trains
export const toVariantQuery = (
  organisationCode: string,
  lang: string,
  primaryLanguage: string,
  primaryLanguageSpecification: string
): VariantQuery => ({ organisationCode, lang, primaryLanguage, primaryLanguageSpecification })

export const resolveVariant = (
  question: Question,
  context: VariantQuery
): { variant: Variant | undefined; isFallback: boolean } => {
  const hit = resolveBest(question.variants, context)
  if (hit) {
    return { variant: hit, isFallback: isCatchAll(hit) }
  }

  return { variant: question.variants.find(isCatchAll), isFallback: true }
}

export const pickVariant = (question: Question, context: VariantQuery) => resolveVariant(question, context).variant

export const pickQuestionExplanation = (context: VariantQuery | undefined, question: Question, t: TFunction) => {
  const variantExplanation = context ? resolveBest(question.variants, context)?.explanation : undefined
  const explanation = variantExplanation ?? question.explanation

  if (!explanation) {
    return t('question:noExtrainfo')
  }

  return explanation
}

export const getOptionDisplayTexts = (variant: Variant | null, valueId: string | string[]): string[] => {
  const values = Array.isArray(valueId) == true ? valueId : [valueId]
  const options = variant?.options
  if (!variant || !options) {
    return values
  }

  const texts = []
  for (const value of values) {
    const option = options.find(o => o.id === value)
    if (option) {
      texts.push(option.name)
    }
  }

  if (texts.length == 0) {
    return values
  }

  return texts
}
const useQuestions = (): { filters: Question[]; isLoading: boolean } => {
  const { i18n } = useTranslation()
  const lang = i18n.language || 'fi'
  const { editingVersionId } = useFilterEditMode()
  const isEditing = editingVersionId !== null

  const published = useApi<FilterConfig[]>('filter-config', '/api/filter-config', 'GET', undefined, !isEditing)
  const editing = useEditingPayload(editingVersionId)

  const configs = useMemo(
    () => (isEditing ? (editing.staged ? enabledFiltersInOrder(editing.staged) : undefined) : published.data),
    [isEditing, editing.staged, published.data]
  )

  const filters = useMemo<Question[]>(() => (configs ? configs.map(cfg => toQuestion(cfg, lang)) : []), [configs, lang])
  const isLoading = isEditing ? editing.isLoading : published.isLoading

  return { filters, isLoading }
}

export default useQuestions

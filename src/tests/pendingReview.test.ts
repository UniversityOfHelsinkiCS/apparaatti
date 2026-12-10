import { describe, expect, it } from 'vitest'

import {
  dropAddedOption,
  dropAddedVariant,
  dropOrder,
  dropRemovedOption,
  dropRemovedVariant,
  dropRename,
  dropSetting,
  dropText,
  reviewPending,
  settlePending,
} from '../client/components/editMode/pendingReview'
import type { FilterConfig, FilterMutations, FilterSnapshotPayload, FilterVariant } from '../common/types'

const text = (word: string) => ({ fi: word, sv: word, en: word })

const variant = (name: string, lang: string): FilterVariant => ({
  name,
  organisationCode: null,
  lang,
  primaryLanguage: null,
  primaryLanguageSpecification: null,
  question: text(`Kysymys ${name}`),
  options: [{ id: 'a', name: text('A'), valueOverride: 'x', selectedByDefault: false }],
})

const filter = (id: string, displayOrder: number, variants: FilterVariant[]): FilterConfig => ({
  id,
  mandatory: true,
  shortName: text(id),
  displayOrder,
  displayType: 'singlechoice',
  hideInCurrentFiltersDisplay: false,
  hideInRecommendationReasons: false,
  hideInFilterSidebar: false,
  showInWelcomeModal: true,
  enabled: true,
  variants,
})

const saved: FilterSnapshotPayload = {
  filters: [filter('lang', 1, [variant('fi', 'fi'), variant('sv', 'sv')]), filter('period', 2, [variant('all', 'fi')])],
}

const wordings = (...ops: FilterMutations['wordings']): FilterMutations => ({ wordings: ops, settings: [] })
const settings = (...ops: FilterMutations['settings']): FilterMutations => ({ wordings: [], settings: ops })

const question = (variantName: string, word: string) =>
  wordings({ op: 'variantQuestion', filterId: 'lang', variantName, text: text(word) })

const rename = (variantName: string, newName: string) =>
  settings({ op: 'renameVariant', filterId: 'lang', variantName, newName })

describe('reviewPending', () => {
  it('lists a renamed variant as one rename row and its text edit as a normal row', () => {
    const review = reviewPending(saved, [rename('fi', 'fi2'), question('fi2', 'Uusi')])

    expect(review.renames).toEqual([{ filterId: 'lang', from: 'fi', to: 'fi2' }])
    expect(review.diff.addedVariants).toEqual([])
    expect(review.diff.removedVariants).toEqual([])
    expect(review.diff.changedTexts.map(change => change.variantName)).toEqual(['fi2'])
    expect(review.count).toBe(2)
  })

  it('shows a reorder as one order row instead of a row per filter', () => {
    const review = reviewPending(saved, [settings({ op: 'filterOrder', order: ['period', 'lang'] })])

    expect(review.orderChanged).toBe(true)
    expect(review.diff.changedSettings).toEqual([])
    expect(review.count).toBe(1)
  })
})

describe('dropping pending changes', () => {
  it('drops every text and setting row one by one until nothing is pending', () => {
    let batches: FilterMutations[] = [
      {
        wordings: [
          { op: 'shortName', filterId: 'lang', text: text('Uusi') },
          { op: 'extraInfo', filterId: 'lang', text: text('Info') },
          { op: 'filterExplanation', filterId: 'lang', text: text('Selitys') },
          { op: 'variantQuestion', filterId: 'lang', variantName: 'fi', text: text('Uusi kysymys') },
          { op: 'variantExplanation', filterId: 'lang', variantName: 'fi', text: text('Oma selitys') },
          { op: 'variantShortName', filterId: 'lang', variantName: 'fi', text: text('Oma nimi') },
          { op: 'variantExtraInfo', filterId: 'lang', variantName: 'fi', text: text('Oma info') },
          { op: 'optionName', filterId: 'lang', variantName: 'fi', optionId: 'a', text: text('B') },
        ],
        settings: [
          {
            op: 'filterSettings',
            filterId: 'lang',
            settings: {
              enabled: false,
              mandatory: false,
              showInWelcomeModal: false,
              hideInFilterSidebar: true,
              hideInCurrentFiltersDisplay: true,
              hideInRecommendationReasons: true,
              displayType: 'multichoice',
              parentFilterId: 'parent',
              coordinateKey: 'key',
            },
          },
          {
            op: 'variantConditions',
            filterId: 'lang',
            variantName: 'fi',
            conditions: {
              organisationCode: 'H50',
              lang: 'en',
              primaryLanguage: 'fi',
              primaryLanguageSpecification: 'x',
            },
          },
          { op: 'variantSkipped', filterId: 'lang', variantName: 'fi', skipped: true },
          { op: 'variantExtraInfoDisabled', filterId: 'lang', variantName: 'fi', disabled: true },
          {
            op: 'optionSettings',
            filterId: 'lang',
            variantName: 'fi',
            optionId: 'a',
            settings: { id: 'a', valueOverride: 'y', selectedByDefault: true },
          },
        ],
      },
    ]
    expect(reviewPending(saved, batches).count).toBe(25)

    for (let step = 0; step < 25; step++) {
      const review = reviewPending(saved, batches)
      const textRow = review.diff.changedTexts[0]
      const next = textRow ? dropText(batches, textRow) : dropSetting(batches, review, review.diff.changedSettings[0])
      batches = settlePending(saved, next)
    }

    expect(batches).toEqual([])
  })

  it('cancelling a rename keeps the variant edits made after it, on the original name', () => {
    const review = reviewPending(saved, [rename('fi', 'fi2'), question('fi2', 'Uusi')])
    const next = dropRename([rename('fi', 'fi2'), question('fi2', 'Uusi')], review.renames[0])

    expect(next).toEqual([question('fi', 'Uusi')])
  })

  it('cancelling a chain of renames goes back to the first name', () => {
    const batches = [rename('fi', 'b'), rename('b', 'c'), question('c', 'Uusi')]
    const review = reviewPending(saved, batches)

    expect(review.renames).toEqual([{ filterId: 'lang', from: 'fi', to: 'c' }])
    expect(dropRename(batches, review.renames[0])).toEqual([question('fi', 'Uusi')])
  })

  it('dropping an added variant also drops its texts and renames', () => {
    const create = wordings({
      op: 'createVariant',
      filterId: 'lang',
      variantName: 'new',
      fromVariantName: 'fi',
      organisationCode: 'H50',
      lang: 'fi',
      primaryLanguage: null,
      primaryLanguageSpecification: null,
    })
    const batches = [
      create,
      question('new', 'Oma'),
      rename('new', 'new2'),
      question('new2', 'Oma 2'),
      question('sv', 'Muu'),
    ]

    expect(reviewPending(saved, batches).diff.addedVariants).toEqual([{ filterId: 'lang', variantName: 'new2' }])
    expect(dropAddedVariant(batches, 'lang', 'new2')).toEqual([question('sv', 'Muu')])
  })

  it('dropping an added option also drops its name and settings', () => {
    const batches = [
      settings({ op: 'addOption', filterId: 'lang', variantName: 'fi', optionId: 'b', name: text('B') }),
      wordings({ op: 'optionName', filterId: 'lang', variantName: 'fi', optionId: 'b', text: text('Bee') }),
      settings({
        op: 'optionSettings',
        filterId: 'lang',
        variantName: 'fi',
        optionId: 'b',
        settings: { id: 'b', valueOverride: null, selectedByDefault: true },
      }),
      question('fi', 'Uusi'),
    ]

    expect(dropAddedOption(batches, 'lang', 'fi', 'b')).toEqual([question('fi', 'Uusi')])
  })

  it('brings back a removed option and a removed variant', () => {
    const removeOption = settings({ op: 'deleteOption', filterId: 'lang', variantName: 'fi', optionId: 'a' })
    const removeVariant = settings({ op: 'deleteVariant', filterId: 'lang', variantName: 'sv' })

    expect(dropRemovedOption([removeOption, removeVariant], 'lang', 'fi', 'a')).toEqual([removeVariant])
    expect(dropRemovedVariant([removeOption, removeVariant], 'lang', 'sv')).toEqual([removeOption])
  })

  it('dropping the order row restores the whole original order', () => {
    const batches = [settings({ op: 'filterOrder', order: ['period', 'lang'] }), question('fi', 'Uusi')]

    expect(dropOrder(batches)).toEqual([question('fi', 'Uusi')])
  })

  it('clears the list when the pending edits no longer change anything', () => {
    expect(settlePending(saved, [question('fi', 'Uusi'), question('fi', 'Kysymys fi')])).toEqual([])
  })
})

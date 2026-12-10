import { describe, expect, it } from 'vitest'

import { diffWords } from '../client/components/admin/filterVersions/wordDiff'
import { undoSettingMutation } from '../client/components/editMode/settingUndo'
import { undoTextMutation } from '../client/components/editMode/wordingMutations'
import type { FilterConfig, FilterSettingChange, FilterSnapshotPayload, FilterVariant } from '../common/types'

const payload = (overrides: Partial<FilterVariant>): FilterSnapshotPayload => {
  const config: FilterConfig = {
    id: 'lang',
    mandatory: true,
    shortName: { fi: 'Kieli', sv: 'Språk', en: 'Language' },
    displayOrder: 1,
    displayType: 'singlechoice',
    hideInCurrentFiltersDisplay: false,
    hideInRecommendationReasons: false,
    hideInFilterSidebar: false,
    showInWelcomeModal: true,
    enabled: true,
    variants: [
      {
        name: 'fi',
        organisationCode: null,
        lang: 'fi',
        primaryLanguage: null,
        primaryLanguageSpecification: null,
        question: { fi: 'Kysymys', sv: 'Fråga', en: 'Question' },
        options: [{ id: 'a', name: { fi: 'A', sv: 'A', en: 'A' }, valueOverride: 'x', selectedByDefault: false }],
        ...overrides,
      },
    ],
  }
  return { filters: [config] }
}

const text = (word: string) => ({ fi: word, sv: word, en: word })

describe('undoTextMutation', () => {
  it('undoes a variant short name on the variant, not the filter-wide short name', () => {
    const old = { fi: 'Vanha', sv: 'Gammal', en: 'Old' }
    const mutation = undoTextMutation({
      filterId: 'lang',
      variantName: 'fi',
      field: 'variantShortName',
      optionId: null,
      from: old,
      to: { fi: 'Uusi', sv: 'Ny', en: 'New' },
    })
    expect(mutation).toEqual({ op: 'variantShortName', filterId: 'lang', variantName: 'fi', text: old })
  })

  it('clears a variant override that did not exist at the start, so the shared text applies again', () => {
    const mutation = undoTextMutation({
      filterId: 'lang',
      variantName: 'fi',
      field: 'variantShortName',
      optionId: null,
      from: null,
      to: text('Oma'),
    })
    expect(mutation).toEqual({ op: 'variantShortName', filterId: 'lang', variantName: 'fi', text: null })
  })
})

describe('undoSettingMutation', () => {
  it('restores one condition and keeps the other current conditions', () => {
    const baseline = payload({ lang: 'fi', organisationCode: null })
    const current = payload({ lang: 'sv', organisationCode: 'H50' })
    const change: FilterSettingChange = {
      filterId: 'lang',
      variantName: 'fi',
      optionId: null,
      field: 'lang',
      from: 'fi',
      to: 'sv',
    }
    const mutation = undoSettingMutation(change, baseline, current)
    expect(mutation).toMatchObject({ op: 'variantConditions', conditions: { lang: 'fi', organisationCode: 'H50' } })
  })

  it('restores one option setting and keeps the other current one', () => {
    const options = [{ id: 'a', name: { fi: 'A', sv: 'A', en: 'A' }, valueOverride: 'y', selectedByDefault: true }]
    const change: FilterSettingChange = {
      filterId: 'lang',
      variantName: 'fi',
      optionId: 'a',
      field: 'valueOverride',
      from: 'x',
      to: 'y',
    }
    const mutation = undoSettingMutation(change, payload({}), payload({ options }))
    expect(mutation).toMatchObject({ op: 'optionSettings', settings: { valueOverride: 'x', selectedByDefault: true } })
  })

  it('offers no undo for display order', () => {
    const config = payload({})
    const change: FilterSettingChange = {
      filterId: 'lang',
      variantName: null,
      optionId: null,
      field: 'displayOrder',
      from: '1',
      to: '2',
    }
    expect(undoSettingMutation(change, config, config)).toBeNull()
  })
})

describe('diffWords', () => {
  it('marks only the changed words and keeps the shared ones', () => {
    const parts = diffWords('Mitä kieltä opiskelet', 'Mitä kieltä haluat opiskella')
    expect(parts.filter(part => part.kind === 'removed').map(part => part.text)).toEqual(['opiskelet'])
    expect(parts.filter(part => part.kind === 'added').map(part => part.text)).toEqual(['haluat', ' ', 'opiskella'])
  })
})

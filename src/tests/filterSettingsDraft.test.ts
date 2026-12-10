import { describe, expect, it } from 'vitest'

import { optionChanges, settingsMutations } from '../client/components/editMode/filterSettingsMutations'

describe('optionChanges', () => {
  it('sends only the delete for a deleted option, not its edited settings', () => {
    const drafts = { a: { id: 'a', valueOverride: 'y', selectedByDefault: true } }
    expect(optionChanges('fi', [], drafts, ['a'])).toEqual([{ kind: 'delete', variantName: 'fi', optionId: 'a' }])
  })
})

describe('settingsMutations', () => {
  it('leaves out the filter settings op when no filter-wide field changed', () => {
    expect(settingsMutations('lang', {}, [], [])).toEqual({ wordings: [], settings: [] })
  })
})

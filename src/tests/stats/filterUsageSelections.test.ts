import { describe, expect, it } from 'vitest'

import type { FilterStateType } from '../../client/contexts/filter/filterState.ts'
import { selectionsOf } from '../../client/contexts/filter/useFilterUsageReporting.ts'

const stateWith = (fields: Partial<FilterStateType>) => ({ ...fields }) as unknown as FilterStateType

describe('selectionsOf', () => {
  it('turns a multi-choice filter into one selection per chosen option', () => {
    const selections = selectionsOf(stateWith({ studyPlace: ['online', 'contact'] }))

    expect(selections).toEqual([
      { filterId: 'study-place', optionId: 'online' },
      { filterId: 'study-place', optionId: 'contact' },
    ])
  })

  it('skips filters left unanswered', () => {
    const selections = selectionsOf(stateWith({ mooc: '', studyPeriod: [], language: 'fi' }))

    expect(selections).toEqual([{ filterId: 'lang', optionId: 'fi' }])
  })
})

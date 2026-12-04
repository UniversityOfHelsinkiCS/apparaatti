import { describe, expect, it, vi } from 'vitest'

vi.mock('../../client/util/i18n.ts', () => ({
  translateLocalizedString: vi.fn(),
}))

import { groupKeyOf, type StatsVisitorGroup } from '../../client/components/admin/stats/organisationGroups.ts'
import { conversionOf } from '../../client/components/admin/stats/statsChartData.ts'

const group = (organisationCode: string, count: number): StatsVisitorGroup => ({
  organisationCode,
  phase1Code: null,
  phase2Code: null,
  count,
})

const noFilters = { organisations: [], phase1: [], phase2: [] }

describe('conversionOf', () => {
  it('leaves a hidden organisation out of both the clickers and the visitors', () => {
    const visitors = [group('H50', 4), group('H55', 6)]
    const clickers = [group('H50', 1), group('H55', 6)]
    const filters = { ...noFilters, organisations: [groupKeyOf('H55')] }

    expect(conversionOf(visitors, clickers, filters)).toEqual({ visitors: 4, clickers: 1, percentage: 25 })
  })

  it('reports 0 % when no visitors are visible', () => {
    expect(conversionOf([], [], noFilters).percentage).toBe(0)
  })
})

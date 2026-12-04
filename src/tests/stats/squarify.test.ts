import { describe, expect, it } from 'vitest'

import { squarify } from '../../client/components/admin/stats/treemapLayout.ts'

describe('squarify', () => {
  it('gives every tile an area proportional to its value and fills the whole map', () => {
    const values = [6, 6, 4, 3, 2, 2, 1]
    const rects = squarify(
      values.map((value, index) => ({ key: String(index), value })),
      6,
      4
    )

    for (const rect of rects) {
      expect(rect.width * rect.height).toBeCloseTo(values[Number(rect.key)])
    }
    const area = rects.reduce((sum, rect) => sum + rect.width * rect.height, 0)
    expect(area).toBeCloseTo(24)
  })

  it('leaves out items with no usage so they take no space', () => {
    const rects = squarify(
      [
        { key: 'used', value: 3 },
        { key: 'unused', value: 0 },
      ],
      10,
      10
    )

    expect(rects.map(rect => rect.key)).toEqual(['used'])
  })
})

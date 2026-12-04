import { alpha } from '@mui/material/styles'

import { organisationCodeToName } from '../../../../common/organisations.ts'
import type { FilterConfig } from '../../../../common/types.ts'
import { translateLocalizedString } from '../../../util/i18n.ts'
import { hy } from '../../common/hy/hyTokens.ts'

export type FilterUsageTotal = { filterId: string; users: number; options: { optionId: string; users: number }[] }

export type FilterUsageGroup = { label: string; visitors: number; filters: { filterId: string; users: number }[] }

export type FilterUsageTotals = { visitors: number; filters: FilterUsageTotal[] }

export type FilterUsageResponse = {
  total: FilterUsageTotals
  previous: FilterUsageTotals
  groups: FilterUsageGroup[]
}

export const trendTileSx = (change: number, largestChange: number) => {
  const intensity = largestChange === 0 ? 0 : Math.abs(change) / largestChange
  const color = change > 0 ? hy.bgColor.successBold : hy.palette.red50
  const sx = {
    backgroundColor: change === 0 ? hy.bgColor.neutral : alpha(color, 0.3 + 0.7 * intensity),
    color: hy.textColor.default,
  }
  return sx
}

export const heatCellSx = (percentage: number) => ({
  backgroundColor: alpha(hy.bgColor.primary, (percentage / 100) * 0.5),
  color: hy.textColor.default,
  textAlign: 'center' as const,
  whiteSpace: 'nowrap' as const,
})

export const filterNameOf = (config: FilterConfig) => translateLocalizedString(config.shortName)

export const optionNameOf = (config: FilterConfig, optionId: string) => {
  const option = config.variants.flatMap(variant => variant.options ?? []).find(candidate => candidate.id === optionId)
  return option ? translateLocalizedString(option.name) : (organisationCodeToName[optionId] ?? optionId)
}

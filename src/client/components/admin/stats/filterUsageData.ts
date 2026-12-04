import { alpha } from '@mui/material/styles'

import { organisationCodeToName } from '../../../../common/organisations.ts'
import type { FilterConfig } from '../../../../common/types.ts'
import { translateLocalizedString } from '../../../util/i18n.ts'
import { hy } from '../../common/hy/hyTokens.ts'

export type FilterUsageTotal = { filterId: string; users: number; options: { optionId: string; users: number }[] }

export type FilterUsageGroup = { label: string; visitors: number; filters: { filterId: string; users: number }[] }

export type FilterUsageResponse = {
  total: { visitors: number; filters: FilterUsageTotal[] }
  groups: FilterUsageGroup[]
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

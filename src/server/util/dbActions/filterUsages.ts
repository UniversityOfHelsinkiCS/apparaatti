import { Op } from 'sequelize'

import type { FilterSelection } from '../../../common/validators.ts'
import FilterUsages from '../../db/models/filterUsages.ts'
import { orderedFilterConfigs } from './filterConfigs.ts'

export async function createFilterUsageEntries(
  visitorHashHex: string,
  date: Date,
  selections: FilterSelection[],
  isAdmin: boolean
) {
  const startHour = new Date(date)
  startHour.setUTCHours(startHour.getUTCHours(), 0, 0, 0)

  const knownFilterIds = new Set((await orderedFilterConfigs()).map(config => config.id))
  const knownSelections = selections.filter(selection => knownFilterIds.has(selection.filterId))

  for (const selection of knownSelections) {
    const entry = { visitorHashHex, date: startHour, isAdmin, ...selection }
    await FilterUsages.findOrCreate({ where: entry, defaults: entry })
  }
}

export async function getFilterUsages(start: Date, end: Date, includeAdmins: boolean) {
  const usages = await FilterUsages.findAll({
    where: { date: { [Op.gte]: start, [Op.lt]: end }, ...(includeAdmins ? {} : { isAdmin: false }) },
    raw: true,
  })

  return usages
}

import express from 'express'
import { z } from 'zod'

import { getGroupLabel, getGroupLabels } from '../../common/datelabels.ts'
import type { LocalizedString } from '../../common/types.ts'
import requireAdmin from '../middleware/requireAdmin.ts'
import { getCoursePageClicks } from '../util/dbActions/coursePageClicks.ts'
import { getFilterUsages } from '../util/dbActions/filterUsages.ts'
import { getUserVisits } from '../util/dbActions/userVisits.ts'
import { localLog } from '../util/dev.ts'
import {
  clickerGroups,
  mergedProfile,
  visitorGroups,
  type VisitorProfile,
  type VisitorProfiles,
} from '../util/visitorProfiles.ts'

const statsRouter = express.Router()

statsRouter.use(requireAdmin)

const statsQuerySchema = z.object({
  start: z.coerce.date(),
  end: z.coerce.date(),
  groupBy: z.enum(['hour', 'day', 'month', 'year']).default('day'),
  includeAdmins: z
    .enum(['true', 'false'])
    .default('false')
    .transform(value => value === 'true'),
})

const addHash = <K>(map: Map<K, Set<string>>, key: K, visitorHashHex: string) => {
  const hashes = map.get(key) ?? new Set<string>()
  hashes.add(visitorHashHex)
  map.set(key, hashes)
}

const nestedMapOf = (map: Map<string, Map<string, Set<string>>>, key: string) => {
  const nested = map.get(key) ?? new Map<string, Set<string>>()
  map.set(key, nested)
  return nested
}

//Returns unique users grouped by 'hour', 'day', 'month', 'year'
statsRouter.get('/', async (req, res) => {
  const { start, end, groupBy, includeAdmins } = statsQuerySchema.parse(req.query)
  const visits = await getUserVisits(new Date(start), new Date(end), includeAdmins)
  const clicks = await getCoursePageClicks(new Date(start), new Date(end), includeAdmins)
  localLog(visits, 'statsRouter')

  const profilesPerLabel = new Map<string, VisitorProfiles>()
  const profilesInRange: VisitorProfiles = new Map()
  const clickersPerLabel = new Map<string, Set<string>>()
  const programmeNames: Record<string, LocalizedString> = {}

  const collectVisit = (visit: (typeof visits)[number]) => {
    const date = new Date(visit.date)
    if (Number.isNaN(date.getTime())) {
      return
    }

    const visitProfile: VisitorProfile = {
      organisationCode: visit.organisationCode ?? null,
      phase1Code: visit.phase1ProgrammeCode ?? null,
      phase2Code: visit.phase2ProgrammeCode ?? null,
    }

    if (visit.phase1ProgrammeCode && visit.phase1ProgrammeName) {
      programmeNames[visit.phase1ProgrammeCode] = visit.phase1ProgrammeName
    }
    if (visit.phase2ProgrammeCode && visit.phase2ProgrammeName) {
      programmeNames[visit.phase2ProgrammeCode] = visit.phase2ProgrammeName
    }

    profilesInRange.set(visit.visitorHashHex, mergedProfile(profilesInRange.get(visit.visitorHashHex), visitProfile))

    const label = getGroupLabel(date, groupBy)
    const profiles = profilesPerLabel.get(label) ?? new Map<string, VisitorProfile>()
    profiles.set(visit.visitorHashHex, mergedProfile(profiles.get(visit.visitorHashHex), visitProfile))
    profilesPerLabel.set(label, profiles)
  }

  visits.forEach(collectVisit)
  clicks.forEach(click => addHash(clickersPerLabel, getGroupLabel(new Date(click.date), groupBy), click.visitorHashHex))

  const groups = getGroupLabels(start, end, groupBy).map(label => {
    const profiles = profilesPerLabel.get(label) ?? new Map<string, VisitorProfile>()
    const group = {
      label,
      visitors: visitorGroups(profiles),
      clickers: clickerGroups(clickersPerLabel.get(label) ?? [], profiles),
    }
    return group
  })

  const allClickers = new Set(clicks.map(click => click.visitorHashHex))
  const total = { visitors: visitorGroups(profilesInRange), clickers: clickerGroups(allClickers, profilesInRange) }

  const result = { groups, total, programmeNames }

  localLog(result, 'statsrouter')
  res.send(result)
})

type VisitRow = Awaited<ReturnType<typeof getUserVisits>>[number]
type FilterUsageRow = Awaited<ReturnType<typeof getFilterUsages>>[number]

const filterTotals = (visits: VisitRow[], usages: FilterUsageRow[]) => {
  const usersPerFilter = new Map<string, Set<string>>()
  const usersPerOption = new Map<string, Map<string, Set<string>>>()

  for (const usage of usages) {
    addHash(usersPerFilter, usage.filterId, usage.visitorHashHex)
    addHash(nestedMapOf(usersPerOption, usage.filterId), usage.optionId, usage.visitorHashHex)
  }

  const filters = Array.from(usersPerFilter, ([filterId, users]) => ({
    filterId,
    users: users.size,
    options: Array.from(usersPerOption.get(filterId) ?? [], ([optionId, optionUsers]) => ({
      optionId,
      users: optionUsers.size,
    })),
  }))

  const totals = { visitors: new Set(visits.map(visit => visit.visitorHashHex)).size, filters }
  return totals
}

statsRouter.get('/filters', async (req, res) => {
  const { start, end, groupBy, includeAdmins } = statsQuerySchema.parse(req.query)
  const previousStart = new Date(start.getTime() - (end.getTime() - start.getTime()))
  const visits = await getUserVisits(new Date(start), new Date(end), includeAdmins)
  const usages = await getFilterUsages(new Date(start), new Date(end), includeAdmins)
  const previousVisits = await getUserVisits(previousStart, new Date(start), includeAdmins)
  const previousUsages = await getFilterUsages(previousStart, new Date(start), includeAdmins)

  const visitorsPerLabel = new Map<string, Set<string>>()
  const usersPerLabelFilter = new Map<string, Map<string, Set<string>>>()

  for (const visit of visits) {
    addHash(visitorsPerLabel, getGroupLabel(new Date(visit.date), groupBy), visit.visitorHashHex)
  }

  for (const usage of usages) {
    const label = getGroupLabel(new Date(usage.date), groupBy)
    addHash(nestedMapOf(usersPerLabelFilter, label), usage.filterId, usage.visitorHashHex)
  }

  const groups = getGroupLabels(start, end, groupBy).map(label => {
    const group = {
      label,
      visitors: visitorsPerLabel.get(label)?.size ?? 0,
      filters: Array.from(usersPerLabelFilter.get(label) ?? [], ([filterId, users]) => ({
        filterId,
        users: users.size,
      })),
    }
    return group
  })

  const result = {
    total: filterTotals(visits, usages),
    previous: filterTotals(previousVisits, previousUsages),
    groups,
  }

  res.send(result)
})

export default statsRouter

import { Box, Divider, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { GroupBy } from '../../../common/datelabels.ts'
import useApi from '../../util/useApi.tsx'
import BlackOutlinedButton from '../common/BlackOutlinedButton.tsx'
import { useAdminUser } from './AdminMain.tsx'
import AdminNavbar from './AdminNavbar.tsx'
import ConversionRate from './stats/ConversionRate.tsx'
import FilterUsagePanel from './stats/FilterUsagePanel.tsx'
import OrganisationFilterControls from './stats/OrganisationFilterControls.tsx'
import {
  emptyStatsFilters,
  type StatsFilters,
  type StatsPhase,
  type StatsResponse,
} from './stats/organisationGroups.ts'
import { organisationGroupKeys } from './stats/statsChartData.ts'
import { downloadCsv, statsCsv } from './stats/statsCsv.ts'
import StatsFiltersControls, { getDefaultEnd, getDefaultStart } from './stats/StatsFilters.tsx'
import UniqueUsersSection from './stats/UniqueUsersSection.tsx'
import VisitsBarChart from './stats/VisitsBarChart.tsx'

const DownloadIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 -960 960 960"
    width="20"
    height="20"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M480-320 280-520l56-58 104 104v-326h80v326l104-104 56 58-200 200ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z" />
  </svg>
)

const toggleKey = (keys: string[], key: string) =>
  keys.includes(key) ? keys.filter(existing => existing !== key) : [...keys, key]

const StatsPage = () => {
  const { t } = useTranslation()
  const user = useAdminUser()
  const [start, setStart] = useState(getDefaultStart)
  const [end, setEnd] = useState(getDefaultEnd)
  const [groupBy, setGroupBy] = useState<GroupBy>('day')
  const [filters, setFilters] = useState<StatsFilters>(emptyStatsFilters)
  const [includeAdmins, setIncludeAdmins] = useState(false)

  const toggleOrganisation = (groupKey: string) =>
    setFilters(previous => ({ ...previous, organisations: toggleKey(previous.organisations, groupKey) }))

  const toggleProgramme = (phase: StatsPhase, programmeKey: string) =>
    setFilters(previous => ({ ...previous, [phase]: toggleKey(previous[phase], programmeKey) }))

  const startDateTime = `${start}T00:00:00.000Z`
  const endDateTime = `${end}T23:59:59.999Z`

  const endpoint = `/api/admin/stats?start=${encodeURIComponent(startDateTime)}&end=${encodeURIComponent(endDateTime)}&groupBy=${encodeURIComponent(groupBy)}&includeAdmins=${includeAdmins}`

  const { data, isLoading } = useApi<StatsResponse>(
    `admin-stats-${start}-${end}-${groupBy}-${includeAdmins}`,
    endpoint,
    'GET'
  )

  const groupedCounts = Array.isArray(data?.groups) ? data.groups : []
  const totalVisitors = data?.total?.visitors ?? []
  const programmeNames = data?.programmeNames ?? {}

  const hasHiddenFilters = filters.organisations.length > 0 || filters.phase1.length > 0 || filters.phase2.length > 0

  const exportCsv = () => {
    const headers = [
      t('v2:admin.stats.csv.period'),
      t('v2:admin.stats.csv.faculty'),
      t('v2:admin.stats.csv.phase1'),
      t('v2:admin.stats.csv.phase2'),
      t('v2:admin.stats.csv.count'),
    ]

    const csv = statsCsv(groupedCounts, filters, programmeNames, headers, t('v2:admin.stats.programmes.unknown'))

    downloadCsv(`stats-${start}-${end}-${groupBy}.csv`, csv)
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <AdminNavbar isSuperuser={user.isSuperuser === true} />
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h4">{t('v2:admin.stats.pageTitle')}</Typography>
        <BlackOutlinedButton
          startIcon={<DownloadIcon />}
          disabled={isLoading || groupedCounts.length === 0}
          onClick={exportCsv}
        >
          {t('v2:admin.stats.exportCsv')}
        </BlackOutlinedButton>
      </Stack>

      <StatsFiltersControls
        start={start}
        end={end}
        groupBy={groupBy}
        includeAdmins={includeAdmins}
        onStartChange={setStart}
        onEndChange={setEnd}
        onGroupByChange={setGroupBy}
        onIncludeAdminsChange={setIncludeAdmins}
        onReset={() => {
          setGroupBy('day')
          setStart(getDefaultStart())
          setEnd(getDefaultEnd())
        }}
      />

      <OrganisationFilterControls
        groupKeys={organisationGroupKeys(totalVisitors)}
        hiddenOrganisations={filters.organisations}
        hasHiddenFilters={hasHiddenFilters}
        onHideAllOrganisations={() =>
          setFilters(previous => ({ ...previous, organisations: organisationGroupKeys(totalVisitors) }))
        }
        onShowAll={() => setFilters(emptyStatsFilters)}
      />

      <VisitsBarChart
        rows={groupedCounts}
        filters={filters}
        isLoading={isLoading}
        onToggleOrganisation={toggleOrganisation}
      />

      <Divider sx={{ my: 4 }} />

      <UniqueUsersSection
        visitors={totalVisitors}
        programmeNames={programmeNames}
        filters={filters}
        isLoading={isLoading}
        onToggleOrganisation={toggleOrganisation}
        onToggleProgramme={toggleProgramme}
      />

      <Divider sx={{ my: 4 }} />

      <ConversionRate rows={groupedCounts} total={data?.total} filters={filters} isLoading={isLoading} />

      <Divider sx={{ my: 4 }} />

      <FilterUsagePanel
        startDateTime={startDateTime}
        endDateTime={endDateTime}
        groupBy={groupBy}
        includeAdmins={includeAdmins}
      />
    </Box>
  )
}

export default StatsPage

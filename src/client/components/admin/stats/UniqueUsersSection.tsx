import { Box, Divider, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import type { StatsFilters, StatsPhase, StatsResponse, StatsVisitorGroup } from './organisationGroups.ts'
import ProgrammePie from './ProgrammePie.tsx'
import UniqueUsersPie from './UniqueUsersPie.tsx'

type UniqueUsersSectionProps = {
  visitors: StatsVisitorGroup[]
  programmeNames: StatsResponse['programmeNames']
  filters: StatsFilters
  isLoading: boolean
  onToggleOrganisation: (groupKey: string) => void
  onToggleProgramme: (phase: StatsPhase, programmeKey: string) => void
}

const UniqueUsersSection = ({
  visitors,
  programmeNames,
  filters,
  isLoading,
  onToggleOrganisation,
  onToggleProgramme,
}: UniqueUsersSectionProps) => {
  const { t } = useTranslation()

  return (
    <>
      <Typography variant="h4" align="center" sx={{ mb: 2 }}>
        {t('v2:admin.stats.uniqueUsers')}
      </Typography>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={4}
        divider={<Divider orientation="vertical" flexItem />}
        alignItems="stretch"
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <UniqueUsersPie
            visitors={visitors}
            filters={filters}
            isLoading={isLoading}
            onToggleOrganisation={onToggleOrganisation}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <ProgrammePie
            visitors={visitors}
            programmeNames={programmeNames}
            filters={filters}
            isLoading={isLoading}
            onToggleProgramme={onToggleProgramme}
          />
        </Box>
      </Stack>
    </>
  )
}

export default UniqueUsersSection

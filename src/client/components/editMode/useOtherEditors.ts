import { useQuery } from '@tanstack/react-query'

import { touchFilterEditSession } from '../admin/filterVersions/filterSnapshotApi'

const HEARTBEAT_INTERVAL_MS = 60 * 1000

const useOtherEditors = (versionId: number | null) => {
  const { data } = useQuery({
    queryKey: ['filter-edit-heartbeat', versionId],
    queryFn: () => touchFilterEditSession(versionId as number),
    enabled: versionId !== null,
    refetchInterval: HEARTBEAT_INTERVAL_MS,
    refetchIntervalInBackground: true,
  })

  return data?.otherEditors ?? 0
}

export default useOtherEditors

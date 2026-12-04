import { useEffect, useRef } from 'react'

import type { FilterSelection } from '../../../common/validators'
import { apiFetch } from '../../util/useApi'
import { filterConfigMap, type FilterStateType, isFilterStateAnswered } from './filterState'

export const selectionsOf = (filterState: FilterStateType): FilterSelection[] =>
  Array.from(filterConfigMap(filterState)).flatMap(([filterId, { state }]) => {
    const optionIds = Array.isArray(state) ? state : [state]
    return optionIds.filter(isFilterStateAnswered).map(optionId => ({ filterId, optionId }))
  })

const useFilterUsageReporting = (filterState: FilterStateType) => {
  const reported = useRef(new Set<string>())

  useEffect(() => {
    const keyOf = (selection: FilterSelection) => `${selection.filterId}|${selection.optionId}`
    const unreported = selectionsOf(filterState).filter(selection => !reported.current.has(keyOf(selection)))

    if (unreported.length === 0) {
      return
    }

    unreported.forEach(selection => reported.current.add(keyOf(selection)))
    void apiFetch('/api/stats/filter-usage', 'POST', { selections: unreported })
  }, [filterState])
}

export default useFilterUsageReporting

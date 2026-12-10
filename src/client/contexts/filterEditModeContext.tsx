import type { ReactNode } from 'react'
import { createContext, useContext, useMemo, useState } from 'react'

import type { VariantQuery } from '../../common/conditionMatching'
import type { FilterVariant, FilterWordingField, LocalizedText } from '../../common/types'
import { releaseFilterEditSession } from '../components/admin/filterVersions/filterSnapshotApi'
import {
  readEditingFilterVersionId,
  storeEditingFilterVersionId,
  storeVariantPickPending,
} from '../components/admin/filterVersions/filterVersionState'
import { clearPendingEdits, readPendingVersion } from '../components/admin/filterVersions/pendingFilterEdits'

export type EditTarget = {
  filterId: string
  field: FilterWordingField
  optionId: string | null
  variantName: string
  isFallbackVariant: boolean
  variantQuery: VariantQuery
  filterVariants: FilterVariant[]
  current: LocalizedText
  filterText: LocalizedText | null
  anchor: HTMLElement
}

type FilterEditModeValue = {
  editingVersionId: number | null
  isEditMode: boolean
  isSuperuser: boolean
  target: EditTarget | null
  isStagedNoticeOpen: boolean
  openTarget: (target: EditTarget) => void
  closeTarget: () => void
  notifyStaged: () => void
  clearStaged: () => void
  exitEditMode: () => void
  leaveRequest: (() => void) | null
  requestLeave: (go: () => void) => void
  cancelLeave: () => void
}

const FilterEditModeContext = createContext<FilterEditModeValue>({
  editingVersionId: null,
  isEditMode: false,
  isSuperuser: false,
  target: null,
  isStagedNoticeOpen: false,
  openTarget: () => {},
  closeTarget: () => {},
  notifyStaged: () => {},
  clearStaged: () => {},
  exitEditMode: () => {},
  leaveRequest: null,
  requestLeave: go => go(),
  cancelLeave: () => {},
})

export const useFilterEditMode = () => useContext(FilterEditModeContext)

export const FilterEditModeProvider = ({
  isAdmin,
  isSuperuser,
  children,
}: {
  isAdmin: boolean
  isSuperuser: boolean
  children: ReactNode
}) => {
  const [editingVersionId, setEditingVersionId] = useState<number | null>(() =>
    isAdmin ? readEditingFilterVersionId() : null
  )
  const [target, setTarget] = useState<EditTarget | null>(null)
  const [isStagedNoticeOpen, setIsStagedNoticeOpen] = useState(false)
  const [leaveRequest, setLeaveRequest] = useState<(() => void) | null>(null)
  const isEditMode = isAdmin && editingVersionId !== null

  const value = useMemo<FilterEditModeValue>(
    () => ({
      editingVersionId: isAdmin ? editingVersionId : null,
      isEditMode,
      leaveRequest,
      requestLeave: go => {
        if (!isEditMode || readPendingVersion() === null) {
          go()
          return
        }
        setLeaveRequest(() => go)
      },
      cancelLeave: () => setLeaveRequest(null),
      isSuperuser: isAdmin && isSuperuser,
      target,
      isStagedNoticeOpen,
      openTarget: setTarget,
      closeTarget: () => setTarget(null),
      notifyStaged: () => setIsStagedNoticeOpen(true),
      clearStaged: () => setIsStagedNoticeOpen(false),
      exitEditMode: () => {
        if (editingVersionId !== null) {
          void releaseFilterEditSession(editingVersionId)
        }
        storeEditingFilterVersionId(null)
        clearPendingEdits()
        storeVariantPickPending(false)
        setEditingVersionId(null)
        setTarget(null)
      },
    }),
    [isAdmin, isSuperuser, editingVersionId, isEditMode, target, isStagedNoticeOpen, leaveRequest]
  )

  return <FilterEditModeContext.Provider value={value}>{children}</FilterEditModeContext.Provider>
}

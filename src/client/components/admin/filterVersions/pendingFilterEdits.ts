import type { FilterMutations } from '../../../../common/types.ts'

const PENDING_EDITS_KEY = 'apparaatti-filter-pending-edits'
const CHANGE_EVENT = 'apparaatti-filter-pending-edits-changed'

type PendingEdits = { versionId: number; batches: FilterMutations[] }

const NO_BATCHES: FilterMutations[] = []

let cachedRaw: string | null = null
let cachedEdits: PendingEdits | null = null

const readStored = (): PendingEdits | null => {
  try {
    const raw = window.localStorage.getItem(PENDING_EDITS_KEY)
    if (raw === cachedRaw) return cachedEdits

    cachedRaw = raw
    cachedEdits = raw ? (JSON.parse(raw) as PendingEdits) : null
    return cachedEdits
  } catch {
    return null
  }
}

export const readPendingEdits = (versionId: number): FilterMutations[] => {
  const stored = readStored()
  return stored?.versionId === versionId ? stored.batches : NO_BATCHES
}

export const readPendingVersion = (): number | null => {
  const stored = readStored()
  return stored && stored.batches.length > 0 ? stored.versionId : null
}

export const writePendingEdits = (versionId: number, batches: FilterMutations[]) => {
  try {
    if (batches.length === 0) window.localStorage.removeItem(PENDING_EDITS_KEY)
    else window.localStorage.setItem(PENDING_EDITS_KEY, JSON.stringify({ versionId, batches }))
  } catch {
    return
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export const clearPendingEdits = () => {
  try {
    window.localStorage.removeItem(PENDING_EDITS_KEY)
  } catch {
    return
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export const subscribePendingEdits = (callback: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PENDING_EDITS_KEY || event.key === null) callback()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, callback)
  }
}

import type { FilterSnapshotPayload } from '../../../../common/types.ts'

const EDITING_VERSION_KEY = 'apparaatti-filter-wording-version'
const PENDING_VARIANT_PICK_KEY = 'apparaatti-filter-wording-pick-variant'
const EDITING_BASELINE_KEY = 'apparaatti-filter-wording-baseline'

type EditingBaseline = { versionId: number; payload: FilterSnapshotPayload }

export const readEditingBaseline = (versionId: number): FilterSnapshotPayload | null => {
  try {
    const stored = window.localStorage.getItem(EDITING_BASELINE_KEY)
    if (!stored) return null

    const parsed = JSON.parse(stored) as EditingBaseline
    return parsed.versionId === versionId ? parsed.payload : null
  } catch {
    return null
  }
}

export const storeEditingBaseline = (baseline: EditingBaseline | null) => {
  try {
    if (baseline === null) window.localStorage.removeItem(EDITING_BASELINE_KEY)
    else window.localStorage.setItem(EDITING_BASELINE_KEY, JSON.stringify(baseline))
  } catch {
    return
  }
}

export const readEditingFilterVersionId = (): number | null => {
  try {
    const stored = window.localStorage.getItem(EDITING_VERSION_KEY)
    if (!stored) return null

    const parsed = Number(stored)
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null
  } catch {
    return null
  }
}

export const storeEditingFilterVersionId = (id: number | null) => {
  try {
    if (id === null) window.localStorage.removeItem(EDITING_VERSION_KEY)
    else window.localStorage.setItem(EDITING_VERSION_KEY, String(id))
  } catch {
    return
  }
}

export const readVariantPickPending = (): boolean => {
  try {
    return window.localStorage.getItem(PENDING_VARIANT_PICK_KEY) !== null
  } catch {
    return false
  }
}

export const storeVariantPickPending = (isPending: boolean) => {
  try {
    if (isPending) window.localStorage.setItem(PENDING_VARIANT_PICK_KEY, 'true')
    else window.localStorage.removeItem(PENDING_VARIANT_PICK_KEY)
  } catch {
    return
  }
}

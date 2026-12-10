import { diffFilterPayloads, mergeFilterMutations } from '../../../common/filterWordings'
import type {
  FilterMutations,
  FilterPayloadDiff,
  FilterSettingChange,
  FilterSettingsMutation,
  FilterSnapshotPayload,
  FilterTextChange,
  FilterWordingMutation,
} from '../../../common/types'
import type { StructureDiffRow } from '../admin/filterVersions/FilterStructureDiffLines'
import { undoSettingMutation } from './settingUndo'
import { undoTextMutation } from './wordingMutations'

type AnyOp = FilterWordingMutation | FilterSettingsMutation

export type VariantRename = { filterId: string; from: string; to: string }

export type PendingReview = {
  baseline: FilterSnapshotPayload
  staged: FilterSnapshotPayload
  diff: FilterPayloadDiff
  renames: VariantRename[]
  orderChanged: boolean
  count: number
}

const flatOps = (batches: FilterMutations[]): AnyOp[] =>
  batches.flatMap(batch => [...batch.wordings, ...batch.settings])

const rewrite = (batches: FilterMutations[], replace: (op: AnyOp) => AnyOp | null): FilterMutations[] => {
  const keep = <T extends AnyOp>(ops: T[]): T[] =>
    ops.flatMap(op => {
      const replaced = replace(op)
      return replaced ? [replaced as T] : []
    })
  const next = batches.map(batch => ({ wordings: keep(batch.wordings), settings: keep(batch.settings) }))
  return next.filter(batch => batch.wordings.length + batch.settings.length > 0)
}

const dropOps = (batches: FilterMutations[], dropped: Set<AnyOp>) =>
  rewrite(batches, op => (dropped.has(op) ? null : op))

const targetsVariant = (op: AnyOp, filterId: string, variantName: string) =>
  'variantName' in op && op.filterId === filterId && op.variantName === variantName

const hasVariant = (payload: FilterSnapshotPayload, filterId: string, variantName: string) => {
  const config = payload.filters.find(candidate => candidate.id === filterId)
  return Boolean(config?.variants.some(variant => variant.name === variantName))
}

const findRenames = (saved: FilterSnapshotPayload, staged: FilterSnapshotPayload, batches: FilterMutations[]) => {
  const origins = new Map<string, VariantRename>()
  for (const op of flatOps(batches)) {
    if (op.op !== 'renameVariant') {
      continue
    }
    const previous = origins.get(`${op.filterId}:${op.variantName}`)
    origins.delete(`${op.filterId}:${op.variantName}`)
    origins.set(`${op.filterId}:${op.newName}`, {
      filterId: op.filterId,
      from: previous?.from ?? op.variantName,
      to: op.newName,
    })
  }
  const isRealRename = (rename: VariantRename) => {
    if (rename.from === rename.to) return false
    if (!hasVariant(saved, rename.filterId, rename.from)) return false
    return hasVariant(staged, rename.filterId, rename.to)
  }
  return [...origins.values()].filter(isRealRename)
}

const countRows = (diff: FilterPayloadDiff, renames: VariantRename[], orderChanged: boolean) => {
  const structure =
    diff.addedVariants.length + diff.removedVariants.length + diff.addedOptions.length + diff.removedOptions.length
  const fields = diff.changedTexts.length + diff.changedSettings.length
  return structure + fields + renames.length + (orderChanged ? 1 : 0)
}

export const reviewPending = (saved: FilterSnapshotPayload, batches: FilterMutations[]): PendingReview => {
  const staged = batches.reduce(mergeFilterMutations, saved)
  const renames = findRenames(saved, staged, batches)
  const renameOps: FilterSettingsMutation[] = renames.map(rename => ({
    op: 'renameVariant',
    filterId: rename.filterId,
    variantName: rename.from,
    newName: rename.to,
  }))
  const baseline = mergeFilterMutations(saved, { wordings: [], settings: renameOps })
  const fullDiff = diffFilterPayloads(baseline, staged)
  const orderChanged = fullDiff.changedSettings.some(change => change.field === 'displayOrder')
  const diff = {
    ...fullDiff,
    changedSettings: fullDiff.changedSettings.filter(change => change.field !== 'displayOrder'),
  }
  const review = { baseline, staged, diff, renames, orderChanged, count: countRows(diff, renames, orderChanged) }
  return review
}

export const settlePending = (saved: FilterSnapshotPayload, batches: FilterMutations[]): FilterMutations[] =>
  reviewPending(saved, batches).count === 0 ? [] : batches

export const dropText = (batches: FilterMutations[], change: FilterTextChange): FilterMutations[] => {
  const mutation = undoTextMutation(change)
  return mutation ? [...batches, { wordings: [mutation], settings: [] }] : batches
}

export const dropSetting = (
  batches: FilterMutations[],
  review: PendingReview,
  change: FilterSettingChange
): FilterMutations[] => {
  const mutation = undoSettingMutation(change, review.baseline, review.staged)
  return mutation ? [...batches, { wordings: [], settings: [mutation] }] : batches
}

const earlierNames = (ops: AnyOp[], filterId: string, finalName: string): Set<string> => {
  const names = new Set([finalName])
  for (const op of [...ops].reverse()) {
    if (op.op === 'renameVariant' && op.filterId === filterId && names.has(op.newName)) {
      names.add(op.variantName)
    }
  }
  return names
}

export const dropAddedVariant = (batches: FilterMutations[], filterId: string, variantName: string) => {
  const dropped = new Set<AnyOp>()
  let name = variantName
  for (const op of flatOps(batches).reverse()) {
    if (op.op === 'renameVariant' && op.filterId === filterId && op.newName === name) {
      dropped.add(op)
      name = op.variantName
    } else if (op.op !== 'renameVariant' && targetsVariant(op, filterId, name)) {
      dropped.add(op)
      if (op.op === 'createVariant') {
        break
      }
    }
  }
  return dropOps(batches, dropped)
}

export const dropAddedOption = (
  batches: FilterMutations[],
  filterId: string,
  variantName: string,
  optionId: string
) => {
  const dropped = new Set<AnyOp>()
  let name = variantName
  for (const op of flatOps(batches).reverse()) {
    if (op.op === 'renameVariant' && op.filterId === filterId && op.newName === name) {
      name = op.variantName
    } else if ('optionId' in op && op.optionId === optionId && targetsVariant(op, filterId, name)) {
      dropped.add(op)
      if (op.op === 'addOption') {
        break
      }
    }
  }
  return dropOps(batches, dropped)
}

export const dropRemovedVariant = (batches: FilterMutations[], filterId: string, variantName: string) => {
  const names = new Set([variantName])
  const dropped = new Set<AnyOp>()
  for (const op of flatOps(batches)) {
    if (op.op === 'renameVariant' && op.filterId === filterId && names.has(op.variantName)) {
      names.add(op.newName)
    }
    if (op.op === 'deleteVariant' && op.filterId === filterId && names.has(op.variantName)) {
      dropped.add(op)
    }
  }
  return dropOps(batches, dropped)
}

export const dropRemovedOption = (
  batches: FilterMutations[],
  filterId: string,
  variantName: string,
  optionId: string
) => {
  const names = earlierNames(flatOps(batches), filterId, variantName)
  const isRemoval = (op: AnyOp) =>
    op.op === 'deleteOption' && op.filterId === filterId && op.optionId === optionId && names.has(op.variantName)
  return rewrite(batches, op => (isRemoval(op) ? null : op))
}

export const dropRename = (batches: FilterMutations[], rename: VariantRename) => {
  const names = earlierNames(flatOps(batches), rename.filterId, rename.to)
  names.delete(rename.from)
  const retarget = (op: AnyOp): AnyOp | null => {
    if (op.op === 'renameVariant' && op.filterId === rename.filterId && names.has(op.newName)) {
      return null
    }
    if (op.op === 'createVariant' && op.filterId === rename.filterId && names.has(op.fromVariantName)) {
      return { ...op, fromVariantName: rename.from }
    }
    if ('variantName' in op && op.filterId === rename.filterId && names.has(op.variantName)) {
      return { ...op, variantName: rename.from }
    }
    return op
  }
  return rewrite(batches, retarget)
}

export const dropStructureRow = (batches: FilterMutations[], row: StructureDiffRow): FilterMutations[] => {
  if (row.kind === 'addedVariant') return dropAddedVariant(batches, row.filterId, row.variantName)
  if (row.kind === 'removedVariant') return dropRemovedVariant(batches, row.filterId, row.variantName)
  if (row.optionId === null) return batches
  if (row.kind === 'addedOption') return dropAddedOption(batches, row.filterId, row.variantName, row.optionId)
  return dropRemovedOption(batches, row.filterId, row.variantName, row.optionId)
}

export const dropOrder = (batches: FilterMutations[]) => rewrite(batches, op => (op.op === 'filterOrder' ? null : op))

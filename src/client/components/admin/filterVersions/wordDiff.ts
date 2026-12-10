export type WordDiffPart = { text: string; kind: 'same' | 'removed' | 'added' }

export const diffWords = (before: string, after: string): WordDiffPart[] => {
  const from = before.split(/(\s+)/).filter(Boolean)
  const to = after.split(/(\s+)/).filter(Boolean)
  const table = Array.from({ length: from.length + 1 }, () => new Array<number>(to.length + 1).fill(0))

  for (let i = from.length - 1; i >= 0; i--) {
    for (let j = to.length - 1; j >= 0; j--) {
      table[i][j] = from[i] === to[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }

  const parts: WordDiffPart[] = []
  let i = 0
  let j = 0
  while (i < from.length || j < to.length) {
    if (i < from.length && j < to.length && from[i] === to[j]) {
      parts.push({ text: from[i], kind: 'same' })
      i++
      j++
    } else if (j < to.length && (i === from.length || table[i][j + 1] >= table[i + 1][j])) {
      parts.push({ text: to[j], kind: 'added' })
      j++
    } else {
      parts.push({ text: from[i], kind: 'removed' })
      i++
    }
  }
  return parts
}

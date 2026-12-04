export type TreemapItem = { key: string; value: number }

export type TreemapRect = { key: string; x: number; y: number; width: number; height: number }

export const squarify = (items: TreemapItem[], width: number, height: number) => {
  const positive = items.filter(item => item.value > 0).sort((a, b) => b.value - a.value)
  const total = positive.reduce((sum, item) => sum + item.value, 0)
  const rects: TreemapRect[] = []
  if (total === 0) {
    return rects
  }
  const scale = (width * height) / total
  let free = { x: 0, y: 0, width, height }
  let row: TreemapItem[] = []

  const worstRatio = (candidate: TreemapItem[]) => {
    const side = Math.min(free.width, free.height)
    const areas = candidate.map(item => item.value * scale)
    const sum = areas.reduce((acc, area) => acc + area, 0)
    const ratios = areas.map(area => Math.max((side * side * area) / (sum * sum), (sum * sum) / (side * side * area)))
    return Math.max(...ratios)
  }

  const placeRow = () => {
    const sum = row.reduce((acc, item) => acc + item.value * scale, 0)
    const vertical = free.width >= free.height
    const thickness = vertical ? sum / free.height : sum / free.width
    let offset = vertical ? free.y : free.x
    for (const item of row) {
      const length = (item.value * scale) / thickness
      rects.push(
        vertical
          ? { key: item.key, x: free.x, y: offset, width: thickness, height: length }
          : { key: item.key, x: offset, y: free.y, width: length, height: thickness }
      )
      offset += length
    }
    free = vertical
      ? { x: free.x + thickness, y: free.y, width: free.width - thickness, height: free.height }
      : { x: free.x, y: free.y + thickness, width: free.width, height: free.height - thickness }
    row = []
  }

  for (const item of positive) {
    if (row.length > 0 && worstRatio([...row, item]) > worstRatio(row)) {
      placeRow()
    }
    row.push(item)
  }
  placeRow()
  return rects
}

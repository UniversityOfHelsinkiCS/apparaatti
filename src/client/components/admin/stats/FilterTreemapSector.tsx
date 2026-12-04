import { Box, Typography } from '@mui/material'
import type { SxProps } from '@mui/material/styles'
import { memo } from 'react'

import type { FilterConfig } from '../../../../common/types.ts'
import { hy } from '../../common/hy/hyTokens.ts'
import { filterNameOf, type FilterUsageTotal, optionNameOf } from './filterUsageData.ts'
import { squarify, type TreemapRect } from './treemapLayout.ts'

export const MAP_WIDTH = 1000
export const MAP_HEIGHT = 600

export type TileOf = (filterId: string, optionId: string, users: number) => { caption: string; sx: SxProps }

const percentBox = (rect: TreemapRect, width: number, height: number) => {
  const box = {
    position: 'absolute' as const,
    left: `${(rect.x / width) * 100}%`,
    top: `${(rect.y / height) * 100}%`,
    width: `${(rect.width / width) * 100}%`,
    height: `${(rect.height / height) * 100}%`,
  }
  return box
}

type TreemapTileProps = { rect: TreemapRect; width: number; height: number; name: string; caption: string; sx: SxProps }

const TreemapTile = memo(function TreemapTile({ rect, width, height, name, caption, sx }: TreemapTileProps) {
  return (
    <Box
      title={`${name} ${caption}`}
      sx={{
        ...percentBox(rect, width, height),
        border: `1px solid ${hy.bgColor.white}`,
        overflow: 'hidden',
        p: 0.5,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        ...sx,
      }}
    >
      <Typography variant="body2" noWrap sx={{ fontWeight: 'bold', maxWidth: '100%' }}>
        {name}
      </Typography>
      <Typography variant="body2" noWrap sx={{ maxWidth: '100%' }}>
        {caption}
      </Typography>
    </Box>
  )
})

type FilterTreemapSectorProps = { rect: TreemapRect; config: FilterConfig; usage: FilterUsageTotal; tileOf: TileOf }

const FilterTreemapSector = ({ rect, config, usage, tileOf }: FilterTreemapSectorProps) => {
  const items = usage.options.map(option => ({ key: option.optionId, value: option.users }))
  const tiles = squarify(items, rect.width, rect.height)

  return (
    <Box
      sx={{
        ...percentBox(rect, MAP_WIDTH, MAP_HEIGHT),
        display: 'flex',
        flexDirection: 'column',
        border: `2px solid ${hy.bgColor.white}`,
        backgroundColor: hy.bgColor.neutral,
      }}
    >
      <Typography variant="caption" noWrap sx={{ px: 0.5, fontWeight: 'bold' }}>
        {filterNameOf(config)}
      </Typography>
      <Box sx={{ position: 'relative', flex: 1 }}>
        {tiles.map(tile => {
          const users = usage.options.find(option => option.optionId === tile.key)?.users ?? 0
          const { caption, sx } = tileOf(config.id, tile.key, users)
          const element = (
            <TreemapTile
              key={tile.key}
              rect={tile}
              width={rect.width}
              height={rect.height}
              name={optionNameOf(config, tile.key)}
              caption={caption}
              sx={sx}
            />
          )
          return element
        })}
      </Box>
    </Box>
  )
}

export default FilterTreemapSector

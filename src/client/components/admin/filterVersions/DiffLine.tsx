import { Box, Typography } from '@mui/material'

import { hy } from '../../common/hy/hyTokens.ts'
import { diffWords, type WordDiffPart } from './wordDiff.ts'

const LINE_STYLE = {
  '-': { color: hy.textColor.danger, backgroundColor: hy.bgColor.danger, highlight: hy.bgColor.dangerActive },
  '+': { color: hy.textColor.success, backgroundColor: hy.bgColor.success, highlight: hy.bgColor.successActive },
}

export const DIFF_ROW_SX = { py: 1, borderTop: 1, borderColor: 'divider' }

type DiffLineProps = { sign: '-' | '+'; label?: string; parts: WordDiffPart[] }

export const DiffLine = ({ sign, label, parts }: DiffLineProps) => {
  const style = LINE_STYLE[sign]

  return (
    <Typography
      variant="body2"
      component="div"
      data-testid={sign === '-' ? 'diff-removed' : 'diff-added'}
      sx={{
        px: 1,
        py: 0.25,
        fontFamily: 'monospace',
        whiteSpace: 'pre-wrap',
        color: style.color,
        backgroundColor: style.backgroundColor,
      }}
    >
      {sign} {label && <strong>{label}: </strong>}
      {parts.map((part, index) => (
        <Box
          component="span"
          key={index}
          sx={part.kind === 'same' ? undefined : { backgroundColor: style.highlight, fontWeight: 700 }}
        >
          {part.text}
        </Box>
      ))}
    </Typography>
  )
}

export const WordDiffLines = ({ label, before, after }: { label?: string; before: string; after: string }) => {
  const parts = diffWords(before, after)

  return (
    <>
      {before && <DiffLine sign="-" label={label} parts={parts.filter(part => part.kind !== 'added')} />}
      {after && <DiffLine sign="+" label={label} parts={parts.filter(part => part.kind !== 'removed')} />}
    </>
  )
}

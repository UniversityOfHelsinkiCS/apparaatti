import { Op } from 'sequelize'

import FilterEditSession from '../../db/models/filterEditSession.ts'
import FilterSnapshot from '../../db/models/filterSnapshot.ts'

const STALE_AFTER_MS = 5 * 60 * 1000

export async function countOtherEditors(snapshotId: number, userId: string): Promise<number> {
  const otherEditors = await FilterEditSession.count({
    where: { snapshotId, userId: { [Op.ne]: userId }, lastSeenAt: { [Op.gte]: new Date(Date.now() - STALE_AFTER_MS) } },
  })
  return otherEditors
}

export async function touchFilterEditSession(snapshotId: number, userId: string): Promise<number | null> {
  if (!(await FilterSnapshot.findByPk(snapshotId, { attributes: ['id'] }))) {
    return null
  }

  const now = new Date()
  await FilterEditSession.destroy({ where: { lastSeenAt: { [Op.lt]: new Date(now.getTime() - STALE_AFTER_MS) } } })

  const [session, created] = await FilterEditSession.findOrCreate({
    where: { snapshotId, userId },
    defaults: { snapshotId, userId, lastSeenAt: now },
  })
  if (!created) {
    await session.update({ lastSeenAt: now })
  }

  return await countOtherEditors(snapshotId, userId)
}

export async function removeFilterEditSession(snapshotId: number, userId: string) {
  await FilterEditSession.destroy({ where: { snapshotId, userId } })
}

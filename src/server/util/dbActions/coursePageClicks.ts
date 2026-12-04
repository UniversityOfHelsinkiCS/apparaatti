import { Op } from 'sequelize'

import CoursePageClicks from '../../db/models/coursePageClicks.ts'

export async function createCoursePageClickEntry(visitorHashHex: string, date: Date, courseId: string) {
  const startHour = new Date(date)
  startHour.setUTCHours(startHour.getUTCHours(), 0, 0, 0)

  const entry = { visitorHashHex, date: startHour, courseId }
  await CoursePageClicks.findOrCreate({ where: entry, defaults: entry })
}

export async function getCoursePageClicks(start: Date, end: Date) {
  const clicks = await CoursePageClicks.findAll({
    where: { date: { [Op.gte]: start, [Op.lt]: end } },
    raw: true,
  })

  return clicks
}

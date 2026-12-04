import { Op } from 'sequelize'

import CoursePageClicks from '../../db/models/coursePageClicks.ts'

export async function createCoursePageClickEntry(
  visitorHashHex: string,
  date: Date,
  courseId: string,
  isAdmin: boolean
) {
  const startHour = new Date(date)
  startHour.setUTCHours(startHour.getUTCHours(), 0, 0, 0)

  const entry = { visitorHashHex, date: startHour, courseId, isAdmin }
  await CoursePageClicks.findOrCreate({ where: entry, defaults: entry })
}

export async function getCoursePageClicks(start: Date, end: Date, includeAdmins: boolean) {
  const clicks = await CoursePageClicks.findAll({
    where: { date: { [Op.gte]: start, [Op.lt]: end }, ...(includeAdmins ? {} : { isAdmin: false }) },
    raw: true,
  })

  return clicks
}

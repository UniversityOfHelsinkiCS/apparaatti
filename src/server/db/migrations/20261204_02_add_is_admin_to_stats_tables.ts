import { DataTypes } from 'sequelize'

import type { Migration } from '../connection.ts'

export const up: Migration = async ({ context: queryInterface }) => {
  await queryInterface.addColumn('user_visits', 'is_admin', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })
  await queryInterface.addColumn('course_page_clicks', 'is_admin', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })
  await queryInterface.addColumn('filter_usages', 'is_admin', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })
}

export const down: Migration = async ({ context: queryInterface }) => {
  await queryInterface.removeColumn('user_visits', 'is_admin')
  await queryInterface.removeColumn('course_page_clicks', 'is_admin')
  await queryInterface.removeColumn('filter_usages', 'is_admin')
}

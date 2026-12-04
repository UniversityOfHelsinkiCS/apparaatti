import { DataTypes } from 'sequelize'

import type { Migration } from '../connection.ts'

export const up: Migration = async ({ context: queryInterface }) => {
  await queryInterface.createTable('course_page_clicks', {
    id: { type: DataTypes.INTEGER, allowNull: false, primaryKey: true, autoIncrement: true },
    visitor_hash_hex: { type: DataTypes.STRING, allowNull: false },
    date: { type: DataTypes.DATE, allowNull: false },
    course_id: { type: DataTypes.STRING, allowNull: false },
  })
}

export const down: Migration = async ({ context: queryInterface }) => {
  await queryInterface.dropTable('course_page_clicks')
}

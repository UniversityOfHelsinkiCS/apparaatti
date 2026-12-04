import { DataTypes } from 'sequelize'

import type { Migration } from '../connection.ts'

export const up: Migration = async ({ context: queryInterface }) => {
  await queryInterface.createTable('filter_usages', {
    id: { type: DataTypes.INTEGER, allowNull: false, primaryKey: true, autoIncrement: true },
    visitor_hash_hex: { type: DataTypes.STRING, allowNull: false },
    date: { type: DataTypes.DATE, allowNull: false },
    filter_id: { type: DataTypes.STRING, allowNull: false },
    option_id: { type: DataTypes.STRING, allowNull: false },
  })
}

export const down: Migration = async ({ context: queryInterface }) => {
  await queryInterface.dropTable('filter_usages')
}

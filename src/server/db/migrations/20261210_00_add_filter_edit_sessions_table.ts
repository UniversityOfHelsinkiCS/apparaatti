import { DataTypes } from 'sequelize'

import type { Migration } from '../connection.ts'

export const up: Migration = async ({ context: queryInterface }) => {
  await queryInterface.createTable('filter_edit_sessions', {
    id: { type: DataTypes.INTEGER, allowNull: false, primaryKey: true, autoIncrement: true },
    snapshot_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'filter_snapshots', key: 'id' },
      onDelete: 'CASCADE',
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    last_seen_at: { type: DataTypes.DATE, allowNull: false },
  })
  await queryInterface.addIndex('filter_edit_sessions', ['snapshot_id', 'user_id'], { unique: true })
}

export const down: Migration = async ({ context: queryInterface }) => {
  await queryInterface.dropTable('filter_edit_sessions')
}

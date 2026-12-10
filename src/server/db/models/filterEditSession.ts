import type { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

import { sequelize } from '../connection.ts'

class FilterEditSession extends Model<InferAttributes<FilterEditSession>, InferCreationAttributes<FilterEditSession>> {
  declare id: CreationOptional<number>
  declare snapshotId: number
  declare userId: string
  declare lastSeenAt: Date
}

FilterEditSession.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false, autoIncrement: true },
    snapshotId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.STRING, allowNull: false },
    lastSeenAt: { type: DataTypes.DATE, allowNull: false },
  },
  { sequelize, tableName: 'filter_edit_sessions', underscored: true, timestamps: false }
)

export default FilterEditSession

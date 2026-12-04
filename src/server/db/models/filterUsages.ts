import type { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

import { sequelize } from '../connection.ts'

class FilterUsages extends Model<InferAttributes<FilterUsages>, InferCreationAttributes<FilterUsages>> {
  declare id: CreationOptional<number>
  declare visitorHashHex: string
  declare date: Date
  declare filterId: string
  declare optionId: string
  declare isAdmin: CreationOptional<boolean>
}

FilterUsages.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false, autoIncrement: true },
    visitorHashHex: { type: DataTypes.STRING, allowNull: false },
    date: { type: DataTypes.DATE, allowNull: false },
    filterId: { type: DataTypes.STRING, allowNull: false },
    optionId: { type: DataTypes.STRING, allowNull: false },
    isAdmin: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { sequelize, underscored: true, timestamps: false }
)

export default FilterUsages

import type { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

import { sequelize } from '../connection.ts'

class CoursePageClicks extends Model<InferAttributes<CoursePageClicks>, InferCreationAttributes<CoursePageClicks>> {
  declare id: CreationOptional<number>
  declare visitorHashHex: string
  declare date: Date
  declare courseId: string
  declare isAdmin: CreationOptional<boolean>
}

CoursePageClicks.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false, autoIncrement: true },
    visitorHashHex: { type: DataTypes.STRING, allowNull: false },
    date: { type: DataTypes.DATE, allowNull: false },
    courseId: { type: DataTypes.STRING, allowNull: false },
    isAdmin: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { sequelize, underscored: true, timestamps: false }
)

export default CoursePageClicks

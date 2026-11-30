const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class TelegramSupport extends Model {}

  TelegramSupport.init(
    {
      label: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Support",
      },
      username: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      displayOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: "TelegramSupport",
      tableName: "telegram_supports",
    },
  );

  return TelegramSupport;
};

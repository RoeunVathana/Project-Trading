const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Inquiry extends Model {}

  Inquiry.init(
    {
      inquiryType: {
        type: DataTypes.STRING(32),
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(254),
        allowNull: false,
      },
      phone: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      machineSeries: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },
      organization: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING(24),
        allowNull: false,
        defaultValue: "new",
      },
    },
    {
      sequelize,
      modelName: "Inquiry",
      tableName: "inquiries",
    },
  );

  return Inquiry;
};

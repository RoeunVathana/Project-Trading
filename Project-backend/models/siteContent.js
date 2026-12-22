const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SiteContent extends Model {}
  SiteContent.init({
    scope: { type: DataTypes.STRING(500), allowNull: false },
    contentKey: { type: DataTypes.STRING(1000), allowNull: false },
    language: { type: DataTypes.STRING(8), allowNull: false, defaultValue: "all" },
    kind: { type: DataTypes.STRING(24), allowNull: false },
    value: { type: DataTypes.TEXT, allowNull: false },
  }, {
    sequelize,
    modelName: "SiteContent",
    tableName: "site_contents",
    indexes: [{ unique: true, fields: ["scope", "contentKey", "language"] }],
  });
  return SiteContent;
};

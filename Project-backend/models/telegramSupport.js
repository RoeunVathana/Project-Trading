// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the Telegram support model factory.
module.exports = (sequelize, DataTypes) => {
  // Store one support contact displayed on the public site.
  class TelegramSupport extends Model {}

  // Define support label, username, visibility, and ordering fields.
  TelegramSupport.init(
    {
      // Store the label shown beside the contact.
      label: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Support",
      },
      // Store the Telegram username without needing the full URL.
      username: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      // Hide a contact without deleting its configuration.
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      // Control contact order in the support list.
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

  // Return the initialized model.
  return TelegramSupport;
};

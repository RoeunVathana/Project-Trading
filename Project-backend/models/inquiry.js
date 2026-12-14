// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the inquiry model factory.
module.exports = (sequelize, DataTypes) => {
  // Inquiry stores messages submitted from the public contact forms.
  class Inquiry extends Model {}

  // Define inquiry content and workflow columns.
  Inquiry.init(
    {
      // Identify the type of request submitted by the visitor.
      inquiryType: {
        type: DataTypes.STRING(32),
        allowNull: false,
      },
      // Store the visitor's name.
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      // Store the visitor's reply email.
      email: {
        type: DataTypes.STRING(254),
        allowNull: false,
      },
      // Store an optional phone number.
      phone: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      // Store the requested machine series when supplied.
      machineSeries: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },
      // Store the visitor's organization.
      organization: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },
      // Store the inquiry message.
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      // Track the staff workflow status.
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

  // Return the initialized model.
  return Inquiry;
};

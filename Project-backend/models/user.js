// Enable strict JavaScript behavior in this model file.
'use strict';

// Hash passwords before they are persisted.
const bcrypt = require('bcryptjs');
// Import Sequelize's base model class.
const { Model } = require('sequelize');
const { validatePassword } = require('../utils/passwordPolicy');

// Keep password hashing cost and accepted roles in one place.
const PASSWORD_SALT_ROUNDS = 12;
const USER_ROLES = ['admin', 'staff'];

// Export the user model factory.
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    // User records currently have no Sequelize relationships.
    static associate(_models) {}

    // Remove the password hash whenever a user is serialized.
    toJSON() {
      const values = { ...this.get() };
      delete values.password;
      return values;
    }
  }

  // Define account, authorization, and credential fields.
  User.init(
    {
      // Store the normalized login/display name.
      username: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: 'users_username_unique',
      },
      // Store the normalized email used for login and contact.
      email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: 'users_email_unique',
        validate: { isEmail: true },
      },
      // Store the optional public profile image URL.
      profileImage: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      // Store the account role used by authorization checks.
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'staff',
        validate: { isIn: [USER_ROLES] },
      },
      // Store resource-level permissions for staff accounts.
      permissions: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },
      // Store only the bcrypt hash, never a plain password.
      password: {
        type: DataTypes.STRING(60),
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'Users',
      hooks: {
        // Hash the password only when it was changed.
        beforeSave: async (user) => {
          if (user.changed('password')) {
            const passwordError = validatePassword(user.password, {
              username: user.username,
              email: user.email,
            });
            if (passwordError) throw new Error(passwordError);
            user.password = await bcrypt.hash(user.password, PASSWORD_SALT_ROUNDS);
          }
        },
      },
    },
  );

  // Return the initialized model.
  return User;
};

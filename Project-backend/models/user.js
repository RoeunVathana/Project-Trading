'use strict';

const bcrypt = require('bcryptjs');
const { Model } = require('sequelize');
const { validatePassword } = require('../utils/passwordPolicy');

const PASSWORD_SALT_ROUNDS = 12;
const USER_ROLES = ['admin', 'staff'];

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(_models) {}

    toJSON() {
      const values = { ...this.get() };
      delete values.password;
      return values;
    }
  }

  User.init(
    {
      username: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: 'users_username_unique',
      },
      email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: 'users_email_unique',
        validate: { isEmail: true },
      },
      profileImage: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'staff',
        validate: { isIn: [USER_ROLES] },
      },
      permissions: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },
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

  return User;
};

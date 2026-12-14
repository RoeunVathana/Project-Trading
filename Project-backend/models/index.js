// Enable strict JavaScript behavior in this generated Sequelize loader.
'use strict';

// Import file-system and path helpers for automatic model loading.
const fs = require('fs');
const path = require('path');
// Import Sequelize itself and the current process environment.
const Sequelize = require('sequelize');
const process = require('process');
// Store the current model filename so it is not loaded twice.
const basename = path.basename(__filename);
// Choose the configured environment, defaulting to development.
const env = process.env.NODE_ENV || 'development';
// Read the matching database configuration.
const config = require(__dirname + '/../config/config.js')[env];
// Store all loaded models in one export object.
const db = {};

// This variable will hold the Sequelize database connection.
let sequelize;
// Use DATABASE_URL when the configuration requests it.
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  // Otherwise connect using database name, username, password, and config fields.
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

// Find every JavaScript model file in this directory.
fs
  .readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  // Load each model factory and register it by model name.
  .forEach(file => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

// Connect models to their relationships after all models are loaded.
Object.keys(db).forEach(modelName => {
  // Some models define an associate method; others have no relationships.
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// Export the active Sequelize connection.
db.sequelize = sequelize;
// Export the Sequelize library for migrations and data types.
db.Sequelize = Sequelize;

// Make models and connection available to controllers.
module.exports = db;

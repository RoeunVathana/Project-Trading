// Replace legacy Telegram URLs with normalized usernames.
"use strict";

// usernameFromUrl contains a reusable backend process for this feature.
const usernameFromUrl = (value) => {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^https:\/\/(?:www\.)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]{5,32})/i);
  return match?.[1] || null;
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable("telegram_supports");
    if (!columns.username) {
      await queryInterface.addColumn("telegram_supports", "username", {
        allowNull: false,
        type: Sequelize.STRING(100),
        defaultValue: "support",
      });
    }

    if (columns.url) {
      const table = queryInterface.queryGenerator.quoteTable("telegram_supports");
      const id = queryInterface.queryGenerator.quoteIdentifier("id");
      const url = queryInterface.queryGenerator.quoteIdentifier("url");
      const [records] = await queryInterface.sequelize.query(
        `SELECT ${id}, ${url} FROM ${table}`,
      );
      for (const record of records) {
        const username = usernameFromUrl(record.url);
        if (username) {
          await queryInterface.bulkUpdate(
            "telegram_supports",
            { username },
            { id: record.id },
          );
        }
      }
      await queryInterface.removeColumn("telegram_supports", "url");
    }
  },

  async down(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable("telegram_supports");
    if (!columns.url) {
      await queryInterface.addColumn("telegram_supports", "url", {
        allowNull: false,
        type: Sequelize.STRING(500),
        defaultValue: "https://t.me/support",
      });
    }

    if (columns.username) {
      const table = queryInterface.queryGenerator.quoteTable("telegram_supports");
      const id = queryInterface.queryGenerator.quoteIdentifier("id");
      const username = queryInterface.queryGenerator.quoteIdentifier("username");
      const [records] = await queryInterface.sequelize.query(
        `SELECT ${id}, ${username} FROM ${table}`,
      );
      for (const record of records) {
        await queryInterface.bulkUpdate(
          "telegram_supports",
          { url: `https://t.me/${record.username}` },
          { id: record.id },
        );
      }
      await queryInterface.removeColumn("telegram_supports", "username");
    }
  },
};

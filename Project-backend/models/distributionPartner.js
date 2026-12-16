// Import Sequelize's base model class for the province project-detail record.
const { Model } = require("sequelize");

// Export a factory so the model loader can initialize this table connection.
module.exports = (sequelize, DataTypes) => {
  // Represent one distribution partner/project shown on a province detail page.
  class DistributionPartner extends Model {}

  // Define the fields shared by the province list and project-detail screens.
  DistributionPartner.init(
    {
      // Store the partner number displayed in the project header and cards.
      partnerCode: {
        type: DataTypes.STRING(40),
        allowNull: false,
        field: "partner_code",
      },
      // Store the route-safe province identifier used by frontend links.
      provinceSlug: {
        type: DataTypes.STRING(120),
        allowNull: false,
        field: "province_slug",
      },
      // Store the readable province name for API responses and admin tables.
      provinceName: {
        type: DataTypes.STRING(160),
        allowNull: false,
        field: "province_name",
      },
      // Store the partner/project title shown in the detail hero.
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      // Store the province-specific project classification.
      projectType: {
        type: DataTypes.STRING(180),
        allowNull: false,
        field: "project_type",
      },
      // Store the longer project focus used by province hero content.
      projectFocus: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "project_focus",
      },
      // Store the workflow status used by list filters and status badges.
      status: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "active",
      },
      // Store the human-readable status label shown to visitors.
      statusLabel: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: "status_label",
      },
      // Store the responsible sales representative name/code.
      representative: {
        type: DataTypes.STRING(160),
        allowNull: false,
      },
      representativeCode: {
        type: DataTypes.STRING(80),
        allowNull: true,
        field: "representative_code",
      },
      // Store the address rendered above the location map.
      address: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
      // Store installation date when the project has been recorded on site.
      dateInstalled: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "date_installed",
      },
      // Store optional coordinates for an exact map marker.
      latitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      longitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      // Store a direct Google Maps or other map URL when one is available.
      mapUrl: {
        type: DataTypes.STRING(1000),
        allowNull: true,
        field: "map_url",
      },
      // Store the primary image used by the project-detail gallery.
      mainImage: {
        type: DataTypes.STRING(1000),
        allowNull: true,
        field: "main_image",
      },
      // Store additional gallery URLs in display order.
      galleryImages: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
        field: "gallery_images",
      },
      // Store optional notes shown in a future project overview section.
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // Control public visibility without deleting the project record.
      isPublished: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: "is_published",
      },
      // Control ordering in province lists and admin tables.
      displayOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "display_order",
      },
    },
    {
      sequelize,
      modelName: "DistributionPartner",
      tableName: "distribution_partners",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  );

  // Return the initialized project-detail model.
  return DistributionPartner;
};

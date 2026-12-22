// Seed Huawei categories and products from structured arrays.
"use strict";

// Keep all seeded catalog records inside the Huawei schema.
const SCHEMA = "huawei_catalog";
// Quote the schema and table names used by the raw SQL below.
const table = (name) => `"${SCHEMA}"."${name}"`;

const rootCategories = [
  ["Residential", "residential", 1],
  ["Commercial & Industrial", "commercial-industrial", 2],
  ["Utility Scale", "utility-scale", 3],
  ["Smart String Grid Forming ESS", "smart-string-grid-forming-ess", 4],
  ["Smart Microgrid", "smart-microgrid", 5],
];

const childCategories = [
  ["Smart Module Controller", "smart-module-controller", 1],
  ["Smart PV Controller", "smart-pv-controller", 2],
  ["Smart Energy Controller", "smart-energy-controller", 3],
  ["C&I Hybrid Cooling Grid Forming ESS", "c-and-i-hybrid-cooling-grid-forming-ess", 4],
  ["Smart String ESS", "smart-string-ess", 5],
  ["Smart Charger", "smart-charger", 6],
  ["Smart Guard", "smart-guard", 7],
  ["SmartAssistant", "smartassistant", 8],
  ["Accessories", "accessories", 9],
  ["Solar Inverter", "solar-inverter", 10],
  ["Management System", "management-system", 11],
  ["Digital Characteristic", "digital-characteristic", 12],
  ["Product Comparison", "product-comparison", 13],
  ["Product Configuration", "product-configuration", 14],
  ["Frequently Asked Questions", "frequently-asked-questions", 15],
];

const products = [
  {
    categorySlug: "smart-module-controller",
    modelCode: "SUN2000-600W-PA0",
    productName: "SUN2000-600W-PA0",
    slug: "sun2000-600w-pa0",
    shortDescription: "Smart Module Controller",
    status: "PUBLISHED",
    displayOrder: 1,
    imageUrl: "/image/sun2000-600w-pa0.png",
  },
  {
    categorySlug: "smart-module-controller",
    modelCode: "SUN2000-450W-P2/600W-P",
    productName: "SUN2000-450W-P2/600W-P",
    slug: "sun2000-450w-p2-600w-p",
    shortDescription: "Smart Module Controller",
    status: "PUBLISHED",
    displayOrder: 2,
    imageUrl: "/image/sun2000-450w-p2-600w-p.png",
  },
  {
    categorySlug: "smart-energy-controller",
    modelCode: "SUN5000 Series",
    productName: "SUN5000 Series",
    slug: "sun5000-series",
    shortDescription: "Smart Energy Controller",
    status: "PUBLISHED",
    displayOrder: 1,
    imageUrl: "/image/sun5000-series.jpg",
  },
  {
    categorySlug: "smart-module-controller",
    modelCode: "DEMO-SMC-001",
    productName: "Demo Smart Module Controller",
    slug: "demo-smart-module-controller",
    shortDescription: "Example product for database testing",
    status: "DRAFT",
    displayOrder: 99,
    imageUrl: "/image/demo-smart-module-controller.png",
  },
];

// Run a parameterized query inside the current seed transaction.
const queryRows = async (queryInterface, sql, replacements, transaction) => {
  const [rows] = await queryInterface.sequelize.query(sql, { replacements, transaction });
  return rows;
};

// Insert a category or refresh its parent and display order when reseeding.
const upsertCategory = async (queryInterface, values, transaction) => {
  const rows = await queryRows(queryInterface, `
    INSERT INTO ${table("category_huawei")} (parent_id, name, slug, display_order)
    VALUES (:parentId, :name, :slug, :displayOrder)
    ON CONFLICT (slug) DO UPDATE SET
      parent_id = EXCLUDED.parent_id,
      name = EXCLUDED.name,
      display_order = EXCLUDED.display_order
    RETURNING category_id
  `, values, transaction);
  return rows[0].category_id;
};

// Insert a product or update its seeded fields when the model code already exists.
const upsertProduct = async (queryInterface, values, transaction) => {
  const rows = await queryRows(queryInterface, `
    INSERT INTO ${table("huawei")} (
      category_id, category_ids, brand_name, model_code, product_name, slug,
      short_description, base_image_url, status, display_order
    ) VALUES (
      :categoryId, ARRAY[:categoryId]::bigint[], 'Huawei', :modelCode, :productName, :slug,
      :shortDescription, :imageUrl, :status, :displayOrder
    )
    ON CONFLICT (model_code) DO UPDATE SET
      category_id = EXCLUDED.category_id,
      category_ids = EXCLUDED.category_ids,
      brand_name = EXCLUDED.brand_name,
      product_name = EXCLUDED.product_name,
      slug = EXCLUDED.slug,
      short_description = EXCLUDED.short_description,
      base_image_url = EXCLUDED.base_image_url,
      status = EXCLUDED.status,
      display_order = EXCLUDED.display_order
    RETURNING product_id
  `, values, transaction);
  return rows[0].product_id;
};

module.exports = {
  async up(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const rootIds = {};
      for (const [name, slug, displayOrder] of rootCategories) {
        rootIds[slug] = await upsertCategory(queryInterface, {
          parentId: null,
          name,
          slug,
          displayOrder,
        }, transaction);
      }

      const categoryIds = {};
      for (const [name, slug, displayOrder] of childCategories) {
        categoryIds[slug] = await upsertCategory(queryInterface, {
          parentId: rootIds.residential,
          name,
          slug,
          displayOrder,
        }, transaction);
      }

      for (const product of products) {
        const productId = await upsertProduct(queryInterface, {
          categoryId: categoryIds[product.categorySlug],
          modelCode: product.modelCode,
          productName: product.productName,
          slug: product.slug,
          shortDescription: product.shortDescription,
          imageUrl: product.imageUrl,
          status: product.status,
          displayOrder: product.displayOrder,
        }, transaction);

        await queryInterface.sequelize.query(`
          INSERT INTO ${table("product_images")} (product_id, image_url, alt_text, is_primary, display_order)
          SELECT :productId, :imageUrl, :altText, TRUE, 1
          WHERE NOT EXISTS (
            SELECT 1 FROM ${table("product_images")}
            WHERE product_id = :productId AND image_url = :imageUrl
          )
        `, {
          replacements: {
            productId,
            imageUrl: product.imageUrl,
            altText: product.productName,
          },
          transaction,
        });
      }

      await transaction.commit();
      console.log("Huawei array seed complete.");
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.sequelize.query(`
        DELETE FROM ${table("product_images")}
        WHERE image_url IN (:imageUrls)
      `, {
        replacements: { imageUrls: products.map((product) => product.imageUrl) },
        transaction,
      });

      await queryInterface.sequelize.query(`
        DELETE FROM ${table("huawei")}
        WHERE model_code IN (:modelCodes)
      `, {
        replacements: { modelCodes: products.map((product) => product.modelCode) },
        transaction,
      });

      await queryInterface.sequelize.query(`
        DELETE FROM ${table("category_huawei")} child
        WHERE child.slug IN (:childSlugs)
          AND NOT EXISTS (
            SELECT 1 FROM ${table("huawei")} product WHERE product.category_id = child.category_id
          )
      `, {
        replacements: { childSlugs: childCategories.map(([, slug]) => slug) },
        transaction,
      });

      await queryInterface.sequelize.query(`
        DELETE FROM ${table("category_huawei")} root
        WHERE root.slug IN (:rootSlugs)
          AND NOT EXISTS (
            SELECT 1 FROM ${table("category_huawei")} child WHERE child.parent_id = root.category_id
          )
      `, {
        replacements: { rootSlugs: rootCategories.map(([, slug]) => slug) },
        transaction,
      });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};

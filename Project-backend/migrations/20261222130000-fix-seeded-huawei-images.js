'use strict';

// Replace the old /images placeholders with files served by the backend at /image.
const replacements = [
  ['SUN2000-600W-PA0', '/images/sun2000-600w-pa0.png', '/image/sun2000-600w-pa0.png'],
  ['SUN2000-450W-P2/600W-P', '/images/sun2000-450w-p2-600w-p.png', '/image/sun2000-450w-p2-600w-p.png'],
  ['SUN5000 Series', '/images/sun5000-series.png', '/image/sun5000-series.jpg'],
  ['DEMO-SMC-001', '/images/demo-smart-module-controller.png', '/image/demo-smart-module-controller.png'],
];

const updateImageUrls = async (queryInterface, forward) => {
  const transaction = await queryInterface.sequelize.transaction();
  try {
    for (const [modelCode, oldUrl, newUrl] of replacements) {
      const fromUrl = forward ? oldUrl : newUrl;
      const toUrl = forward ? newUrl : oldUrl;
      const options = { replacements: { modelCode, fromUrl, toUrl }, transaction };
      await queryInterface.sequelize.query(`
        UPDATE "huawei_catalog"."huawei"
        SET base_image_url = :toUrl
        WHERE model_code = :modelCode AND base_image_url = :fromUrl
      `, options);
      await queryInterface.sequelize.query(`
        UPDATE "huawei_catalog"."product_images" AS image
        SET image_url = :toUrl
        FROM "huawei_catalog"."huawei" AS product
        WHERE image.product_id = product.product_id
          AND product.model_code = :modelCode AND image.image_url = :fromUrl
      `, options);
    }
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

module.exports = {
  up: (queryInterface) => updateImageUrls(queryInterface, true),
  down: (queryInterface) => updateImageUrls(queryInterface, false),
};

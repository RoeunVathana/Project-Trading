// Seed five published province projects with map-ready demo locations.
'use strict';

const { QueryTypes } = require('sequelize');

const PROJECT_OFFSETS = [
  [0, 0],
  [0.014, 0.012],
  [-0.012, 0.018],
  [0.02, -0.018],
  [-0.018, -0.014],
];

const STATUS_ROWS = [
  ['active', 'Still have'],
  ['active', 'Still have'],
  ['moved', 'Moved, stopped selling'],
  ['closed', 'Closed shop'],
  ['unchecked', 'Not checked'],
];

const REPRESENTATIVES = [
  ['L-Sara', 'L-Sara'],
  ['C-Veasna', 'C-Veasna'],
  ['S-Sothea', 'S-Sothea'],
  ['L-Sara', 'L-Sara'],
  ['C-Veasna', 'C-Veasna'],
];

const PROJECT_IMAGES = [
  'https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1200&q=80',
];

const PROVINCES = [
  { slug: 'phnom-penh', name: 'Phnom Penh', type: 'Urban power distribution', areas: ['Doun Penh', 'Central market', 'Sen Sok', 'Meanchey', 'Dokor'], center: [11.5564, 104.9282] },
  { slug: 'banteay-meanchey', name: 'Banteay Meanchey', type: 'Border and commercial distribution', areas: ['Poipet border', 'Sisophon market', 'Malai', 'Mongkol Borei', 'Preah Netr Preah'], center: [13.5859, 102.9737] },
  { slug: 'battambang', name: 'Battambang', type: 'Agricultural and commercial distribution', areas: ['Battambang city', 'Ek Phnom', 'Bavel', 'Moung Russei', 'Sangkae'], center: [13.0957, 103.2022] },
  { slug: 'kampong-cham', name: 'Kampong Cham', type: 'Industrial and commercial distribution', areas: ['Kampong Cham market', 'Batheay', 'Kang Meas', 'Prey Chhor', 'Chamkar Leu'], center: [11.9934, 105.4635] },
  { slug: 'kampong-chhnang', name: 'Kampong Chhnang', type: 'Rural utility distribution', areas: ['Kampong Chhnang city', "Rolea Ba'ier", 'Chol Kiri', 'Baribour', 'Kampong Tralach'], center: [12.25, 104.6667] },
  { slug: 'kampong-speu', name: 'Kampong Speu', type: 'Industrial development distribution', areas: ['Chbar Mon', 'Samraong Tong', 'Oudong', 'Kong Pisei', 'Phnom Sruoch'], center: [11.4533, 104.5208] },
  { slug: 'kampong-thom', name: 'Kampong Thom', type: 'Rural infrastructure distribution', areas: ['Steung Sen', 'Baray', 'Santuk', 'Stoung', 'Prasat Balangk'], center: [12.254, 104.564] },
  { slug: 'kampot', name: 'Kampot', type: 'Coastal and tourism distribution', areas: ['Kampot city', 'Bokor service area', 'Chhuk', 'Angkor Chey', 'Tuek Chhou'], center: [10.6104, 104.1811] },
  { slug: 'kandal', name: 'Kandal', type: 'Industrial and logistics distribution', areas: ['Ta Khmau', 'Kien Svay', 'Ang Snuol', 'Khsach Kandal', 'Ponhea Lueu'], center: [11.4833, 104.95] },
  { slug: 'kep', name: 'Kep', type: 'Coastal infrastructure distribution', areas: ['Kep city', "Damnak Chang'aeur", 'Prey Thum', 'Kep market', 'Koh Tonsay service area'], center: [10.4829, 104.3167] },
  { slug: 'koh-kong', name: 'Koh Kong', type: 'Coastal and industrial distribution', areas: ['Khemarak Phoumin', 'Sre Ambel', 'Botum Sakor', 'Mondol Seima', 'Kiri Sakor'], center: [11.6153, 102.9838] },
  { slug: 'kratie', name: 'Kratie', type: 'Rural utility network', areas: ['Kratie city', 'Snuol', 'Chhlong', 'Prek Prasab', 'Chet Borei'], center: [12.4881, 106.0188] },
  { slug: 'mondulkiri', name: 'Mondulkiri', type: 'Renewable and rural energy', areas: ['Sen Monorom', 'Kaev Seima', 'Pechreada', 'Koh Nheaek', 'O Reang'], center: [12.4558, 107.1881] },
  { slug: 'oddar-meanchey', name: 'Oddar Meanchey', type: 'Rural network expansion', areas: ['Samraong', 'Anlong Veng', 'Banteay Ampil', 'Trapeang Prasat', 'Chong Kal'], center: [14.1817, 103.5176] },
  { slug: 'pailin', name: 'Pailin', type: 'Commercial and rural distribution', areas: ['Pailin city', 'Sala Krao', 'Pailin service area', 'Ou Ta Vau', 'Stung Kach'], center: [12.8489, 102.6093] },
  { slug: 'preah-vihear', name: 'Preah Vihear', type: 'Rural infrastructure distribution', areas: ['Tbaeng Meanchey', 'Choam Ksan', 'Kuleaen', 'Rovieng', 'Sangkom Thmei'], center: [13.8073, 104.9805] },
  { slug: 'prey-veng', name: 'Prey Veng', type: 'Agricultural and rural distribution', areas: ['Prey Veng city', 'Peam Ro', 'Ba Phnom', 'Kampong Leav', 'Svay Antor'], center: [11.4868, 105.3253] },
  { slug: 'pursat', name: 'Pursat', type: 'Agricultural and commercial distribution', areas: ['Pursat city', 'Krakor', 'Bakan', 'Kandieng', 'Phnum Kravanh'], center: [12.5388, 103.9192] },
  { slug: 'ratanakiri', name: 'Ratanakiri', type: 'Rural and renewable energy', areas: ['Banlung', 'Ou Ya Dav', 'Lumphat', 'Andoung Meas', 'Koun Mom'], center: [13.7394, 106.9873] },
  { slug: 'siem-reap', name: 'Siem Reap', type: 'Tourism and commercial distribution', areas: ['Siem Reap city', 'Puok', 'Banteay Srei', 'Angkor Chum', 'Chi Kreng'], center: [13.3633, 103.8564] },
  { slug: 'preah-sihanouk', name: 'Preah Sihanouk', type: 'Coastal and industrial distribution', areas: ['Sihanoukville', 'Prey Nob', 'Stung Hav', 'Kampong Seila', 'Boeung Keng Kong'], center: [10.625, 103.5236] },
  { slug: 'stung-treng', name: 'Stung Treng', type: 'Rural utility network', areas: ['Stung Treng city', 'Siem Pang', 'Thala Barivat', 'Sesan', 'Santepheap'], center: [13.5259, 105.9683] },
  { slug: 'svay-rieng', name: 'Svay Rieng', type: 'Border and industrial distribution', areas: ['Svay Rieng city', 'Bavet border', 'Romeas Hek', 'Chantrea', 'Kampong Ro'], center: [11.0879, 105.7993] },
  { slug: 'takeo', name: 'Takeo', type: 'Agricultural and rural distribution', areas: ['Doun Kaev', 'Bati', 'Tram Kak', 'Kiri Vong', 'Samraong'], center: [10.9908, 104.7847] },
  { slug: 'tbong-khmum', name: 'Tbong Khmum', type: 'Agricultural and industrial distribution', areas: ['Suong', 'Memot', 'Ponhea Krek', 'Dambae', 'Krouch Chhmar'], center: [11.911, 105.654] },
];

const SEEDED_DESCRIPTION = 'Seeded demo province project for map testing.';

const roundCoordinate = (value) => Number(value.toFixed(7));

const buildRows = () => PROVINCES.flatMap((province, provinceIndex) => (
  PROJECT_OFFSETS.map(([latitudeOffset, longitudeOffset], projectIndex) => {
    const code = String(projectIndex + 1).padStart(2, '0');
    const latitude = roundCoordinate(province.center[0] + latitudeOffset);
    const longitude = roundCoordinate(province.center[1] + longitudeOffset);
    const imageIndex = (provinceIndex + projectIndex) % PROJECT_IMAGES.length;
    const [status, statusLabel] = STATUS_ROWS[projectIndex];
    const [representative, representativeCode] = REPRESENTATIVES[projectIndex];

    return {
      partner_code: code,
      province_slug: province.slug,
      province_name: province.name,
      name: `${province.name} Partner ${code}`,
      project_type: province.type,
      project_focus: `${province.type} service-area project maintained from the province dashboard.`,
      status,
      status_label: statusLabel,
      representative,
      representative_code: representativeCode,
      address: `${province.areas[projectIndex]}, ${province.name}`,
      date_installed: new Date(Date.UTC(2025, projectIndex, 10 + projectIndex)),
      latitude,
      longitude,
      map_url: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
      main_image: PROJECT_IMAGES[imageIndex],
      gallery_images: JSON.stringify([
        PROJECT_IMAGES[imageIndex],
        PROJECT_IMAGES[(imageIndex + 1) % PROJECT_IMAGES.length],
      ]),
      description: SEEDED_DESCRIPTION,
      is_published: true,
      display_order: projectIndex + 1,
      created_at: new Date(),
      updated_at: new Date(),
    };
  })
));

module.exports = {
  async up(queryInterface) {
    const rows = buildRows();
    const transaction = await queryInterface.sequelize.transaction();
    let inserted = 0;

    try {
      for (const row of rows) {
        const [existing] = await queryInterface.sequelize.query(
          `SELECT id
             FROM distribution_partners
            WHERE province_slug = :provinceSlug
              AND partner_code = :partnerCode
            LIMIT 1`,
          {
            replacements: {
              provinceSlug: row.province_slug,
              partnerCode: row.partner_code,
            },
            type: QueryTypes.SELECT,
            transaction,
          },
        );

        if (existing) continue;
        await queryInterface.bulkInsert('distribution_partners', [row], { transaction });
        inserted += 1;
      }

      await transaction.commit();
      console.log(`Distribution partner seed complete: inserted ${inserted} of ${rows.length} records.`);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('distribution_partners', {
      description: SEEDED_DESCRIPTION,
      partner_code: { [Sequelize.Op.in]: ['01', '02', '03', '04', '05'] },
      province_slug: { [Sequelize.Op.in]: PROVINCES.map((province) => province.slug) },
    });
  },
};

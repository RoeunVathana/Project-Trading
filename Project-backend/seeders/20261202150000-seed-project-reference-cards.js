// Seed project-reference cards from the frontend reference source data.
'use strict';

// Read source files and parse their reference arrays before inserting records.
const fs = require('fs');
const path = require('path');
const { QueryTypes } = require('sequelize');

const projectRoot = path.resolve(__dirname, '../..');
const chintSourcePath = path.join(projectRoot, 'trading/src/frontend/PrjectReferenceChint/ReferenceChint.jsx');
const huaweiSourcePath = path.join(projectRoot, 'trading/src/frontend/ProjectReferenceHuawei/huaweiReferences.js');

// evaluate converts or prepares input for the next backend process step.
const evaluate = (expression, args = []) => Function(...args.map(({ name }) => name), `return (${expression});`)(...args.map(({ value }) => value));

// loadChintReferences loads or reads the data required by the next process step.
const loadChintReferences = () => {
  const source = fs.readFileSync(chintSourcePath, 'utf8');
  const imageMatch = source.match(/const REFERENCE_IMAGES = Object\.freeze\(({[\s\S]*?})\);/);
  const featuredMatch = source.match(/const featuredProject = (\{[\s\S]*?\});\s*\n\s*\/\*/);
  const projectsMatch = source.match(/const fallbackProjects = (\[[\s\S]*?\]);\s*\n\s*const mapChintReference/);
  if (!imageMatch || !featuredMatch || !projectsMatch) throw new Error('Unable to read CHINT project reference seed data.');

  const images = evaluate(imageMatch[1]);
  const featuredProject = evaluate(featuredMatch[1], [{ name: 'REFERENCE_IMAGES', value: images }]);
  return evaluate(projectsMatch[1], [
    { name: 'REFERENCE_IMAGES', value: images },
    { name: 'featuredProject', value: featuredProject },
  ]);
};

// loadHuaweiReferences loads or reads the data required by the next process step.
const loadHuaweiReferences = () => {
  const source = fs.readFileSync(huaweiSourcePath, 'utf8');
  const projectsMatch = source.match(/export const huaweiReferences = (\[[\s\S]*?\]);/);
  if (!projectsMatch) throw new Error('Unable to read Huawei project reference seed data.');
  return evaluate(projectsMatch[1]);
};

// serializeSpecs converts or prepares input for the next backend process step.
const serializeSpecs = (specs) => JSON.stringify(Array.isArray(specs) ? specs : []);

// toRows converts or prepares input for the next backend process step.
const toRows = (division, projects) => projects.map((project, index) => ({
  division,
  referenceCode: project.id,
  title: project.title,
  category: project.category || null,
  sector: project.sector || null,
  country: project.country || project.region || 'Cambodia',
  region: project.region || project.country || 'Cambodia',
  location: project.location || null,
  stateCity: project.stateCity || null,
  monthYear: project.monthYear || null,
  scale: project.scale || null,
  year: project.year || null,
  description: project.description || null,
  image: project.image || null,
  status: project.status || 'Operational',
  capacityKw: project.capacityKw ?? null,
  locationCount: project.locationCount || 1,
  storageKwh: project.storageKwh || 0,
  specs: serializeSpecs(project.specs),
  sourceUrl: project.sourceUrl || null,
  displayOrder: index,
  isPublished: true,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

module.exports = {
  async up(queryInterface) {
    const rows = [
      ...toRows('chint', loadChintReferences()),
      ...toRows('huawei', loadHuaweiReferences()),
    ];
    const transaction = await queryInterface.sequelize.transaction();

    try {
      for (const row of rows) {
        const [existing] = await queryInterface.sequelize.query(
          'SELECT id FROM project_references WHERE division = :division AND "referenceCode" = :referenceCode LIMIT 1',
          {
            replacements: row,
            type: QueryTypes.SELECT,
            transaction,
          },
        );

        if (existing) {
          await queryInterface.bulkUpdate(
            'project_references',
            { ...row, updatedAt: new Date() },
            { id: existing.id },
            { transaction },
          );
        } else {
          await queryInterface.bulkInsert('project_references', [row], { transaction });
        }
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const rows = [
      ...toRows('chint', loadChintReferences()),
      ...toRows('huawei', loadHuaweiReferences()),
    ];
    await queryInterface.bulkDelete(
      'project_references',
      { referenceCode: { [Sequelize.Op.in]: rows.map((row) => row.referenceCode) } },
    );
  },
};

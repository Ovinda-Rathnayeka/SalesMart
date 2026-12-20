require('dotenv').config();
const path = require('path');
const pool = require('../config/db');

async function seedCatalog(connectionOrPool = pool) {
  const catalogPath = path.join(__dirname, '..', 'data', 'phoneCatalog.json');
  const { brands, models } = require(catalogPath);

  if (brands.length > 0) {
    const brandValues = brands.map(b => [
      b.name,
      b.is_popular ? 1 : 0,
      b.sort_order ?? 100,
    ]);
    await connectionOrPool.query(
      'INSERT IGNORE INTO phone_brands (name, is_popular, sort_order) VALUES ?',
      [brandValues],
    );
  }

  const [brandRows] = await connectionOrPool.query(
    'SELECT brand_id, name FROM phone_brands',
  );
  const brandIdMap = new Map(brandRows.map(r => [r.name, r.brand_id]));

  const modelRows = [];
  for (const m of models) {
    const brandId = brandIdMap.get(m.brand);
    if (!brandId) continue;
    modelRows.push([
      brandId,
      m.name,
      m.released_year || null,
      m.is_popular ? 1 : 0,
    ]);
  }

  const BATCH_SIZE = 500;
  for (let i = 0; i < modelRows.length; i += BATCH_SIZE) {
    const chunk = modelRows.slice(i, i + BATCH_SIZE);
    await connectionOrPool.query(
      'INSERT IGNORE INTO phone_models (brand_id, name, released_year, is_popular) VALUES ?',
      [chunk],
    );
  }

  return { brandsCount: brands.length, modelsCount: modelRows.length };
}

if (require.main === module) {
  seedCatalog()
    .then(res => {
      console.log(
        `Seeded phone catalog: ${res.brandsCount} brands, ${res.modelsCount} models`,
      );
      process.exit(0);
    })
    .catch(err => {
      console.error('Failed to seed phone catalog:', err);
      process.exit(1);
    });
}

module.exports = seedCatalog;


import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('--- STARTING DATABASE PARTS IMAGE INTEGRATION ---');
  
  const dbPath = path.resolve(process.cwd(), 'sqlite.db');
  console.log(`Connecting to database: ${dbPath}`);
  const db = new Database(dbPath);

  // 1. Add image_url column if not exists
  try {
    db.prepare('ALTER TABLE parts ADD COLUMN image_url TEXT').run();
    console.log('Successfully added "image_url" column to "parts" table.');
  } catch (err) {
    if (err.message.includes('duplicate column name') || err.message.includes('already exists')) {
      console.log('"image_url" column already exists in "parts" table.');
    } else {
      console.error('Error adding image_url column:', err.message);
    }
  }

  // 2. Load the Unsplash images JSON
  const imagesJsonPath = path.resolve(process.cwd(), 'scripts', 'car_parts_images.json');
  if (!fs.existsSync(imagesJsonPath)) {
    console.error(`Error: Sourced images JSON file not found at ${imagesJsonPath}`);
    process.exit(1);
  }

  const partImages = JSON.parse(fs.readFileSync(imagesJsonPath, 'utf-8'));

  // 3. Fetch all categories and parts
  const categories = db.prepare('SELECT * FROM categories').all();
  const categoryMap = {};
  categories.forEach(cat => {
    categoryMap[cat.id] = cat.name;
  });

  const parts = db.prepare('SELECT id, name, category_id FROM parts').all();
  console.log(`Found ${parts.length} total parts to update.`);

  // 4. Update each part with its unique category image
  const categoryCounters = {};
  let updateCount = 0;

  const updateStmt = db.prepare('UPDATE parts SET image_url = ? WHERE id = ?');
  
  // Begin transaction for super-fast updates
  const transaction = db.transaction((partsList) => {
    for (const part of partsList) {
      const categoryName = categoryMap[part.category_id];
      if (!categoryName) {
        console.warn(`Part ID ${part.id} has invalid category ID ${part.category_id}`);
        continue;
      }

      const counter = categoryCounters[categoryName] || 0;
      categoryCounters[categoryName] = counter + 1;

      const imgList = partImages[categoryName] || [];
      if (imgList.length === 0) {
        console.warn(`No images found in JSON for category "${categoryName}"`);
        continue;
      }

      const imageUrl = imgList[counter % imgList.length];
      updateStmt.run(imageUrl, part.id);
      updateCount++;
    }
  });

  transaction(parts);

  console.log(`\n======================================================`);
  console.log(`SUCCESS: Successfully updated ${updateCount} / ${parts.length} parts with unique images!`);
  console.log(`======================================================`);
  
  db.close();
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});

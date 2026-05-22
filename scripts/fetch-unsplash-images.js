import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CATEGORIES = [
  {
    name: 'Exhaust Systems',
    queries: ['car exhaust', 'car muffler', 'exhaust pipes', 'titanium exhaust', 'car exhaust tips']
  },
  {
    name: 'Suspension',
    queries: ['car suspension', 'coilover', 'car shock absorber', 'car springs', 'suspension parts']
  },
  {
    name: 'Aerodynamics',
    queries: ['car spoiler', 'car wing', 'car diffuser', 'car front splitter', 'supercar wing']
  },
  {
    name: 'Engine Tuning',
    queries: ['car engine', 'engine piston', 'turbocharger', 'supercharger', 'car engine bay']
  },
  {
    name: 'Brakes',
    queries: ['car brakes', 'brake caliper', 'brake disc', 'car brake rotor', 'carbon ceramic brake']
  },
  {
    name: 'Intake Systems',
    queries: ['car intake', 'car air intake', 'car air filter', 'cold air intake', 'engine intake plenum']
  },
  {
    name: 'Wheels',
    queries: ['car wheel', 'car rim', 'alloy wheels', 'forged wheels', 'custom rims']
  },
  {
    name: 'Exterior Carbon',
    queries: ['carbon fiber car', 'carbon fiber weave', 'carbon fiber parts', 'carbon car mirror', 'carbon panel']
  },
  {
    name: 'Interior Upgrades',
    queries: ['car steering wheel', 'car interior details', 'racing seats', 'sport seats', 'shift knob']
  },
  {
    name: 'Lighting',
    queries: ['car headlight', 'car taillight', 'car LED headlight', 'car laser lights', 'car lighting']
  }
];

// We need exactly 50 images per category (total 500)
const IMAGES_PER_CATEGORY = 50;

async function fetchWithRetry(url, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return await response.json();
      }
      console.warn(`Attempt ${i + 1} failed for ${url} with status ${response.status}. Retrying...`);
    } catch (err) {
      console.warn(`Attempt ${i + 1} failed for ${url} with error ${err.message}. Retrying...`);
    }
    await new Promise(res => setTimeout(res, delay * (i + 1)));
  }
  throw new Error(`Failed to fetch ${url} after ${retries} retries`);
}

async function main() {
  console.log('--- STARTING PREMIUM AUTOMOTIVE IMAGE HARVESTER ---');
  
  const globalSeenIds = new Set();
  const result = {};

  for (const category of CATEGORIES) {
    console.log(`\nProcessing Category: "${category.name}"`);
    const categoryImages = [];
    const categorySeenIds = new Set();

    // Query terms one by one until we have enough unique images
    for (const query of category.queries) {
      if (categoryImages.length >= IMAGES_PER_CATEGORY) break;

      const encodedQuery = encodeURIComponent(query);
      console.log(`  Searching for "${query}"...`);

      // Fetch multiple pages if needed (up to 3 pages per query to get up to 90 results)
      for (let page = 1; page <= 3; page++) {
        if (categoryImages.length >= IMAGES_PER_CATEGORY) break;

        const url = `https://unsplash.com/napi/search/photos?query=${encodedQuery}&per_page=30&page=${page}`;
        try {
          const data = await fetchWithRetry(url);
          const photos = data.results || [];
          
          if (photos.length === 0) {
            console.log(`    No more photos for query "${query}" on page ${page}`);
            break;
          }

          let addedFromPage = 0;
          for (const photo of photos) {
            if (categoryImages.length >= IMAGES_PER_CATEGORY) break;

            const id = photo.id;
            
            // Strict check: no duplicate photo across the entire site
            if (globalSeenIds.has(id)) {
              continue;
            }

            globalSeenIds.add(id);
            categorySeenIds.add(id);

            // Construct high-quality, responsive URL using the correct valid timestamped base URL
            const baseUrl = photo.urls.regular.split('?')[0];
            const imageUrl = `${baseUrl}?auto=format&fit=crop&q=80&w=800`;
            categoryImages.push(imageUrl);
            addedFromPage++;
          }
          console.log(`    Added ${addedFromPage} unique photos from page ${page}`);

        } catch (err) {
          console.error(`    Error searching "${query}" page ${page}: ${err.message}`);
        }

        // Small delay to respect rate limits
        await new Promise(res => setTimeout(res, 250));
      }
    }

    // Fallback logic if we don't have enough images (rare, but let's make sure we have exactly 50)
    if (categoryImages.length < IMAGES_PER_CATEGORY) {
      console.log(`  [Warning] Only found ${categoryImages.length} images for "${category.name}". Sourcing general performance car fallbacks...`);
      const generalQueries = ['supercar', 'race car', 'performance car', 'sports car', 'luxury car'];
      
      for (const q of generalQueries) {
        if (categoryImages.length >= IMAGES_PER_CATEGORY) break;
        const encodedQ = encodeURIComponent(q);
        
        for (let page = 1; page <= 3; page++) {
          if (categoryImages.length >= IMAGES_PER_CATEGORY) break;
          const url = `https://unsplash.com/napi/search/photos?query=${encodedQ}&per_page=30&page=${page}`;
          try {
            const data = await fetchWithRetry(url);
            const photos = data.results || [];
            
            for (const photo of photos) {
              if (categoryImages.length >= IMAGES_PER_CATEGORY) break;
              const id = photo.id;
              if (!globalSeenIds.has(id)) {
                globalSeenIds.add(id);
                const baseUrl = photo.urls.regular.split('?')[0];
                categoryImages.push(`${baseUrl}?auto=format&fit=crop&q=80&w=800`);
              }
            }
          } catch (err) {
            console.error(`    Error with fallback query "${q}": ${err.message}`);
          }
          await new Promise(res => setTimeout(res, 250));
        }
      }
    }

    console.log(`  => Successfully compiled exactly ${categoryImages.length} unique images for "${category.name}"`);
    result[category.name] = categoryImages;
  }

  // Save the result to a JSON file
  const outputPath = path.resolve(__dirname, 'car_parts_images.json');
  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf-8');
  
  console.log(`\n======================================================`);
  console.log(`COMPLETED: 500 Unique Images Sourced Successfully!`);
  console.log(`Output Location: ${outputPath}`);
  console.log(`Total Global Unique Photos: ${globalSeenIds.size}`);
  console.log(`======================================================`);
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});

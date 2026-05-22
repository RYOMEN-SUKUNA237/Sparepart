#!/usr/bin/env node
/**
 * migrate-to-supabase.js
 * Reads all data from the local SQLite DB and inserts it into Supabase PostgreSQL.
 * Run once: node scripts/migrate-to-supabase.js
 */

import 'dotenv/config';
import Database from 'better-sqlite3';
import postgres from 'postgres';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '../sqlite.db');

const DIRECT_URL = process.env.DIRECT_URL;
if (!DIRECT_URL) {
  console.error('❌ DIRECT_URL not set in .env');
  process.exit(1);
}

console.log('🔗 Connecting to SQLite...');
const sqlite = new Database(dbPath);

console.log('🔗 Connecting to Supabase PostgreSQL...');
const pg = postgres(DIRECT_URL, { max: 1 });

async function migrate() {
  try {
    console.log('\n📦 Step 1: Creating tables in Supabase...');
    await pg.unsafe(`
      -- Drop in reverse dependency order
      DROP TABLE IF EXISTS order_items CASCADE;
      DROP TABLE IF EXISTS orders CASCADE;
      DROP TABLE IF EXISTS build_parts_used CASCADE;
      DROP TABLE IF EXISTS portfolio_builds CASCADE;
      DROP TABLE IF EXISTS parts CASCADE;
      DROP TABLE IF EXISTS categories CASCADE;
      DROP TABLE IF EXISTS models CASCADE;
      DROP TABLE IF EXISTS brands CASCADE;

      -- Create tables
      CREATE TABLE brands (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        logo_url TEXT
      );

      CREATE TABLE models (
        id SERIAL PRIMARY KEY,
        brand_id INTEGER NOT NULL REFERENCES brands(id),
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        year_range TEXT
      );

      CREATE TABLE categories (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE
      );

      CREATE TABLE parts (
        id SERIAL PRIMARY KEY,
        model_id INTEGER REFERENCES models(id),
        category_id INTEGER REFERENCES categories(id),
        part_number TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        description TEXT,
        price DOUBLE PRECISION NOT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        oem_number TEXT,
        specs_json TEXT,
        image_url TEXT
      );

      CREATE TABLE portfolio_builds (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT,
        image_url TEXT,
        completed_at TIMESTAMPTZ
      );

      CREATE TABLE build_parts_used (
        id SERIAL PRIMARY KEY,
        build_id INTEGER NOT NULL REFERENCES portfolio_builds(id),
        part_id INTEGER NOT NULL REFERENCES parts(id)
      );

      CREATE TABLE orders (
        id SERIAL PRIMARY KEY,
        total_amount DOUBLE PRECISION NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        customer_name TEXT,
        customer_email TEXT,
        customer_address TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id),
        part_id INTEGER NOT NULL REFERENCES parts(id),
        quantity INTEGER NOT NULL DEFAULT 1,
        price_at_purchase DOUBLE PRECISION NOT NULL
      );
    `);
    console.log('   ✅ Tables created.');

    // ── BRANDS ──────────────────────────────────────────────────────────────
    console.log('\n📦 Step 2: Migrating brands...');
    const brands = sqlite.prepare('SELECT * FROM brands').all();
    if (brands.length > 0) {
      for (const b of brands) {
        await pg`
          INSERT INTO brands (id, name, slug, logo_url)
          VALUES (${b.id}, ${b.name}, ${b.slug}, ${b.logo_url ?? null})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      // Reset sequence
      const maxBrandId = Math.max(...brands.map(b => b.id));
      await pg.unsafe(`SELECT setval('brands_id_seq', ${maxBrandId}, true)`);
    }
    console.log(`   ✅ ${brands.length} brands migrated.`);

    // ── MODELS ───────────────────────────────────────────────────────────────
    console.log('\n📦 Step 3: Migrating models...');
    const models = sqlite.prepare('SELECT * FROM models').all();
    if (models.length > 0) {
      for (const m of models) {
        await pg`
          INSERT INTO models (id, brand_id, name, slug, year_range)
          VALUES (${m.id}, ${m.brand_id}, ${m.name}, ${m.slug}, ${m.year_range ?? null})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      const maxModelId = Math.max(...models.map(m => m.id));
      await pg.unsafe(`SELECT setval('models_id_seq', ${maxModelId}, true)`);
    }
    console.log(`   ✅ ${models.length} models migrated.`);

    // ── CATEGORIES ───────────────────────────────────────────────────────────
    console.log('\n📦 Step 4: Migrating categories...');
    const categories = sqlite.prepare('SELECT * FROM categories').all();
    if (categories.length > 0) {
      for (const c of categories) {
        await pg`
          INSERT INTO categories (id, name, slug)
          VALUES (${c.id}, ${c.name}, ${c.slug})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      const maxCatId = Math.max(...categories.map(c => c.id));
      await pg.unsafe(`SELECT setval('categories_id_seq', ${maxCatId}, true)`);
    }
    console.log(`   ✅ ${categories.length} categories migrated.`);

    // ── PARTS ────────────────────────────────────────────────────────────────
    console.log('\n📦 Step 5: Migrating parts (this may take a moment)...');
    const parts = sqlite.prepare('SELECT * FROM parts').all();
    if (parts.length > 0) {
      // Insert in batches of 50 to avoid overloading
      const BATCH = 50;
      for (let i = 0; i < parts.length; i += BATCH) {
        const batch = parts.slice(i, i + BATCH);
        for (const p of batch) {
          await pg`
            INSERT INTO parts (id, model_id, category_id, part_number, name, description, price, stock, oem_number, specs_json, image_url)
            VALUES (
              ${p.id},
              ${p.model_id ?? null},
              ${p.category_id ?? null},
              ${p.part_number},
              ${p.name},
              ${p.description ?? null},
              ${p.price},
              ${p.stock ?? 0},
              ${p.oem_number ?? null},
              ${p.specs_json ?? null},
              ${p.image_url ?? null}
            )
            ON CONFLICT (id) DO NOTHING
          `;
        }
        process.stdout.write(`\r   Inserted ${Math.min(i + BATCH, parts.length)}/${parts.length} parts...`);
      }
      const maxPartId = Math.max(...parts.map(p => p.id));
      await pg.unsafe(`SELECT setval('parts_id_seq', ${maxPartId}, true)`);
    }
    console.log(`\n   ✅ ${parts.length} parts migrated.`);

    // ── PORTFOLIO BUILDS ─────────────────────────────────────────────────────
    console.log('\n📦 Step 6: Migrating portfolio builds...');
    const builds = sqlite.prepare('SELECT * FROM portfolio_builds').all();
    if (builds.length > 0) {
      for (const b of builds) {
        // SQLite stores timestamps as seconds; clamp to safe range (year 1970–2100)
        let completedAt = null;
        if (b.completed_at) {
          const ms = b.completed_at < 1e10 ? b.completed_at * 1000 : b.completed_at;
          const d = new Date(ms);
          if (d.getFullYear() >= 1970 && d.getFullYear() <= 2100) {
            completedAt = d.toISOString();
          }
        }
        await pg`
          INSERT INTO portfolio_builds (id, title, slug, description, image_url, completed_at)
          VALUES (${b.id}, ${b.title}, ${b.slug}, ${b.description ?? null}, ${b.image_url ?? null}, ${completedAt})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      const maxBuildId = Math.max(...builds.map(b => b.id));
      await pg.unsafe(`SELECT setval('portfolio_builds_id_seq', ${maxBuildId}, true)`);
    }
    console.log(`   ✅ ${builds.length} portfolio builds migrated.`);

    // ── BUILD PARTS USED ─────────────────────────────────────────────────────
    console.log('\n📦 Step 7: Migrating build_parts_used...');
    const buildParts = sqlite.prepare('SELECT * FROM build_parts_used').all();
    if (buildParts.length > 0) {
      for (const bp of buildParts) {
        await pg`
          INSERT INTO build_parts_used (id, build_id, part_id)
          VALUES (${bp.id}, ${bp.build_id}, ${bp.part_id})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      const maxBpId = Math.max(...buildParts.map(bp => bp.id));
      await pg.unsafe(`SELECT setval('build_parts_used_id_seq', ${maxBpId}, true)`);
    }
    console.log(`   ✅ ${buildParts.length} build_parts_used rows migrated.`);

    // ── ORDERS ───────────────────────────────────────────────────────────────
    console.log('\n📦 Step 8: Migrating orders...');
    const orders = sqlite.prepare('SELECT * FROM orders').all();
    if (orders.length > 0) {
      for (const o of orders) {
        const createdAt = o.created_at ? new Date(o.created_at * 1000).toISOString() : null;
        await pg`
          INSERT INTO orders (id, total_amount, status, customer_name, customer_email, customer_address, created_at)
          VALUES (${o.id}, ${o.total_amount}, ${o.status ?? 'pending'}, ${o.customer_name ?? null}, ${o.customer_email ?? null}, ${o.customer_address ?? null}, ${createdAt})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      const maxOrderId = Math.max(...orders.map(o => o.id));
      await pg.unsafe(`SELECT setval('orders_id_seq', ${maxOrderId}, true)`);
    }
    console.log(`   ✅ ${orders.length} orders migrated.`);

    // ── ORDER ITEMS ──────────────────────────────────────────────────────────
    console.log('\n📦 Step 9: Migrating order_items...');
    const orderItems = sqlite.prepare('SELECT * FROM order_items').all();
    if (orderItems.length > 0) {
      for (const oi of orderItems) {
        await pg`
          INSERT INTO order_items (id, order_id, part_id, quantity, price_at_purchase)
          VALUES (${oi.id}, ${oi.order_id}, ${oi.part_id}, ${oi.quantity ?? 1}, ${oi.price_at_purchase})
          ON CONFLICT (id) DO NOTHING
        `;
      }
      const maxOiId = Math.max(...orderItems.map(oi => oi.id));
      await pg.unsafe(`SELECT setval('order_items_id_seq', ${maxOiId}, true)`);
    }
    console.log(`   ✅ ${orderItems.length} order items migrated.`);

    // ── VERIFY ───────────────────────────────────────────────────────────────
    console.log('\n🔍 Verification counts:');
    const [bc] = await pg`SELECT COUNT(*) as count FROM brands`;
    const [mc] = await pg`SELECT COUNT(*) as count FROM models`;
    const [cc] = await pg`SELECT COUNT(*) as count FROM categories`;
    const [pc] = await pg`SELECT COUNT(*) as count FROM parts`;
    const [oc] = await pg`SELECT COUNT(*) as count FROM orders`;
    console.log(`   Brands: ${bc.count} | Models: ${mc.count} | Categories: ${cc.count} | Parts: ${pc.count} | Orders: ${oc.count}`);

    console.log('\n✅ Migration complete! All data is now in Supabase.\n');
  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
    console.error(err);
    process.exit(1);
  } finally {
    sqlite.close();
    await pg.end();
  }
}

migrate();

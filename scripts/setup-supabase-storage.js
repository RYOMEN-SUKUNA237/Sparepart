#!/usr/bin/env node
/**
 * setup-supabase-storage.js
 * Creates public storage buckets in Supabase for images.
 * Run once: node scripts/setup-supabase-storage.js
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const BUCKETS = [
  {
    id: 'part-images',
    name: 'part-images',
    public: true,
    fileSizeLimit: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  },
  {
    id: 'brand-logos',
    name: 'brand-logos',
    public: true,
    fileSizeLimit: 2 * 1024 * 1024, // 2MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
  },
  {
    id: 'portfolio-images',
    name: 'portfolio-images',
    public: true,
    fileSizeLimit: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
];

async function setupBuckets() {
  console.log('🗄️  Setting up Supabase Storage buckets...\n');

  for (const bucket of BUCKETS) {
    try {
      // Check if already exists
      const { data: existing } = await supabase.storage.getBucket(bucket.id);
      if (existing) {
        console.log(`   ⚠️  Bucket "${bucket.id}" already exists — updating settings...`);
        const { error } = await supabase.storage.updateBucket(bucket.id, {
          public: bucket.public,
          fileSizeLimit: bucket.fileSizeLimit,
          allowedMimeTypes: bucket.allowedMimeTypes,
        });
        if (error) throw error;
        console.log(`   ✅ Bucket "${bucket.id}" updated.`);
      } else {
        const { error } = await supabase.storage.createBucket(bucket.id, {
          public: bucket.public,
          fileSizeLimit: bucket.fileSizeLimit,
          allowedMimeTypes: bucket.allowedMimeTypes,
        });
        if (error) throw error;
        console.log(`   ✅ Bucket "${bucket.id}" created (public: ${bucket.public}).`);
      }
    } catch (err) {
      console.error(`   ❌ Failed for "${bucket.id}":`, err.message || err);
    }
  }

  console.log('\n✅ Storage setup complete!\n');
  console.log('Public bucket URLs will be:');
  for (const b of BUCKETS) {
    console.log(`   ${SUPABASE_URL}/storage/v1/object/public/${b.id}/<filename>`);
  }
}

setupBuckets();

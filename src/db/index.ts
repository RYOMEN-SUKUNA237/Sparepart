import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL!;

// Use connection pooling URL for the app
const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });

// No-op: tables are created via migration script
export function initDB() {
  // Tables are managed in Supabase via scripts/migrate-to-supabase.js
}

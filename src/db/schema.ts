import { pgTable, text, integer, serial, doublePrecision, timestamp } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const brands = pgTable('brands', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  logoUrl: text('logo_url'),
});

export const models = pgTable('models', {
  id: serial('id').primaryKey(),
  brandId: integer('brand_id').notNull().references(() => brands.id),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  yearRange: text('year_range'),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
});

export const parts = pgTable('parts', {
  id: serial('id').primaryKey(),
  modelId: integer('model_id').references(() => models.id),
  categoryId: integer('category_id').references(() => categories.id),
  partNumber: text('part_number').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  price: doublePrecision('price').notNull(),
  stock: integer('stock').notNull().default(0),
  oemNumber: text('oem_number'),
  specsJson: text('specs_json'),
  imageUrl: text('image_url'),
});

export const portfolioBuilds = pgTable('portfolio_builds', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  imageUrl: text('image_url'),
  completedAt: timestamp('completed_at'),
});

export const buildPartsUsed = pgTable('build_parts_used', {
  id: serial('id').primaryKey(),
  buildId: integer('build_id').notNull().references(() => portfolioBuilds.id),
  partId: integer('part_id').notNull().references(() => parts.id),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  totalAmount: doublePrecision('total_amount').notNull(),
  status: text('status').notNull().default('pending'),
  customerName: text('customer_name'),
  customerEmail: text('customer_email'),
  customerAddress: text('customer_address'),
  createdAt: timestamp('created_at').default(sql`now()`),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id),
  partId: integer('part_id').notNull().references(() => parts.id),
  quantity: integer('quantity').notNull().default(1),
  priceAtPurchase: doublePrecision('price_at_purchase').notNull(),
});

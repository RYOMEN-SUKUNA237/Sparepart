import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import { db, initDB } from './src/db/index';
import * as schema from './src/db/schema';
import { eq, and, like, desc } from 'drizzle-orm';

// Supabase client for storage
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Multer — in-memory storage (we stream directly to Supabase)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize Data (no-op for Supabase — tables already exist)
  initDB();

  app.use(express.json());

  // --- Image Upload Endpoint ---
  app.post('/api/upload', upload.single('image'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });

    const bucket = (req.body.bucket as string) || 'part-images';
    const ext = req.file.originalname.split('.').pop() || 'jpg';
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    try {
      const { error } = await supabase.storage
        .from(bucket)
        .upload(filename, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false,
        });

      if (error) throw error;

      const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filename);
      res.json({ url: urlData.publicUrl, filename });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- API Routes ---

  app.get('/api/brands', async (req, res) => {
    try {
      const allBrands = await db.select().from(schema.brands);
      res.json(allBrands);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/models', async (req, res) => {
    const { brandId } = req.query;
    try {
      let query = db.select().from(schema.models);
      if (brandId) {
        query = query.where(eq(schema.models.brandId, Number(brandId))) as any;
      }
      const results = await query;
      res.json(results);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/categories', async (req, res) => {
    try {
      const allCategories = await db.select().from(schema.categories);
      res.json(allCategories);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/parts', async (req, res) => {
    const { modelId, categoryId, brandId, search } = req.query;
    try {
      let query = db.select({
        id: schema.parts.id,
        name: schema.parts.name,
        partNumber: schema.parts.partNumber,
        price: schema.parts.price,
        description: schema.parts.description,
        stock: schema.parts.stock,
        oemNumber: schema.parts.oemNumber,
        specsJson: schema.parts.specsJson,
        imageUrl: schema.parts.imageUrl,
        modelId: schema.parts.modelId,
        categoryId: schema.parts.categoryId,
        categoryName: schema.categories.name,
        brandId: schema.models.brandId,
        brandName: schema.brands.name,
        modelName: schema.models.name,
      })
      .from(schema.parts)
      .leftJoin(schema.models, eq(schema.parts.modelId, schema.models.id))
      .leftJoin(schema.brands, eq(schema.models.brandId, schema.brands.id))
      .leftJoin(schema.categories, eq(schema.parts.categoryId, schema.categories.id));

      const conditions = [];

      if (modelId) conditions.push(eq(schema.parts.modelId, Number(modelId)));
      if (categoryId) conditions.push(eq(schema.parts.categoryId, Number(categoryId)));
      if (brandId) conditions.push(eq(schema.models.brandId, Number(brandId)));
      if (search) conditions.push(like(schema.parts.name, `%${search}%`));

      if (conditions.length > 0) {
        query = query.where(conditions.length === 1 ? conditions[0] : and(...conditions)) as any;
      }

      const finalLimit = (!modelId && !categoryId && !brandId && !search) ? 8 : 100;
      const results = await query.limit(finalLimit);
      res.json(results);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/portfolio', async (req, res) => {
    try {
      const builds = await db.select().from(schema.portfolioBuilds);
      const allPartsUsed = await db.select({
        id: schema.parts.id,
        buildId: schema.buildPartsUsed.buildId,
        name: schema.parts.name,
        partNumber: schema.parts.partNumber,
        price: schema.parts.price
      })
      .from(schema.buildPartsUsed)
      .leftJoin(schema.parts, eq(schema.buildPartsUsed.partId, schema.parts.id));

      const result = builds.map(b => ({
        ...b,
        parts: allPartsUsed.filter(p => p.buildId === b.id)
      }));
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Fitment check
  app.post('/api/fitment/check', async (req, res) => {
    const { partId, modelId } = req.body;
    if (!partId || !modelId) return res.status(400).json({ error: 'Missing partId or modelId' });
    try {
      const part = await db.select().from(schema.parts).where(eq(schema.parts.id, partId)).limit(1);
      if (part.length === 0) return res.status(404).json({ error: 'Part not found' });
      res.json({ compatible: part[0].modelId === modelId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Orders ---

  app.post('/api/orders', async (req, res) => {
    const { items, customerName, customerEmail, customerAddress } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain items' });
    }
    try {
      let totalAmount = 0;
      const validatedItems = [];

      for (const item of items) {
        const partList = await db.select().from(schema.parts).where(eq(schema.parts.id, Number(item.partId))).limit(1);
        if (partList.length === 0) return res.status(404).json({ error: `Part ${item.partId} not found` });
        const part = partList[0];
        if (part.stock < item.quantity) {
          return res.status(400).json({ error: `Insufficient stock for: ${part.name}. Available: ${part.stock}` });
        }
        totalAmount += part.price * item.quantity;
        validatedItems.push({ part, quantity: item.quantity, priceAtPurchase: part.price });
      }

      const orderResult = await db.insert(schema.orders).values({
        totalAmount, customerName, customerEmail, customerAddress, status: 'pending'
      }).returning();

      const orderId = orderResult[0]?.id;

      for (const vItem of validatedItems) {
        await db.insert(schema.orderItems).values({
          orderId: Number(orderId),
          partId: vItem.part.id,
          quantity: vItem.quantity,
          priceAtPurchase: vItem.priceAtPurchase
        });
        await db.update(schema.parts)
          .set({ stock: vItem.part.stock - vItem.quantity })
          .where(eq(schema.parts.id, vItem.part.id));
      }

      res.status(201).json({ success: true, orderId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/orders', async (req, res) => {
    try {
      const allOrders = await db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt));
      const allItems = await db.select({
        id: schema.orderItems.id,
        orderId: schema.orderItems.orderId,
        partId: schema.orderItems.partId,
        quantity: schema.orderItems.quantity,
        priceAtPurchase: schema.orderItems.priceAtPurchase,
        partName: schema.parts.name,
        partNumber: schema.parts.partNumber
      })
      .from(schema.orderItems)
      .leftJoin(schema.parts, eq(schema.orderItems.partId, schema.parts.id));

      const result = allOrders.map(order => ({
        ...order,
        items: allItems.filter(item => item.orderId === order.id)
      }));
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/orders/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
      await db.update(schema.orders).set({ status }).where(eq(schema.orders.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Brands CRUD ---

  app.post('/api/brands', async (req, res) => {
    const { name, slug, logoUrl } = req.body;
    try {
      const result = await db.insert(schema.brands).values({ name, slug, logoUrl }).returning();
      res.status(201).json(result[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/brands/:id', async (req, res) => {
    const { id } = req.params;
    const { name, slug, logoUrl } = req.body;
    try {
      await db.update(schema.brands).set({ name, slug, logoUrl }).where(eq(schema.brands.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/brands/:id', async (req, res) => {
    const { id } = req.params;
    try {
      await db.delete(schema.brands).where(eq(schema.brands.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Models CRUD ---

  app.post('/api/models', async (req, res) => {
    const { brandId, name, slug, yearRange } = req.body;
    try {
      const result = await db.insert(schema.models).values({ brandId: Number(brandId), name, slug, yearRange }).returning();
      res.status(201).json(result[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/models/:id', async (req, res) => {
    const { id } = req.params;
    const { brandId, name, slug, yearRange } = req.body;
    try {
      await db.update(schema.models).set({ brandId: Number(brandId), name, slug, yearRange }).where(eq(schema.models.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/models/:id', async (req, res) => {
    const { id } = req.params;
    try {
      await db.delete(schema.models).where(eq(schema.models.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Parts CRUD ---

  app.post('/api/parts', async (req, res) => {
    const { modelId, categoryId, partNumber, name, description, price, stock, oemNumber, specsJson, imageUrl } = req.body;
    try {
      const result = await db.insert(schema.parts).values({
        modelId: modelId ? Number(modelId) : null,
        categoryId: categoryId ? Number(categoryId) : null,
        partNumber, name, description,
        price: Number(price),
        stock: Number(stock),
        oemNumber,
        specsJson: typeof specsJson === 'string' ? specsJson : JSON.stringify(specsJson || {}),
        imageUrl: imageUrl || null,
      }).returning();
      res.status(201).json(result[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/parts/:id', async (req, res) => {
    const { id } = req.params;
    const { modelId, categoryId, partNumber, name, description, price, stock, oemNumber, specsJson, imageUrl } = req.body;
    try {
      await db.update(schema.parts).set({
        modelId: modelId ? Number(modelId) : null,
        categoryId: categoryId ? Number(categoryId) : null,
        partNumber, name, description,
        price: Number(price),
        stock: Number(stock),
        oemNumber,
        specsJson: typeof specsJson === 'string' ? specsJson : JSON.stringify(specsJson || {}),
        imageUrl: imageUrl || null,
      }).where(eq(schema.parts.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/parts/:id', async (req, res) => {
    const { id } = req.params;
    try {
      await db.delete(schema.parts).where(eq(schema.parts.id, Number(id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🗄️  Database: Supabase PostgreSQL`);
  });
}

startServer();

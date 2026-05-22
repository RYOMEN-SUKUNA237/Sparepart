import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ClipboardList, Package, Car, Settings, Plus, Trash2, Edit2,
  Check, X, TrendingUp, AlertTriangle, ShieldCheck, RefreshCw,
  Eye, Upload, Image as ImageIcon, Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AmbientButton } from '../components/ui';

type TabType = 'orders' | 'brands' | 'models' | 'parts';

// ── Image Upload Zone ──────────────────────────────────────────────────────
interface ImageUploadProps {
  bucket: 'part-images' | 'brand-logos' | 'portfolio-images';
  currentUrl?: string;
  onUploaded: (url: string) => void;
  label?: string;
}

function ImageUploadZone({ bucket, currentUrl, onUploaded, label = 'Upload Image' }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string>(currentUrl || '');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreview(currentUrl || '');
  }, [currentUrl]);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('bucket', bucket);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.url) {
        onUploaded(data.url);
        setPreview(data.url);
      }
    } catch (e) {
      console.error('Upload failed', e);
    } finally {
      setUploading(false);
    }
  }, [bucket, onUploaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs text-[hsl(var(--text-secondary))] font-mono uppercase tracking-widest">{label}</label>
      <div
        className={cn(
          'relative border-2 border-dashed rounded-lg transition-all duration-200 overflow-hidden cursor-pointer group',
          dragOver
            ? 'border-[hsl(var(--neon-blue))] bg-[hsl(var(--neon-blue)/0.08)]'
            : 'border-[hsl(var(--border))] hover:border-[hsl(var(--neon-blue)/0.6)] hover:bg-[hsl(var(--neon-blue)/0.04)]'
        )}
        style={{ minHeight: '100px' }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {preview ? (
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="w-full h-32 object-cover"
              onError={() => setPreview('')}
            />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Upload className="w-6 h-6 text-white" />
              <span className="text-white text-xs ml-2 font-mono">Replace</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-24 gap-2 text-[hsl(var(--text-secondary))]">
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin text-[hsl(var(--neon-blue))]" />
            ) : (
              <>
                <ImageIcon className="w-6 h-6 opacity-40" />
                <span className="text-xs font-mono opacity-60">Drop or click to upload</span>
              </>
            )}
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[hsl(var(--neon-blue))]" />
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
    </div>
  );
}

// ── Main Admin Component ────────────────────────────────────────────────────
export default function Admin() {
  const [activeTab, setActiveTab] = useState<TabType>('orders');

  // Data
  const [orders, setOrders] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  // UI
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [viewingOrder, setViewingOrder] = useState<any | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Forms
  const [brandForm, setBrandForm] = useState({ name: '', slug: '', logoUrl: '' });
  const [modelForm, setModelForm] = useState({ brandId: '', name: '', slug: '', yearRange: '' });
  const [partForm, setPartForm] = useState({
    modelId: '', categoryId: '', partNumber: '', name: '',
    description: '', price: '', stock: '', oemNumber: '', specsJson: '{}', imageUrl: ''
  });

  // ── Data Fetching ───────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, brandsRes, modelsRes, partsRes, catsRes] = await Promise.all([
        fetch('/api/orders'), fetch('/api/brands'), fetch('/api/models'),
        fetch('/api/parts'), fetch('/api/categories')
      ]);
      const [o, b, m, p, c] = await Promise.all([
        ordersRes.json(), brandsRes.json(), modelsRes.json(), partsRes.json(), catsRes.json()
      ]);
      setOrders(Array.isArray(o) ? o : []);
      setBrands(Array.isArray(b) ? b : []);
      setModels(Array.isArray(m) ? m : []);
      setParts(Array.isArray(p) ? p : []);
      setCategories(Array.isArray(c) ? c : []);
    } catch (e) {
      setErrorMsg('Failed to load data from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const notify = (msg: string, isError = false) => {
    if (isError) { setErrorMsg(msg); setTimeout(() => setErrorMsg(''), 4000); }
    else { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 4000); }
  };

  // ── Orders ──────────────────────────────────────────────────────────────
  const handleStatusChange = async (orderId: number, status: string) => {
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      notify('Order status updated.');
      fetchData();
    } catch { notify('Failed to update order status.', true); }
  };

  // ── Brands ──────────────────────────────────────────────────────────────
  const resetBrandForm = () => { setBrandForm({ name: '', slug: '', logoUrl: '' }); setEditingId(null); };

  const handleBrandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingId ? `/api/brands/${editingId}` : '/api/brands';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandForm)
      });
      if (!res.ok) throw new Error((await res.json()).error);
      notify(editingId ? 'Brand updated.' : 'Brand created.');
      resetBrandForm();
      fetchData();
    } catch (err: any) { notify(err.message, true); }
    finally { setSubmitting(false); }
  };

  const handleBrandDelete = async (id: number) => {
    if (!confirm('Delete this brand? This may affect associated models.')) return;
    try {
      await fetch(`/api/brands/${id}`, { method: 'DELETE' });
      notify('Brand deleted.');
      fetchData();
    } catch { notify('Failed to delete brand.', true); }
  };

  // ── Models ──────────────────────────────────────────────────────────────
  const resetModelForm = () => { setModelForm({ brandId: '', name: '', slug: '', yearRange: '' }); setEditingId(null); };

  const handleModelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingId ? `/api/models/${editingId}` : '/api/models';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...modelForm, brandId: Number(modelForm.brandId) })
      });
      if (!res.ok) throw new Error((await res.json()).error);
      notify(editingId ? 'Model updated.' : 'Model created.');
      resetModelForm();
      fetchData();
    } catch (err: any) { notify(err.message, true); }
    finally { setSubmitting(false); }
  };

  const handleModelDelete = async (id: number) => {
    if (!confirm('Delete this model? Associated parts will be unlinked.')) return;
    try {
      await fetch(`/api/models/${id}`, { method: 'DELETE' });
      notify('Model deleted.');
      fetchData();
    } catch { notify('Failed to delete model.', true); }
  };

  // ── Parts ────────────────────────────────────────────────────────────────
  const resetPartForm = () => {
    setPartForm({ modelId: '', categoryId: '', partNumber: '', name: '', description: '', price: '', stock: '', oemNumber: '', specsJson: '{}', imageUrl: '' });
    setEditingId(null);
  };

  const handlePartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingId ? `/api/parts/${editingId}` : '/api/parts';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...partForm,
          modelId: partForm.modelId ? Number(partForm.modelId) : null,
          categoryId: partForm.categoryId ? Number(partForm.categoryId) : null,
          price: Number(partForm.price),
          stock: Number(partForm.stock),
        })
      });
      if (!res.ok) throw new Error((await res.json()).error);
      notify(editingId ? 'Part updated.' : 'Part created.');
      resetPartForm();
      fetchData();
    } catch (err: any) { notify(err.message, true); }
    finally { setSubmitting(false); }
  };

  const handlePartDelete = async (id: number) => {
    if (!confirm('Delete this part?')) return;
    try {
      await fetch(`/api/parts/${id}`, { method: 'DELETE' });
      notify('Part deleted.');
      fetchData();
    } catch { notify('Failed to delete part.', true); }
  };

  // ── Metrics ──────────────────────────────────────────────────────────────
  const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.totalAmount || 0), 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;

  const inputCls = 'w-full bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-md px-3 py-2 text-sm text-[hsl(var(--text-primary))] placeholder-[hsl(var(--text-secondary)/0.4)] focus:outline-none focus:border-[hsl(var(--neon-blue))] transition-colors font-mono';
  const labelCls = 'block text-xs text-[hsl(var(--text-secondary))] font-mono uppercase tracking-widest mb-1';

  const tabs: { id: TabType; label: string; icon: any; count?: number }[] = [
    { id: 'orders', label: 'Orders', icon: ClipboardList, count: orders.length },
    { id: 'brands', label: 'Brands', icon: Settings, count: brands.length },
    { id: 'models', label: 'Models', icon: Car, count: models.length },
    { id: 'parts', label: 'Parts', icon: Package, count: parts.length },
  ];

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-primary))] py-12 px-4">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <p className="text-xs font-mono text-[hsl(var(--neon-blue))] uppercase tracking-[0.3em] mb-1">
              SYSTEM // SECURE_ADMIN
            </p>
            <h1 className="text-4xl font-black tracking-tight text-[hsl(var(--text-primary))]">
              Logistics Terminal
            </h1>
            <p className="text-sm text-[hsl(var(--text-secondary))] mt-1 font-mono">
              🗄️ Supabase PostgreSQL — Live
            </p>
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2 border border-[hsl(var(--border))] rounded-lg text-[hsl(var(--text-secondary))] hover:border-[hsl(var(--neon-blue))] hover:text-[hsl(var(--neon-blue))] transition-all text-sm font-mono"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            REFRESH DATABASE
          </button>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 flex items-center gap-3 p-4 bg-red-900/20 border border-red-500/40 rounded-lg text-red-400 text-sm font-mono">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
            </motion.div>
          )}
          {successMsg && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 flex items-center gap-3 p-4 bg-green-900/20 border border-green-500/40 rounded-lg text-green-400 text-sm font-mono">
              <ShieldCheck className="w-4 h-4 shrink-0" /> {successMsg}
              <button onClick={() => setSuccessMsg('')} className="ml-auto"><X className="w-3 h-3" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Gross Revenue', value: `$${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: TrendingUp, color: 'text-green-400' },
            { label: 'Pending Orders', value: pendingOrders, icon: ClipboardList, color: 'text-[hsl(var(--neon-blue))]' },
            { label: 'Total Parts', value: parts.length, icon: Package, color: 'text-[hsl(var(--text-primary))]' },
            { label: 'Vehicle Models', value: models.length, icon: Car, color: 'text-[hsl(var(--text-primary))]' },
          ].map((m) => (
            <div key={m.label} className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <m.icon className={cn('w-4 h-4', m.color)} />
                <span className="text-xs font-mono text-[hsl(var(--text-secondary))] uppercase tracking-wider">{m.label}</span>
              </div>
              <div className={cn('text-2xl font-black font-mono', m.color)}>{m.value}</div>
            </div>
          ))}
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Sidebar */}
          <div className="lg:col-span-1 flex flex-row lg:flex-col gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setEditingId(null); }}
                className={cn(
                  'flex items-center gap-2 px-3 py-3 rounded-lg text-sm font-mono transition-all text-left w-full',
                  activeTab === tab.id
                    ? 'bg-[hsl(var(--neon-blue)/0.15)] border border-[hsl(var(--neon-blue)/0.4)] text-[hsl(var(--neon-blue))]'
                    : 'border border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] hover:border-[hsl(var(--neon-blue)/0.3)] hover:text-[hsl(var(--text-primary))]'
                )}
              >
                <tab.icon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="ml-auto text-xs opacity-60">{tab.count}</span>
                )}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="lg:col-span-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
              >

                {/* ── ORDERS TAB ── */}
                {activeTab === 'orders' && (
                  <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl overflow-hidden">
                    <div className="p-5 border-b border-[hsl(var(--border))]">
                      <h2 className="text-base font-mono font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider">Order Logistics</h2>
                    </div>
                    {loading ? (
                      <div className="flex items-center justify-center h-40"><Loader2 className="w-6 h-6 animate-spin text-[hsl(var(--neon-blue))]" /></div>
                    ) : orders.length === 0 ? (
                      <div className="flex items-center justify-center h-40 text-[hsl(var(--text-secondary))] font-mono text-sm">No orders yet.</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] font-mono text-xs uppercase tracking-wider">
                              <th className="text-left p-4">Order ID</th>
                              <th className="text-left p-4">Customer</th>
                              <th className="text-left p-4">Total</th>
                              <th className="text-left p-4">Status</th>
                              <th className="text-left p-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {orders.map((order) => (
                              <tr key={order.id} className="border-b border-[hsl(var(--border)/0.5)] hover:bg-[hsl(var(--neon-blue)/0.03)] transition-colors">
                                <td className="p-4 font-mono text-[hsl(var(--neon-blue))] font-bold">#{order.id}</td>
                                <td className="p-4">
                                  <div className="font-semibold text-[hsl(var(--text-primary))]">{order.customerName || 'N/A'}</div>
                                  <div className="text-xs text-[hsl(var(--text-secondary))] font-mono">{order.customerEmail}</div>
                                </td>
                                <td className="p-4 font-mono font-bold text-green-400">${(order.totalAmount || 0).toFixed(2)}</td>
                                <td className="p-4">
                                  <select
                                    value={order.status}
                                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                    className={cn(
                                      'text-xs font-mono px-2 py-1 rounded border bg-transparent cursor-pointer',
                                      order.status === 'pending' && 'border-blue-400 text-blue-400',
                                      order.status === 'processing' && 'border-yellow-400 text-yellow-400',
                                      order.status === 'shipped' && 'border-green-400 text-green-400',
                                      order.status === 'cancelled' && 'border-red-400 text-red-400',
                                    )}
                                  >
                                    <option value="pending">PENDING</option>
                                    <option value="processing">PROCESSING</option>
                                    <option value="shipped">SHIPPED</option>
                                    <option value="cancelled">CANCELLED</option>
                                  </select>
                                </td>
                                <td className="p-4">
                                  <button onClick={() => setViewingOrder(order)}
                                    className="flex items-center gap-1 text-xs font-mono text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--neon-blue))] transition-colors border border-[hsl(var(--border))] hover:border-[hsl(var(--neon-blue)/0.4)] px-2 py-1 rounded">
                                    <Eye className="w-3 h-3" /> VIEW
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* ── BRANDS TAB ── */}
                {activeTab === 'brands' && (
                  <div className="space-y-6">
                    {/* Form */}
                    <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl p-6">
                      <h2 className="text-base font-mono font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider mb-5">
                        {editingId ? `Editing Brand #${editingId}` : 'Add New Brand'}
                      </h2>
                      <form onSubmit={handleBrandSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className={labelCls}>Brand Name *</label>
                            <input className={inputCls} required placeholder="e.g. Porsche" value={brandForm.name}
                              onChange={e => setBrandForm(f => ({ ...f, name: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>Slug *</label>
                            <input className={inputCls} required placeholder="e.g. porsche" value={brandForm.slug}
                              onChange={e => setBrandForm(f => ({ ...f, slug: e.target.value }))} />
                          </div>
                        </div>
                        {/* Logo Upload */}
                        <div className="mb-5">
                          <ImageUploadZone
                            bucket="brand-logos"
                            currentUrl={brandForm.logoUrl}
                            onUploaded={(url) => setBrandForm(f => ({ ...f, logoUrl: url }))}
                            label="Brand Logo"
                          />
                          <input className={cn(inputCls, 'mt-2')} placeholder="Or paste logo URL..." value={brandForm.logoUrl}
                            onChange={e => setBrandForm(f => ({ ...f, logoUrl: e.target.value }))} />
                        </div>
                        <div className="flex gap-3">
                          <button type="submit" disabled={submitting}
                            className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--neon-blue)/0.15)] border border-[hsl(var(--neon-blue)/0.4)] text-[hsl(var(--neon-blue))] rounded-lg text-sm font-mono hover:bg-[hsl(var(--neon-blue)/0.25)] transition-all disabled:opacity-50">
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            {editingId ? 'UPDATE BRAND' : 'CREATE BRAND'}
                          </button>
                          {editingId && (
                            <button type="button" onClick={resetBrandForm}
                              className="flex items-center gap-2 px-4 py-2 border border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] rounded-lg text-sm font-mono hover:border-red-400 hover:text-red-400 transition-all">
                              <X className="w-4 h-4" /> CANCEL
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                    {/* Table */}
                    <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl overflow-hidden">
                      <div className="p-4 border-b border-[hsl(var(--border))]">
                        <h3 className="text-sm font-mono font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">Manufacturer Logs ({brands.length})</h3>
                      </div>
                      <div className="divide-y divide-[hsl(var(--border)/0.5)]">
                        {brands.map(brand => (
                          <div key={brand.id} className="flex items-center gap-4 p-4 hover:bg-[hsl(var(--neon-blue)/0.03)] transition-colors">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-[hsl(var(--border)/0.3)] shrink-0">
                              {brand.logoUrl ? (
                                <img src={brand.logoUrl} alt={brand.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Settings className="w-4 h-4 text-[hsl(var(--text-secondary))]" /></div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-[hsl(var(--text-primary))] text-sm">{brand.name}</div>
                              <div className="text-xs font-mono text-[hsl(var(--text-secondary))]">{brand.slug}</div>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => { setEditingId(brand.id); setBrandForm({ name: brand.name, slug: brand.slug, logoUrl: brand.logoUrl || '' }); }}
                                className="p-1.5 rounded text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--neon-blue))] hover:bg-[hsl(var(--neon-blue)/0.1)] transition-all">
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => handleBrandDelete(brand.id)}
                                className="p-1.5 rounded text-[hsl(var(--text-secondary))] hover:text-red-400 hover:bg-red-400/10 transition-all">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── MODELS TAB ── */}
                {activeTab === 'models' && (
                  <div className="space-y-6">
                    <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl p-6">
                      <h2 className="text-base font-mono font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider mb-5">
                        {editingId ? `Editing Model #${editingId}` : 'Add New Vehicle Model'}
                      </h2>
                      <form onSubmit={handleModelSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                          <div>
                            <label className={labelCls}>Manufacturer *</label>
                            <select className={inputCls} required value={modelForm.brandId}
                              onChange={e => setModelForm(f => ({ ...f, brandId: e.target.value }))}>
                              <option value="">Select Brand</option>
                              {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Model Name *</label>
                            <input className={inputCls} required placeholder="e.g. 911 GT3" value={modelForm.name}
                              onChange={e => setModelForm(f => ({ ...f, name: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>Slug *</label>
                            <input className={inputCls} required placeholder="e.g. 911-gt3" value={modelForm.slug}
                              onChange={e => setModelForm(f => ({ ...f, slug: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>Year Range *</label>
                            <input className={inputCls} required placeholder="e.g. 2021-Present" value={modelForm.yearRange}
                              onChange={e => setModelForm(f => ({ ...f, yearRange: e.target.value }))} />
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <button type="submit" disabled={submitting}
                            className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--neon-blue)/0.15)] border border-[hsl(var(--neon-blue)/0.4)] text-[hsl(var(--neon-blue))] rounded-lg text-sm font-mono hover:bg-[hsl(var(--neon-blue)/0.25)] transition-all disabled:opacity-50">
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            {editingId ? 'UPDATE MODEL' : 'CREATE MODEL'}
                          </button>
                          {editingId && (
                            <button type="button" onClick={resetModelForm}
                              className="flex items-center gap-2 px-4 py-2 border border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] rounded-lg text-sm font-mono hover:border-red-400 hover:text-red-400 transition-all">
                              <X className="w-4 h-4" /> CANCEL
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                    <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl overflow-hidden">
                      <div className="p-4 border-b border-[hsl(var(--border))]">
                        <h3 className="text-sm font-mono font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">Vehicle Models ({models.length})</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] font-mono text-xs uppercase tracking-wider">
                              <th className="text-left p-4">Model</th>
                              <th className="text-left p-4">Brand</th>
                              <th className="text-left p-4">Years</th>
                              <th className="text-left p-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {models.map(model => {
                              const brand = brands.find(b => b.id === model.brandId);
                              return (
                                <tr key={model.id} className="border-b border-[hsl(var(--border)/0.5)] hover:bg-[hsl(var(--neon-blue)/0.03)] transition-colors">
                                  <td className="p-4 font-semibold text-[hsl(var(--text-primary))]">{model.name}</td>
                                  <td className="p-4 text-[hsl(var(--text-secondary))] font-mono text-xs">{brand?.name || `ID:${model.brandId}`}</td>
                                  <td className="p-4 text-[hsl(var(--text-secondary))] font-mono text-xs">{model.yearRange}</td>
                                  <td className="p-4">
                                    <div className="flex gap-2">
                                      <button onClick={() => { setEditingId(model.id); setModelForm({ brandId: String(model.brandId), name: model.name, slug: model.slug, yearRange: model.yearRange || '' }); }}
                                        className="p-1.5 rounded text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--neon-blue))] hover:bg-[hsl(var(--neon-blue)/0.1)] transition-all">
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button onClick={() => handleModelDelete(model.id)}
                                        className="p-1.5 rounded text-[hsl(var(--text-secondary))] hover:text-red-400 hover:bg-red-400/10 transition-all">
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── PARTS TAB ── */}
                {activeTab === 'parts' && (
                  <div className="space-y-6">
                    <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl p-6">
                      <h2 className="text-base font-mono font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider mb-5">
                        {editingId ? `Editing Part #${editingId}` : 'Add New Part'}
                      </h2>
                      <form onSubmit={handlePartSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div>
                            <label className={labelCls}>Fits Vehicle Model</label>
                            <select className={inputCls} value={partForm.modelId}
                              onChange={e => setPartForm(f => ({ ...f, modelId: e.target.value }))}>
                              <option value="">Universal / Any</option>
                              {models.map(m => {
                                const brand = brands.find(b => b.id === m.brandId);
                                return <option key={m.id} value={m.id}>{brand?.name} {m.name}</option>;
                              })}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Category</label>
                            <select className={inputCls} value={partForm.categoryId}
                              onChange={e => setPartForm(f => ({ ...f, categoryId: e.target.value }))}>
                              <option value="">Select Category</option>
                              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Part SKU *</label>
                            <input className={inputCls} required placeholder="e.g. APX-POR-EX-12345" value={partForm.partNumber}
                              onChange={e => setPartForm(f => ({ ...f, partNumber: e.target.value }))} />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelCls}>Part Name *</label>
                            <input className={inputCls} required placeholder="e.g. Akrapovič Titanium Exhaust" value={partForm.name}
                              onChange={e => setPartForm(f => ({ ...f, name: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>OEM Reference</label>
                            <input className={inputCls} placeholder="OEM part number" value={partForm.oemNumber}
                              onChange={e => setPartForm(f => ({ ...f, oemNumber: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>Retail Price ($) *</label>
                            <input className={inputCls} required type="number" step="0.01" placeholder="0.00" value={partForm.price}
                              onChange={e => setPartForm(f => ({ ...f, price: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>Stock Qty *</label>
                            <input className={inputCls} required type="number" placeholder="0" value={partForm.stock}
                              onChange={e => setPartForm(f => ({ ...f, stock: e.target.value }))} />
                          </div>
                          <div>
                            <label className={labelCls}>Specs JSON</label>
                            <input className={inputCls} placeholder='{"Weight": "1.2kg"}' value={partForm.specsJson}
                              onChange={e => setPartForm(f => ({ ...f, specsJson: e.target.value }))} />
                          </div>
                          <div className="md:col-span-3">
                            <label className={labelCls}>Description</label>
                            <textarea className={cn(inputCls, 'resize-none h-20')} placeholder="Detailed part description..." value={partForm.description}
                              onChange={e => setPartForm(f => ({ ...f, description: e.target.value }))} />
                          </div>
                          {/* Image Upload */}
                          <div className="md:col-span-3">
                            <ImageUploadZone
                              bucket="part-images"
                              currentUrl={partForm.imageUrl}
                              onUploaded={(url) => setPartForm(f => ({ ...f, imageUrl: url }))}
                              label="Part Image (Upload or paste URL)"
                            />
                            <input className={cn(inputCls, 'mt-2')} placeholder="Or paste image URL..." value={partForm.imageUrl}
                              onChange={e => setPartForm(f => ({ ...f, imageUrl: e.target.value }))} />
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <button type="submit" disabled={submitting}
                            className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--neon-blue)/0.15)] border border-[hsl(var(--neon-blue)/0.4)] text-[hsl(var(--neon-blue))] rounded-lg text-sm font-mono hover:bg-[hsl(var(--neon-blue)/0.25)] transition-all disabled:opacity-50">
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            {editingId ? 'UPDATE PART' : 'CREATE PART'}
                          </button>
                          {editingId && (
                            <button type="button" onClick={resetPartForm}
                              className="flex items-center gap-2 px-4 py-2 border border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] rounded-lg text-sm font-mono hover:border-red-400 hover:text-red-400 transition-all">
                              <X className="w-4 h-4" /> CANCEL
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    {/* Parts Table */}
                    <div className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-xl overflow-hidden">
                      <div className="p-4 border-b border-[hsl(var(--border))]">
                        <h3 className="text-sm font-mono font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">Performance Parts ({parts.length})</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] font-mono text-xs uppercase tracking-wider">
                              <th className="text-left p-4">Part</th>
                              <th className="text-left p-4">SKU</th>
                              <th className="text-left p-4">Price</th>
                              <th className="text-left p-4">Stock</th>
                              <th className="text-left p-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {parts.map(part => (
                              <tr key={part.id} className="border-b border-[hsl(var(--border)/0.5)] hover:bg-[hsl(var(--neon-blue)/0.03)] transition-colors">
                                <td className="p-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-[hsl(var(--border)/0.3)] shrink-0">
                                      {part.imageUrl ? (
                                        <img src={part.imageUrl} alt={part.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center"><Package className="w-4 h-4 text-[hsl(var(--text-secondary))]" /></div>
                                      )}
                                    </div>
                                    <div>
                                      <div className="font-semibold text-[hsl(var(--text-primary))] text-xs leading-tight">{part.name}</div>
                                      <div className="text-xs text-[hsl(var(--text-secondary))] font-mono">{part.brandName} · {part.modelName}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4 font-mono text-xs text-[hsl(var(--text-secondary))]">{part.partNumber}</td>
                                <td className="p-4 font-mono font-bold text-green-400">${(part.price || 0).toFixed(2)}</td>
                                <td className="p-4">
                                  <span className={cn(
                                    'px-2 py-0.5 rounded text-xs font-mono font-bold',
                                    part.stock > 5 ? 'bg-green-400/10 text-green-400' :
                                    part.stock > 0 ? 'bg-yellow-400/10 text-yellow-400' :
                                    'bg-red-400/10 text-red-400'
                                  )}>{part.stock}</span>
                                </td>
                                <td className="p-4">
                                  <div className="flex gap-2">
                                    <button onClick={() => {
                                      setEditingId(part.id);
                                      setPartForm({
                                        modelId: String(part.modelId || ''),
                                        categoryId: String(part.categoryId || ''),
                                        partNumber: part.partNumber || '',
                                        name: part.name || '',
                                        description: part.description || '',
                                        price: String(part.price || ''),
                                        stock: String(part.stock || ''),
                                        oemNumber: part.oemNumber || '',
                                        specsJson: typeof part.specsJson === 'string' ? part.specsJson : JSON.stringify(part.specsJson || {}),
                                        imageUrl: part.imageUrl || '',
                                      });
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                      className="p-1.5 rounded text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--neon-blue))] hover:bg-[hsl(var(--neon-blue)/0.1)] transition-all">
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => handlePartDelete(part.id)}
                                      className="p-1.5 rounded text-[hsl(var(--text-secondary))] hover:text-red-400 hover:bg-red-400/10 transition-all">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Order Detail Modal */}
      <AnimatePresence>
        {viewingOrder && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setViewingOrder(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b border-[hsl(var(--border))] flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono text-[hsl(var(--neon-blue))] uppercase tracking-widest">Order Details</p>
                  <h3 className="text-xl font-black text-[hsl(var(--text-primary))]">Order #{viewingOrder.id}</h3>
                </div>
                <button onClick={() => setViewingOrder(null)} className="p-2 rounded-lg hover:bg-[hsl(var(--border)/0.5)] text-[hsl(var(--text-secondary))] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-mono text-[hsl(var(--text-secondary))] uppercase mb-1">Customer</p>
                    <p className="font-semibold text-[hsl(var(--text-primary))]">{viewingOrder.customerName || 'N/A'}</p>
                    <p className="text-sm text-[hsl(var(--text-secondary))]">{viewingOrder.customerEmail}</p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[hsl(var(--text-secondary))] uppercase mb-1">Delivery Address</p>
                    <p className="text-sm text-[hsl(var(--text-primary))]">{viewingOrder.customerAddress || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[hsl(var(--text-secondary))] uppercase mb-1">Order Total</p>
                    <p className="text-2xl font-black font-mono text-green-400">${(viewingOrder.totalAmount || 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[hsl(var(--text-secondary))] uppercase mb-1">Status</p>
                    <span className={cn(
                      'px-3 py-1 rounded font-mono text-xs font-bold uppercase',
                      viewingOrder.status === 'pending' && 'bg-blue-400/10 text-blue-400',
                      viewingOrder.status === 'processing' && 'bg-yellow-400/10 text-yellow-400',
                      viewingOrder.status === 'shipped' && 'bg-green-400/10 text-green-400',
                      viewingOrder.status === 'cancelled' && 'bg-red-400/10 text-red-400',
                    )}>{viewingOrder.status}</span>
                  </div>
                </div>
                {viewingOrder.items?.length > 0 && (
                  <div>
                    <p className="text-xs font-mono text-[hsl(var(--text-secondary))] uppercase mb-3">Committed Parts SKUs</p>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] font-mono text-xs uppercase">
                          <th className="text-left pb-2">SKU</th>
                          <th className="text-left pb-2">Item</th>
                          <th className="text-right pb-2">Qty</th>
                          <th className="text-right pb-2">Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewingOrder.items.map((item: any) => (
                          <tr key={item.id} className="border-b border-[hsl(var(--border)/0.3)]">
                            <td className="py-2 font-mono text-xs text-[hsl(var(--text-secondary))]">{item.partNumber}</td>
                            <td className="py-2 text-[hsl(var(--text-primary))]">{item.partName}</td>
                            <td className="py-2 text-right font-mono">{item.quantity}</td>
                            <td className="py-2 text-right font-mono text-green-400">${(item.priceAtPurchase || 0).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-[hsl(var(--border))]">
                <button onClick={() => setViewingOrder(null)}
                  className="w-full py-2 border border-[hsl(var(--border))] rounded-lg text-[hsl(var(--text-secondary))] font-mono text-sm hover:border-[hsl(var(--neon-blue)/0.4)] hover:text-[hsl(var(--neon-blue))] transition-all">
                  DISMISS SYSTEM OVERLAY
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

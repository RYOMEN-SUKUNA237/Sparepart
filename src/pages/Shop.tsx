import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, ShieldCheck, AlertTriangle, HelpCircle, ShoppingCart, X, Settings, ArrowRight } from 'lucide-react';
import { useApp } from '../components/AppContext';
import { cn } from '../lib/utils';
import { AmbientButton, FitmentGlowIndicator } from '../components/ui';

export default function Shop() {
  const { garageVehicle, setGarageVehicle, addToCart } = useApp();

  // Filter States
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  
  const [selectedBrand, setSelectedBrand] = useState<number | null>(null);
  const [selectedModel, setSelectedModel] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [compatibilityOnly, setCompatibilityOnly] = useState(false);

  // Modal State
  const [activePartDetail, setActivePartDetail] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Initial Fetches
  useEffect(() => {
    fetch('/api/brands').then(r => r.json()).then(setBrands);
    fetch('/api/categories').then(r => r.json()).then(setCategories);
  }, []);

  // Fetch models when brand changes
  useEffect(() => {
    if (selectedBrand) {
      fetch(`/api/models?brandId=${selectedBrand}`).then(r => r.json()).then(setModels);
      setSelectedModel(null);
    } else {
      setModels([]);
      setSelectedModel(null);
    }
  }, [selectedBrand]);

  // Fetch Parts when filters change
  useEffect(() => {
    setLoading(true);
    let url = `/api/parts?`;
    if (selectedBrand) url += `brandId=${selectedBrand}&`;
    if (selectedModel) url += `modelId=${selectedModel}&`;
    if (selectedCategory) url += `categoryId=${selectedCategory}&`;
    if (searchQuery) url += `search=${encodeURIComponent(searchQuery)}&`;

    fetch(url)
      .then(r => r.json())
      .then(data => {
        setParts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [selectedBrand, selectedModel, selectedCategory, searchQuery]);

  // Filter compatibility in frontend if toggle is checked
  const displayedParts = parts.filter(part => {
    if (!compatibilityOnly || !garageVehicle) return true;
    return part.modelId === garageVehicle.modelId;
  });

  const getCompatibilityStatus = (part: any) => {
    if (!garageVehicle) return 'unverified';
    return part.modelId === garageVehicle.modelId ? 'compatible' : 'incompatible';
  };

  const handleApplyGarageFilters = () => {
    if (garageVehicle) {
      setSelectedBrand(garageVehicle.brandId);
      // Wait for models to load then select model
      fetch(`/api/models?brandId=${garageVehicle.brandId}`)
        .then(r => r.json())
        .then(mList => {
          setModels(mList);
          setSelectedModel(garageVehicle.modelId);
        });
    }
  };

  const handleResetFilters = () => {
    setSelectedBrand(null);
    setSelectedModel(null);
    setSelectedCategory(null);
    setSearchQuery('');
    setCompatibilityOnly(false);
  };

  return (
    <div className="min-h-screen bg-transparent py-12">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Editorial Title */}
        <div className="border-b border-[var(--border-color)] pb-8 mb-12">
          <span className="font-mono text-xs text-[var(--color-neon-blue)] tracking-[0.2em] uppercase">MODULE // APEX_SHOP</span>
          <h1 className="font-display text-4xl font-extrabold tracking-tighter uppercase mt-2">
            Aftermarket Performance Catalog
          </h1>
          <p className="font-mono text-xs text-[var(--text-secondary)] mt-2">
            Configure system filters or connect garage telemetry to audit component compatibility.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Left Sidebar: Filters */}
          <div className="space-y-8 lg:col-span-1">
            <div className="bg-black/45 backdrop-blur-md border border-[var(--border-color)] p-6 space-y-6">
              <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-3">
                <h3 className="font-display font-bold text-sm tracking-wide flex items-center gap-2">
                  <Filter size={16} className="text-[var(--color-neon-blue)]" /> FILTERS
                </h3>
                <button 
                  onClick={handleResetFilters}
                  className="font-mono text-[10px] text-[var(--text-secondary)] hover:text-white transition-colors"
                >
                  RESET ALL
                </button>
              </div>

              {/* Connected Telemetry Assist */}
              {garageVehicle ? (
                <div className="border border-[var(--color-neon-blue)] bg-[var(--color-neon-blue-glow)]/5 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-[var(--color-neon-blue)]">
                    <Settings className="animate-spin text-xs" size={14} />
                    <span className="font-mono text-[10px] uppercase font-bold tracking-widest">Active Telemetry Lock</span>
                  </div>
                  <div className="font-display text-xs font-bold text-white">
                    {garageVehicle.brandName} {garageVehicle.modelName}
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <button 
                      onClick={handleApplyGarageFilters}
                      className="w-full text-center bg-[var(--color-neon-blue)] hover:glow-blue text-black font-mono text-[9px] font-bold py-1.5 transition-all"
                    >
                      APPLY CONFIG FILTER
                    </button>
                    <label className="flex items-center gap-2 cursor-pointer font-mono text-[9px] text-[var(--text-secondary)] hover:text-white">
                      <input 
                        type="checkbox" 
                        checked={compatibilityOnly}
                        onChange={e => setCompatibilityOnly(e.target.checked)}
                        className="rounded border-[var(--border-color)] text-[var(--color-neon-blue)] focus:ring-[var(--color-neon-blue)] bg-black/40"
                      />
                      <span>SHOW COMPATIBLE ONLY</span>
                    </label>
                  </div>
                </div>
              ) : (
                <div className="border border-[var(--border-color)] p-4 bg-black/20 text-center font-mono text-[10px] text-[var(--text-secondary)] space-y-2">
                  <span>NO WAREHOUSE TELEMETRY LOCKED</span>
                  <p className="text-[9px] leading-relaxed opacity-75">Connect a vehicle inside the navbar to run fitment simulation.</p>
                </div>
              )}

              {/* Manufacturers dropdown */}
              <div>
                <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">01. Make</label>
                <select 
                  value={selectedBrand || ''}
                  onChange={e => setSelectedBrand(e.target.value ? Number(e.target.value) : null)}
                  className="w-full bg-black/45 border border-[var(--border-color)] px-3 py-2 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white"
                >
                  <option value="">All Makes</option>
                  {brands.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Models dropdown */}
              <div className={cn("transition-opacity", !selectedBrand && "opacity-40 pointer-events-none")}>
                <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">02. Model</label>
                <select 
                  value={selectedModel || ''}
                  disabled={!selectedBrand}
                  onChange={e => setSelectedModel(e.target.value ? Number(e.target.value) : null)}
                  className="w-full bg-black/45 border border-[var(--border-color)] px-3 py-2 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white"
                >
                  <option value="">All Models</option>
                  {models.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              {/* Categories selection */}
              <div>
                <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">03. Category</label>
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  <button 
                    onClick={() => setSelectedCategory(null)}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-xs font-mono transition-colors border",
                      selectedCategory === null 
                        ? "border-[var(--color-neon-blue)] bg-[var(--color-neon-blue-glow)]/10 text-white" 
                        : "border-transparent text-[var(--text-secondary)] hover:text-white"
                    )}
                  >
                    All Categories
                  </button>
                  {categories.map(c => (
                    <button 
                      key={c.id}
                      onClick={() => setSelectedCategory(c.id)}
                      className={cn(
                        "w-full text-left px-3 py-1.5 text-xs font-mono transition-colors border",
                        selectedCategory === c.id 
                          ? "border-[var(--color-neon-blue)] bg-[var(--color-neon-blue-glow)]/10 text-white" 
                          : "border-transparent text-[var(--text-secondary)] hover:text-white"
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Right Main Panel: Search, Fitment check & Grid */}
          <div className="space-y-6 lg:col-span-3">
            
            {/* Search Input bar */}
            <div className="flex gap-4 items-center bg-black/45 backdrop-blur-md border border-[var(--border-color)] p-4">
              <div className="relative flex-grow">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-black/40 border border-[var(--border-color)] pl-11 pr-4 py-2.5 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white" 
                  placeholder="SEARCH CATALOG FILE OR OEM SERIAL..."
                />
              </div>
            </div>

            {/* Catalog Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="animate-pulse bg-[var(--bg-secondary)] border border-[var(--border-color)] h-72" />
                ))}
              </div>
            ) : displayedParts.length === 0 ? (
              <div className="border border-[var(--border-color)] bg-[var(--bg-secondary)] p-12 text-center font-mono text-xs space-y-3">
                <AlertTriangle size={32} className="mx-auto text-[var(--text-secondary)]" />
                <p>NO CATALOG MATCHES FOUND WITHIN APEX WAREHOUSE MATRIX.</p>
                <button 
                  onClick={handleResetFilters}
                  className="text-[var(--color-neon-blue)] hover:underline"
                >
                  DISCONNECT ALL SELECTIONS
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {displayedParts.map((part, index) => {
                  const compStatus = getCompatibilityStatus(part);
                  
                  // Alternating three-column liquid sweep:
                  // Column 0: sweep from Left (x: -120, rotate: -3)
                  // Column 1: sweep from Bottom-Up (y: 120)
                  // Column 2: sweep from Right (x: 120, rotate: 3)
                  const direction = index % 3;
                  const initialProps = direction === 0 
                    ? { opacity: 0, x: -120, y: 0, scale: 0.92, rotate: -3 }
                    : direction === 2
                      ? { opacity: 0, x: 120, y: 0, scale: 0.92, rotate: 3 }
                      : { opacity: 0, x: 0, y: 120, scale: 0.92, rotate: 0 };

                  return (
                    <motion.div 
                      key={part.id} 
                      initial={initialProps}
                      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                      viewport={{ once: false, amount: 0.05 }}
                      transition={{ type: "spring", stiffness: 120, damping: 10, mass: 0.8, delay: (index % 3) * 0.05 }}
                      whileHover={{ 
                        x: [0, -1.5, 1.5, -1.5, 1.5, 0],
                        y: [0, 1.5, -1.5, 1.5, -1.5, 0],
                        transition: { duration: 0.2, ease: "easeInOut", repeat: Infinity } 
                      }}
                      className="border border-[var(--border-color)] bg-black/30 backdrop-blur-sm hover:border-white/20 transition-all flex flex-col h-full group relative"
                    >
                      {/* Compatibility Badge (Top Corner) */}
                      <div className="absolute top-4 left-4 z-10">
                        {compStatus === 'compatible' && (
                          <span className="flex items-center gap-1 font-mono text-[8px] tracking-wider text-black bg-[var(--color-neon-green)] px-1.5 py-0.5 glow-green font-bold">
                            <ShieldCheck size={10} /> FIT
                          </span>
                        )}
                        {compStatus === 'incompatible' && (
                          <span className="flex items-center gap-1 font-mono text-[8px] tracking-wider text-white bg-[var(--color-neon-red)] px-1.5 py-0.5 glow-red font-bold">
                            <AlertTriangle size={10} /> NO FIT
                          </span>
                        )}
                        {compStatus === 'unverified' && (
                          <span className="flex items-center gap-1 font-mono text-[8px] tracking-wider text-[var(--text-secondary)] bg-black/60 border border-[var(--border-color)] px-1.5 py-0.5">
                            <HelpCircle size={10} /> UNVERIFIED
                          </span>
                        )}
                      </div>

                      {/* Stock Badge */}
                      <div className="absolute top-4 right-4 z-10 font-mono text-[8px]">
                        {part.stock > 0 ? (
                          <span className="text-[var(--color-neon-green)] border border-[var(--color-neon-green)]/30 px-1.5 py-0.5 bg-[var(--color-neon-green)]/10">IN STOCK</span>
                        ) : (
                          <span className="text-[var(--color-neon-red)] border border-[var(--color-neon-red)]/30 px-1.5 py-0.5 bg-[var(--color-neon-red)]/10">OUT OF STOCK</span>
                        )}
                      </div>

                      {/* Top Visual Area */}
                      <div className="relative border-b border-[var(--border-color)] bg-black/50 flex items-center justify-center h-44 overflow-hidden group">
                        {part.imageUrl ? (
                          <div className="w-full h-full relative">
                            {/* Ambient glow backdrop */}
                            <div 
                              className="absolute inset-0 bg-cover bg-center opacity-25 blur-md scale-110 transition-transform duration-500 group-hover:scale-120"
                              style={{ backgroundImage: `url(${part.imageUrl})` }}
                            />
                            {/* Main part image */}
                            <img 
                              src={part.imageUrl} 
                              alt={part.name}
                              loading="lazy"
                              className="w-full h-full object-cover relative z-10 transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                            {/* Gradient shadow overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60 z-20 pointer-events-none" />
                          </div>
                        ) : (
                          <svg className="w-12 h-12 text-[var(--text-secondary)] opacity-30 group-hover:opacity-60 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                          </svg>
                        )}
                      </div>

                      {/* Info Area */}
                      <div className="p-5 flex flex-col flex-grow">
                        <div className="font-mono text-[9px] text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                          {part.brandName} &middot; {part.modelName}
                        </div>
                        <h4 className="font-display font-bold text-sm text-white line-clamp-2 min-h-[2.5rem] mb-2">
                          {part.name}
                        </h4>
                        <span className="font-mono text-[9px] text-[var(--color-neon-blue)] mb-4 block">
                          PN // {part.partNumber}
                        </span>

                        <div className="mt-auto flex items-center justify-between border-t border-[var(--border-color)] pt-4">
                          <span className="font-mono text-sm font-bold text-white">
                            ${part.price.toFixed(2)}
                          </span>
                          
                          <div className="flex gap-2">
                            <button 
                              onClick={() => setActivePartDetail(part)}
                              className="border border-[var(--border-color)] p-1.5 hover:border-white transition-colors text-white"
                              title="Specs sheet"
                            >
                              <Settings size={14} />
                            </button>
                            <button 
                              onClick={() => addToCart(part)}
                              disabled={part.stock === 0}
                              className={cn(
                                "flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold transition-all border",
                                part.stock > 0 
                                  ? "bg-[var(--color-neon-blue)] border-[var(--color-neon-blue)] text-black hover:glow-blue cursor-pointer" 
                                  : "border-gray-800 text-gray-600 bg-transparent cursor-not-allowed"
                              )}
                            >
                              <ShoppingCart size={12} /> ADD
                            </button>
                          </div>
                        </div>
                      </div>

                    </motion.div>
                  );
                })}
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Part Specifications Overlay Modal */}
      <AnimatePresence>
        {activePartDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setActivePartDetail(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-10 w-full max-w-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 lg:p-8 shadow-2xl flex flex-col md:flex-row gap-8"
            >
              <button 
                onClick={() => setActivePartDetail(null)}
                className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              {/* Specs visual */}
              <div className="md:w-1/3 flex flex-col justify-between bg-black/40 border border-[var(--border-color)] p-4 relative overflow-hidden group">
                {activePartDetail.imageUrl ? (
                  <div className="w-full flex flex-col items-center">
                    <div className="w-full h-40 overflow-hidden relative border border-[var(--border-color)] rounded mb-4">
                      {/* Ambient background blur */}
                      <div 
                        className="absolute inset-0 bg-cover bg-center opacity-30 blur scale-110"
                        style={{ backgroundImage: `url(${activePartDetail.imageUrl})` }}
                      />
                      <img 
                        src={activePartDetail.imageUrl} 
                        alt={activePartDetail.name}
                        className="w-full h-full object-cover relative z-10"
                      />
                    </div>
                    <div className="w-full">
                      <FitmentGlowIndicator status={getCompatibilityStatus(activePartDetail)} />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-8">
                    <svg className="w-16 h-16 text-[var(--color-neon-blue)] glow-blue p-2 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                    </svg>
                    <FitmentGlowIndicator status={getCompatibilityStatus(activePartDetail)} />
                  </div>
                )}
              </div>

              {/* Technical description */}
              <div className="md:w-2/3 space-y-4">
                <div>
                  <span className="font-mono text-[9px] text-[var(--color-neon-blue)] uppercase tracking-wider">PN // {activePartDetail.partNumber}</span>
                  <h3 className="font-display text-xl font-extrabold text-white mt-1">{activePartDetail.name}</h3>
                  <div className="font-mono text-[10px] text-[var(--text-secondary)] uppercase mt-2">
                    MAKE // {activePartDetail.brandName} &middot; MODEL // {activePartDetail.modelName}
                  </div>
                </div>

                <div className="border-t border-b border-[var(--border-color)] py-4 space-y-3 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">PRICE</span>
                    <span className="text-white font-bold">${activePartDetail.price.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">STOCK AVAILABILITY</span>
                    <span className={cn("font-bold", activePartDetail.stock > 0 ? "text-[var(--color-neon-green)]" : "text-[var(--color-neon-red)]")}>
                      {activePartDetail.stock} UNITS
                    </span>
                  </div>
                  {activePartDetail.oemNumber && (
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">OEM CROSS-REF</span>
                      <span className="text-white">{activePartDetail.oemNumber}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="font-mono text-[10px] text-[var(--text-secondary)] uppercase">TECHNICAL SPECS</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(() => {
                      try {
                        const specs = typeof activePartDetail.specsJson === 'string' 
                          ? JSON.parse(activePartDetail.specsJson) 
                          : activePartDetail.specsJson;
                        return Object.entries(specs || {}).map(([key, val]) => (
                          <div key={key} className="border border-[var(--border-color)] bg-black/20 p-2 font-mono text-[9px]">
                            <div className="text-[var(--text-secondary)] uppercase">{key.replace('_', ' ')}</div>
                            <div className="text-white font-semibold mt-1">{String(val)}</div>
                          </div>
                        ));
                      } catch (e) {
                        return <div className="col-span-2 text-xs font-mono text-[var(--text-secondary)]">Telemetry parse pending.</div>;
                      }
                    })()}
                  </div>
                </div>

                <div className="font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {activePartDetail.description}
                </div>

                <button 
                  onClick={() => { addToCart(activePartDetail); setActivePartDetail(null); }}
                  disabled={activePartDetail.stock === 0}
                  className="w-full bg-[var(--color-neon-blue)] hover:glow-blue text-black font-mono font-bold tracking-widest text-xs py-3 border border-[var(--color-neon-blue)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ADD TO LOGISTICS CART
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

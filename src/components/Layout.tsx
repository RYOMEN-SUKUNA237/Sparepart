import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Hexagon, X, Plus, Minus, Trash2, ShieldAlert, CheckCircle, ChevronRight, Menu } from 'lucide-react';
import { useApp } from './AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { AmbientButton } from './ui';
import { ScrollVideoBg } from './ScrollVideoBg';

export function Layout() {
  const { garageVehicle, setGarageVehicle, cart, removeFromCart, updateCartQuantity, clearCart } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isGarageOpen, setIsGarageOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleNavClick = (targetId: string, e: React.MouseEvent) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const element = document.getElementById(targetId);
      if (element) {
        const offset = 80; // 80px fixed header height
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.scrollY - offset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  };
  
  // Checkout flow state
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [orderStatus, setOrderStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Garage Selector state
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [tempBrandId, setTempBrandId] = useState<number | null>(null);
  const [tempModelId, setTempModelId] = useState<number | null>(null);

  // Fetch brands when garage opens
  useEffect(() => {
    if (isGarageOpen) {
      fetch('/api/brands').then(r => r.json()).then(setBrands);
    }
  }, [isGarageOpen]);

  // Fetch models when brand is selected
  useEffect(() => {
    if (tempBrandId) {
      fetch(`/api/models?brandId=${tempBrandId}`).then(r => r.json()).then(setModels);
      setTempModelId(null);
    } else {
      setModels([]);
    }
  }, [tempBrandId]);

  const handleInitializeGarage = () => {
    if (tempBrandId && tempModelId) {
      const selectedBrand = brands.find(b => b.id === tempBrandId);
      const selectedModel = models.find(m => m.id === tempModelId);
      if (selectedBrand && selectedModel) {
        setGarageVehicle({
          brandId: selectedBrand.id,
          brandName: selectedBrand.name,
          modelId: selectedModel.id,
          modelName: selectedModel.name,
          yearRange: selectedModel.yearRange || 'N/A'
        });
        setIsGarageOpen(false);
        // Reset selections
        setTempBrandId(null);
        setTempModelId(null);
        navigate('/shop');
      }
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerEmail || !customerAddress) {
      setErrorMessage('Please fill in all checkout fields.');
      return;
    }

    setOrderStatus('submitting');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerAddress,
          items: cart.map(item => ({
            partId: item.partId,
            quantity: item.quantity
          }))
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Checkout process failed.');
      }

      setCreatedOrderId(data.orderId);
      setOrderStatus('success');
      clearCart();
      // Clear forms
      setCustomerName('');
      setCustomerEmail('');
      setCustomerAddress('');
    } catch (err: any) {
      setOrderStatus('error');
      setErrorMessage(err.message || 'An unexpected error occurred.');
    }
  };

  const cartItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-[var(--color-neon-blue)] selection:text-white bg-transparent">
      <ScrollVideoBg />
      {/* Global Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-header">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to="/" onClick={handleLogoClick} className="flex items-center gap-3 group">
            <div className="relative">
              <Hexagon className="text-[var(--text-primary)] transition-transform duration-500 group-hover:rotate-90" size={32} />
              <div className="absolute inset-0 glow-blue opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full scale-50" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-xl leading-none tracking-tight">APEX</span>
              <span className="font-mono text-[10px] text-[var(--color-neon-blue)] tracking-[0.3em] uppercase mt-1">Tuning</span>
            </div>
          </Link>
          
          <nav className="hidden md:flex items-center gap-8 font-mono text-xs uppercase tracking-widest text-[var(--text-secondary)]">
            <Link to="/" onClick={(e) => handleNavClick('home', e)} className="hover:text-[var(--text-primary)] transition-colors">Home</Link>
            <Link to="/#about" onClick={(e) => handleNavClick('about', e)} className="hover:text-[var(--text-primary)] transition-colors">Heritage</Link>
            <Link to="/#portfolio" onClick={(e) => handleNavClick('portfolio', e)} className="hover:text-[var(--text-primary)] transition-colors">Builds</Link>
            <Link to="/#shop" onClick={(e) => handleNavClick('shop', e)} className="hover:text-[var(--text-primary)] transition-colors">Parts</Link>
            <Link to="/admin" className="hover:text-[var(--text-primary)] transition-colors text-[var(--color-neon-blue)] font-bold">Admin Panel</Link>
          </nav>

          <div className="flex items-center gap-4">
            {/* Active Garage Vehicle */}
            <button 
              onClick={() => setIsGarageOpen(true)}
              className={cn(
                "hidden lg:flex items-center gap-2 border px-3 py-1.5 bg-black/40 font-mono text-[10px] uppercase tracking-widest transition-all",
                garageVehicle 
                  ? "border-[var(--color-neon-blue)] text-white glow-blue bg-[var(--color-neon-blue-glow)]/10" 
                  : "border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--text-primary)]"
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full", garageVehicle ? "bg-[var(--color-neon-blue)] glow-blue" : "bg-[var(--color-neon-green)] glow-green")}></span>
              <span>{garageVehicle ? `${garageVehicle.brandName} ${garageVehicle.modelName}` : 'No Vehicle Selected'}</span>
            </button>

            {/* Shopping Cart Trigger */}
            <button onClick={() => setIsCartOpen(true)} className="relative group p-2">
              <ShoppingCart size={20} className="text-[var(--text-primary)] group-hover:text-[var(--color-neon-blue)] transition-colors" />
              {cartItemsCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-[var(--color-neon-blue)] glow-blue text-black text-[9px] font-bold flex items-center justify-center rounded-full">
                  {cartItemsCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Trigger */}
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-2 text-white">
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-0 right-0 z-40 bg-[var(--bg-secondary)] border-b border-[var(--border-color)] p-6 md:hidden flex flex-col gap-4 font-mono text-sm uppercase tracking-wider"
          >
            <Link to="/" onClick={(e) => { setIsMobileMenuOpen(false); handleNavClick('home', e); }} className="py-2 text-[var(--text-secondary)] hover:text-white">Home</Link>
            <Link to="/#about" onClick={(e) => { setIsMobileMenuOpen(false); handleNavClick('about', e); }} className="py-2 text-[var(--text-secondary)] hover:text-white">Heritage</Link>
            <Link to="/#portfolio" onClick={(e) => { setIsMobileMenuOpen(false); handleNavClick('portfolio', e); }} className="py-2 text-[var(--text-secondary)] hover:text-white">Builds</Link>
            <Link to="/#shop" onClick={(e) => { setIsMobileMenuOpen(false); handleNavClick('shop', e); }} className="py-2 text-[var(--text-secondary)] hover:text-white">Parts</Link>
            <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="py-2 text-[var(--color-neon-blue)] font-bold">Admin Panel</Link>
            <button 
              onClick={() => { setIsMobileMenuOpen(false); setIsGarageOpen(true); }}
              className="mt-2 text-left py-2 border-t border-[var(--border-color)] text-[var(--color-neon-blue)]"
            >
              Garage: {garageVehicle ? `${garageVehicle.brandName} ${garageVehicle.modelName}` : 'Select Vehicle'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-grow pt-20">
        <Outlet />
      </main>

      {/* Global Footer */}
      <footer className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] py-12 md:py-24">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 text-[var(--text-secondary)]">
          <div className="col-span-1 md:col-span-1">
             <div className="flex items-center gap-3 mb-6">
              <Hexagon className="text-[var(--text-primary)]" size={24} />
              <span className="font-display font-bold text-lg leading-none tracking-tight text-[var(--text-primary)]">APEX</span>
            </div>
            <p className="font-mono text-xs leading-relaxed opacity-70">
              Engineering dominance through precision telemetry and uncompromising material science.
            </p>
          </div>
          <div>
            <h4 className="font-display text-white mb-6">Explore</h4>
            <ul className="space-y-3 font-mono text-xs">
              <li><Link to="/shop" className="hover:text-[var(--color-neon-blue)] transition-colors">Catalog</Link></li>
              <li><Link to="/portfolio" className="hover:text-[var(--color-neon-blue)] transition-colors">Projects</Link></li>
              <li><Link to="/about" className="hover:text-[var(--color-neon-blue)] transition-colors">The Lab</Link></li>
              <li><Link to="/admin" className="hover:text-[var(--color-neon-blue)] transition-colors">Admin Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-white mb-6">Support</h4>
            <ul className="space-y-3 font-mono text-xs">
              <li><a href="#" className="hover:text-[var(--color-neon-blue)] transition-colors">Fitment Guarantee</a></li>
              <li><a href="#" className="hover:text-[var(--color-neon-blue)] transition-colors">Shipping Logistics</a></li>
              <li><a href="#" className="hover:text-[var(--color-neon-blue)] transition-colors">Technical Support</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-white mb-6">System Status</h4>
            <div className="flex items-center gap-3 font-mono text-xs mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-neon-green)] glow-green"></span>
              <span>API ONLINE</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-neon-green)] glow-green"></span>
              <span>INVENTORY CLOUD SYNCED</span>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-12 md:mt-24 pt-8 border-t border-[var(--border-color)] flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="font-mono text-[10px] tracking-widest text-[var(--text-secondary)]">© {new Date().getFullYear()} APEX TUNING LOGISTICS. ALL RIGHTS RESERVED.</p>
          <div className="font-mono text-[10px] tracking-widest flex gap-4">
            <a href="#" className="hover:text-white transition-colors">PRIVACY</a>
            <a href="#" className="hover:text-white transition-colors">TERMS</a>
          </div>
        </div>
      </footer>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            {/* Drawer */}
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-[var(--bg-secondary)] border-l border-[var(--border-color)] shadow-2xl flex flex-col"
            >
              {/* Header */}
              <div className="p-6 border-b border-[var(--border-color)] flex justify-between items-center bg-black/40">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="text-[var(--color-neon-blue)]" size={20} />
                  <h3 className="font-display text-lg font-bold">SHOPPING CART ({cartItemsCount})</h3>
                </div>
                <button onClick={() => { setIsCartOpen(false); setIsCheckingOut(false); setOrderStatus('idle'); }} className="p-1 hover:text-[var(--color-neon-red)] transition-colors">
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-grow overflow-y-auto p-6 space-y-4">
                {orderStatus === 'success' ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <CheckCircle size={64} className="text-[var(--color-neon-green)] glow-green" />
                    <h3 className="font-display text-xl font-bold">ORDER RECEIVED</h3>
                    <p className="font-mono text-xs text-[var(--text-secondary)]">
                      LOGISTICS TELEMETRY INITIATED SUCCESSFULLY.
                    </p>
                    <div className="border border-[var(--border-color)] bg-black/30 p-3 font-mono text-[11px] tracking-wider">
                      ORDER ID: #{createdOrderId}
                    </div>
                    <AmbientButton variant="blue" className="mt-4 w-full" onClick={() => { setIsCartOpen(false); setIsCheckingOut(false); setOrderStatus('idle'); }}>
                      CLOSE SYSTEM
                    </AmbientButton>
                  </div>
                ) : isCheckingOut ? (
                  /* Checkout Form */
                  <form onSubmit={handleCheckoutSubmit} className="space-y-6">
                    <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
                      <button type="button" onClick={() => setIsCheckingOut(false)} className="text-xs font-mono text-[var(--color-neon-blue)] hover:underline">&larr; BACK TO CART</button>
                    </div>

                    <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[var(--color-neon-blue)]">Customer Logistics Matrix</h4>
                    
                    {orderStatus === 'error' && (
                      <div className="p-3 border border-[var(--color-neon-red)] bg-[var(--color-neon-red-glow)]/10 text-[var(--color-neon-red)] font-mono text-xs flex gap-2 items-center">
                        <ShieldAlert size={16} />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">01. Recipient Full Name</label>
                        <input 
                          type="text" 
                          required
                          value={customerName}
                          onChange={e => setCustomerName(e.target.value)}
                          className="w-full bg-black/40 border border-[var(--border-color)] px-4 py-2.5 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white" 
                          placeholder="APEX OPERATIVE"
                        />
                      </div>

                      <div>
                        <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">02. Communication Email</label>
                        <input 
                          type="email" 
                          required
                          value={customerEmail}
                          onChange={e => setCustomerEmail(e.target.value)}
                          className="w-full bg-black/40 border border-[var(--border-color)] px-4 py-2.5 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white" 
                          placeholder="OPERATIVE@APEX.CORP"
                        />
                      </div>

                      <div>
                        <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">03. Physical Delivery Address</label>
                        <textarea 
                          required
                          rows={3}
                          value={customerAddress}
                          onChange={e => setCustomerAddress(e.target.value)}
                          className="w-full bg-black/40 border border-[var(--border-color)] px-4 py-2.5 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white resize-none" 
                          placeholder="BAY ROAD 12, TOKYO WAREHOUSE NODE"
                        />
                      </div>
                    </div>

                    <div className="border-t border-[var(--border-color)] pt-4 space-y-2 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-secondary)]">SUBTOTAL</span>
                        <span>${cartSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-secondary)]">DELIVERY PROTOCOL</span>
                        <span className="text-[var(--color-neon-green)] font-bold">COMPLIMENTARY EXPEDITED</span>
                      </div>
                      <div className="flex justify-between border-t border-[var(--border-color)] pt-2 text-sm font-bold text-white">
                        <span>TOTAL PAYABLE</span>
                        <span className="text-[var(--color-neon-blue)]">${cartSubtotal.toFixed(2)}</span>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={orderStatus === 'submitting'}
                      className="w-full bg-[var(--color-neon-blue)] hover:glow-blue text-black font-mono font-bold tracking-widest text-xs py-3 border border-[var(--color-neon-blue)] transition-all cursor-pointer disabled:opacity-50"
                    >
                      {orderStatus === 'submitting' ? 'COMMITTING TELEMETRY...' : 'AUTHORIZE ORDER LOGISTICS'}
                    </button>
                  </form>
                ) : cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-2 opacity-50 font-mono text-xs">
                    <Hexagon size={48} className="animate-[pulse_2s_infinite]" />
                    <span>SYSTEM INVENTORY HOLDINGS EMPTY</span>
                    <span className="text-[var(--text-secondary)] text-[10px]">Filter parts inside the catalog.</span>
                  </div>
                ) : (
                  /* Cart Items List */
                  <div className="space-y-4">
                    {cart.map(item => (
                      <div key={item.partId} className="border border-[var(--border-color)] p-4 bg-black/20 flex gap-3 relative group">
                        <div className="flex-grow min-w-0">
                          <span className="font-mono text-[9px] text-[var(--color-neon-blue)]">{item.partNumber}</span>
                          <h4 className="font-display font-semibold text-xs text-white truncate pr-6">{item.name}</h4>
                          <span className="font-mono text-xs text-[var(--text-secondary)] block mt-1">${item.price.toFixed(2)}</span>
                          
                          <div className="flex items-center gap-3 mt-3">
                            <div className="flex items-center border border-[var(--border-color)] bg-black/40">
                              <button 
                                onClick={() => updateCartQuantity(item.partId, item.quantity - 1)}
                                className="p-1 px-2 hover:bg-white/10 text-white transition-colors"
                              >
                                <Minus size={10} />
                              </button>
                              <span className="font-mono text-xs px-2 text-white">{item.quantity}</span>
                              <button 
                                onClick={() => updateCartQuantity(item.partId, item.quantity + 1)}
                                className="p-1 px-2 hover:bg-white/10 text-white transition-colors"
                                disabled={item.quantity >= item.stock}
                              >
                                <Plus size={10} />
                              </button>
                            </div>
                            
                            <span className="font-mono text-[9px] text-[var(--text-secondary)]">Stock: {item.stock}</span>
                          </div>
                        </div>

                        <button 
                          onClick={() => removeFromCart(item.partId)}
                          className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--color-neon-red)] transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              {!isCheckingOut && cart.length > 0 && orderStatus !== 'success' && (
                <div className="p-6 border-t border-[var(--border-color)] bg-black/40 space-y-4">
                  <div className="flex justify-between font-mono text-xs text-[var(--text-secondary)]">
                    <span>ESTIMATED LOGISTICS CHARGE</span>
                    <span className="text-[var(--color-neon-green)]">FREE</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="font-mono text-xs text-[var(--text-secondary)]">EST. TOTAL</span>
                    <span className="font-display text-xl font-bold text-white">${cartSubtotal.toFixed(2)}</span>
                  </div>
                  <button 
                    onClick={() => setIsCheckingOut(true)}
                    className="w-full bg-[var(--color-neon-blue)] hover:glow-blue text-black font-mono font-bold tracking-widest text-xs py-3 border border-[var(--color-neon-blue)] transition-all cursor-pointer text-center block"
                  >
                    SECURE CHECKOUT &rarr;
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Garage Selector Modal */}
      <AnimatePresence>
        {isGarageOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsGarageOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-10 w-full max-w-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 lg:p-8 shadow-2xl"
            >
              <button 
                onClick={() => setIsGarageOpen(false)}
                className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <h3 className="font-display text-xl font-bold mb-6 flex items-center gap-2">
                <span className="text-[var(--color-neon-blue)]">::</span> TELEMETRY CONFIGURATOR
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">01. Select Vehicle Manufacturer</label>
                  <select 
                    value={tempBrandId || ''} 
                    onChange={e => setTempBrandId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full bg-black/40 border border-[var(--border-color)] px-4 py-3 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white"
                  >
                    <option value="">-- MANUFACTURERS --</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div className={cn("transition-opacity", !tempBrandId && "opacity-30 pointer-events-none")}>
                  <label className="block font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">02. Select Model Matrix</label>
                  <select 
                    value={tempModelId || ''} 
                    onChange={e => setTempModelId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full bg-black/40 border border-[var(--border-color)] px-4 py-3 font-mono text-xs focus:border-[var(--color-neon-blue)] focus:outline-none text-white"
                  >
                    <option value="">-- SPECIFIC VEHICLE MODELS --</option>
                    {models.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.yearRange})</option>
                    ))}
                  </select>
                </div>

                <div className="border-t border-[var(--border-color)] pt-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
                  {garageVehicle ? (
                    <button 
                      onClick={() => { setGarageVehicle(null); setIsGarageOpen(false); }}
                      className="text-xs font-mono text-[var(--color-neon-red)] hover:underline py-2"
                    >
                      DISCONNECT TELEMETRY (CLEAR VEHICLE)
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-[var(--text-secondary)]">NO ACTIVE SIGNAL LOCK</span>
                  )}

                  <AmbientButton 
                    variant="blue" 
                    onClick={handleInitializeGarage}
                    className={cn(!tempModelId && "opacity-40 pointer-events-none")}
                  >
                    INITIALIZE COMPATIBILITY MATRIX
                  </AmbientButton>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

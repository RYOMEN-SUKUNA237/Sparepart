import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FitmentWidget } from '../components/FitmentWidget';
import { AmbientButton } from '../components/ui';
import { Link, useLocation } from 'react-router-dom';
import Shop from './Shop';
import Portfolio from './Portfolio';
import About from './About';

export default function Home() {
  const [trendingParts, setTrendingParts] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const location = useLocation();

  useEffect(() => {
    fetch('/api/parts').then(r => r.json()).then(setTrendingParts);
    fetch('/api/portfolio').then(r => r.json()).then(setPortfolio);
  }, []);

  // Hash-based smooth scroll logic for Unipage layout
  useEffect(() => {
    const handleHashScroll = () => {
      const hash = window.location.hash || location.hash;
      if (hash) {
        const targetId = hash.substring(1);
        const element = document.getElementById(targetId);
        if (element) {
          setTimeout(() => {
            const offset = 80; // 80px fixed header height
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.scrollY - offset;
            window.scrollTo({
              top: offsetPosition,
              behavior: 'smooth'
            });
          }, 100);
        }
      }
    };

    handleHashScroll();

    window.addEventListener('hashchange', handleHashScroll);
    return () => window.removeEventListener('hashchange', handleHashScroll);
  }, [location.hash]);

  const handleCatalogScroll = (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('shop');
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - offset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  return (
    <div className="w-full">
      {/* Cinematic Hero Section */}
      <section id="home" className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-[var(--bg-primary)]/80 to-transparent" />
        </div>
        
        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <motion.div
               initial={{ opacity: 0, x: -150, rotate: -3 }}
               whileInView={{ opacity: 1, x: 0, rotate: 0 }}
               viewport={{ once: false, amount: 0.1 }}
               transition={{ type: "spring", stiffness: 120, damping: 10, mass: 0.8 }}
            >
              <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tighter leading-tight text-white">
                PRECISION<br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-[var(--text-secondary)]">ENGINEERING.</span>
              </h1>
            </motion.div>
            
            <motion.p 
              className="font-mono text-sm md:text-base text-[var(--text-secondary)] max-w-md leading-relaxed tracking-wide"
              initial={{ opacity: 0, x: -100 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.1 }}
              transition={{ type: "spring", stiffness: 100, damping: 12, mass: 0.8, delay: 0.15 }}
            >
              The ultimate high-performance tuning catalog. 
              Configure your garage. Verify telemetry. Dominate the apex.
            </motion.p>

            <motion.div
               initial={{ opacity: 0, y: 80 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: false, amount: 0.1 }}
               transition={{ type: "spring", stiffness: 120, damping: 10, mass: 0.8, delay: 0.25 }}
            >
              <a href="#shop" onClick={handleCatalogScroll}>
                <AmbientButton variant="blue">
                  EXPLORE CATALOG
                </AmbientButton>
              </a>
            </motion.div>
          </div>

          <motion.div 
            className="hidden lg:block relative"
            initial={{ opacity: 0, x: 150, rotate: 10, scale: 0.85 }}
            whileInView={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.1 }}
            transition={{ type: "spring", stiffness: 110, damping: 9, mass: 0.9 }}
          >
             {/* Abstract Wireframe Art / Graphic */}
             <div className="aspect-square border border-[var(--border-color)] rounded-full relative flex items-center justify-center p-12">
                <div className="absolute inset-0 rounded-full border border-[var(--color-neon-blue)]/20 animate-[spin_60s_linear_infinite]" />
                <div className="absolute inset-8 rounded-full border border-[var(--color-neon-blue)]/10 animate-[spin_40s_linear_infinite_reverse]" />
                <img src="https://images.unsplash.com/photo-1555529733-0e670560f4e1?auto=format&fit=crop&q=80&w=800" alt="Tech" className="w-full h-full object-cover rounded-full opacity-60 grayscale mix-blend-screen" />
             </div>
          </motion.div>
        </div>
      </section>

      {/* Widget Section (Overlaps Hero slightly) */}
      <section id="garage" className="relative z-20 w-full px-6 -mt-32 pb-24">
         <motion.div
            initial={{ opacity: 0, y: 150, scale: 0.92 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.05 }}
            transition={{ type: "spring", stiffness: 120, damping: 10, mass: 0.8 }}
         >
           <FitmentWidget />
         </motion.div>
      </section>

      {/* Trending Parts Panel */}
      <section className="py-24 relative overflow-hidden bg-black/20 border-t border-[var(--border-color)]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div 
            initial={{ opacity: 0, y: -80 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.1 }}
            transition={{ type: "spring", stiffness: 130, damping: 11, mass: 0.7 }}
            className="flex justify-between items-end mb-12"
          >
            <div>
               <h2 className="font-display text-3xl font-bold tracking-tight mb-2 text-white">TELEMETRY: TRENDING</h2>
               <p className="font-mono text-sm text-[var(--text-secondary)]">High-demand components across global nodes.</p>
            </div>
            <a href="#shop" onClick={handleCatalogScroll}>
              <AmbientButton className="hidden md:inline-flex px-6 py-2">VIEW ALL ARCHIVES</AmbientButton>
            </a>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             {trendingParts.length > 0 ? trendingParts.slice(0, 4).map((part, index) => {
               const xOffset = index % 2 === 0 ? -120 : 120;
               const rotationOffset = index % 2 === 0 ? -4 : 4;
               return (
                 <motion.div
                   key={part.id}
                   initial={{ opacity: 0, x: xOffset, rotate: rotationOffset, scale: 0.9 }}
                   whileInView={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
                   viewport={{ once: false, amount: 0.08 }}
                   transition={{ type: "spring", stiffness: 120, damping: 10, mass: 0.8, delay: index * 0.06 }}
                   whileHover={{ 
                     x: [0, -1.5, 1.5, -1.5, 1.5, 0],
                     y: [0, 1.5, -1.5, 1.5, -1.5, 0],
                     transition: { duration: 0.2, ease: "easeInOut", repeat: Infinity } 
                   }}
                   className="h-full"
                 >
                    <a href="#shop" onClick={handleCatalogScroll} className="group border border-[var(--border-color)] bg-black/35 backdrop-blur-sm relative overflow-hidden flex flex-col h-full hover:border-white/20 transition-all">
                      <div className="relative border-b border-[var(--border-color)] bg-black/50 flex items-center justify-center h-44 overflow-hidden">
                        <div className="absolute top-4 right-4 font-mono text-[8px] z-20 text-[var(--color-neon-blue)] border border-[var(--color-neon-blue)]/30 px-2 py-1 bg-black/70 backdrop-blur-sm">IN STOCK</div>
                        {part.imageUrl ? (
                          <div className="w-full h-full relative">
                            {/* Glow background */}
                            <div 
                              className="absolute inset-0 bg-cover bg-center opacity-25 blur-md scale-110 transition-transform duration-500 group-hover:scale-120"
                              style={{ backgroundImage: `url(${part.imageUrl})` }}
                            />
                            {/* Main image */}
                            <img 
                              src={part.imageUrl} 
                              alt={part.name}
                              loading="lazy"
                              className="w-full h-full object-cover relative z-10 transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                            {/* Dark gradient shadow */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60 z-20 pointer-events-none" />
                          </div>
                        ) : (
                          <div className="w-24 h-24 mx-auto my-4 opacity-50 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <svg className="w-16 h-16 text-[var(--text-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                          </div>
                        )}
                      </div>
                     <div className="p-6 flex flex-col flex-grow">
                       <span className="font-mono text-[10px] text-[var(--text-secondary)] mb-2 uppercase tracking-widest">{part.modelName} &middot; {part.categoryName}</span>
                       <h3 className="font-display font-semibold text-lg mb-4 flex-grow text-white">{part.name}</h3>
                       <div className="flex justify-between items-center mt-auto">
                         <span className="font-mono text-sm text-[var(--text-secondary)]">${part.price.toFixed(2)}</span>
                         <span className="text-[var(--text-primary)] group-hover:text-[var(--color-neon-blue)] transition-colors"><ChevronRightIcon /></span>
                       </div>
                     </div>
                   </a>
                 </motion.div>
               );
             }) : (
               [1,2,3,4].map(i => (
                 <div key={i} className="animate-pulse bg-black/20 h-80 border border-[var(--border-color)]" />
               ))
             )}
          </div>
        </div>
      </section>

      {/* Parts / Shop Catalog Section */}
      <section id="shop" className="relative border-t border-[var(--border-color)]">
        <Shop />
      </section>

      {/* Builds / Portfolio Section */}
      <section id="portfolio" className="relative border-t border-[var(--border-color)]">
        <Portfolio />
      </section>

      {/* Heritage / About Section */}
      <section id="about" className="relative border-t border-[var(--border-color)]">
        <About />
      </section>

    </div>
  );
}

function ChevronRightIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
}

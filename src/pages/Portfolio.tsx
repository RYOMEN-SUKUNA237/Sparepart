import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Hexagon, Calendar, Wrench, ChevronRight, Check } from 'lucide-react';
import { useApp } from '../components/AppContext';
import { AmbientButton } from '../components/ui';
import { Link } from 'react-router-dom';

export default function Portfolio() {
  const { addToCart } = useApp();
  const [builds, setBuilds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portfolio')
      .then(r => r.json())
      .then(data => {
        setBuilds(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-transparent py-12">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Title */}
        <div className="border-b border-[var(--border-color)] pb-8 mb-16">
          <span className="font-mono text-xs text-[var(--color-neon-blue)] tracking-[0.2em] uppercase">MODULE // PORTFOLIO_ARCHIVE</span>
          <h1 className="font-display text-4xl font-extrabold tracking-tighter uppercase mt-2">
            Lab-Verified Project Builds
          </h1>
          <p className="font-mono text-xs text-[var(--text-secondary)] mt-2">
            Declassified records of our in-house telemetry test beds and elite customer commissions.
          </p>
        </div>

        {loading ? (
          <div className="space-y-16">
            {[1, 2].map(i => (
              <div key={i} className="animate-pulse bg-[var(--bg-secondary)] border border-[var(--border-color)] h-96" />
            ))}
          </div>
        ) : (
          <div className="space-y-24">
            {builds.map((build, index) => {
              const xOffset = index % 2 === 0 ? -180 : 180;
              const rotateOffset = index % 2 === 0 ? -6 : 6;
              return (
                <motion.div 
                  key={build.id}
                  initial={{ opacity: 0, x: xOffset, rotate: rotateOffset, scale: 0.92 }}
                  whileInView={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
                  viewport={{ once: false, amount: 0.08 }}
                  transition={{ type: "spring", stiffness: 90, damping: 10, mass: 1 }}
                  className={`flex flex-col lg:flex-row gap-12 items-center ${index % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}
                >
                {/* Build Image Showcase */}
                <div className="w-full lg:w-1/2 relative group border border-[var(--border-color)] overflow-hidden">
                  <div className="aspect-[4/3] relative">
                    <img 
                      src={build.imageUrl || 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=800'} 
                      alt={build.title} 
                      className="w-full h-full object-cover grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700 scale-100 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
                  </div>
                  <div className="absolute bottom-4 left-4 font-mono text-[9px] text-[var(--color-neon-blue)] border border-[var(--color-neon-blue)]/30 px-2.5 py-1 bg-black/80 backdrop-blur-sm">
                    TELEMETRY RECORD // {build.slug.toUpperCase()}
                  </div>
                </div>

                {/* Build Documentation */}
                <div className="w-full lg:w-1/2 space-y-6">
                  <div className="flex items-center gap-3">
                    <Hexagon className="text-[var(--color-neon-blue)]" size={24} />
                    <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-white">{build.title}</h2>
                  </div>

                  <p className="font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                    {build.description}
                  </p>

                  {/* Parts List */}
                  <div className="space-y-3">
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-wider block">COMPONENTS INSTALLED</span>
                    
                    {build.parts && build.parts.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {build.parts.map((part: any) => (
                          <div 
                            key={part.id} 
                            className="border border-[var(--border-color)] bg-black/20 p-3 flex flex-col justify-between"
                          >
                            <div>
                              <span className="font-mono text-[8px] text-[var(--color-neon-blue)] block">{part.partNumber}</span>
                              <span className="font-display font-semibold text-xs text-white truncate block">{part.name}</span>
                            </div>
                            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-color)]/50 pt-2">
                              <span className="font-mono text-[10px] text-[var(--text-secondary)]">${part.price.toFixed(2)}</span>
                              
                              {/* Quick link/Add to cart */}
                              <button 
                                onClick={() => addToCart({ ...part, stock: 5 })} // Allow add to cart from portfolio
                                className="font-mono text-[9px] text-[var(--color-neon-blue)] hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                ADD PART <ChevronRight size={10} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="border border-[var(--border-color)] border-dashed p-4 text-center font-mono text-[10px] text-[var(--text-secondary)]">
                        No custom components logged. Standard configuration intact.
                      </div>
                    )}
                  </div>

                  <div className="pt-4">
                    <Link to="/shop">
                      <AmbientButton variant="blue" className="w-full sm:w-auto">
                        BROWSE SHOP CATALOG
                      </AmbientButton>
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
          </div>
        )}

      </div>
    </div>
  );
}

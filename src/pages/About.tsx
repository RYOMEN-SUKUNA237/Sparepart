import { motion } from 'motion/react';
import { ShieldCheck, Truck, Cog, Maximize, Activity, Globe } from 'lucide-react';
import { cn } from '../lib/utils';

export default function About() {
  const milestones = [
    { year: '2014', title: 'Foundation', description: 'Established as an underground telemetry and fabrication lab focusing on forced induction.' },
    { year: '2016', title: 'Carbon Initiative', description: 'Partnered with aerospace suppliers to introduce dry carbon aerodynamics.' },
    { year: '2019', title: 'Global Logistics', description: 'Opened fulfillment nodes in EU and NA, achieving 48-hour delivery margins.' },
    { year: '2023', title: 'Apex Platform', description: 'Launched the hyper-accurate garage telemetry validation system.' },
  ];

  const commitments = [
    { icon: ShieldCheck, title: 'Authenticity Guarantee', desc: '100% genuine parts heavily serialized and verifiable on delivery.' },
    { icon: Activity, title: '24/7 Specialist Support', desc: 'Direct comms with track-experienced technicians, not bots.' },
    { icon: Maximize, title: 'Precision Metrics', desc: 'Guaranteed fitment validated against OEM dimensional data matrices.' },
    { icon: Globe, title: 'Global Node Network', desc: 'Distributed warehousing ensures minimal transport latency.' }
  ];

  return (
    <div className="w-full bg-transparent">
      {/* Editorial Header */}
      <header className="pt-32 pb-24 px-6 border-b border-[var(--border-color)] relative overflow-hidden bg-black/40 backdrop-blur-sm">
         <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(var(--color-neon-blue) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
         
         <div className="max-w-4xl mx-auto relative z-10">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tighter mb-8 uppercase">
                Engineering <br/> 
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-[var(--text-secondary)]">Pedigree.</span>
              </h1>
            </motion.div>
            
            <motion.p 
              className="font-mono text-base md:text-xl text-[var(--text-secondary)] leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.8 }}
            >
              APEX Tuning was born from a singular obsession: eliminating the perimeter between track dominance and street legality. We do not just distribute parts; we curate a heavily audited matrix of high-performance physical assets.
            </motion.p>
         </div>
      </header>

      {/* Core Commitments Grid */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <h2 className="font-display text-2xl font-bold mb-12">OPERATIONAL PROTOCOLS</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--border-color)] border border-[var(--border-color)]">
          {commitments.map((item, i) => {
             // Sweep from four distinct directions: Left, Right, Bottom-Up, Top-Down
             const initialProps = i === 0 
               ? { opacity: 0, x: -150, y: 0, scale: 0.92, rotate: -4 }
               : i === 1 
                 ? { opacity: 0, x: 150, y: 0, scale: 0.92, rotate: 4 }
                 : i === 2
                   ? { opacity: 0, x: 0, y: 150, scale: 0.92, rotate: 0 }
                   : { opacity: 0, x: 0, y: -150, scale: 0.92, rotate: 0 };
             return (
               <motion.div 
                 key={i} 
                 className="bg-black/20 p-12 hover:bg-black/45 transition-colors group backdrop-blur-sm"
                 initial={initialProps}
                 whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                 viewport={{ once: false, amount: 0.05 }}
                 transition={{ type: "spring", stiffness: 120, damping: 10, mass: 0.8, delay: i * 0.05 }}
               >
                 <div className="mb-8 p-4 rounded-full bg-[var(--bg-secondary)] inline-flex items-center justify-center border border-[var(--border-color)] group-hover:border-[var(--color-neon-blue)] group-hover:glow-blue transition-all">
                   <item.icon size={32} className="text-[var(--text-primary)] group-hover:text-[var(--color-neon-blue)] transition-colors" />
                 </div>
                 <h3 className="font-display text-xl font-semibold mb-4">{item.title}</h3>
                 <p className="font-mono text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
               </motion.div>
             );
          })}
        </div>
      </section>

      {/* Animated History Timeline */}
      <section className="py-24 border-t border-[var(--border-color)] bg-black/30">
        <div className="max-w-4xl mx-auto px-6">
           <h2 className="font-display text-2xl font-bold mb-16 text-center">CHRONOLOGY</h2>
           
           <div className="relative border-l border-[var(--border-color)] ml-4 md:ml-1/2 md:translate-x-1/2 space-y-16">
              {milestones.map((ms, i) => {
                const xOffset = i % 2 === 0 ? -200 : 200;
                const rotateOffset = i % 2 === 0 ? -8 : 8;
                return (
                  <motion.div 
                    key={i}
                    className="relative pl-8 md:pl-0"
                    initial={{ opacity: 0, x: xOffset, rotate: rotateOffset, scale: 0.85 }}
                    whileInView={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
                    viewport={{ once: false, amount: 0.08 }}
                    // High-energy low-damping spring creates a superb physical "settling oscillation" (vibration)
                    transition={{ type: "spring", stiffness: 140, damping: 8, mass: 1 }}
                  >
                    <div className="absolute left-[-5px] md:left-[-5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-[var(--color-neon-blue)] glow-blue rounded-full" />
                    
                    <div className={cn(
                      "bg-black/50 backdrop-blur-sm p-8 border border-[var(--border-color)] md:w-[400px]",
                      i % 2 === 0 ? "md:-translate-x-[440px]" : "md:translate-x-8"
                    )}>
                       <span className="font-mono text-[10px] text-[var(--color-neon-blue)] tracking-widest uppercase block mb-4">YEAR // {ms.year}</span>
                       <h3 className="font-display text-xl font-bold mb-3">{ms.title}</h3>
                       <p className="font-mono text-sm text-[var(--text-secondary)]">{ms.description}</p>
                    </div>
                  </motion.div>
                );
              })}
           </div>
        </div>
      </section>

    </div>
  );
}

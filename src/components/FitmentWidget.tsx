import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { AmbientButton } from './ui';
import { useApp } from './AppContext';
import { useNavigate } from 'react-router-dom';

export function FitmentWidget() {
  const { setGarageVehicle } = useApp();
  const navigate = useNavigate();

  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  
  const [selectedBrand, setSelectedBrand] = useState<number | null>(null);
  const [selectedModel, setSelectedModel] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/brands').then(r => r.json()).then(setBrands);
  }, []);

  useEffect(() => {
    if (selectedBrand) {
      fetch(`/api/models?brandId=${selectedBrand}`).then(r => r.json()).then(setModels);
      setSelectedModel(null);
    } else {
      setModels([]);
    }
  }, [selectedBrand]);

  const handleInitialize = () => {
    if (selectedBrand && selectedModel) {
      const brand = brands.find(b => b.id === selectedBrand);
      const model = models.find(m => m.id === selectedModel);
      if (brand && model) {
        setGarageVehicle({
          brandId: brand.id,
          brandName: brand.name,
          modelId: model.id,
          modelName: model.name,
          yearRange: model.yearRange || 'N/A'
        });
        navigate('/shop');
      }
    }
  };

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 lg:p-10 w-full max-w-4xl mx-auto shadow-2xl relative overflow-hidden backdrop-blur-md">
      {/* Decorative Grid Background */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(var(--text-primary) 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
           
      <div className="relative z-10">
        <h3 className="font-display text-2xl font-semibold mb-6 flex items-center gap-2">
          <span className="text-[var(--color-neon-blue)]">::</span> Garage Configuration
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Brand Selection */}
          <div>
            <label className="block font-mono text-xs text-[var(--text-secondary)] mb-2 uppercase tracking-widest">01. Select Make</label>
            <div className="space-y-2">
              {brands.map(b => (
                <button 
                  key={b.id}
                  onClick={() => setSelectedBrand(b.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 border transition-all flex justify-between items-center",
                    selectedBrand === b.id 
                      ? "border-[var(--color-neon-blue)] bg-[var(--color-neon-blue-glow)] text-[var(--color-white)] glow-blue" 
                      : "border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {b.name}
                  {selectedBrand === b.id && <ChevronRight size={16} className="text-[var(--color-neon-blue)]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Model Selection */}
          <div className={cn("transition-opacity duration-300", !selectedBrand && "opacity-30 pointer-events-none")}>
            <label className="block font-mono text-xs text-[var(--text-secondary)] mb-2 uppercase tracking-widest">02. Select Model</label>
            <div className="space-y-2">
              {models.map(m => (
                <button 
                  key={m.id}
                  onClick={() => setSelectedModel(m.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 border transition-all flex justify-between items-center",
                    selectedModel === m.id 
                      ? "border-[var(--color-neon-blue)] bg-[var(--color-neon-blue-glow)] text-[var(--color-white)] glow-blue" 
                      : "border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <div className="flex flex-col">
                    <span>{m.name}</span>
                    <span className="text-xs opacity-60 font-mono mt-1">{m.yearRange}</span>
                  </div>
                  {selectedModel === m.id && <ChevronRight size={16} className="text-[var(--color-neon-blue)]" />}
                </button>
              ))}
              {selectedBrand && models.length === 0 && (
                <div className="px-4 py-3 border border-[var(--border-color)] text-[var(--text-secondary)] text-sm font-mono italic">
                  No models found.
                </div>
              )}
            </div>
          </div>

          {/* Action */}
          <div className={cn("flex flex-col justify-end transition-opacity duration-300", !selectedModel && "opacity-30 pointer-events-none")}>
             <label className="block font-mono text-xs text-[var(--text-secondary)] mb-2 uppercase tracking-widest">03. Enter Garage</label>
             <div className="h-[calc(100%-1.5rem)] border border-[var(--border-color)] flex flex-col items-center justify-center p-6 bg-black/20">
                <span className="text-center text-sm text-[var(--text-secondary)] mb-6 font-mono">
                  Lock in telemetry to filter parts.
                </span>
                <AmbientButton variant="blue" className="w-full" onClick={handleInitialize}>
                  INITIALIZE
                </AmbientButton>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

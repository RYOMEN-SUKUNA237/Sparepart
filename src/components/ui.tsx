import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, ShieldCheck, XCircle, Search, Beaker, Zap, Activity } from 'lucide-react';
import { cn } from '../lib/utils';

interface FitmentState {
  status: 'idle' | 'evaluating' | 'compatible' | 'incompatible' | 'unverified';
}

export function FitmentGlowIndicator({ status }: { status: FitmentState['status'] }) {
  let indicatorColor = 'var(--bg-secondary)'; // idle
  let glowClass = '';
  let Icon = Settings;

  if (status === 'evaluating') {
    indicatorColor = 'var(--text-secondary)';
    glowClass = 'glow-blue';
    Icon = Activity;
  } else if (status === 'compatible') {
    indicatorColor = 'var(--color-neon-green)';
    glowClass = 'glow-green';
    Icon = ShieldCheck;
  } else if (status === 'incompatible') {
    indicatorColor = 'var(--color-neon-red)';
    glowClass = 'glow-red';
    Icon = XCircle;
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <motion.div
        animate={status === 'evaluating' ? { scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] } : {}}
        transition={status === 'evaluating' ? { duration: 1.5, repeat: Infinity } : { duration: 0.3 }}
        className={cn(
          "w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 border border-[var(--border-color)]",
          glowClass,
          status !== 'idle' ? 'bg-[var(--bg-secondary)]' : 'bg-transparent'
        )}
      >
        <Icon 
          size={40} 
          color={indicatorColor} 
          className={status === 'evaluating' ? 'animate-spin' : ''} 
        />
      </motion.div>
      <div className="font-mono text-sm tracking-widest uppercase">
        {status === 'idle' && 'Select parts to verify'}
        {status === 'evaluating' && 'Evaluating Telemetry...'}
        {status === 'compatible' && <span className="text-[var(--color-neon-green)]">Guaranteed Fit</span>}
        {status === 'incompatible' && <span className="text-[var(--color-neon-red)]">Not Compatible</span>}
        {status === 'unverified' && <span className="text-[var(--text-secondary)]">Fitment Unverified</span>}
      </div>
    </div>
  );
}

export function AmbientButton({ children, onClick, className, variant = 'blue' }: { children: React.ReactNode, onClick?: () => void, className?: string, variant?: 'blue'|'green'|'red' }) {
  const glowVariants = {
    blue: 'hover:glow-blue border-[var(--color-neon-blue)] text-[var(--color-neon-blue)]',
    green: 'hover:glow-green border-[var(--color-neon-green)] text-[var(--color-neon-green)]',
    red: 'hover:glow-red border-[var(--color-neon-red)] text-[var(--color-neon-red)]',
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        "relative overflow-hidden px-8 py-3 border font-mono tracking-wider text-sm transition-all duration-300 ease-out group",
        glowVariants[variant],
        className
      )}
    >
      <span className="relative z-10 block">{children}</span>
      <div className={cn(
        "absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300",
        variant === 'blue' && "bg-[var(--color-neon-blue)]",
        variant === 'green' && "bg-[var(--color-neon-green)]",
        variant === 'red' && "bg-[var(--color-neon-red)]"
      )} />
    </button>
  );
}

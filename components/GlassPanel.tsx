// components/GlassPanel.tsx
'use client';
import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/cn';

interface GlassPanelProps extends HTMLMotionProps<'div'> {
  glow?: boolean;
}

export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(
  ({ className, glow, children, ...props }, ref) => (
    <motion.div
      ref={ref}
      className={cn('schale-panel p-4', glow && 'shadow-glow', className)}
      {...props}
    >
      {children}
    </motion.div>
  ),
);
GlassPanel.displayName = 'GlassPanel';

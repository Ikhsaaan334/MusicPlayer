// components/Toaster.tsx
'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { create } from 'zustand';
import { useEffect, useCallback } from 'react';

interface Toast {
  id: number;
  message: string;
}
interface ToastState {
  toasts: Toast[];
  push: (m: string) => void;
  remove: (id: number) => void;
}

export const useToast = create<ToastState>((set) => ({
  toasts: [],
  push: (message) =>
    set((s) => ({
      toasts: [...s.toasts, { id: Date.now() + Math.random(), message }],
    })),
  remove: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),
}));

export function toast(message: string) {
  useToast.getState().push(message);
}

function ToastItem({ t, onDone }: { t: Toast; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 4000);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="schale-panel px-4 py-2 text-sm"
    >
      {t.message}
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useToast((s) => s.toasts);
  const remove = useToast((s) => s.remove);
  const stableRemove = useCallback(
    (id: number) => remove(id),
    [remove],
  );

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} t={t} onDone={() => stableRemove(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

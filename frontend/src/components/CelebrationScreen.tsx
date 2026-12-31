import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { FireworksVideo } from './FireworksVideo';
import type { Quote } from '../types';

export function CelebrationScreen({
  year,
  quote,
  fireworks,
  onExitDemo,
}: {
  year: number;
  quote: Quote | null;
  fireworks: boolean;
  onExitDemo?: () => void;
}) {
  return (
    <motion.main className="celebration" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <FireworksVideo enabled={fireworks} />
      {onExitDemo && (
        <button className="exit-demo-button" type="button" onClick={onExitDemo} aria-label="Exit demo">
          <X size={18} /> Exit demo
        </button>
      )}
      <div className="celebration-content">
        <motion.p initial={{ y: 15, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }} className="celebration-kicker">
          <span /> Welcome the future <span />
        </motion.p>
        <motion.h1 initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1 }}>
          HAPPY NEW YEAR!
        </motion.h1>
        <motion.div className="celebration-year" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>{year}</motion.div>
        {quote ? (
          <motion.blockquote initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.85 }}>
            <span>“</span>{quote.text}<span>”</span>
          </motion.blockquote>
        ) : <p className="quote-loading">Preparing your personal message…</p>}
      </div>
    </motion.main>
  );
}

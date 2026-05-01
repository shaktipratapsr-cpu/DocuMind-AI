import { useMemo } from 'react';
import { motion } from 'framer-motion';

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, terms }) {
  const highlighted = useMemo(() => {
    const cleaned = [...new Set((terms || []).map((t) => t.trim()).filter(Boolean))];
    if (!cleaned.length) return [{ text, match: false }];
    const regex = new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi');
    const parts = text.split(regex);
    return parts.filter(Boolean).map((part) => ({
      text: part,
      match: cleaned.some((t) => t.toLowerCase() === part.toLowerCase()),
    }));
  }, [terms, text]);

  return (
    <>
      {highlighted.map((part, i) =>
        part.match ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>
      )}
    </>
  );
}

export default function ContextCard({ source, relevantTerms, index }) {
  const scorePercent = Math.round(source.score * 100);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.08 }}
      whileHover={{ scale: 1.01, y: -2 }}
      className="rounded-xl border border-surface-700/40 bg-surface-800/40
                 hover:bg-surface-800/60 hover:border-surface-600/50
                 transition-all duration-300 p-4 group"
    >
      {/* Meta row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-primary-500/20 text-primary-400
                           text-xs font-bold flex items-center justify-center">
            {source.rank}
          </span>
          <span className="text-xs font-medium text-surface-400">
            Excerpt #{source.rank}
          </span>
        </div>

        {/* Score badge */}
        <div className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
          scorePercent >= 50
            ? 'bg-accent-500/15 text-accent-400'
            : scorePercent >= 25
              ? 'bg-amber-500/15 text-amber-400'
              : 'bg-surface-700/50 text-surface-400'
        }`}>
          {scorePercent}% match
        </div>
      </div>

      {/* Chunk text */}
      <p className="text-sm leading-relaxed text-surface-300 m-0 line-clamp-6 group-hover:line-clamp-none transition-all">
        <HighlightedText text={source.text} terms={relevantTerms} />
      </p>
    </motion.article>
  );
}

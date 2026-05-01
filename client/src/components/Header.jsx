/* ============================================================
   Header — App branding with "Powered by AI" badge
   ============================================================ */
import { motion } from 'framer-motion';

export default function Header() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex items-center justify-between px-6 py-4"
    >
      {/* Logo & Brand */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-primary-500/25">
            D
          </div>
          <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-accent-400 rounded-full border-2 border-surface-950" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight leading-none">
            DocuMind <span className="text-primary-400">AI</span>
          </h1>
          <p className="text-[11px] text-surface-400 tracking-wide">
            Intelligent PDF Analysis
          </p>
        </div>
      </div>

      {/* AI Badge */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full
                   bg-gradient-to-r from-primary-500/15 to-accent-500/15
                   border border-primary-500/20"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-400" />
        </span>
        <span className="text-xs font-semibold text-primary-300">
          Powered by AI
        </span>
      </motion.div>
    </motion.header>
  );
}

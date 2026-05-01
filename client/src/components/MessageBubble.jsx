import { motion } from 'framer-motion';

export default function MessageBubble({ message, index }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`
        max-w-[85%] rounded-2xl px-4 py-3
        ${isUser
          ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white rounded-br-md shadow-lg shadow-primary-500/20'
          : 'bg-surface-800/60 border border-surface-700/50 text-surface-200 rounded-bl-md'
        }
      `}>
        <span className={`text-[10px] font-bold uppercase tracking-widest block mb-1 ${isUser ? 'text-primary-200' : 'text-surface-500'}`}>
          {isUser ? 'You' : '🤖 DocuMind'}
        </span>
        <p className="text-sm leading-relaxed whitespace-pre-wrap m-0">
          {message.content}
        </p>
      </div>
    </motion.div>
  );
}

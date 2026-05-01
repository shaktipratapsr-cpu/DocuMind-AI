import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageBubble from './MessageBubble';

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex justify-start"
    >
      <div className="bg-surface-800/60 border border-surface-700/50 rounded-2xl rounded-bl-md px-5 py-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-surface-500 block mb-2">
          🤖 DocuMind
        </span>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-primary-400"
              style={{
                animation: `typing-bounce 1.2s ease-in-out ${i * 0.15}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function ChatWindow({
  messages,
  loading,
  question,
  setQuestion,
  onAsk,
  activeDocId,
  error,
}) {
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const isReady = !!activeDocId;

  return (
    <motion.section
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="flex flex-col rounded-2xl border border-white/[0.08]
                 bg-gradient-to-br from-white/[0.06] to-white/[0.02]
                 backdrop-blur-xl overflow-hidden"
      style={{ height: 'calc(100vh - 280px)', minHeight: '480px' }}
    >
      {/* Chat Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-surface-700/40">
        <div>
          <h2 className="text-base font-bold text-white">Chat</h2>
          <p className="text-xs text-surface-400">Ask questions about your PDF</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
          loading
            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
            : isReady
              ? 'bg-accent-500/15 text-accent-400 border border-accent-500/20'
              : 'bg-surface-700/50 text-surface-400 border border-surface-600/30'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${
            loading ? 'bg-amber-400 animate-pulse' : isReady ? 'bg-accent-400' : 'bg-surface-500'
          }`} />
          {loading ? 'Thinking...' : isReady ? 'Ready' : 'Upload a PDF'}
        </div>
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-4 mt-3 px-4 py-3 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-400 text-sm flex items-start gap-2"
          >
            <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && !loading ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-surface-800/50 border border-surface-700/40 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
              </svg>
            </div>
            <p className="text-surface-400 text-sm font-medium">
              {isReady ? 'Ask your first question' : 'Upload a PDF to start chatting'}
            </p>
            <p className="text-surface-500 text-xs mt-1">
              {isReady ? 'Your answers come directly from the uploaded document' : 'Documents are analyzed with AI for accurate answers'}
            </p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <MessageBubble key={msg.id} message={msg} index={i} />
          ))
        )}

        <AnimatePresence>
          {loading && <TypingIndicator />}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </div>

      {/* Input Area */}
      <form
        onSubmit={onAsk}
        className="px-4 pb-4 pt-2 border-t border-surface-700/30"
      >
        <div className="flex items-end gap-2 rounded-xl bg-surface-800/50 border border-surface-700/40 p-2 focus-within:border-primary-500/40 transition-colors">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (isReady && !loading && question.trim()) {
                  onAsk(e);
                }
              }
            }}
            placeholder={isReady ? 'Ask a question about your PDF...' : 'Upload a PDF first'}
            disabled={!isReady || loading}
            rows={1}
            className="flex-1 bg-transparent text-sm text-surface-200 placeholder-surface-500
                       resize-none outline-none px-2 py-2 max-h-32 disabled:opacity-40"
          />
          <motion.button
            type="submit"
            disabled={!isReady || loading || !question.trim()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2.5 rounded-lg bg-primary-500 text-white
                       disabled:opacity-30 disabled:cursor-not-allowed
                       hover:bg-primary-400 transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </motion.button>
        </div>
        <p className="text-[10px] text-surface-500 mt-1.5 px-1">
          Press Enter to send • Shift+Enter for new line
        </p>
      </form>
    </motion.section>
  );
}

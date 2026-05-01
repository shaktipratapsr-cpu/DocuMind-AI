import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from './components/Header';
import UploadBox from './components/UploadBox';
import ChatWindow from './components/ChatWindow';
import ContextCard from './components/ContextCard';

const SESSION_KEY = 'pdf-question-answerer-session-id';

export default function App() {
  const [sessionId, setSessionId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [activeDocId, setActiveDocId] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState([]);
  const [relevantTerms, setRelevantTerms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  const activeDocument = documents.find((d) => d.id === activeDocId);
  const messages = activeDocument?.messages || [];

  // Restore session on mount
  useEffect(() => {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(SESSION_KEY, id);
    }
    setSessionId(id);
    loadSession(id);
  }, []);

  async function loadSession(sid) {
    try {
      const res = await fetch(`/api/session/${sid}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load session.');
      setDocuments(data.documents || []);
      setActiveDocId(data.activeDocId || data.documents?.[0]?.id || '');
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) { setError('Please choose a PDF file first.'); return; }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) { setError('Only PDF files are allowed.'); return; }

    setUploading(true);
    setError('');
    setAnswer('');
    setSources([]);
    setRelevantTerms([]);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('sessionId', sessionId);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed.');
      setDocuments(data.documents || []);
      setActiveDocId(data.activeDocId || data.uploadedDocument?.id || '');
      fileInputRef.current.value = '';
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSwitchDocument(nextDocId) {
    if (!nextDocId || nextDocId === activeDocId) return;
    setActiveDocId(nextDocId);
    setError('');
    try {
      const res = await fetch('/api/session/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, docId: nextDocId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to switch documents.');
      setDocuments(data.documents || []);
      setActiveDocId(data.activeDocId || nextDocId);
      setAnswer('');
      setSources([]);
      setRelevantTerms([]);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleAsk(event) {
    event.preventDefault();
    if (!activeDocId) { setError('Upload a PDF before asking questions.'); return; }
    const trimmed = question.trim();
    if (!trimmed) { setError('Type a question first.'); return; }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, docId: activeDocId, question: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to generate an answer.');
      setDocuments(data.session?.documents || []);
      setActiveDocId(data.session?.activeDocId || activeDocId);
      setAnswer(data.answer || '');
      setSources(data.sources || []);
      setRelevantTerms(data.relevantTerms || []);
      setQuestion('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface-950">
      {/* Ambient background orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-500/8 rounded-full blur-[120px] animate-float" />
        <div className="absolute top-1/3 -right-40 w-80 h-80 bg-accent-500/6 rounded-full blur-[100px] animate-float-delayed" />
        <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-primary-700/5 rounded-full blur-[80px]" />
      </div>

      {/* App content */}
      <div className="relative z-10 max-w-[1400px] mx-auto">
        <Header />

        <div className="px-4 md:px-6 pb-8 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5">
          {/* Upload section spans full width */}
          <UploadBox
            fileInputRef={fileInputRef}
            uploading={uploading}
            onUpload={handleUpload}
            activeDocument={activeDocument}
            documents={documents}
            activeDocId={activeDocId}
            onSwitchDocument={handleSwitchDocument}
            sessionId={sessionId}
          />

          {/* Chat panel */}
          <ChatWindow
            messages={messages}
            loading={loading}
            question={question}
            setQuestion={setQuestion}
            onAsk={handleAsk}
            activeDocId={activeDocId}
            error={error}
          />

          {/* Context / Sources panel */}
          <motion.section
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="rounded-2xl border border-white/[0.08]
                       bg-gradient-to-br from-white/[0.06] to-white/[0.02]
                       backdrop-blur-xl overflow-hidden flex flex-col"
            style={{ height: 'calc(100vh - 280px)', minHeight: '480px' }}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-surface-700/40">
              <h2 className="text-base font-bold text-white">PDF Context</h2>
              <p className="text-xs text-surface-400">
                Top relevant excerpts from your document
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {/* Latest answer */}
              <AnimatePresence>
                {answer && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-xl bg-primary-500/8 border border-primary-500/15"
                  >
                    <p className="text-xs font-bold uppercase tracking-widest text-primary-400 mb-2">
                      Latest Answer
                    </p>
                    <p className="text-sm text-surface-200 leading-relaxed m-0 whitespace-pre-wrap">
                      {answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Source chunks */}
              {sources.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-surface-400 px-1">
                    Source Excerpts
                  </p>
                  {sources.map((src, i) => (
                    <ContextCard
                      key={`${src.rank}-${src.score}`}
                      source={src}
                      relevantTerms={relevantTerms}
                      index={i}
                    />
                  ))}
                </div>
              ) : (
                !answer && (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6">
                    <div className="w-16 h-16 rounded-2xl bg-surface-800/50 border border-surface-700/40 flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                    </div>
                    <p className="text-surface-400 text-sm font-medium">
                      No excerpts yet
                    </p>
                    <p className="text-surface-500 text-xs mt-1">
                      Ask a question and relevant PDF passages will appear here
                    </p>
                  </div>
                )
              )}
            </div>
          </motion.section>
        </div>

        {/* Footer */}
        <footer className="text-center py-6 text-xs text-surface-600">
          Built with ❤️ using React, Tailwind CSS & Groq AI
        </footer>
      </div>
    </div>
  );
}

/* ============================================================
   UploadBox — Drag-and-drop PDF upload with file preview
   ============================================================ */
import { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function UploadBox({
  fileInputRef,
  uploading,
  onUpload,
  activeDocument,
  documents,
  activeDocId,
  onSwitchDocument,
  sessionId,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  // Drag-and-drop handlers
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) {
      // Set the file into the hidden input so handleUpload can read it
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;
      setSelectedFile(file);
    }
  }, [fileInputRef]);

  const handleFileChange = useCallback(() => {
    const file = fileInputRef.current?.files?.[0];
    setSelectedFile(file || null);
  }, [fileInputRef]);

  // Format bytes to human-readable
  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="col-span-full"
    >
      {/* Glass card wrapper */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08]
                      bg-gradient-to-br from-white/[0.06] to-white/[0.02]
                      backdrop-blur-xl p-6">
        {/* Decorative gradient orb */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid md:grid-cols-2 gap-6 items-start">
          {/* Left: Upload Zone */}
          <div>
            <h2 className="text-xl font-bold text-white mb-1">
              Upload your PDF
            </h2>
            <p className="text-sm text-surface-400 mb-4">
              Drag & drop or browse to upload a document for analysis
            </p>

            <form onSubmit={onUpload}>
              {/* Drop zone */}
              <motion.div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={`
                  relative cursor-pointer rounded-xl border-2 border-dashed p-8
                  flex flex-col items-center gap-3 transition-all duration-300
                  ${isDragging
                    ? 'border-primary-400 bg-primary-500/10 shadow-lg shadow-primary-500/10'
                    : 'border-surface-600/50 bg-surface-800/30 hover:border-surface-500/60 hover:bg-surface-800/50'
                  }
                `}
              >
                {/* Upload icon */}
                <div className={`
                  w-14 h-14 rounded-2xl flex items-center justify-center transition-colors duration-300
                  ${isDragging ? 'bg-primary-500/20' : 'bg-surface-700/50'}
                `}>
                  <svg className={`w-7 h-7 ${isDragging ? 'text-primary-400' : 'text-surface-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                </div>

                <div className="text-center">
                  <p className="text-sm text-surface-300">
                    {isDragging ? (
                      <span className="text-primary-400 font-semibold">Release to upload</span>
                    ) : (
                      <>
                        <span className="text-primary-400 font-semibold">Click to browse</span> or drag & drop
                      </>
                    )}
                  </p>
                  <p className="text-xs text-surface-500 mt-1">PDF files up to 15 MB</p>
                </div>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </motion.div>

              {/* Selected file preview */}
              <AnimatePresence>
                {selectedFile && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 overflow-hidden"
                  >
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-800/50 border border-surface-700/50">
                      <div className="w-10 h-10 rounded-lg bg-primary-500/15 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{selectedFile.name}</p>
                        <p className="text-xs text-surface-400">{formatSize(selectedFile.size)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          fileInputRef.current.value = '';
                        }}
                        className="p-1 rounded-lg hover:bg-surface-700 transition-colors text-surface-400 hover:text-white"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Upload button */}
              <motion.button
                type="submit"
                disabled={uploading}
                whileHover={{ scale: uploading ? 1 : 1.02 }}
                whileTap={{ scale: uploading ? 1 : 0.98 }}
                className="mt-4 w-full py-3 px-6 rounded-xl font-semibold text-sm
                           bg-gradient-to-r from-primary-500 to-primary-600
                           text-white shadow-lg shadow-primary-500/25
                           hover:shadow-xl hover:shadow-primary-500/30
                           disabled:opacity-50 disabled:cursor-not-allowed
                           transition-shadow duration-300"
              >
                {uploading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Processing PDF...
                  </span>
                ) : (
                  'Upload & Analyze'
                )}
              </motion.button>
            </form>
          </div>

          {/* Right: File info & doc switcher */}
          <div className="space-y-4">
            {/* Active document card */}
            <div className="rounded-xl bg-surface-800/40 border border-surface-700/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400 mb-3">
                Active Document
              </p>
              {activeDocument ? (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-500/15 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{activeDocument.filename}</p>
                    <p className="text-xs text-surface-400 mt-0.5">
                      {activeDocument.numPages || 0} page{activeDocument.numPages !== 1 ? 's' : ''} • Ready to query
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-surface-500">
                  <div className="w-10 h-10 rounded-lg bg-surface-700/50 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  </div>
                  <p className="text-sm">No document uploaded yet</p>
                </div>
              )}
            </div>

            {/* Session info */}
            <div className="rounded-xl bg-surface-800/40 border border-surface-700/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400 mb-2">
                Session
              </p>
              <p className="text-sm font-mono text-surface-300">
                {sessionId ? sessionId.slice(0, 8) + '...' : '—'}
              </p>
            </div>

            {/* Document switcher */}
            {documents.length > 1 && (
              <div className="rounded-xl bg-surface-800/40 border border-surface-700/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-surface-400 mb-2">
                  Switch Document
                </p>
                <select
                  value={activeDocId}
                  onChange={(e) => onSwitchDocument(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-lg bg-surface-800 border border-surface-600/50
                             text-sm text-surface-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50
                             focus:border-primary-500/50 transition-all"
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.filename} ({doc.numPages || 0} pages)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

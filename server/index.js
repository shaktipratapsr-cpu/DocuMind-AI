import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import pdfParse from 'pdf-parse';
import Groq from 'groq-sdk';
import { randomUUID } from 'node:crypto';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3001);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
});

const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;
const sessionStore = new Map();

const nonChatModelPattern = /(whisper|speech|audio|transcribe|tts|stt|embedding|moderation)/i;

// Fetch available models from Groq API
async function fetchAvailableModels() {
  if (!groq) return [];

  try {
    const response = await groq.models.list();
    return response.data || [];
  } catch (error) {
    console.error('Groq FULL error:', error?.response?.data || error);
    console.warn('Could not fetch Groq models list.');
    return [];
  }
}

function scoreModelForSpeedAndCost(modelId) {
  const id = String(modelId || '').toLowerCase();
  let score = 0;

  if (id.includes('instant')) score += 50;
  if (id.includes('8b')) score += 30;
  if (id.includes('70b')) score -= 10;
  if (id.includes('versatile')) score -= 5;
  if (id.includes('preview')) score -= 25;

  return score;
}

function parseEnvModelCandidates() {
  const raw = process.env.GROQ_MODEL_CANDIDATES || process.env.GROQ_MODEL || '';
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

async function getModelCandidates() {
  const availableModels = await fetchAvailableModels();
  const availableIds = availableModels
    .map((model) => model.id || model.model)
    .filter(Boolean)
    .filter((modelId) => !nonChatModelPattern.test(modelId));

  const envCandidates = parseEnvModelCandidates();
  const availableIdSet = new Set(availableIds);

  const supportedEnvCandidates = envCandidates.filter((modelId) => availableIdSet.has(modelId));
  const sortedAvailable = [...availableIds].sort(
    (left, right) => scoreModelForSpeedAndCost(right) - scoreModelForSpeedAndCost(left)
  );

  const merged = [...new Set([...supportedEnvCandidates, ...sortedAvailable])];

  if (merged.length > 0) {
    return merged;
  }

  // Last resort when models.list is unavailable: try user-provided models if present.
  if (envCandidates.length > 0) {
    return envCandidates;
  }

  throw new Error('No Groq chat/completion models are available to try.');
}

const stopWords = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'for', 'from', 'how', 'i', 'in', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'this', 'to', 'was', 'were', 'what', 'when', 'where', 'which', 'who', 'why', 'with', 'you', 'your', 'about', 'after', 'before', 'into', 'than', 'then', 'there', 'their', 'they', 'them', 'we', 'us', 'our', 'do', 'does', 'did', 'not', 'no', 'yes', 'if', 'so', 'such', 'may', 'might', 'must', 'shall', 'will', 'would', 'could', 'should', 'have', 'has', 'had', 'more', 'most', 'much', 'many', 'also', 'all', 'any', 'each', 'other', 'some', 'one', 'two', 'three'
]);

app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '1mb' }));

// Each browser session gets its own in-memory document list and chat history.
function getSession(sessionId) {
  const safeSessionId = sessionId || randomUUID();
  if (!sessionStore.has(safeSessionId)) {
    sessionStore.set(safeSessionId, {
      documents: new Map(),
      activeDocId: null,
    });
  }
  return { sessionId: safeSessionId, session: sessionStore.get(safeSessionId) };
}

function tokenize(text) {
  return text
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 2 && !stopWords.has(word)) || [];
}

function buildVector(tokens) {
  const vector = new Map();
  for (const token of tokens) {
    vector.set(token, (vector.get(token) || 0) + 1);
  }
  return vector;
}

function cosineSimilarity(left, right) {
  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  for (const value of left.values()) {
    leftMagnitude += value * value;
  }

  for (const value of right.values()) {
    rightMagnitude += value * value;
  }

  const smaller = left.size <= right.size ? left : right;
  const larger = smaller === left ? right : left;

  for (const [token, value] of smaller.entries()) {
    dotProduct += value * (larger.get(token) || 0);
  }

  if (!leftMagnitude || !rightMagnitude) {
    return 0;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

// Turn the PDF text into overlapping chunks and score them against the question.
function chunkText(text) {
  const normalizedText = text.replace(/\s+/g, ' ').trim();
  const chunkSize = 1400;
  const overlap = 220;
  const step = chunkSize - overlap;
  const chunks = [];

  for (let start = 0; start < normalizedText.length; start += step) {
    const slice = normalizedText.slice(start, start + chunkSize).trim();
    if (slice.length < 80) {
      continue;
    }

    chunks.push({
      id: randomUUID(),
      text: slice,
      vector: buildVector(tokenize(slice)),
    });
  }

  return chunks;
}

// Rank chunks so the model only sees the most relevant PDF passages.
function rankChunks(question, chunks) {
  const questionTokens = tokenize(question);
  const questionVector = buildVector(questionTokens);

  return chunks
    .map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(questionVector, chunk.vector),
    }))
    .sort((left, right) => right.score - left.score);
}

function extractRelevantTerms(question) {
  return [...new Set(tokenize(question))].slice(0, 8);
}

function serializeDocument(document) {
  return {
    id: document.id,
    filename: document.filename,
    numPages: document.numPages,
    uploadedAt: document.uploadedAt,
    messages: document.messages,
  };
}

function serializeSession(sessionId, session) {
  return {
    sessionId,
    activeDocId: session.activeDocId,
    documents: [...session.documents.values()].map(serializeDocument),
  };
}

function buildContextFromRankedChunks(rankedChunks) {
  const topChunks = rankedChunks.slice(0, 4);
  const relevantChunks = topChunks.map((chunk, index) => `Excerpt ${index + 1}: ${chunk.text}`);
  return {
    topChunks,
    context: relevantChunks.join(' ').slice(0, 4000),
  };
}

// Ask Groq to answer strictly from the retrieved PDF excerpts.
async function generateAnswer(context, question) {
  if (!groq) {
    if (!context?.trim()) return 'I could not find relevant text in the uploaded PDF.';

    const fallbackExcerpts = context
      .split(/Excerpt \d+:/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item, index) => `${index + 1}. ${item}`)
      .join('\n\n');

    return [
      'Groq API key is not configured, so this is a fallback answer based on the most relevant PDF excerpts.',
      '',
      fallbackExcerpts,
    ].join('\n');
  }

  const models = await getModelCandidates();
  let lastError = null;

  for (const model of models) {
    console.log('Trying model:', model);

    try {
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Answer only from the provided PDF content.',
          },
          {
            role: 'user',
            content: `Context: ${context}\n\nQuestion: ${question}`,
          },
        ],
        model,
      });

      return response.choices[0].message.content;
    } catch (error) {
      const errorPayload = error?.response?.data || error;
      const errorCode = errorPayload?.error?.code || error?.code;
      const errorType = errorPayload?.error?.type || errorPayload?.type;

      console.error('Groq FULL error:', errorPayload);
      console.error(`Model ${model} failed:`, errorPayload);

      lastError = error;

      if (errorCode === 'model_decommissioned' || errorType === 'invalid_request_error') {
        continue;
      }

      // Non-model errors are still logged and then we continue trying other candidates.
      continue;
    }
  }

  throw lastError || new Error('All Groq models failed.');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Simple test route to verify Groq connectivity.
app.get('/api/test-groq', async (_req, res) => {
  if (!groq) return res.status(400).json({ error: 'GROQ_API_KEY not configured' });

  try {
    const models = await getModelCandidates();
    let lastError = null;

    for (const model of models) {
      console.log('Trying model:', model);

      try {
        const response = await groq.chat.completions.create({
          messages: [
            { role: 'system', content: 'Respond with a short greeting.' },
            { role: 'user', content: 'Hello' },
          ],
          model,
        });

        const message = response.choices[0].message.content;
        console.log('Groq test response:', message);
        return res.json({ ok: true, model, response: message });
      } catch (error) {
        const errorPayload = error?.response?.data || error;
        const errorCode = errorPayload?.error?.code || error?.code;
        const errorType = errorPayload?.error?.type || errorPayload?.type;

        console.error('Groq FULL error:', errorPayload);
        console.error(`Model ${model} failed:`, errorPayload);

        lastError = error;

        if (errorCode === 'model_decommissioned' || errorType === 'invalid_request_error') {
          continue;
        }

        continue;
      }
    }

    throw lastError || new Error('All Groq models failed.');
  } catch (err) {
    console.error('Groq FULL error:', err?.response?.data || err);
    return res.status(500).json({ error: err?.message || String(err) });
  }
});

app.get('/api/session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const { session } = getSession(sessionId);
  res.json(serializeSession(sessionId, session));
});

app.post('/api/session/active', (req, res) => {
  const { sessionId, docId } = req.body;

  if (!sessionId || !docId) {
    return res.status(400).json({ message: 'sessionId and docId are required.' });
  }

  const { session } = getSession(sessionId);
  if (!session.documents.has(docId)) {
    return res.status(404).json({ message: 'Document not found for this session.' });
  }

  session.activeDocId = docId;
  res.json(serializeSession(sessionId, session));
});

// Parse the uploaded PDF, store its extracted text, and make it the active document.
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    const { sessionId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: 'Please upload a PDF file.' });
    }

    const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return res.status(400).json({ message: 'Only PDF files are allowed.' });
    }

    const { sessionId: safeSessionId, session } = getSession(sessionId);
    const parsed = await pdfParse(file.buffer);
    const chunks = chunkText(parsed.text || '');
    const document = {
      id: randomUUID(),
      filename: file.originalname,
      numPages: parsed.numpages || 0,
      uploadedAt: new Date().toISOString(),
      text: parsed.text || '',
      chunks,
      messages: [],
    };

    session.documents.set(document.id, document);
    session.activeDocId = document.id;

    res.json({
      ...serializeSession(safeSessionId, session),
      uploadedDocument: serializeDocument(document),
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Failed to process the PDF file.' });
  }
});

// Retrieve the best PDF passages, send them to Groq, and save the chat turn.
app.post('/api/chat', async (req, res) => {
  try {
    const { sessionId, docId, question } = req.body;

    if (!sessionId || !docId || !question?.trim()) {
      return res.status(400).json({ message: 'sessionId, docId, and question are required.' });
    }

    const { session } = getSession(sessionId);
    const document = session.documents.get(docId);

    if (!document) {
      return res.status(404).json({ message: 'Uploaded PDF not found for this session.' });
    }

    const userMessage = {
      id: randomUUID(),
      role: 'user',
      content: question.trim(),
      createdAt: new Date().toISOString(),
    };

    document.messages.push(userMessage);
    session.activeDocId = docId;

    const rankedChunks = rankChunks(question, document.chunks);
    const { context } = buildContextFromRankedChunks(rankedChunks);
    const answer = await generateAnswer(context, question);
    const relevantTerms = extractRelevantTerms(question);

    const assistantMessage = {
      id: randomUUID(),
      role: 'assistant',
      content: answer,
      createdAt: new Date().toISOString(),
    };

    document.messages.push(assistantMessage);

    res.json({
      answer,
      relevantTerms,
      sources: rankedChunks.slice(0, 4).map((chunk, index) => ({
        rank: index + 1,
        score: Number(chunk.score.toFixed(3)),
        text: chunk.text,
      })),
      document: serializeDocument(document),
      session: serializeSession(sessionId, session),
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ message: error.message || 'Failed to generate an answer.' });
  }
});

app.use((error, _req, res, _next) => {
  console.error('Unexpected error:', error);
  res.status(500).json({ message: 'Something went wrong.' });
});

function startServer(currentPort) {
  const server = app.listen(currentPort, () => {
    console.log(`Server running on http://localhost:${currentPort}`);
  });

  server.on('error', (error) => {
    if (error?.code === 'EADDRINUSE') {
      const nextPort = currentPort + 1;
      console.warn(`Port ${currentPort} is already in use. Trying ${nextPort}...`);
      startServer(nextPort);
      return;
    }

    console.error('Server startup error:', error);
    process.exit(1);
  });
}

startServer(port);

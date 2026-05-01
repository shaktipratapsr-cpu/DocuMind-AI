# PDF Question Answerer

A simple full-stack app for uploading PDF files and asking questions about their contents.

## Project structure

- `client/` - React frontend built with Vite
- `server/` - Node.js + Express backend

## Features

- Upload PDF files
- Ask follow-up questions about the same PDF
- Session-based chat history
- Text extraction with `pdf-parse`
- Relevance ranking for retrieved PDF chunks
- Groq-powered answers when an API key is configured
- Dynamic Groq model selection with automatic retries
- Basic loading and error states

## Requirements

- Node.js 18 or newer
- A Groq API key if you want LLM answers

## Setup

### 1) Install backend dependencies

```bash
cd server
npm install
```

### 2) Install frontend dependencies

```bash
cd ../client
npm install
```

### 3) Configure the backend environment

Create `server/.env` from the example below:

```env
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
GROQ_API_KEY=your_groq_api_key_here
# Optional: comma-separated preferred models. The server validates availability.
# GROQ_MODEL_CANDIDATES=model_a,model_b,model_c
```

### 4) Run the backend

```bash
cd server
npm run dev
```

### 5) Run the frontend

Open a second terminal and run:

```bash
cd client
npm run dev
```

Then open the Vite URL shown in the terminal.

## How it works

1. The frontend uploads a PDF with `multer` to the backend.
2. The backend parses the PDF text with `pdf-parse` and breaks it into chunks.
3. For each question, the backend finds the most relevant chunks and sends them as context to Groq.
4. The answer and relevant excerpts are returned to the UI.

## Notes

- Chat history is stored in memory per session, so restarting the server clears it.
- If `GROQ_API_KEY` is missing, the backend still returns a lightweight extractive fallback answer.

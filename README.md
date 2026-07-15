# Healthcare AI Chatbot using RAG (Retrieval-Augmented Generation)

A professional, interview-ready, full-stack Healthcare Q&A application that extracts text from medical PDFs, stores semantic vector chunks inside ChromaDB, and retrieves precise contexts to answer user questions using Google Gemini without hallucinations.

---

## 🌟 Features

*   **PDF Ingestion & Parsing**: Upload medical PDFs (guidelines, drug cards, policies) up to 10MB.
*   **Semantic Page-by-Page Chunking**: Uses `pdf-parse` custom page rendering to extract text page-by-page, preserving page details, and splits them into ~1000-character segments with a ~200-character overlap using LangChain's `RecursiveCharacterTextSplitter`.
*   **Vector Database (ChromaDB)**: Houses embedded vectors locally. Generates embeddings on-the-fly using Google's `gemini-embedding-001` model.
*   **Retrieval-Augmented Generation (RAG)**: Translates user questions to vector dimensions, queries ChromaDB for the Top-4 matching segments, constructs a restricted prompt, and queries Gemini LLM (`gemini-1.5-flash`) for the final answer.
*   **Strict Factuality Control**: The chatbot is constrained to answer *only* using the uploaded document context. If context is missing, it declines to answer rather than hallucinating medical details.
*   **Source Citations**: Displays exact source file names and page numbers beneath the chatbot's answers for human validation.
*   **Conversational Session Memory**: Retains memory of recent messages in the current session.
*   **Responsive Health Dashboard**: Displays real-time server connectivity status (connected/offline) upon startup.

---

## 🛠️ Technology Stack

### Backend
*   **Node.js & Express.js**: Handles CORS, Multer upload parsing, and mounts routes.
*   **Multer**: Manages `multipart/form-data` uploads securely.
*   **pdf-parse**: Custom parsing logic to extract page-indexed text from raw file buffers.
*   **LangChain.js**: Core wrappers for `RecursiveCharacterTextSplitter`, `GoogleGenerativeAIEmbeddings`, and `ChatGoogleGenerativeAI`.
*   **ChromaDB**: Native local vector database.
*   **Google Gemini API**: Utilizes `gemini-embedding-001` (embeddings) and `gemini-1.5-flash` (LLM).

### Frontend
*   **React (Vite)**: Quick dev server, hot-module replacement, and light client build.
*   **Tailwind CSS**: Rapid utility classes for the clean, professional medical dashboard layout.
*   **Axios**: Manages API calls with progress events.
*   **React Icons**: Flat icons for indicators.

---

## 📁 Folder Structure

```text
HealthAI/
├── client/                      # React Frontend (Vite)
│   ├── src/
│   │   ├── assets/              # Static media assets
│   │   ├── components/          # Reusable React components
│   │   │   ├── Navbar.jsx       # Global header
│   │   │   ├── PDFUpload.jsx    # Drag-and-drop ingestion card
│   │   │   ├── ChatInterface.jsx# Consultation log & input form
│   │   │   └── MessageItem.jsx  # Styled bubble chats & source chips
│   │   ├── services/
│   │   │   └── api.js           # Axios requests layer
│   │   ├── App.jsx              # App layout & state orchestrator
│   │   ├── App.css              # Custom overrides
│   │   ├── index.css            # Tailwind directives
│   │   └── main.jsx             # React DOM root entry point
│   ├── package.json             # Frontend package configurations
│   └── tailwind.config.js       # Tailwind content & theme paths
│
├── server/                      # Node.js Backend (Express)
│   ├── config/                  # Database connections/configurations
│   ├── controllers/             # Request handlers
│   │   ├── uploadController.js  # PDF text extraction, chunking, and db insertion
│   │   └── chatController.js    # Similarity lookup, prompt context, and Gemini completion
│   ├── middleware/              # Authentication or validator middlewares
│   ├── routes/
│   │   └── api.js               # GET /health, POST /upload, POST /chat routes
│   ├── services/                # Core business logic helpers
│   │   ├── pdfService.js        # Page-by-page PDF extraction using pdf-parse
│   │   ├── chunkingService.js   # Text splitter using LangChain Recursive Splitter
│   │   ├── geminiService.js     # Google Gemini API embeddings and answer generation
│   │   └── vectorStoreService.js# ChromaDB client initialization and query lookup
│   ├── uploads/                 # Temporary directory for file uploads
│   └── vectorstore/             # ChromaDB vector index binary database files
│
├── server.js                    # Express app configuration & server startup
├── package.json                 # Backend package dependencies
├── .env                         # Local environment configs (port, api keys)
└── README.md                    # Project document guide
```

---

## 🚀 Setup & Installation

### Prerequisites
*   Node.js (v18+)
*   Python (3.9+) with `pip` (Required for running ChromaDB locally)

### Step 1: Clone and Set Up the Backend
1. In the project root, install Node dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Create/edit the `.env` file at the root:
   ```env
   PORT=5000
   CHROMA_URL=http://localhost:8000
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

### Step 2: Install and Start ChromaDB Server
1. Install the `chromadb` Python package:
   ```bash
   pip install chromadb
   ```
2. Start the ChromaDB server:
   ```bash
   chroma run --path ./server/vectorstore --port 8000 --host 127.0.0.1
   ```
   *Note: This command spins up a database server on `localhost:8000`.*

### Step 3: Start the Backend Server
In the project root, run:
```bash
node server.js
```
*The server will start on port `5000`.*

### Step 4: Set Up and Start the React Frontend
1. Change directory to `client/`:
   ```bash
   cd client
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Launch the development server:
   ```bash
   npm run dev
   ```
   *Open [http://localhost:5173](http://localhost:5173) in your browser to interact with the app.*

---

## 📡 API Endpoints

### 1. Health Status
*   **Endpoint**: `GET /api/health`
*   **Description**: Returns server state and timestamp.
*   **Response**:
    ```json
    {
      "success": true,
      "message": "Healthcare AI RAG Chatbot API is healthy",
      "data": {
        "status": "healthy",
        "timestamp": "2026-07-15T01:21:11.166Z"
      }
    }
    ```

### 2. PDF Document Upload
*   **Endpoint**: `POST /api/upload`
*   **Description**: Ingests PDF, chunks text, generates embeddings, and inserts into ChromaDB.
*   **Form Data**: `file` (a PDF document).
*   **Response**:
    ```json
    {
      "success": true,
      "message": "PDF processed, embedded, and stored in ChromaDB successfully.",
      "data": {
        "documentName": "pediatric-fever-guide.pdf",
        "pagesCount": 4,
        "chunksCount": 12
      }
    }
    ```

### 3. Consultation Q&A (RAG Chat)
*   **Endpoint**: `POST /api/chat`
*   **Description**: Query vector DB, injects matches into prompt context, and returns answer + citations.
*   **Body**:
    ```json
    {
      "question": "What is the recommended dosage of Acetaminophen for a child weighing 15 lbs?",
      "history": []
    }
    ```
*   **Response**:
    ```json
    {
      "success": true,
      "message": "Question answered successfully.",
      "data": {
        "answer": "According to the pediatric guidelines, the recommended dosage of Acetaminophen for a child weighing 12-17 lbs (approx. 15 lbs) is 5 ml (160mg/5ml concentration) every 4-6 hours.",
        "sources": [
          {
            "documentName": "pediatric-fever-guide.pdf",
            "pageNumber": 2
          }
        ]
      }
    }
    ```

---

## 🎓 Technical Interview Talking Points

Be prepared to answer these questions during technical interviews:
1.  **What is RAG?**
    *   Retrieval-Augmented Generation combines search retrieval (database) with text generation (LLM). It solves the limitations of static LLMs by fetching factual, updated, or private documents matching a query and injecting them as context before generating the answer.
2.  **Why do we chunk documents?**
    *   LLMs have token context window limits. Chunking breaks large books into cohesive passages (~1000 characters) so we can query and inject only the most relevant sections instead of sending the entire document, which saves API costs and reduces noise.
3.  **What are embeddings?**
    *   Embeddings are mathematical vectors (lists of floats, 3072-dimensions for `gemini-embedding-001`) representing semantic meaning. Phrases with similar meanings have vectors close to each other in geometric space, allowing cosine similarity matching.
4.  **Why a vector database (ChromaDB)?**
    *   Standard SQL/NoSQL databases search using exact words or indexes. A vector database is built specifically to perform rapid nearest-neighbor (KNN) mathematical searches over high-dimensional vector spaces, returning semantic similarity matches.
5.  **How is memory handled without database bloating?**
    *   We preserve chat history on the client. The vector similarity lookup is done strictly on the *new question* so we retrieve only clean document facts, but the *entire* chat history is passed into the prompt, giving the LLM the context of the conversation.

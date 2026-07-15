import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import PDFUpload from './components/PDFUpload';
import ChatInterface from './components/ChatInterface';
import { checkHealth, askQuestion } from './services/api';
import { FaServer, FaHeartbeat, FaInfoCircle, FaFileMedical } from 'react-icons/fa';

export default function App() {
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking'); // checking | healthy | offline
  const [errorMsg, setErrorMsg] = useState('');

  // Perform startup health check to verify backend is live
  useEffect(() => {
    const verifyBackend = async () => {
      try {
        await checkHealth();
        setServerStatus('healthy');
      } catch (err) {
        setServerStatus('offline');
        setErrorMsg(err.message || 'Could not connect to the backend server.');
      }
    };
    verifyBackend();
  }, []);

  const handleUploadSuccess = (newDoc) => {
    setUploadedDocs((prev) => [...prev, newDoc]);
  };

  const handleSendMessage = async (question) => {
    if (!question.trim()) return;

    // 1. Add user message to history
    const userMessage = { role: 'user', content: question };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setLoading(true);

    try {
      // 2. Query backend RAG API, passing current history for session memory
      const response = await askQuestion(question, messages);
      
      // 3. Add AI answer and citations to history
      const aiMessage = {
        role: 'ai',
        content: response.data.answer,
        sources: response.data.sources || []
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        role: 'ai',
        content: `Error: ${error.message || 'Failed to generate answer. Make sure the backend server and ChromaDB are running.'}`,
        sources: []
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Hero Section */}
      <header className="bg-gradient-to-r from-healthcare-700 to-healthcare-800 text-white py-10 px-4 sm:px-6 lg:px-8 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Clinical Document Intelligence
            </h1>
            <p className="mt-2 text-sm sm:text-base text-healthcare-100 max-w-xl font-medium">
              A Retrieval-Augmented Generation (RAG) platform mapping health policies, guidelines, and manuals into vector coordinates for secure, fact-based Q&A.
            </p>
          </div>
          
          {/* Server Connectivity Alert */}
          <div className="flex-shrink-0">
            <div className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl border backdrop-blur-sm text-sm font-semibold ${
              serverStatus === 'healthy'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : serverStatus === 'offline'
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
            }`}>
              <FaServer className={`h-4.5 w-4.5 ${serverStatus === 'checking' ? 'animate-pulse' : ''}`} />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">Backend Server</span>
                <span>
                  {serverStatus === 'healthy' ? 'CONNECTED' : serverStatus === 'offline' ? 'OFFLINE' : 'CONNECTING...'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {serverStatus === 'offline' && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-sm flex items-start space-x-2.5">
            <FaInfoCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Backend Server Offline</p>
              <p className="mt-0.5 text-xs text-red-700">
                The web client could not establish a connection to the server on port 5000. 
                Please verify that the Express backend is running (`node server.js`) and that you have configured your environment correctly. Error: {errorMsg}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Upload & Instructions */}
          <div className="lg:col-span-1 flex flex-col space-y-6">
            <PDFUpload onUploadSuccess={handleUploadSuccess} uploadedDocs={uploadedDocs} />
            
            {/* Context Notice */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-2">
                <FaFileMedical className="text-healthcare-600 h-4.5 w-4.5" /> RAG Constraints
              </h3>
              <ul className="text-xs text-slate-500 space-y-2 list-disc list-inside font-medium leading-relaxed">
                <li>Strict context enforcement prevents general LLM knowledge leaking.</li>
                <li>All assertions are supported by mathematical vectors matched in ChromaDB.</li>
                <li>The model returns citations including filenames and page numbers.</li>
                <li>If the document does not contain the answer, the chatbot declines to extrapolate.</li>
              </ul>
            </div>
          </div>

          {/* Right Column: Chat Consultation */}
          <div className="lg:col-span-2">
            <ChatInterface 
              messages={messages} 
              onSendMessage={handleSendMessage} 
              loading={loading} 
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400 font-semibold">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} HealthAI RAG Chatbot.</p>
        </div>
      </footer>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { FaPaperPlane, FaSpinner, FaHeartbeat } from 'react-icons/fa';
import MessageItem from './MessageItem';

export default function ChatInterface({ messages = [], onSendMessage, loading = false }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Auto scroll to the bottom when messages change or loading state toggles
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    if (onSendMessage) {
      onSendMessage(input.trim());
    }
    setInput('');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col h-[600px]">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-2xl">
        <div className="flex items-center space-x-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-healthcare-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-healthcare-500"></span>
          </span>
          <span className="font-bold text-slate-800 text-sm">Consultation Channel</span>
        </div>
        <span className="text-xs text-slate-400 font-medium">Session Memory Active</span>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-slate-50/30">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <div className="bg-healthcare-50 p-4 rounded-full text-healthcare-500 mb-4 border border-healthcare-100/50">
              <FaHeartbeat className="h-10 w-10 animate-pulse" />
            </div>
            <h3 className="font-bold text-slate-700 text-base mb-1">Begin RAG Consultation</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              Ask questions regarding your uploaded healthcare PDF. The AI will answer strictly using the document context and cite page numbers.
            </p>
          </div>
        ) : (
          messages.map((message, index) => (
            <MessageItem key={index} message={message} />
          ))
        )}

        {/* Loading / Typing Indicator */}
        {loading && (
          <div className="flex w-full mt-4 space-x-3 mr-auto">
            <div className="flex-shrink-0 h-9 w-9 rounded-xl bg-healthcare-100 flex items-center justify-center text-healthcare-600 border border-healthcare-200">
              <FaSpinner className="h-4.5 w-4.5 animate-spin" />
            </div>
            <div className="flex flex-col space-y-1 max-w-[85%]">
              <div className="p-3.5 bg-white text-slate-500 rounded-2xl rounded-bl-none border border-slate-200/80 shadow-sm flex items-center space-x-2 text-sm font-semibold">
                <span>Retrieving context & generating answer...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-100 bg-white rounded-b-2xl">
        <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 focus-within:border-healthcare-500 focus-within:ring-1 focus-within:ring-healthcare-500/20 transition-all">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={loading ? 'Thinking...' : 'Ask a healthcare question...'}
            disabled={loading}
            className="flex-1 bg-transparent border-0 outline-none focus:ring-0 text-sm px-3 text-slate-800 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-healthcare-600 hover:bg-healthcare-700 text-white p-2.5 rounded-lg transition-colors flex items-center justify-center disabled:opacity-40 disabled:hover:bg-healthcare-600"
          >
            <FaPaperPlane className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}

import React from 'react';
import { FaUser, FaRobot, FaFolderOpen } from 'react-icons/fa';

export default function MessageItem({ message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full mt-4 space-x-3 max-w-3xl ${isUser ? 'ml-auto justify-end' : 'mr-auto'}`}>
      {/* Icon Avatar */}
      {!isUser && (
        <div className="flex-shrink-0 h-9 w-9 rounded-xl bg-healthcare-100 flex items-center justify-center text-healthcare-600 border border-healthcare-200">
          <FaRobot className="h-5 w-5" />
        </div>
      )}

      {/* Message Bubble */}
      <div className="flex flex-col space-y-1 max-w-[85%]">
        <div className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
          isUser 
            ? 'bg-healthcare-600 text-white rounded-br-none shadow-sm' 
            : 'bg-white text-slate-800 rounded-bl-none border border-slate-200/80 shadow-sm'
        }`}>
          {/* Simple text with line break preserving formatting */}
          <p className="whitespace-pre-line font-medium">{message.content}</p>
        </div>

        {/* Source Citations */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-0.5">
              <FaFolderOpen className="h-3 w-3" /> Sources:
            </span>
            {message.sources.map((source, idx) => (
              <span 
                key={idx}
                className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 rounded-full hover:bg-slate-200 transition-colors"
                title={`${source.documentName} - Page ${source.pageNumber}`}
              >
                {source.documentName.length > 15 ? `${source.documentName.substring(0, 12)}...` : source.documentName} (Pg {source.pageNumber})
              </span>
            ))}
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="flex-shrink-0 h-9 w-9 rounded-xl bg-slate-200 flex items-center justify-center text-slate-600 border border-slate-300">
          <FaUser className="h-4.5 w-4.5" />
        </div>
      )}
    </div>
  );
}

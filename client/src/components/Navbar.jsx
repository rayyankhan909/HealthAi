import React from 'react';
import { FaHeartbeat } from 'react-icons/fa';

export default function Navbar() {
  return (
    <nav className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-3">
            <div className="bg-healthcare-100 p-2.5 rounded-xl text-healthcare-600">
              <FaHeartbeat className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <span className="font-bold text-xl text-slate-800 tracking-tight">Health<span className="text-healthcare-600">AI</span></span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-xs font-semibold text-healthcare-700 bg-healthcare-50 border border-healthcare-100 rounded-full">
                RAG Assistant
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-slate-500">Made by Rayyan Khan</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
          </div>
        </div>
      </div>
    </nav>
  );
}

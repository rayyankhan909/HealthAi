import React, { useState, useRef } from 'react';
import { FaCloudUploadAlt, FaFilePdf, FaCheckCircle, FaExclamationCircle, FaSpinner } from 'react-icons/fa';
import { uploadPDF } from '../services/api';

export default function PDFUpload({ onUploadSuccess, uploadedDocs = [] }) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = async (file) => {
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
      setMessage({ type: 'error', text: 'Only PDF files are allowed.' });
      return;
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'File exceeds 10MB limit.' });
      return;
    }

    setUploading(true);
    setProgress(0);
    setMessage({ type: '', text: '' });

    try {
      const result = await uploadPDF(file, (percent) => {
        setProgress(percent);
      });

      setMessage({
        type: 'success',
        text: `"${file.name}" uploaded and parsed successfully (${result.data.chunksCount} chunks generated).`
      });

      if (onUploadSuccess) {
        // Pass document details back to parent layout state
        onUploadSuccess({
          name: result.data.documentName,
          pages: result.data.pagesCount,
          chunks: result.data.chunksCount
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'File upload failed. Please try again.'
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col h-full justify-between">
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-1">Knowledge Ingestion</h2>
        <p className="text-sm text-slate-500 mb-4">
          Upload medical guidelines, drug cards, or manuals to populate the ChromaDB vector database.
        </p>

        {/* Drag and Drop Container */}
        <form
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onSubmit={(e) => e.preventDefault()}
          onClick={onButtonClick}
          className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 ${
            dragActive 
              ? 'border-healthcare-500 bg-healthcare-50/50' 
              : 'border-slate-300 hover:border-healthcare-500 hover:bg-slate-50/50'
          } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf"
            onChange={handleChange}
            disabled={uploading}
          />

          <FaCloudUploadAlt className={`h-12 w-12 text-slate-400 mb-3 ${dragActive ? 'text-healthcare-500 scale-110' : ''} transition-transform duration-200`} />
          <p className="text-sm font-semibold text-slate-700 text-center">
            Drag & Drop PDF or <span className="text-healthcare-600 underline">Browse files</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">PDF only (Max 10MB)</p>
        </form>

        {/* Upload Progress Bar */}
        {uploading && (
          <div className="mt-4">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-600 mb-1">
              <span className="flex items-center gap-1.5">
                <FaSpinner className="animate-spin text-healthcare-500" />
                Parsing text & generating embeddings...
              </span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-healthcare-500 h-full rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Status Message */}
        {message.text && (
          <div className={`mt-4 p-3.5 rounded-xl text-sm flex items-start space-x-2.5 border ${
            message.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
              : 'bg-red-50 text-red-800 border-red-100'
          }`}>
            {message.type === 'success' ? (
              <FaCheckCircle className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            ) : (
              <FaExclamationCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      {/* Uploaded Documents List */}
      <div className="mt-6 border-t border-slate-100 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Uploaded Documents ({uploadedDocs.length})
        </h3>
        
        {uploadedDocs.length === 0 ? (
          <div className="text-center py-6 border border-slate-100 rounded-xl bg-slate-50/50">
            <p className="text-sm text-slate-400 font-medium">No documents uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
            {uploadedDocs.map((doc, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex items-center space-x-2.5 overflow-hidden">
                  <FaFilePdf className="h-4.5 w-4.5 text-red-500 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700 truncate">{doc.name}</span>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-healthcare-100/50 text-healthcare-700 rounded-full">
                    {doc.pages} pgs
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-200/50 text-slate-600 rounded-full">
                    {doc.chunks} chunks
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

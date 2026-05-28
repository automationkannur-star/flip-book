'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { FiUploadCloud, FiBookOpen, FiFile } from 'react-icons/fi';

const FlipBookViewer = dynamic(() => import('@/components/FlipBookViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center min-h-screen">
      <div className="spinner" />
    </div>
  ),
});

export default function HomePage() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [recentFiles, setRecentFiles] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem('recentPDFs');
    if (stored) setRecentFiles(JSON.parse(stored));
  }, []);

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Please select a PDF file.');
      return;
    }
    setPdfFile(file);
    setRecentFiles((prev) => {
      const updated = [file.name, ...prev.filter((n) => n !== file.name)].slice(0, 3);
      sessionStorage.setItem('recentPDFs', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  if (pdfFile) {
    return <FlipBookViewer pdfFile={pdfFile} onClose={() => setPdfFile(null)} />;
  }

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{
        background: 'radial-gradient(ellipse at 50% 40%, #1e1b3a 0%, #0f0e17 70%)',
      }}
    >
      {/* Logo / title */}
      <div className="flex flex-col items-center mb-10 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
          style={{
            background: 'rgba(124,106,247,0.15)',
            border: '1px solid rgba(124,106,247,0.3)',
          }}
        >
          <FiBookOpen size={30} style={{ color: '#7c6af7' }} />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color: '#e2e0f0' }}>
          PDF Flipbook Reader
        </h1>
        <p className="mt-2 text-sm" style={{ color: '#9896b0' }}>
          Open any PDF and read it like a real book
        </p>
      </div>

      {/* Upload card */}
      <div
        className={`upload-zone flex flex-col items-center justify-center w-full max-w-md p-10 gap-4 text-center ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <FiUploadCloud size={40} style={{ color: '#7c6af7', opacity: 0.8 }} />
        <div>
          <p className="font-medium" style={{ color: '#e2e0f0' }}>
            Drop a PDF here or click to browse
          </p>
          <p className="text-xs mt-1" style={{ color: '#9896b0' }}>
            Supports any PDF file
          </p>
        </div>
        <button
          className="px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
          style={{
            background: 'rgba(124,106,247,0.2)',
            border: '1px solid rgba(124,106,247,0.4)',
            color: '#9a8bff',
          }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLElement).style.background = 'rgba(124,106,247,0.3)')
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLElement).style.background = 'rgba(124,106,247,0.2)')
          }
          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
        >
          Choose PDF file
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={onInputChange}
        />
      </div>

      {/* Recent files */}
      {recentFiles.length > 0 && (
        <div className="mt-8 w-full max-w-md">
          <p
            className="text-xs mb-3"
            style={{ color: '#9896b0', letterSpacing: '0.06em', textTransform: 'uppercase' }}
          >
            Recently opened
          </p>
          <div className="flex flex-col gap-2">
            {recentFiles.map((name) => (
              <div
                key={name}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  color: '#9896b0',
                  fontSize: '0.8rem',
                }}
              >
                <FiFile size={14} style={{ flexShrink: 0 }} />
                <span className="truncate">{name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feature highlights */}
      <div className="mt-10 flex gap-6 text-center flex-wrap justify-center">
        {[
          ['Page flip animation', 'Realistic book turning effect'],
          ['Zoom controls', '50% – 200% magnification'],
          ['Table of contents', 'Navigate via PDF bookmarks'],
          ['Fullscreen mode', 'Immersive reading experience'],
        ].map(([title, desc]) => (
          <div key={title} className="max-w-[130px]">
            <p className="text-xs font-semibold mb-1" style={{ color: '#e2e0f0' }}>
              {title}
            </p>
            <p className="text-xs" style={{ color: '#9896b0' }}>
              {desc}
            </p>
          </div>
        ))}
      </div>

      <Link
        href="/velicham"
        className="mt-8 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
        style={{
          background: 'rgba(124,106,247,0.2)',
          border: '1px solid rgba(124,106,247,0.4)',
          color: '#9a8bff',
        }}
      >
        Open PDFs from system folder
      </Link>
    </main>
  );
}

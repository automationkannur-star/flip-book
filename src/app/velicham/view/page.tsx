'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const FlipBookViewer = dynamic(() => import('@/components/FlipBookViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center min-h-screen">
      <div className="spinner" />
    </div>
  ),
});

const SAVED_PDF_KEY = 'velichamSavedPdfs';

function getSafePdfPath(file: string | null) {
  if (!file) return null;
  const trimmed = file.trim();
  if (!trimmed.toLowerCase().endsWith('.pdf')) return null;
  if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) return null;
  return `/pdfs/${encodeURIComponent(trimmed)}`;
}

function getSafePdfName(file: string | null) {
  if (!file) return null;
  const trimmed = file.trim();
  if (!trimmed.toLowerCase().endsWith('.pdf')) return null;
  if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) return null;
  return trimmed;
}

function readSavedFiles(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_PDF_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function writeSavedFiles(files: string[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SAVED_PDF_KEY, JSON.stringify(files));
}

function VelichamViewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const file = searchParams.get('file');

  const pdfPath = useMemo(() => getSafePdfPath(file), [file]);
  const pdfName = useMemo(() => getSafePdfName(file), [file]);
  const [savedFiles, setSavedFiles] = useState<string[]>(() => readSavedFiles());

  const isSaved = pdfName ? savedFiles.includes(pdfName) : false;

  const toggleSaved = () => {
    if (!pdfName) return;
    setSavedFiles((prev) => {
      const next = prev.includes(pdfName)
        ? prev.filter((item) => item !== pdfName)
        : [pdfName, ...prev].slice(0, 20);
      writeSavedFiles(next);
      return next;
    });
  };

  if (!pdfPath) {
    return (
      <main className="min-h-screen p-6" style={{ background: 'radial-gradient(ellipse at 50% 40%, #1e1b3a 0%, #0f0e17 70%)' }}>
        <div className="mx-auto w-full max-w-2xl rounded-xl p-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h1 className="text-xl font-semibold" style={{ color: '#e2e0f0' }}>
            Invalid PDF file
          </h1>
          <p className="mt-2 text-sm" style={{ color: '#9896b0' }}>
            Please select a valid PDF from the system PDF library page.
          </p>
          <Link href="/velicham" className="mt-4 inline-block text-sm" style={{ color: '#9a8bff' }}>
            Go to system PDF library
          </Link>
        </div>
      </main>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={toggleSaved}
        className="fixed top-4 right-4 z-50 rounded-lg px-3 py-1.5 text-sm transition-colors"
        style={{
          color: isSaved ? '#e2e0f0' : '#9a8bff',
          background: isSaved ? 'rgba(124,106,247,0.28)' : 'rgba(124,106,247,0.16)',
          border: isSaved ? '1px solid rgba(124,106,247,0.6)' : '1px solid rgba(124,106,247,0.4)',
          backdropFilter: 'blur(4px)',
        }}
      >
        {isSaved ? 'Saved for future reading' : 'Save for future reading'}
      </button>
      <FlipBookViewer pdfFile={pdfPath} onClose={() => router.push('/velicham')} />
    </>
  );
}

export default function VelichamViewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="spinner" />
        </div>
      }
    >
      <VelichamViewInner />
    </Suspense>
  );
}

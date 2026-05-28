'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

const SAVED_PDF_KEY = 'velichamSavedPdfs';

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

export default function VelichamLibrary({ files }: { files: string[] }) {
  const [savedFiles, setSavedFiles] = useState<string[]>(() => readSavedFiles());

  const visibleSavedFiles = useMemo(
    () => savedFiles.filter((savedFile) => files.includes(savedFile)),
    [savedFiles, files]
  );

  const toggleSaved = (file: string) => {
    setSavedFiles((prev) => {
      const isSaved = prev.includes(file);
      const next = isSaved ? prev.filter((item) => item !== file) : [file, ...prev].slice(0, 20);
      writeSavedFiles(next);
      return next;
    });
  };

  return (
    <>
      {visibleSavedFiles.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: '#9896b0' }}>
            Saved for future reading
          </h2>
          <div className="mt-3 flex flex-col gap-3">
            {visibleSavedFiles.map((file) => (
              <div
                key={`saved-${file}`}
                className="rounded-xl p-4"
                style={{
                  background: 'rgba(124,106,247,0.10)',
                  border: '1px solid rgba(124,106,247,0.35)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span style={{ color: '#e2e0f0' }}>{file}</span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/velicham/view?file=${encodeURIComponent(file)}`}
                      className="rounded-lg px-3 py-1.5 text-sm"
                      style={{
                        color: '#9a8bff',
                        border: '1px solid rgba(124,106,247,0.4)',
                        background: 'rgba(124,106,247,0.16)',
                      }}
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleSaved(file)}
                      className="rounded-lg px-3 py-1.5 text-sm"
                      style={{
                        color: '#9896b0',
                        border: '1px solid rgba(255,255,255,0.18)',
                        background: 'rgba(255,255,255,0.04)',
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8 flex flex-col gap-3">
        {files.map((file) => {
          const isSaved = savedFiles.includes(file);
          return (
            <div
              key={file}
              className="rounded-xl p-4"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span style={{ color: '#e2e0f0' }}>{file}</span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/velicham/view?file=${encodeURIComponent(file)}`}
                    className="rounded-lg px-3 py-1.5 text-sm"
                    style={{
                      color: '#9a8bff',
                      border: '1px solid rgba(124,106,247,0.4)',
                      background: 'rgba(124,106,247,0.16)',
                    }}
                  >
                    Open
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSaved(file)}
                    className="rounded-lg px-3 py-1.5 text-sm"
                    style={{
                      color: isSaved ? '#e2e0f0' : '#9896b0',
                      border: isSaved
                        ? '1px solid rgba(124,106,247,0.5)'
                        : '1px solid rgba(255,255,255,0.18)',
                      background: isSaved ? 'rgba(124,106,247,0.18)' : 'rgba(255,255,255,0.04)',
                    }}
                  >
                    {isSaved ? 'Saved' : 'Save for future reading'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}

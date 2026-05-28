import fs from 'node:fs/promises';
import path from 'node:path';
import Link from 'next/link';
import VelichamLibrary from '@/components/VelichamLibrary';

const PDF_FOLDER = path.join(process.cwd(), 'public', 'pdfs');

async function getPdfFiles() {
  try {
    const entries = await fs.readdir(PDF_FOLDER, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.pdf'))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

export default async function VelichamPage() {
  const files = await getPdfFiles();

  return (
    <main className="min-h-screen p-6" style={{ background: 'radial-gradient(ellipse at 50% 40%, #1e1b3a 0%, #0f0e17 70%)' }}>
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color: '#e2e0f0' }}>
          System PDF Library
        </h1>
        <p className="mt-2 text-sm" style={{ color: '#9896b0' }}>
          Put PDF files in <code>public/pdfs</code> and open them here.
        </p>

        {files.length === 0 ? (
          <div
            className="mt-8 rounded-xl p-5"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#9896b0',
            }}
          >
            No PDF files found. Add your PDF files to <code>public/pdfs</code>, then refresh this page.
          </div>
        ) : (
          <VelichamLibrary files={files} />
        )}

        <div className="mt-8">
          <Link href="/" className="text-sm" style={{ color: '#9a8bff' }}>
            Back to upload page
          </Link>
        </div>
      </div>
    </main>
  );
}

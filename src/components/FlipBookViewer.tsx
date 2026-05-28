'use client';

import React, {
  useState,
  useRef,
  useCallback,
  useEffect,
  forwardRef,
} from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PDFDocumentProxy = any;
import HTMLFlipBook from 'react-pageflip';
import {
  FiChevronLeft,
  FiChevronRight,
  FiZoomIn,
  FiZoomOut,
  FiMaximize2,
  FiMinimize2,
  FiList,
  FiX,
} from 'react-icons/fi';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// ── Types ─────────────────────────────────────────────────────────────────────

interface TOCItem {
  title: string;
  pageNumber: number | null;
  depth: number;
}

interface PageDimensions {
  width: number;
  height: number;
}

// ── Individual PDF page (must forwardRef for react-pageflip) ──────────────────

type PageTheme = 'cream' | 'white';

const PDFPageComponent = forwardRef<
  HTMLDivElement,
  { pageNumber: number; dims: PageDimensions; isRight: boolean; pageTheme: PageTheme }
>(({ pageNumber, dims, isRight, pageTheme }, ref) => (
  <div
    ref={ref}
    className={`pdf-page-container theme-${pageTheme} ${isRight ? 'page-spine-right' : 'page-spine-left'}`}
    style={{ width: dims.width, height: dims.height }}
  >
    <Page
      pageNumber={pageNumber}
      width={dims.width}
      renderAnnotationLayer
      renderTextLayer
      loading={null}
      error={null}
    />
  </div>
));
PDFPageComponent.displayName = 'PDFPageComponent';

// ── TOC sidebar ───────────────────────────────────────────────────────────────

function TableOfContents({
  outline,
  currentPage,
  onNavigate,
  onClose,
}: {
  outline: TOCItem[];
  currentPage: number;
  onNavigate: (page: number) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="toc-header">
        <span className="toc-title">Contents</span>
        <button className="ctrl-btn" onClick={onClose} title="Close">
          <FiX />
        </button>
      </div>
      <div className="toc-scroll">
        {outline.length === 0 ? (
          <p className="toc-empty">No bookmarks found in this PDF.</p>
        ) : (
          outline.map((item, i) => (
            <button
              key={i}
              className={`toc-item ${item.depth === 1 ? 'toc-item-indent' : item.depth >= 2 ? 'toc-item-indent2' : ''} ${item.pageNumber === currentPage ? 'active' : ''}`}
              onClick={() => item.pageNumber && onNavigate(item.pageNumber)}
              title={item.title}
            >
              <span className="toc-item-title">{item.title}</span>
              {item.pageNumber && (
                <span className="toc-item-page">{item.pageNumber}</span>
              )}
            </button>
          ))
        )}
      </div>
    </>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function flattenOutline(
  pdf: PDFDocumentProxy,
  items: Awaited<ReturnType<PDFDocumentProxy['getOutline']>>,
  depth = 0
): Promise<TOCItem[]> {
  if (!items) return [];
  const result: TOCItem[] = [];
  for (const item of items) {
    let pageNumber: number | null = null;
    if (item.dest) {
      try {
        const dest =
          typeof item.dest === 'string'
            ? await pdf.getDestination(item.dest)
            : item.dest;
        if (dest && dest.length > 0) {
          const idx = await pdf.getPageIndex(dest[0] as Parameters<typeof pdf.getPageIndex>[0]);
          pageNumber = idx + 1;
        }
      } catch {
        /* ignore unresolvable dests */
      }
    }
    result.push({ title: item.title, pageNumber, depth });
    if (item.items?.length) {
      const children = await flattenOutline(pdf, item.items, depth + 1);
      result.push(...children);
    }
  }
  return result;
}

// ── Main viewer ───────────────────────────────────────────────────────────────

const BASE_PAGE_WIDTH = 500;
const MOBILE_BREAKPOINT = 768;
const ZOOM_STEP = 0.15;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.0;

function calcPageWidth(isMobile: boolean) {
  return isMobile
    ? Math.min(BASE_PAGE_WIDTH, window.innerWidth * 0.88)
    : Math.min(BASE_PAGE_WIDTH, window.innerWidth * 0.38);
}

export default function FlipBookViewer({
  pdfFile,
  onClose,
}: {
  pdfFile: File | string;
  onClose: () => void;
}) {
  const [numPages, setNumPages] = useState(0);
  const [dims, setDims] = useState<PageDimensions>({ width: BASE_PAGE_WIDTH, height: 707 });
  const [aspectRatio, setAspectRatio] = useState(707 / 500);
  const [isMobile, setIsMobile] = useState(false);
  const [scale, setScale] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInputVal, setPageInputVal] = useState('1');
  const [outline, setOutline] = useState<TOCItem[]>([]);
  const [showTOC, setShowTOC] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageTheme, setPageTheme] = useState<PageTheme>('cream');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const flipBookRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);

  // Initialise isMobile after mount (no SSR window access)
  useEffect(() => {
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
  }, []);

  // Resize handler — recalculate dims and mobile flag
  useEffect(() => {
    const handle = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      const w = calcPageWidth(mobile);
      setDims({ width: w, height: Math.round(w * aspectRatio) });
    };
    window.addEventListener('resize', handle);
    return () => window.removeEventListener('resize', handle);
  }, [aspectRatio]);

  // Derived dimensions
  const scaledDims: PageDimensions = {
    width: Math.round(dims.width * scale),
    height: Math.round(dims.height * scale),
  };

  // Book is single-page width on mobile, double on desktop
  const bookCols = isMobile ? 1 : 2;

  // ── Load success ────────────────────────────────────────────────────────────

  const onDocumentLoadSuccess = useCallback(
    async (pdf: PDFDocumentProxy) => {
      setNumPages(pdf.numPages);
      setIsLoading(false);
      setLoadError(null);

      try {
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1 });
        const ar = viewport.height / viewport.width;
        setAspectRatio(ar);
        const mobile = window.innerWidth < MOBILE_BREAKPOINT;
        setIsMobile(mobile);
        const w = calcPageWidth(mobile);
        setDims({ width: w, height: Math.round(w * ar) });
      } catch {
        /* keep defaults */
      }

      try {
        const raw = await pdf.getOutline();
        const items = await flattenOutline(pdf, raw);
        setOutline(items);
      } catch {
        setOutline([]);
      }
    },
    []
  );

  // ── Navigation ──────────────────────────────────────────────────────────────

  const flipPrev = useCallback(() => {
    flipBookRef.current?.pageFlip().flipPrev();
  }, []);

  const flipNext = useCallback(() => {
    flipBookRef.current?.pageFlip().flipNext();
  }, []);

  const flipToPage = useCallback((page: number) => {
    const idx = Math.max(0, page - 1);
    flipBookRef.current?.pageFlip().flip(idx);
  }, []);

  const onFlip = useCallback((e: { data: number }) => {
    const page = e.data + 1;
    setCurrentPage(page);
    setPageInputVal(String(page));
  }, []);

  // ── Zoom ────────────────────────────────────────────────────────────────────

  const zoomIn = () =>
    setScale((s) => parseFloat(Math.min(MAX_ZOOM, s + ZOOM_STEP).toFixed(2)));
  const zoomOut = () =>
    setScale((s) => parseFloat(Math.max(MIN_ZOOM, s - ZOOM_STEP).toFixed(2)));

  // ── Fullscreen ──────────────────────────────────────────────────────────────

  const toggleFullscreen = useCallback(() => {
    const el = roomRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') flipNext();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') flipPrev();
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [flipNext, flipPrev, toggleFullscreen]);

  // ── Page input ──────────────────────────────────────────────────────────────

  const commitPageInput = () => {
    const n = parseInt(pageInputVal, 10);
    if (!isNaN(n) && n >= 1 && n <= numPages) {
      flipToPage(n);
    } else {
      setPageInputVal(String(currentPage));
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loadError) {
    return (
      <div className="reader-room flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <p className="text-red-400 text-lg">{loadError}</p>
          <button
            className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-sm"
            onClick={onClose}
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  const pages = numPages > 0
    ? Array.from({ length: numPages }, (_, i) => i + 1)
    : [];

  return (
    <div ref={roomRef} className="reader-room">
      {/* Back button */}
      <button
        onClick={onClose}
        className="fixed top-4 left-4 z-50 flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm
          bg-black/30 hover:bg-black/50 text-white/70 hover:text-white transition-all backdrop-blur-sm border border-white/10"
        title="Close reader"
      >
        <FiX size={14} /> Close
      </button>

      {/* TOC sidebar */}
      <aside className={`toc-sidebar ${showTOC ? 'open' : ''}`}>
        <TableOfContents
          outline={outline}
          currentPage={currentPage}
          onNavigate={(page) => { flipToPage(page); setShowTOC(false); }}
          onClose={() => setShowTOC(false)}
        />
      </aside>

      {/* Book stage */}
      <div className="book-stage" ref={containerRef}>
        <Document
          file={pdfFile}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={(err) => {
            setLoadError(`Failed to load PDF: ${err.message}`);
            setIsLoading(false);
          }}
          loading={null}
        >
          {isLoading ? (
            <div className="loading-overlay" style={{ position: 'relative', width: 300, height: 400 }}>
              <div className="spinner" />
            </div>
          ) : (
            <div
              className="book-wrapper"
              style={{
                width: scaledDims.width * bookCols,
                height: scaledDims.height,
              }}
            >
              <div
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  width: dims.width * bookCols,
                  height: dims.height,
                }}
              >
                <HTMLFlipBook
                  ref={flipBookRef}
                  width={dims.width}
                  height={dims.height}
                  size="fixed"
                  minWidth={dims.width}
                  maxWidth={dims.width}
                  minHeight={dims.height}
                  maxHeight={dims.height}
                  flippingTime={600}
                  showCover
                  showPageCorners
                  drawShadow
                  maxShadowOpacity={0.5}
                  usePortrait={isMobile}
                  startZIndex={20}
                  autoSize={false}
                  mobileScrollSupport
                  useMouseEvents
                  swipeDistance={30}
                  clickEventForward
                  disableFlipByClick={false}
                  startPage={0}
                  onFlip={onFlip}
                  className=""
                  style={{}}
                >
                  {pages.map((pageNum) => (
                    <PDFPageComponent
                      key={pageNum}
                      pageNumber={pageNum}
                      dims={dims}
                      isRight={pageNum % 2 === 0}
                      pageTheme={pageTheme}
                    />
                  ))}
                </HTMLFlipBook>
              </div>
            </div>
          )}
        </Document>
      </div>

      {/* Controls bar */}
      <div className="controls-bar">
        {/* TOC toggle */}
        <button
          className={`ctrl-btn ${showTOC ? 'active' : ''}`}
          onClick={() => setShowTOC((v) => !v)}
          title="Table of contents (T)"
        >
          <FiList size={16} />
        </button>

        <div className="ctrl-divider" />

        {/* Navigation */}
        <button
          className="ctrl-btn"
          onClick={flipPrev}
          disabled={currentPage <= 1}
          title="Previous page (←)"
        >
          <FiChevronLeft size={18} />
        </button>

        <div className="page-info">
          <input
            className="page-input"
            value={pageInputVal}
            onChange={(e) => setPageInputVal(e.target.value)}
            onBlur={commitPageInput}
            onKeyDown={(e) => e.key === 'Enter' && commitPageInput()}
            aria-label="Current page"
          />
          <span>/ {numPages}</span>
        </div>

        <button
          className="ctrl-btn"
          onClick={flipNext}
          disabled={currentPage >= numPages}
          title="Next page (→)"
        >
          <FiChevronRight size={18} />
        </button>

        <div className="ctrl-divider" />

        {/* Zoom */}
        <button
          className="ctrl-btn"
          onClick={zoomOut}
          disabled={scale <= MIN_ZOOM}
          title="Zoom out"
        >
          <FiZoomOut size={16} />
        </button>

        <span className="zoom-label">{Math.round(scale * 100)}%</span>

        <button
          className="ctrl-btn"
          onClick={zoomIn}
          disabled={scale >= MAX_ZOOM}
          title="Zoom in"
        >
          <FiZoomIn size={16} />
        </button>

        <div className="ctrl-divider" />

        {/* Page colour swatches */}
        <div className="theme-swatches" role="group" aria-label="Page colour">
          <button
            className={`swatch-btn ${pageTheme === 'cream' ? 'active' : ''}`}
            style={{ background: '#f5efe6' }}
            onClick={() => setPageTheme('cream')}
            title="Cream paper"
            aria-label="Cream paper"
          />
          <button
            className={`swatch-btn ${pageTheme === 'white' ? 'active' : ''}`}
            style={{ background: '#ffffff' }}
            onClick={() => setPageTheme('white')}
            title="White paper"
            aria-label="White paper"
          />
        </div>

        <div className="ctrl-divider" />

        {/* Fullscreen */}
        <button
          className="ctrl-btn"
          onClick={toggleFullscreen}
          title="Toggle fullscreen (F)"
        >
          {isFullscreen ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
        </button>
      </div>
    </div>
  );
}

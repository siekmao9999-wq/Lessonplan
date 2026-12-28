'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  Loader2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { toKhmerDigits } from '@/types/exam';

interface PdfCanvasViewerProps {
  src: string;
  title?: string;
  downloadFileName?: string;
  heightClass?: string;
}

interface PdfDocumentLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageLike>;
  destroy: () => Promise<void> | void;
}

interface PdfViewportLike {
  width: number;
  height: number;
}

interface PdfRenderTaskLike {
  promise: Promise<void>;
  cancel: () => void;
}

interface PdfPageLike {
  getViewport: (opts: { scale: number }) => PdfViewportLike;
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfViewportLike;
  }) => PdfRenderTaskLike;
}

function dataUriToUint8Array(dataUri: string): Uint8Array {
  const base64Part = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  const binaryString = window.atob(base64Part);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export default function PdfCanvasViewer({
  src,
  title = 'ឯកសារ PDF',
  downloadFileName,
  heightClass = 'h-[66vh] min-h-[460px]',
}: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<PdfDocumentLike | null>(null);
  const renderTaskRef = useRef<PdfRenderTaskLike | null>(null);

  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [zoom, setZoom] = useState<number>(1);
  const [fitWidthMode, setFitWidthMode] = useState<boolean>(true);
  const [isLoadingDoc, setIsLoadingDoc] = useState<boolean>(true);
  const [isRenderingPage, setIsRenderingPage] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load PDF document whenever `src` changes
  useEffect(() => {
    let cancelled = false;

    async function loadPdf() {
      setIsLoadingDoc(true);
      setErrorMsg(null);
      setNumPages(0);
      setCurrentPage(1);
      setPageInput('1');

      if (pdfDocRef.current) {
        try {
          await pdfDocRef.current.destroy();
        } catch {
          // ignore
        }
        pdfDocRef.current = null;
      }

      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        let pdfBytes: Uint8Array;
        if (src.startsWith('data:')) {
          pdfBytes = dataUriToUint8Array(src);
        } else {
          const response = await fetch(src, { cache: 'force-cache' });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const buffer = await response.arrayBuffer();
          pdfBytes = new Uint8Array(buffer);
        }

        if (cancelled) return;

        const loadingTask = pdfjsLib.getDocument({
          data: pdfBytes,
          useWorkerFetch: false,
          isEvalSupported: false,
        } as unknown as Parameters<typeof pdfjsLib.getDocument>[0]);

        const doc = (await loadingTask.promise) as unknown as PdfDocumentLike;
        if (cancelled) {
          doc.destroy();
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setCurrentPage(1);
        setPageInput('1');
      } catch (err) {
        if (!cancelled) {
          console.error('PdfCanvasViewer load error:', err);
          setErrorMsg('មិនអាចផ្ទុកឯកសារ PDF សម្រាប់បើកអានផ្ទាល់បានទេ។ សូមសាកល្បងទាញយកឯកសារជំនួសវិញ។');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDoc(false);
        }
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      if (pdfDocRef.current) {
        try {
          pdfDocRef.current.destroy();
        } catch {
          // ignore
        }
        pdfDocRef.current = null;
      }
    };
  }, [src]);

  // Render active page onto canvas
  const renderPage = useCallback(async () => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!doc || !canvas || !container || numPages === 0) return;

    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {
        // ignore
      }
      renderTaskRef.current = null;
    }

    setIsRenderingPage(true);
    try {
      const page = await doc.getPage(currentPage);
      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(container.clientWidth - 32, 280);
      const fitScale = availableWidth / baseViewport.width;
      const effectiveScale = fitWidthMode
        ? Math.min(Math.max(fitScale * zoom, 0.4), 3.0)
        : Math.min(Math.max(zoom, 0.5), 3.0);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: effectiveScale });
      const renderViewport = page.getViewport({ scale: effectiveScale * dpr });

      canvas.width = Math.floor(renderViewport.width);
      canvas.height = Math.floor(renderViewport.height);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const task = page.render({
        canvasContext: ctx,
        viewport: renderViewport,
      });
      renderTaskRef.current = task;
      await task.promise;
    } catch (err: unknown) {
      const e = err as { name?: string };
      if (e?.name !== 'RenderingCancelledException') {
        console.warn('PDF page render error:', err);
      }
    } finally {
      setIsRenderingPage(false);
    }
  }, [currentPage, numPages, zoom, fitWidthMode]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  // Keyboard navigation (Left / Right arrows)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (numPages <= 1) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        setCurrentPage((p) => {
          const next = Math.min(numPages, p + 1);
          setPageInput(String(next));
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => {
          const next = Math.max(1, p - 1);
          setPageInput(String(next));
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [numPages]);

  const goToPage = (pageNum: number) => {
    if (numPages <= 0) return;
    const clamped = Math.max(1, Math.min(numPages, pageNum));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const khmerToAscii: Record<string, string> = {
      '០': '0',
      '១': '1',
      '២': '2',
      '៣': '3',
      '៤': '4',
      '៥': '5',
      '៦': '6',
      '៧': '7',
      '៨': '8',
      '៩': '9',
    };
    const normalized = pageInput.replace(/[០-៩]/g, (d) => khmerToAscii[d] ?? d);
    const parsed = Number.parseInt(normalized, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden">
      {/* Khmer Interactive PDF Toolbar */}
      <div className="px-3 py-2 bg-[#152552] text-white border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1 || isLoadingDoc}
            onClick={() => goToPage(currentPage - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 font-bold transition cursor-pointer"
            title="ទំព័រមុន"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ទំព័រមុន</span>
          </button>

          <form onSubmit={handlePageInputSubmit} className="inline-flex items-center gap-1.5">
            <input
              type="text"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageInputSubmit}
              aria-label="លេខទំព័រ"
              className="w-12 text-center py-1 px-1.5 rounded-md bg-white text-slate-950 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <span className="text-amber-200 font-bold tabular-nums whitespace-nowrap">
              / {numPages > 0 ? toKhmerDigits(numPages) : '—'} ទំព័រ
            </span>
          </form>

          <button
            type="button"
            disabled={currentPage >= numPages || isLoadingDoc}
            onClick={() => goToPage(currentPage + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 font-bold transition cursor-pointer"
            title="ទំព័របន្ទាប់"
          >
            <span className="hidden sm:inline">ទំព័របន្ទាប់</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Zoom & Download Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
            title="បង្រួម"
            aria-label="បង្រួម"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="min-w-11 text-center font-mono text-[11px] font-bold text-amber-200">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
            title="ពង្រីក"
            aria-label="ពង្រីក"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setFitWidthMode(true);
              setZoom(1);
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold transition cursor-pointer"
            title="សមនឹងទទឹងអេក្រង់"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden md:inline">សមទំហំ</span>
          </button>

          <a
            href={src}
            download={downloadFileName || `${title}.pdf`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ទាញយក PDF</span>
          </a>
        </div>
      </div>

      {/* Scrollable Canvas Stage */}
      <div
        ref={containerRef}
        className={`relative overflow-auto flex flex-col items-center p-3 sm:p-4 bg-slate-200/90 dark:bg-slate-900 ${heightClass}`}
      >
        {isLoadingDoc ? (
          <div className="my-auto py-12 flex flex-col items-center gap-2.5 text-slate-700 dark:text-slate-300">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-xs font-bold">កំពុងបើកឯកសារ PDF ({title})...</p>
          </div>
        ) : errorMsg ? (
          <div className="my-auto max-w-md p-5 rounded-xl bg-white dark:bg-slate-800 border border-rose-300 dark:border-rose-700 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
              {errorMsg}
            </p>
            <a
              href={src}
              download={downloadFileName || `${title}.pdf`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              <span>ទាញយកឯកសារ PDF</span>
            </a>
          </div>
        ) : (
          <div className="relative flex flex-col items-center">
            {isRenderingPage && (
              <div className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-semibold">
                <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
                <span>កំពុងបង្ហាញទំព័រ...</span>
              </div>
            )}
            <canvas
              ref={canvasRef}
              className="bg-white shadow-lg rounded-md border border-slate-300 dark:border-slate-700 max-w-none"
            />
            {numPages > 1 && (
              <div className="mt-3 flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>ទំព័រមុន</span>
                </button>
                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 font-bold px-2">
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    ទំព័រ {toKhmerDigits(currentPage)} នៃ {toKhmerDigits(numPages)}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={currentPage >= numPages}
                  onClick={() => goToPage(currentPage + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold disabled:opacity-40 cursor-pointer"
                >
                  <span>ទំព័របន្ទាប់</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  PenTool,
  RotateCcw,
  Trash2,
  Download,
  Check,
  Grid,
  Sparkles,
  Maximize2,
  X,
  Palette,
  Eye,
  Eraser,
  Save,
  Layers,
  HelpCircle,
} from 'lucide-react';

// Dynamic import with SSR disabled to prevent hydration errors in Next.js
const CanvasDraw = dynamic(() => import('react-canvas-draw'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-80 flex flex-col items-center justify-center bg-slate-50 text-slate-400 border border-slate-200 rounded-xl">
      <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2" />
      <span className="text-xs font-medium">កំពុងរៀបចំផ្ទាំងគំនូរ (Loading Drawing Canvas)...</span>
    </div>
  ),
}) as any;

export interface LessonDrawingCanvasProps {
  mode?: 'modal' | 'overlay';
  initialImgSrc?: string;
  initialCaption?: string;
  lessonTitle?: string;
  subTopic?: string;
  subject?: string;
  grade?: string;
  onSave?: (dataUrl: string, caption: string) => void;
  onClose?: () => void;
  availableSteps?: { key: string; label: string }[];
  onSaveToStep?: (stepKey: string, dataUrl: string, caption: string) => void;
}

export function LessonDrawingCanvas({
  mode = 'modal',
  initialImgSrc = '',
  initialCaption = '',
  lessonTitle = '',
  subTopic = '',
  subject = '',
  grade = '',
  onSave,
  onClose,
  availableSteps = [],
  onSaveToStep,
}: LessonDrawingCanvasProps) {
  const canvasRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Drawing state
  const [brushColor, setBrushColor] = useState<string>('#0284c7'); // Default Sky Blue
  const [brushRadius, setBrushRadius] = useState<number>(3);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [prevColor, setPrevColor] = useState<string>('#0284c7');
  const [canvasBg, setCanvasBg] = useState<'white' | 'grid' | 'blackboard' | 'template'>(
    initialImgSrc ? 'template' : 'white'
  );
  const [customImgSrc, setCustomImgSrc] = useState<string>(initialImgSrc);
  const [caption, setCaption] = useState<string>(
    initialCaption || `គំនូរ/ដ្យាក្រាមពន្យល់៖ ${subTopic || lessonTitle || 'មេរៀន'}`
  );
  const [canvasWidth, setCanvasWidth] = useState<number>(720);
  const [canvasHeight, setCanvasHeight] = useState<number>(mode === 'overlay' ? 700 : 420);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [selectedStepKey, setSelectedStepKey] = useState<string>(availableSteps[0]?.key || 'step3');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Adjust canvas width according to container size
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const clientWidth = containerRef.current.clientWidth;
        if (clientWidth > 250) {
          // Leave small padding
          const newW = Math.max(320, clientWidth - (mode === 'overlay' ? 24 : 16));
          setCanvasWidth(newW);
          if (mode === 'overlay') {
            const clientHeight = containerRef.current.clientHeight || 750;
            setCanvasHeight(Math.max(500, Math.min(clientHeight - 80, 950)));
          }
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [mode]);

  // Color Swatches
  const COLOR_PRESETS = [
    { color: '#dc2626', label: 'ក្រហម (Red)' },
    { color: '#0284c7', label: 'ខៀវ (Sky Blue)' },
    { color: '#16a34a', label: 'បៃតង (Green)' },
    { color: '#d97706', label: 'ទឹកក្រូច (Amber)' },
    { color: '#9333ea', label: 'ស្វាយ (Purple)' },
    { color: '#0f172a', label: 'ខ្មៅដិត (Black)' },
    { color: 'rgba(250, 204, 21, 0.55)', label: 'ហាយឡាយលឿង (Highlighter)' },
    { color: '#ffffff', label: 'ស (White Chalk)' },
  ];

  // Brush Size Presets
  const BRUSH_SIZES = [
    { size: 2, label: 'ស្តើង (2px)' },
    { size: 4, label: 'មធ្យម (4px)' },
    { size: 7, label: 'ធំ (7px)' },
    { size: 14, label: 'ហាយឡាយ (14px)' },
  ];

  const handleSelectColor = (c: string) => {
    setIsEraser(false);
    setBrushColor(c);
    setPrevColor(c);
    if (c.includes('0.55') && brushRadius < 10) {
      setBrushRadius(14);
    }
  };

  const handleToggleEraser = () => {
    if (!isEraser) {
      setPrevColor(brushColor);
      setIsEraser(true);
      // If blackboard, erase with chalkboard color, else white
      setBrushColor(canvasBg === 'blackboard' ? '#1e3a2b' : '#ffffff');
      setBrushRadius(Math.max(12, brushRadius));
    } else {
      setIsEraser(false);
      setBrushColor(prevColor || '#0284c7');
      setBrushRadius(4);
    }
  };

  const handleUndo = () => {
    if (canvasRef.current?.undo) {
      canvasRef.current.undo();
    }
  };

  const handleClear = () => {
    if (canvasRef.current?.clear) {
      canvasRef.current.clear();
    }
  };

  // Export combined canvas (Background template / color + Teacher's sketches)
  const generateExportDataUrl = useCallback(async (): Promise<string | null> => {
    if (!canvasRef.current) return null;

    try {
      const drawingCanvas = canvasRef.current.canvas?.drawing as HTMLCanvasElement | undefined;
      if (!drawingCanvas) {
        // Fallback to library getDataURL
        if (typeof canvasRef.current.getDataURL === 'function') {
          return canvasRef.current.getDataURL('png', false, '#ffffff');
        }
        return null;
      }

      const w = drawingCanvas.width;
      const h = drawingCanvas.height;

      // Offscreen compositing canvas to bake background and sketches together
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = w;
      exportCanvas.height = h;
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) return null;

      // 1. Fill background
      if (canvasBg === 'blackboard') {
        ctx.fillStyle = '#1e3a2b';
        ctx.fillRect(0, 0, w, h);
      } else if (canvasBg === 'grid') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        // Draw crisp light grid
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        const gridSize = 25;
        for (let x = 0; x < w; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      } else if (canvasBg === 'white') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      } else {
        // Transparent or white
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Draw background image if present
      if (customImgSrc && canvasBg === 'template') {
        await new Promise<void>((resolve) => {
          const bgImg = new Image();
          bgImg.crossOrigin = 'anonymous';
          bgImg.onload = () => {
            // Draw background image centered and scaled nicely
            const r = Math.min(w / bgImg.width, h / bgImg.height);
            const nw = bgImg.width * r;
            const nh = bgImg.height * r;
            const cx = (w - nw) / 2;
            const cy = (h - nh) / 2;
            ctx.drawImage(bgImg, cx, cy, nw, nh);
            resolve();
          };
          bgImg.onerror = () => resolve();
          bgImg.src = customImgSrc;
        });
      }

      // 3. Draw teacher's freehand strokes on top
      ctx.drawImage(drawingCanvas, 0, 0, w, h);

      return exportCanvas.toDataURL('image/png');
    } catch (e) {
      console.warn('Error compositing drawing canvas:', e);
      try {
        if (typeof canvasRef.current.getDataURL === 'function') {
          return canvasRef.current.getDataURL('png', false, '#ffffff');
        }
      } catch {
        // Ignore
      }
      return null;
    }
  }, [canvasBg, customImgSrc]);

  // Handle Save
  const handleSaveToLesson = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await generateExportDataUrl();
      if (dataUrl && onSave) {
        onSave(dataUrl, caption);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Handle Save to specific step (in overlay mode)
  const handleSaveToChosenStep = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await generateExportDataUrl();
      if (dataUrl && onSaveToStep && selectedStepKey) {
        onSaveToStep(selectedStepKey, dataUrl, caption);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Handle PNG download
  const handleDownloadPng = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await generateExportDataUrl();
      if (dataUrl) {
        const link = document.createElement('a');
        link.download = `គំនូរ_${subject || 'មេរៀន'}_${lessonTitle || 'diagram'}.png`;
        link.href = dataUrl;
        link.click();
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`w-full flex flex-col ${
        mode === 'overlay'
          ? 'relative bg-white/95 backdrop-blur-xs rounded-2xl shadow-2xl border-2 border-indigo-500/40 p-4 transition'
          : 'space-y-3'
      }`}
    >
      {/* Canvas Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
            <PenTool className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <span>ផ្ទាំងគូសរូប និងដ្យាក្រាមដោយដៃ (Freehand Canvas)</span>
              {mode === 'overlay' && (
                <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full font-bold">
                  របៀបគូសចំណាំលើកិច្ចតែងការ
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">
              {lessonTitle ? `${lessonTitle} • ${subTopic || subject}` : 'គូសវាសដ្យាក្រាម និងចំណាំ'}
            </div>
          </div>
        </div>

        {/* Action buttons (Undo, Clear, Download, Close) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleUndo}
            title="មិនធ្វើវិញ (Undo)"
            className="p-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg shadow-2xs transition flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">មិនធ្វើវិញ</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            title="សម្អាតផ្ទាំងគំនូរ (Clear All)"
            className="p-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg shadow-2xs transition flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">សម្អាត</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExporting}
            title="ទាញយករូបជា PNG (Download PNG)"
            className="p-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg shadow-2xs transition flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">ទាញយក PNG</span>
          </button>

          {mode === 'overlay' && onClose && (
            <button
              type="button"
              onClick={onClose}
              title="បិទផ្ទាំងគូសចំណាំ (Close Overlay)"
              className="p-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Toolbar: Color Swatches, Brush Size, Background Styles */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Color Palette */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-slate-700 mr-1 flex items-center gap-1">
            <Palette className="w-3.5 h-3.5 text-indigo-600" />
            <span>ពណ៌៖</span>
          </span>
          {COLOR_PRESETS.map((p) => {
            const isSelected = !isEraser && brushColor === p.color;
            return (
              <button
                key={p.color}
                type="button"
                onClick={() => handleSelectColor(p.color)}
                title={p.label}
                className={`w-6 h-6 rounded-full border transition transform active:scale-90 cursor-pointer shadow-2xs ${
                  isSelected
                    ? 'ring-2 ring-indigo-600 ring-offset-2 scale-110'
                    : 'border-slate-300 hover:scale-105'
                }`}
                style={{ backgroundColor: p.color.includes('0.55') ? '#eab308' : p.color }}
              />
            );
          })}

          {/* Eraser */}
          <button
            type="button"
            onClick={handleToggleEraser}
            title="ជ័រលុប (Eraser)"
            className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition cursor-pointer border ${
              isEraser
                ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-300'
            }`}
          >
            <Eraser className="w-3 h-3" />
            <span>ជ័រលុប</span>
          </button>
        </div>

        {/* Brush Size */}
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[11px] font-bold text-slate-700 mr-1">ទំហំប៊ិច៖</span>
          {BRUSH_SIZES.map((b) => (
            <button
              key={b.size}
              type="button"
              onClick={() => {
                setBrushRadius(b.size);
              }}
              className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition cursor-pointer border ${
                brushRadius === b.size
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Background / Canvas Paper Selector */}
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[11px] font-bold text-slate-700 mr-1">ផ្ទៃក្រដាស៖</span>
          <button
            type="button"
            onClick={() => setCanvasBg('white')}
            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition cursor-pointer border ${
              canvasBg === 'white'
                ? 'bg-sky-600 text-white border-sky-700'
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            📄 ក្រដាសស
          </button>
          <button
            type="button"
            onClick={() => setCanvasBg('grid')}
            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition cursor-pointer border ${
              canvasBg === 'grid'
                ? 'bg-sky-600 text-white border-sky-700'
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            📐 ក្រឡាចត្រង្គ
          </button>
          <button
            type="button"
            onClick={() => {
              setCanvasBg('blackboard');
              if (brushColor === '#0f172a') {
                setBrushColor('#ffffff');
              }
            }}
            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition cursor-pointer border ${
              canvasBg === 'blackboard'
                ? 'bg-emerald-800 text-emerald-100 border-emerald-900'
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            🎓 ក្តារខៀន
          </button>
          {customImgSrc && (
            <button
              type="button"
              onClick={() => setCanvasBg('template')}
              className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition cursor-pointer border ${
                canvasBg === 'template'
                  ? 'bg-violet-600 text-white border-violet-700'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
              }`}
            >
              🎨 ដ្យាក្រាមមេរៀន
            </button>
          )}
        </div>
      </div>

      {/* Main Drawing Canvas Container */}
      <div
        className="w-full flex justify-center items-center overflow-hidden rounded-xl border-2 shadow-inner transition"
        style={{
          backgroundColor:
            canvasBg === 'blackboard'
              ? '#1e3a2b'
              : canvasBg === 'white'
              ? '#ffffff'
              : '#f8fafc',
          borderColor: canvasBg === 'blackboard' ? '#14532d' : '#cbd5e1',
        }}
      >
        <CanvasDraw
          ref={canvasRef}
          brushColor={brushColor}
          brushRadius={brushRadius}
          lazyRadius={1}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          hideGrid={canvasBg !== 'grid'}
          gridColor="rgba(148, 163, 184, 0.35)"
          backgroundColor="transparent"
          imgSrc={canvasBg === 'template' ? customImgSrc : ''}
          style={{
            touchAction: 'none',
            cursor: isEraser ? 'cell' : 'crosshair',
          }}
        />
      </div>

      {/* Bottom Save & Caption Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
              <span>🔍 ចំណងជើងពន្យល់គំនូរ (Drawing Caption)៖</span>
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="វាយបញ្ចូលចំណងជើងពន្យល់ដ្យាក្រាម..."
              className="w-full text-xs font-bold text-slate-900 bg-white border border-slate-300 focus:border-indigo-500 rounded-lg px-3 py-1.5 shadow-2xs focus:outline-none"
            />
          </div>

          {/* In overlay mode: option to save directly into a specific step */}
          {mode === 'overlay' && availableSteps.length > 0 && onSaveToStep && (
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={selectedStepKey}
                onChange={(e) => setSelectedStepKey(e.target.value)}
                className="text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-2 shadow-2xs focus:outline-none"
              >
                {availableSteps.map((st) => (
                  <option key={st.key} value={st.key}>
                    {st.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleSaveToChosenStep}
                disabled={isExporting}
                className="px-3.5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>រក្សាទុកក្នុងជំហាននេះ</span>
              </button>
            </div>
          )}

          {/* In modal mode: Save & insert into current lesson step */}
          {mode === 'modal' && onSave && (
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={handleSaveToLesson}
                disabled={isExporting}
                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
              >
                <Check className="w-4 h-4 text-emerald-200" />
                <span>បញ្ចូលរូបគំនូរនេះក្នុងកិច្ចតែងការ</span>
              </button>
            </div>
          )}
        </div>

        {savedSuccess && (
          <div className="p-2 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-xs font-bold flex items-center gap-2 animate-bounce">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>✓ បានរក្សាទុក និងបញ្ចូលរូបគំនូរទៅក្នុងកិច្ចតែងការបង្រៀនដោយជោគជ័យ!</span>
          </div>
        )}
      </div>
    </div>
  );
}

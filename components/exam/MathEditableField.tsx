'use client';

import React, { useRef, useState } from 'react';
import { Pencil, Check, Sigma, Plus, Trash2, Code2, Type } from 'lucide-react';
import { MathText, MathToolbar } from '@/components/MathText';
import { MathLiveInput, MathLiveHandle } from '@/components/exam/MathLiveInput';

interface MathEditableFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  /** Render each line with a subtle step bullet in preview mode */
  asSteps?: boolean;
  /** Force open editor input with live MathType editing */
  forceEdit?: boolean;
  className?: string;
  compact?: boolean;
}

interface LineSegment {
  id: string;
  type: 'text' | 'math';
  value: string;
  isBlock?: boolean;
}

interface EditableLine {
  id: string;
  segments: LineSegment[];
}

let segCounter = 0;
function nextId(prefix: string): string {
  segCounter += 1;
  return `${prefix}-${segCounter}`;
}

/**
 * Parse a single line containing mixed Khmer text and $...$ / $$...$$ formulas into visual segments.
 * If the line contains bare LaTeX commands without $ delimiters (e.g. \frac{...}{...}), treat it as math.
 */
function parseLineToSegments(line: string): LineSegment[] {
  const trimmed = line.trim();
  if (!trimmed) {
    return [{ id: nextId('txt'), type: 'text', value: '' }];
  }

  const regex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;
  const segments: LineSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const before = line.slice(lastIndex, match.index);
      if (before.trim().length > 0) {
        segments.push({ id: nextId('txt'), type: 'text', value: before });
      }
    }

    const raw = match[0];
    if (raw.startsWith('$$') && raw.endsWith('$$')) {
      segments.push({
        id: nextId('math'),
        type: 'math',
        value: raw.slice(2, -2).trim(),
        isBlock: true,
      });
    } else {
      segments.push({
        id: nextId('math'),
        type: 'math',
        value: raw.slice(1, -1).trim(),
        isBlock: false,
      });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    const tail = line.slice(lastIndex);
    if (tail.trim().length > 0 || segments.length === 0) {
      // If the entire line has no Khmer chars and contains raw LaTeX commands, open it directly as MathType
      if (
        segments.length === 0 &&
        !/[\u1780-\u17FF]/.test(tail) &&
        /\\(frac|lim|sqrt|int|sum|vec|mathrm|Delta|infty|alpha|beta|pi|Omega)/.test(tail)
      ) {
        segments.push({ id: nextId('math'), type: 'math', value: tail.trim(), isBlock: false });
      } else {
        segments.push({ id: nextId('txt'), type: 'text', value: tail });
      }
    }
  }

  return segments.length > 0 ? segments : [{ id: nextId('txt'), type: 'text', value: '' }];
}

function parseValueToLines(val: string, multiline: boolean): EditableLine[] {
  if (!val) {
    return [{ id: nextId('line'), segments: [{ id: nextId('txt'), type: 'text', value: '' }] }];
  }
  const rawLines = multiline ? val.split('\n') : [val];
  return rawLines.map((l) => ({
    id: nextId('line'),
    segments: parseLineToSegments(l),
  }));
}

function serializeLines(lines: EditableLine[]): string {
  return lines
    .map((line) => {
      let out = '';
      for (const seg of line.segments) {
        if (seg.type === 'math') {
          const tex = seg.value.trim();
          if (!tex) continue;
          const wrapped = seg.isBlock ? `$$${tex}$$` : `$${tex}$`;
          if (out && !out.endsWith(' ')) out += ' ';
          out += wrapped;
        } else {
          const txt = seg.value;
          if (!txt) continue;
          if (out && !out.endsWith(' ') && !txt.startsWith(' ')) {
            out += ' ';
          }
          out += txt;
        }
      }
      return out.trim();
    })
    .join('\n');
}

export function MathEditableField({
  value,
  onChange,
  placeholder = 'ចុចដើម្បីវាយបញ្ចូលអត្ថបទ ឬរូបមន្ត MathType...',
  multiline = false,
  rows = 3,
  asSteps = false,
  forceEdit = false,
  className = '',
  compact = false,
}: MathEditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showPalette, setShowPalette] = useState(true);
  const [rawCodeMode, setRawCodeMode] = useState(false);
  const [lines, setLines] = useState<EditableLine[]>(() => parseValueToLines(value, multiline));

  // Track the currently focused MathLive box or raw input so ribbon clicks insert right at cursor
  const activeMathHandleRef = useRef<MathLiveHandle | null>(null);
  const activeLineIdRef = useRef<string | null>(null);
  const rawInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const editingActive = forceEdit || isEditing;

  const enterEditMode = () => {
    const parsed = parseValueToLines(value, multiline);
    setLines(parsed);
    activeLineIdRef.current = parsed[0]?.id ?? null;
    // Open the STEM formula palette automatically if the field already contains math or is empty
    const hasMath = parsed.some((l) => l.segments.some((s) => s.type === 'math'));
    setShowPalette(hasMath || !value.trim());
    setRawCodeMode(false);
    setIsEditing(true);
  };

  const commitLines = (nextLines: EditableLine[]) => {
    setLines(nextLines);
    onChange(serializeLines(nextLines));
  };

  const handleUpdateSegment = (lineId: string, segId: string, nextVal: string) => {
    const nextLines = lines.map((line) =>
      line.id === lineId
        ? {
            ...line,
            segments: line.segments.map((s) => (s.id === segId ? { ...s, value: nextVal } : s)),
          }
        : line
    );
    commitLines(nextLines);
  };

  const handleRemoveSegment = (lineId: string, segId: string) => {
    const nextLines = lines.map((line) => {
      if (line.id !== lineId) return line;
      const filtered = line.segments.filter((s) => s.id !== segId);
      return {
        ...line,
        segments: filtered.length > 0 ? filtered : [{ id: nextId('txt'), type: 'text' as const, value: '' }],
      };
    });
    commitLines(nextLines);
  };

  const handleAddSegment = (lineId: string, type: 'text' | 'math', initialValue = '') => {
    const newSeg: LineSegment = { id: nextId(type === 'math' ? 'math' : 'txt'), type, value: initialValue };
    const nextLines = lines.map((line) => {
      if (line.id !== lineId) return line;
      // If the only existing segment is an empty text box and we're adding math, replace it cleanly
      if (
        type === 'math' &&
        line.segments.length === 1 &&
        line.segments[0].type === 'text' &&
        !line.segments[0].value.trim()
      ) {
        return { ...line, segments: [newSeg] };
      }
      return { ...line, segments: [...line.segments, newSeg] };
    });
    activeLineIdRef.current = lineId;
    commitLines(nextLines);
  };

  const handleAddLine = () => {
    const newLine: EditableLine = {
      id: nextId('line'),
      segments: [{ id: nextId('math'), type: 'math', value: '' }],
    };
    activeLineIdRef.current = newLine.id;
    commitLines([...lines, newLine]);
  };

  const handleRemoveLine = (lineId: string) => {
    const filtered = lines.filter((l) => l.id !== lineId);
    const nextLines =
      filtered.length > 0
        ? filtered
        : [{ id: nextId('line'), segments: [{ id: nextId('txt'), type: 'text' as const, value: '' }] }];
    commitLines(nextLines);
  };

  const handleInsertFromRibbon = (wrappedLatex: string, mathliveTemplate?: string) => {
    if (rawCodeMode) {
      const el = rawInputRef.current;
      if (!el) {
        onChange(value ? `${value} ${wrappedLatex}` : wrappedLatex);
        return;
      }
      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const next = value.slice(0, start) + wrappedLatex + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + wrappedLatex.length;
        el.setSelectionRange(pos, pos);
      });
      return;
    }

    const template = mathliveTemplate || wrappedLatex.replace(/^\$+|\$+$/g, '');

    // If a MathLive field is currently active, insert right at the cursor inside it!
    if (activeMathHandleRef.current) {
      activeMathHandleRef.current.insertTemplate(template);
      return;
    }

    // Otherwise, create a new visual MathLive formula box on the active line pre-populated with this formula
    const targetLineId = activeLineIdRef.current || lines[lines.length - 1]?.id;
    const cleanLatex = wrappedLatex.replace(/^\$+|\$+$/g, '');
    if (targetLineId) {
      handleAddSegment(targetLineId, 'math', cleanLatex);
    }
  };

  const renderMathPreviewContent = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return <span className="text-slate-400 italic text-[11.5px]">{placeholder}</span>;
    }

    if (multiline && asSteps) {
      const previewLines = text.split('\n').filter((l) => l.trim().length > 0);
      return (
        <div className="space-y-1.5 leading-relaxed">
          {previewLines.map((line, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-sky-600 font-bold select-none mt-0.5">•</span>
              <div className="flex-1 min-w-0">
                <MathText text={line} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="leading-relaxed">
        <MathText text={text} />
      </div>
    );
  };

  // =========================================================================
  // 1. DEFAULT CLEAN MATHTYPE DISPLAY MODE
  // =========================================================================
  if (!editingActive) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={enterEditMode}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            enterEditMode();
          }
        }}
        title="ចុចដើម្បីកែសម្រួលរូបមន្តជាទម្រង់ MathType"
        className={`group relative w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-sky-400 hover:bg-sky-50/25 dark:hover:bg-sky-950/20 transition cursor-text text-slate-900 dark:text-slate-100 ${
          compact ? 'px-2.5 py-1.5 min-h-[34px]' : 'px-3 py-2 min-h-[40px]'
        } pr-14 ${className}`}
      >
        <div className="text-[12.5px]">{renderMathPreviewContent(value)}</div>
        <span className="absolute right-2 top-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 group-hover:bg-sky-600 text-slate-500 dark:text-slate-300 group-hover:text-white text-[10px] font-semibold transition">
          <Pencil className="w-2.5 h-2.5" />
          <span>កែ</span>
        </span>
      </div>
    );
  }

  // =========================================================================
  // 2. ACTIVE WYSIWYG MATHTYPE EDITOR MODE (NO RAW LATEX IN THE BOX!)
  // =========================================================================
  const activeLines = lines;

  return (
    <div
      className={`w-full rounded-xl border-2 border-sky-400 bg-white dark:bg-slate-950 shadow-sm overflow-hidden ${className}`}
    >
      {/* Top Action Strip */}
      <div className="px-3 py-1.5 bg-sky-50/80 dark:bg-slate-900 border-b border-sky-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10.5px] font-bold text-sky-900 dark:text-sky-300">
          កំពុងកែជាទម្រង់ MathType ផ្ទាល់ (ចុចលើរូបមន្ត ឬប៊ូតុងខាងក្រោមដើម្បីបញ្ចូល)
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowPalette((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold transition cursor-pointer ${
              showPalette
                ? 'bg-sky-600 text-white'
                : 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-slate-600 hover:bg-sky-100'
            }`}
          >
            <Sigma className="w-3 h-3" />
            <span>{showPalette ? 'លាក់របាររូបមន្ត' : 'បើករបាររូបមន្ត'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (rawCodeMode) {
                setLines(parseValueToLines(value, multiline));
              }
              setRawCodeMode((v) => !v);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold border transition cursor-pointer ${
              rawCodeMode
                ? 'bg-amber-100 border-amber-400 text-amber-900'
                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-sky-400'
            }`}
            title="ប្តូរទៅកែជាកូដ LaTeX (សម្រាប់អ្នកជំនាញ)"
          >
            <Code2 className="w-3 h-3" />
            <span>{rawCodeMode ? 'ត្រឡប់ទៅ MathType' : 'កូដ'}</span>
          </button>

          {!forceEdit && (
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setRawCodeMode(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-semibold cursor-pointer"
            >
              <Check className="w-3 h-3" />
              <span>រួចរាល់</span>
            </button>
          )}
        </div>
      </div>

      {/* Comprehensive 5-Tab STEM MathType Ribbon */}
      {showPalette && (
        <div className="p-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950">
          <MathToolbar compact onInsertSymbol={handleInsertFromRibbon} />
        </div>
      )}

      {/* Editor Body: WYSIWYG MathLive Visual Boxes OR Optional Raw Code */}
      {rawCodeMode ? (
        <div className="p-2.5 space-y-2">
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[12.5px]">
            {renderMathPreviewContent(value)}
          </div>
          {multiline ? (
            <textarea
              ref={(el) => {
                rawInputRef.current = el;
              }}
              rows={rows}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] leading-relaxed focus:outline-none focus:border-sky-500 resize-y"
            />
          ) : (
            <input
              ref={(el) => {
                rawInputRef.current = el;
              }}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] focus:outline-none focus:border-sky-500"
            />
          )}
        </div>
      ) : (
        <div className="p-2.5 space-y-2 bg-white dark:bg-slate-950">
          {activeLines.map((line, lineIdx) => {
            const isPureSingleMath = line.segments.length === 1 && line.segments[0].type === 'math';

            return (
              <div
                key={line.id}
                onClick={() => {
                  activeLineIdRef.current = line.id;
                }}
                className={`rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-2 space-y-2`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {multiline && asSteps && (
                    <span className="text-[11px] font-bold text-sky-700 shrink-0 select-none">
                      ជំហាន {lineIdx + 1}.
                    </span>
                  )}

                  {line.segments.map((seg, segIdx) => {
                    if (seg.type === 'math') {
                      return (
                        <div
                          key={seg.id}
                          className={`relative group/seg flex items-center gap-1 ${
                            isPureSingleMath ? 'flex-1 min-w-[200px]' : 'min-w-[130px] max-w-full flex-1 sm:flex-initial'
                          }`}
                        >
                          <MathLiveInput
                            value={seg.value}
                            onChange={(nextTex) => handleUpdateSegment(line.id, seg.id, nextTex)}
                            onFocusField={(handle) => {
                              activeMathHandleRef.current = handle;
                              activeLineIdRef.current = line.id;
                            }}
                            autoFocus={!forceEdit && lineIdx === 0 && segIdx === 0}
                            className="w-full"
                          />
                          {line.segments.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSegment(line.id, seg.id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              title="លុបរូបមន្តនេះ"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div key={seg.id} className="flex items-center gap-1 flex-1 min-w-[140px]">
                        <input
                          type="text"
                          value={seg.value}
                          onFocus={() => {
                            activeMathHandleRef.current = null;
                            activeLineIdRef.current = line.id;
                          }}
                          onChange={(e) => handleUpdateSegment(line.id, seg.id, e.target.value)}
                          placeholder="វាយអក្សរខ្មែរនៅទីនេះ..."
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-[12.5px] focus:outline-none focus:border-sky-500"
                        />
                        {line.segments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSegment(line.id, seg.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                            title="លុបប្រអប់អក្សរនេះ"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {multiline && activeLines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(line.id)}
                      className="ml-auto p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                      title="លុបជួរនេះ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Inline Segment Helpers */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleAddSegment(line.id, 'math', '')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10.5px] font-semibold cursor-pointer"
                  >
                    <Sigma className="w-3 h-3" />
                    <span>+ បន្ថែមប្រអប់រូបមន្ត MathType</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddSegment(line.id, 'text', '')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[10.5px] font-semibold cursor-pointer"
                  >
                    <Type className="w-3 h-3" />
                    <span>+ បន្ថែមអក្សរខ្មែរ</span>
                  </button>
                </div>
              </div>
            );
          })}

          {multiline && (
            <button
              type="button"
              onClick={handleAddLine}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-800 border border-dashed border-slate-300 hover:border-sky-400 text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{asSteps ? 'បន្ថែមជំហានដំណោះស្រាយថ្មី' : 'បន្ថែមជួរថ្មី'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

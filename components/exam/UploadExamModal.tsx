'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  Sparkles,
  Loader2,
  CheckCircle2,
  ClipboardList,
  Table2,
  FileCheck2,
  Trash2,
  AlertCircle,
  ClipboardPaste,
} from 'lucide-react';
import { ExamPackage, ExamTrack, ExamType, toKhmerDigits } from '@/types/exam';

export interface UploadExamDefaults {
  grade: string;
  track: ExamTrack;
  subject: string;
  examType: ExamType;
  monthLabel: string;
  academicYear: string;
  examSessionDate: string;
  schoolName: string;
  authorName: string;
  authorPhone: string;
  totalScore: number;
  durationMinutes: number;
}

interface UploadExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaults: UploadExamDefaults;
  onExamParsed: (
    pkg: ExamPackage,
    summary: {
      questionCount: number;
      mcqCount: number;
      essayCount: number;
      totalScore: number;
      durationMinutes: number;
    }
  ) => void;
}

function formatFileSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function UploadExamModal({
  isOpen,
  onClose,
  defaults,
  onExamParsed,
}: UploadExamModalProps) {
  const [inputTab, setInputTab] = useState<'file' | 'paste'>('file');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState<string>('');
  const [autoDetectMeta, setAutoDetectMeta] = useState<boolean>(true);
  const [extraInstructions, setExtraInstructions] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressMessage, setProgressMessage] = useState<string>(
    'កំពុងអានវិញ្ញាសា និងបង្កើតឯកសារទាំង ៤ ដោយស្វ័យប្រវត្តិ...'
  );
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleAddFiles = (incoming: FileList | File[]) => {
    setErrorMsg(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    setSelectedFiles((prev) => {
      const merged = [...prev];
      for (const f of list) {
        if (merged.length >= 6) break;
        const alreadyExists = merged.some(
          (existing) => existing.name === f.name && existing.size === f.size
        );
        if (!alreadyExists) merged.push(f);
      }
      return merged;
    });
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (inputTab === 'file' && selectedFiles.length === 0) {
      setErrorMsg('សូមជ្រើសរើសឯកសារវិញ្ញាសា (PDF, Word .docx, ឬរូបភាពវិញ្ញាសា) ជាមុនសិន ។');
      return;
    }
    if (inputTab === 'paste' && !pastedText.trim()) {
      setErrorMsg('សូមបិទភ្ជាប់អត្ថបទប្រធានវិញ្ញាសាជាមុនសិន ។');
      return;
    }

    const totalSize = selectedFiles.reduce((s, f) => s + f.size, 0);
    if (totalSize > 20 * 1024 * 1024) {
      setErrorMsg('ទំហំឯកសារសរុបធំជាង 20 MB សូមបង្រួមទំហំ ឬបំបែកឯកសារ ។');
      return;
    }

    setIsProcessing(true);
    setElapsedSec(0);
    setProgressMessage('កំពុងរៀបចំឯកសារវិញ្ញាសា និងផ្ញើទៅម៉ាស៊ីនវិភាគ AI...');

    const startedAt = Date.now();
    const localTimer = window.setInterval(() => {
      setElapsedSec(Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
    }, 1000);

    try {
      // Eagerly read selected files into memory once so retries never hit ERR_UPLOAD_FILE_CHANGED
      // and send safe ASCII filenames to avoid non-ASCII/Khmer multipart proxy hiccups.
      const preparedFiles: Array<{ blob: Blob; safeName: string; originalName: string }> = [];
      if (inputTab === 'file') {
        for (let idx = 0; idx < selectedFiles.length; idx++) {
          const f = selectedFiles[idx];
          let bytes: ArrayBuffer;
          try {
            bytes = await f.arrayBuffer();
          } catch {
            setErrorMsg(
              `មិនអាចអានឯកសារ «${f.name}» បានទេ — សូមរក្សាទុកឯកសារក្នុងម៉ាស៊ីនសិន (កុំបើកផ្ទាល់ពី Drive/Telegram) រួចសាកល្បងជ្រើសរើសម្តងទៀត ។`
            );
            return;
          }
          const extMatch = f.name.toLowerCase().match(/\.([a-z0-9]+)$/);
          const ext = extMatch ? extMatch[1] : f.type.includes('pdf') ? 'pdf' : 'bin';
          const mime =
            f.type ||
            (ext === 'pdf'
              ? 'application/pdf'
              : ext === 'jpg' || ext === 'jpeg'
              ? 'image/jpeg'
              : ext === 'png'
              ? 'image/png'
              : ext === 'webp'
              ? 'image/webp'
              : 'application/octet-stream');
          preparedFiles.push({
            blob: new Blob([bytes], { type: mime }),
            safeName: `exam_file_${idx + 1}.${ext}`,
            originalName: f.name,
          });
        }
      }

      const buildFormData = (responseMode: 'stream' | 'json') => {
        const fd = new FormData();
        if (inputTab === 'file') {
          for (const pf of preparedFiles) {
            fd.append('files', pf.blob, pf.safeName);
          }
          fd.append(
            'originalNames',
            JSON.stringify(preparedFiles.map((pf) => pf.originalName))
          );
        } else {
          fd.append('pastedText', pastedText.trim());
        }

        fd.append('responseMode', responseMode);
        fd.append('grade', defaults.grade);
        fd.append('track', defaults.track);
        fd.append('subject', defaults.subject);
        fd.append('examType', defaults.examType);
        fd.append('monthLabel', defaults.monthLabel);
        fd.append('academicYear', defaults.academicYear);
        fd.append('examSessionDate', defaults.examSessionDate);
        fd.append('schoolName', defaults.schoolName);
        fd.append('authorName', defaults.authorName);
        fd.append('authorPhone', defaults.authorPhone);
        fd.append('totalScore', String(defaults.totalScore));
        fd.append('durationMinutes', String(defaults.durationMinutes));
        fd.append('autoDetectMeta', String(autoDetectMeta));
        if (extraInstructions.trim()) {
          fd.append('extraInstructions', extraInstructions.trim());
        }
        return fd;
      };

      const finishSuccess = (payload: any) => {
        onExamParsed(payload.examPackage, {
          questionCount:
            payload.detectedSummary?.questionCount ?? payload.examPackage.items.length,
          mcqCount: payload.detectedSummary?.mcqCount ?? 0,
          essayCount: payload.detectedSummary?.essayCount ?? 0,
          totalScore:
            payload.detectedSummary?.totalScore ?? payload.examPackage.metadata.totalScore,
          durationMinutes:
            payload.detectedSummary?.durationMinutes ??
            payload.examPackage.metadata.durationMinutes,
        });
        setSelectedFiles([]);
        setPastedText('');
        setExtraInstructions('');
        onClose();
      };

      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      const isTransientNetworkMessage = (msg: string) => {
        const lower = msg.toLowerCase();
        return (
          lower.includes('failed to fetch') ||
          lower.includes('networkerror') ||
          lower.includes('load failed') ||
          lower.includes('network request failed') ||
          lower.includes('aborted') ||
          lower.includes('timeout') ||
          lower.includes('stream_ended_without_result')
        );
      };

      const MAX_ATTEMPTS = 3;
      const RETRY_DELAYS_MS = [1200, 2500];
      let lastErrorMessage = 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីនវិភាគ AI បានទេ';

      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        // Attempt 1 uses NDJSON streaming for live progress; retries switch to single-shot JSON
        // so proxies/browsers that terminate long streaming responses still succeed cleanly.
        const mode: 'stream' | 'json' = attempt === 1 ? 'stream' : 'json';
        const url = mode === 'json' ? '/api/parse-exam?mode=json' : '/api/parse-exam';

        if (attempt > 1) {
          setProgressMessage(
            `ការភ្ជាប់រអាក់រអួល កំពុងព្យាយាមភ្ជាប់ឡើងវិញស្វ័យប្រវត្តិ (លើកទី ${toKhmerDigits(attempt)}/${toKhmerDigits(MAX_ATTEMPTS)})...`
          );
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 75000);

        try {
          const res = await fetch(url, {
            method: 'POST',
            body: buildFormData(mode),
            signal: controller.signal,
            cache: 'no-store',
          });

          const contentType = res.headers.get('content-type') || '';

          // Handle NDJSON streaming response with live keep-alive progress
          if (res.ok && contentType.includes('application/x-ndjson') && res.body) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let finalPayload: any = null;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() ?? '';

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                  const evt = JSON.parse(trimmed);
                  if (evt.type === 'progress') {
                    if (typeof evt.message === 'string') setProgressMessage(evt.message);
                    if (typeof evt.elapsedSec === 'number') setElapsedSec(evt.elapsedSec);
                  } else if (evt.type === 'result' || evt.type === 'error') {
                    finalPayload = evt;
                  }
                } catch {
                  // ignore malformed partial line
                }
              }
            }

            if (buffer.trim()) {
              try {
                const evt = JSON.parse(buffer.trim());
                if (evt.type === 'result' || evt.type === 'error') {
                  finalPayload = evt;
                }
              } catch {
                // ignore
              }
            }

            if (finalPayload?.success && finalPayload.examPackage) {
              finishSuccess(finalPayload);
              return;
            }

            if (finalPayload && finalPayload.type === 'error') {
              setErrorMsg(
                finalPayload.error || 'មិនអាចវិភាគឯកសារវិញ្ញាសាបានទេ សូមសាកល្បងម្តងទៀត ។'
              );
              return;
            }

            // Stream ended unexpectedly without a final result/error — treat as transient & retry in JSON mode
            throw new Error('stream_ended_without_result');
          }

          // Standard JSON / HTTP response
          const rawText = await res.text();
          let data: any = null;
          try {
            data = JSON.parse(rawText);
          } catch {
            data = null;
          }

          if (res.ok && data?.success && data.examPackage) {
            finishSuccess(data);
            return;
          }

          const shouldRetryStatus = [502, 503, 504].includes(res.status);
          if (shouldRetryStatus && attempt < MAX_ATTEMPTS) {
            lastErrorMessage = `HTTP ${res.status}`;
            await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 2000);
            continue;
          }

          setErrorMsg(
            data?.error ||
              `មិនអាចវិភាគឯកសារវិញ្ញាសាបានទេ (HTTP ${res.status}) សូមសាកល្បងម្តងទៀត ។`
          );
          return;
        } catch (err: any) {
          const msg = err?.name === 'AbortError' ? 'timeout' : String(err?.message || err || '');
          lastErrorMessage = msg || 'Failed to fetch';

          if (attempt < MAX_ATTEMPTS && isTransientNetworkMessage(lastErrorMessage)) {
            await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 2000);
            continue;
          }
          break;
        } finally {
          window.clearTimeout(timeoutId);
        }
      }

      const detail =
        lastErrorMessage === 'timeout'
          ? ' (លើសពេលរង់ចាំ)'
          : lastErrorMessage
          ? ` (${lastErrorMessage.slice(0, 80)})`
          : '';
      setErrorMsg(
        `ការភ្ជាប់ទៅម៉ាស៊ីនវិភាគ AI ត្រូវបានរំខាន${detail} — ប្រព័ន្ធបានព្យាយាមភ្ជាប់ឡើងវិញ ${toKhmerDigits(MAX_ATTEMPTS)} ដងរួចហើយ។ សូមពិនិត្យអ៊ីនធឺណិត ឬថតរូបវិញ្ញាសា Upload ជា PNG/JPG ។`
      );
    } finally {
      window.clearInterval(localTimer);
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[92vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#101c3d] via-[#152552] to-[#1a2d63] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <h2 className="font-moul text-sm sm:text-[15px] text-amber-200 flex items-center gap-2 leading-relaxed">
              <UploadCloud className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Upload វិញ្ញាសា — បង្កើតចម្លើយ ប័ណ្ណសំណួរ &amp; គម្រោងលម្អិតអូតូ</span>
            </h2>
            <p className="text-[11.5px] text-slate-300 leading-relaxed">
              ផ្ទុកឡើងវិញ្ញាសាដែលមានស្រាប់ (PDF, Word .docx, រូបភាពថតវិញ្ញាសា ឬបិទភ្ជាប់អត្ថបទ) ដើម្បីឱ្យ AI ដោះស្រាយចម្លើយលម្អិត បង្កើតប័ណ្ណសំណួរ និងតារាងគម្រោងលម្អិត MoEYS ស្វ័យប្រវត្តិ
            </p>
          </div>
          <button
            type="button"
            onClick={() => !isProcessing && onClose()}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-40 shrink-0"
            aria-label="បិទ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Auto-generated 4 outputs strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { icon: FileText, label: '១. វិញ្ញាសារូបមន្តស្អាត', tone: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800' },
              { icon: CheckCircle2, label: '២. ចម្លើយ & អត្រាកំណែ', tone: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' },
              { icon: ClipboardList, label: '៣. ប័ណ្ណសំណួរផ្លូវការ', tone: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' },
              { icon: Table2, label: '៤. គម្រោងលម្អិត (១១ ជួរ)', tone: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`px-2.5 py-2 rounded-xl border flex items-center gap-1.5 font-bold text-[11px] ${item.tone}`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="leading-snug">{item.label}</span>
                </div>
              );
            })}
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => {
                setInputTab('file');
                setErrorMsg(null);
              }}
              className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                inputTab === 'file'
                  ? 'bg-white dark:bg-slate-900 text-[#152552] dark:text-amber-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload ឯកសារ (PDF · Word · រូបភាព)</span>
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => {
                setInputTab('paste');
                setErrorMsg(null);
              }}
              className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                inputTab === 'paste'
                  ? 'bg-white dark:bg-slate-900 text-[#152552] dark:text-amber-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ClipboardPaste className="w-4 h-4" />
              <span>បិទភ្ជាប់អត្ថបទវិញ្ញាសា</span>
            </button>
          </div>

          {/* File Upload Dropzone */}
          {inputTab === 'file' ? (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt"
                disabled={isProcessing}
                onChange={(e) => {
                  if (e.target.files) handleAddFiles(e.target.files);
                }}
                className="hidden"
              />

              <div
                onClick={() => !isProcessing && fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isProcessing) setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (!isProcessing && e.dataTransfer.files) {
                    handleAddFiles(e.dataTransfer.files);
                  }
                }}
                className={`p-6 rounded-2xl border-2 border-dashed text-center transition cursor-pointer ${
                  isDragging
                    ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
                    : 'border-slate-300 dark:border-slate-700 hover:border-sky-500 bg-slate-50/80 dark:bg-slate-800/40'
                }`}
              >
                <UploadCloud className="w-10 h-10 text-sky-600 dark:text-amber-400 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  ចុចជ្រើសឯកសារវិញ្ញាសា ឬអូសទម្លាក់ទីនេះ
                </div>
                <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                  គាំទ្រ PDF, Word (.docx), រូបភាពវិញ្ញាសា (PNG / JPG — អាចជ្រើសច្រើនទំព័ររហូតដល់ ៦ រូប), និង .txt (អតិបរមា 20 MB)
                </p>
              </div>

              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    <span>
                      ឯកសារដែលបានជ្រើស ({toKhmerDigits(selectedFiles.length)} ឯកសារ)
                    </span>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => {
                        setSelectedFiles([]);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      សម្អាតទាំងអស់
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {selectedFiles.map((file, idx) => {
                      const isImg =
                        file.type.startsWith('image/') ||
                        /\.(png|jpe?g|webp)$/i.test(file.name);
                      return (
                        <div
                          key={`${file.name}-${idx}`}
                          className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isImg ? (
                              <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            ) : (
                              <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                                {file.name}
                              </div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                ទំហំ៖ {formatFileSize(file.size)}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => handleRemoveFile(idx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-100/70 dark:hover:bg-rose-950/60 cursor-pointer shrink-0"
                            title="ដកចេញ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800 dark:text-amber-100">
                បិទភ្ជាប់ប្រធានសំណួរវិញ្ញាសានៅទីនេះ *
              </label>
              <textarea
                rows={7}
                disabled={isProcessing}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={'ឧទាហរណ៍៖\nI. (១០ ពិន្ទុ) គណនាលីមីត lim (x->2) (x^2 - 4)/(x - 2)\nII. (១៥ ពិន្ទុ) ដោះស្រាយសមីការ 2x^2 - 5x + 2 = 0 ...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 leading-relaxed focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {/* Auto-detect header metadata option + Extra AI instruction */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoDetectMeta}
                disabled={isProcessing}
                onChange={(e) => setAutoDetectMeta(e.target.checked)}
                className="mt-0.5 accent-amber-600 w-4 h-4 cursor-pointer shrink-0"
              />
              <span className="text-slate-700 dark:text-slate-200 font-semibold leading-relaxed">
                ស្វែងរកព័ត៌មានក្បាលវិញ្ញាសា (កម្រិតថ្នាក់ មុខវិជ្ជា ពិន្ទុសរុប និងរយៈពេល) ស្វ័យប្រវត្តិពីឯកសារ{' '}
                <span className="text-slate-500 dark:text-slate-400 font-normal">
                  (បើគ្មាន នឹងប្រើ {defaults.grade} • {defaults.subject} • {toKhmerDigits(defaults.totalScore)} ពិន្ទុ)
                </span>
              </span>
            </label>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-amber-100">
                ការណែនាំបន្ថែមដល់ AI (ស្រេចចិត្ត)
              </label>
              <input
                type="text"
                disabled={isProcessing}
                value={extraInstructions}
                onChange={(e) => setExtraInstructions(e.target.value)}
                placeholder="ឧ. ដាក់ពិន្ទុសរុប ៥០ ពិន្ទុ ឬ បន្ថែមរបៀបដោះស្រាយទី២ សម្រាប់លំហាត់គណនា..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Processing Status */}
          {isProcessing && (
            <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800 flex items-center gap-3">
              <Loader2 className="w-6 h-6 text-sky-600 dark:text-amber-400 animate-spin shrink-0" />
              <div className="space-y-0.5 flex-1 min-w-0">
                <div className="font-bold text-sky-950 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>{progressMessage}</span>
                  {elapsedSec > 0 && (
                    <span className="text-[11px] font-bold text-sky-700 dark:text-amber-300 tabular-nums shrink-0">
                      {toKhmerDigits(elapsedSec)} វិនាទី
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-sky-700 dark:text-slate-300">
                  សូមរង់ចាំបន្តិច កុំបិទផ្ទាំងនេះ — ប្រព័ន្ធកំពុងបង្កើតវិញ្ញាសា ចម្លើយលម្អិត ប័ណ្ណសំណួរ និងគម្រោងលម្អិតព្រមគ្នា
                </div>
              </div>
            </div>
          )}

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-start gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={isProcessing}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#152552] to-sky-700 hover:from-[#1d3370] hover:to-sky-600 text-white font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>កំពុងវិភាគវិញ្ញាសា...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>វិភាគវិញ្ញាសា &amp; បង្កើតទាំង ៤ ឯកសារអូតូ</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

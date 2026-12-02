'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import {
  X,
  FileText,
  Download,
  Award,
  Plus,
  BookOpen,
  BarChart3,
  CheckCircle2,
  Eye,
  GraduationCap,
  Layers,
  Filter,
} from 'lucide-react';
import {
  OFFICIAL_PISA_DOCUMENTS,
  OFFICIAL_PISA_SAMPLE_ITEMS,
  PISA_PROFICIENCY_TABLES,
  CAMBODIA_PISA_BENCHMARKS,
  PISA_DIRECTIVE_05_POINTS,
  OfficialPisaSamplePreset,
  OfficialPisaSubjectFilter,
} from '@/lib/pisa-official-docs';
import { toKhmerDigits } from '@/types/exam';

const PdfCanvasViewer = dynamic(() => import('@/components/PdfCanvasViewer'), {
  ssr: false,
});

interface PisaDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSubject?: string;
  onInsertSampleItem?: (preset: OfficialPisaSamplePreset) => void;
}

type ModalTab = 'pdfs' | 'samples' | 'framework';

export default function PisaDocumentsModal({
  isOpen,
  onClose,
  defaultSubject,
  onInsertSampleItem,
}: PisaDocumentsModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('pdfs');
  const [selectedDocId, setSelectedDocId] = useState<string>(OFFICIAL_PISA_DOCUMENTS[0].id);
  const [subjectFilter, setSubjectFilter] = useState<'all' | OfficialPisaSubjectFilter>(() => {
    if (defaultSubject === 'គណិតវិទ្យា') return 'គណិតវិទ្យា';
    if (defaultSubject === 'រូបវិទ្យា') return 'រូបវិទ្យា';
    if (defaultSubject === 'គីមីវិទ្យា') return 'គីមីវិទ្យា';
    return 'all';
  });
  const [expandedSampleId, setExpandedSampleId] = useState<string | null>(
    OFFICIAL_PISA_SAMPLE_ITEMS[0].id
  );
  const [insertedIds, setInsertedIds] = useState<Record<string, boolean>>({});

  const selectedDoc = useMemo(
    () =>
      OFFICIAL_PISA_DOCUMENTS.find((d) => d.id === selectedDocId) ||
      OFFICIAL_PISA_DOCUMENTS[0],
    [selectedDocId]
  );

  const filteredSamples = useMemo(() => {
    if (subjectFilter === 'all') return OFFICIAL_PISA_SAMPLE_ITEMS;
    return OFFICIAL_PISA_SAMPLE_ITEMS.filter((item) => item.subjectTag === subjectFilter);
  }, [subjectFilter]);

  if (!isOpen) return null;

  const handleInsert = (preset: OfficialPisaSamplePreset) => {
    if (!onInsertSampleItem) return;
    onInsertSampleItem(preset);
    setInsertedIds((prev) => ({ ...prev, [preset.id]: true }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs no-print">
      <div className="w-full max-w-6xl max-h-[92vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header — Khmer Royal Navy & Gold */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#101c3d] via-[#152552] to-[#1a2b5e] text-white border-b border-amber-500/30 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-moul text-sm sm:text-base text-amber-200 leading-relaxed truncate">
                ឯកសារ និងសំណួរតេស្ត PISA ផ្លូវការ (MoEYS EQID • ២០២៥)
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID) • សេចក្តីណែនាំលេខ ០៥ អយក.សណន • ឯកសារ PDF ទាំង ៣ ក្បាល និងសំណួរគំរូផ្លូវការ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label="បិទផ្ទាំងឯកសារ PISA"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('pdfs')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'pdfs'
                ? 'bg-[#152552] dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-amber-500'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>១. ឯកសារ PDF ផ្លូវការ ({toKhmerDigits(OFFICIAL_PISA_DOCUMENTS.length)} ក្បាល)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('samples')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'samples'
                ? 'bg-[#152552] dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-amber-500'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>២. សំណួរគំរូ PISA ផ្លូវការ ({toKhmerDigits(OFFICIAL_PISA_SAMPLE_ITEMS.length)} សំណួរ)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('framework')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'framework'
                ? 'bg-[#152552] dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-amber-500'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>៣. ក្របខណ្ឌ &amp; កម្រិតពិន្ទុ PISA (២០២២–២០២៥)</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50/40 dark:bg-slate-950/30">
          {/* ==============================================================
              TAB 1: OFFICIAL MOEYS PISA PDF DOCUMENTS + EMBEDDED READER
             ============================================================== */}
          {activeTab === 'pdfs' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
              {/* Left Column: 3 Official PDF Cards */}
              <div className="lg:col-span-4 space-y-3">
                {OFFICIAL_PISA_DOCUMENTS.map((doc, idx) => {
                  const isActive = doc.id === selectedDoc.id;
                  return (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer space-y-2 ${
                        isActive
                          ? 'bg-amber-50/90 dark:bg-[#162244] border-amber-500 dark:border-amber-400 shadow-sm'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-400/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-600/50 px-2 py-0.5 rounded-md">
                          ឯកសារទី {toKhmerDigits(idx + 1)} • {doc.pageCountLabel}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {doc.year}
                        </span>
                      </div>

                      <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 leading-relaxed">
                        {doc.shortTitle}
                      </h3>

                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {doc.issuer}
                      </p>

                      <div className="pt-1 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isActive ? 'កំពុងបើកអាន' : 'ចុចដើម្បីអាន PDF'}</span>
                        </span>

                        <a
                          href={doc.pdfUrl}
                          download={doc.downloadFileName}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-800 dark:text-slate-200 text-[11px] font-bold transition"
                        >
                          <Download className="w-3 h-3" />
                          <span>ទាញយក</span>
                        </a>
                      </div>
                    </div>
                  );
                })}

                {/* Highlights of active document */}
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-500" />
                    <span>ខ្លឹមសារសំខាន់ៗក្នុងឯកសារនេះ</span>
                  </div>
                  <ul className="space-y-1.5 text-[11.5px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedDoc.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right Column: Embedded PDF Viewer */}
              <div className="lg:col-span-8 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden min-h-[540px]">
                <div className="px-4 py-3 bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 truncate">
                      {selectedDoc.title}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {selectedDoc.pageCountLabel} • {selectedDoc.category} • ឆ្នាំ {selectedDoc.year}
                    </div>
                  </div>
                  <a
                    href={selectedDoc.pdfUrl}
                    download={selectedDoc.downloadFileName}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#152552] dark:bg-amber-500 hover:opacity-90 text-white dark:text-slate-950 text-xs font-bold transition shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ទាញយក PDF ពេញលេញ</span>
                  </a>
                </div>

                <div className="p-2 flex-1">
                  <PdfCanvasViewer
                    key={selectedDoc.id}
                    src={selectedDoc.pdfUrl}
                    title={selectedDoc.title}
                    downloadFileName={selectedDoc.downloadFileName}
                    heightClass="h-[62vh] min-h-[460px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 2: AUTHENTIC OFFICIAL MOEYS PISA SAMPLE ITEMS (1-CLICK INSERT)
             ============================================================== */}
          {activeTab === 'samples' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300 mr-1">
                    <Filter className="w-3.5 h-3.5 text-amber-500" />
                    <span>មុខវិជ្ជា ៖</span>
                  </span>
                  {(
                    [
                      { id: 'all', label: `ទាំងអស់ (${toKhmerDigits(OFFICIAL_PISA_SAMPLE_ITEMS.length)})` },
                      { id: 'គណិតវិទ្យា', label: 'គណិតវិទ្យា' },
                      { id: 'រូបវិទ្យា', label: 'រូបវិទ្យា' },
                      { id: 'គីមីវិទ្យា', label: 'គីមីវិទ្យា' },
                      { id: 'អំណាន', label: 'អំណាន (MoEYS ២០២៥)' },
                    ] as const
                  ).map((f) => {
                    const active = subjectFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSubjectFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          active
                            ? 'bg-[#152552] dark:bg-amber-500 text-white dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-400">
                  ចុច «+ បញ្ចូលក្នុងវិញ្ញាសា» ដើម្បីភ្ជាប់សំណួរផ្លូវការចូលទាំង ៤ ឯកសារដោយស្វ័យប្រវត្តិ
                </span>
              </div>

              {/* Sample Items Grid */}
              <div className="space-y-3">
                {filteredSamples.map((preset) => {
                  const isExpanded = expandedSampleId === preset.id;
                  const wasInserted = Boolean(insertedIds[preset.id]);

                  return (
                    <div
                      key={preset.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs"
                    >
                      <div className="p-4 flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1 min-w-[240px]">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                              {preset.subjectTag}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700">
                              {preset.item.pisaLevel || 'PISA'}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {preset.item.format === 'mcq' ? 'ពហុជ្រើសរើស' : 'សំណួរសរសេរ'} • {toKhmerDigits(preset.item.points)} ពិន្ទុ
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">
                              ប្រភព៖ {preset.sourceDocTitle} ({preset.sourcePageRef})
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                            {preset.titleKh}
                          </h3>

                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-bold text-slate-800 dark:text-slate-200">សមត្ថភាព PISA៖</span>{' '}
                            {preset.item.pisaCompetency} •{' '}
                            <span className="font-bold text-slate-800 dark:text-slate-200">បរិបទ៖</span>{' '}
                            {preset.item.pisaContext} •{' '}
                            <span className="font-bold text-slate-800 dark:text-slate-200">សមស្រប៖</span>{' '}
                            {preset.gradeRecommendation}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSampleId(isExpanded ? null : preset.id)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isExpanded ? 'បង្រួម' : 'មើលលម្អិត'}</span>
                          </button>

                          {onInsertSampleItem && (
                            <button
                              type="button"
                              onClick={() => handleInsert(preset)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                                wasInserted
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-xs'
                              }`}
                            >
                              {wasInserted ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {wasInserted ? 'បានបញ្ចូល (បន្ថែមទៀត)' : '+ បញ្ចូលក្នុងវិញ្ញាសា'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs leading-relaxed">
                          {preset.item.contextPassage && (
                            <div className="p-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 text-slate-800 dark:text-amber-100">
                              <div className="font-bold text-amber-900 dark:text-amber-300 mb-1">
                                ស្ថានភាព / អត្ថបទគោល (Stimulus)៖
                              </div>
                              <p>{preset.item.contextPassage}</p>
                            </div>
                          )}

                          <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 space-y-2">
                            <div className="font-bold text-slate-900 dark:text-slate-50">
                              ប្រធានសំណួរ៖
                            </div>
                            <p className="whitespace-pre-line">{preset.item.prompt}</p>

                            {preset.item.subItems && preset.item.subItems.length > 0 && (
                              <ul className="space-y-1.5 pl-2 pt-1">
                                {preset.item.subItems.map((sub, i) => (
                                  <li key={i} className="text-slate-800 dark:text-slate-200">
                                    <span className="font-bold">{sub.subLabel}</span> {sub.prompt}
                                  </li>
                                ))}
                              </ul>
                            )}

                            {preset.item.mcqOptions && preset.item.mcqOptions.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                {preset.item.mcqOptions.map((opt) => (
                                  <div
                                    key={opt.label}
                                    className={`p-2 rounded-lg border text-xs ${
                                      opt.isCorrect
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200 font-bold'
                                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    <span>{opt.label}. </span>
                                    <span>{opt.text}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200">
                            <span className="font-bold">ចម្លើយសង្ខេប &amp; អត្រាកំណែ៖ </span>
                            <span>{preset.item.finalAnswer}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 3: OFFICIAL MOEYS FRAMEWORK, BENCHMARKS & PROFICIENCY TABLE
             ============================================================== */}
          {activeTab === 'framework' && (
            <div className="space-y-5">
              {/* Directive 05 / 2025 Summary */}
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-500/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#152552] dark:text-amber-300">
                  <GraduationCap className="w-4 h-4 text-amber-500" />
                  <span>សេចក្តីណែនាំលេខ ០៥ អយក.សណន (ឆ្នាំ២០២៥) និងក្របខណ្ឌវាយតម្លៃ PISA ផ្លូវការ</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {PISA_DIRECTIVE_05_POINTS.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {toKhmerDigits(i + 1)}.
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Cambodia PISA-D 2017 vs PISA 2022 Benchmarks */}
              <div className="space-y-2.5">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50">
                  លទ្ធផល PISA របស់កម្ពុជា (PISA-D ២០១៧ ធៀបនឹង PISA ២០២២ — ប្រភព MoEYS EQID / ADB)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {CAMBODIA_PISA_BENCHMARKS.map((row) => (
                    <div
                      key={row.domain}
                      className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-amber-200">
                          {row.domain}
                        </span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md tabular-nums">
                          +{toKhmerDigits(row.delta)} ពិន្ទុ
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            PISA-D ២០១៧
                          </div>
                          <div className="text-base font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                            {toKhmerDigits(row.pisaD2017)}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            កម្រិត ២+ ៖ {row.level2Plus2017}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                          <div className="text-[10.5px] text-sky-700 dark:text-sky-300 font-semibold">
                            PISA ២០២២
                          </div>
                          <div className="text-base font-bold text-sky-900 dark:text-sky-200 tabular-nums">
                            {toKhmerDigits(row.pisa2022)}
                          </div>
                          <div className="text-[10.5px] text-sky-700 dark:text-sky-300">
                            កម្រិត ២+ ៖ {row.level2Plus2022}
                          </div>
                        </div>
                      </div>

                      <div className="pt-1 text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                        <span>មធ្យម ASEAN៖ {toKhmerDigits(row.aseanAvg)}</span>
                        <span>OECD៖ {toKhmerDigits(row.oecdAvg)}</span>
                        <span>អធិការកិច្ច ទី១១៖ {row.g11Inspection2024}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Official Proficiency Score Cutoffs Table */}
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-[#152552] text-white text-xs sm:text-sm font-bold flex items-center justify-between">
                  <span>តារាងកម្រិតពិន្ទុសមត្ថភាព PISA ផ្លូវការ (ក្រោម ១គ ដល់ កម្រិត ៦)</span>
                  <span className="text-[11px] text-amber-300 font-semibold">MoEYS EQID • OECD</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-left">
                        <th className="px-3.5 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                          កម្រិតសមត្ថភាព
                        </th>
                        <th className="px-3.5 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                          អំណាន &amp; វិទ្យាសាស្ត្រ (ពិន្ទុ)
                        </th>
                        <th className="px-3.5 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                          គណិតវិទ្យា (ពិន្ទុ)
                        </th>
                        <th className="px-3.5 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700">
                          អត្ថន័យកម្រិតសមត្ថភាពសិស្ស
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {PISA_PROFICIENCY_TABLES.map((row) => (
                        <tr
                          key={row.level}
                          className={
                            row.isBaseline
                              ? 'bg-amber-50/90 dark:bg-amber-950/35 font-semibold'
                              : 'border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                          }
                        >
                          <td className="px-3.5 py-2.5 font-bold text-slate-900 dark:text-amber-200 whitespace-nowrap">
                            {row.level}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {row.readingScienceRange}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {row.mathRange}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300 leading-relaxed">
                            {row.meaningKh}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

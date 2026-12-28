'use client';

import React, { useState } from 'react';
import {
  X,
  Save,
  Pencil,
  Plus,
  Trash2,
  FileText,
  CheckCircle2,
  Table2,
  ClipboardList,
  Eye,
  Code2,
} from 'lucide-react';
import {
  ExamQuestionItem,
  COGNITIVE_LEVELS,
  DIFFICULTY_LEVELS,
  CognitiveLevel,
  DifficultyKhmer,
  QuestionFormat,
  QuestionSource,
  CurriculumAlignment,
  McqOption,
  ExamSubItem,
  RubricTier,
  PISA_CONTEXTS,
  PISA_LEVELS,
  toKhmerDigits,
} from '@/types/exam';
import { MathEditableField } from '@/components/exam/MathEditableField';
import { resolveMcqOptions } from '@/lib/exam-mcq-helper';

export type EditorFocusTab = 'paper' | 'answer' | 'blueprint' | 'card';

interface QuestionItemEditorModalProps {
  item: ExamQuestionItem;
  initialTab?: EditorFocusTab;
  onClose: () => void;
  onSave: (updated: ExamQuestionItem) => void;
}

const DEFAULT_MCQ_OPTIONS: McqOption[] = [
  { label: 'ក', text: '', isCorrect: true, analysis: 'ត្រឹមត្រូវ ៖ ...' },
  { label: 'ខ', text: '', isCorrect: false, analysis: 'ខុស ៖ ...' },
  { label: 'គ', text: '', isCorrect: false, analysis: 'ខុស ៖ ...' },
  { label: 'ឃ', text: '', isCorrect: false, analysis: 'ខុស ៖ ...' },
];

export function QuestionItemEditorModal({
  item,
  initialTab = 'paper',
  onClose,
  onSave,
}: QuestionItemEditorModalProps) {
  const [draft, setDraft] = useState<ExamQuestionItem>(() => ({
    ...item,
    mcqOptions:
      item.mcqOptions && item.mcqOptions.length > 0
        ? resolveMcqOptions(item).map((o) => ({ ...o }))
        : undefined,
    subItems: item.subItems
      ? item.subItems.map((s) => ({ ...s, solutionSteps: [...s.solutionSteps] }))
      : undefined,
    solutionSteps: [...(item.solutionSteps || [])],
    alternativeSolutionSteps: item.alternativeSolutionSteps ? [...item.alternativeSolutionSteps] : undefined,
    rubricTiers: (item.rubricTiers || []).map((t) => ({ ...t })),
  }));

  const [activeTab, setActiveTab] = useState<EditorFocusTab>(initialTab);
  const [expandAllEditors, setExpandAllEditors] = useState(false);

  const handleSaveClean = () => {
    const cleaned: ExamQuestionItem = {
      ...draft,
      solutionSteps: draft.solutionSteps.map((s) => s.trimEnd()).filter((s) => s.trim().length > 0),
      alternativeSolutionSteps: draft.alternativeSolutionSteps
        ? (() => {
            const arr = draft.alternativeSolutionSteps.map((s) => s.trimEnd()).filter((s) => s.trim().length > 0);
            return arr.length > 0 ? arr : undefined;
          })()
        : undefined,
      subItems: draft.subItems
        ? draft.subItems.map((sub) => ({
            ...sub,
            solutionSteps: sub.solutionSteps.map((s) => s.trimEnd()).filter((s) => s.trim().length > 0),
          }))
        : undefined,
    };
    onSave(cleaned);
  };

  const handleFormatChange = (nextFormat: QuestionFormat) => {
    if (nextFormat === 'mcq') {
      setDraft({
        ...draft,
        format: 'mcq',
        mcqOptions:
          draft.mcqOptions && draft.mcqOptions.length === 4
            ? draft.mcqOptions
            : DEFAULT_MCQ_OPTIONS.map((o) => ({ ...o })),
      });
    } else {
      setDraft({
        ...draft,
        format: 'essay',
      });
    }
  };

  const handleUpdateMcqOption = (idx: number, patch: Partial<McqOption>) => {
    const base = draft.mcqOptions && draft.mcqOptions.length > 0 ? draft.mcqOptions : DEFAULT_MCQ_OPTIONS;
    const next = base.map((opt, i) => {
      if (patch.isCorrect === true) {
        return i === idx ? { ...opt, ...patch, isCorrect: true } : { ...opt, isCorrect: false };
      }
      return i === idx ? { ...opt, ...patch } : opt;
    });
    setDraft({ ...draft, mcqOptions: next });
  };

  const handleAddSubItem = () => {
    const existing = draft.subItems || [];
    const labels = ['ក.', 'ខ.', 'គ.', 'ឃ.', 'ង.'];
    const nextSub: ExamSubItem = {
      subLabel: labels[existing.length] || `${toKhmerDigits(existing.length + 1)}.`,
      prompt: '',
      points: 5,
      solutionSteps: ['ជំហានដំណោះស្រាយ... (ពិន្ទុ ៥)'],
      finalAnswer: '',
    };
    setDraft({ ...draft, subItems: [...existing, nextSub] });
  };

  const handleUpdateSubItem = (idx: number, patch: Partial<ExamSubItem>) => {
    const next = (draft.subItems || []).map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setDraft({ ...draft, subItems: next });
  };

  const handleRemoveSubItem = (idx: number) => {
    const next = (draft.subItems || []).filter((_, i) => i !== idx);
    setDraft({ ...draft, subItems: next.length > 0 ? next : undefined });
  };

  const handleAddRubricTier = () => {
    const nextTier: RubricTier = {
      scoreValue: Math.max(0, Math.floor(draft.points / 2)),
      label: `ពិន្ទុមធ្យម (${toKhmerDigits(Math.max(0, Math.floor(draft.points / 2)))})`,
      criteria: '',
    };
    setDraft({ ...draft, rubricTiers: [...draft.rubricTiers, nextTier] });
  };

  const handleUpdateRubricTier = (idx: number, patch: Partial<RubricTier>) => {
    const next = draft.rubricTiers.map((t, i) => (i === idx ? { ...t, ...patch } : t));
    setDraft({ ...draft, rubricTiers: next });
  };

  const handleRemoveRubricTier = (idx: number) => {
    const next = draft.rubricTiers.filter((_, i) => i !== idx);
    setDraft({ ...draft, rubricTiers: next });
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-xs">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <Pencil className="w-4 h-4 text-sky-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-moul text-sm text-slate-900 dark:text-slate-100 truncate">
                កែសម្រួលសំណួរ — ភ្ជាប់ស្វ័យប្រវត្តិទាំង ៤ ទម្រង់
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                លេខរៀង {draft.orderLabel} · កូដ {draft.code} · {toKhmerDigits(draft.points)} ពិន្ទុ · {toKhmerDigits(draft.durationMinutes)} នាទី
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Synchronized Editor Tabs + MathType View Mode Switch */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'paper' as EditorFocusTab, label: '១. វិញ្ញាសា (ប្រធាន & ជម្រើស)', icon: FileText },
              { id: 'answer' as EditorFocusTab, label: '២. ចម្លើយ & អត្រាកំណែ', icon: CheckCircle2 },
              { id: 'blueprint' as EditorFocusTab, label: '៣. គម្រោងលម្អិត (១១ ជួរ)', icon: Table2 },
              { id: 'card' as EditorFocusTab, label: '៤. ប័ណ្ណសំណួរ & កម្រិតពិន្ទុ', icon: ClipboardList },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setExpandAllEditors((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
              expandAllEditors
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300 hover:bg-sky-100'
            }`}
            title="ប្តូររវាងការបង្ហាញជា MathType ស្អាត (ចុចលើប្រអប់ណាមួយដើម្បីកែ) ឬបើកកែគ្រប់ប្រអប់"
          >
            {expandAllEditors ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>បង្ហាញជា MathType ស្អាត</span>
              </>
            ) : (
              <>
                <Code2 className="w-3.5 h-3.5" />
                <span>បើកកែគ្រប់ប្រអប់</span>
              </>
            )}
          </button>
        </div>

        {/* Scrollable Tab Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: EXAM PAPER (PROMPT, MCQ OPTIONS, SUB-ITEMS) */}
          {activeTab === 'paper' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">លេខរៀងសំណួរ</label>
                  <input
                    type="text"
                    value={draft.orderLabel}
                    onChange={(e) => setDraft({ ...draft, orderLabel: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ផ្នែក / ក្រុមសំណួរ</label>
                  <input
                    type="text"
                    value={draft.sectionGroup}
                    onChange={(e) => setDraft({ ...draft, sectionGroup: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ទម្រង់សំណួរ</label>
                  <select
                    value={draft.format}
                    onChange={(e) => handleFormatChange(e.target.value as QuestionFormat)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  >
                    <option value="essay">សរសេរ (Essay)</option>
                    <option value="mcq">ពហុជ្រើសរើស (MCQ)</option>
                    <option value="fill_blank">បំពេញចន្លោះ (Fill-in-the-blank)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ពិន្ទុសំណួរ</label>
                  <input
                    type="number"
                    min={1}
                    value={draft.points}
                    onChange={(e) => setDraft({ ...draft, points: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
              </div>

              {/* PISA Test Toggle & Metadata */}
              <div
                className={`rounded-xl border p-3 space-y-2.5 ${
                  draft.isPisa
                    ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700'
                    : 'bg-slate-50/70 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isPisa)}
                    onChange={(e) => {
                      const nextPisa = e.target.checked;
                      setDraft({
                        ...draft,
                        isPisa: nextPisa,
                        sectionGroup: nextPisa
                          ? 'ផ្នែកទី៣៖ សំណួរតេស្ត PISA (ការអនុវត្តក្នុងជីវភាពជាក់ស្តែង)'
                          : draft.sectionGroup.includes('PISA')
                          ? 'ផ្នែកទី២៖ សំណួរសរសេរ'
                          : draft.sectionGroup,
                        pisaContext: nextPisa ? draft.pisaContext || PISA_CONTEXTS[1] : undefined,
                        pisaCompetency: nextPisa
                          ? draft.pisaCompetency || 'បង្កើតទម្រង់ អនុវត្ត និងបកស្រាយលទ្ធផលក្នុងជីវភាព'
                          : undefined,
                        pisaLevel: nextPisa ? draft.pisaLevel || PISA_LEVELS[1] : undefined,
                      });
                    }}
                    className="accent-amber-600 w-4 h-4 cursor-pointer"
                  />
                  <span>សម្គាល់ជាសំណួរ តេស្ត PISA (ភ្ជាប់បង្ហាញលើវិញ្ញាសា ចម្លើយ គម្រោង និងប័ណ្ណសំណួរ)</span>
                </label>

                {draft.isPisa && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">បរិបទ PISA</label>
                      <select
                        value={draft.pisaContext || PISA_CONTEXTS[1]}
                        onChange={(e) => setDraft({ ...draft, pisaContext: e.target.value })}
                        className="w-full rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                      >
                        {PISA_CONTEXTS.map((ctx) => (
                          <option key={ctx} value={ctx}>
                            {ctx}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កម្រិត PISA</label>
                      <select
                        value={draft.pisaLevel || PISA_LEVELS[1]}
                        onChange={(e) => setDraft({ ...draft, pisaLevel: e.target.value })}
                        className="w-full rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                      >
                        {PISA_LEVELS.map((lv) => (
                          <option key={lv} value={lv}>
                            {lv}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">សមត្ថភាព PISA</label>
                      <input
                        type="text"
                        value={draft.pisaCompetency || ''}
                        onChange={(e) => setDraft({ ...draft, pisaCompetency: e.target.value })}
                        className="w-full rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  {draft.isPisa
                    ? 'អត្ថបទ / បរិបទស្ថានភាពជាក់ស្តែង (តេស្ត PISA — ចុចដើម្បីកែ)'
                    : 'អត្ថបទជំនួយ / បរិបទ (ស្រេចចិត្ត — ចុចដើម្បីកែ)'}
                </label>
                <MathEditableField
                  multiline
                  rows={2}
                  forceEdit={expandAllEditors}
                  value={draft.contextPassage || ''}
                  onChange={(val) =>
                    setDraft({ ...draft, contextPassage: val.trim() ? val : undefined })
                  }
                  placeholder="ទុកទំនេរ បើគ្មានអត្ថបទជំនួយ..."
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  ប្រធានសំណួរ (បង្ហាញជា MathType — ចុចលើប្រអប់ដើម្បីកែ ឬបញ្ចូលរូបមន្ត គណិត·រូប·គីមី·ជីវ)
                </label>
                <MathEditableField
                  multiline
                  rows={3}
                  forceEdit={expandAllEditors}
                  value={draft.prompt}
                  onChange={(val) => setDraft({ ...draft, prompt: val })}
                />
              </div>

              {/* MCQ Choices Editor */}
              {draft.format === 'mcq' && (
                <div className="space-y-2.5 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50/70 dark:bg-slate-950/50">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    ជម្រើសចម្លើយពហុជ្រើសរើស (គូសធីកលើចម្លើយត្រឹមត្រូវ ១)
                  </div>
                  {(draft.mcqOptions || DEFAULT_MCQ_OPTIONS).map((opt, idx) => (
                    <div
                      key={opt.label}
                      className={`p-2.5 rounded-lg border space-y-2 ${
                        opt.isCorrect
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <input
                          type="radio"
                          name="mcq-correct"
                          checked={opt.isCorrect}
                          onChange={() => handleUpdateMcqOption(idx, { isCorrect: true })}
                          className="accent-emerald-600 cursor-pointer mt-2.5 shrink-0"
                        />
                        <span className="font-bold w-6 mt-1.5 shrink-0">{opt.label}.</span>
                        <div className="flex-1 min-w-0">
                          <MathEditableField
                            compact
                            forceEdit={expandAllEditors}
                            value={opt.text}
                            onChange={(val) => handleUpdateMcqOption(idx, { text: val })}
                            placeholder={`ខ្លឹមសារជម្រើស ${opt.label}...`}
                          />
                        </div>
                      </div>
                      <div className="pl-12">
                        <MathEditableField
                          compact
                          forceEdit={expandAllEditors}
                          value={opt.analysis}
                          onChange={(val) => handleUpdateMcqOption(idx, { analysis: val })}
                          placeholder="ការវិភាគជម្រើសចម្លើយ (បង្ហាញក្នុងប័ណ្ណសំណួរ)..."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Essay Sub-Items Editor */}
              {draft.format === 'essay' && (
                <div className="space-y-2.5 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50/70 dark:bg-slate-950/50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      សំណួររង (ក. ខ. គ. — ស្រេចចិត្ត)
                    </span>
                    <button
                      type="button"
                      onClick={handleAddSubItem}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>បន្ថែមសំណួររង</span>
                    </button>
                  </div>

                  {(!draft.subItems || draft.subItems.length === 0) ? (
                    <p className="text-[11px] text-slate-500">
                      គ្មានសំណួររងទេ (សំណួរនេះបង្ហាញជាប្រធានតែមួយ) ។
                    </p>
                  ) : (
                    draft.subItems.map((sub, si) => (
                      <div
                        key={si}
                        className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <input
                            type="text"
                            value={sub.subLabel}
                            onChange={(e) => handleUpdateSubItem(si, { subLabel: e.target.value })}
                            className="w-14 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 font-bold text-center shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <MathEditableField
                              compact
                              forceEdit={expandAllEditors}
                              value={sub.prompt}
                              onChange={(val) => handleUpdateSubItem(si, { prompt: val })}
                              placeholder="ប្រធានសំណួររង..."
                            />
                          </div>
                          <input
                            type="number"
                            min={1}
                            value={sub.points}
                            onChange={(e) =>
                              handleUpdateSubItem(si, { points: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-center shrink-0"
                            title="ពិន្ទុ"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSubItem(si)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                            title="លុបសំណួររង"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10.5px] font-semibold text-slate-500">
                            ដំណោះស្រាយលម្អិតសម្រាប់ {sub.subLabel} (ទម្រង់ MathType — ១ ជួរ = ១ ជំហាន)
                          </span>
                          <MathEditableField
                            multiline
                            asSteps
                            rows={3}
                            forceEdit={expandAllEditors}
                            value={sub.solutionSteps.join('\n')}
                            onChange={(val) =>
                              handleUpdateSubItem(si, {
                                solutionSteps: val.split('\n'),
                              })
                            }
                            placeholder="ជំហានដំណោះស្រាយសម្រាប់សំណួររងនេះ (១ ជួរ = ១ ជំហាន)..."
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ANSWER KEY & SOLUTIONS */}
          {activeTab === 'answer' && (
            <div className="space-y-4">
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  ជំហានដំណោះស្រាយលម្អិត (របៀបទី១ · ១ ជួរ = ១ ជំហាន · ដាក់ (ពិន្ទុ ...) នៅចុងជំហាន)
                </label>
                <MathEditableField
                  multiline
                  asSteps
                  rows={6}
                  forceEdit={expandAllEditors}
                  value={draft.solutionSteps.join('\n')}
                  onChange={(val) =>
                    setDraft({
                      ...draft,
                      solutionSteps: val.split('\n'),
                    })
                  }
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  ដំណោះស្រាយរបៀបទី២ (ស្រេចចិត្ត — បង្ហាញជា ២ ជួរឈរក្នុងប័ណ្ណសំណួរ)
                </label>
                <MathEditableField
                  multiline
                  asSteps
                  rows={4}
                  forceEdit={expandAllEditors}
                  value={(draft.alternativeSolutionSteps || []).join('\n')}
                  onChange={(val) => {
                    const lines = val.split('\n');
                    setDraft({
                      ...draft,
                      alternativeSolutionSteps: lines.some((l) => l.trim().length > 0) ? lines : undefined,
                    });
                  }}
                  placeholder="ទុកទំនេរ បើមានតែ ១ របៀប..."
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  ចម្លើយសន្និដ្ឋានក្នុងប្រអប់ (ដូចនេះ ...)
                </label>
                <MathEditableField
                  forceEdit={expandAllEditors}
                  value={draft.finalAnswer}
                  onChange={(val) => setDraft({ ...draft, finalAnswer: val })}
                />
              </div>
            </div>
          )}

          {/* TAB 3: 11-COLUMN BLUEPRINT SPECIFICATION */}
          {activeTab === 'blueprint' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    សមត្ថភាព / មុខវិជ្ជារង / ខ្លឹមសាររង
                  </label>
                  <input
                    type="text"
                    value={draft.domain}
                    onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ជំពូក មេរៀន</label>
                  <input
                    type="text"
                    value={draft.chapterLesson}
                    onChange={(e) => setDraft({ ...draft, chapterLesson: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">លេខកូដសំណួរ</label>
                  <input
                    type="text"
                    value={draft.code}
                    onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  លទ្ធផលសិក្សា (Learning Outcome)
                </label>
                <MathEditableField
                  multiline
                  rows={2}
                  forceEdit={expandAllEditors}
                  value={draft.learningOutcome}
                  onChange={(val) => setDraft({ ...draft, learningOutcome: val })}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កម្មវិធីសិក្សា</label>
                  <select
                    value={draft.curriculumAlignment}
                    onChange={(e) =>
                      setDraft({ ...draft, curriculumAlignment: e.target.value as CurriculumAlignment })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
                  >
                    <option value="program">កម្មវិធីសិក្សា</option>
                    <option value="standard">ស្តង់ដាកម្មវិធីសិក្សា</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កម្រិតពុទ្ធិ</label>
                  <select
                    value={draft.cognitiveLevel}
                    onChange={(e) => setDraft({ ...draft, cognitiveLevel: e.target.value as CognitiveLevel })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
                  >
                    {COGNITIVE_LEVELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កម្រិតលំបាក</label>
                  <select
                    value={draft.difficulty}
                    onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as DifficultyKhmer })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
                  >
                    {DIFFICULTY_LEVELS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">រយៈពេល (នាទី)</label>
                  <input
                    type="number"
                    min={1}
                    value={draft.durationMinutes}
                    onChange={(e) =>
                      setDraft({ ...draft, durationMinutes: Math.max(1, Number(e.target.value) || 5) })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ពិន្ទុ</label>
                  <input
                    type="number"
                    min={1}
                    value={draft.points}
                    onChange={(e) => setDraft({ ...draft, points: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: QUESTION CARD METADATA & RUBRIC TIERS */}
          {activeTab === 'card' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ប្រភពសំណួរ</label>
                  <select
                    value={draft.source}
                    onChange={(e) => setDraft({ ...draft, source: e.target.value as QuestionSource })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                  >
                    <option value="សៀវភៅសិក្សាគោល">សៀវភៅសិក្សាគោល</option>
                    <option value="សៀវភៅគ្រូ">សៀវភៅគ្រូ</option>
                    <option value="អ្នកនិពន្ធ">អ្នកនិពន្ធ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">គោលបំណងនៃសំណួរ</label>
                  <MathEditableField
                    compact
                    forceEdit={expandAllEditors}
                    value={draft.questionPurpose}
                    onChange={(val) => setDraft({ ...draft, questionPurpose: val })}
                  />
                </div>
              </div>

              {/* Partial Credit Rubric Tiers */}
              <div className="space-y-2.5 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50/70 dark:bg-slate-950/50">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    កម្រិតដាក់ពិន្ទុបន្តបន្ទាប់ (អត្រាកំណែក្នុងប័ណ្ណសំណួរ)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddRubricTier}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>បន្ថែមកម្រិតពិន្ទុ</span>
                  </button>
                </div>

                {draft.rubricTiers.map((tier, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-start bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800"
                  >
                    <input
                      type="number"
                      min={0}
                      value={tier.scoreValue}
                      onChange={(e) =>
                        handleUpdateRubricTier(idx, { scoreValue: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="col-span-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-center font-bold"
                      title="តម្លៃពិន្ទុ"
                    />
                    <input
                      type="text"
                      value={tier.label}
                      onChange={(e) => handleUpdateRubricTier(idx, { label: e.target.value })}
                      placeholder="ឈ្មោះកម្រិត (ឧ. ពិន្ទុពេញ)"
                      className="col-span-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 font-semibold"
                    />
                    <div className="col-span-6 min-w-0">
                      <MathEditableField
                        compact
                        forceEdit={expandAllEditors}
                        value={tier.criteria}
                        onChange={(val) => handleUpdateRubricTier(idx, { criteria: val })}
                        placeholder="លក្ខខណ្ឌទទួលបានពិន្ទុ..."
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRubricTier(idx)}
                      className="col-span-1 p-1.5 text-slate-400 hover:text-rose-600 flex justify-center cursor-pointer"
                      title="លុបកម្រិតនេះ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60">
          <span className="text-[11px] text-slate-500">
            រាល់ការរក្សាទុកនឹងធ្វើបច្ចុប្បន្នភាពដោយស្វ័យប្រវត្តិលើ វិញ្ញាសា ចម្លើយ គម្រោង និងប័ណ្ណសំណួរ
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="button"
              onClick={handleSaveClean}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>រក្សាទុក & ភ្ជាប់ទាំង ៤ ទម្រង់</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

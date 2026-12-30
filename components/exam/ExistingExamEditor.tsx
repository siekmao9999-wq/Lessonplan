'use client';

import React, { useMemo, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  Search,
  Eye,
  EyeOff,
  FileText,
  ListChecks,
  BookOpen,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  type CognitiveLevel,
  type DifficultyKhmer,
  type ExamPackage,
  type ExamQuestionItem,
  type ExamSubItem,
  type ExamTrack,
  type ExamType,
  type McqOption,
  type QuestionFormat,
  EXAM_TYPE_LABELS,
  KHMER_MONTHS,
  toKhmerDigits,
} from '@/types/exam';
import { MathText } from '@/components/MathText';

interface ExistingExamEditorProps {
  examPackage: ExamPackage;
  onSave: (updated: ExamPackage) => void;
  onPreview?: (updated: ExamPackage) => void;
  onCancel?: () => void;
}

type EditorSectionTab = 'meta' | 'items' | 'instructions';
type FormatFilter = 'all' | QuestionFormat;

const FORMAT_LABELS: Record<QuestionFormat, string> = {
  mcq: 'ពហុជ្រើសរើស',
  fill_blank: 'បំពេញចន្លោះ',
  essay: 'សំណួរសរសេរ',
};

const COGNITIVE_LEVELS: CognitiveLevel[] = [
  'ចងចាំ',
  'យល់',
  'អនុវត្ត',
  'វិភាគ',
  'វាយតម្លៃ',
  'បង្កើត',
];

const DIFFICULTIES: DifficultyKhmer[] = ['ងាយ', 'មធ្យម', 'លំបាក'];

const TRACKS: ExamTrack[] = ['ទូទៅ', 'វិទ្យាសាស្ត្រ', 'វិទ្យាសាស្ត្រសង្គម'];

const GRADES = [
  'ថ្នាក់ទី១',
  'ថ្នាក់ទី២',
  'ថ្នាក់ទី៣',
  'ថ្នាក់ទី៤',
  'ថ្នាក់ទី៥',
  'ថ្នាក់ទី៦',
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
  'ថ្នាក់ទី១២',
];

const MCQ_LABELS: Array<'ក' | 'ខ' | 'គ' | 'ឃ'> = ['ក', 'ខ', 'គ', 'ឃ'];

function cloneExamPackage(pkg: ExamPackage): ExamPackage {
  return JSON.parse(JSON.stringify(pkg)) as ExamPackage;
}

function createNewQuestion(format: QuestionFormat, nextIndex: number, grade: string): ExamQuestionItem {
  const baseId = `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const khNum = toKhmerDigits(nextIndex);
  const mcqOptions: McqOption[] | undefined =
    format === 'mcq'
      ? MCQ_LABELS.map((label, idx) => ({
          label,
          text: '',
          isCorrect: idx === 0,
          analysis: '',
        }))
      : undefined;

  return {
    id: baseId,
    code: `ED-${nextIndex}`,
    orderLabel: `${khNum}.`,
    sectionGroup:
      format === 'mcq'
        ? 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស'
        : format === 'fill_blank'
        ? 'ផ្នែកទី២៖ បំពេញចន្លោះ'
        : 'ផ្នែកទី៣៖ សំណួរសរសេរ',
    domain: grade,
    chapterLesson: '',
    learningOutcome: '',
    curriculumAlignment: 'standard',
    format,
    cognitiveLevel: format === 'mcq' ? 'ចងចាំ' : 'អនុវត្ត',
    difficulty: 'មធ្យម',
    durationMinutes: format === 'mcq' ? 5 : 15,
    points: format === 'mcq' ? 5 : 10,
    source: 'អ្នកនិពន្ធ',
    prompt: '',
    subItems: [],
    mcqOptions,
    solutionSteps: [],
    finalAnswer: '',
    questionPurpose: '',
    rubricTiers: [],
  };
}

export function ExistingExamEditor({
  examPackage,
  onSave,
  onPreview,
  onCancel,
}: ExistingExamEditorProps) {
  const [draft, setDraft] = useState<ExamPackage>(() => cloneExamPackage(examPackage));
  const [prevPkgId, setPrevPkgId] = useState<string>(examPackage.id);
  const [activeTab, setActiveTab] = useState<EditorSectionTab>('items');
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(
    examPackage.items[0]?.id ?? null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showMathPreview, setShowMathPreview] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [newInstruction, setNewInstruction] = useState('');

  // Keep draft synchronized when user switches to a different exam
  if (examPackage.id !== prevPkgId) {
    setPrevPkgId(examPackage.id);
    setDraft(cloneExamPackage(examPackage));
    setExpandedItemId(examPackage.items[0]?.id ?? null);
    setConfirmDeleteId(null);
    setIsDirty(false);
    setJustSaved(false);
  }

  const touch = (next: ExamPackage) => {
    setDraft(next);
    setIsDirty(true);
    setJustSaved(false);
  };

  const totals = useMemo(() => {
    const score = draft.items.reduce((sum, item) => sum + (Number(item.points) || 0), 0);
    const duration = draft.items.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0);
    return { score, duration, count: draft.items.length };
  }, [draft.items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return draft.items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (formatFilter !== 'all' && item.format !== formatFilter) return false;
        if (!q) return true;
        return (
          item.prompt.toLowerCase().includes(q) ||
          item.orderLabel.toLowerCase().includes(q) ||
          item.sectionGroup.toLowerCase().includes(q) ||
          item.chapterLesson.toLowerCase().includes(q)
        );
      });
  }, [draft.items, searchQuery, formatFilter]);

  const updateMeta = <K extends keyof ExamPackage['metadata']>(
    field: K,
    value: ExamPackage['metadata'][K]
  ) => {
    touch({
      ...draft,
      metadata: {
        ...draft.metadata,
        [field]: value,
      },
    });
  };

  const updateItem = (itemId: string, updater: (item: ExamQuestionItem) => ExamQuestionItem) => {
    touch({
      ...draft,
      items: draft.items.map((item) => (item.id === itemId ? updater(item) : item)),
    });
  };

  const handleAddItem = (format: QuestionFormat) => {
    const nextItem = createNewQuestion(format, draft.items.length + 1, draft.metadata.grade);
    touch({
      ...draft,
      items: [...draft.items, nextItem],
    });
    setActiveTab('items');
    setFormatFilter('all');
    setSearchQuery('');
    setExpandedItemId(nextItem.id);
  };

  const handleMoveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.items.length) return;
    const nextItems = [...draft.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    touch({ ...draft, items: nextItems });
  };

  const handleDuplicateItem = (index: number) => {
    const original = draft.items[index];
    const copy: ExamQuestionItem = {
      ...(JSON.parse(JSON.stringify(original)) as ExamQuestionItem),
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderLabel: `${toKhmerDigits(draft.items.length + 1)}.`,
    };
    const nextItems = [...draft.items];
    nextItems.splice(index + 1, 0, copy);
    touch({ ...draft, items: nextItems });
    setExpandedItemId(copy.id);
  };

  const handleDeleteItem = (itemId: string) => {
    const nextItems = draft.items.filter((i) => i.id !== itemId);
    touch({ ...draft, items: nextItems });
    setConfirmDeleteId(null);
    if (expandedItemId === itemId) {
      setExpandedItemId(nextItems[0]?.id ?? null);
    }
  };

  const handleSyncTotalsToMeta = () => {
    touch({
      ...draft,
      metadata: {
        ...draft.metadata,
        totalScore: totals.score,
        durationMinutes: totals.duration || draft.metadata.durationMinutes,
      },
    });
  };

  const handleReset = () => {
    setDraft(cloneExamPackage(examPackage));
    setIsDirty(false);
    setJustSaved(false);
  };

  const handleSave = () => {
    onSave(draft);
    setIsDirty(false);
    setJustSaved(true);
  };

  const handleUpdateMcqOption = (
    itemId: string,
    label: 'ក' | 'ខ' | 'គ' | 'ឃ',
    patch: Partial<McqOption>
  ) => {
    updateItem(itemId, (item) => {
      const existing = item.mcqOptions && item.mcqOptions.length > 0
        ? item.mcqOptions
        : MCQ_LABELS.map((l, idx) => ({
            label: l,
            text: '',
            isCorrect: idx === 0,
            analysis: '',
          }));
      const nextOpts = existing.map((opt) => {
        if (patch.isCorrect) {
          return { ...opt, isCorrect: opt.label === label };
        }
        if (opt.label === label) {
          return { ...opt, ...patch };
        }
        return opt;
      });
      return { ...item, mcqOptions: nextOpts };
    });
  };

  const handleAddSubItem = (itemId: string) => {
    updateItem(itemId, (item) => {
      const current = item.subItems || [];
      const nextLabel = `${MCQ_LABELS[current.length] || toKhmerDigits(current.length + 1)}.`;
      const nextSub: ExamSubItem = {
        subLabel: nextLabel,
        prompt: '',
        points: 0,
        solutionSteps: [],
        finalAnswer: '',
      };
      return { ...item, subItems: [...current, nextSub] };
    });
  };

  const handleUpdateSubItem = (itemId: string, subIdx: number, patch: Partial<ExamSubItem>) => {
    updateItem(itemId, (item) => {
      const nextSubs = (item.subItems || []).map((sub, i) =>
        i === subIdx ? { ...sub, ...patch } : sub
      );
      return { ...item, subItems: nextSubs };
    });
  };

  const handleRemoveSubItem = (itemId: string, subIdx: number) => {
    updateItem(itemId, (item) => ({
      ...item,
      subItems: (item.subItems || []).filter((_, i) => i !== subIdx),
    }));
  };

  const handleAddInstruction = () => {
    const trimmed = newInstruction.trim();
    if (!trimmed) return;
    touch({ ...draft, instructions: [...draft.instructions, trimmed] });
    setNewInstruction('');
  };

  const scoreMismatch = totals.score !== Number(draft.metadata.totalScore);

  return (
    <div className="space-y-5">
      {/* Top Action Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
              កែសម្រួលវិញ្ញាសា
            </h3>
            {isDirty && (
              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                · មិនទាន់រក្សាទុក
              </span>
            )}
            {justSaved && !isDirty && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                · <CheckCircle2 className="w-3.5 h-3.5" /> បានរក្សាទុក
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{draft.metadata.grade}</span>
            <span aria-hidden="true">·</span>
            <span>{draft.metadata.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{toKhmerDigits(totals.count)} សំណួរ</span>
            <span aria-hidden="true">·</span>
            <span className={scoreMismatch ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''}>
              ពិន្ទុសំណួរ {toKhmerDigits(totals.score)} / {toKhmerDigits(draft.metadata.totalScore)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{toKhmerDigits(draft.metadata.durationMinutes)} នាទី</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {scoreMismatch && (
            <button
              type="button"
              onClick={handleSyncTotalsToMeta}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition cursor-pointer"
              title="កំណត់ពិន្ទុសរុបឱ្យស្មើនឹងផលបូកពិន្ទុសំណួរទាំងអស់"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>ធ្វើសមតុល្យពិន្ទុ</span>
            </button>
          )}
          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>កំណត់ដើម</span>
            </button>
          )}
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(draft)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>មើលក្រដាស</span>
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              បិទ
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>រក្សាទុកការកែប្រែ</span>
          </button>
        </div>
      </div>

      {/* Section Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          {(
            [
              { id: 'items', label: `សំណួរ & អត្រាកំណែ (${toKhmerDigits(draft.items.length)})`, icon: ListChecks },
              { id: 'meta', label: 'ព័ត៌មានវិញ្ញាសា', icon: FileText },
              { id: 'instructions', label: `សេចក្ដីណែនាំ (${toKhmerDigits(draft.instructions.length)})`, icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'items' && (
          <button
            type="button"
            onClick={() => setShowMathPreview((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              showMathPreview
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {showMathPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showMathPreview ? 'លាក់រូបមន្ត' : 'មើលរូបមន្ត LaTeX'}</span>
          </button>
        )}
      </div>

      {/* TAB 1: METADATA */}
      {activeTab === 'meta' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-4 pt-1">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ចំណងជើងវិញ្ញាសា
            </label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => touch({ ...draft, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ប្រភេទប្រឡង
            </label>
            <select
              value={draft.metadata.examType}
              onChange={(e) => {
                const nextType = e.target.value as ExamType;
                touch({
                  ...draft,
                  metadata: {
                    ...draft.metadata,
                    examType: nextType,
                    examTitle: EXAM_TYPE_LABELS[nextType],
                  },
                });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {(Object.keys(EXAM_TYPE_LABELS) as ExamType[]).map((t) => (
                <option key={t} value={t}>
                  {EXAM_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              សាលារៀន / វិទ្យាល័យ
            </label>
            <input
              type="text"
              value={draft.metadata.schoolName}
              onChange={(e) => updateMeta('schoolName', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              កម្រិតថ្នាក់
            </label>
            <select
              value={draft.metadata.grade}
              onChange={(e) => updateMeta('grade', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              មុខវិជ្ជា
            </label>
            <input
              type="text"
              value={draft.metadata.subject}
              onChange={(e) => updateMeta('subject', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ផ្នែក / ជំនាញ
            </label>
            <select
              value={draft.metadata.track}
              onChange={(e) => updateMeta('track', e.target.value as ExamTrack)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {TRACKS.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ពិន្ទុសរុប
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={draft.metadata.totalScore}
              onChange={(e) => updateMeta('totalScore', Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              រយៈពេល (នាទី)
            </label>
            <input
              type="number"
              min={5}
              max={360}
              value={draft.metadata.durationMinutes}
              onChange={(e) => updateMeta('durationMinutes', Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ខែប្រឡង
            </label>
            <select
              value={draft.metadata.monthLabel}
              onChange={(e) => updateMeta('monthLabel', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {!KHMER_MONTHS.includes(draft.metadata.monthLabel) && (
                <option value={draft.metadata.monthLabel}>{draft.metadata.monthLabel}</option>
              )}
              {KHMER_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ឆ្នាំសិក្សា
            </label>
            <input
              type="text"
              value={draft.metadata.academicYear}
              onChange={(e) => updateMeta('academicYear', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              សម័យប្រឡង / កាលបរិច្ឆេទ
            </label>
            <input
              type="text"
              value={draft.metadata.examSessionDate}
              onChange={(e) => updateMeta('examSessionDate', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ឈ្មោះគ្រូរៀបចំ
            </label>
            <input
              type="text"
              value={draft.metadata.authorName}
              onChange={(e) => updateMeta('authorName', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              លេខទូរស័ព្ទគ្រូ
            </label>
            <input
              type="text"
              value={draft.metadata.authorPhone}
              onChange={(e) => updateMeta('authorPhone', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ចំណងជើងរង / ប្រភេទប្រឡងបង្ហាញ
            </label>
            <input
              type="text"
              value={draft.metadata.examTitle}
              onChange={(e) => updateMeta('examTitle', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
        </div>
      )}

      {/* TAB 2: QUESTIONS & ANSWER KEY */}
      {activeTab === 'items' && (
        <div className="space-y-4">
          {/* Toolbar: Search + Format Filter + Add Buttons */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ស្វែងរកសំណួរ ផ្នែក ឬមេរៀន..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'ទាំងអស់' },
                    { id: 'mcq', label: 'ពហុជ្រើសរើស' },
                    { id: 'fill_blank', label: 'បំពេញចន្លោះ' },
                    { id: 'essay', label: 'សរសេរ' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormatFilter(f.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                      formatFilter === f.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleAddItem('mcq')}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>ពហុជ្រើសរើស</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddItem('fill_blank')}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>បំពេញចន្លោះ</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddItem('essay')}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>សំណួរសរសេរ</span>
              </button>
            </div>
          </div>

          {/* Clean Hairline-Separated Question Rows */}
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              មិនមានសំណួរត្រូវនឹងការស្វែងរកនេះទេ។
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              {filteredItems.map(({ item, idx }) => {
                const isExpanded = expandedItemId === item.id;
                return (
                  <div key={item.id} className="bg-white dark:bg-slate-900">
                    {/* Row Header */}
                    <div className="flex items-center gap-3 py-3.5 px-1 sm:px-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                      <button
                        type="button"
                        onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                        className="flex items-start gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <span className="mt-0.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 w-8 shrink-0">
                          {item.orderLabel || `${toKhmerDigits(idx + 1)}.`}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                            {item.prompt ? item.prompt : <span className="italic text-slate-400">សំណួរទទេ — ចុចដើម្បីបញ្ចូល</span>}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{FORMAT_LABELS[item.format]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{toKhmerDigits(item.points)} ពិន្ទុ</span>
                            <span aria-hidden="true">·</span>
                            <span>{toKhmerDigits(item.durationMinutes)} នាទី</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.cognitiveLevel}</span>
                            {item.sectionGroup && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-[200px]">{item.sectionGroup}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <span className="p-1 text-slate-400 shrink-0">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                      </button>

                      {/* Row Controls */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          title="រំកិលឡើងលើ"
                          aria-label="រំកិលឡើងលើ"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveItem(idx, 1)}
                          disabled={idx === draft.items.length - 1}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          title="រំកិលចុះក្រោម"
                          aria-label="រំកិលចុះក្រោម"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateItem(idx)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="ចម្លងសំណួរ"
                          aria-label="ចម្លងសំណួរ"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              លុប
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-semibold cursor-pointer"
                            >
                              ទេ
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="លុបសំណួរ"
                            aria-label="លុបសំណួរ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Editor Body */}
                    {isExpanded && (
                      <div className="px-2 sm:px-4 pb-5 pt-2 bg-slate-50/60 dark:bg-slate-950/40 space-y-4">
                        {/* Item Meta Row */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              លេខរៀង
                            </label>
                            <input
                              type="text"
                              value={item.orderLabel}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({ ...cur, orderLabel: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              ទម្រង់
                            </label>
                            <select
                              value={item.format}
                              onChange={(e) => {
                                const nextFmt = e.target.value as QuestionFormat;
                                updateItem(item.id, (cur) => ({
                                  ...cur,
                                  format: nextFmt,
                                  mcqOptions:
                                    nextFmt === 'mcq' && (!cur.mcqOptions || cur.mcqOptions.length === 0)
                                      ? MCQ_LABELS.map((label, i) => ({
                                          label,
                                          text: '',
                                          isCorrect: i === 0,
                                          analysis: '',
                                        }))
                                      : cur.mcqOptions,
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            >
                              <option value="mcq">ពហុជ្រើសរើស</option>
                              <option value="fill_blank">បំពេញចន្លោះ</option>
                              <option value="essay">សំណួរសរសេរ</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              ពិន្ទុ
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              step={0.5}
                              value={item.points}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({
                                  ...cur,
                                  points: Number(e.target.value) || 0,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              នាទី
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={180}
                              value={item.durationMinutes}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({
                                  ...cur,
                                  durationMinutes: Number(e.target.value) || 1,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              កម្រិតពុទ្ធិ
                            </label>
                            <select
                              value={item.cognitiveLevel}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({
                                  ...cur,
                                  cognitiveLevel: e.target.value as CognitiveLevel,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            >
                              {COGNITIVE_LEVELS.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              កម្រិតលំបាក
                            </label>
                            <select
                              value={item.difficulty}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({
                                  ...cur,
                                  difficulty: e.target.value as DifficultyKhmer,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            >
                              {DIFFICULTIES.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              ផ្នែកវិញ្ញាសា (Section)
                            </label>
                            <input
                              type="text"
                              value={item.sectionGroup}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({ ...cur, sectionGroup: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              ជំពូក / មេរៀន
                            </label>
                            <input
                              type="text"
                              value={item.chapterLesson}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({ ...cur, chapterLesson: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                        </div>

                        {/* Optional Context Passage */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            អត្ថបទ / ស្ថានភាព (បើមាន)
                          </label>
                          <textarea
                            rows={2}
                            value={item.contextPassage || ''}
                            onChange={(e) =>
                              updateItem(item.id, (cur) => ({
                                ...cur,
                                contextPassage: e.target.value || undefined,
                              }))
                            }
                            placeholder="បញ្ចូលអត្ថបទ ឬស្ថានភាព PISA ប្រសិនបើមាន..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                          />
                        </div>

                        {/* Question Stem */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            ប្រធានសំណួរ
                          </label>
                          <textarea
                            rows={3}
                            value={item.prompt}
                            onChange={(e) =>
                              updateItem(item.id, (cur) => ({ ...cur, prompt: e.target.value }))
                            }
                            placeholder="សរសេរប្រធានសំណួរ (អាចប្រើរូបមន្ត LaTeX ដូចជា $x^2 + 1$)..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                          />
                          {showMathPreview && item.prompt && (
                            <div className="mt-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/60 text-sm text-slate-800 dark:text-slate-100">
                              <MathText text={item.prompt} />
                            </div>
                          )}
                        </div>

                        {/* MCQ Options */}
                        {item.format === 'mcq' && (
                          <div className="space-y-2">
                            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                              ជម្រើសចម្លើយ (ចុចរង្វង់ដើម្បីកំណត់ចម្លើយត្រូវ)
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {MCQ_LABELS.map((label) => {
                                const opt = (item.mcqOptions || []).find((o) => o.label === label) || {
                                  label,
                                  text: '',
                                  isCorrect: false,
                                  analysis: '',
                                };
                                return (
                                  <div
                                    key={label}
                                    className={`flex items-center gap-2 p-2 rounded-lg border transition ${
                                      opt.isCorrect
                                        ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/30'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateMcqOption(item.id, label, { isCorrect: true })
                                      }
                                      className="shrink-0 cursor-pointer"
                                      title="កំណត់ជាចម្លើយត្រូវ"
                                      aria-label={`កំណត់ ${label} ជាចម្លើយត្រូវ`}
                                    >
                                      {opt.isCorrect ? (
                                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                                      ) : (
                                        <Circle className="w-4.5 h-4.5 text-slate-300 dark:text-slate-600" />
                                      )}
                                    </button>
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 w-5 shrink-0">
                                      {label}.
                                    </span>
                                    <input
                                      type="text"
                                      value={opt.text}
                                      onChange={(e) =>
                                        handleUpdateMcqOption(item.id, label, {
                                          text: e.target.value,
                                        })
                                      }
                                      placeholder={`ជម្រើស ${label}`}
                                      className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Sub-items */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                              សំណួររង (ក, ខ, គ...)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddSubItem(item.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>បន្ថែមចំណុចរង</span>
                            </button>
                          </div>
                          {(item.subItems || []).map((sub, subIdx) => (
                            <div key={subIdx} className="flex items-start gap-2">
                              <input
                                type="text"
                                value={sub.subLabel}
                                onChange={(e) =>
                                  handleUpdateSubItem(item.id, subIdx, { subLabel: e.target.value })
                                }
                                className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white shrink-0"
                              />
                              <input
                                type="text"
                                value={sub.prompt}
                                onChange={(e) =>
                                  handleUpdateSubItem(item.id, subIdx, { prompt: e.target.value })
                                }
                                placeholder="ខ្លឹមសារចំណុចរង..."
                                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                              />
                              <input
                                type="number"
                                min={0}
                                step={0.5}
                                value={sub.points}
                                onChange={(e) =>
                                  handleUpdateSubItem(item.id, subIdx, {
                                    points: Number(e.target.value) || 0,
                                  })
                                }
                                title="ពិន្ទុ"
                                className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white shrink-0"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveSubItem(item.id, subIdx)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                aria-label="លុបចំណុចរង"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Solution Steps & Final Answer */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              ជំហានដំណោះស្រាយ (មួយបន្ទាត់មួយជំហាន)
                            </label>
                            <textarea
                              rows={4}
                              value={(item.solutionSteps || []).join('\n')}
                              onChange={(e) =>
                                updateItem(item.id, (cur) => ({
                                  ...cur,
                                  solutionSteps: e.target.value
                                    .split('\n')
                                    .filter((line) => line.length > 0),
                                }))
                              }
                              placeholder="សរសេរដំណោះស្រាយលម្អិត..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                            />
                          </div>
                          <div className="space-y-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                ចម្លើយចុងក្រោយ
                              </label>
                              <textarea
                                rows={2}
                                value={item.finalAnswer}
                                onChange={(e) =>
                                  updateItem(item.id, (cur) => ({
                                    ...cur,
                                    finalAnswer: e.target.value,
                                  }))
                                }
                                placeholder="ដូចនេះ ..."
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                គោលបំណងសំណួរ (សម្រាប់តារាងគម្រោង)
                              </label>
                              <input
                                type="text"
                                value={item.questionPurpose}
                                onChange={(e) =>
                                  updateItem(item.id, (cur) => ({
                                    ...cur,
                                    questionPurpose: e.target.value,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: INSTRUCTIONS */}
      {activeTab === 'instructions' && (
        <div className="space-y-3">
          {draft.instructions.map((inst, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 w-6 text-right shrink-0">
                {toKhmerDigits(idx + 1)}.
              </span>
              <input
                type="text"
                value={inst}
                onChange={(e) => {
                  const next = [...draft.instructions];
                  next[idx] = e.target.value;
                  touch({ ...draft, instructions: next });
                }}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <button
                type="button"
                onClick={() =>
                  touch({
                    ...draft,
                    instructions: draft.instructions.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                aria-label="លុបសេចក្ដីណែនាំ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          <div className="flex items-center gap-2 pt-2">
            <span className="w-6 shrink-0" />
            <input
              type="text"
              value={newInstruction}
              onChange={(e) => setNewInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddInstruction();
                }
              }}
              placeholder="បន្ថែមសេចក្ដីណែនាំថ្មី..."
              className="flex-1 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <button
              type="button"
              onClick={handleAddInstruction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>បន្ថែម</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  FolderOpen,
  GraduationCap,
  Layers,
  School,
  Search,
  Sparkles,
  Star,
  X,
  Check,
  FileText,
  Clock,
} from 'lucide-react';
import {
  LEVEL_GROUPS,
  LevelGroupId,
  toKhmerNum,
} from '@/components/SchoolDashboardView';
import {
  getSubjectsForGrade,
  getLessonsForGradeAndSubject,
  CurriculumLesson,
} from '@/lib/curriculum';
import { COMPREHENSIVE_PRESETS } from '@/lib/presets';
import { LessonPlanData } from '@/types/lesson-plan';
import { MathText } from '@/components/MathText';
import { formatLatexForPlainText } from '@/lib/utils';

type BrowserStep = 'level' | 'grade' | 'subject' | 'chapter' | 'lesson';

interface SchoolLevelBrowserViewProps {
  selectedLevelGroup: LevelGroupId | null;
  onChangeLevelGroup: (levelId: LevelGroupId | null) => void;
  onSelectGrade?: (grade: string) => void;
  onApplyLesson: (params: {
    grade: string;
    subject: string;
    chapter: string;
    lessonTitle: string;
    subTopic: string;
    keyConcepts?: string[];
    suggestedMaterials?: string[];
    objectives?: { knowledge: string[]; skills: string[]; attitude: string[] };
    referenceFile?: { name: string; type: string; size: string; page?: string };
    autoGenerateAI?: boolean;
  }) => void;
  onSelectPreset: (plan: LessonPlanData) => void;
  onOpenDocumentRepository?: (grade?: string) => void;
  onBackToDashboard: () => void;
}

function getLevelIcon(id: LevelGroupId) {
  switch (id) {
    case 'skun_ngs':
      return Star;
    case 'primary':
      return BookOpen;
    case 'lower_secondary':
      return School;
    case 'upper_secondary':
    default:
      return GraduationCap;
  }
}

function normalizeGradeForCurriculum(gradeLabel: string): string {
  const match = gradeLabel.match(/ថ្នាក់ទី[០-៩0-9]+/);
  return match ? match[0] : gradeLabel;
}

function getStreamFilteredSubjects(gradeLabel: string): string[] {
  const baseGrade = normalizeGradeForCurriculum(gradeLabel);
  const rawSubjects = getSubjectsForGrade(baseGrade);
  const isSocial = gradeLabel.includes('សង្គម');
  const isScience = gradeLabel.includes('វិទ្យាសាស្ត្រ') && !isSocial;

  const result: string[] = [];
  for (const sub of rawSubjects) {
    if (sub.includes('គណិតវិទ្យា')) {
      if (isSocial) {
        if (sub.includes('សង្គម')) result.push(sub);
        continue;
      }
      if (isScience) {
        if (sub.includes('វិទ្យាសាស្ត្រ') && !sub.includes('សង្គម')) result.push(sub);
        continue;
      }
      // For non-stream grades (e.g. Grade 10, Grade 11/12 generic in NGS), keep unique non-duplicate math entry
      if (baseGrade === 'ថ្នាក់ទី១១' || baseGrade === 'ថ្នាក់ទី១២') {
        if (sub.includes('វិទ្យាសាស្ត្រ') || sub.includes('សង្គម')) {
          result.push(sub);
        }
        continue;
      }
    }
    if (!result.includes(sub)) result.push(sub);
  }
  return result.length > 0 ? result : Array.from(new Set(rawSubjects));
}

function presetMatchesLevel(
  preset: (typeof COMPREHENSIVE_PRESETS)[number],
  levelId: LevelGroupId
): boolean {
  if (levelId === 'skun_ngs') {
    return preset.category === 'skun_ngs' || Boolean(preset.school && preset.school.includes('ស្គន់'));
  }
  return preset.category === levelId;
}

function presetMatchesGrade(
  preset: (typeof COMPREHENSIVE_PRESETS)[number],
  gradeLabel: string
): boolean {
  if (preset.grade === gradeLabel) return true;
  const baseGrade = normalizeGradeForCurriculum(gradeLabel);
  if (preset.grade !== baseGrade) return false;
  if (gradeLabel.includes('សង្គម')) return preset.subject.includes('សង្គម');
  if (gradeLabel.includes('វិទ្យាសាស្ត្រ')) {
    return !preset.subject.includes('សង្គម');
  }
  return true;
}

function presetMatchesSubject(
  preset: (typeof COMPREHENSIVE_PRESETS)[number],
  subjectLabel: string
): boolean {
  const cleanSub = subjectLabel.split('(')[0].trim();
  const presetSub = (preset.subject || '').trim();
  if (subjectLabel.includes('សង្គម') && presetSub.includes('គណិត')) {
    return presetSub.includes('សង្គម');
  }
  if (subjectLabel.includes('វិទ្យាសាស្ត្រ') && presetSub.includes('គណិត')) {
    return presetSub.includes('វិទ្យាសាស្ត្រ') && !presetSub.includes('សង្គម');
  }
  return presetSub.includes(cleanSub) || cleanSub.includes(presetSub.split('(')[0].trim());
}

export function SchoolLevelBrowserView({
  selectedLevelGroup,
  onChangeLevelGroup,
  onSelectGrade,
  onApplyLesson,
  onSelectPreset,
  onOpenDocumentRepository,
  onBackToDashboard,
}: SchoolLevelBrowserViewProps) {
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const activeLevelDef = useMemo(
    () => LEVEL_GROUPS.find((g) => g.id === selectedLevelGroup) || null,
    [selectedLevelGroup]
  );

  const currentStep: BrowserStep = !selectedLevelGroup
    ? 'level'
    : !selectedGrade
    ? 'grade'
    : !selectedSubject
    ? 'subject'
    : !selectedChapter
    ? 'chapter'
    : 'lesson';

  const handleGoBack = () => {
    setSearchQuery('');
    if (currentStep === 'lesson') {
      setSelectedChapter(null);
    } else if (currentStep === 'chapter') {
      setSelectedSubject(null);
    } else if (currentStep === 'subject') {
      setSelectedGrade(null);
    } else if (currentStep === 'grade') {
      onChangeLevelGroup(null);
    } else {
      onBackToDashboard();
    }
  };

  const handleJumpToStep = (step: BrowserStep) => {
    setSearchQuery('');
    if (step === 'level') {
      onChangeLevelGroup(null);
      setSelectedGrade(null);
      setSelectedSubject(null);
      setSelectedChapter(null);
    } else if (step === 'grade') {
      setSelectedGrade(null);
      setSelectedSubject(null);
      setSelectedChapter(null);
    } else if (step === 'subject' && selectedGrade) {
      setSelectedSubject(null);
      setSelectedChapter(null);
    } else if (step === 'chapter' && selectedGrade && selectedSubject) {
      setSelectedChapter(null);
    }
  };

  // Deduplicated presets for selected level
  const levelPresets = useMemo(() => {
    if (!selectedLevelGroup) return [];
    const list = COMPREHENSIVE_PRESETS.filter((p) => presetMatchesLevel(p, selectedLevelGroup));
    return Array.from(new Map(list.map((p) => [p.id, p])).values());
  }, [selectedLevelGroup]);

  // Available subjects for selected grade
  const availableSubjects = useMemo(() => {
    if (!selectedGrade) return [];
    return getStreamFilteredSubjects(selectedGrade);
  }, [selectedGrade]);

  // Official MoEYS lessons for selected grade + subject
  const availableLessons: CurriculumLesson[] = useMemo(() => {
    if (!selectedGrade || !selectedSubject) return [];
    const baseGrade = normalizeGradeForCurriculum(selectedGrade);
    return getLessonsForGradeAndSubject(baseGrade, selectedSubject);
  }, [selectedGrade, selectedSubject]);

  // Grouped chapters
  const chapters = useMemo(() => {
    const map = new Map<string, CurriculumLesson[]>();
    for (const les of availableLessons) {
      const key = les.chapter || 'ជំពូកទូទៅ';
      const arr = map.get(key) || [];
      arr.push(les);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([chapter, lessons]) => ({
      chapter,
      lessons,
    }));
  }, [availableLessons]);

  // Lessons inside the selected chapter
  const chapterLessons = useMemo(() => {
    if (!selectedChapter) return [];
    return availableLessons.filter((l) => (l.chapter || 'ជំពូកទូទៅ') === selectedChapter);
  }, [availableLessons, selectedChapter]);

  // Ready-made presets matching the current grade + subject (shown alongside lessons)
  const matchingPresets = useMemo(() => {
    if (!selectedLevelGroup || !selectedGrade || !selectedSubject) return [];
    return levelPresets.filter(
      (p) => presetMatchesGrade(p, selectedGrade) && presetMatchesSubject(p, selectedSubject)
    );
  }, [levelPresets, selectedLevelGroup, selectedGrade, selectedSubject]);

  const queryLower = searchQuery.trim().toLowerCase();

  const stepsMeta: { id: BrowserStep; label: string; value?: string | null; enabled: boolean }[] = [
    {
      id: 'level',
      label: '១. កម្រិតសាលា',
      value: activeLevelDef?.shortTitle || null,
      enabled: true,
    },
    {
      id: 'grade',
      label: '២. ថ្នាក់ទី',
      value: selectedGrade || null,
      enabled: Boolean(selectedLevelGroup),
    },
    {
      id: 'subject',
      label: '៣. មុខវិជ្ជា',
      value: selectedSubject || null,
      enabled: Boolean(selectedLevelGroup && selectedGrade),
    },
    {
      id: 'chapter',
      label: '៤. ជំពូក',
      value: selectedChapter ? formatLatexForPlainText(selectedChapter) : null,
      enabled: Boolean(selectedLevelGroup && selectedGrade && selectedSubject),
    },
    {
      id: 'lesson',
      label: '៥. មេរៀន',
      value: null,
      enabled: Boolean(selectedLevelGroup && selectedGrade && selectedSubject && selectedChapter),
    },
  ];

  const backButtonLabel =
    currentStep === 'lesson'
      ? 'ត្រឡប់ទៅជ្រើសរើសជំពូក'
      : currentStep === 'chapter'
      ? 'ត្រឡប់ទៅជ្រើសរើសមុខវិជ្ជា'
      : currentStep === 'subject'
      ? 'ត្រឡប់ទៅជ្រើសរើសថ្នាក់ទី'
      : currentStep === 'grade'
      ? 'ត្រឡប់ទៅកម្រិតសាលា'
      : 'ត្រឡប់ទៅផ្ទាំងដើម';

  const searchPlaceholder =
    currentStep === 'grade'
      ? 'ស្វែងរកថ្នាក់ទី...'
      : currentStep === 'subject'
      ? 'ស្វែងរកមុខវិជ្ជា...'
      : currentStep === 'chapter'
      ? 'ស្វែងរកជំពូក...'
      : currentStep === 'lesson'
      ? 'ស្វែងរកមេរៀន...'
      : 'ស្វែងរក...';

  return (
    <div className="space-y-5">
      {/* Top Header & Back Button */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-xs"
            >
              <ArrowLeft className="w-4 h-4 text-sky-400" />
              <span>ត្រឡប់ក្រោយ</span>
            </button>

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {activeLevelDef ? activeLevelDef.title : 'ជ្រើសរើសកម្រិតសាលា (៤ ក្រុម)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {currentStep === 'level' && 'សូមជ្រើសរើសកម្រិតសាលា ដើម្បីបន្តរើសតាមលំដាប់'}
                {currentStep === 'grade' && 'ជំហានទី ២៖ សូមជ្រើសរើសថ្នាក់ទីដែលអ្នកចង់បង្រៀន'}
                {currentStep === 'subject' && `ជំហានទី ៣៖ ជ្រើសរើសមុខវិជ្ជាសម្រាប់ ${selectedGrade}`}
                {currentStep === 'chapter' && `ជំហានទី ៤៖ ជ្រើសរើសជំពូក (${selectedGrade} · ${selectedSubject})`}
                {currentStep === 'lesson' &&
                  `ជំហានទី ៥៖ ជ្រើសរើសមេរៀន និងផ្ទុកកិច្ចតែងការ (${selectedGrade} · ${selectedSubject})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedGrade && onOpenDocumentRepository && (
              <button
                type="button"
                onClick={() => onOpenDocumentRepository(selectedGrade)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 text-xs font-semibold transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>ឯកសារ {selectedGrade}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>ផ្ទាំងដើម</span>
            </button>
          </div>
        </div>

        {/* Sequential Stepper Breadcrumb */}
        <div className="px-4 sm:px-5 py-3 flex items-center gap-1.5 flex-wrap bg-white dark:bg-slate-900">
          {stepsMeta.map((step, idx) => {
            const isActive = currentStep === step.id;
            const currentIdx = stepsMeta.findIndex((s) => s.id === currentStep);
            const isDone = idx < currentIdx;

            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  disabled={!step.enabled}
                  onClick={() => {
                    if (step.enabled && !isActive) {
                      handleJumpToStep(step.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors border max-w-[220px] ${
                    isActive
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : isDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer'
                      : 'bg-slate-50 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 border-slate-200/70 dark:border-slate-800 cursor-not-allowed'
                  }`}
                  title={step.value || step.label}
                >
                  {isDone && <Check className="w-3 h-3 shrink-0" />}
                  <span className="truncate">{step.value ? step.value : step.label}</span>
                </button>
                {idx < stepsMeta.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Step Content Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs p-4 sm:p-6 space-y-5">
        {/* Search Input (for steps 2–5) */}
        {currentStep !== 'level' && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="សម្អាតការស្វែងរក"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {currentStep === 'grade' &&
                `${toKhmerNum(activeLevelDef?.grades.length || 0)} ថ្នាក់ទី · ${toKhmerNum(levelPresets.length)} គំរូ`}
              {currentStep === 'subject' && `${toKhmerNum(availableSubjects.length)} មុខវិជ្ជា`}
              {currentStep === 'chapter' &&
                `${toKhmerNum(chapters.length)} ជំពូក · ${toKhmerNum(availableLessons.length)} មេរៀន`}
              {currentStep === 'lesson' &&
                `${toKhmerNum(chapterLessons.length)} មេរៀនផ្លូវការ${matchingPresets.length > 0 ? ` · ${toKhmerNum(matchingPresets.length)} គំរូស្រាប់` : ''}`}
            </div>
          </div>
        )}

        {/* STEP 1: School Level Selection */}
        {currentStep === 'level' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LEVEL_GROUPS.map((grp) => {
              const Icon = getLevelIcon(grp.id);
              const count = COMPREHENSIVE_PRESETS.filter((p) => presetMatchesLevel(p, grp.id)).length;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    onChangeLevelGroup(grp.id);
                  }}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 bg-slate-50/70 dark:bg-slate-950/50 hover:bg-sky-50/50 dark:hover:bg-slate-800/70 transition-all cursor-pointer group flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300">
                        {grp.title}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {grp.description}
                      </p>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium mt-2.5">
                        {toKhmerNum(grp.grades.length)} ថ្នាក់ទី · {toKhmerNum(count)} គំរូកិច្ចតែងការ
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4.5 h-4.5 text-slate-400 group-hover:text-sky-500 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5" />
                </button>
              );
            })}
          </div>
        )}

        {/* STEP 2: Grade Selection */}
        {currentStep === 'grade' && activeLevelDef && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {activeLevelDef.grades
              .filter((g) => !queryLower || g.toLowerCase().includes(queryLower))
              .map((grd) => {
                const subjectsCount = getStreamFilteredSubjects(grd).length;
                const presetsCount = levelPresets.filter((p) => presetMatchesGrade(p, grd)).length;
                return (
                  <button
                    key={grd}
                    type="button"
                    onClick={() => {
                      setSelectedGrade(grd);
                      setSelectedSubject(null);
                      setSelectedChapter(null);
                      setSearchQuery('');
                      onSelectGrade?.(grd);
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 bg-slate-50/70 dark:bg-slate-950/40 hover:bg-sky-50/50 dark:hover:bg-slate-800/70 transition-all cursor-pointer group flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-700 dark:text-sky-300 font-bold text-xs shrink-0">
                        {grd.replace('ថ្នាក់ទី', 'ទី').split(' ')[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 truncate">
                          {grd}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {toKhmerNum(subjectsCount)} មុខវិជ្ជា · {toKhmerNum(presetsCount)} គំរូ
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                );
              })}
          </div>
        )}

        {/* STEP 3: Subject Selection */}
        {currentStep === 'subject' && selectedGrade && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {availableSubjects
              .filter((sub) => !queryLower || sub.toLowerCase().includes(queryLower))
              .map((sub) => {
                const baseGrade = normalizeGradeForCurriculum(selectedGrade);
                const lessonCount = getLessonsForGradeAndSubject(baseGrade, sub).length;
                const presetCount = levelPresets.filter(
                  (p) => presetMatchesGrade(p, selectedGrade) && presetMatchesSubject(p, sub)
                ).length;

                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => {
                      setSelectedSubject(sub);
                      setSelectedChapter(null);
                      setSearchQuery('');
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 bg-slate-50/70 dark:bg-slate-950/40 hover:bg-sky-50/50 dark:hover:bg-slate-800/70 transition-all cursor-pointer group flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 truncate">
                          {sub}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {toKhmerNum(lessonCount)} មេរៀន
                          {presetCount > 0 ? ` · ${toKhmerNum(presetCount)} គំរូស្រាប់` : ''}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                );
              })}
          </div>
        )}

        {/* STEP 4: Chapter Selection */}
        {currentStep === 'chapter' && selectedGrade && selectedSubject && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {chapters
                .filter((ch) => {
                  if (!queryLower) return true;
                  return (
                    ch.chapter.toLowerCase().includes(queryLower) ||
                    ch.lessons.some((l) => l.lessonTitle.toLowerCase().includes(queryLower))
                  );
                })
                .map(({ chapter, lessons }) => (
                  <button
                    key={chapter}
                    type="button"
                    onClick={() => {
                      setSelectedChapter(chapter);
                      setSearchQuery('');
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 bg-slate-50/70 dark:bg-slate-950/40 hover:bg-sky-50/50 dark:hover:bg-slate-800/70 transition-all cursor-pointer group flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 leading-snug">
                          {formatLatexForPlainText(chapter)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {toKhmerNum(lessons.length)} មេរៀនក្នុងជំពូកនេះ
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* STEP 5: Lesson & Ready-Made Preset Selection */}
        {currentStep === 'lesson' && selectedGrade && selectedSubject && selectedChapter && (
          <div className="space-y-6">
            {/* Official Textbook Lessons in Selected Chapter */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>មេរៀនផ្លូវការក្នុង {formatLatexForPlainText(selectedChapter)}</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {chapterLessons
                  .filter((les) => {
                    if (!queryLower) return true;
                    return (
                      les.lessonTitle.toLowerCase().includes(queryLower) ||
                      (les.subTopic && les.subTopic.toLowerCase().includes(queryLower))
                    );
                  })
                  .map((les) => {
                    const baseGrade = normalizeGradeForCurriculum(selectedGrade);
                    return (
                      <div
                        key={les.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {formatLatexForPlainText(les.lessonTitle)}
                          </h4>
                          {les.subTopic && (
                            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              <MathText text={les.subTopic} />
                            </div>
                          )}
                          {les.referenceFile?.page && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              ឯកសារយោង៖ {les.referenceFile.page}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-200/70 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() =>
                              onApplyLesson({
                                grade: baseGrade,
                                subject: selectedSubject,
                                chapter: les.chapter,
                                lessonTitle: les.lessonTitle,
                                subTopic: les.subTopic,
                                keyConcepts: les.keyConcepts,
                                suggestedMaterials: les.suggestedMaterials,
                                objectives: les.objectives,
                                referenceFile: les.referenceFile,
                                autoGenerateAI: false,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>ផ្ទុកកិច្ចតែងការនេះ</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onApplyLesson({
                                grade: baseGrade,
                                subject: selectedSubject,
                                chapter: les.chapter,
                                lessonTitle: les.lessonTitle,
                                subTopic: les.subTopic,
                                keyConcepts: les.keyConcepts,
                                suggestedMaterials: les.suggestedMaterials,
                                objectives: les.objectives,
                                referenceFile: les.referenceFile,
                                autoGenerateAI: true,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>រៀបចំដោយ AI</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Ready-made Presets matching this Grade & Subject */}
            {matchingPresets.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>គំរូកិច្ចតែងការស្រាប់ ({selectedGrade} · {selectedSubject})</span>
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {matchingPresets.map((preset) => (
                    <div
                      key={preset.id}
                      className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {formatLatexForPlainText(preset.data.generalInfo.lessonTitle)}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="truncate">{preset.subject}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <Clock className="w-3 h-3" />
                            {preset.data.generalInfo.duration}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectPreset(preset.data)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        <span>ផ្ទុក</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Back Navigation Bar */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>{backButtonLabel}</span>
          </button>

          {currentStep !== 'level' && (
            <button
              type="button"
              onClick={() => handleJumpToStep('level')}
              className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
            >
              ប្តូរកម្រិតសាលាផ្សេង
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

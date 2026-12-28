'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  Sparkles,
  FileText,
  CheckCircle2,
  Table2,
  ClipboardList,
  Printer,
  Download,
  SlidersHorizontal,
  Plus,
  BookOpen,
  X,
  Loader2,
  Package,
  Pencil,
  Layers,
  Link2,
  FilePlus2,
  GraduationCap,
  Award,
  Calculator,
  Compass,
  RotateCcw,
  UploadCloud,
  FolderCheck,
  FolderOpen,
} from 'lucide-react';
import {
  ExamPackage,
  ExamQuestionItem,
  ExamType,
  ExamTrack,
  DifficultyKhmer,
  EXAM_TYPE_LABELS,
  KHMER_MONTHS,
  isPisaTargetGrade,
  toKhmerDigits,
} from '@/types/exam';
import { OFFICIAL_EXAM_SAMPLES } from '@/lib/exam-samples';
import { buildPisaTestItem, attachPisaIfMissing } from '@/lib/pisa-bank';
import {
  OfficialPisaSamplePreset,
  cloneOfficialPisaItemForExam,
} from '@/lib/pisa-official-docs';
import {
  getLessonsForGradeAndSubject,
  getDetailedSubTopicsForLesson,
  CurriculumLesson,
} from '@/lib/curriculum';
import {
  autoArchiveExamPackageToFolders,
  EXAM_AUTO_FOLDER_IDS,
  ExamAutoDocTab,
} from '@/lib/workspace-folders';
import {
  needsMathVerification,
  sanitizeExamPackageMath,
} from '@/lib/exam-math-verifier';
import { TeacherInfo } from '@/types/lesson-plan';
import {
  ExamPaperSheet,
  AnswerKeySheet,
  BlueprintTableSheet,
  QuestionCardsSheet,
  JumpTargetTab,
} from '@/components/exam/ExamDocumentSheets';
import {
  QuestionItemEditorModal,
  EditorFocusTab,
} from '@/components/exam/QuestionItemEditorModal';
import { expandItemsForQuestionCards } from '@/lib/question-card-model';
import { retryChunkLoad } from '@/lib/dynamic-retry';

const PisaDocumentsModal = dynamic(
  () => retryChunkLoad(() => import('@/components/exam/PisaDocumentsModal')),
  { ssr: false }
);

const UploadExamModal = dynamic(
  () => retryChunkLoad(() => import('@/components/exam/UploadExamModal')),
  { ssr: false }
);

type DocTab = 'paper' | 'answer' | 'blueprint' | 'cards' | 'all';

const STORAGE_KEY = 'krouplan_saved_exam_packages_v1';

const EXAM_GRADES = [
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
  'ថ្នាក់ទី១២',
] as const;

const EXAM_SUBJECTS = ['គណិតវិទ្យា', 'រូបវិទ្យា', 'គីមីវិទ្យា'] as const;

function getRecommendedExamPreset(
  grade: string,
  subject: string,
  track: ExamTrack,
  examType: ExamType
): { totalScore: number; durationMinutes: number } {
  const isUpper = grade === 'ថ្នាក់ទី១១' || grade === 'ថ្នាក់ទី១២';
  const isGrade10 = grade === 'ថ្នាក់ទី១០';
  const isSemesterOrPromo = examType !== 'monthly';

  if (isUpper) {
    if (subject === 'គណិតវិទ្យា') {
      if (track === 'វិទ្យាសាស្ត្រ') {
        return isSemesterOrPromo
          ? { totalScore: 125, durationMinutes: 150 }
          : { totalScore: 75, durationMinutes: 90 };
      }
      return { totalScore: 75, durationMinutes: 90 };
    }
    if (track === 'វិទ្យាសាស្ត្រសង្គម') {
      return { totalScore: 50, durationMinutes: 60 };
    }
    return { totalScore: 75, durationMinutes: 90 };
  }

  if (isGrade10) {
    if (subject === 'គណិតវិទ្យា') {
      return isSemesterOrPromo
        ? { totalScore: 100, durationMinutes: 120 }
        : { totalScore: 75, durationMinutes: 90 };
    }
    return isSemesterOrPromo
      ? { totalScore: 75, durationMinutes: 90 }
      : { totalScore: 50, durationMinutes: 60 };
  }

  if (subject === 'គណិតវិទ្យា') {
    return isSemesterOrPromo
      ? { totalScore: 100, durationMinutes: 120 }
      : { totalScore: 50, durationMinutes: 60 };
  }
  return { totalScore: 50, durationMinutes: 60 };
}

const GEOMETRY_KEYWORDS = [
  'ធរណីមាត្រ',
  'ត្រីកោណ',
  'រង្វង់',
  'វ៉ិចទ័រ',
  'វ៉ិចទ័រ',
  'វ៉ិចទ័រ',
  'កូនិក',
  'កូនីច',
  'ប៉ារ៉ាបូល',
  'អេលីប',
  'អ៊ីពែបូល',
  'មុំ',
  'បន្ទាត់',
  'ប្លង់',
  'លំហ',
  'ចតុកោណ',
  'ពហុកោណ',
  'ពីតាគ័រ',
  'តាលែស',
  'ផ្ទៃក្រឡា',
  'មាឌ',
  'បម្លែងរូប',
  'សមមាត្រ',
  'geometry',
  'conic',
  'vector',
  'triangle',
  'circle',
  'polygon',
];

function isGeometryLesson(lesson: CurriculumLesson): boolean {
  const haystack = `${lesson.chapter} ${lesson.lessonTitle} ${lesson.subTopic || ''}`.toLowerCase();
  return GEOMETRY_KEYWORDS.some((kw) => haystack.includes(kw));
}

function formatSubTopicRange(subTopics: string[], fromVal: string, toVal: string): {
  from: string;
  to: string;
  included: string[];
} {
  if (subTopics.length === 0) return { from: '', to: '', included: [] };
  const fromIdx = Math.max(0, subTopics.indexOf(fromVal));
  const rawToIdx = subTopics.indexOf(toVal);
  const toIdx = rawToIdx === -1 ? subTopics.length - 1 : Math.max(fromIdx, rawToIdx);
  return {
    from: subTopics[fromIdx] || subTopics[0],
    to: subTopics[toIdx] || subTopics[subTopics.length - 1],
    included: subTopics.slice(fromIdx, toIdx + 1),
  };
}

function buildCompactChapterCode(chapter: string, lessonTitle: string): string {
  const chMatch = chapter.match(/ជំពូក(?:ទី)?\s*[០-៩0-9]+/);
  const lMatch = lessonTitle.match(/មេរៀន(?:ទី)?\s*[០-៩0-9]+/);
  if (chMatch && lMatch) {
    return `${chMatch[0].replace(/ជំពូក(?:ទី)?\s*/, 'ជ.')} ${lMatch[0].replace(/មេរៀន(?:ទី)?\s*/, 'ម.')}`;
  }
  return chapter.split(':')[0]?.trim() || lessonTitle.slice(0, 24);
}

interface ExamStudioViewProps {
  teacherInfo: TeacherInfo;
  defaultGrade?: string;
  defaultSubject?: string;
  initialPackageId?: string | null;
  initialDocTab?: ExamAutoDocTab;
  onOpenFolders?: (folderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function ExamStudioView({
  teacherInfo,
  defaultGrade,
  defaultSubject,
  initialPackageId,
  initialDocTab,
  onOpenFolders,
  onNotify,
}: ExamStudioViewProps) {
  const [savedPackages, setSavedPackages] = useState<ExamPackage[]>(OFFICIAL_EXAM_SAMPLES);
  const [activePackage, setActivePackage] = useState<ExamPackage>(OFFICIAL_EXAM_SAMPLES[0]);
  const [subjectFilter, setSubjectFilter] = useState<'all' | 'គណិតវិទ្យា' | 'រូបវិទ្យា' | 'គីមីវិទ្យា'>('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [activeDocTab, setActiveDocTab] = useState<DocTab>(initialDocTab || 'paper');

  // UI toggles
  const [showGenerator, setShowGenerator] = useState<boolean>(false);
  const [showHeaderEditor, setShowHeaderEditor] = useState<boolean>(false);
  const [showPisaDocsModal, setShowPisaDocsModal] = useState<boolean>(false);
  const [showUploadExamModal, setShowUploadExamModal] = useState<boolean>(false);
  const [lastUploadedSummary, setLastUploadedSummary] = useState<{
    title: string;
    questionCount: number;
    mcqCount: number;
    essayCount: number;
    totalScore: number;
    durationMinutes: number;
  } | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ExamQuestionItem | null>(null);
  const [editingFocusTab, setEditingFocusTab] = useState<EditorFocusTab>('paper');
  const [cardFormatFilter, setCardFormatFilter] = useState<'all' | 'mcq' | 'essay' | 'pisa'>('all');
  const [selectedCardId, setSelectedCardId] = useState<string>('all');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [verifyingItemId, setVerifyingItemId] = useState<string | null>(null);
  const [isVerifyingAll, setIsVerifyingAll] = useState<boolean>(false);
  const flaggedAutoVerifyIdsRef = useRef<Set<string>>(new Set());
  const autoVerifyAttemptedRef = useRef<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isAutoArchiving, setIsAutoArchiving] = useState<boolean>(false);
  const [lastArchivedInfo, setLastArchivedInfo] = useState<{
    packageId: string;
    title: string;
  } | null>(null);

  // AI Generator Form State (Grades 7-12, Science & Social, Math / Physics / Chemistry)
  const initialGenGrade =
    defaultGrade && (EXAM_GRADES as readonly string[]).includes(defaultGrade)
      ? defaultGrade
      : 'ថ្នាក់ទី១១';
  const initialGenSubject =
    defaultSubject && (EXAM_SUBJECTS as readonly string[]).includes(defaultSubject)
      ? defaultSubject
      : 'គណិតវិទ្យា';
  const initialGenTrack: ExamTrack = 'វិទ្យាសាស្ត្រ';

  const [genGrade, setGenGrade] = useState<string>(initialGenGrade);
  const [genSubject, setGenSubject] = useState<string>(initialGenSubject);
  const [genTrack, setGenTrack] = useState<ExamTrack>(initialGenTrack);
  const [genExamType, setGenExamType] = useState<ExamType>('monthly');
  const [genMonth, setGenMonth] = useState<string>('វិច្ឆិកា');
  const [genAcademicYear, setGenAcademicYear] = useState<string>('២០២៥-២០២៦');
  const [genSessionDate, setGenSessionDate] = useState<string>('២៨ វិច្ឆិកា ២០២៦');
  const [genTotalScore, setGenTotalScore] = useState<number>(
    getRecommendedExamPreset(initialGenGrade, initialGenSubject, initialGenTrack, 'monthly').totalScore
  );
  const [genDuration, setGenDuration] = useState<number>(
    getRecommendedExamPreset(initialGenGrade, initialGenSubject, initialGenTrack, 'monthly').durationMinutes
  );
  const [genMcqCount, setGenMcqCount] = useState<number>(3);
  const [genEssayCount, setGenEssayCount] = useState<number>(3);
  const [genIncludePisa, setGenIncludePisa] = useState<boolean>(isPisaTargetGrade(initialGenGrade));
  const [genPisaCount, setGenPisaCount] = useState<number>(1);
  const [genDifficulty, setGenDifficulty] = useState<'standard' | 'easy' | 'medium' | 'hard' | 'advanced'>('standard');
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [customInstructions, setCustomInstructions] = useState<string>('');

  // Chapter + Dual Lesson Scope (Algebra & Geometry) + Sub-topic Range (From -> To)
  const [genChapterFilter, setGenChapterFilter] = useState<string>('all');
  const [algChapter, setAlgChapter] = useState<string>('all');
  const [algLessonId, setAlgLessonId] = useState<string>('');
  const [algSubFrom, setAlgSubFrom] = useState<string>('');
  const [algSubTo, setAlgSubTo] = useState<string>('');
  const [geoChapter, setGeoChapter] = useState<string>('all');
  const [geoLessonId, setGeoLessonId] = useState<string>('');
  const [geoSubFrom, setGeoSubFrom] = useState<string>('');
  const [geoSubTo, setGeoSubTo] = useState<string>('');

  const resetCurriculumScope = () => {
    setSelectedLessons([]);
    setGenChapterFilter('all');
    setAlgChapter('all');
    setAlgLessonId('');
    setAlgSubFrom('');
    setAlgSubTo('');
    setGeoChapter('all');
    setGeoLessonId('');
    setGeoSubFrom('');
    setGeoSubTo('');
  };

  // Load saved exams from localStorage on mount (and jump directly to initialPackageId/initialDocTab if opened from Folders)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        let merged = OFFICIAL_EXAM_SAMPLES;
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ExamPackage[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const normalizedCustom = parsed
              .filter((p) => !OFFICIAL_EXAM_SAMPLES.some((s) => s.id === p.id))
              .map((p) => {
                for (const it of p.items || []) {
                  if (needsMathVerification(it)) {
                    flaggedAutoVerifyIdsRef.current.add(it.id);
                  }
                }
                return sanitizeExamPackageMath(attachPisaIfMissing(p));
              });
            merged = [...normalizedCustom, ...OFFICIAL_EXAM_SAMPLES];
            setSavedPackages(merged);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedCustom));
            } catch {
              // ignore quota
            }
          }
        }
        if (initialPackageId) {
          const targetPkg = merged.find((p) => p.id === initialPackageId);
          if (targetPkg) {
            setActivePackage(targetPkg);
            setSubjectFilter('all');
            setGradeFilter('all');
            setSelectedCardId('all');
          }
        } else if (merged.length > OFFICIAL_EXAM_SAMPLES.length) {
          // Keep default first sample unless user picks from dropdown
        }
        if (initialDocTab) {
          setActiveDocTab(initialDocTab);
        }
      } catch {
        // ignore invalid storage
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [initialPackageId, initialDocTab]);

  const persistPackages = (pkgs: ExamPackage[]) => {
    setSavedPackages(pkgs);
    try {
      const customOnly = pkgs.filter((p) => !OFFICIAL_EXAM_SAMPLES.some((s) => s.id === p.id));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
    } catch {
      // ignore storage quota errors
    }
  };

  const filteredPackages = useMemo(() => {
    return savedPackages.filter((p) => {
      const matchSubject = subjectFilter === 'all' || p.metadata.subject === subjectFilter;
      const matchGrade = gradeFilter === 'all' || p.metadata.grade === gradeFilter;
      return matchSubject && matchGrade;
    });
  }, [savedPackages, subjectFilter, gradeFilter]);

  const curriculumLessons = useMemo(() => {
    const trackAwareSubject =
      genSubject === 'គណិតវិទ្យា' && genTrack !== 'ទូទៅ'
        ? `${genSubject} (${genTrack})`
        : genSubject;
    return getLessonsForGradeAndSubject(genGrade, trackAwareSubject);
  }, [genGrade, genSubject, genTrack]);

  const isMathSubject = genSubject === 'គណិតវិទ្យា';

  const allChapters = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const l of curriculumLessons) {
      if (l.chapter && !seen.has(l.chapter)) {
        seen.add(l.chapter);
        list.push(l.chapter);
      }
    }
    return list;
  }, [curriculumLessons]);

  const scopedCurriculumLessons = useMemo(() => {
    if (genChapterFilter === 'all') return curriculumLessons;
    return curriculumLessons.filter((l) => l.chapter === genChapterFilter);
  }, [curriculumLessons, genChapterFilter]);

  const algebraBaseLessons = useMemo(() => {
    if (!isMathSubject) return scopedCurriculumLessons;
    const matched = scopedCurriculumLessons.filter((l) => !isGeometryLesson(l));
    return matched.length > 0 ? matched : scopedCurriculumLessons;
  }, [scopedCurriculumLessons, isMathSubject]);

  const geometryBaseLessons = useMemo(() => {
    if (!isMathSubject) return scopedCurriculumLessons;
    const matched = scopedCurriculumLessons.filter((l) => isGeometryLesson(l));
    return matched.length > 0 ? matched : scopedCurriculumLessons;
  }, [scopedCurriculumLessons, isMathSubject]);

  const algChapters = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const l of algebraBaseLessons) {
      if (l.chapter && !seen.has(l.chapter)) {
        seen.add(l.chapter);
        list.push(l.chapter);
      }
    }
    return list;
  }, [algebraBaseLessons]);

  const geoChapters = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const l of geometryBaseLessons) {
      if (l.chapter && !seen.has(l.chapter)) {
        seen.add(l.chapter);
        list.push(l.chapter);
      }
    }
    return list;
  }, [geometryBaseLessons]);

  const algebraFilteredLessons = useMemo(() => {
    if (algChapter === 'all') return algebraBaseLessons;
    return algebraBaseLessons.filter((l) => l.chapter === algChapter);
  }, [algebraBaseLessons, algChapter]);

  const geometryFilteredLessons = useMemo(() => {
    if (geoChapter === 'all') return geometryBaseLessons;
    return geometryBaseLessons.filter((l) => l.chapter === geoChapter);
  }, [geometryBaseLessons, geoChapter]);

  const selectedAlgLesson = useMemo(
    () => algebraFilteredLessons.find((l) => l.id === algLessonId) || null,
    [algebraFilteredLessons, algLessonId]
  );

  const selectedGeoLesson = useMemo(
    () => geometryFilteredLessons.find((l) => l.id === geoLessonId) || null,
    [geometryFilteredLessons, geoLessonId]
  );

  const algSubTopics = useMemo(
    () =>
      selectedAlgLesson
        ? getDetailedSubTopicsForLesson(selectedAlgLesson, selectedAlgLesson.lessonTitle, genGrade, genSubject)
        : [],
    [selectedAlgLesson, genGrade, genSubject]
  );

  const geoSubTopics = useMemo(
    () =>
      selectedGeoLesson
        ? getDetailedSubTopicsForLesson(selectedGeoLesson, selectedGeoLesson.lessonTitle, genGrade, genSubject)
        : [],
    [selectedGeoLesson, genGrade, genSubject]
  );

  const algRange = useMemo(
    () => formatSubTopicRange(algSubTopics, algSubFrom, algSubTo),
    [algSubTopics, algSubFrom, algSubTo]
  );

  const geoRange = useMemo(
    () => formatSubTopicRange(geoSubTopics, geoSubFrom, geoSubTo),
    [geoSubTopics, geoSubFrom, geoSubTo]
  );

  const combinedScopeChapters = useMemo(() => {
    const entries: string[] = [];
    if (selectedAlgLesson) {
      const slotTag = isMathSubject ? 'ផ្នែកពិជគណិត' : 'មេរៀនទី១';
      const rangeText =
        algRange.included.length > 0
          ? ` | ចំណងជើងរង៖ ពី «${algRange.from}» ដល់ «${algRange.to}» (${toKhmerDigits(algRange.included.length)} ចំណុច៖ ${algRange.included.join(' ; ')})`
          : '';
      entries.push(`[${slotTag}] ${selectedAlgLesson.chapter} — ${selectedAlgLesson.lessonTitle}${rangeText}`);
    }
    if (selectedGeoLesson) {
      const slotTag = isMathSubject ? 'ផ្នែកធរណីមាត្រ' : 'មេរៀនទី២';
      const rangeText =
        geoRange.included.length > 0
          ? ` | ចំណងជើងរង៖ ពី «${geoRange.from}» ដល់ «${geoRange.to}» (${toKhmerDigits(geoRange.included.length)} ចំណុច៖ ${geoRange.included.join(' ; ')})`
          : '';
      entries.push(`[${slotTag}] ${selectedGeoLesson.chapter} — ${selectedGeoLesson.lessonTitle}${rangeText}`);
    }
    if (entries.length === 0 && genChapterFilter !== 'all') {
      entries.push(`ជំពូកគោល៖ ${genChapterFilter}`);
    }
    for (const extra of selectedLessons) {
      if (!entries.includes(extra)) entries.push(extra);
    }
    return entries;
  }, [selectedAlgLesson, selectedGeoLesson, algRange, geoRange, genChapterFilter, selectedLessons, isMathSubject]);

  const handleSelectAlgLesson = (lessonId: string) => {
    setAlgLessonId(lessonId);
    const found = algebraFilteredLessons.find((l) => l.id === lessonId);
    if (found) {
      const subs = getDetailedSubTopicsForLesson(found, found.lessonTitle, genGrade, genSubject);
      setAlgSubFrom(subs[0] || '');
      setAlgSubTo(subs[subs.length - 1] || '');
    } else {
      setAlgSubFrom('');
      setAlgSubTo('');
    }
  };

  const handleSelectGeoLesson = (lessonId: string) => {
    setGeoLessonId(lessonId);
    const found = geometryFilteredLessons.find((l) => l.id === lessonId);
    if (found) {
      const subs = getDetailedSubTopicsForLesson(found, found.lessonTitle, genGrade, genSubject);
      setGeoSubFrom(subs[0] || '');
      setGeoSubTo(subs[subs.length - 1] || '');
    } else {
      setGeoSubFrom('');
      setGeoSubTo('');
    }
  };

  const handleToggleLesson = (label: string) => {
    setSelectedLessons((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  // Sync active package changes into savedPackages if it is custom, or update active copy
  const updateActivePackage = (updated: ExamPackage) => {
    setActivePackage(updated);
    setSavedPackages((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      const next = exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...prev];
      try {
        const customOnly = next.filter((p) => !OFFICIAL_EXAM_SAMPLES.some((s) => s.id === p.id));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const runAutoArchiveToFolders = async (pkg: ExamPackage) => {
    setIsAutoArchiving(true);
    try {
      await autoArchiveExamPackageToFolders(pkg);
      setLastArchivedInfo({
        packageId: pkg.id,
        title: pkg.title,
      });
      onNotify?.(
        'success',
        'បានទាញរក្សាទុក File ទាំង ៤ (វិញ្ញាសា · ចម្លើយ · ប័ណ្ណសំណួរ · គម្រោងលម្អិត) ចូលថតឯកសារតាមមុខងារដោយស្វ័យប្រវត្តិរួចរាល់!'
      );
    } catch {
      onNotify?.('error', 'មិនអាចរក្សាទុកឯកសារទាំង ៤ ចូលថតឯកសារបានទេ សូមសាកល្បងម្តងទៀត');
    } finally {
      setIsAutoArchiving(false);
    }
  };

  const handleGenerateExamAI = async () => {
    setIsGenerating(true);
    onNotify?.('info', 'កំពុងបង្កើតវិញ្ញាសា អត្រាកំណែ គម្រោងលម្អិត និងប័ណ្ណសំណួរដោយ AI...');
    try {
      const res = await fetch('/api/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: genGrade,
          track: genTrack,
          subject: genSubject,
          examType: genExamType,
          monthLabel: genExamType === 'monthly' ? genMonth : EXAM_TYPE_LABELS[genExamType],
          academicYear: genAcademicYear,
          examSessionDate: genSessionDate,
          schoolName: teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
          authorName: teacherInfo.teacherName || 'សៀក ម៉ៅ',
          authorPhone: teacherInfo.phoneNumber || '096 86 24 009',
          totalScore: genTotalScore,
          durationMinutes: genDuration,
          mcqCount: genMcqCount,
          essayCount: genEssayCount,
          chapters: combinedScopeChapters,
          difficultyProfile: genDifficulty,
          includePisa: genIncludePisa,
          pisaCount: genIncludePisa ? genPisaCount : 0,
          customInstructions,
        }),
      });
      const data = await res.json();
      if (data.success && data.examPackage) {
        const created: ExamPackage = data.examPackage;
        const nextList = [created, ...savedPackages];
        persistPackages(nextList);
        setActivePackage(created);
        setSelectedCardId('all');
        setShowGenerator(false);
        setActiveDocTab('paper');
        onNotify?.(
          'success',
          `បានបង្កើតឈុតវិញ្ញាសាពេញលេញទាំង ៤ ឯកសារ (${created.title}) — កំពុងរក្សាទុកអូតូចូលថតឯកសារទាំង ៤...`
        );
        void runAutoArchiveToFolders(created);
      } else {
        onNotify?.('error', data.error || 'មិនអាចបង្កើតវិញ្ញាសាបានទេ សូមសាកល្បងម្តងទៀត');
      }
    } catch {
      onNotify?.('error', 'មានបញ្ហាភ្ជាប់ទៅម៉ាស៊ីន AI សូមសាកល្បងម្តងទៀត');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUploadedExamReady = (
    parsedPkg: ExamPackage,
    summary: {
      questionCount: number;
      mcqCount: number;
      essayCount: number;
      totalScore: number;
      durationMinutes: number;
    }
  ) => {
    const nextList = [parsedPkg, ...savedPackages];
    persistPackages(nextList);
    setActivePackage(parsedPkg);
    setSubjectFilter('all');
    setGradeFilter('all');
    setSelectedCardId('all');
    setShowGenerator(false);
    setShowHeaderEditor(false);
    setActiveDocTab('answer');
    setLastUploadedSummary({
      title: parsedPkg.title,
      ...summary,
    });
    onNotify?.(
      'success',
      `បានវិភាគវិញ្ញាសា Upload ជោគជ័យ (${toKhmerDigits(summary.questionCount)} សំណួរ · ${toKhmerDigits(summary.totalScore)} ពិន្ទុ) — កំពុងទាញរក្សាទុកអូតូចូលថតឯកសារទាំង ៤...`
    );
    void runAutoArchiveToFolders(parsedPkg);
  };

  const handleExportCurrentDocx = async () => {
    setIsExporting(true);
    try {
      const exporter = await import('@/lib/export-exam-docx');
      if (activeDocTab === 'all') await exporter.exportFullExamBundleDocx(activePackage);
      else if (activeDocTab === 'paper') await exporter.exportExamPaperDocx(activePackage);
      else if (activeDocTab === 'answer') await exporter.exportAnswerKeyDocx(activePackage);
      else if (activeDocTab === 'blueprint') await exporter.exportBlueprintDocx(activePackage);
      else await exporter.exportQuestionCardsDocx(activePackage);
      onNotify?.('success', 'បានទាញយកឯកសារ Word (.docx) ជាមួយទម្រង់ MathType រួចរាល់!');
    } catch {
      onNotify?.('error', 'មិនអាចទាញយកឯកសារ Word បានទេ');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportFullBundle = async () => {
    setIsExporting(true);
    try {
      const exporter = await import('@/lib/export-exam-docx');
      await exporter.exportFullExamBundleDocx(activePackage);
      onNotify?.('success', 'បានទាញយកឈុតឯកសារពេញទាំង ៤ (.docx) រួចរាល់!');
    } catch {
      onNotify?.('error', 'មិនអាចទាញយកឈុតឯកសារ Word បានទេ');
    } finally {
      setIsExporting(false);
    }
  };

  const syncPackageItems = (nextItems: ExamQuestionItem[]) => {
    const sumPoints = nextItems.reduce((s, it) => s + it.points, 0);
    const sumDuration = nextItems.reduce((s, it) => s + it.durationMinutes, 0);
    updateActivePackage({
      ...activePackage,
      metadata: {
        ...activePackage.metadata,
        totalScore: sumPoints,
        durationMinutes: sumDuration,
      },
      items: nextItems,
    });
  };

  const handleDeleteItem = (id: string) => {
    if (activePackage.items.length <= 1) {
      onNotify?.('error', 'វិញ្ញាសាត្រូវមានយ៉ាងហោចណាស់ ១ សំណួរ');
      return;
    }
    const nextItems = activePackage.items.filter((it) => it.id !== id);
    syncPackageItems(nextItems);
    if (selectedCardId === id || selectedCardId.startsWith(`${id}__`)) setSelectedCardId('all');
    onNotify?.('info', 'បានលុបសំណួរ និងធ្វើសមកាលកម្មឯកសារទាំង ៤ រួចរាល់');
  };

  const handleQuickUpdateItem = (updatedItem: ExamQuestionItem) => {
    const nextItems = activePackage.items.map((it) => (it.id === updatedItem.id ? updatedItem : it));
    syncPackageItems(nextItems);
  };

  const applyVerifiedItemUpdate = (
    pkgId: string,
    item: ExamQuestionItem,
    verified: {
      solutionSteps?: string[];
      subItems?: ExamQuestionItem['subItems'];
      finalAnswer?: string;
      studentMistakeSolutions?: ExamQuestionItem['studentMistakeSolutions'];
    }
  ) => {
    const updatedItem: ExamQuestionItem = {
      ...item,
      solutionSteps: verified.solutionSteps || item.solutionSteps,
      subItems: verified.subItems ?? item.subItems,
      finalAnswer: verified.finalAnswer || item.finalAnswer,
      studentMistakeSolutions:
        verified.studentMistakeSolutions ?? item.studentMistakeSolutions,
    };
    setActivePackage((prev) =>
      prev.id === pkgId
        ? {
            ...prev,
            items: prev.items.map((it) => (it.id === item.id ? updatedItem : it)),
          }
        : prev
    );
    setSavedPackages((prev) => {
      const next = prev.map((p) =>
        p.id === pkgId
          ? {
              ...p,
              items: p.items.map((it) => (it.id === item.id ? updatedItem : it)),
            }
          : p
      );
      try {
        const customOnly = next.filter((p) => !OFFICIAL_EXAM_SAMPLES.some((s) => s.id === p.id));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleVerifyExamItem = async (item: ExamQuestionItem, silent = false) => {
    if (verifyingItemId) return;
    const targetPkgId = activePackage.id;
    setVerifyingItemId(item.id);
    if (!silent) {
      onNotify?.('info', `កំពុងឱ្យ AI គណនាផ្ទៀងផ្ទាត់សំណួរ ${item.orderLabel} ឡើងវិញពីដំបូង...`);
    }
    try {
      const res = await fetch('/api/verify-exam-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item,
          subject: activePackage.metadata.subject,
          grade: activePackage.metadata.grade,
          track: activePackage.metadata.track,
        }),
      });
      const data = await res.json();
      if (data.success && data.verified) {
        applyVerifiedItemUpdate(targetPkgId, item, data.verified);
        const summary = data.verified.correctionSummary
          ? ` — ${data.verified.correctionSummary}`
          : '';
        onNotify?.(
          'success',
          `បានផ្ទៀងផ្ទាត់ និងកែតម្រូវចម្លើយសំណួរ ${item.orderLabel} ត្រឹមត្រូវ ១០០% រួចរាល់${summary}`
        );
      } else if (!silent) {
        onNotify?.('error', data.error || 'មិនអាចផ្ទៀងផ្ទាត់ចម្លើយបានទេ សូមសាកល្បងម្តងទៀត');
      }
    } catch {
      if (!silent) {
        onNotify?.('error', 'មានបញ្ហាភ្ជាប់ទៅម៉ាស៊ីន AI ដើម្បីផ្ទៀងផ្ទាត់ចម្លើយ');
      }
    } finally {
      setVerifyingItemId(null);
    }
  };

  const handleVerifyAllExamItems = async () => {
    if (isVerifyingAll || verifyingItemId) return;
    const targetPkgId = activePackage.id;
    const itemsToVerify = [...activePackage.items];
    if (itemsToVerify.length === 0) return;

    setIsVerifyingAll(true);
    onNotify?.(
      'info',
      `កំពុងឱ្យ AI ផ្ទៀងផ្ទាត់សុក្រឹតភាពចម្លើយទាំង ${toKhmerDigits(itemsToVerify.length)} សំណួរ...`
    );
    let fixedCount = 0;

    try {
      for (const item of itemsToVerify) {
        setVerifyingItemId(item.id);
        autoVerifyAttemptedRef.current.add(item.id);
        try {
          const res = await fetch('/api/verify-exam-item', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              item,
              subject: activePackage.metadata.subject,
              grade: activePackage.metadata.grade,
              track: activePackage.metadata.track,
            }),
          });
          const data = await res.json();
          if (data.success && data.verified) {
            applyVerifiedItemUpdate(targetPkgId, item, data.verified);
            fixedCount += 1;
          }
        } catch {
          // continue verifying remaining items
        }
      }
      if (fixedCount > 0) {
        onNotify?.(
          'success',
          `បានផ្ទៀងផ្ទាត់ និងកែតម្រូវអត្រាកំណែចំនួន ${toKhmerDigits(fixedCount)} សំណួរត្រឹមត្រូវ ១០០% រួចរាល់!`
        );
      } else {
        onNotify?.('error', 'មិនអាចផ្ទៀងផ្ទាត់ចម្លើយបានទេ សូមសាកល្បងម្តងទៀត');
      }
    } finally {
      setVerifyingItemId(null);
      setIsVerifyingAll(false);
    }
  };

  const onNotifyRef = useRef(onNotify);
  useEffect(() => {
    onNotifyRef.current = onNotify;
  }, [onNotify]);

  // Automatically re-verify any item in the active custom exam that exhibits broken math or algebra errors
  useEffect(() => {
    const isOfficialSample = OFFICIAL_EXAM_SAMPLES.some((s) => s.id === activePackage.id);
    if (isOfficialSample || verifyingItemId || isVerifyingAll) return;

    const brokenItems = activePackage.items.filter(
      (it) =>
        !autoVerifyAttemptedRef.current.has(it.id) &&
        (flaggedAutoVerifyIdsRef.current.has(it.id) || needsMathVerification(it))
    );
    if (brokenItems.length === 0) return;

    const targetItem = brokenItems[0];
    autoVerifyAttemptedRef.current.add(targetItem.id);
    flaggedAutoVerifyIdsRef.current.delete(targetItem.id);
    let cancelled = false;

    const runAutoFix = async () => {
      const targetPkgId = activePackage.id;
      setVerifyingItemId(targetItem.id);
      try {
        const res = await fetch('/api/verify-exam-item', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            item: targetItem,
            subject: activePackage.metadata.subject,
            grade: activePackage.metadata.grade,
            track: activePackage.metadata.track,
          }),
        });
        const data = await res.json();
        if (!cancelled && data.success && data.verified) {
          applyVerifiedItemUpdate(targetPkgId, targetItem, data.verified);
          onNotifyRef.current?.(
            'success',
            `ប្រព័ន្ធបានផ្ទៀងផ្ទាត់ និងកែតម្រូវចម្លើយសំណួរ ${targetItem.orderLabel} ឱ្យត្រឹមត្រូវតាមគណិតវិទ្យាដោយស្វ័យប្រវត្តិ!`
          );
        }
      } catch {
        // silent fallback if offline
      } finally {
        if (!cancelled) {
          setVerifyingItemId(null);
        }
      }
    };

    void runAutoFix();
    return () => {
      cancelled = true;
    };
  }, [activePackage, verifyingItemId, isVerifyingAll]);

  const handleOpenItemEditor = (item: ExamQuestionItem, focusTab: EditorFocusTab = 'paper') => {
    setEditingFocusTab(focusTab);
    setEditingItem(item);
  };

  const handleSaveEditedItem = (updatedItem: ExamQuestionItem) => {
    const exists = activePackage.items.some((it) => it.id === updatedItem.id);
    const nextItems = exists
      ? activePackage.items.map((it) => (it.id === updatedItem.id ? updatedItem : it))
      : [...activePackage.items, updatedItem];
    syncPackageItems(nextItems);
    setEditingItem(null);
    onNotify?.('success', 'បានរក្សាទុកការកែសម្រួល និងភ្ជាប់ស្វ័យប្រវត្តិទៅទាំង ៤ ទម្រង់រួចរាល់!');
  };

  const handleJumpTo = (tab: JumpTargetTab, itemId: string) => {
    setActiveDocTab(tab);
    if (tab === 'cards') {
      setCardFormatFilter('all');
      setSelectedCardId(itemId);
    }
    setTimeout(() => {
      const targetId =
        tab === 'paper'
          ? `paper-item-${itemId}`
          : tab === 'answer'
          ? `answer-item-${itemId}`
          : tab === 'cards'
          ? `card-item-${itemId}`
          : '';
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const handleAddBlankItem = () => {
    const idx = activePackage.items.length + 1;
    const newItem: ExamQuestionItem = {
      id: `custom-q-${Date.now()}`,
      code: `Q-${idx}`,
      orderLabel: `${toKhmerDigits(idx)}.`,
      sectionGroup: 'ផ្នែកបន្ថែម',
      domain: 'ខ្លឹមសារគោល',
      chapterLesson: `ជ.១ ម.${toKhmerDigits(idx)}`,
      learningOutcome: 'អនុវត្តចំណេះដឹង និងដោះស្រាយលំហាត់',
      curriculumAlignment: 'program',
      format: 'essay',
      cognitiveLevel: 'អនុវត្ត',
      difficulty: 'មធ្យម',
      durationMinutes: 15,
      points: 10,
      source: 'អ្នកនិពន្ធ',
      prompt: 'សរសេរប្រធានលំហាត់នៅទីនេះ...',
      solutionSteps: ['ជំហានទី១៖ ... (ពិន្ទុ ៥)', 'ជំហានទី២៖ ... (ពិន្ទុ ៥)'],
      finalAnswer: 'ដូចនេះ ចម្លើយគឺ ... ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពដោះស្រាយលំហាត់របស់សិស្ស។',
      rubricTiers: [
        { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ដោះស្រាយត្រឹមត្រូវទាំងស្រុង។' },
        { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'សរសេររូបមន្តត្រូវ ប៉ុន្តែគណនាខុស។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    };
    setEditingFocusTab('paper');
    setEditingItem(newItem);
  };

  const handleAddPisaItem = () => {
    const existingPisaCount = activePackage.items.filter((i) => i.isPisa).length;
    const nextIdx = activePackage.items.length + 1;
    const pisaItem = buildPisaTestItem(
      activePackage.metadata.grade,
      activePackage.metadata.subject,
      activePackage.metadata.track,
      {
        orderLabel: `${toKhmerDigits(nextIdx)}.`,
        variantIndex: existingPisaCount,
      }
    );
    const nextItems = [...activePackage.items, pisaItem];
    syncPackageItems(nextItems);
    onNotify?.(
      'success',
      `បានភ្ជាប់សំណួរតេស្ត PISA (${activePackage.metadata.grade} • ${activePackage.metadata.subject}) ចូលទាំង ៤ ឯកសាររួចរាល់!`
    );
  };

  const handleInsertOfficialPisaItem = (preset: OfficialPisaSamplePreset) => {
    const nextIdx = activePackage.items.length + 1;
    const cloned = cloneOfficialPisaItemForExam(preset, `${toKhmerDigits(nextIdx)}.`);
    const nextItems = [...activePackage.items, cloned];
    syncPackageItems(nextItems);
    onNotify?.(
      'success',
      `បានបញ្ចូលសំណួរ PISA ផ្លូវការ «${preset.titleKh}» ចូលទៅក្នុងទាំង ៤ ឯកសាររួចរាល់!`
    );
  };

  const buildCodePrefix = (grade: string, subject: string, track: ExamTrack): string => {
    const subCode = subject === 'រូបវិទ្យា' ? 'P' : subject === 'គីមីវិទ្យា' ? 'C' : 'M';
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
    const gradeNum =
      grade
        .replace(/[០-៩]/g, (d) => khmerToAscii[d] ?? d)
        .replace(/\D/g, '') || '12';
    const trackCode =
      track === 'វិទ្យាសាស្ត្រ' ? 'N' : track === 'វិទ្យាសាស្ត្រសង្គម' ? 'S' : 'G';
    return `${subCode}${gradeNum}${trackCode}`;
  };

  const handleCreateBlankExamPackage = () => {
    const examTitle =
      genExamType === 'monthly'
        ? `ប្រឡងប្រចាំខែ ${genMonth}`
        : EXAM_TYPE_LABELS[genExamType];
    const trackLabel = genTrack !== 'ទូទៅ' ? ` ${genTrack}` : '';
    const prefix = buildCodePrefix(genGrade, genSubject, genTrack);
    const shouldAttachPisa = genIncludePisa || isPisaTargetGrade(genGrade);
    const pisaSlots = shouldAttachPisa ? Math.max(1, genPisaCount) : 0;
    const pisaPtsEach = shouldAttachPisa ? Math.min(15, Math.max(10, Math.round(genTotalScore * 0.2))) : 0;
    const pisaMinEach = shouldAttachPisa ? Math.min(20, Math.max(10, Math.round(genDuration * 0.2))) : 0;
    const totalPisaPts = pisaSlots * pisaPtsEach;
    const totalPisaMin = pisaSlots * pisaMinEach;

    const remainingPts = Math.max(15, genTotalScore - totalPisaPts);
    const remainingMin = Math.max(20, genDuration - totalPisaMin);
    const mcqPts = Math.min(10, Math.max(5, Math.round(remainingPts * 0.25)));
    const essayPts = Math.max(10, remainingPts - mcqPts);
    const mcqMin = Math.min(15, Math.max(5, Math.round(remainingMin * 0.25)));
    const essayMin = Math.max(15, remainingMin - mcqMin);

    const pisaItems: ExamQuestionItem[] = Array.from({ length: pisaSlots }).map((_, pi) =>
      buildPisaTestItem(genGrade, genSubject, genTrack, {
        orderLabel: pi === 0 ? 'II.' : 'III.',
        points: pisaPtsEach,
        durationMinutes: pisaMinEach,
        variantIndex: pi,
      })
    );

    const algDomain =
      selectedAlgLesson?.lessonTitle ||
      (genChapterFilter !== 'all' ? genChapterFilter : '') ||
      selectedLessons[0]?.split('—')[0]?.trim() ||
      (isMathSubject ? 'ផ្នែកពិជគណិត' : 'ខ្លឹមសារគោលទី១');
    const algChapterCode = selectedAlgLesson
      ? buildCompactChapterCode(selectedAlgLesson.chapter, selectedAlgLesson.lessonTitle)
      : 'ជ.១ ម.១';
    const algRangeLabel =
      selectedAlgLesson && algRange.from
        ? ` (ពី «${algRange.from}» ដល់ «${algRange.to}»)`
        : '';

    const geoDomain =
      selectedGeoLesson?.lessonTitle ||
      selectedAlgLesson?.lessonTitle ||
      (genChapterFilter !== 'all' ? genChapterFilter : '') ||
      selectedLessons[1]?.split('—')[0]?.trim() ||
      (isMathSubject ? 'ផ្នែកធរណីមាត្រ' : 'ខ្លឹមសារគោលទី២');
    const geoChapterCode = selectedGeoLesson
      ? buildCompactChapterCode(selectedGeoLesson.chapter, selectedGeoLesson.lessonTitle)
      : 'ជ.១ ម.២';
    const geoRangeLabel =
      selectedGeoLesson && geoRange.from
        ? ` (ពី «${geoRange.from}» ដល់ «${geoRange.to}»)`
        : '';

    const baseItems: ExamQuestionItem[] = [
      {
        id: `blank-mcq-${Date.now()}`,
        code: `${prefix}-1-1-1`,
        orderLabel: '១.',
        sectionGroup: 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស',
        domain: algDomain,
        chapterLesson: algChapterCode,
        learningOutcome: `អនុវត្តចំណេះដឹង${algDomain}${algRangeLabel}`,
        curriculumAlignment: 'program',
        format: 'mcq',
        cognitiveLevel: genDifficulty === 'hard' ? 'វិភាគ' : genDifficulty === 'easy' ? 'ចងចាំ' : 'យល់',
        difficulty: genDifficulty === 'hard' ? 'លំបាក' : genDifficulty === 'medium' ? 'មធ្យម' : 'ងាយ',
        durationMinutes: mcqMin,
        points: mcqPts,
        source: 'អ្នកនិពន្ធ',
        prompt: `សរសេរប្រធានសំណួរពហុជ្រើសរើស${genSubject} (${genGrade}) — ${algDomain}${algRangeLabel} នៅទីនេះ...`,
        mcqOptions: [
          { label: 'ក', text: 'ជម្រើស ក', isCorrect: true, analysis: 'ត្រឹមត្រូវ ៖ ...' },
          { label: 'ខ', text: 'ជម្រើស ខ', isCorrect: false, analysis: 'ខុស ៖ ...' },
          { label: 'គ', text: 'ជម្រើស គ', isCorrect: false, analysis: 'ខុស ៖ ...' },
          { label: 'ឃ', text: 'ជម្រើស ឃ', isCorrect: false, analysis: 'ខុស ៖ ...' },
        ],
        solutionSteps: [`ជំហានដោះស្រាយ៖ ... (ពិន្ទុ ${toKhmerDigits(mcqPts)})`],
        finalAnswer: 'ចម្លើយត្រឹមត្រូវគឺ ក. ។',
        questionPurpose: `វាស់ស្ទង់ការយល់ដឹងមូលដ្ឋានលើ${algDomain}${algRangeLabel}។`,
        rubricTiers: [
          { scoreValue: mcqPts, label: `ពិន្ទុពេញ (${toKhmerDigits(mcqPts)})`, criteria: 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬរំលង ។' },
        ],
      },
      {
        id: `blank-essay-${Date.now() + 1}`,
        code: `${prefix}-1-2-I`,
        orderLabel: 'I.',
        sectionGroup: 'ផ្នែកទី២៖ សំណួរសរសេរ',
        domain: geoDomain,
        chapterLesson: geoChapterCode,
        learningOutcome: `ដោះស្រាយលំហាត់អនុវត្តលើ${geoDomain}${geoRangeLabel}`,
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: genDifficulty === 'hard' || genDifficulty === 'advanced' ? 'វិភាគ' : genDifficulty === 'easy' ? 'យល់' : 'អនុវត្ត',
        difficulty: genDifficulty === 'hard' || genDifficulty === 'advanced' ? 'លំបាក' : genDifficulty === 'easy' ? 'ងាយ' : 'មធ្យម',
        durationMinutes: essayMin,
        points: essayPts,
        source: 'អ្នកនិពន្ធ',
        prompt: `សរសេរប្រធានលំហាត់សរសេរ${genSubject} (${genGrade}) — ${geoDomain}${geoRangeLabel} នៅទីនេះ...`,
        solutionSteps: [
          `ជំហានទី១៖ សរសេររូបមន្ត និងទិន្នន័យ (ពិន្ទុ ${toKhmerDigits(Math.floor(essayPts / 2))})`,
          `ជំហានទី២៖ គណនា និងសន្និដ្ឋានចម្លើយ (ពិន្ទុ ${toKhmerDigits(essayPts - Math.floor(essayPts / 2))})`,
        ],
        finalAnswer: 'ដូចនេះ ចម្លើយគឺ ... ។',
        questionPurpose: `វាស់ស្ទង់សមត្ថភាពដោះស្រាយលំហាត់លើ${geoDomain}${geoRangeLabel}។`,
        rubricTiers: [
          { scoreValue: essayPts, label: `ពិន្ទុពេញ (${toKhmerDigits(essayPts)})`, criteria: 'ដោះស្រាយត្រឹមត្រូវគ្រប់ជំហាន។' },
          { scoreValue: Math.floor(essayPts / 2), label: `ពិន្ទុមធ្យម (${toKhmerDigits(Math.floor(essayPts / 2))})`, criteria: 'សរសេររូបមន្តត្រូវ ប៉ុន្តែគណនាខុស។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      },
      ...pisaItems,
    ];

    const finalScore = baseItems.reduce((s, it) => s + it.points, 0);
    const finalDur = baseItems.reduce((s, it) => s + it.durationMinutes, 0);

    const newPkg: ExamPackage = {
      id: `custom-exam-${Date.now()}`,
      title: `${examTitle} — ${genSubject} ${genGrade}${trackLabel}${shouldAttachPisa ? ' (ភ្ជាប់តេស្ត PISA)' : ''}`,
      createdAt: new Date().toISOString().slice(0, 10),
      metadata: {
        schoolName: teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
        provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា',
        examType: genExamType,
        examTitle,
        monthLabel: genExamType === 'monthly' ? genMonth : EXAM_TYPE_LABELS[genExamType],
        academicYear: genAcademicYear,
        examSessionDate: genSessionDate,
        grade: genGrade,
        track: genTrack,
        subject: genSubject,
        durationMinutes: finalDur,
        totalScore: finalScore,
        authorName: teacherInfo.teacherName || 'សៀក ម៉ៅ',
        authorPhone: teacherInfo.phoneNumber || '096 86 24 009',
        lunarDate: 'ថ្ងៃ....... ......... ខែ....... ឆ្នាំ....... ពុទ្ធសករាជ ២៥៧០',
        solarDate: `ថ្ងៃទី..... ខែ${genMonth} ឆ្នាំ២០២៦`,
        locationName: 'ស្គន់',
      },
      instructions: [
        'ផ្នែកទី១៖ ជ្រើសរើសចម្លើយត្រឹមត្រូវតែមួយគត់ (ក ខ គ ឬ ឃ) ។',
        shouldAttachPisa
          ? 'ផ្នែកទី២ និងផ្នែកទី៣ (តេស្ត PISA)៖ សរសេរដំណោះស្រាយ និងការបកស្រាយឱ្យបានច្បាស់លាស់ ។'
          : 'ផ្នែកទី២៖ សរសេរដំណោះស្រាយឱ្យបានច្បាស់លាស់ និងត្រឹមត្រូវតាមលំដាប់លំដោយ ។',
      ],
      items: baseItems,
    };

    const nextList = [newPkg, ...savedPackages];
    persistPackages(nextList);
    setActivePackage(newPkg);
    setSubjectFilter('all');
    setGradeFilter('all');
    setSelectedCardId('all');
    setIsEditMode(true);
    setShowGenerator(false);
    setActiveDocTab('paper');
    onNotify?.(
      'success',
      `បានបង្កើតទម្រង់វិញ្ញាសាថ្មី (${genGrade} • ${genSubject}${shouldAttachPisa ? ' • ភ្ជាប់តេស្ត PISA' : ''}) រួចរាល់!`
    );
  };

  const handleApplySelectionToActive = () => {
    const examTitle =
      genExamType === 'monthly'
        ? `ប្រឡងប្រចាំខែ ${genMonth}`
        : EXAM_TYPE_LABELS[genExamType];
    const trackTxt = genTrack !== 'ទូទៅ' ? ` ${genTrack}` : '';
    const forcedDifficulty: DifficultyKhmer | null =
      genDifficulty === 'easy'
        ? 'ងាយ'
        : genDifficulty === 'medium'
        ? 'មធ្យម'
        : genDifficulty === 'hard'
        ? 'លំបាក'
        : null;
    const nonPisaItems = activePackage.items.filter((i) => !i.isPisa);
    const halfCount = Math.ceil(nonPisaItems.length / 2);
    let nonPisaIdx = 0;

    const syncedItems = activePackage.items.map((item) => {
      let nextItem = forcedDifficulty ? { ...item, difficulty: forcedDifficulty } : { ...item };
      if (!item.isPisa && (selectedAlgLesson || selectedGeoLesson)) {
        const useGeo =
          selectedGeoLesson &&
          (!selectedAlgLesson || nonPisaIdx >= halfCount);
        const chosenLesson = useGeo ? selectedGeoLesson : selectedAlgLesson;
        const chosenRange = useGeo ? geoRange : algRange;
        if (chosenLesson) {
          const rangeSuffix = chosenRange.from
            ? ` (ពី «${chosenRange.from}» ដល់ «${chosenRange.to}»)`
            : '';
          nextItem = {
            ...nextItem,
            domain: chosenLesson.lessonTitle,
            chapterLesson: buildCompactChapterCode(chosenLesson.chapter, chosenLesson.lessonTitle),
            learningOutcome: `${chosenLesson.lessonTitle}${rangeSuffix}`,
          };
        }
        nonPisaIdx += 1;
      }
      return nextItem;
    });

    const updatedBase: ExamPackage = {
      ...activePackage,
      title: `${examTitle} — ${genSubject} ${genGrade}${trackTxt}${genIncludePisa ? ' (ភ្ជាប់តេស្ត PISA)' : ''}`,
      metadata: {
        ...activePackage.metadata,
        grade: genGrade,
        subject: genSubject,
        track: genTrack,
        examType: genExamType,
        examTitle,
        monthLabel: genExamType === 'monthly' ? genMonth : EXAM_TYPE_LABELS[genExamType],
        examSessionDate: genSessionDate,
      },
      items: syncedItems,
    };
    const finalPkg = genIncludePisa ? attachPisaIfMissing(updatedBase) : updatedBase;
    updateActivePackage(finalPkg);
    onNotify?.(
      'success',
      `បានប្តូរព័ត៌មានជា ${genGrade} • ${genSubject}${trackTxt}${forcedDifficulty ? ` • កម្រិត${forcedDifficulty}` : ''}${selectedAlgLesson || selectedGeoLesson ? ' • ភ្ជាប់ជំពូក/មេរៀន & ចំណងជើងរង' : ''}${finalPkg.items.some((i) => i.isPisa) ? ' និងភ្ជាប់តេស្ត PISA' : ''} លើទាំង ៤ ឯកសាររួចរាល់!`
    );
  };

  const totalActualPoints = activePackage.items.reduce((s, x) => s + x.points, 0);
  const totalActualMinutes = activePackage.items.reduce((s, x) => s + x.durationMinutes, 0);
  const mcqTotalCount = activePackage.items.filter((i) => i.format === 'mcq').length;
  const essayTotalCount = activePackage.items.filter((i) => i.format === 'essay').length;
  const pisaTotalCount = activePackage.items.filter((i) => i.isPisa).length;

  const expandedCards = useMemo(
    () => expandItemsForQuestionCards(activePackage.items),
    [activePackage.items]
  );
  const cardMcqCount = expandedCards.filter((u) => u.cardItem.format === 'mcq').length;
  const cardEssayCount = expandedCards.filter((u) => u.cardItem.format === 'essay').length;
  const cardPisaCount = expandedCards.filter((u) => u.cardItem.isPisa).length;

  return (
    <div className="space-y-5">
      {activeDocTab === 'blueprint' && (
        <style>{`@media print { @page { size: A4 landscape; margin: 0.9cm; } }`}</style>
      )}
      {/* =================================================================
          TOP WORKSPACE HEADER & CONTROLS (Hidden in Print)
         ================================================================= */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3.5">
          <div className="space-y-1.5 w-full">
            <h1 className="font-moul text-base sm:text-lg text-slate-900 dark:text-slate-50 leading-relaxed">
              ស្ទូឌីយោវិញ្ញាសាប្រឡង ប័ណ្ណសំណួរ និងគម្រោងលម្អិត
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
              ប្រឡងប្រចាំខែ • ឆមាសទី១ • ឆមាសទី២ — គ្រប់កម្រិតថ្នាក់ទី៧ ដល់ ទី១២ (វិទ្យាសាស្ត្រ &amp; សង្គម) • ភ្ជាប់តេស្ត PISA ស្វ័យប្រវត្តិ (ថ្នាក់ទី៧–១១)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                isEditMode
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{isEditMode ? 'កំពុងកែ (បិទ Edit Mode)' : 'កែលើទម្រង់ទាំង ៤'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowHeaderEditor((v) => !v);
                setShowGenerator(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>កែក្បាលវិញ្ញាសា</span>
            </button>

            <button
              type="button"
              onClick={() => setShowUploadExamModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-[#152552] to-sky-700 hover:from-[#1c326e] hover:to-sky-600 text-white text-xs font-bold transition cursor-pointer shadow-xs"
            >
              <UploadCloud className="w-3.5 h-3.5 text-amber-300" />
              <span>Upload វិញ្ញាសា (ចម្លើយ · ប័ណ្ណ · គម្រោងអូតូ)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPisaDocsModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/80 border border-amber-400/80 dark:border-amber-500/50 text-amber-950 dark:text-amber-200 text-xs font-bold transition cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>ឯកសារ &amp; គំរូ PISA (MoEYS)</span>
            </button>

            <button
              type="button"
              onClick={handleExportCurrentDocx}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Word ទំព័រនេះ (.docx)</span>
            </button>

            <button
              type="button"
              onClick={handleExportFullBundle}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              <Package className="w-3.5 h-3.5" />
              <span>ឈុតទាំង ៤ (.docx)</span>
            </button>

            <button
              type="button"
              onClick={() => void runAutoArchiveToFolders(activePackage)}
              disabled={isAutoArchiving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
              title="រក្សាទុកឯកសារ Word (.docx) ទាំង ៤ ដាច់ដោយឡែកចូលថតឯកសារតាមមុខងារ (វិញ្ញាសា · ចម្លើយ · ប័ណ្ណសំណួរ · គម្រោងលម្អិត)"
            >
              {isAutoArchiving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderCheck className="w-3.5 h-3.5" />
              )}
              <span>{isAutoArchiving ? 'កំពុងរក្សាទុក ៤ File...' : 'រក្សាទុក ៤ File ចូលថត'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-950 text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>បោះពុម្ព / PDF</span>
            </button>
          </div>
        </div>

        {/* =================================================================
            ALWAYS-VISIBLE PRE-EXAM SELECTOR (Khmer High-Contrast Royal Navy & Gold UI)
           ================================================================= */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-50 via-sky-50/60 to-amber-50/40 dark:from-[#10182f] dark:via-[#121d38] dark:to-[#171d33] border border-sky-200/90 dark:border-amber-500/30 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-200/70 dark:border-slate-700/80">
            <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-bold text-[#14234b] dark:text-amber-200">
              <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>ជ្រើសរើសកម្រិតថ្នាក់ មុខវិជ្ជា ជំពូក មេរៀន (ពិជគណិត &amp; ធរណីមាត្រ) និងចំណងជើងរង មុននឹងធ្វើវិញ្ញាសា</span>
            </div>
            <span className="text-xs font-bold text-sky-800 dark:text-sky-300 tabular-nums">
              ស្តង់ដាណែនាំ ៖ {toKhmerDigits(genTotalScore)} ពិន្ទុ · {toKhmerDigits(genDuration)} នាទី
            </span>
          </div>

          {/* ROW 1: Grade • Subject • Chapter (ជំពូក នៅក្បែរមុខវិជ្ជា) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {/* 1. Grade (Grades 7 - 12) */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800 dark:text-amber-100">
                ១. កម្រិតថ្នាក់ (ទី៧–ទី១២)
              </label>
              <select
                value={genGrade}
                onChange={(e) => {
                  const nextG = e.target.value;
                  setGenGrade(nextG);
                  resetCurriculumScope();
                  const nextTrack: ExamTrack =
                    genTrack === 'ទូទៅ' && (nextG === 'ថ្នាក់ទី១១' || nextG === 'ថ្នាក់ទី១២')
                      ? 'វិទ្យាសាស្ត្រ'
                      : genTrack;
                  setGenTrack(nextTrack);
                  setGenIncludePisa(isPisaTargetGrade(nextG));
                  const preset = getRecommendedExamPreset(nextG, genSubject, nextTrack, genExamType);
                  setGenTotalScore(preset.totalScore);
                  setGenDuration(preset.durationMinutes);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                {EXAM_GRADES.map((g) => (
                  <option key={g} value={g} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Subject (Math, Physics, Chemistry) */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800 dark:text-amber-100">
                ២. មុខវិជ្ជា
              </label>
              <select
                value={genSubject}
                onChange={(e) => {
                  const nextSub = e.target.value;
                  setGenSubject(nextSub);
                  resetCurriculumScope();
                  const preset = getRecommendedExamPreset(genGrade, nextSub, genTrack, genExamType);
                  setGenTotalScore(preset.totalScore);
                  setGenDuration(preset.durationMinutes);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                {EXAM_SUBJECTS.map((s) => (
                  <option key={s} value={s} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Track (ថ្នាក់ជំនាញ / ក្រុម — បន្ទាប់ពីមុខវិជ្ជា និងនៅលើជំពូក) */}
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
              <label className="block font-bold text-slate-800 dark:text-amber-100">
                ៣. ថ្នាក់ជំនាញ / ក្រុម
              </label>
              <select
                value={genTrack}
                onChange={(e) => {
                  const nextTrack = e.target.value as ExamTrack;
                  setGenTrack(nextTrack);
                  resetCurriculumScope();
                  const preset = getRecommendedExamPreset(genGrade, genSubject, nextTrack, genExamType);
                  setGenTotalScore(preset.totalScore);
                  setGenDuration(preset.durationMinutes);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                <option value="វិទ្យាសាស្ត្រ" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ថ្នាក់វិទ្យាសាស្ត្រ
                </option>
                <option value="វិទ្យាសាស្ត្រសង្គម" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ថ្នាក់វិទ្យាសាស្ត្រសង្គម
                </option>
                <option value="ទូទៅ" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ទូទៅ (ទី៧–១០)
                </option>
              </select>
            </div>
          </div>

          {/* ROW 2: Chapter (៤. ជំពូក — នៅក្រោមថ្នាក់ជំនាញ និងនៅលើមេរៀនពិជគណិត & ធរណីមាត្រ) */}
          <div className="space-y-1.5 text-xs">
            <label className="block font-bold text-slate-800 dark:text-amber-100">
              ៤. ជំពូក ({toKhmerDigits(allChapters.length)} ជំពូក)
            </label>
            <select
              value={genChapterFilter}
              onChange={(e) => {
                const nextCh = e.target.value;
                setGenChapterFilter(nextCh);
                setAlgChapter('all');
                setAlgLessonId('');
                setAlgSubFrom('');
                setAlgSubTo('');
                setGeoChapter('all');
                setGeoLessonId('');
                setGeoSubFrom('');
                setGeoSubTo('');
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
            >
              <option value="all" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                គ្រប់ជំពូកទាំងអស់ ({toKhmerDigits(allChapters.length)} ជំពូក)
              </option>
              {allChapters.map((ch) => (
                <option key={ch} value={ch} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  {ch}
                </option>
              ))}
            </select>
          </div>

          {/* ROW 2: Dual Lesson & Sub-topic Range Scope (ផ្នែកពិជគណិត & ផ្នែកធរណីមាត្រ + ចំណងជើងរង ពីចំណុចណាដល់ចំណុចណា) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
            {/* LEFT CARD: Algebra Lesson + Sub-topic From -> To */}
            <div className="rounded-xl bg-white/85 dark:bg-[#0c1429]/90 border border-sky-200/90 dark:border-sky-500/30 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80 dark:border-slate-700/80">
                <div className="inline-flex items-center gap-1.5 font-bold text-sky-900 dark:text-sky-300">
                  <Calculator className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>
                    {isMathSubject ? 'មេរៀនផ្នែកពិជគណិត' : 'មេរៀនទី១ (ផ្នែកទ្រឹស្តី / គោល)'}
                  </span>
                </div>
                {algLessonId && (
                  <button
                    type="button"
                    onClick={() => handleSelectAlgLesson('')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>សម្អាត</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    ជំពូក ({isMathSubject ? 'ពិជគណិត' : 'ទី១'})
                  </label>
                  <select
                    value={algChapter}
                    onChange={(e) => {
                      setAlgChapter(e.target.value);
                      setAlgLessonId('');
                      setAlgSubFrom('');
                      setAlgSubTo('');
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
                  >
                    <option value="all" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      គ្រប់ជំពូក ({toKhmerDigits(algChapters.length)})
                    </option>
                    {algChapters.map((ch) => (
                      <option key={ch} value={ch} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {isMathSubject ? 'មេរៀនផ្នែកពិជគណិត' : 'ជ្រើសមេរៀនទី១'}
                  </label>
                  <select
                    value={algLessonId}
                    onChange={(e) => handleSelectAlgLesson(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
                  >
                    <option value="" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      — ជ្រើសមេរៀន ({toKhmerDigits(algebraFilteredLessons.length)} មេរៀន) —
                    </option>
                    {algebraFilteredLessons.map((lesson) => (
                      <option
                        key={lesson.id}
                        value={lesson.id}
                        className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                      >
                        {lesson.lessonTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sub-topic Range: From -> To */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-amber-100/90">
                    ចំណងជើងរង ៖ ពីចំណុច
                  </label>
                  <select
                    value={algSubFrom}
                    disabled={algSubTopics.length === 0}
                    onChange={(e) => {
                      const nextFrom = e.target.value;
                      setAlgSubFrom(nextFrom);
                      const fromI = algSubTopics.indexOf(nextFrom);
                      const toI = algSubTopics.indexOf(algSubTo);
                      if (toI < fromI) setAlgSubTo(nextFrom);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {algSubTopics.length === 0 ? (
                      <option value="" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                        សូមជ្រើសមេរៀនជាមុនសិន
                      </option>
                    ) : (
                      algSubTopics.map((sub, idx) => (
                        <option
                          key={`${sub}-${idx}`}
                          value={sub}
                          className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                        >
                          {sub}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-amber-100/90">
                    ដល់ចំណុច
                  </label>
                  <select
                    value={algSubTo}
                    disabled={algSubTopics.length === 0}
                    onChange={(e) => {
                      const nextTo = e.target.value;
                      setAlgSubTo(nextTo);
                      const fromI = algSubTopics.indexOf(algSubFrom);
                      const toI = algSubTopics.indexOf(nextTo);
                      if (fromI > toI) setAlgSubFrom(nextTo);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {algSubTopics.length === 0 ? (
                      <option value="" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                        សូមជ្រើសមេរៀនជាមុនសិន
                      </option>
                    ) : (
                      algSubTopics.map((sub, idx) => (
                        <option
                          key={`${sub}-${idx}`}
                          value={sub}
                          className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                        >
                          {sub}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {selectedAlgLesson && algRange.included.length > 0 && (
                <div className="text-[11px] text-sky-900 dark:text-sky-200 bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-500/30 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  <span className="font-bold">វិសាលភាព ({toKhmerDigits(algRange.included.length)} ចំណុច) ៖ </span>
                  <span>ពី {algRange.from} → ដល់ {algRange.to}</span>
                </div>
              )}
            </div>

            {/* RIGHT CARD: Geometry Lesson + Sub-topic From -> To */}
            <div className="rounded-xl bg-white/85 dark:bg-[#0c1429]/90 border border-amber-300/80 dark:border-amber-500/30 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80 dark:border-slate-700/80">
                <div className="inline-flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                  <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    {isMathSubject ? 'មេរៀនផ្នែកធរណីមាត្រ' : 'មេរៀនទី២ (ផ្នែកអនុវត្ត / គណនា)'}
                  </span>
                </div>
                {geoLessonId && (
                  <button
                    type="button"
                    onClick={() => handleSelectGeoLesson('')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>សម្អាត</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    ជំពូក ({isMathSubject ? 'ធរណីមាត្រ' : 'ទី២'})
                  </label>
                  <select
                    value={geoChapter}
                    onChange={(e) => {
                      setGeoChapter(e.target.value);
                      setGeoLessonId('');
                      setGeoSubFrom('');
                      setGeoSubTo('');
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
                  >
                    <option value="all" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      គ្រប់ជំពូក ({toKhmerDigits(geoChapters.length)})
                    </option>
                    {geoChapters.map((ch) => (
                      <option key={ch} value={ch} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {isMathSubject ? 'មេរៀនផ្នែកធរណីមាត្រ' : 'ជ្រើសមេរៀនទី២'}
                  </label>
                  <select
                    value={geoLessonId}
                    onChange={(e) => handleSelectGeoLesson(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
                  >
                    <option value="" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      — ជ្រើសមេរៀន ({toKhmerDigits(geometryFilteredLessons.length)} មេរៀន) —
                    </option>
                    {geometryFilteredLessons.map((lesson) => (
                      <option
                        key={lesson.id}
                        value={lesson.id}
                        className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                      >
                        {lesson.lessonTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sub-topic Range: From -> To */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-amber-100/90">
                    ចំណងជើងរង ៖ ពីចំណុច
                  </label>
                  <select
                    value={geoSubFrom}
                    disabled={geoSubTopics.length === 0}
                    onChange={(e) => {
                      const nextFrom = e.target.value;
                      setGeoSubFrom(nextFrom);
                      const fromI = geoSubTopics.indexOf(nextFrom);
                      const toI = geoSubTopics.indexOf(geoSubTo);
                      if (toI < fromI) setGeoSubTo(nextFrom);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {geoSubTopics.length === 0 ? (
                      <option value="" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                        សូមជ្រើសមេរៀនជាមុនសិន
                      </option>
                    ) : (
                      geoSubTopics.map((sub, idx) => (
                        <option
                          key={`${sub}-${idx}`}
                          value={sub}
                          className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                        >
                          {sub}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-amber-100/90">
                    ដល់ចំណុច
                  </label>
                  <select
                    value={geoSubTo}
                    disabled={geoSubTopics.length === 0}
                    onChange={(e) => {
                      const nextTo = e.target.value;
                      setGeoSubTo(nextTo);
                      const fromI = geoSubTopics.indexOf(geoSubFrom);
                      const toI = geoSubTopics.indexOf(nextTo);
                      if (fromI > toI) setGeoSubFrom(nextTo);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-2.5 py-2 text-xs font-semibold transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {geoSubTopics.length === 0 ? (
                      <option value="" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                        សូមជ្រើសមេរៀនជាមុនសិន
                      </option>
                    ) : (
                      geoSubTopics.map((sub, idx) => (
                        <option
                          key={`${sub}-${idx}`}
                          value={sub}
                          className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                        >
                          {sub}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {selectedGeoLesson && geoRange.included.length > 0 && (
                <div className="text-[11px] text-amber-950 dark:text-amber-200 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-500/30 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  <span className="font-bold">វិសាលភាព ({toKhmerDigits(geoRange.included.length)} ចំណុច) ៖ </span>
                  <span>ពី {geoRange.from} → ដល់ {geoRange.to}</span>
                </div>
              )}
            </div>
          </div>

          {/* ROW 4: Exam Type • Month/Session • Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* 5. Exam Type */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800 dark:text-amber-100">
                ៥. ប្រភេទប្រឡង
              </label>
              <select
                value={genExamType}
                onChange={(e) => {
                  const nextType = e.target.value as ExamType;
                  setGenExamType(nextType);
                  const preset = getRecommendedExamPreset(genGrade, genSubject, genTrack, nextType);
                  setGenTotalScore(preset.totalScore);
                  setGenDuration(preset.durationMinutes);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                <option value="monthly" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ប្រឡងប្រចាំខែ
                </option>
                <option value="semester1" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ប្រឡងឆមាសលើកទី១
                </option>
                <option value="semester2" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ប្រឡងឆមាសលើកទី២
                </option>
                <option value="promotion" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ប្រឡងឡើងថ្នាក់
                </option>
              </select>
            </div>

            {/* 6. Month or Session Date */}
            {genExamType === 'monthly' ? (
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ៦. ប្រចាំខែ
                </label>
                <select
                  value={genMonth}
                  onChange={(e) => setGenMonth(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
                >
                  {KHMER_MONTHS.map((mo) => (
                    <option key={mo} value={mo} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      ខែ{mo}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ៦. សម័យប្រឡង
                </label>
                <input
                  type="text"
                  value={genSessionDate}
                  onChange={(e) => setGenSessionDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
                />
              </div>
            )}

            {/* 7. Question Difficulty Level (ងាយ • មធ្យម • លំបាក) */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800 dark:text-amber-100">
                ៧. កម្រិតសំណួរ (ងាយ · មធ្យម · លំបាក)
              </label>
              <select
                value={genDifficulty}
                onChange={(e) =>
                  setGenDifficulty(
                    e.target.value as 'standard' | 'easy' | 'medium' | 'hard' | 'advanced'
                  )
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2.5 text-xs font-semibold shadow-2xs transition-colors hover:border-amber-500 dark:hover:border-amber-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                <option value="standard" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ចម្រុះតាមស្តង់ដា MoEYS (ងាយ ៣០% · មធ្យម ៥០% · លំបាក ២០%)
                </option>
                <option value="easy" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  កម្រិត ងាយ (មូលដ្ឋាន)
                </option>
                <option value="medium" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  កម្រិត មធ្យម (អនុវត្តស្តង់ដា)
                </option>
                <option value="hard" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  កម្រិត លំបាក (វិភាគស៊ីជម្រៅ)
                </option>
                <option value="advanced" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ស៊ីជម្រៅ / NGS (ងាយ ២០% · មធ្យម ៤៥% · លំបាក ៣៥%)
                </option>
              </select>
            </div>
          </div>

          {/* Quick Difficulty Segmented Bar (One-Click Khmer Selection) */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
              ជ្រើសកម្រិតសំណួររហ័ស ៖
            </span>
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white/80 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: 'easy', label: 'ងាយ', activeClass: 'bg-emerald-600 text-white shadow-xs' },
                  { id: 'medium', label: 'មធ្យម', activeClass: 'bg-sky-600 text-white shadow-xs' },
                  { id: 'hard', label: 'លំបាក', activeClass: 'bg-rose-600 text-white shadow-xs' },
                  { id: 'standard', label: 'ចម្រុះ (MoEYS)', activeClass: 'bg-amber-600 text-white shadow-xs' },
                ] as const
              ).map((opt) => {
                const isActive = genDifficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGenDifficulty(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? opt.activeClass
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* PISA Test Auto-Link Bar (Mandatory/Auto-Enabled for Grades 7–11 Science & Social) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300/90 dark:border-amber-500/40 px-3.5 py-2.5 text-xs">
            <label className="inline-flex items-center gap-2 font-bold text-amber-950 dark:text-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={genIncludePisa}
                onChange={(e) => setGenIncludePisa(e.target.checked)}
                className="accent-amber-600 w-4 h-4 cursor-pointer"
              />
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                ភ្ជាប់តេស្ត PISA ចូលវិញ្ញាសា ({isPisaTargetGrade(genGrade) ? 'ភ្ជាប់ស្វ័យប្រវត្តិសម្រាប់ថ្នាក់ទី៧–១១ វិទ្យាសាស្ត្រ & សង្គម' : 'ស្រេចចិត្តសម្រាប់ថ្នាក់ទី១២'})
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {genIncludePisa && (
                <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <span>ចំនួនសំណួរ PISA ៖</span>
                  <select
                    value={genPisaCount}
                    onChange={(e) => setGenPisaCount(Number(e.target.value))}
                    className="rounded-lg border border-amber-400 dark:border-amber-500/70 bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-100 px-3 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer"
                  >
                    <option value={1} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      ១ សំណួរ
                    </option>
                    <option value={2} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      ២ សំណួរ
                    </option>
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowPisaDocsModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#152552] dark:bg-amber-500 hover:opacity-90 text-white dark:text-slate-950 text-xs font-bold transition cursor-pointer whitespace-nowrap shadow-2xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>បើកឯកសារ PDF &amp; គំរូ PISA (៣ ក្បាល)</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleGenerateExamAI}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer shadow-xs disabled:opacity-60 whitespace-nowrap"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>
                {isGenerating
                  ? 'កំពុងបង្កើតទាំង ៤ ទម្រង់...'
                  : `បង្កើតវិញ្ញាសា ${genGrade} (${genSubject}) ដោយ AI`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowUploadExamModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#152552] to-sky-700 hover:from-[#1d3473] hover:to-sky-600 text-white text-xs font-bold transition cursor-pointer shadow-xs whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4 text-amber-300" />
              <span>Upload វិញ្ញាសា (បង្កើតចម្លើយ · ប័ណ្ណ · គម្រោងអូតូ)</span>
            </button>

            <button
              type="button"
              onClick={handleCreateBlankExamPackage}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-500/80 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>បង្កើតទម្រង់ទទេ (សរសេរខ្លួនឯង)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowGenerator((v) => !v);
                setShowHeaderEditor(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                showGenerator
                  ? 'bg-sky-100 dark:bg-sky-900/60 border-sky-400 text-sky-900 dark:text-sky-100'
                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:border-amber-500 dark:hover:border-amber-400'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showGenerator ? 'បិទការកំណត់លម្អិត' : 'កំណត់លម្អិត (មេរៀន · ពិន្ទុ · ចំនួនសំណួរ)'}</span>
            </button>

            <button
              type="button"
              onClick={handleApplySelectionToActive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:border-amber-500 dark:hover:border-amber-400 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>អនុវត្តលើវិញ្ញាសាបច្ចុប្បន្ន</span>
            </button>
          </div>
        </div>

        {/* Sample / Saved Exam Package Selector + Grade & Subject Filters + Live Summary Strip */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                តម្រងមុខវិជ្ជា ៖
              </span>
              {(['all', ...EXAM_SUBJECTS] as const).map((subj) => {
                const count =
                  subj === 'all'
                    ? savedPackages.length
                    : savedPackages.filter((p) => p.metadata.subject === subj).length;
                const isSelected = subjectFilter === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      setSubjectFilter(subj);
                      const nextList = savedPackages.filter((p) => {
                        const mSub = subj === 'all' || p.metadata.subject === subj;
                        const mGrade = gradeFilter === 'all' || p.metadata.grade === gradeFilter;
                        return mSub && mGrade;
                      });
                      if (nextList.length > 0 && !nextList.some((p) => p.id === activePackage.id)) {
                        setActivePackage(nextList[0]);
                        setSelectedCardId('all');
                      }
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {subj === 'all' ? 'ទាំងអស់' : subj} ({toKhmerDigits(count)})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                តម្រងថ្នាក់ ៖
              </span>
              <select
                value={gradeFilter}
                onChange={(e) => {
                  const nextG = e.target.value;
                  setGradeFilter(nextG);
                  const nextList = savedPackages.filter((p) => {
                    const mSub = subjectFilter === 'all' || p.metadata.subject === subjectFilter;
                    const mGrade = nextG === 'all' || p.metadata.grade === nextG;
                    return mSub && mGrade;
                  });
                  if (nextList.length > 0 && !nextList.some((p) => p.id === activePackage.id)) {
                    setActivePackage(nextList[0]);
                    setSelectedCardId('all');
                  }
                }}
                className="text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-1.5 font-semibold focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                <option value="all" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  គ្រប់កម្រិតថ្នាក់ (ទី៧–ទី១២)
                </option>
                {EXAM_GRADES.map((g) => (
                  <option key={g} value={g} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 min-w-0">
              <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <label htmlFor="exam-package-select" className="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
                ឈុតវិញ្ញាសាដែលមានស្រាប់ ៖
              </label>
              <select
                id="exam-package-select"
                value={activePackage.id}
                onChange={(e) => {
                  const found = savedPackages.find((p) => p.id === e.target.value);
                  if (found) {
                    setActivePackage(found);
                    setSelectedCardId('all');
                  }
                }}
                className="flex-1 min-w-0 w-full max-w-xl text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 font-semibold truncate focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 cursor-pointer"
              >
                {(filteredPackages.length > 0 ? filteredPackages : savedPackages).map((p) => (
                  <option key={p.id} value={p.id} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    {p.title} ({toKhmerDigits(p.metadata.totalScore)} ពិន្ទុ · {toKhmerDigits(p.metadata.durationMinutes)} នាទី)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
              <span>
                សំណួរ ៖ <strong className="text-slate-900 dark:text-slate-100">{toKhmerDigits(activePackage.items.length)}</strong>{' '}
                (ពហុ. {toKhmerDigits(mcqTotalCount)} · សរសេរ {toKhmerDigits(essayTotalCount)}
                {pisaTotalCount > 0 ? ` · PISA ${toKhmerDigits(pisaTotalCount)}` : ''})
              </span>
              <span>
                ពិន្ទុ ៖{' '}
                <strong
                  className={
                    totalActualPoints === activePackage.metadata.totalScore
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-600'
                  }
                >
                  {toKhmerDigits(totalActualPoints)}/{toKhmerDigits(activePackage.metadata.totalScore)}
                </strong>
              </span>
              <span>
                រយៈពេល ៖{' '}
                <strong
                  className={
                    totalActualMinutes === activePackage.metadata.durationMinutes
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-600'
                  }
                >
                  {toKhmerDigits(totalActualMinutes)}/{toKhmerDigits(activePackage.metadata.durationMinutes)} នាទី
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          COLLAPSIBLE ADVANCED EXAM OPTIONS PANEL (Hidden in Print)
         ================================================================= */}
      {showGenerator && (
        <div className="no-print bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800/80 rounded-2xl p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-sky-600" />
              <h2 className="font-moul text-sm text-slate-900 dark:text-slate-100">
                កំណត់លម្អិតសម្រាប់វិញ្ញាសា ៖ {genGrade} • {genSubject} ({genTrack})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowGenerator(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            {/* Total Score */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-amber-100">ពិន្ទុសរុប</label>
              <select
                value={genTotalScore}
                onChange={(e) => setGenTotalScore(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 font-semibold focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {[50, 75, 100, 125, 150].map((sc) => (
                  <option key={sc} value={sc} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    {toKhmerDigits(sc)} ពិន្ទុ
                  </option>
                ))}
              </select>
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-amber-100">រយៈពេលប្រឡង</label>
              <select
                value={genDuration}
                onChange={(e) => setGenDuration(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 font-semibold focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {[45, 60, 90, 120, 150].map((min) => (
                  <option key={min} value={min} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    {toKhmerDigits(min)} នាទី
                  </option>
                ))}
              </select>
            </div>

            {/* Difficulty Profile */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-amber-100">កម្រិតសំណួរ</label>
              <select
                value={genDifficulty}
                onChange={(e) =>
                  setGenDifficulty(
                    e.target.value as 'standard' | 'easy' | 'medium' | 'hard' | 'advanced'
                  )
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 font-semibold focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="standard" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ចម្រុះតាមស្តង់ដា MoEYS (ងាយ ៣០% · មធ្យម ៥០% · លំបាក ២០%)
                </option>
                <option value="easy" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  កម្រិត ងាយ (មូលដ្ឋាន)
                </option>
                <option value="medium" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  កម្រិត មធ្យម (អនុវត្តស្តង់ដា)
                </option>
                <option value="hard" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  កម្រិត លំបាក (វិភាគស៊ីជម្រៅ)
                </option>
                <option value="advanced" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                  ស៊ីជម្រៅ / NGS (ងាយ ២០% · មធ្យម ៤៥% · លំបាក ៣៥%)
                </option>
              </select>
            </div>
          </div>

          {/* MCQ & Essay Mix + Academic Year */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                ចំនួនសំណួរពហុជ្រើសរើស (MCQ) ៖ {toKhmerDigits(genMcqCount)}
              </label>
              <input
                type="range"
                min={0}
                max={8}
                value={genMcqCount}
                onChange={(e) => setGenMcqCount(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
              <div className="text-[11px] text-slate-500">ដាក់ ០ បើចង់បានទម្រង់សំណួរសរសេរសុទ្ធ (I, II, III, IV, V)</div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                ចំនួនសំណួរសរសេរ (Essay) ៖ {toKhmerDigits(genEssayCount)}
              </label>
              <input
                type="range"
                min={1}
                max={7}
                value={genEssayCount}
                onChange={(e) => setGenEssayCount(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
              <div className="text-[11px] text-slate-500">សំណួរសរសេរភ្ជាប់អត្រាកំណែលម្អិត និងពិន្ទុបន្តបន្ទាប់</div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">ឆ្នាំសិក្សា</label>
              <input
                type="text"
                value={genAcademicYear}
                onChange={(e) => setGenAcademicYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
          </div>

          {/* Curriculum Chapter/Lesson Selector */}
          {curriculumLessons.length > 0 && (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  ជ្រើសរើសមេរៀនក្នុងកម្មវិធីសិក្សាដើម្បីចេញប្រឡង (ជ្រើសបានច្រើន · ទុកទំនេរដើម្បីឱ្យ AI ជ្រើសដោយស្វ័យប្រវត្តិ)
                </label>
                {selectedLessons.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedLessons([])}
                    className="text-[11px] text-sky-600 hover:underline cursor-pointer"
                  >
                    សម្អាត ({toKhmerDigits(selectedLessons.length)})
                  </button>
                )}
              </div>
              <div className="max-h-36 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1.5 p-2.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl">
                {curriculumLessons.slice(0, 24).map((les) => {
                  const label = `${les.chapter} — ${les.lessonTitle}`;
                  const checked = selectedLessons.includes(label);
                  return (
                    <button
                      key={les.id}
                      type="button"
                      onClick={() => handleToggleLesson(label)}
                      className={`text-left px-2.5 py-1.5 rounded-lg border text-[11.5px] transition flex items-center gap-2 cursor-pointer ${
                        checked
                          ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-sky-400'
                      }`}
                    >
                      <span className="shrink-0">{checked ? '✓' : '+'}</span>
                      <span className="truncate">{les.lessonTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Instructions */}
          <div className="space-y-1 text-xs">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              ការណែនាំបន្ថែមសម្រាប់ AI (ស្រេចចិត្ត)
            </label>
            <input
              type="text"
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder={
                genSubject === 'រូបវិទ្យា'
                  ? 'ឧ. ផ្តោតលើលំហាត់ទែម៉ូឌីណាមិច ១ សំណួរ រលក-លំយោល ១ សំណួរ និងអគ្គិសនី-ម៉ាញេទិច ១ សំណួរ...'
                  : genSubject === 'គីមីវិទ្យា'
                  ? 'ឧ. ផ្តោតលើលំហាត់ស៊ីនេទិចគីមី ១ សំណួរ អាស៊ីត-បាស pH ១ សំណួរ និងគីមីសរីរាង្គ ១ សំណួរ...'
                  : 'ឧ. ផ្តោតលើលំហាត់ប្រូបាប៊ីលីតេ ១ សំណួរ ធរណីមាត្រ ១ សំណួរ និងសិក្សាអនុគមន៍ ១ សំណួរ...'
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowGenerator(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="button"
              onClick={handleGenerateExamAI}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>
                {isGenerating
                  ? 'កំពុងបង្កើតវិញ្ញាសា អត្រាកំណែ គម្រោង និងប័ណ្ណសំណួរ...'
                  : 'បង្កើតឈុតវិញ្ញាសាទាំង ៤ ដោយ AI'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================
          HEADER METADATA INLINE EDITOR (Hidden in Print)
         ================================================================= */}
      {showHeaderEditor && (
        <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <h3 className="font-moul text-sm text-slate-900 dark:text-slate-100">
              កែសម្រួលព័ត៌មានក្បាលវិញ្ញាសា និងអ្នកនិពន្ធ
            </h3>
            <button
              type="button"
              onClick={() => setShowHeaderEditor(false)}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កម្រិតថ្នាក់ (ទី៧-ទី១២)</label>
              <select
                value={activePackage.metadata.grade}
                onChange={(e) => {
                  const nextGrade = e.target.value;
                  const nextMeta = { ...activePackage.metadata, grade: nextGrade };
                  const trackTxt = nextMeta.track !== 'ទូទៅ' ? ` ${nextMeta.track}` : '';
                  updateActivePackage({
                    ...activePackage,
                    title: `${nextMeta.examTitle} — ${nextMeta.subject} ${nextGrade}${trackTxt}`,
                    metadata: nextMeta,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              >
                {EXAM_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">មុខវិជ្ជា</label>
              <select
                value={activePackage.metadata.subject}
                onChange={(e) => {
                  const nextSubject = e.target.value;
                  const nextMeta = { ...activePackage.metadata, subject: nextSubject };
                  const trackTxt = nextMeta.track !== 'ទូទៅ' ? ` ${nextMeta.track}` : '';
                  updateActivePackage({
                    ...activePackage,
                    title: `${nextMeta.examTitle} — ${nextSubject} ${nextMeta.grade}${trackTxt}`,
                    metadata: nextMeta,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              >
                {EXAM_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ថ្នាក់ជំនាញ / ក្រុម</label>
              <select
                value={activePackage.metadata.track}
                onChange={(e) => {
                  const nextTrack = e.target.value as ExamTrack;
                  const nextMeta = { ...activePackage.metadata, track: nextTrack };
                  const trackTxt = nextTrack !== 'ទូទៅ' ? ` ${nextTrack}` : '';
                  updateActivePackage({
                    ...activePackage,
                    title: `${nextMeta.examTitle} — ${nextMeta.subject} ${nextMeta.grade}${trackTxt}`,
                    metadata: nextMeta,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              >
                <option value="វិទ្យាសាស្ត្រ">ថ្នាក់វិទ្យាសាស្ត្រ</option>
                <option value="វិទ្យាសាស្ត្រសង្គម">ថ្នាក់វិទ្យាសាស្ត្រសង្គម</option>
                <option value="ទូទៅ">ទូទៅ (ទី៧-១០)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ឈ្មោះសាលារៀន</label>
              <input
                type="text"
                value={activePackage.metadata.schoolName}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, schoolName: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ចំណងជើងការប្រឡង</label>
              <input
                type="text"
                value={activePackage.metadata.examTitle}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, examTitle: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">សម័យប្រឡង</label>
              <input
                type="text"
                value={activePackage.metadata.examSessionDate}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, examSessionDate: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">ឈ្មោះអ្នកនិពន្ធ</label>
              <input
                type="text"
                value={activePackage.metadata.authorName}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, authorName: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">លេខទូរស័ព្ទអ្នកនិពន្ធ</label>
              <input
                type="text"
                value={activePackage.metadata.authorPhone}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, authorPhone: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កាលបរិច្ឆេទសុរិយគតិ</label>
              <input
                type="text"
                value={activePackage.metadata.solarDate}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, solarDate: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">កាលបរិច្ឆេទចន្ទគតិ</label>
              <input
                type="text"
                value={activePackage.metadata.lunarDate}
                onChange={(e) =>
                  updateActivePackage({
                    ...activePackage,
                    metadata: { ...activePackage.metadata, lunarDate: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          AUTO-LINKED 4-DOCUMENT TABS BAR (Hidden in Print)
         ================================================================= */}
      <div className="no-print space-y-2.5">
        {lastUploadedSummary && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-950 dark:text-emerald-200">
                  វិភាគវិញ្ញាសា Upload រួចរាល់ ៖ {lastUploadedSummary.title}
                </div>
                <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                  ស្រង់បាន {toKhmerDigits(lastUploadedSummary.questionCount)} សំណួរ (ពហុជ្រើសរើស {toKhmerDigits(lastUploadedSummary.mcqCount)} · សរសេរ {toKhmerDigits(lastUploadedSummary.essayCount)}) • សរុប {toKhmerDigits(lastUploadedSummary.totalScore)} ពិន្ទុ • {toKhmerDigits(lastUploadedSummary.durationMinutes)} នាទី — ភ្ជាប់ចម្លើយ ប័ណ្ណសំណួរ និងគម្រោងលម្អិតអូតូរួចរាល់!
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveDocTab('answer')}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                មើលចម្លើយ
              </button>
              <button
                type="button"
                onClick={() => setActiveDocTab('blueprint')}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
              >
                មើលគម្រោងលម្អិត
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDocTab('cards');
                  setSelectedCardId('all');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                មើលប័ណ្ណសំណួរ
              </button>
              {onOpenFolders && (
                <button
                  type="button"
                  onClick={() => onOpenFolders(EXAM_AUTO_FOLDER_IDS.paper)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#152552] hover:opacity-90 text-amber-200 font-bold cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>បើកថតឯកសារ (៤ File)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setLastUploadedSummary(null)}
                className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
                aria-label="បិទ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {(isAutoArchiving || (lastArchivedInfo && lastArchivedInfo.packageId === activePackage.id)) && (
          <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/35 border border-teal-300 dark:border-teal-700/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0 text-teal-900 dark:text-teal-200 font-semibold">
              {isAutoArchiving ? (
                <Loader2 className="w-4 h-4 text-teal-600 animate-spin shrink-0" />
              ) : (
                <FolderCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              )}
              <span>
                {isAutoArchiving
                  ? 'កំពុងទាញរក្សាទុកឯកសារ Word (.docx) ទាំង ៤ ដោយស្វ័យប្រវត្តិទៅតាមថតមុខងារ...'
                  : 'បានរក្សាទុក File ទាំង ៤ (.docx) ដោយស្វ័យប្រវត្តិចូលថតឯកសារតាមមុខងាររួចរាល់ ៖'}
              </span>
            </div>
            {!isAutoArchiving && onOpenFolders && (
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenFolders(EXAM_AUTO_FOLDER_IDS.paper)}
                  className="px-2.5 py-1 rounded-lg bg-[#152552] hover:opacity-90 text-white text-[11px] font-bold cursor-pointer"
                >
                  ថតវិញ្ញាសា
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFolders(EXAM_AUTO_FOLDER_IDS.answer)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  ថតចម្លើយ
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFolders(EXAM_AUTO_FOLDER_IDS.cards)}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  ថតប័ណ្ណសំណួរ
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFolders(EXAM_AUTO_FOLDER_IDS.blueprint)}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  ថតគម្រោងលម្អិត
                </button>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-600 dark:text-slate-400 px-1">
          <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              ភ្ជាប់ស្វ័យប្រវត្តិទាំង ៤ ឯកសារ ៖ វិញ្ញាសា (A4 បញ្ឈរ) ↔ ចម្លើយ (A4 បញ្ឈរ) ↔ គម្រោងលម្អិត (A4 ផ្តេក) ↔ ប័ណ្ណសំណួរ (A4 បញ្ឈរ)
            </span>
          </div>
          {isEditMode && (
            <span className="text-amber-700 dark:text-amber-400 font-semibold">
              កំពុងបើកមុខងារកែលើទម្រង់ទាំង ៤ — រាល់ការកែនឹងរក្សាទុក និងភ្ជាប់ស្វ័យប្រវត្តិ
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex flex-wrap p-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs gap-1">
            {[
              { id: 'paper' as DocTab, label: '១. វិញ្ញាសា (A4 បញ្ឈរ)', icon: FileText },
              { id: 'answer' as DocTab, label: '២. ចម្លើយ (A4 បញ្ឈរ)', icon: CheckCircle2 },
              { id: 'blueprint' as DocTab, label: '៣. គម្រោងលម្អិត (A4 ផ្តេក)', icon: Table2 },
              {
                id: 'cards' as DocTab,
                label: `៤. ប័ណ្ណសំណួរ (${toKhmerDigits(activePackage.items.length)} · A4 បញ្ឈរ)`,
                icon: ClipboardList,
              },
              { id: 'all' as DocTab, label: 'ឈុតទាំង ៤ រួមគ្នា', icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeDocTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveDocTab(tab.id);
                    if (tab.id === 'cards') setSelectedCardId('all');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Context Action for Active Tab */}
          <div className="flex items-center gap-2">
            {activeDocTab === 'cards' && (
              <>
                <select
                  value={cardFormatFilter}
                  onChange={(e) => {
                    setCardFormatFilter(e.target.value as 'all' | 'mcq' | 'essay' | 'pisa');
                    setSelectedCardId('all');
                  }}
                  className="text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 font-semibold focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="all" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    គ្រប់ទម្រង់ ({toKhmerDigits(expandedCards.length)})
                  </option>
                  <option value="mcq" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    ពហុជ្រើសរើស ({toKhmerDigits(cardMcqCount)})
                  </option>
                  <option value="essay" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    សរសេរ ({toKhmerDigits(cardEssayCount)})
                  </option>
                  <option value="pisa" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    តេស្ត PISA ({toKhmerDigits(cardPisaCount)})
                  </option>
                </select>

                <select
                  value={selectedCardId}
                  onChange={(e) => setSelectedCardId(e.target.value)}
                  className="text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 font-semibold max-w-[220px] focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="all" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                    បង្ហាញប័ណ្ណទាំងអស់ ({toKhmerDigits(expandedCards.length)})
                  </option>
                  {expandedCards.map((unit) => (
                    <option key={unit.cardId} value={unit.cardId} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50">
                      {unit.cardItem.orderLabel} ({unit.cardItem.code}){unit.cardItem.isPisa ? ' [PISA]' : ''}
                    </option>
                  ))}
                </select>
              </>
            )}

            <button
              type="button"
              onClick={handleAddPisaItem}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-900 dark:text-amber-300 transition cursor-pointer"
              title="ភ្ជាប់សំណួរតេស្ត PISA តាមថ្នាក់ និងមុខវិជ្ជាបច្ចុប្បន្នចូលទាំង ៤ ឯកសារ"
            >
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>+ បន្ថែមតេស្ត PISA</span>
            </button>

            <button
              type="button"
              onClick={handleAddBlankItem}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-sky-600" />
              <span>បន្ថែមសំណួរ</span>
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
          ACTIVE OFFICIAL DOCUMENT SHEET VIEWPORT
         ================================================================= */}
      <div className="space-y-8">
        {(activeDocTab === 'paper' || activeDocTab === 'all') && (
          <div className={activeDocTab === 'all' ? 'break-after-page' : ''}>
            <ExamPaperSheet
              pkg={activePackage}
              isEditMode={isEditMode}
              onEditItem={handleOpenItemEditor}
              onDeleteItem={handleDeleteItem}
              onEditHeader={() => {
                setShowHeaderEditor(true);
                setShowGenerator(false);
              }}
              onJumpTo={handleJumpTo}
            />
          </div>
        )}

        {(activeDocTab === 'answer' || activeDocTab === 'all') && (
          <div className={activeDocTab === 'all' ? 'break-after-page' : ''}>
            <AnswerKeySheet
              pkg={activePackage}
              isEditMode={isEditMode}
              onEditItem={handleOpenItemEditor}
              onEditHeader={() => {
                setShowHeaderEditor(true);
                setShowGenerator(false);
              }}
              onJumpTo={handleJumpTo}
              onVerifyItem={handleVerifyExamItem}
              verifyingItemId={verifyingItemId}
              onVerifyAllItems={handleVerifyAllExamItems}
              isVerifyingAll={isVerifyingAll}
            />
          </div>
        )}

        {(activeDocTab === 'blueprint' || activeDocTab === 'all') && (
          <div className={activeDocTab === 'all' ? 'break-after-page' : ''}>
            <BlueprintTableSheet
              pkg={activePackage}
              isEditMode={isEditMode}
              onEditItem={handleOpenItemEditor}
              onDeleteItem={handleDeleteItem}
              onQuickUpdateItem={handleQuickUpdateItem}
              onJumpTo={handleJumpTo}
            />
          </div>
        )}

        {(activeDocTab === 'cards' || activeDocTab === 'all') && (
          <QuestionCardsSheet
            pkg={activePackage}
            filterFormat={activeDocTab === 'all' ? 'all' : cardFormatFilter}
            selectedCardId={activeDocTab === 'all' ? 'all' : selectedCardId}
            isEditMode={isEditMode}
            onEditItem={handleOpenItemEditor}
            onDeleteItem={handleDeleteItem}
            onQuickUpdateItem={handleQuickUpdateItem}
            onJumpTo={handleJumpTo}
          />
        )}
      </div>

      {/* =================================================================
          SYNCHRONIZED 4-TAB QUESTION ITEM EDITOR MODAL
         ================================================================= */}
      {editingItem && (
        <QuestionItemEditorModal
          item={editingItem}
          initialTab={editingFocusTab}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveEditedItem}
        />
      )}

      {/* =================================================================
          OFFICIAL MOEYS PISA DOCUMENTS, SAMPLE ITEMS & FRAMEWORK MODAL
         ================================================================= */}
      {showPisaDocsModal && (
        <PisaDocumentsModal
          isOpen={showPisaDocsModal}
          onClose={() => setShowPisaDocsModal(false)}
          defaultSubject={genSubject}
          onInsertSampleItem={handleInsertOfficialPisaItem}
        />
      )}

      {/* =================================================================
          UPLOAD EXISTING EXAM PAPER -> AUTO ANSWER KEY, CARDS & BLUEPRINT
         ================================================================= */}
      {showUploadExamModal && (
        <UploadExamModal
          isOpen={showUploadExamModal}
          onClose={() => setShowUploadExamModal(false)}
          defaults={{
            grade: genGrade,
            track: genTrack,
            subject: genSubject,
            examType: genExamType,
            monthLabel: genExamType === 'monthly' ? genMonth : EXAM_TYPE_LABELS[genExamType],
            academicYear: genAcademicYear,
            examSessionDate: genSessionDate,
            schoolName: teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
            authorName: teacherInfo.teacherName || 'សៀក ម៉ៅ',
            authorPhone: teacherInfo.phoneNumber || '096 86 24 009',
            totalScore: genTotalScore,
            durationMinutes: genDuration,
          }}
          onExamParsed={handleUploadedExamReady}
        />
      )}
    </div>
  );
}

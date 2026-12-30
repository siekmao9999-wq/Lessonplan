'use client';

import React, { useState, useMemo } from 'react';
import {
  Wand2,
  Sparkles,
  BookOpen,
  Calculator,
  Zap,
  FlaskConical,
  Microscope,
  Globe,
  Map,
  Landmark,
  Scale,
  Languages,
  Laptop,
  Home,
  Leaf,
  Users,
  School,
  GraduationCap,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Calendar,
  Clock,
  Award,
  ListChecks,
  FileText,
  Table2,
  Lightbulb,
  Download,
  FolderArchive,
  Printer,
  Plus,
  X,
  Loader2,
  History,
  Trash2,
  ExternalLink,
  RotateCcw,
  Layers,
  Target,
  ShieldCheck,
  AlertCircle,
  BookMarked,
  FileCheck2,
  Package,
  PenLine,
  CircleDot,
  Shapes,
  CheckSquare,
  MinusSquare,
  Square,
  Sigma,
  Scissors,
  BadgeCheck,
  FileEdit,
  UploadCloud,
  Search,
} from 'lucide-react';
import {
  ExamPackage,
  ExamTrack,
  ExamType,
  EXAM_TYPE_LABELS,
  KHMER_MONTHS,
  toKhmerDigits,
  isPisaTargetGrade,
} from '@/types/exam';
import {
  EducationLevelId,
  SubjectIconId,
  SKILL_LEVELS,
  SKILL_SUBJECTS,
  EXAM_SKILL_TEMPLATES,
  OFFICIAL_MODEL_BLUEPRINTS,
  SKILL_DIFFICULTY_PROFILES,
  getSubjectsForLevel,
  getLevelForGrade,
  buildLocalSkillExamPackage,
  isGeometryCurriculumLesson,
  partitionCurriculumByTerm,
  type ExamTermTab,
  type ExamSkillPresetTemplate,
  type OfficialModelBlueprint,
} from '@/lib/exam-skill-catalog';
import {
  getLessonsForGradeAndSubject,
  getDetailedSubTopicsForLesson,
} from '@/lib/curriculum';
import { MathText } from '@/components/MathText';
import {
  exportExamPaperDocx,
  exportAnswerKeyDocx,
  exportBlueprintDocx,
  exportFullExamBundleDocx,
} from '@/lib/export-exam-docx';
import { autoArchiveExamPackageToFolders } from '@/lib/workspace-folders';
import {
  buildOfficialNgsSections,
  shouldUseFourColMcq,
  isFormulaSubItemGrid,
  shouldUseTwoColProseSubs,
  formatNgsSubDisplay,
  resolveMcqOptions,
} from '@/lib/exam-mcq-helper';

import { ExistingExamEditor } from '@/components/exam/ExistingExamEditor';
import UploadExamModal from '@/components/exam/UploadExamModal';

const HISTORY_STORAGE_KEY = 'krouplan_exam_skill_history';
const SAVED_EXAM_PACKAGES_KEY = 'krouplan_saved_exam_packages_v1';
const MAX_HISTORY_ITEMS = 15;

function createSkillHistoryId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

type DifficultyProfileId = 'standard' | 'easy' | 'medium' | 'hard' | 'advanced';
type PreviewTabId = 'paper' | 'edit' | 'answer' | 'blueprint' | 'guide';

interface StoredSkillHistoryEntry {
  id: string;
  savedAt: string;
  sourceMode: 'ai' | 'template';
  modelUsed?: string;
  pkg: ExamPackage;
}

export interface ExamSkillStudioViewProps {
  teacherInfo?: {
    teacherName?: string;
    schoolName?: string;
    phoneNumber?: string;
  };
  defaultGrade?: string;
  defaultSubject?: string;
  onOpenFolders?: (folderId?: string) => void;
  onOpenExamStudio?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

function renderSubjectIcon(icon: SubjectIconId, className = 'w-5 h-5') {
  switch (icon) {
    case 'calculator':
      return <Calculator className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'microscope':
      return <Microscope className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'map':
      return <Map className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'scale':
      return <Scale className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'leaf':
      return <Leaf className={className} />;
    case 'users':
    default:
      return <Users className={className} />;
  }
}

function renderLevelIcon(levelId: EducationLevelId, className = 'w-5 h-5') {
  switch (levelId) {
    case 'primary':
      return <Leaf className={className} />;
    case 'lower_secondary':
      return <School className={className} />;
    case 'upper_secondary':
    default:
      return <GraduationCap className={className} />;
  }
}

export function ExamSkillStudioView({
  teacherInfo,
  defaultGrade,
  defaultSubject,
  onOpenFolders,
  onOpenExamStudio,
  onNotify,
}: ExamSkillStudioViewProps) {
  const initialGrade =
    defaultGrade && SKILL_LEVELS.some((l) => l.grades.includes(defaultGrade))
      ? defaultGrade
      : 'ថ្នាក់ទី៩';
  const initialLevel = getLevelForGrade(initialGrade);
  const initialSubjects = getSubjectsForLevel(initialLevel);
  const matchedInitialSubject =
    initialSubjects.find((s) => defaultSubject && defaultSubject.includes(s.name)) ||
    initialSubjects[0];

  // Wizard Step State
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Level, Grade, Track, Subject
  const [levelId, setLevelId] = useState<EducationLevelId>(initialLevel);
  const [grade, setGrade] = useState<string>(initialGrade);
  const [track, setTrack] = useState<ExamTrack>(
    initialGrade === 'ថ្នាក់ទី១១' || initialGrade === 'ថ្នាក់ទី១២'
      ? 'វិទ្យាសាស្ត្រ'
      : 'ទូទៅ'
  );
  const [subjectId, setSubjectId] = useState<string>(matchedInitialSubject.id);

  // Step 2: Template & Exam Settings
  const [selectedModelBlueprintId, setSelectedModelBlueprintId] = useState<string | null>(null);
  const [modelFilter, setModelFilter] = useState<
    'all' | 'primary_lower' | 'grade11' | 'grade12_social'
  >('all');
  const [activeTemplateId, setActiveTemplateId] = useState<string>('semester-standard');
  const [examType, setExamType] = useState<ExamType>('semester1');
  const [monthLabel, setMonthLabel] = useState<string>('មីនា');
  const [academicYear, setAcademicYear] = useState<string>('២០២៥-២០២៦');
  const [examSessionDate, setExamSessionDate] = useState<string>('ថ្ងៃទី ... ខែ ... ឆ្នាំ២០២៦');
  const [schoolName, setSchoolName] = useState<string>(
    teacherInfo?.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់'
  );
  const [authorName, setAuthorName] = useState<string>(
    teacherInfo?.teacherName || 'គ្រូបង្រៀន'
  );
  const [authorPhone, setAuthorPhone] = useState<string>(teacherInfo?.phoneNumber || '');
  const [totalScore, setTotalScore] = useState<number>(
    SKILL_LEVELS.find((l) => l.id === initialLevel)?.defaultScore || 75
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(
    SKILL_LEVELS.find((l) => l.id === initialLevel)?.defaultDuration || 90
  );
  const [fillBlankCount, setFillBlankCount] = useState<number>(2);
  const [mcqCount, setMcqCount] = useState<number>(4);
  const [essayCount, setEssayCount] = useState<number>(3);
  const [difficultyProfile, setDifficultyProfile] =
    useState<DifficultyProfileId>('standard');
  const [includePisa, setIncludePisa] = useState<boolean>(false);
  const [pisaCount, setPisaCount] = useState<number>(2);

  // Multi-select Curriculum Scope separated by Semester 1 / Semester 2 / Year-End
  const [scopeTermTab, setScopeTermTab] = useState<ExamTermTab>('semester1');
  const [mathBranchFilter, setMathBranchFilter] = useState<'all' | 'algebra' | 'geometry'>('all');
  const [selectedLessonScope, setSelectedLessonScope] = useState<Record<string, string[]>>({});
  const [expandedLessonIds, setExpandedLessonIds] = useState<Record<string, boolean>>({});
  const [customChapters, setCustomChapters] = useState<string[]>([]);
  const [newChapterInput, setNewChapterInput] = useState<string>('');
  const [customInstructions, setCustomInstructions] = useState<string>('');

  // Generation & Preview State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const [isArchiving, setIsArchiving] = useState<boolean>(false);
  const [generatedPkg, setGeneratedPkg] = useState<ExamPackage | null>(null);
  const [generatedSource, setGeneratedSource] = useState<'ai' | 'template' | null>(null);
  const [generatedModel, setGeneratedModel] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTabId>('paper');
  const [generationError, setGenerationError] = useState<string | null>(null);

  // History State (localStorage)
  const [history, setHistory] = useState<StoredSkillHistoryEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, MAX_HISTORY_ITEMS);
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showExistingManager, setShowExistingManager] = useState<boolean>(false);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [existingSearch, setExistingSearch] = useState<string>('');
  const [existingSourceFilter, setExistingSourceFilter] = useState<'all' | 'skill' | 'studio'>('all');
  const [studioPackages, setStudioPackages] = useState<ExamPackage[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(SAVED_EXAM_PACKAGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });
  const previewSectionRef = React.useRef<HTMLElement>(null);

  const refreshStudioPackages = () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(SAVED_EXAM_PACKAGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setStudioPackages(parsed);
          return;
        }
      }
      setStudioPackages([]);
    } catch {
      setStudioPackages([]);
    }
  };

  const persistHistory = (entries: StoredSkillHistoryEntry[]) => {
    setHistory(entries);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
      );
    } catch {
      // ignore quota errors
    }
  };

  const currentLevel = useMemo(
    () => SKILL_LEVELS.find((l) => l.id === levelId) || SKILL_LEVELS[1],
    [levelId]
  );

  const availableSubjects = useMemo(() => getSubjectsForLevel(levelId), [levelId]);

  const currentSubject = useMemo(
    () =>
      availableSubjects.find((s) => s.id === subjectId) ||
      SKILL_SUBJECTS.find((s) => s.id === subjectId) ||
      availableSubjects[0],
    [availableSubjects, subjectId]
  );

  const activeDifficulty = SKILL_DIFFICULTY_PROFILES[difficultyProfile];
  const supportsTrack = grade === 'ថ្នាក់ទី១១' || grade === 'ថ្នាក់ទី១២';
  const pisaEligible = isPisaTargetGrade(grade);
  const isMathSubject = currentSubject.name.includes('គណិត');

  // Official MoEYS Curriculum lessons for the active Grade / Track / Subject
  const curriculumLessons = useMemo(() => {
    const trackAwareSubject =
      isMathSubject && supportsTrack ? `${currentSubject.name} (${track})` : currentSubject.name;
    return getLessonsForGradeAndSubject(grade, trackAwareSubject);
  }, [grade, track, supportsTrack, currentSubject.name, isMathSubject]);

  // Partition lessons cleanly into Semester 1, Semester 2, and Year-End (both semesters)
  // For Math, splits Algebra & Geometry in parallel so BOTH appear in Semester 1 & Semester 2 per MoEYS syllabus
  const termPartition = useMemo(
    () => partitionCurriculumByTerm(curriculumLessons, isMathSubject),
    [curriculumLessons, isMathSubject]
  );

  const lessonById = useMemo(() => {
    const map: Record<string, (typeof curriculumLessons)[number]> = {};
    curriculumLessons.forEach((l) => {
      map[l.id] = l;
    });
    return map;
  }, [curriculumLessons]);

  const lessonSubTopicsMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    curriculumLessons.forEach((lesson) => {
      map[lesson.id] = getDetailedSubTopicsForLesson(
        lesson,
        lesson.lessonTitle,
        grade,
        currentSubject.name
      );
    });
    return map;
  }, [curriculumLessons, grade, currentSubject.name]);

  const hasMathBothBranches = useMemo(() => {
    if (!isMathSubject) return false;
    let hasAlg = false;
    let hasGeo = false;
    curriculumLessons.forEach((l) => {
      if (isGeometryCurriculumLesson(l)) hasGeo = true;
      else hasAlg = true;
    });
    return hasAlg && hasGeo;
  }, [curriculumLessons, isMathSubject]);

  const activeTermGroups = useMemo(() => {
    if (scopeTermTab === 'semester1') return termPartition.semester1;
    if (scopeTermTab === 'semester2') return termPartition.semester2;
    return termPartition.yearEnd;
  }, [scopeTermTab, termPartition]);

  const visibleChapterGroups = useMemo(() => {
    if (!isMathSubject || mathBranchFilter === 'all' || !hasMathBothBranches) {
      return activeTermGroups;
    }
    return activeTermGroups
      .map((grp) => ({
        ...grp,
        lessons: grp.lessons.filter((lesson) =>
          mathBranchFilter === 'geometry'
            ? isGeometryCurriculumLesson(lesson)
            : !isGeometryCurriculumLesson(lesson)
        ),
      }))
      .filter((grp) => grp.lessons.length > 0);
  }, [activeTermGroups, isMathSubject, mathBranchFilter, hasMathBothBranches]);

  const termStats = useMemo(() => {
    const countForGroups = (groups: typeof termPartition.semester1) => {
      const seenIds = new Set<string>();
      let lessonCount = 0;
      let algCount = 0;
      let geoCount = 0;
      let algSelected = 0;
      let geoSelected = 0;
      let selectedLessons = 0;
      let selectedSubTopics = 0;
      groups.forEach((grp) => {
        grp.lessons.forEach((l) => {
          if (seenIds.has(l.id)) return;
          seenIds.add(l.id);
          lessonCount += 1;
          const isGeo = isMathSubject && isGeometryCurriculumLesson(l);
          if (isGeo) geoCount += 1;
          else algCount += 1;
          const picked = selectedLessonScope[l.id] || [];
          if (picked.length > 0) {
            selectedLessons += 1;
            selectedSubTopics += picked.length;
            if (isGeo) geoSelected += 1;
            else algSelected += 1;
          }
        });
      });
      return {
        chapterCount: groups.length,
        lessonCount,
        algCount,
        geoCount,
        algSelected,
        geoSelected,
        selectedLessons,
        selectedSubTopics,
      };
    };
    return {
      semester1: countForGroups(termPartition.semester1),
      semester2: countForGroups(termPartition.semester2),
      year_end: countForGroups(termPartition.yearEnd),
    };
  }, [termPartition, selectedLessonScope, isMathSubject]);

  const activeTermStats =
    scopeTermTab === 'semester1'
      ? termStats.semester1
      : scopeTermTab === 'semester2'
      ? termStats.semester2
      : termStats.year_end;

  const visibleTermLessonIds = useMemo(() => {
    const ids: string[] = [];
    const seen = new Set<string>();
    visibleChapterGroups.forEach((grp) => {
      grp.lessons.forEach((l) => {
        if (!seen.has(l.id)) {
          seen.add(l.id);
          ids.push(l.id);
        }
      });
    });
    return ids;
  }, [visibleChapterGroups]);

  // Unified scope array sent to API & previewed as compact per-lesson chips
  const selectedScopeEntries = useMemo(() => {
    const entries: {
      key: string;
      label: string;
      shortLabel: string;
      termTag?: string;
      subCount?: number;
      kind: 'algebra' | 'geometry' | 'lesson' | 'custom';
      onRemove: () => void;
    }[] = [];

    Object.entries(selectedLessonScope).forEach(([lessonId, pickedSubs]) => {
      if (!pickedSubs || pickedSubs.length === 0) return;
      const lesson = lessonById[lessonId];
      if (!lesson) return;
      const sem = termPartition.lessonSemesterMap[lessonId] || 1;
      const termTag = sem === 1 ? 'ឆមាសទី១' : 'ឆមាសទី២';
      const isGeo = isMathSubject && isGeometryCurriculumLesson(lesson);
      const branchLabel = isMathSubject ? (isGeo ? 'ធរណីមាត្រ' : 'ពីជគណិត') : '';
      const allSubs = lessonSubTopicsMap[lessonId] || [];
      const isFullLesson = allSubs.length > 0 && pickedSubs.length >= allSubs.length;

      const chapterPart = lesson.chapter ? `${lesson.chapter} • ` : '';
      const branchPart = branchLabel ? `${branchLabel} — ` : '';
      const subDetail =
        pickedSubs.length > 0 ? ` (ចំណងជើងរង៖ ${pickedSubs.join(' / ')})` : '';
      const label = `[${termTag}] ${branchPart}${chapterPart}${lesson.lessonTitle}${subDetail}`;
      const shortLabel = isFullLesson
        ? `${lesson.lessonTitle}`
        : `${lesson.lessonTitle} (${toKhmerDigits(pickedSubs.length)}/${toKhmerDigits(allSubs.length || pickedSubs.length)})`;

      entries.push({
        key: `lesson:${lessonId}`,
        label,
        shortLabel,
        termTag,
        subCount: pickedSubs.length,
        kind: isMathSubject ? (isGeo ? 'geometry' : 'algebra') : 'lesson',
        onRemove: () =>
          setSelectedLessonScope((prev) => {
            const next = { ...prev };
            delete next[lessonId];
            return next;
          }),
      });
    });

    customChapters.forEach((c) => {
      entries.push({
        key: `custom:${c}`,
        label: c,
        shortLabel: c,
        kind: 'custom',
        onRemove: () => setCustomChapters((prev) => prev.filter((item) => item !== c)),
      });
    });

    return entries;
  }, [
    selectedLessonScope,
    lessonById,
    lessonSubTopicsMap,
    termPartition.lessonSemesterMap,
    isMathSubject,
    customChapters,
  ]);

  const totalSelectedSubTopicsCount = useMemo(() => {
    const lessonSubs = Object.values(selectedLessonScope).reduce(
      (sum, arr) => sum + (arr?.length || 0),
      0
    );
    return lessonSubs + customChapters.length;
  }, [selectedLessonScope, customChapters]);

  const resolvedChapters = useMemo(() => {
    if (selectedScopeEntries.length > 0) {
      return selectedScopeEntries.map((e) => e.label);
    }
    return currentSubject.defaultChapters;
  }, [selectedScopeEntries, currentSubject.defaultChapters]);

  const resetLessonSelections = () => {
    setSelectedLessonScope({});
    setExpandedLessonIds({});
    setMathBranchFilter('all');
    setCustomChapters([]);
  };

  const syncTermTabWithExamType = (nextType: ExamType) => {
    if (nextType === 'semester1') setScopeTermTab('semester1');
    else if (nextType === 'semester2') setScopeTermTab('semester2');
    else if (nextType === 'promotion') setScopeTermTab('year_end');
  };

  const handleSelectLevel = (newLevel: EducationLevelId) => {
    setLevelId(newLevel);
    const lvlCfg = SKILL_LEVELS.find((l) => l.id === newLevel)!;
    setGrade(lvlCfg.defaultGrade);
    setTotalScore(lvlCfg.defaultScore);
    setDurationMinutes(lvlCfg.defaultDuration);
    if (lvlCfg.defaultGrade === 'ថ្នាក់ទី១១' || lvlCfg.defaultGrade === 'ថ្នាក់ទី១២') {
      setTrack((prev) => (prev === 'ទូទៅ' ? 'វិទ្យាសាស្ត្រ' : prev));
    } else {
      setTrack('ទូទៅ');
    }
    if (!isPisaTargetGrade(lvlCfg.defaultGrade)) {
      setIncludePisa(false);
    }
    const nextSubjects = getSubjectsForLevel(newLevel);
    if (!nextSubjects.some((s) => s.id === subjectId)) {
      setSubjectId(nextSubjects[0].id);
    }
    resetLessonSelections();
  };

  const handleSelectGrade = (newGrade: string) => {
    setGrade(newGrade);
    const nextLevel = getLevelForGrade(newGrade);
    if (nextLevel !== levelId) {
      setLevelId(nextLevel);
    }
    if (newGrade === 'ថ្នាក់ទី១១' || newGrade === 'ថ្នាក់ទី១២') {
      setTrack((prev) => (prev === 'ទូទៅ' ? 'វិទ្យាសាស្ត្រ' : prev));
    } else {
      setTrack('ទូទៅ');
    }
    if (!isPisaTargetGrade(newGrade)) {
      setIncludePisa(false);
    }
    resetLessonSelections();
  };

  const handleSelectTrack = (newTrack: ExamTrack) => {
    setTrack(newTrack);
    resetLessonSelections();
  };

  const handleSelectSubject = (newSubjId: string) => {
    setSubjectId(newSubjId);
    resetLessonSelections();
  };

  const activeModelBlueprint = useMemo(
    () =>
      OFFICIAL_MODEL_BLUEPRINTS.find((m) => m.id === selectedModelBlueprintId) || null,
    [selectedModelBlueprintId]
  );

  const filteredModelBlueprints = useMemo(() => {
    if (modelFilter === 'all') return OFFICIAL_MODEL_BLUEPRINTS;
    if (modelFilter === 'primary_lower') {
      return OFFICIAL_MODEL_BLUEPRINTS.filter(
        (m) =>
          m.id === 'primary-g4-math-homework' ||
          m.id === 'ngs-g6-g7-placement' ||
          m.id === 'ngs-skun-g7-sem2'
      );
    }
    if (modelFilter === 'grade11') {
      return OFFICIAL_MODEL_BLUEPRINTS.filter((m) => m.grade === 'ថ្នាក់ទី១១');
    }
    return OFFICIAL_MODEL_BLUEPRINTS.filter(
      (m) => m.grade === 'ថ្នាក់ទី១២' && m.track === 'វិទ្យាសាស្ត្រសង្គម'
    );
  }, [modelFilter]);

  const handleApplyOfficialModel = (model: OfficialModelBlueprint) => {
    setSelectedModelBlueprintId(model.id);
    setActiveTemplateId('');
    setLevelId(model.levelId);
    setGrade(model.grade);
    setTrack(model.track);
    setSubjectId(model.subjectId);
    setExamType(model.examType);
    syncTermTabWithExamType(model.examType);
    setTotalScore(model.totalScore);
    setDurationMinutes(model.durationMinutes);
    setFillBlankCount(model.fillBlankCount);
    setMcqCount(model.mcqCount);
    setEssayCount(model.essayCount);
    setDifficultyProfile(model.difficultyProfile);
    setIncludePisa(model.includePisa);
    setPisaCount(model.includePisa ? model.pisaCount : 0);
    setSchoolName(model.schoolLabel);
    setSelectedLessonScope({});
    setExpandedLessonIds({});
    setMathBranchFilter('all');
    setCustomChapters(model.recommendedTopics);
    setStep(2);
    onNotify?.('success', `បានអនុវត្តគំរូផ្លូវការ៖ ${model.title}`);
  };

  const handleApplyTemplate = (tpl: ExamSkillPresetTemplate) => {
    setSelectedModelBlueprintId(null);
    setActiveTemplateId(tpl.id);
    setExamType(tpl.examType);
    syncTermTabWithExamType(tpl.examType);
    setTotalScore(levelId === 'primary' ? Math.min(tpl.totalScore, 50) : tpl.totalScore);
    setDurationMinutes(
      levelId === 'primary' ? Math.min(tpl.durationMinutes, 60) : tpl.durationMinutes
    );
    setFillBlankCount(tpl.fillBlankCount ?? 0);
    setMcqCount(tpl.mcqCount);
    setEssayCount(tpl.essayCount);
    setDifficultyProfile(tpl.difficultyProfile);
    if (tpl.includePisa && pisaEligible) {
      setIncludePisa(true);
      setPisaCount(tpl.pisaCount || 2);
    } else {
      setIncludePisa(false);
    }
    onNotify?.('info', `បានជ្រើសគំរូ៖ ${tpl.title}`);
  };

  const toggleExpandLesson = (lessonId: string) => {
    setExpandedLessonIds((prev) => ({ ...prev, [lessonId]: !prev[lessonId] }));
  };

  const toggleLessonSubTopic = (lessonId: string, subTopic: string) => {
    setSelectedLessonScope((prev) => {
      const current = prev[lessonId] || [];
      const exists = current.includes(subTopic);
      const updated = exists
        ? current.filter((item) => item !== subTopic)
        : [...current, subTopic];
      const next = { ...prev };
      if (updated.length > 0) next[lessonId] = updated;
      else delete next[lessonId];
      return next;
    });
  };

  const toggleWholeLesson = (lessonId: string) => {
    const allSubs = lessonSubTopicsMap[lessonId] || [];
    setSelectedLessonScope((prev) => {
      const current = prev[lessonId] || [];
      const next = { ...prev };
      if (allSubs.length > 0 && current.length >= allSubs.length) {
        delete next[lessonId];
      } else {
        next[lessonId] = [...allSubs];
      }
      return next;
    });
  };

  const toggleChapterGroup = (lessonIds: string[]) => {
    const allFullySelected = lessonIds.every((id) => {
      const allSubs = lessonSubTopicsMap[id] || [];
      const picked = selectedLessonScope[id] || [];
      return allSubs.length > 0 && picked.length >= allSubs.length;
    });
    setSelectedLessonScope((prev) => {
      const next = { ...prev };
      lessonIds.forEach((id) => {
        if (allFullySelected) {
          delete next[id];
        } else {
          const allSubs = lessonSubTopicsMap[id] || [];
          if (allSubs.length > 0) next[id] = [...allSubs];
        }
      });
      return next;
    });
  };

  const handleSelectAllVisibleTerm = () => {
    setSelectedLessonScope((prev) => {
      const next = { ...prev };
      visibleTermLessonIds.forEach((id) => {
        const allSubs = lessonSubTopicsMap[id] || [];
        if (allSubs.length > 0) next[id] = [...allSubs];
      });
      return next;
    });
  };

  const handleClearVisibleTerm = () => {
    setSelectedLessonScope((prev) => {
      const next = { ...prev };
      visibleTermLessonIds.forEach((id) => {
        delete next[id];
      });
      return next;
    });
  };

  const toggleFormatEnabled = (kind: 'fill_blank' | 'mcq' | 'essay') => {
    if (kind === 'fill_blank') {
      if (fillBlankCount > 0 && mcqCount + essayCount === 0) return;
      setFillBlankCount((prev) => (prev > 0 ? 0 : 2));
    } else if (kind === 'mcq') {
      if (mcqCount > 0 && fillBlankCount + essayCount === 0) return;
      setMcqCount((prev) => (prev > 0 ? 0 : 4));
    } else {
      if (essayCount > 0 && fillBlankCount + mcqCount === 0) return;
      setEssayCount((prev) => (prev > 0 ? 0 : 3));
    }
  };

  const handleAddChapter = () => {
    const trimmed = newChapterInput.trim();
    if (!trimmed) return;
    if (!customChapters.includes(trimmed)) {
      setCustomChapters((prev) => [...prev, trimmed]);
    }
    setNewChapterInput('');
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGenerationError(null);

    const requestPayload = {
      grade,
      track: supportsTrack ? track : ('ទូទៅ' as ExamTrack),
      subject: currentSubject.name,
      examType,
      monthLabel,
      academicYear,
      examSessionDate,
      schoolName,
      authorName,
      authorPhone,
      totalScore,
      durationMinutes,
      fillBlankCount,
      mcqCount,
      essayCount,
      chapters: resolvedChapters,
      difficultyProfile,
      includePisa: includePisa && pisaEligible,
      pisaCount: includePisa && pisaEligible ? pisaCount : 0,
      customInstructions,
      modelBlueprintId: selectedModelBlueprintId || undefined,
    };

    try {
      const res = await fetch('/api/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data?.examPackage) {
        const pkg: ExamPackage = data.examPackage;
        setGeneratedPkg(pkg);
        setGeneratedSource('ai');
        setGeneratedModel(data.modelUsed || 'Gemini AI');
        setPreviewTab('paper');
        const nextHistory: StoredSkillHistoryEntry[] = [
          {
            id: pkg.id,
            savedAt: new Date().toLocaleString('km-KH'),
            sourceMode: 'ai' as const,
            modelUsed: data.modelUsed || 'Gemini AI',
            pkg,
          },
          ...history.filter((h) => h.id !== pkg.id),
        ].slice(0, MAX_HISTORY_ITEMS);
        persistHistory(nextHistory);
        onNotify?.('success', `បានបង្កើតវិញ្ញាសា «${currentSubject.name} ${grade}» រួចរាល់!`);
        return;
      }

      throw new Error(data?.error || 'មិនអាចភ្ជាប់ទៅសេវា AI បានទេ');
    } catch (err: unknown) {
      const fallbackMsg = err instanceof Error ? err.message : 'សេវា AI មិនអាចប្រើបានបណ្តោះអាសន្ន';
      setGenerationError(
        `${fallbackMsg} — ប្រព័ន្ធបានបង្កើតគំរូវិញ្ញាសា SKILL ស្តង់ដារជំនួសឱ្យភ្លាមៗ ដើម្បីឱ្យអ្នកអាចកែសម្រួល និងនាំចេញបាន។`
      );
      const fallbackPkg = buildLocalSkillExamPackage({
        grade,
        track: supportsTrack ? track : 'ទូទៅ',
        subject: currentSubject.name,
        examType,
        monthLabel,
        academicYear,
        schoolName,
        authorName,
        authorPhone,
        totalScore,
        durationMinutes,
        fillBlankCount,
        mcqCount,
        essayCount,
        chapters: resolvedChapters,
        includePisa: includePisa && pisaEligible,
        pisaCount: includePisa && pisaEligible ? pisaCount : 0,
        modelBlueprintId: selectedModelBlueprintId || undefined,
      });
      setGeneratedPkg(fallbackPkg);
      setGeneratedSource('template');
      setGeneratedModel('SKILL Local Template');
      setPreviewTab('paper');
      const nextHistory: StoredSkillHistoryEntry[] = [
        {
          id: fallbackPkg.id,
          savedAt: new Date().toLocaleString('km-KH'),
          sourceMode: 'template' as const,
          modelUsed: 'SKILL Local Template',
          pkg: fallbackPkg,
        },
        ...history.filter((h) => h.id !== fallbackPkg.id),
      ].slice(0, MAX_HISTORY_ITEMS);
      persistHistory(nextHistory);
      onNotify?.('info', 'បានបង្កើតគំរូវិញ្ញាសា SKILL ស្តង់ដារ (អាចទាញយក Word បានភ្លាម)');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = async (
    kind: 'paper' | 'answer' | 'blueprint' | 'bundle'
  ) => {
    if (!generatedPkg) return;
    setIsExporting(kind);
    try {
      if (kind === 'paper') await exportExamPaperDocx(generatedPkg);
      else if (kind === 'answer') await exportAnswerKeyDocx(generatedPkg);
      else if (kind === 'blueprint') await exportBlueprintDocx(generatedPkg);
      else await exportFullExamBundleDocx(generatedPkg);
      onNotify?.('success', 'បានទាញយកឯកសារ Word (.docx) រួចរាល់!');
    } catch {
      onNotify?.('error', 'មានបញ្ហាក្នុងការនាំចេញឯកសារ Word សូមសាកល្បងម្តងទៀត');
    } finally {
      setIsExporting(null);
    }
  };

  const handleArchiveToFolders = async () => {
    if (!generatedPkg) return;
    setIsArchiving(true);
    try {
      const res = await autoArchiveExamPackageToFolders(generatedPkg);
      onNotify?.(
        'success',
        `បានរក្សាទុកឯកសារទាំង ${toKhmerDigits(res.savedCount)} ចូល Folder រួចរាល់!`
      );
    } catch {
      onNotify?.('error', 'មិនអាចរក្សាទុកចូល Folder បានទេ');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleLoadHistory = (entry: StoredSkillHistoryEntry, targetTab: PreviewTabId = 'paper') => {
    setGeneratedPkg(entry.pkg);
    setGeneratedSource(entry.sourceMode);
    setGeneratedModel(entry.modelUsed || null);
    setPreviewTab(targetTab);
    setShowHistory(false);
    setShowExistingManager(false);
    onNotify?.('info', `បានបើក៖ ${entry.pkg.title}`);
    setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleOpenExistingExam = (
    pkg: ExamPackage,
    sourceKind: 'skill' | 'studio',
    targetTab: PreviewTabId,
    sourceMode: 'ai' | 'template' = 'ai',
    modelUsed?: string
  ) => {
    setGeneratedPkg(pkg);
    setGeneratedSource(sourceKind === 'skill' ? sourceMode : 'ai');
    setGeneratedModel(modelUsed || (sourceKind === 'studio' ? 'Exam Studio' : null));
    setPreviewTab(targetTab);
    setShowExistingManager(false);
    setShowHistory(false);
    onNotify?.(
      'info',
      targetTab === 'edit' ? `កំពុងកែសម្រួល៖ ${pkg.title}` : `បានបើក៖ ${pkg.title}`
    );
    setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSaveEditedExam = (updated: ExamPackage) => {
    setGeneratedPkg(updated);
    const activeSource: 'ai' | 'template' = generatedSource || 'ai';
    const existingHistoryIdx = history.findIndex((h) => h.pkg.id === updated.id);
    const nextHistory: StoredSkillHistoryEntry[] =
      existingHistoryIdx >= 0
        ? history.map((h, i) =>
            i === existingHistoryIdx
              ? { ...h, pkg: updated, savedAt: new Date().toISOString() }
              : h
          )
        : [
            {
              id: createSkillHistoryId('skill_edit'),
              savedAt: new Date().toISOString(),
              sourceMode: activeSource,
              modelUsed: generatedModel || 'បានកែសម្រួល',
              pkg: updated,
            },
            ...history,
          ].slice(0, MAX_HISTORY_ITEMS);
    persistHistory(nextHistory);

    // Keep Exam Studio saved packages synchronized if this exam lives there
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SAVED_EXAM_PACKAGES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.some((p: ExamPackage) => p?.id === updated.id)) {
            const nextStudio = parsed.map((p: ExamPackage) =>
              p?.id === updated.id ? updated : p
            );
            window.localStorage.setItem(SAVED_EXAM_PACKAGES_KEY, JSON.stringify(nextStudio));
            setStudioPackages(nextStudio);
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    onNotify?.('success', `បានរក្សាទុកការកែប្រែ៖ ${updated.title}`);
  };

  const handleExamUploaded = (
    pkg: ExamPackage,
    summary: { questionCount: number; mcqCount: number; essayCount: number; totalScore: number; durationMinutes: number }
  ) => {
    const newEntry: StoredSkillHistoryEntry = {
      id: createSkillHistoryId('skill_upload'),
      savedAt: new Date().toISOString(),
      sourceMode: 'ai',
      modelUsed: 'Imported Exam',
      pkg,
    };
    persistHistory([newEntry, ...history].slice(0, MAX_HISTORY_ITEMS));
    setGeneratedPkg(pkg);
    setGeneratedSource('ai');
    setGeneratedModel('Imported Exam');
    setPreviewTab('edit');
    setShowUploadModal(false);
    setShowExistingManager(false);
    onNotify?.(
      'success',
      `បាននាំចូល ${toKhmerDigits(summary.questionCount)} សំណួរ (${toKhmerDigits(summary.totalScore)} ពិន្ទុ) — អាចកែសម្រួលបានភ្លាម`
    );
    setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleDeleteHistory = (id: string) => {
    const next = history.filter((h) => h.id !== id);
    persistHistory(next);
    setConfirmDeleteId(null);
    onNotify?.('info', 'បានលុបវិញ្ញាសាចេញពីប្រវត្តិ');
  };

  const combinedExistingExams = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      key: string;
      sourceKind: 'skill' | 'studio';
      historyId?: string;
      sourceMode: 'ai' | 'template';
      modelUsed?: string;
      savedAt: string;
      pkg: ExamPackage;
    }> = [];

    for (const h of history) {
      if (!h.pkg?.id || seen.has(h.pkg.id)) continue;
      seen.add(h.pkg.id);
      list.push({
        key: `skill_${h.id}`,
        sourceKind: 'skill',
        historyId: h.id,
        sourceMode: h.sourceMode,
        modelUsed: h.modelUsed,
        savedAt: h.savedAt,
        pkg: h.pkg,
      });
    }

    for (const pkg of studioPackages) {
      if (!pkg?.id || seen.has(pkg.id)) continue;
      seen.add(pkg.id);
      list.push({
        key: `studio_${pkg.id}`,
        sourceKind: 'studio',
        sourceMode: 'ai',
        modelUsed: 'Exam Studio',
        savedAt: pkg.createdAt || new Date().toISOString(),
        pkg,
      });
    }

    const q = existingSearch.trim().toLowerCase();
    return list.filter((entry) => {
      if (existingSourceFilter !== 'all' && entry.sourceKind !== existingSourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.pkg.title.toLowerCase().includes(q) ||
        entry.pkg.metadata.grade.toLowerCase().includes(q) ||
        entry.pkg.metadata.subject.toLowerCase().includes(q) ||
        entry.pkg.metadata.schoolName.toLowerCase().includes(q)
      );
    });
  }, [history, studioPackages, existingSearch, existingSourceFilter]);

  const totalItemsPreview = fillBlankCount + mcqCount + essayCount;

  const blueprintTotals = useMemo(() => {
    if (!generatedPkg) return { points: 0, duration: 0, count: 0 };
    return {
      points: generatedPkg.items.reduce((sum, item) => sum + (Number(item.points) || 0), 0),
      duration: generatedPkg.items.reduce(
        (sum, item) => sum + (Number(item.durationMinutes) || 0),
        0
      ),
      count: generatedPkg.items.length,
    };
  }, [generatedPkg]);

  return (
    <div className="space-y-6">
      {/* =========================================================
          HERO BANNER
         ========================================================= */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 text-white shadow-xl border border-white/10 p-5 sm:p-7">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg shrink-0">
              <Wand2 className="w-7 h-7 sm:w-8 sm:h-8 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[11px] font-extrabold tracking-wide">
                  <Sparkles className="w-3 h-3" />
                  SKILL ថ្មី
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold">
                  គ្រប់កម្រិត ១–១២ &amp; គ្រប់មុខវិជ្ជា
                </span>
              </div>
              <h1 className="font-moul text-lg sm:text-2xl leading-snug text-white">
                SKILL បង្កើតវិញ្ញាសាប្រឡង
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100 mt-1.5 max-w-2xl leading-relaxed">
                ជំហានងាយៗ ៣ ដំណាក់កាល ដើម្បីបង្កើតវិញ្ញាសាប្រឡង អត្រាកំណែលម្អិត
                និងតារាងគម្រោង ១១ ជួរឈរ ស្របតាមស្តង់ដាក្រសួងអប់រំ (MoEYS)
                សម្រាប់បឋមសិក្សា អនុវិទ្យាល័យ និងវិទ្យាល័យ។
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-extrabold transition cursor-pointer shadow-sm"
              title="Upload វិញ្ញាសាមានស្រាប់ (PDF, Word, រូបភាព ឬអត្ថបទ) ដើម្បីកែប្រែភ្លាមៗ"
            >
              <UploadCloud className="w-4 h-4 shrink-0" />
              <span>Upload វិញ្ញាសាស្រាប់</span>
            </button>
            <button
              type="button"
              onClick={() => {
                refreshStudioPackages();
                setShowHistory(false);
                setShowExistingManager((prev) => !prev);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm ${
                showExistingManager
                  ? 'bg-white text-indigo-800 ring-2 ring-amber-300'
                  : 'bg-white/95 text-indigo-800 hover:bg-white'
              }`}
            >
              <FileEdit className="w-4 h-4 shrink-0" />
              <span>កែសម្រួលវិញ្ញាសាមានស្រាប់</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowExistingManager(false);
                setShowHistory((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold transition cursor-pointer"
            >
              <History className="w-4 h-4 text-amber-300 shrink-0" />
              <span>ប្រវត្តិ ({toKhmerDigits(history.length)})</span>
            </button>
            {onOpenExamStudio && (
              <button
                type="button"
                onClick={onOpenExamStudio}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950/35 hover:bg-slate-950/55 border border-white/20 text-xs font-bold transition cursor-pointer"
              >
                <Layers className="w-4 h-4 text-sky-300 shrink-0" />
                <span>បើក Exam Studio</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="relative mt-5 pt-4 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: School, label: 'កម្រិតសិក្សា', value: '៣ កម្រិត (ថ្នាក់ ១–១២)' },
            { icon: BookMarked, label: 'មុខវិជ្ជាគាំទ្រ', value: `${toKhmerDigits(SKILL_SUBJECTS.length)} មុខវិជ្ជា MoEYS` },
            { icon: Target, label: 'រចនាសម្ព័ន្ធ', value: 'Bloom + ជម្រើស PISA' },
            { icon: FileCheck2, label: 'នាំចេញរហ័ស', value: 'Word · PDF · Folder' },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={idx}
                className="flex items-center gap-2.5 rounded-2xl bg-white/10 border border-white/15 px-3 py-2.5"
              >
                <Icon className="w-4.5 h-4.5 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] text-indigo-100/90">{stat.label}</div>
                  <div className="text-xs font-bold text-white truncate">{stat.value}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          ORGANIZED EXISTING EXAM MANAGER & IMPORT PANEL
         ========================================================= */}
      {showExistingManager && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <FileEdit className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  កែសម្រួលវិញ្ញាសាមានស្រាប់
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                ជ្រើសវិញ្ញាសាដែលបានរក្សាទុកដើម្បីកែសម្រួលភ្លាម ឬនាំចូលឯកសារ PDF, Word (.docx) និងរូបភាពវិញ្ញាសាចាស់មកកែថ្មី។
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>នាំចូល PDF / Word / រូបភាព</span>
              </button>
              <button
                type="button"
                onClick={() => setShowExistingManager(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                aria-label="បិទផ្ទាំងវិញ្ញាសាមានស្រាប់"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search & Source Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={existingSearch}
                onChange={(e) => setExistingSearch(e.target.value)}
                placeholder="ស្វែងរកតាមចំណងជើង ថ្នាក់ មុខវិជ្ជា ឬសាលារៀន..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: `ទាំងអស់ (${toKhmerDigits(history.length + studioPackages.filter((sp) => !history.some((h) => h.pkg?.id === sp?.id)).length)})` },
                  { id: 'skill', label: `ពី SKILL (${toKhmerDigits(history.length)})` },
                  { id: 'studio', label: `ពី Exam Studio` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExistingSourceFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    existingSourceFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tidy Hairline-Divided Exam List */}
          {combinedExistingExams.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                មិនទាន់មានវិញ្ញាសាត្រូវនឹងការស្វែងរកទេ — សាកល្បងនាំចូលឯកសារ PDF, Word ឬរូបភាពវិញ្ញាសាមានស្រាប់។
              </p>
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>នាំចូលវិញ្ញាសាឥឡូវនេះ</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 max-h-[380px] overflow-y-auto">
              {combinedExistingExams.map((entry) => (
                <div
                  key={entry.key}
                  className="py-3.5 px-1 sm:px-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {entry.pkg.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium text-indigo-600 dark:text-indigo-400">
                        {entry.sourceKind === 'skill' ? 'SKILL' : 'Exam Studio'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.pkg.metadata.grade}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.pkg.metadata.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{toKhmerDigits(entry.pkg.items.length)} សំណួរ</span>
                      <span aria-hidden="true">·</span>
                      <span>{toKhmerDigits(entry.pkg.metadata.totalScore)} ពិន្ទុ</span>
                      <span aria-hidden="true">·</span>
                      <span>{toKhmerDigits(entry.pkg.metadata.durationMinutes)} នាទី</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenExistingExam(
                          entry.pkg,
                          entry.sourceKind,
                          'edit',
                          entry.sourceMode,
                          entry.modelUsed
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>កែសម្រួល</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenExistingExam(
                          entry.pkg,
                          entry.sourceKind,
                          'paper',
                          entry.sourceMode,
                          entry.modelUsed
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>មើល</span>
                    </button>
                    {entry.historyId && (
                      confirmDeleteId === entry.historyId ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteHistory(entry.historyId!)}
                            className="px-2 py-1.5 rounded bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            លុប
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                          >
                            ទេ
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.historyId!)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="លុបចេញពីប្រវត្តិ"
                          aria-label="លុបចេញពីប្រវត្តិ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* =========================================================
          HISTORY DRAWER (localStorage)
         ========================================================= */}
      {showHistory && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <History className="w-4.5 h-4.5 text-violet-600 dark:text-violet-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                វិញ្ញាសា SKILL ដែលបានបង្កើតថ្មីៗ
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              aria-label="បិទប្រវត្តិ"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              មិនទាន់មានប្រវត្តិវិញ្ញាសានៅឡើយទេ។ សូមបង្កើតវិញ្ញាសាដំបូងរបស់អ្នកខាងក្រោម!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          entry.sourceMode === 'ai'
                            ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                        }`}
                      >
                        {entry.sourceMode === 'ai' ? 'AI Generated' : 'SKILL Template'}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {entry.pkg.metadata.grade}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                      {entry.pkg.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {toKhmerDigits(entry.pkg.items.length)} សំណួរ ·{' '}
                      {toKhmerDigits(entry.pkg.metadata.totalScore)} ពិន្ទុ ·{' '}
                      {toKhmerDigits(entry.pkg.metadata.durationMinutes)} នាទី
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleLoadHistory(entry, 'edit')}
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        <PenLine className="w-3.5 h-3.5" />
                        កែសម្រួល
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadHistory(entry, 'paper')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        មើល
                      </button>
                    </div>
                    {confirmDeleteId === entry.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(entry.id)}
                          className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          បញ្ជាក់លុប
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                        >
                          បោះបង់
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/40 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="លុបចេញពីប្រវត្តិ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* =========================================================
          3-STEP GUIDED WIZARD BAR
         ========================================================= */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
          {[
            { num: 1 as const, title: 'កម្រិត & មុខវិជ្ជា', desc: `${grade} · ${currentSubject.name}`, icon: School },
            { num: 2 as const, title: 'គំរូ & រចនាសម្ព័ន្ធ', desc: `${toKhmerDigits(totalItemsPreview)} សំណួរ · ${toKhmerDigits(totalScore)} ពិន្ទុ`, icon: ListChecks },
            { num: 3 as const, title: 'ពិនិត្យ & បង្កើត', desc: 'បង្កើត & នាំចេញ ៤ ឯកសារ', icon: Wand2 },
          ].map((s) => {
            const Icon = s.icon;
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-2.5 px-3 sm:px-5 py-3.5 text-left transition cursor-pointer border-b-2 ${
                  isActive
                    ? 'border-indigo-600 bg-white dark:bg-slate-900'
                    : 'border-transparent hover:bg-white/60 dark:hover:bg-slate-800/40'
                }`}
              >
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : isDone
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-bold truncate ${
                      isActive ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {toKhmerDigits(s.num)}. {s.title}
                  </div>
                  <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {s.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* =======================================================
            STEP 1: LEVEL, GRADE, TRACK & SUBJECT
           ======================================================= */}
        {step === 1 && (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Official MoEYS / NGS Reference Blueprints Panel */}
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/80 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/60 dark:from-indigo-950/35 dark:via-slate-900 dark:to-slate-900 p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <BadgeCheck className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                    គំរូផ្លូវការក្រសួង / NGS (ផ្អែកលើឯកសារ PDF គំរូ)
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    ចុច «ប្រើគំរូនេះ» ដើម្បីកំណត់រចនាសម្ព័ន្ធ បំណែងចែកពិន្ទុ និងរយៈពេលស្វ័យប្រវត្តិតាមគោលការណ៍ក្រសួង
                  </p>
                </div>
                {activeModelBlueprint && (
                  <button
                    type="button"
                    onClick={() => setSelectedModelBlueprintId(null)}
                    className="text-[11px] font-bold text-slate-500 hover:text-rose-600 dark:text-slate-400 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    ដកគំរូផ្លូវការ
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    id: 'all' as const,
                    label: `ទាំងអស់ (${toKhmerDigits(OFFICIAL_MODEL_BLUEPRINTS.length)})`,
                  },
                  { id: 'primary_lower' as const, label: 'បឋម & អនុវិទ្យាល័យ' },
                  { id: 'grade11' as const, label: 'ថ្នាក់ទី១១' },
                  { id: 'grade12_social' as const, label: 'ថ្នាក់ទី១២ សង្គម' },
                ].map((tab) => {
                  const active = modelFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setModelFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {filteredModelBlueprints.map((model) => {
                  const isActive = selectedModelBlueprintId === model.id;
                  return (
                    <div
                      key={model.id}
                      className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition ${
                        isActive
                          ? `${model.accentClass} ring-2 ring-indigo-500/30 shadow-sm`
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-indigo-300 dark:hover:border-indigo-600'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                            {model.badge}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            {toKhmerDigits(model.durationMinutes)} នាទី · {toKhmerDigits(model.totalScore)}ព.
                          </span>
                        </div>
                        <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                          {model.title}
                        </h3>
                        <p className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                          {model.schoolLabel}
                        </p>
                        <p className="text-[10px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-900/60 rounded-lg px-2 py-1 leading-snug">
                          {model.pointsBreakdown}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                          {model.summary}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                        <button
                          type="button"
                          onClick={() => handleApplyOfficialModel(model)}
                          className={`flex-1 min-w-[100px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isActive ? 'កំពុងប្រើ' : 'ប្រើគំរូនេះ'}
                        </button>
                        <a
                          href={model.referencePdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition shrink-0"
                          title={model.referencePdfLabel}
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>PDF</span>
                        </a>
                        {model.secondaryPdfUrl && (
                          <a
                            href={model.secondaryPdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/50 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 hover:border-indigo-400 transition shrink-0"
                            title={model.secondaryPdfLabel || 'វិញ្ញាសា ២ទំព័រ'}
                          >
                            <FileText className="w-3 h-3" />
                            <span>វិញ្ញាសា ២ទំ.</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Education Level Cards */}
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <GraduationCap className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                ជ្រើសរើសកម្រិតសិក្សា
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {SKILL_LEVELS.map((lvl) => {
                  const selected = lvl.id === levelId;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => handleSelectLevel(lvl.id)}
                      className={`group rounded-2xl p-4 text-left border-2 transition cursor-pointer ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div
                          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${lvl.accentGradient} text-white flex items-center justify-center shadow-sm`}
                        >
                          {renderLevelIcon(lvl.id, 'w-5 h-5')}
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${lvl.badgeClass}`}>
                          {lvl.englishLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {lvl.label}
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {lvl.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grade Selector + Track */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
                  កម្រិតថ្នាក់ ({currentLevel.label})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {currentLevel.grades.map((g) => {
                    const active = g === grade;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleSelectGrade(g)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {supportsTrack && (
                <div>
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
                    ផ្នែកសិក្សា (ថ្នាក់ទី១១–១២)
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(['វិទ្យាសាស្ត្រ', 'វិទ្យាសាស្ត្រសង្គម'] as ExamTrack[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleSelectTrack(t)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          track === t
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-purple-400'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Subject Grid with Beautiful Icons */}
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <BookOpen className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                ជ្រើសរើសមុខវិជ្ជា ({toKhmerDigits(availableSubjects.length)} មុខវិជ្ជាសម្រាប់{currentLevel.label})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {availableSubjects.map((subj) => {
                  const selected = subj.id === currentSubject.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => handleSelectSubject(subj.id)}
                      className={`rounded-2xl p-3.5 text-left border-2 transition cursor-pointer flex items-start gap-3 ${
                        selected
                          ? `${subj.borderClass} ${subj.bgClass} ring-2 ring-indigo-500/30 shadow-sm`
                          : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl ${subj.bgClass} border ${subj.borderClass} ${subj.colorClass} flex items-center justify-center shrink-0`}
                      >
                        {renderSubjectIcon(subj.icon, 'w-5 h-5')}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {subj.name}
                          </span>
                          {selected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                          {subj.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <span>បន្តទៅជំហានទី២៖ គំរូ &amp; រចនាសម្ព័ន្ធ</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* =======================================================
            STEP 2: TEMPLATES & EXAM SETTINGS
           ======================================================= */}
        {step === 2 && (
          <div className="p-5 sm:p-6 space-y-6">
            {/* 1-Click SKILL Templates */}
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-amber-500" />
                គំរូ SKILL រហ័ស (ចុច ១ ដង ដើម្បីកំណត់ស្វ័យប្រវត្តិ)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {EXAM_SKILL_TEMPLATES.map((tpl) => {
                  const active = activeTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl)}
                      className={`rounded-2xl p-3.5 text-left border-2 transition cursor-pointer ${
                        active
                          ? `${tpl.accentClass} ring-2 ring-indigo-500/30 shadow-sm`
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                          {tpl.badge}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {toKhmerDigits(tpl.durationMinutes)} នាទី
                        </span>
                      </div>
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {tpl.title}
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                        {tpl.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Core Parameters */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Exam Type + Numbers */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-4 bg-slate-50/40 dark:bg-slate-800/30">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  ប្រភេទប្រឡង ពិន្ទុ និងចំនួនសំណួរ
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(EXAM_TYPE_LABELS) as ExamType[]).map((typeKey) => (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => {
                        setExamType(typeKey);
                        syncTermTabWithExamType(typeKey);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        examType === typeKey
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {EXAM_TYPE_LABELS[typeKey]}
                    </button>
                  ))}
                </div>

                {examType === 'monthly' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      ជ្រើសរើសខែប្រឡង
                    </label>
                    <select
                      value={monthLabel}
                      onChange={(e) => setMonthLabel(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                    >
                      {KHMER_MONTHS.map((m) => (
                        <option key={m} value={m}>
                          ខែ{m}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      ពិន្ទុសរុប
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={200}
                      value={totalScore}
                      onChange={(e) => setTotalScore(Math.max(10, Math.min(200, Number(e.target.value) || 10)))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      រយៈពេល (នាទី)
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={240}
                      value={durationMinutes}
                      onChange={(e) =>
                        setDurationMinutes(Math.max(30, Math.min(240, Number(e.target.value) || 30)))
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                {/* 3 Selectable Exam Question Formats */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <ListChecks className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      ទម្រង់វិញ្ញាសា (ជ្រើសរើសបានច្រើនទម្រង់)
                    </label>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                      សរុប {toKhmerDigits(totalItemsPreview)} សំណួរ
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      {
                        key: 'fill_blank' as const,
                        label: 'បំពេញចន្លោះ',
                        sub: 'Fill-in-the-blank',
                        count: fillBlankCount,
                        setCount: setFillBlankCount,
                        max: 10,
                        icon: PenLine,
                        activeClasses: 'border-sky-500 bg-sky-50/90 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200',
                        iconColor: 'text-sky-600 dark:text-sky-400',
                      },
                      {
                        key: 'mcq' as const,
                        label: 'ពហុជ្រើសរើស',
                        sub: 'MCQ (ក–ឃ)',
                        count: mcqCount,
                        setCount: setMcqCount,
                        max: 10,
                        icon: CircleDot,
                        activeClasses: 'border-indigo-500 bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200',
                        iconColor: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        key: 'essay' as const,
                        label: 'សំណួរសរសេរ',
                        sub: 'Essay / ដោះស្រាយ',
                        count: essayCount,
                        setCount: setEssayCount,
                        max: 8,
                        icon: FileText,
                        activeClasses: 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200',
                        iconColor: 'text-emerald-600 dark:text-emerald-400',
                      },
                    ].map((fmt) => {
                      const FmtIcon = fmt.icon;
                      const enabled = fmt.count > 0;
                      return (
                        <div
                          key={fmt.key}
                          className={`rounded-xl border-2 p-2.5 transition ${
                            enabled
                              ? fmt.activeClasses
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleFormatEnabled(fmt.key)}
                            className="w-full flex items-center justify-between gap-1.5 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <FmtIcon className={`w-4 h-4 shrink-0 ${enabled ? fmt.iconColor : 'text-slate-400'}`} />
                              <div className="min-w-0">
                                <div className="text-[11px] font-extrabold truncate">{fmt.label}</div>
                                <div className="text-[9px] opacity-75 truncate">{fmt.sub}</div>
                              </div>
                            </div>
                            {enabled ? (
                              <CheckSquare className={`w-4 h-4 shrink-0 ${fmt.iconColor}`} />
                            ) : (
                              <Square className="w-4 h-4 shrink-0 text-slate-300 dark:text-slate-600" />
                            )}
                          </button>
                          {enabled && (
                            <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold">ចំនួន៖</span>
                              <input
                                type="number"
                                min={1}
                                max={fmt.max}
                                value={fmt.count}
                                onChange={(e) => {
                                  const next = Math.max(1, Math.min(fmt.max, Number(e.target.value) || 1));
                                  fmt.setCount(next);
                                }}
                                className="w-16 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-0.5 text-xs font-bold text-center text-slate-900 dark:text-white"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* PISA Toggle */}
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      បញ្ចូលសំណួរបែប PISA (ស្ថានភាពជីវិតពិត)
                    </div>
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {pisaEligible
                        ? `សមស្របសម្រាប់${grade} (EQID / MoEYS)`
                        : 'គាំទ្រជាពិសេសសម្រាប់ថ្នាក់ទី៧–ទី១១'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {includePisa && pisaEligible && (
                      <select
                        value={pisaCount}
                        onChange={(e) => setPisaCount(Number(e.target.value))}
                        className="rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-bold"
                      >
                        <option value={1}>១ សំណួរ</option>
                        <option value={2}>២ សំណួរ</option>
                        <option value={3}>៣ សំណួរ</option>
                      </select>
                    )}
                    <button
                      type="button"
                      disabled={!pisaEligible}
                      onClick={() => setIncludePisa((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        includePisa && pisaEligible
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                      }`}
                    >
                      {includePisa && pisaEligible ? 'បើក' : 'បិទ'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Difficulty Profile & Distribution Bar */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-4 bg-slate-50/40 dark:bg-slate-800/30">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  កម្រិតលំបាក &amp; សមាមាត្រ Bloom
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(SKILL_DIFFICULTY_PROFILES) as DifficultyProfileId[]).map((key) => {
                    const prof = SKILL_DIFFICULTY_PROFILES[key];
                    const active = difficultyProfile === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDifficultyProfile(key)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/40'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {prof.label}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {prof.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Visual Bar */}
                <div>
                  <div className="h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700">
                    {activeDifficulty.easy > 0 && (
                      <div
                        className="bg-emerald-500 transition-all"
                        style={{ width: `${activeDifficulty.easy}%` }}
                      />
                    )}
                    {activeDifficulty.medium > 0 && (
                      <div
                        className="bg-amber-400 transition-all"
                        style={{ width: `${activeDifficulty.medium}%` }}
                      />
                    )}
                    {activeDifficulty.hard > 0 && (
                      <div
                        className="bg-rose-500 transition-all"
                        style={{ width: `${activeDifficulty.hard}%` }}
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold mt-2">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ងាយ {toKhmerDigits(activeDifficulty.easy)}%
                    </span>
                    <span className="text-amber-600 dark:text-amber-400">
                      មធ្យម {toKhmerDigits(activeDifficulty.medium)}%
                    </span>
                    <span className="text-rose-600 dark:text-rose-400">
                      លំបាក {toKhmerDigits(activeDifficulty.hard)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Curriculum Multi-Select Scope Picker separated by Semester 1 / Semester 2 / Year-End */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4 bg-white dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <BookMarked className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    ជ្រើសរើសជំពូក មេរៀន និងចំណងជើងរង (ញែកតាមឆមាស)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    អាចធីកជ្រើសរើសមេរៀនច្រើនរួមគ្នាបានសម្រាប់ឆមាសទី១ ឆមាសទី២ និងបំណាច់ឆ្នាំ (ជំពូក → មេរៀន → ចំណងជើងរង)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    បានជ្រើស {toKhmerDigits(Object.keys(selectedLessonScope).length)} មេរៀន ({toKhmerDigits(totalSelectedSubTopicsCount)} ចំណុច)
                  </span>
                </div>
              </div>

              {/* Term Tabs: Semester 1 | Semester 2 | Year-End */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'semester1' as ExamTermTab,
                      label: 'ឆមាសទី១',
                      sub: 'មេរៀនឆមាសទី១',
                      stats: termStats.semester1,
                      activeClass:
                        'bg-blue-600 text-white border-blue-600 shadow-xs',
                      inactiveClass:
                        'bg-blue-50/60 dark:bg-blue-950/20 text-blue-900 dark:text-blue-200 border-blue-200 dark:border-blue-800/80 hover:border-blue-400',
                      badgeActive: 'bg-white/20 text-white',
                      badgeInactive: 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200',
                    },
                    {
                      id: 'semester2' as ExamTermTab,
                      label: 'ឆមាសទី២',
                      sub: 'មេរៀនឆមាសទី២',
                      stats: termStats.semester2,
                      activeClass:
                        'bg-teal-600 text-white border-teal-600 shadow-xs',
                      inactiveClass:
                        'bg-teal-50/60 dark:bg-teal-950/20 text-teal-900 dark:text-teal-200 border-teal-200 dark:border-teal-800/80 hover:border-teal-400',
                      badgeActive: 'bg-white/20 text-white',
                      badgeInactive: 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200',
                    },
                    {
                      id: 'year_end' as ExamTermTab,
                      label: 'ចុងឆ្នាំ / បំណាច់ឆ្នាំ',
                      sub: 'បូកសរុបឆមាសទី១ & ទី២',
                      stats: termStats.year_end,
                      activeClass:
                        'bg-indigo-600 text-white border-indigo-600 shadow-xs',
                      inactiveClass:
                        'bg-indigo-50/60 dark:bg-indigo-950/20 text-indigo-900 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400',
                      badgeActive: 'bg-white/20 text-white',
                      badgeInactive: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200',
                    },
                  ] as const
                ).map((tab) => {
                  const active = scopeTermTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScopeTermTab(tab.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                        active ? tab.activeClass : tab.inactiveClass
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{tab.label}</span>
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 truncate ${
                            active ? 'text-white/85' : 'opacity-75'
                          }`}
                        >
                          {hasMathBothBranches && tab.stats.algCount > 0 && tab.stats.geoCount > 0
                            ? `ពីជគណិត (${toKhmerDigits(tab.stats.algCount)}) + ធរណីមាត្រ (${toKhmerDigits(tab.stats.geoCount)})`
                            : `${tab.sub} • ${toKhmerDigits(tab.stats.chapterCount)} ជំពូក (${toKhmerDigits(tab.stats.lessonCount)} មេរៀន)`}
                        </div>
                      </div>
                      {tab.stats.selectedLessons > 0 && (
                        <span
                          className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            active ? tab.badgeActive : tab.badgeInactive
                          }`}
                        >
                          {toKhmerDigits(tab.stats.selectedLessons)}/{toKhmerDigits(tab.stats.lessonCount)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Filter & Bulk Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {isMathSubject && hasMathBothBranches ? (
                    <>
                      {(
                        [
                          {
                            id: 'all',
                            label: 'ទាំងអស់',
                            count: activeTermStats.lessonCount,
                            selected: activeTermStats.selectedLessons,
                          },
                          {
                            id: 'algebra',
                            label: 'ពីជគណិត',
                            count: activeTermStats.algCount,
                            selected: activeTermStats.algSelected,
                          },
                          {
                            id: 'geometry',
                            label: 'ធរណីមាត្រ',
                            count: activeTermStats.geoCount,
                            selected: activeTermStats.geoSelected,
                          },
                        ] as const
                      ).map((br) => (
                        <button
                          key={br.id}
                          type="button"
                          onClick={() => setMathBranchFilter(br.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                            mathBranchFilter === br.id
                              ? br.id === 'geometry'
                                ? 'bg-teal-600 text-white'
                                : br.id === 'algebra'
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {br.id === 'algebra' && <Sigma className="w-3 h-3" />}
                          {br.id === 'geometry' && <Shapes className="w-3 h-3" />}
                          <span>{br.label}</span>
                          <span className="text-[10px] opacity-80">
                            ({br.selected > 0
                              ? `${toKhmerDigits(br.selected)}/${toKhmerDigits(br.count)}`
                              : toKhmerDigits(br.count)})
                          </span>
                        </button>
                      ))}
                    </>
                  ) : (
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {scopeTermTab === 'semester1'
                        ? 'មេរៀនក្នុងឆមាសទី១'
                        : scopeTermTab === 'semester2'
                        ? 'មេរៀនក្នុងឆមាសទី២'
                        : 'មេរៀនទាំងអស់ប្រចាំឆ្នាំ'}{' '}
                      ({toKhmerDigits(visibleTermLessonIds.length)} មេរៀន)
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={visibleTermLessonIds.length === 0}
                    onClick={handleSelectAllVisibleTerm}
                    className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200 cursor-pointer disabled:opacity-40"
                  >
                    ជ្រើសទាំងអស់
                  </button>
                  {visibleTermLessonIds.some((id) => (selectedLessonScope[id]?.length || 0) > 0) && (
                    <button
                      type="button"
                      onClick={handleClearVisibleTerm}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600 cursor-pointer"
                    >
                      សម្អាតផ្នែកនេះ
                    </button>
                  )}
                  {Object.keys(selectedLessonScope).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedLessonScope({})}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer"
                    >
                      សម្អាតទាំងអស់
                    </button>
                  )}
                </div>
              </div>

              {/* Hierarchical Chapter → Lesson → Sub-topic Multi-Select Tree */}
              {visibleChapterGroups.length > 0 ? (
                <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
                  {visibleChapterGroups.map((chapterGrp) => {
                    const grpLessonIds = chapterGrp.lessons.map((l) => l.id);
                    const totalInGrp = grpLessonIds.length;
                    const fullInGrp = grpLessonIds.filter((id) => {
                      const allSubs = lessonSubTopicsMap[id] || [];
                      const picked = selectedLessonScope[id] || [];
                      return allSubs.length > 0 && picked.length >= allSubs.length;
                    }).length;
                    const anyInGrp = grpLessonIds.some(
                      (id) => (selectedLessonScope[id]?.length || 0) > 0
                    );
                    const chapterChecked = totalInGrp > 0 && fullInGrp === totalInGrp;
                    const chapterPartial = !chapterChecked && anyInGrp;
                    const termBadgeClass =
                      chapterGrp.semester === 1
                        ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200'
                        : 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200';

                    return (
                      <div
                        key={chapterGrp.chapterKey}
                        className={`rounded-2xl border overflow-hidden transition ${
                          chapterChecked || chapterPartial
                            ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/20 dark:bg-indigo-950/10'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                        }`}
                      >
                        {/* Chapter Header */}
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/90 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() => toggleChapterGroup(grpLessonIds)}
                            className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            {chapterChecked ? (
                              <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            ) : chapterPartial ? (
                              <MinusSquare className="w-4 h-4 text-indigo-500 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {chapterGrp.chapterTitle}
                            </span>
                            {isMathSubject && chapterGrp.branch && (
                              <span
                                className={`shrink-0 inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                                  chapterGrp.branch === 'geometry'
                                    ? 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200'
                                    : 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200'
                                }`}
                              >
                                {chapterGrp.branch === 'geometry' ? (
                                  <Shapes className="w-2.5 h-2.5" />
                                ) : (
                                  <Sigma className="w-2.5 h-2.5" />
                                )}
                                {chapterGrp.branch === 'geometry' ? 'ធរណីមាត្រ' : 'ពីជគណិត'}
                              </span>
                            )}
                            {scopeTermTab === 'year_end' && (
                              <span
                                className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${termBadgeClass}`}
                              >
                                {chapterGrp.semester === 1 ? 'ឆមាសទី១' : 'ឆមាសទី២'}
                              </span>
                            )}
                          </button>
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                            {toKhmerDigits(
                              grpLessonIds.filter(
                                (id) => (selectedLessonScope[id]?.length || 0) > 0
                              ).length
                            )}
                            /{toKhmerDigits(totalInGrp)} មេរៀន
                          </span>
                        </div>

                        {/* Lessons inside Chapter */}
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {chapterGrp.lessons.map((lesson) => {
                            const subTopics = lessonSubTopicsMap[lesson.id] || [];
                            const pickedSubs = selectedLessonScope[lesson.id] || [];
                            const allPicked =
                              subTopics.length > 0 && pickedSubs.length >= subTopics.length;
                            const partialPicked = !allPicked && pickedSubs.length > 0;
                            const expanded = Boolean(expandedLessonIds[lesson.id]);
                            const isGeo = isMathSubject && isGeometryCurriculumLesson(lesson);

                            return (
                              <div key={lesson.id} className="px-3.5 py-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => toggleWholeLesson(lesson.id)}
                                    className="flex items-start gap-2 text-left min-w-0 flex-1 cursor-pointer"
                                  >
                                    {allPicked ? (
                                      <CheckSquare
                                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                                          isGeo
                                            ? 'text-teal-600 dark:text-teal-400'
                                            : isMathSubject
                                            ? 'text-blue-600 dark:text-blue-400'
                                            : 'text-indigo-600 dark:text-indigo-400'
                                        }`}
                                      />
                                    ) : partialPicked ? (
                                      <MinusSquare
                                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                                          isGeo
                                            ? 'text-teal-500'
                                            : isMathSubject
                                            ? 'text-blue-500'
                                            : 'text-indigo-500'
                                        }`}
                                      />
                                    ) : (
                                      <Square className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-snug">
                                          {lesson.lessonTitle}
                                        </span>
                                        {isMathSubject && (
                                          <span
                                            className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                                              isGeo
                                                ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                                                : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                            }`}
                                          >
                                            {isGeo ? (
                                              <Shapes className="w-2.5 h-2.5" />
                                            ) : (
                                              <Sigma className="w-2.5 h-2.5" />
                                            )}
                                            {isGeo ? 'ធរណីមាត្រ' : 'ពីជគណិត'}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleExpandLesson(lesson.id)}
                                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                                  >
                                    <span>
                                      {pickedSubs.length > 0
                                        ? `${toKhmerDigits(pickedSubs.length)}/${toKhmerDigits(subTopics.length)} ចំណងជើងរង`
                                        : `${toKhmerDigits(subTopics.length)} ចំណងជើងរង`}
                                    </span>
                                    {expanded ? (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>

                                {expanded && subTopics.length > 0 && (
                                  <div className="mt-2.5 pl-6 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {subTopics.map((sub) => {
                                      const checked = pickedSubs.includes(sub);
                                      return (
                                        <button
                                          key={sub}
                                          type="button"
                                          onClick={() => toggleLessonSubTopic(lesson.id, sub)}
                                          className={`flex items-start gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-semibold border transition cursor-pointer ${
                                            checked
                                              ? isGeo
                                                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                                                : isMathSubject
                                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                                : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                                          }`}
                                        >
                                          {checked ? (
                                            <CheckSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                                          ) : (
                                            <Square className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                                          )}
                                          <span className="leading-snug">{sub}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  មិនមានមេរៀនក្នុងតម្រងនេះទេ។ សូមសាកល្បងជ្រើស «ទាំងអស់» ឬប្ដូរផ្ទាំងឆមាសខាងលើ។
                </div>
              )}

              {/* Selected Scope Chips Summary */}
              {selectedScopeEntries.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedScopeEntries.map((entry) => {
                    const chipStyle =
                      entry.kind === 'algebra'
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
                        : entry.kind === 'geometry'
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200'
                        : entry.kind === 'custom'
                        ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                        : 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200';
                    return (
                      <span
                        key={entry.key}
                        title={entry.label}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold max-w-full ${chipStyle}`}
                      >
                        {entry.termTag && (
                          <span className="shrink-0 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/60">
                            {entry.termTag}
                          </span>
                        )}
                        <span className="truncate">{entry.shortLabel}</span>
                        <button
                          type="button"
                          onClick={entry.onRemove}
                          className="opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer shrink-0"
                          aria-label={`លុប ${entry.shortLabel}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                  គន្លឹះ៖ ជ្រើសផ្ទាំងឆមាសទី១ ឆមាសទី២ ឬចុងឆ្នាំ / បំណាច់ឆ្នាំ រួចធីកជំពូក មេរៀន និងចំណងជើងរងដែលចង់ចេញប្រឡង (ឬប្រព័ន្ធនឹងប្រើជំពូកលំនាំដើម៖ {currentSubject.defaultChapters.join(' • ')})
                </p>
              )}

              {/* Custom Chapter / Sub-topic Adder */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newChapterInput}
                  onChange={(e) => setNewChapterInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChapter();
                    }
                  }}
                  placeholder="បន្ថែមឈ្មោះជំពូក មេរៀន ឬខ្លឹមសាររងផ្ទាល់ខ្លួន..."
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddChapter}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  បន្ថែម
                </button>
              </div>
            </div>

            {/* Metadata Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  ឈ្មោះសាលារៀន
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  ឈ្មោះគ្រូ / អ្នករៀបចំ
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  លេខទូរស័ព្ទ
                </label>
                <input
                  type="text"
                  value={authorPhone}
                  onChange={(e) => setAuthorPhone(e.target.value)}
                  placeholder="012 345 678"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  ឆ្នាំសិក្សា
                </label>
                <input
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                កំណត់សម្គាល់ពិសេសបន្ថែម (ស្រេចចិត្ត)
              </label>
              <textarea
                rows={2}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="ឧ. សូមផ្តោតលើលំហាត់ជីវភាពប្រចាំថ្ងៃ និងដំណោះស្រាយងាយយល់..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                ត្រឡប់ជំហានទី១
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <span>បន្តទៅជំហានទី៣៖ ពិនិត្យ &amp; បង្កើត</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* =======================================================
            STEP 3: SUMMARY & GENERATE
           ======================================================= */}
        {step === 3 && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl ${currentSubject.bgClass} border ${currentSubject.borderClass} ${currentSubject.colorClass} flex items-center justify-center shrink-0`}
                  >
                    {renderSubjectIcon(currentSubject.icon, 'w-6 h-6')}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        {examType === 'monthly'
                          ? `ប្រឡងប្រចាំខែ${monthLabel}`
                          : EXAM_TYPE_LABELS[examType]}{' '}
                        — {currentSubject.name} {grade}
                      </h2>
                      {supportsTrack && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200">
                          {track}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {schoolName} · ឆ្នាំសិក្សា {academicYear} · {authorName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  កែការកំណត់
                </button>
              </div>

              <div className="mt-4 pt-4 border-t border-indigo-200/70 dark:border-indigo-800/70 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500">ពិន្ទុសរុប</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" />
                    {toKhmerDigits(totalScore)} ពិន្ទុ
                  </div>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500">រយៈពេល</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-sky-500" />
                    {toKhmerDigits(durationMinutes)} នាទី
                  </div>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500">សំណួរសរុប</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
                    <ListChecks className="w-4 h-4 text-indigo-500" />
                    {toKhmerDigits(totalItemsPreview)} សំណួរ
                  </div>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500">កម្រិតលំបាក</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {activeDifficulty.label}
                  </div>
                </div>
              </div>
              <div className="mt-3 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                {activeModelBlueprint && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 font-bold">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      គំរូផ្លូវការ៖ {activeModelBlueprint.title}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      ({activeModelBlueprint.pointsBreakdown})
                    </span>
                  </div>
                )}
                <div>
                  <span className="font-bold">ទម្រង់វិញ្ញាសា៖</span>{' '}
                  {[
                    fillBlankCount > 0 ? `បំពេញចន្លោះ (${toKhmerDigits(fillBlankCount)})` : '',
                    mcqCount > 0 ? `ពហុជ្រើសរើស (${toKhmerDigits(mcqCount)})` : '',
                    essayCount > 0 ? `សំណួរសរសេរ (${toKhmerDigits(essayCount)})` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                <div>
                  <span className="font-bold">វិសាលភាពមេរៀន៖</span>{' '}
                  {resolvedChapters.join(' • ')}
                </div>
              </div>
            </div>

            {generationError && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>{generationError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                ត្រឡប់ជំហានទី២
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerate}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-60 text-white text-sm font-extrabold shadow-lg transition cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>កំពុងបង្កើតវិញ្ញាសា...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-5 h-5 text-amber-300" />
                    <span>បង្កើតវិញ្ញាសាប្រឡងដោយ SKILL</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* =========================================================
          GENERATED PREVIEW & EXPORT WORKSPACE
         ========================================================= */}
      {generatedPkg && (
        <section
          ref={previewSectionRef}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden scroll-mt-4"
        >
          {/* Action Toolbar */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  generatedSource === 'ai'
                    ? 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generatedSource === 'ai'
                  ? `AI Generated (${generatedModel || 'Gemini'})`
                  : 'SKILL Template'}
              </span>
              <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                {generatedPkg.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => handleExport('paper')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting === 'paper' ? 'កំពុងទាញ...' : 'វិញ្ញាសា .docx'}
              </button>
              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => handleExport('answer')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting === 'answer' ? 'កំពុងទាញ...' : 'អត្រាកំណែ .docx'}
              </button>
              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => handleExport('blueprint')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Table2 className="w-3.5 h-3.5" />
                {isExporting === 'blueprint' ? 'កំពុងទាញ...' : 'គម្រោង .docx'}
              </button>
              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => handleExport('bundle')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Package className="w-3.5 h-3.5" />
                {isExporting === 'bundle' ? 'កំពុងទាញ...' : 'ឈុតពេញ .docx'}
              </button>
              <button
                type="button"
                disabled={isArchiving}
                onClick={handleArchiveToFolders}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                {isArchiving ? 'កំពុងរក្សា...' : 'រក្សាចូល Folder'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                បោះពុម្ព
              </button>
              {onOpenFolders && (
                <button
                  type="button"
                  onClick={() => onOpenFolders()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Folder
                </button>
              )}
            </div>
          </div>

          {/* 5 Preview & Edit Tabs */}
          <div className="flex flex-wrap gap-1 px-4 pt-3 border-b border-slate-200 dark:border-slate-800 no-print">
            {[
              { id: 'paper' as const, label: 'វិញ្ញាសាប្រឡង', icon: FileText },
              { id: 'edit' as const, label: 'កែសម្រួលវិញ្ញាសា', icon: PenLine },
              { id: 'answer' as const, label: 'អត្រាកំណែ', icon: CheckCircle2 },
              { id: 'blueprint' as const, label: 'តារាងគម្រោង ១១ ជួរឈរ', icon: Table2 },
              { id: 'guide' as const, label: 'មគ្គុទ្ទេសក៍ SKILL', icon: Lightbulb },
            ].map((t) => {
              const Icon = t.icon;
              const active = previewTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPreviewTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
                    active
                      ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Preview Body */}
          <div className="p-5 sm:p-7">
            {/* TAB: IN-PLACE EXISTING EXAM EDITOR */}
            {previewTab === 'edit' && (
              <ExistingExamEditor
                examPackage={generatedPkg}
                onSave={handleSaveEditedExam}
                onPreview={(draft) => {
                  handleSaveEditedExam(draft);
                  setPreviewTab('paper');
                }}
              />
            )}

            {/* TAB 1: EXAM PAPER (Official Hun Sen Skun NGS Template — 100% Exact Match) */}
            {previewTab === 'paper' && (() => {
              const ngsSections = buildOfficialNgsSections(generatedPkg.items);
              const noteSummary =
                activeModelBlueprint?.headerNote ||
                `${ngsSections
                  .map((sec) => `${sec.title} ${toKhmerDigits(sec.totalPoints)}ពិន្ទុ`)
                  .join(', ')}`;
              return (
                <div className="max-w-[210mm] mx-auto bg-white text-slate-950 rounded-sm border border-slate-300 shadow-sm px-5 py-6 sm:px-10 sm:py-8 font-khmer space-y-3.5">
                  {/* Official Bordered Top Header Box */}
                  <div className="border-[1.5px] border-slate-900 px-4 pt-3 pb-2.5 space-y-2 text-[12px] leading-relaxed">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-x-3 gap-y-2 items-start">
                      {/* Left Column: Ministry, School, Exam Title & Proctor Signatures */}
                      <div className="md:col-span-4 space-y-0.5">
                        <div className="font-moul text-[12px] text-slate-950 leading-snug">
                          ក្រសួងអប់រំ យុវជន និងកីឡា
                        </div>
                        <div className="font-moul text-[11.5px] text-slate-950 leading-snug">
                          {generatedPkg.metadata.schoolName}
                        </div>
                        <div className="font-extrabold text-[12px] text-slate-950 leading-snug pt-0.5">
                          {generatedPkg.metadata.examTitle}
                        </div>
                        <div className="pt-1 space-y-1 text-slate-900">
                          <div className="font-bold">ហត្ថលេខាអនុរក្ស:</div>
                          <div className="flex items-end gap-1.5">
                            <span className="shrink-0">១.</span>
                            <span className="flex-1 border-b border-dotted border-slate-800 h-3.5" />
                          </div>
                          <div className="flex items-end gap-1.5">
                            <span className="shrink-0">២.</span>
                            <span className="flex-1 border-b border-dotted border-slate-800 h-3.5" />
                          </div>
                        </div>
                      </div>

                      {/* Center Column: Session & Candidate Info */}
                      <div className="md:col-span-5 space-y-1.5 md:pt-10 text-slate-900">
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">សម័យប្រឡង:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 text-[11px] text-slate-700 leading-none pb-0.5 truncate">
                            {generatedPkg.metadata.examSessionDate || ''}
                          </span>
                        </div>
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">នាមត្រកូល និងនាមខ្លួន:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
                        </div>
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">ថ្ងៃខែឆ្នាំកំណើត:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
                        </div>
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">ហត្ថលេខា:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
                        </div>
                      </div>

                      {/* Right Column: Room, Seat, Exam Center & Secret Code Box */}
                      <div className="md:col-span-3 space-y-1.5 text-slate-900">
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">លេខបន្ទប់:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
                        </div>
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">លេខតុ:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
                        </div>
                        <div className="flex items-end gap-1.5">
                          <span className="font-bold shrink-0">មណ្ឌលប្រឡង:</span>
                          <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
                        </div>
                        <div className="pt-2 flex justify-end">
                          <div className="w-full border-[1.2px] border-slate-900 bg-white px-2.5 py-2 flex items-end gap-1">
                            <span className="text-[11.5px] font-bold text-slate-950 shrink-0 leading-none">
                              អក្សរសម្ងាត់
                            </span>
                            <span className="flex-1 border-b border-dotted border-slate-800 h-3" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Warning line inside top box */}
                    <div className="text-[10.5px] sm:text-[11px] text-slate-900 pt-1">
                      <span className="font-bold mr-1.5">➢</span>
                      <span>
                        បេក្ខជនមិនត្រូវធ្វើសញ្ញាសម្គាល់អ្វីមួយនៅលើសន្លឹកប្រឡងឡើយ ។ សន្លឹកប្រឡងណាដែលមានសញ្ញាសម្គាល់នឹងត្រូវបានពិន្ទុសូន្យ ។
                      </span>
                    </div>
                  </div>

                  {/* Dotted Scissor Cut Line */}
                  <div className="flex items-center gap-1.5 -my-1 text-slate-900">
                    <Scissors className="w-3.5 h-3.5 shrink-0" />
                    <div className="flex-1 border-t border-dotted border-slate-900" />
                  </div>

                  {/* Grading Breakdown Note Line */}
                  <div className="text-[11px] text-slate-900 leading-relaxed pb-0.5">
                    <span className="font-bold underline decoration-slate-900 mr-1.5">បញ្ជាក់៖</span>
                    <span>
                      ពិន្ទុ ត្រូវបានបែងចែកតាមផ្នែកនីមួយៗនៃវិញ្ញាសា ({noteSummary}) ពិន្ទុសរុប{' '}
                      <span className="font-bold">{toKhmerDigits(generatedPkg.metadata.totalScore)}ពិន្ទុ</span> ។
                    </span>
                  </div>

                  {/* Lower Title Banner */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start pt-0.5">
                    {/* Left: Circular Score Stamp with ពិន្ទុ label */}
                    <div className="sm:col-span-2 flex justify-center sm:justify-start">
                      <div className="w-[82px] h-[82px] rounded-full border-[1.5px] border-slate-900 flex flex-col items-center justify-center px-2">
                        <span className="text-[12px] font-bold text-slate-950 leading-none mb-1.5">
                          ពិន្ទុ
                        </span>
                        <div className="w-12 border-t border-dashed border-slate-800 mb-1" />
                        <span className="text-[13px] font-bold text-slate-950 tabular-nums leading-none">
                          {toKhmerDigits(generatedPkg.metadata.totalScore)}
                        </span>
                      </div>
                    </div>

                    {/* Center: Subject, Grade, Duration, Total Score & ប្រធាន */}
                    <div className="sm:col-span-7 text-center space-y-1 sm:pt-1">
                      <div className="flex flex-wrap items-baseline justify-center gap-x-5 gap-y-0.5 text-[14px] sm:text-[15px] text-slate-950 leading-snug">
                        <span>
                          <span className="font-moul text-[14px] sm:text-[15px]">វិញ្ញាសា ៖ </span>
                          <span className="font-moul text-[14.5px] sm:text-[15.5px]">
                            {generatedPkg.metadata.subject}
                          </span>
                          {generatedPkg.metadata.track !== 'ទូទៅ' && (
                            <span className="font-bold text-[13px]">
                              {' '}({generatedPkg.metadata.track})
                            </span>
                          )}
                        </span>
                        <span className="font-moul text-[13.5px]">
                          {generatedPkg.metadata.grade}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-baseline justify-center gap-x-6 text-[13.5px] font-bold text-slate-950">
                        <span>រយៈពេល {toKhmerDigits(generatedPkg.metadata.durationMinutes)} នាទី</span>
                        <span>ពិន្ទុសរុប {toKhmerDigits(generatedPkg.metadata.totalScore)}</span>
                      </div>
                      <div className="font-moul text-[13.5px] text-slate-950 pt-0.5">
                        ប្រធាន
                      </div>
                    </div>

                    {/* Right: Matching Secret Code Box */}
                    <div className="sm:col-span-3 flex justify-center sm:justify-end sm:pt-1">
                      <div className="w-full max-w-[165px] border-[1.2px] border-slate-900 bg-white px-2.5 py-2 flex items-end gap-1">
                        <span className="text-[11.5px] font-bold text-slate-950 shrink-0 leading-none">
                          អក្សរសម្ងាត់
                        </span>
                        <span className="flex-1 border-b border-dotted border-slate-800 h-3" />
                      </div>
                    </div>
                  </div>

                  {/* Official NGS Body Sections (I., II., III. ...) */}
                  <div className="space-y-4 pt-1 text-[13.5px] leading-relaxed">
                    {ngsSections.map((sec) => (
                      <section key={sec.kind} className="space-y-2.5">
                        {/* Section Heading: e.g. I.  ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស (២០ពិន្ទុ) */}
                        <div className="flex items-baseline gap-2.5 font-extrabold text-[14px] text-slate-950">
                          <span className="font-bold min-w-[20px] shrink-0">{sec.romanLabel}.</span>
                          <span>
                            {sec.title} ({toKhmerDigits(sec.totalPoints)}ពិន្ទុ)
                          </span>
                        </div>

                        {/* Section Content */}
                        {sec.kind === 'mcq' && (
                          <div className="pl-5 sm:pl-7 space-y-2.5">
                            {sec.items.map(({ item, khmerNum }) => {
                              const resolvedOpts = resolveMcqOptions(item);
                              const useFourCols = shouldUseFourColMcq(resolvedOpts);
                              return (
                                <div key={item.id} className="space-y-1.5">
                                  {item.contextPassage && (
                                    <div className="text-[12.5px] text-slate-900 pl-5 leading-relaxed">
                                      <span className="font-bold mr-1">អត្ថបទ ៖</span>
                                      <MathText text={item.contextPassage} />
                                    </div>
                                  )}
                                  <div className="flex items-start gap-2">
                                    <span className="font-bold shrink-0 min-w-[20px]">
                                      {khmerNum}.
                                    </span>
                                    <div className="flex-1 min-w-0 space-y-1.5">
                                      <div className="text-slate-950">
                                        <span className="font-semibold mr-1.5">
                                          ({toKhmerDigits(item.points)} ពិន្ទុ)
                                        </span>
                                        <MathText text={item.prompt} />
                                      </div>
                                      {resolvedOpts.length > 0 && (
                                        <div
                                          className={`grid gap-x-4 gap-y-1.5 pt-0.5 pl-1 ${
                                            useFourCols
                                              ? 'grid-cols-2 sm:grid-cols-4'
                                              : 'grid-cols-1 sm:grid-cols-2'
                                          }`}
                                        >
                                          {resolvedOpts.map((opt) => (
                                            <div
                                              key={opt.label}
                                              className="flex items-start gap-1.5 text-[13px] text-slate-950"
                                            >
                                              <Square className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-1" />
                                              <span className="font-semibold shrink-0">
                                                {opt.label}.
                                              </span>
                                              <div className="min-w-0">
                                                <MathText text={opt.text} />
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {(sec.kind === 'fill_blank' || sec.kind === 'essay') && (
                          <div className="pl-5 sm:pl-7 space-y-3">
                            {sec.items.map(({ item, khmerNum }) => {
                              const formulaGrid = isFormulaSubItemGrid(item.subItems);
                              const twoColProse = shouldUseTwoColProseSubs(item.subItems);
                              return (
                                <div key={item.id} className="space-y-1.5">
                                  {item.contextPassage && (
                                    <div className="text-[12.5px] text-slate-900 pl-5 leading-relaxed">
                                      <span className="font-bold mr-1">អត្ថបទ ៖</span>
                                      <MathText text={item.contextPassage} />
                                    </div>
                                  )}
                                  <div className="flex items-start gap-2">
                                    <span className="font-bold shrink-0 min-w-[20px]">
                                      {khmerNum}.
                                    </span>
                                    <div className="flex-1 min-w-0 space-y-1.5">
                                      {/* Inline single-row layout if exactly 2 short prose sub-items follow a brief prompt */}
                                      {twoColProse && item.subItems && item.subItems.length === 2 ? (
                                        <div className="space-y-1">
                                          {item.prompt && item.prompt.trim().length > 0 && (
                                            <div className="text-slate-950">
                                              <span className="font-semibold mr-1.5">
                                                ({toKhmerDigits(item.points)} ពិន្ទុ)
                                              </span>
                                              <MathText text={item.prompt} />
                                            </div>
                                          )}
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pl-1">
                                            {item.subItems.map((sub, si) => {
                                              const fmt = formatNgsSubDisplay(
                                                sub.subLabel,
                                                sub.prompt,
                                                si,
                                                false
                                              );
                                              return (
                                                <div
                                                  key={si}
                                                  className="flex items-start gap-1.5 text-[13px] text-slate-950"
                                                >
                                                  <span className="font-bold shrink-0">
                                                    {fmt.badge}
                                                  </span>
                                                  <div className="min-w-0 flex-1">
                                                    <MathText text={fmt.prompt} />
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <div className="text-slate-950">
                                            <span className="font-semibold mr-1.5">
                                              ({toKhmerDigits(item.points)} ពិន្ទុ)
                                            </span>
                                            <MathText text={item.prompt} />
                                          </div>
                                          {item.subItems && item.subItems.length > 0 && (
                                            formulaGrid ? (
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 pl-2 pt-0.5">
                                                {item.subItems.map((sub, si) => {
                                                  const fmt = formatNgsSubDisplay(
                                                    sub.subLabel,
                                                    sub.prompt,
                                                    si,
                                                    true
                                                  );
                                                  return (
                                                    <div
                                                      key={si}
                                                      className="flex items-center gap-2 text-[13.5px] text-slate-950"
                                                    >
                                                      <span className="font-semibold italic shrink-0 whitespace-nowrap">
                                                        {fmt.badge}
                                                      </span>
                                                      <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-1">
                                                        <MathText text={fmt.prompt} />
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            ) : (
                                              <div className="space-y-1.5 pl-2 pt-0.5">
                                                {item.subItems.map((sub, si) => {
                                                  const fmt = formatNgsSubDisplay(
                                                    sub.subLabel,
                                                    sub.prompt,
                                                    si,
                                                    false
                                                  );
                                                  return (
                                                    <div
                                                      key={si}
                                                      className="flex items-start gap-2 text-[13px] text-slate-950"
                                                    >
                                                      <span className="font-bold shrink-0">
                                                        {fmt.badge}
                                                      </span>
                                                      <div className="min-w-0 flex-1">
                                                        <MathText text={fmt.prompt} />
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            )
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {sec.kind === 'pisa' && (
                          <div className="pl-5 sm:pl-7 space-y-3.5">
                            {sec.items.map(({ item, khmerNum }) => {
                              const resolvedOpts = resolveMcqOptions(item);
                              const useFourCols = shouldUseFourColMcq(resolvedOpts);
                              const showItemNumber = sec.items.length > 1;
                              return (
                                <div key={item.id} className="space-y-1.5">
                                  {item.contextPassage && (
                                    <div className="text-[13.5px] text-slate-950 leading-relaxed">
                                      <span className="font-extrabold mr-1.5">ស្ថានភាព ៖</span>
                                      <MathText text={item.contextPassage} />
                                    </div>
                                  )}
                                  {item.prompt && (
                                    <div className="text-[13.5px] text-slate-950 leading-relaxed">
                                      {showItemNumber && (
                                        <span className="font-bold mr-1.5">{khmerNum}.</span>
                                      )}
                                      {item.subItems && item.subItems.length > 0 ? null : (
                                        <span className="font-semibold mr-1.5">
                                          ({toKhmerDigits(item.points)} ពិន្ទុ)
                                        </span>
                                      )}
                                      <MathText text={item.prompt} />
                                    </div>
                                  )}
                                  {resolvedOpts.length > 0 && (
                                    <div
                                      className={`grid gap-x-4 gap-y-1.5 pt-0.5 pl-1 ${
                                        useFourCols
                                          ? 'grid-cols-2 sm:grid-cols-4'
                                          : 'grid-cols-1 sm:grid-cols-2'
                                      }`}
                                    >
                                      {resolvedOpts.map((opt) => (
                                        <div
                                          key={opt.label}
                                          className="flex items-start gap-1.5 text-[13px] text-slate-950"
                                        >
                                          <Square className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-1" />
                                          <span className="font-semibold shrink-0">
                                            {opt.label}.
                                          </span>
                                          <div className="min-w-0">
                                            <MathText text={opt.text} />
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {item.subItems && item.subItems.length > 0 && (
                                    <div className="space-y-1.5 pt-0.5">
                                      {item.subItems.map((sub, si) => {
                                        const fmt = formatNgsSubDisplay(
                                          sub.subLabel,
                                          sub.prompt,
                                          si,
                                          false
                                        );
                                        return (
                                          <div
                                            key={si}
                                            className="flex items-start gap-2 text-[13.5px] text-slate-950"
                                          >
                                            <span className="font-bold shrink-0">{fmt.badge}</span>
                                            <div className="min-w-0 flex-1">
                                              <MathText text={fmt.prompt} />
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* TAB 2: ANSWER KEY & RUBRIC */}
            {previewTab === 'answer' && (
              <div className="max-w-4xl mx-auto space-y-5">
                {generatedPkg.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/70 dark:border-emerald-800/60">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
                          {item.orderLabel} ({item.code})
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {item.cognitiveLevel} · {item.difficulty}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        ពិន្ទុពេញ៖ {toKhmerDigits(item.points)}
                      </span>
                    </div>

                    {item.questionPurpose && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">
                        <span className="font-bold not-italic text-slate-700 dark:text-slate-200">
                          គោលបំណងនៃសំណួរ៖{' '}
                        </span>
                        {item.questionPurpose}
                      </p>
                    )}

                    {item.alternativeSolutionSteps && item.alternativeSolutionSteps.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1.5 rounded-xl bg-white/75 dark:bg-slate-900/50 border border-emerald-200/80 dark:border-emerald-800/60 p-3">
                          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            របៀបទី១៖
                          </div>
                          {item.solutionSteps.map((st, idx) => (
                            <div
                              key={idx}
                              className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed pl-3 border-l-2 border-emerald-400"
                            >
                              <MathText text={st} />
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1.5 rounded-xl bg-white/75 dark:bg-slate-900/50 border border-sky-200/80 dark:border-sky-800/60 p-3">
                          <div className="text-xs font-bold text-sky-800 dark:text-sky-300">
                            របៀបទី២៖
                          </div>
                          {item.alternativeSolutionSteps.map((st, idx) => (
                            <div
                              key={idx}
                              className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed pl-3 border-l-2 border-sky-400"
                            >
                              <MathText text={st} />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          ដំណោះស្រាយលម្អិត៖
                        </div>
                        {item.solutionSteps.map((st, idx) => (
                          <div
                            key={idx}
                            className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed pl-3 border-l-2 border-emerald-400"
                          >
                            <MathText text={st} />
                          </div>
                        ))}
                      </div>
                    )}

                    {item.finalAnswer && (
                      <div className="flex justify-start pt-1">
                        <div className="inline-block rounded-lg bg-white dark:bg-slate-900 border-2 border-slate-800 dark:border-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-900 dark:text-emerald-200 shadow-xs">
                          <MathText text={item.finalAnswer} />
                        </div>
                      </div>
                    )}

                    {item.rubricTiers && item.rubricTiers.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          ការដាក់ពិន្ទុ៖{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                            ({item.rubricTiers.map((t) => toKhmerDigits(t.scoreValue)).join(', ')})
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {item.rubricTiers.map((tier, ti) => (
                            <div
                              key={ti}
                              className="rounded-lg bg-white/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 p-2 text-[11px]"
                            >
                              <div className="font-bold text-indigo-700 dark:text-indigo-300">
                                {tier.label}
                              </div>
                              <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                                {tier.criteria}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: 11-COLUMN BLUEPRINT TABLE */}
            {previewTab === 'blueprint' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-indigo-700 text-white">
                      {[
                        'ល.រ',
                        'កូដ',
                        'សមត្ថភាព / មុខវិជ្ជារង',
                        'ជំពូក/មេរៀន',
                        'លទ្ធផលសិក្សា',
                        'ស្តង់ដា',
                        'ទម្រង់',
                        'កម្រិតគិត (Bloom)',
                        'កម្រិតលំបាក',
                        'រយៈពេល',
                        'ពិន្ទុ',
                      ].map((h) => (
                        <th
                          key={h}
                          className="border border-indigo-600 px-2.5 py-2 text-left font-bold whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {generatedPkg.items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className="odd:bg-white even:bg-slate-50/70 dark:odd:bg-slate-900 dark:even:bg-slate-800/40"
                      >
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 font-bold">
                          {toKhmerDigits(idx + 1)}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 font-mono text-[11px]">
                          {item.code}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2">
                          {item.domain}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2">
                          {item.chapterLesson}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2">
                          {item.learningOutcome}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center">
                          {item.curriculumAlignment === 'standard' ? 'ស្តង់ដា' : 'កម្មវិធី'}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center">
                          {item.format === 'fill_blank'
                            ? 'បំពេញចន្លោះ'
                            : item.format === 'mcq'
                            ? 'ពហុជ្រើសរើស'
                            : 'សរសេរ'}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center">
                          {item.cognitiveLevel}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center">
                          {item.difficulty}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center">
                          {toKhmerDigits(item.durationMinutes)} នាទី
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold">
                          {toKhmerDigits(item.points)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-indigo-50 dark:bg-indigo-950/40 font-extrabold">
                      <td
                        colSpan={9}
                        className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-right"
                      >
                        សរុប ({toKhmerDigits(blueprintTotals.count)} សំណួរ)
                      </td>
                      <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center">
                        {toKhmerDigits(blueprintTotals.duration)} នាទី
                      </td>
                      <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center text-indigo-700 dark:text-indigo-300">
                        {toKhmerDigits(blueprintTotals.points)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 4: SKILL GUIDE */}
            {previewTab === 'guide' && (
              <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
                {SKILL_LEVELS.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 bg-slate-50/50 dark:bg-slate-800/30"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${lvl.accentGradient} text-white flex items-center justify-center`}
                    >
                      {renderLevelIcon(lvl.id, 'w-5 h-5')}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {lvl.label} ({lvl.englishLabel})
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lvl.description}
                    </p>
                    <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 pt-1">
                      លំនាំដើម៖ {toKhmerDigits(lvl.defaultScore)} ពិន្ទុ ·{' '}
                      {toKhmerDigits(lvl.defaultDuration)} នាទី
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Upload / Import Existing Exam Modal */}
      <UploadExamModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        defaults={{
          grade,
          track,
          subject: currentSubject.name,
          examType,
          monthLabel,
          academicYear,
          examSessionDate,
          schoolName,
          authorName,
          authorPhone,
          totalScore,
          durationMinutes,
        }}
        onExamParsed={handleExamUploaded}
      />
    </div>
  );
}

'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Download,
  Printer,
  FileText,
  Copy,
  Check,
  Edit3,
  Eye,
  Plus,
  Trash2,
  Sparkles,
  RefreshCw,
  Image as ImageIcon,
  Award,
  Star,
  X,
  ExternalLink,
  Zap,
  Upload,
  UploadCloud,
  FolderUp,
  FolderOpen,
  Folder,
  BookOpen,
  ImagePlus,
  Wand2,
  Layers,
  Link as LinkIcon,
  Info,
  Loader2,
  Clock,
  AlertCircle,
  PenTool,
  CheckCircle2,
  Sliders,
  Compass,
  ArrowLeftRight,
  History,
  RotateCcw,
  RotateCw,
  Undo2,
  Redo2,
  CheckCheck,
  Pencil,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Save,
  FolderCheck,
} from 'lucide-react';
import { generateStandaloneLessonPlanHTML, generateStandaloneWordDoc, downloadFile } from '@/lib/export-html';
import { downloadLessonPlanDocx } from '@/lib/export-docx';
import { LessonPlanData, LessonGeneralInfo, Step3Exercise, Step3Activity } from '@/types/lesson-plan';
import {
  saveLessonPlanToGradeFolder,
  loadWorkspaceFolders,
  normalizeGradeFolderKey,
  WorkspaceFolder,
} from '@/lib/workspace-folders';
import {
  getStepIllustrations,
  AVAILABLE_DIAGRAMS_CATALOG,
  generateActivityTailoredSvg,
  getMathRealNumberLineDiagram,
  getMathSequencesDiagram,
  getMathUniversalConceptDiagram,
  getDynamicLessonDiagram,
  encodeSvg,
} from '@/lib/step-illustrations';
import { MathText, MathToolbar } from '@/components/MathText';
import { PrintPdfModal } from '@/components/PrintPdfModal';
import { UserProfile, ManagedLessonPlanRecord } from '@/types/auth';
import { LessonDrawingCanvas } from '@/components/LessonDrawingCanvas';
import {
  generatePedagogicalFallbackPlan,
  generateTailoredStep4Package,
  syncExercisesToTeacherAndStudent,
} from '@/lib/pedagogical-generator';
import { generateConcreteMathContent } from '@/lib/presets-math-all-grades';
import { sanitizeLessonPlanText } from '@/lib/exam-math-verifier';
import {
  getLessonsForGradeAndSubject,
  getDetailedSubTopicsForLesson,
  SUBTOPIC_SEPARATOR,
  MAX_SUBTOPICS_PER_SESSION,
  parseSelectedSubTopics,
  getSubTopicLimitFromDuration,
  getDurationForSubTopicCount,
} from '@/lib/curriculum';

export interface HistoryLogEntry {
  id: string;
  timestamp: string;
  dateStr: string;
  title: string;
  source: 'manual' | 'ai' | 'preset' | 'restore';
  badgeLabel: string;
  badgeColor: string;
  lessonTitle: string;
  subTopic: string;
  planSnapshot: LessonPlanData;
}

let historyIdCounter = 0;
function nextHistoryEntryId(ms: number): string {
  historyIdCounter += 1;
  return `hist-${ms}-${historyIdCounter}`;
}

interface LessonSheetViewProps {
  plan: LessonPlanData;
  onUpdatePlan: (updated: LessonPlanData) => void;
  onEnhanceSection?: (sectionName: string, currentContent: string) => Promise<string | null>;
  onOpenPrintModal?: () => void;
  onOpenWorksheetModal?: (tab?: 'worksheet' | 'materials') => void;
  currentUser?: UserProfile;
  planRecord?: ManagedLessonPlanRecord | null;
  onSubmitForReview?: () => void;
  onApprovePlan?: (feedback?: string) => void;
  onOpenFolderModal?: () => void;
  onOpenDocumentRepository?: (grade?: string) => void;
  onOpenWorkspaceFolders?: (folderId?: string) => void;
}

export function LessonSheetView({
  plan,
  onUpdatePlan,
  onEnhanceSection,
  onOpenPrintModal,
  onOpenWorksheetModal,
  currentUser,
  planRecord,
  onSubmitForReview,
  onApprovePlan,
  onOpenFolderModal,
  onOpenDocumentRepository,
  onOpenWorkspaceFolders,
}: LessonSheetViewProps) {
  const [isEditable, setIsEditable] = useState(false);
  const [copied, setCopied] = useState(false);
  const [enhancingKey, setEnhancingKey] = useState<string | null>(null);
  const [imageModalStep, setImageModalStep] = useState<string | null>(null);
  const [imageModalTab, setImageModalTab] = useState<'upload' | 'ai' | 'catalog' | 'url' | 'draw'>('upload');
  const [tempImageUrl, setTempImageUrl] = useState<string>('');
  const [tempImageCaption, setTempImageCaption] = useState<string>('');
  const [drawingInitialImg, setDrawingInitialImg] = useState<string>('');
  const [drawingInitialCaption, setDrawingInitialCaption] = useState<string>('');
  const [isAnnotatingSheet, setIsAnnotatingSheet] = useState<boolean>(false);
  const [isGeneratingAiDiagram, setIsGeneratingAiDiagram] = useState<boolean>(false);
  const [aiDiagramError, setAiDiagramError] = useState<string | null>(null);
  const [aiDiagramSuccess, setAiDiagramSuccess] = useState<boolean>(false);
  const [aiDiagramSource, setAiDiagramSource] = useState<'ai' | 'local' | null>(null);
  const [diagramFeedback, setDiagramFeedback] = useState<string | null>(null);
  const [aiDiagramFocusStyle, setAiDiagramFocusStyle] = useState<
    'auto' | 'geometry' | 'group_work' | 'formula' | 'flow' | 'experiment' | 'compare'
  >('auto');
  const [aiDiagramCustomNote, setAiDiagramCustomNote] = useState<string>('');
  const [catalogSubjectFilter, setCatalogSubjectFilter] = useState<string>('all');
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadFileSize, setUploadFileSize] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showMathToolbar, setShowMathToolbar] = useState<boolean>(false);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);
  const [docxToast, setDocxToast] = useState<string | null>(null);
  const [showStep3SubTopicPicker, setShowStep3SubTopicPicker] = useState<boolean>(false);
  const [step3SubTopicHint, setStep3SubTopicHint] = useState<string | null>(null);

  // Save Lesson Plan to Grade-Level File Modal State
  const [showSaveToGradeModal, setShowSaveToGradeModal] = useState<boolean>(false);
  const [saveFileTitle, setSaveFileTitle] = useState<string>('');
  const [saveFileGrade, setSaveFileGrade] = useState<string>('ថ្នាក់ទី៧');
  const [saveFileSubject, setSaveFileSubject] = useState<string>('គណិតវិទ្យា');
  const [saveTargetFolderId, setSaveTargetFolderId] = useState<string>('auto-grade');
  const [saveFileNotes, setSaveFileNotes] = useState<string>('');
  const [availableLessonFolders, setAvailableLessonFolders] = useState<WorkspaceFolder[]>([]);
  const [isSavingToGradeFolder, setIsSavingToGradeFolder] = useState<boolean>(false);
  const [savedToGradeResult, setSavedToGradeResult] = useState<{
    folderId: string;
    folderName: string;
    fileName: string;
    grade: string;
  } | null>(null);

  const openSaveToGradeModal = () => {
    const g = plan.generalInfo?.grade || 'ថ្នាក់ទី៧';
    const s = plan.generalInfo?.subject || 'គណិតវិទ្យា';
    const defaultTitle = plan.generalInfo?.subTopic
      ? `${plan.generalInfo.lessonTitle || 'កិច្ចតែងការបង្រៀន'} — ${plan.generalInfo.subTopic}`
      : plan.generalInfo?.lessonTitle || 'កិច្ចតែងការបង្រៀន ៥ ជំហាន';
    const defaultNotes = [
      plan.generalInfo?.chapter ? `ជំពូក៖ ${plan.generalInfo.chapter}` : '',
      plan.generalInfo?.duration ? `រយៈពេល៖ ${plan.generalInfo.duration}` : '',
      plan.teacherInfo?.teacherName ? `គ្រូបង្រៀន៖ ${plan.teacherInfo.teacherName}` : '',
    ]
      .filter(Boolean)
      .join(' • ');

    setSaveFileTitle(defaultTitle);
    setSaveFileGrade(g);
    setSaveFileSubject(s);
    setSaveTargetFolderId('auto-grade');
    setSaveFileNotes(defaultNotes);
    setAvailableLessonFolders(loadWorkspaceFolders().filter((f) => f.domain === 'lesson_plan'));
    setSavedToGradeResult(null);
    setShowSaveToGradeModal(true);
  };

  const handleConfirmSaveToGradeFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveFileTitle.trim() || isSavingToGradeFolder) return;
    setIsSavingToGradeFolder(true);
    try {
      const res = await saveLessonPlanToGradeFolder(plan, {
        title: saveFileTitle.trim(),
        grade: saveFileGrade,
        subject: saveFileSubject,
        targetFolderId: saveTargetFolderId,
        notes: saveFileNotes,
        alsoSaveToGradeRepository: true,
      });
      setSavedToGradeResult({
        folderId: res.folder.id,
        folderName: res.folder.name,
        fileName: res.file.fileName || res.file.title,
        grade: res.file.grade || saveFileGrade,
      });
      setDocxToast(`✅ បានរក្សាទុកកិច្ចតែងការចូល File «${res.folder.name}» រួចរាល់!`);
      setTimeout(() => setDocxToast(null), 4000);
    } catch (err) {
      console.error('Save lesson plan to grade folder error:', err);
      setDocxToast('❌ មានបញ្ហាក្នុងការរក្សាទុកកិច្ចតែងការ សូមសាកល្បងម្តងទៀត');
      setTimeout(() => setDocxToast(null), 3500);
    } finally {
      setIsSavingToGradeFolder(false);
    }
  };

  // History Log, Undo & Redo state
  const [history, setHistory] = useState<HistoryLogEntry[]>(() => [
    {
      id: 'hist-init',
      timestamp: new Date().toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' }),
      dateStr: new Date().toLocaleDateString('km-KH'),
      title: `កំណែដើមនៃកិច្ចតែងការ (${plan.generalInfo?.lessonTitle || 'មេរៀន'})`,
      source: 'preset',
      badgeLabel: '📋 កំណែដើម',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200',
      lessonTitle: plan.generalInfo?.lessonTitle || '',
      subTopic: plan.generalInfo?.subTopic || '',
      planSnapshot: JSON.parse(JSON.stringify(plan)),
    },
  ]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState<boolean>(false);
  const [historyToast, setHistoryToast] = useState<string | null>(null);

  const DEFAULT_LUNAR_DATE = 'ថ្ងៃ         ខែ         ឆ្នាំមមីអដ្ឋស័ក ព.ស.២៥៧០';
  const DEFAULT_SOLAR_DATE = 'ស្គន់, ថ្ងៃទី     ខែ   ធ្នូ   ឆ្នាំ ២០២៦';

  // Signatures quick-edit modal state
  const [showSignaturesModal, setShowSignaturesModal] = useState<boolean>(false);
  const [tempPrincipalName, setTempPrincipalName] = useState<string>('');
  const [tempTechnicalTeamHead, setTempTechnicalTeamHead] = useState<string>('');
  const [tempTeacherName, setTempTeacherName] = useState<string>('');
  const [tempSchoolName, setTempSchoolName] = useState<string>('');
  const [tempLunarDate, setTempLunarDate] = useState<string>('');
  const [tempDate, setTempDate] = useState<string>('');

  const openSignaturesModal = () => {
    setTempPrincipalName(plan.teacherInfo.principalName || '');
    setTempTechnicalTeamHead(plan.teacherInfo.headOfTechnicalTeam || '');
    setTempTeacherName(plan.teacherInfo.teacherName || '');
    setTempSchoolName(plan.teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)');
    setTempLunarDate(plan.teacherInfo.lunarDateKhmer || DEFAULT_LUNAR_DATE);
    setTempDate(plan.teacherInfo.date || DEFAULT_SOLAR_DATE);
    setShowSignaturesModal(true);
  };

  const saveSignaturesModal = () => {
    setPendingAction(`កែសម្រួលកាលបរិច្ឆេទ និងហត្ថលេខា ៣ ភាគី`);
    onUpdatePlan({
      ...plan,
      teacherInfo: {
        ...plan.teacherInfo,
        principalName: tempPrincipalName,
        headOfTechnicalTeam: tempTechnicalTeamHead,
        teacherName: tempTeacherName,
        schoolName: tempSchoolName,
        lunarDateKhmer: tempLunarDate,
        date: tempDate,
      },
    });
    setShowSignaturesModal(false);
    setHistoryToast('🎉 បានរក្សាទុកការកែប្រែកាលបរិច្ឆេទ និងហត្ថលេខាជោគជ័យ!');
    setTimeout(() => setHistoryToast(null), 3000);
  };

  const lastRecordedPlanJsonRef = useRef<string>(JSON.stringify(plan));
  const isTimeTravelingRef = useRef<boolean>(false);
  const pendingActionRef = useRef<{ title: string; source: 'manual' | 'ai' | 'preset' | 'restore' } | null>(null);

  const setPendingAction = (title: string | null, source: 'manual' | 'ai' | 'preset' | 'restore' = 'manual') => {
    if (!title) {
      pendingActionRef.current = null;
    } else {
      pendingActionRef.current = { title, source };
    }
  };

  // Synchronize history whenever plan changes
  useEffect(() => {
    const currentJson = JSON.stringify(plan);
    if (isTimeTravelingRef.current) {
      isTimeTravelingRef.current = false;
      lastRecordedPlanJsonRef.current = currentJson;
      return;
    }

    if (currentJson !== lastRecordedPlanJsonRef.current) {
      const action = pendingActionRef.current || {
        title: enhancingKey ? `កែលម្អដោយ AI៖ ${enhancingKey}` : `កែសម្រួល៖ ${plan.generalInfo?.lessonTitle || 'មេរៀន'}`,
        source: enhancingKey ? 'ai' : 'manual',
      };
      pendingActionRef.current = null;

      const now = new Date();
      const timeStr = now.toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) || now.toLocaleTimeString();
      const dateStr = now.toLocaleDateString('km-KH') || now.toLocaleDateString();

      const newEntry: HistoryLogEntry = {
        id: nextHistoryEntryId(now.getTime()),
        timestamp: timeStr,
        dateStr,
        title: action.title,
        source: action.source,
        badgeLabel: action.source === 'ai' ? '🤖 AI កែលម្អ' : action.source === 'restore' ? '🔄 ស្ដារកំណែ' : action.source === 'preset' ? '📋 គំរូ' : '✏️ កែដោយដៃ',
        badgeColor: action.source === 'ai' ? 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950 dark:text-purple-300' : action.source === 'restore' ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300',
        lessonTitle: plan.generalInfo?.lessonTitle || '',
        subTopic: plan.generalInfo?.subTopic || '',
        planSnapshot: JSON.parse(currentJson),
      };

      setHistory((prev) => {
        const nextSlice = prev.slice(0, currentIndex + 1);
        const nextHist = [...nextSlice, newEntry].slice(-50);
        return nextHist;
      });
      setCurrentIndex((prev) => prev + 1);
      lastRecordedPlanJsonRef.current = currentJson;
    }
  }, [plan, currentIndex, enhancingKey]);

  const handleUndo = useCallback(() => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      const target = history[prevIdx];
      isTimeTravelingRef.current = true;
      setCurrentIndex(prevIdx);
      onUpdatePlan(target.planSnapshot);
      setHistoryToast(`បានត្រឡប់ក្រោយ (Undo) ទៅកាន់៖ ${target.title}`);
      setTimeout(() => setHistoryToast(null), 3000);
    }
  }, [currentIndex, history, onUpdatePlan]);

  const handleRedo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      const nextIdx = currentIndex + 1;
      const target = history[nextIdx];
      isTimeTravelingRef.current = true;
      setCurrentIndex(nextIdx);
      onUpdatePlan(target.planSnapshot);
      setHistoryToast(`បានទៅមុខវិញ (Redo) ទៅកាន់៖ ${target.title}`);
      setTimeout(() => setHistoryToast(null), 3000);
    }
  }, [currentIndex, history, onUpdatePlan]);

  const handleRestore = (index: number) => {
    if (index >= 0 && index < history.length) {
      const target = history[index];
      isTimeTravelingRef.current = true;
      setCurrentIndex(index);
      onUpdatePlan(target.planSnapshot);
      setHistoryToast(`🎉 បានស្ដារកំណែ៖ ${target.title}`);
      setTimeout(() => setHistoryToast(null), 3000);
    }
  };

  const handleClearHistory = () => {
    const currentEntry: HistoryLogEntry = {
      id: `hist-clean-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' }),
      dateStr: new Date().toLocaleDateString('km-KH'),
      title: `កំណែបច្ចុប្បន្ន (${plan.generalInfo?.lessonTitle || 'មេរៀន'})`,
      source: 'preset',
      badgeLabel: '📋 កំណែបច្ចុប្បន្ន',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200',
      lessonTitle: plan.generalInfo?.lessonTitle || '',
      subTopic: plan.generalInfo?.subTopic || '',
      planSnapshot: JSON.parse(JSON.stringify(plan)),
    };
    setHistory([currentEntry]);
    setCurrentIndex(0);
    setHistoryToast('បានសម្អាតប្រវត្តិនៃការកែសម្រួលចាស់ៗរួចរាល់!');
    setTimeout(() => setHistoryToast(null), 3000);
  };

  // Keyboard shortcut listener for Ctrl+Z and Ctrl+Y
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          if (!isInput) {
            e.preventDefault();
            handleRedo();
          }
        } else {
          if (!isInput) {
            e.preventDefault();
            handleUndo();
          }
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (!isInput) {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleRedo, handleUndo]);

  const { teacherInfo, generalInfo, objectives, materials, steps, assessment, selfReflection } =
    plan;

  const isMathSubject = (generalInfo?.subject || '').includes('គណិត');

  // Available detailed sub-topics for current lesson (for 1-or-2 point selector in Step 3)
  const step3AvailableSubTopics = useMemo(() => {
    const lessons = getLessonsForGradeAndSubject(generalInfo.grade || '', generalInfo.subject || '');
    const title = generalInfo.lessonTitle || '';
    const chapter = generalInfo.chapter || '';
    const matchedLesson =
      lessons.find((l) => l.lessonTitle === title) ||
      lessons.find((l) => title && (l.lessonTitle.includes(title) || title.includes(l.lessonTitle))) ||
      lessons.find((l) => chapter && l.chapter === chapter) ||
      lessons[0] ||
      null;
    return getDetailedSubTopicsForLesson(
      matchedLesson,
      generalInfo.lessonTitle,
      generalInfo.grade,
      generalInfo.subject
    );
  }, [generalInfo.grade, generalInfo.subject, generalInfo.lessonTitle, generalInfo.chapter]);

  const step3SelectedSubTopics = useMemo(
    () => parseSelectedSubTopics(generalInfo.subTopic),
    [generalInfo.subTopic]
  );

  const step3SubTopicCount: 1 | 2 =
    step3SelectedSubTopics.length >= 2
      ? 2
      : step3SelectedSubTopics.length === 1
      ? 1
      : getSubTopicLimitFromDuration(generalInfo.duration);

  const applyStep3SubTopics = (
    nextItems: string[],
    nextDuration?: string,
    actionLabel?: string
  ) => {
    const cleaned = Array.from(new Set(nextItems.map((s) => s.trim()).filter(Boolean))).slice(
      0,
      MAX_SUBTOPICS_PER_SESSION
    );
    if (cleaned.length === 0) return;
    const joined = cleaned.join(SUBTOPIC_SEPARATOR);
    const nextGeneralInfo: LessonGeneralInfo = {
      ...generalInfo,
      subTopic: joined,
      ...(nextDuration ? { duration: nextDuration } : {}),
    };
    const refreshed = generatePedagogicalFallbackPlan(teacherInfo, nextGeneralInfo);
    setPendingAction(
      actionLabel || `ប្តូរចំណងជើងរង (${cleaned.length} ចំណុច)`,
      'manual'
    );
    onUpdatePlan({
      ...refreshed,
      materials: plan.materials,
      documentFolder: plan.documentFolder,
    });
  };

  const handleStep3SelectCount = (count: 1 | 2) => {
    setStep3SubTopicHint(null);
    const nextDuration = getDurationForSubTopicCount(count, generalInfo?.duration);
    if (step3SelectedSubTopics.length > count) {
      applyStep3SubTopics(
        step3SelectedSubTopics.slice(0, count),
        nextDuration,
        `កំណត់ចំណងជើងរង ${count} ចំណុច`
      );
      return;
    }
    if (step3SelectedSubTopics.length < count && step3AvailableSubTopics.length > 0) {
      const firstItem = step3SelectedSubTopics[0];
      const startIdx = firstItem ? Math.max(0, step3AvailableSubTopics.indexOf(firstItem)) : 0;
      const merged = firstItem ? [firstItem] : [];
      for (let i = startIdx; i < step3AvailableSubTopics.length && merged.length < count; i++) {
        if (!merged.includes(step3AvailableSubTopics[i])) {
          merged.push(step3AvailableSubTopics[i]);
        }
      }
      for (let i = 0; i < step3AvailableSubTopics.length && merged.length < count; i++) {
        if (!merged.includes(step3AvailableSubTopics[i])) {
          merged.push(step3AvailableSubTopics[i]);
        }
      }
      applyStep3SubTopics(merged, nextDuration, `កំណត់ចំណងជើងរង ${count} ចំណុច`);
      return;
    }
    if (step3SelectedSubTopics.length > 0) {
      applyStep3SubTopics(
        step3SelectedSubTopics,
        nextDuration,
        `កំណត់ចំណងជើងរង ${count} ចំណុច`
      );
    } else if (step3AvailableSubTopics.length > 0) {
      applyStep3SubTopics(
        step3AvailableSubTopics.slice(0, count),
        nextDuration,
        `កំណត់ចំណងជើងរង ${count} ចំណុច`
      );
    }
  };

  const handleStep3ToggleSubTopic = (st: string) => {
    setStep3SubTopicHint(null);
    const existingIdx = step3SelectedSubTopics.indexOf(st);
    if (existingIdx !== -1) {
      if (step3SelectedSubTopics.length <= 1) {
        setStep3SubTopicHint('ត្រូវរក្សាយ៉ាងតិច ១ ចំណុច (អាចជ្រើសម្ដង ១ ឬ ២ ចំណុច)');
        return;
      }
      const next = step3SelectedSubTopics.filter((item) => item !== st);
      const nextDuration = getDurationForSubTopicCount(
        next.length >= 2 ? 2 : 1,
        generalInfo?.duration
      );
      applyStep3SubTopics(next, nextDuration);
      return;
    }
    if (step3SelectedSubTopics.length >= MAX_SUBTOPICS_PER_SESSION) {
      setStep3SubTopicHint(
        'ជ្រើសបានអតិបរមា ២ ចំណុច (ម្ដង ១ ចំណុច ឬ ២ ចំណុច) — សូមចុចដក ១ ចំណុចចេញមុននឹងជ្រើសបន្ថែម'
      );
      return;
    }
    const next = [...step3SelectedSubTopics, st];
    const nextDuration = getDurationForSubTopicCount(
      next.length >= 2 ? 2 : 1,
      generalInfo?.duration
    );
    applyStep3SubTopics(next, nextDuration);
  };

  const handleStep3StepThrough = (direction: -1 | 1) => {
    setStep3SubTopicHint(null);
    if (step3AvailableSubTopics.length <= 1) return;
    const count: 1 | 2 = step3SelectedSubTopics.length >= 2 ? 2 : 1;
    const total = step3AvailableSubTopics.length;
    const currentAnchor = step3SelectedSubTopics[0];
    const currentIdx = currentAnchor ? step3AvailableSubTopics.indexOf(currentAnchor) : 0;
    const safeIdx = currentIdx >= 0 ? currentIdx : 0;
    const nextStartIdx =
      direction === 1
        ? (safeIdx + count) % total
        : (safeIdx - count + total) % total;
    const picked: string[] = [];
    for (let offset = 0; offset < Math.min(count, total); offset++) {
      const candidate = step3AvailableSubTopics[(nextStartIdx + offset) % total];
      if (!picked.includes(candidate)) picked.push(candidate);
    }
    const nextDuration = getDurationForSubTopicCount(count, generalInfo?.duration);
    applyStep3SubTopics(
      picked,
      nextDuration,
      `ប្តូរចំណងជើងរង${direction === 1 ? 'បន្ទាប់' : 'មុន'} (${picked.length} ចំណុច)`
    );
  };

  const fullLessonTopicStr = (
    (generalInfo?.subject || '') + ' ' +
    (generalInfo?.chapter || '') + ' ' +
    (generalInfo?.lessonTitle || '') + ' ' +
    (generalInfo?.subTopic || '')
  ).toLowerCase();

  const isNumberLineLesson =
    fullLessonTopicStr.includes('អ័ក្សចំនួន') ||
    fullLessonTopicStr.includes('អក្សចំនួន') ||
    fullLessonTopicStr.includes('បន្ទាត់ចំនួន') ||
    fullLessonTopicStr.includes('បន្ទាត់ចំនួនពិត') ||
    fullLessonTopicStr.includes('រ៉ឺឡាទីវ') ||
    fullLessonTopicStr.includes('រ៉ឺឡាទីប') ||
    fullLessonTopicStr.includes('រឺឡាទីវ') ||
    fullLessonTopicStr.includes('រឺឡាទីប') ||
    fullLessonTopicStr.includes('ចំនួនគត់រ៉ឺឡាទី') ||
    fullLessonTopicStr.includes('number line');

  const isSequencesLesson =
    fullLessonTopicStr.includes('ស្វ៊ីត') ||
    fullLessonTopicStr.includes('នព្វន្ត') ||
    fullLessonTopicStr.includes('ផលសងរួម') ||
    fullLessonTopicStr.includes('ផលសង្ខេប') ||
    fullLessonTopicStr.includes('កូទី') ||
    fullLessonTopicStr.includes('u_n') ||
    fullLessonTopicStr.includes('sequence');

  // Matched pedagogical diagram description for the current lesson
  const getMatchedDiagramInfo = () => {
    const sLow = (generalInfo?.subject || '').toLowerCase();
    if (isSequencesLesson) {
      return {
        icon: '📊',
        name: 'ដ្យាក្រាមស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ (Sequences & Series)',
        badge: 'គណិតវិទ្យា',
        detail: 'ស្វ៊ីតនព្វន្ត un=u1+(n-1)d, ផលសងរួម d, ស្វ៊ីតធរណីមាត្រ un=u1·qⁿ⁻¹, ផលធៀបរួម q, ផលបូក Sn',
        applyFn: applySequencesDiagram,
      };
    }
    if (isNumberLineLesson) {
      return {
        icon: '📏',
        name: 'គំនូសបន្ទាត់ចំនួនពិត (Real Number Line Axis)',
        badge: 'គណិតវិទ្យាថ្នាក់ទី៧',
        detail: 'អ័ក្ស x\'Ox, ព្រួញសងខាង, គល់ ០, ចំនួនអវិជ្ជមាន (-) ខាងឆ្វេង, ចំនួនវិជ្ជមាន (+) ខាងស្តាំ, ចម្ងាយស្មើគ្នា និងចំនួនផ្ទុយ',
        applyFn: applyRealNumberLineDiagram,
      };
    }
    if (sLow.includes('រូប') || sLow.includes('physic')) {
      return {
        icon: '⚡',
        name: 'ដ្យាក្រាមរូបវិទ្យា (Physics Laws & Vectors)',
        badge: 'រូបវិទ្យា',
        detail: 'កម្លាំង F=ma, ច្បាប់ញូតុន, ចលនា, សៀគ្វីអគ្គិសនី, កម្តៅ ឬអុបទិច',
        applyFn: resetToDefaultDiagram,
      };
    }
    if (sLow.includes('គីមី') || sLow.includes('chem')) {
      return {
        icon: '🧪',
        name: 'ដ្យាក្រាមគីមីវិទ្យា (Chemical Equations & pH)',
        badge: 'គីមីវិទ្យា',
        detail: 'សមីការគីមីសមតុល្យ, គំរូម៉ូលេគុល, ឬមាត្រដ្ឋាន pH អាស៊ីត-បាស',
        applyFn: resetToDefaultDiagram,
      };
    }
    if (sLow.includes('ជីវ') || sLow.includes('bio')) {
      return {
        icon: '🔬',
        name: 'ដ្យាក្រាមជីវវិទ្យា (Cells & Genetics)',
        badge: 'ជីវវិទ្យា',
        detail: 'រចនាសម្ព័ន្ធកោសិកា, ស្នូល, ឬពន្ធុវិទ្យាច្បាប់មែនដែល F1, F2',
        applyFn: resetToDefaultDiagram,
      };
    }
    if (sLow.includes('ផែនដី') || sLow.includes('ភូមិ')) {
      return {
        icon: '🌍',
        name: 'ដ្យាក្រាមផែនដីវិទ្យា/ភូមិវិទ្យា (Water Cycle & Earth)',
        badge: 'ផែនដីវិទ្យា',
        detail: 'វដ្តទឹកក្នុងធម្មជាតិ, ស្រទាប់ផែនដី, ឬបរិយាកាស',
        applyFn: resetToDefaultDiagram,
      };
    }
    if (sLow.includes('ខ្មែរ') || sLow.includes('អក្សរ') || sLow.includes('តែង')) {
      return {
        icon: '📖',
        name: 'ដ្យាក្រាមអក្សរសិល្ប៍ខ្មែរ (Literature & Essay)',
        badge: 'ភាសាខ្មែរ',
        detail: 'រចនាសម្ព័ន្ធដំណើររឿង, តួអង្គ, ជម្លោះ, ឬរចនាសម្ព័ន្ធតែងសេចក្តី',
        applyFn: resetToDefaultDiagram,
      };
    }
    return {
      icon: '🎯',
      name: 'ដ្យាក្រាមខ្លឹមសារគោល និងរូបមន្តគន្លឹះ (Core Concept)',
      badge: generalInfo?.subject || 'គរុកោសល្យ',
      detail: 'និយមន័យ ទ្រឹស្តីបទ និងគំរូតំណាងវិទ្យាសាស្ត្រតាមកម្មវិធីសិក្សា',
      applyFn: applyCoreConceptDiagram,
    };
  };

  // Auto-upgrade legacy generic 3-card diagram placeholders in lesson steps to actual accurate diagrams
  useEffect(() => {
    const isOldGeneric = (url?: string) => {
      if (!url) return false;
      try {
        const decoded = decodeURIComponent(url);
        return (
          decoded.includes('ខ្លឹមសារមេរៀន') ||
          decoded.includes('សកម្មភាពគ្រូ') ||
          decoded.includes('សកម្មភាពសិស្ស') ||
          decoded.includes('គំរូតំណាង') ||
          decoded.includes('cardShadow') ||
          decoded.includes('boxGrad')
        );
      } catch {
        return url.includes('ខ្លឹមសារមេរៀន') || url.includes('cardShadow');
      }
    };

    let needsUpdate = false;
    let updatedSteps = { ...steps };

    // Upgrade step3ImageUrl if it has old generic preview or if it's number line without axis
    if (
      steps.step3ImageUrl &&
      (isOldGeneric(steps.step3ImageUrl) ||
        (isNumberLineLesson && !steps.step3ImageUrl.includes('x%27Ox') && !steps.step3ImageUrl.includes("x'Ox")))
    ) {
      const tailoredSvg = isNumberLineLesson
        ? getMathRealNumberLineDiagram()
        : isSequencesLesson
        ? getMathSequencesDiagram()
        : generateActivityTailoredSvg({
            subject: generalInfo.subject,
            grade: generalInfo.grade,
            chapter: generalInfo.chapter,
            lessonTitle: generalInfo.lessonTitle,
            subTopic: generalInfo.subTopic,
            stepKey: 'step3',
            stepName: 'ជំហានទី៣៖ មេរៀនថ្មី & PISA',
          });
      updatedSteps.step3ImageUrl = encodeSvg(tailoredSvg);
      updatedSteps.step3ImageCaption = isNumberLineLesson
        ? 'ដ្យាក្រាមគណិតវិទ្យា៖ សញ្ញាណនៃចំនួនគត់រ៉ឺឡាទីវនៅលើអ័ក្សចំនួន (បន្ទាត់ចំនួនពិត)'
        : isSequencesLesson
        ? 'ដ្យាក្រាមគណិតវិទ្យា៖ ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ (Sequences & Series)'
        : steps.step3ImageCaption || `ដ្យាក្រាមគរុកោសល្យ៖ ${generalInfo.subTopic || generalInfo.lessonTitle}`;
      needsUpdate = true;
    }

    // Upgrade activities inside step3
    if (steps.step3 && Array.isArray(steps.step3)) {
      let updatedActs = [...steps.step3];
      let actsChanged = false;
      updatedActs = updatedActs.map((act, idx) => {
        if (
          act.imageUrl &&
          (isOldGeneric(act.imageUrl) ||
            (isNumberLineLesson && !act.imageUrl.includes('x%27Ox') && !act.imageUrl.includes("x'Ox")))
        ) {
          const tailoredSvg = isNumberLineLesson
            ? getMathRealNumberLineDiagram()
            : isSequencesLesson
            ? getMathSequencesDiagram()
            : generateActivityTailoredSvg({
                subject: generalInfo.subject,
                grade: generalInfo.grade,
                chapter: generalInfo.chapter,
                lessonTitle: generalInfo.lessonTitle,
                subTopic: generalInfo.subTopic,
                stepKey: `step3_act_${idx}`,
                stepName: `ជំហានទី៣ (សកម្មភាពទី ${idx + 1})`,
                activityTitle: act.activityTitle,
                lessonContent: act.content,
              });
          actsChanged = true;
          return {
            ...act,
            imageUrl: encodeSvg(tailoredSvg),
            imageCaption: isNumberLineLesson
              ? 'ដ្យាក្រាមគណិតវិទ្យា៖ សញ្ញាណនៃចំនួនគត់រ៉ឺឡាទីវនៅលើអ័ក្សចំនួន (បន្ទាត់ចំនួនពិត)'
              : isSequencesLesson
              ? 'ដ្យាក្រាមគណិតវិទ្យា៖ ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ (Sequences & Series)'
              : act.imageCaption || `ដ្យាក្រាមគរុកោសល្យ៖ ${act.activityTitle}`,
          };
        }
        return act;
      });
      if (actsChanged) {
        updatedSteps.step3 = updatedActs;
        needsUpdate = true;
      }
    }

    // Auto-populate concrete, solvable math exercises (Step 3 top 3 cards, Step 3 activities, and Step 4)
    const isMathSubject =
      generalInfo?.subject?.includes('គណិត') ||
      generalInfo?.subject?.toLowerCase().includes('math');

    if (isMathSubject) {
      const isGenericEx = (q?: string, h?: string) =>
        !q ||
        q.includes('គណនា និងដោះស្រាយលំហាត់មូលដ្ឋានលើ') ||
        q.includes('ដោះស្រាយលំហាត់កម្រិតមធ្យមទាក់ទងនឹង') ||
        q.includes('អនុវត្តរូបមន្តគន្លឹះដើម្បីទាញរកតម្លៃពិតប្រាកដ') ||
        q.includes('សំណួរលំហាត់ថ្មី') ||
        q.includes('វិភាគលក្ខខណ្ឌ និងអនុវត្តជំហានដោះស្រាយ') ||
        q.includes('នៅក្នុងជីវភាពរស់នៅជាក់ស្តែង ការប្រើប្រាស់ចំណេះដឹង') ||
        (h && h.includes('បំប្លែងកន្សោមគណិតវិទ្យា និងផ្ទៀងផ្ទាត់លក្ខខណ្ឌចម្លើយ'));

      const hasGenericStep3Ex =
        !steps.step3Exercises ||
        steps.step3Exercises.length === 0 ||
        steps.step3Exercises.some((ex) => isGenericEx(ex.question, ex.solutionHint));

      const hasGenericActivities =
        !steps.step3 ||
        steps.step3.length < 3 ||
        steps.step3.some(
          (act) =>
            !act.exercise ||
            isGenericEx(act.exercise.question, act.exercise.solutionHint) ||
            act.teacherActivity?.includes('• លើកឧទាហរណ៍ជាក់ស្តែងទាក់ទងនឹង') ||
            act.studentActivity?.includes('• រួមគ្នាដោះស្រាយលំហាត់ទី២ លើកិច្ចសហការក្រុម')
        );

      const hasGenericStep4 =
        !steps.step4?.exercises ||
        steps.step4.exercises.length === 0 ||
        steps.step4.exercises.some(
          (ex) =>
            ex.includes('លំហាត់អនុវត្តផ្ទាល់មាត់កម្រិតសាមញ្ញ') ||
            ex.includes('បញ្ជាក់លក្ខណៈ និងរូបមន្ត') ||
            ex.includes('លំហាត់អនុវត្តន៍ទី')
        );

      if (hasGenericStep3Ex || hasGenericActivities || hasGenericStep4) {
        const concrete = generateConcreteMathContent(generalInfo, generalInfo?.grade || '');

        if (hasGenericStep3Ex && concrete.step3Exercises?.length) {
          updatedSteps.step3Exercises = concrete.step3Exercises.map((e) => ({ ...e }));
          needsUpdate = true;
        }

        if (hasGenericActivities && concrete.activities?.length) {
          updatedSteps.step3 = concrete.activities.map((a) => ({ ...a }));
          needsUpdate = true;
        }

        if (hasGenericStep4 && concrete.step4) {
          updatedSteps.step4 = {
            ...steps.step4,
            time: concrete.step4.time || steps.step4.time || '៨ នាទី',
            content: concrete.step4.content,
            teacherActivity: concrete.step4.teacherActivity,
            studentActivity: concrete.step4.studentActivity,
            exercises: [...concrete.step4.exercises],
          };
          needsUpdate = true;
        }
      }
    }

    if (needsUpdate) {
      onUpdatePlan({ ...plan, steps: updatedSteps });
    }
  }, [plan.id, generalInfo?.subject, generalInfo?.grade, generalInfo?.chapter, generalInfo?.lessonTitle, generalInfo?.subTopic, isNumberLineLesson, isSequencesLesson]);

  // Open Image modal with intelligent lesson content verification
  const openImageModal = (stepKey: string, currentUrl?: string, currentCaption?: string) => {
    setImageModalStep(stepKey);

    const isOldGenericCards =
      !currentUrl ||
      (() => {
        try {
          const decoded = decodeURIComponent(currentUrl);
          return (
            decoded.includes('ខ្លឹមសារមេរៀន') ||
            decoded.includes('គំរូតំណាង') ||
            decoded.includes('សកម្មភាពគ្រូ') ||
            decoded.includes('សកម្មភាពសិស្ស') ||
            decoded.includes('ដំណាក់កាលទី') ||
            decoded.includes('cardShadow') ||
            decoded.includes('boxGrad')
          );
        } catch {
          return (
            currentUrl.includes('ខ្លឹមសារមេរៀន') ||
            currentUrl.includes('សកម្មភាព') ||
            currentUrl.includes('គំរូតំណាង') ||
            currentUrl.includes('cardShadow')
          );
        }
      })();

    // Extract exact step details
    const detail = getStepFullDetail(stepKey);

    // Compute tailored SVG for this lesson immediately
    const tailoredSvg = isNumberLineLesson
      ? getMathRealNumberLineDiagram()
      : isSequencesLesson
      ? getMathSequencesDiagram()
      : generateActivityTailoredSvg({
          subject: generalInfo.subject,
          grade: generalInfo.grade,
          chapter: generalInfo.chapter,
          lessonTitle: generalInfo.lessonTitle,
          subTopic: generalInfo.subTopic,
          stepKey,
          stepName: detail.stepName,
          activityTitle: detail.activityTitle,
          lessonContent: detail.lessonContent,
          teacherActivity: detail.teacherActivity,
          studentActivity: detail.studentActivity,
          exerciseQuestion: detail.exerciseQuestion,
        });

    const tailoredUrl = encodeSvg(tailoredSvg);
    let tailoredCaption = currentCaption || '';
    if (!tailoredCaption || isOldGenericCards) {
      if (isSequencesLesson) {
        tailoredCaption = 'ដ្យាក្រាមគណិតវិទ្យា៖ ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ (Sequences & Series)';
      } else if (isNumberLineLesson) {
        tailoredCaption = 'ដ្យាក្រាមគណិតវិទ្យា៖ សញ្ញាណនៃចំនួនគត់រ៉ឺឡាទីវនៅលើអ័ក្សចំនួន (បន្ទាត់ចំនួនពិត)';
      } else {
        tailoredCaption = `ដ្យាក្រាមគរុកោសល្យ៖ ${detail.activityTitle || generalInfo.subTopic || generalInfo.lessonTitle}`;
      }
    }

    // If current image is missing or old generic cards, load the tailored diagram right away
    if (!currentUrl || isOldGenericCards) {
      setTempImageUrl(tailoredUrl);
      setTempImageCaption(tailoredCaption);
      setDrawingInitialImg(tailoredUrl);
      setDrawingInitialCaption(tailoredCaption);
    } else {
      setTempImageUrl(currentUrl);
      setTempImageCaption(currentCaption || tailoredCaption);
      setDrawingInitialImg(currentUrl);
      setDrawingInitialCaption(currentCaption || tailoredCaption);
    }

    setUploadFileName('');
    setUploadFileSize('');
    setAiDiagramError(null);
    setAiDiagramSuccess(false);
    setAiDiagramCustomNote('');
    setAiDiagramFocusStyle('auto');
    // Always default to AI / Lesson Diagram Generator so teacher inspects lesson first!
    setImageModalTab('ai');

    // Default catalog filter to match current lesson's subject
    const subj = (generalInfo?.subject || '').toLowerCase();
    if (subj.includes('គណិត')) {
      setCatalogSubjectFilter('គណិតវិទ្យា');
    } else if (subj.includes('រូប')) {
      setCatalogSubjectFilter('រូបវិទ្យា');
    } else if (subj.includes('គីមី')) {
      setCatalogSubjectFilter('គីមីវិទ្យា');
    } else if (subj.includes('ជីវ')) {
      setCatalogSubjectFilter('ជីវវិទ្យា');
    } else if (subj.includes('ផែនដី') || subj.includes('ភូមិ')) {
      setCatalogSubjectFilter('ផែនដីវិទ្យា / ភូមិវិទ្យា');
    } else if (subj.includes('ខ្មែរ')) {
      setCatalogSubjectFilter('ភាសាខ្មែរ');
    } else {
      setCatalogSubjectFilter('all');
    }
  };

  const getStepName = (stepKey: string | null) => {
    if (!stepKey) return '';
    if (stepKey === 'step1') return 'ជំហានទី១៖ រដ្ឋបាលថ្នាក់';
    if (stepKey === 'step2') return 'ជំហានទី២៖ រំឭកមេរៀនចាស់';
    if (stepKey === 'step3') return 'ជំហានទី៣៖ មេរៀនថ្មី & PISA';
    if (stepKey === 'step4') return 'ជំហានទី៤៖ ពង្រឹងចំណេះដឹង';
    if (stepKey === 'step5') return 'ជំហានទី៥៖ កិច្ចការផ្ទះ & បណ្តាំផ្ញើ';
    if (stepKey.startsWith('step3_act_')) {
      const idx = parseInt(stepKey.replace('step3_act_', ''), 10);
      return `សកម្មភាពទី ${idx + 1} នៃជំហានទី៣`;
    }
    return stepKey;
  };

  // Comprehensive Step & Activity Detail extractor for precise diagram generation
  const getStepFullDetail = (stepKey: string | null) => {
    if (!stepKey) {
      return {
        stepKey: '',
        stepName: 'ជំហានបង្រៀន',
        activityTitle: generalInfo.subTopic || generalInfo.lessonTitle || 'សកម្មភាពមេរៀន',
        lessonContent: '',
        teacherActivity: '',
        studentActivity: '',
        exerciseQuestion: '',
        exerciseHint: '',
      };
    }

    if (stepKey.startsWith('step3_act_')) {
      const idx = parseInt(stepKey.replace('step3_act_', ''), 10);
      const act = steps.step3[idx];
      return {
        stepKey,
        stepName: `ជំហានទី៣ (សកម្មភាពទី ${idx + 1})`,
        activityTitle: act?.activityTitle || `សកម្មភាពទី ${idx + 1}`,
        lessonContent: act?.content || '',
        teacherActivity: act?.teacherActivity || '',
        studentActivity: act?.studentActivity || '',
        exerciseQuestion: act?.exercise?.question || '',
        exerciseHint: act?.exercise?.solutionHint || '',
      };
    }

    if (stepKey === 'step3') {
      return {
        stepKey,
        stepName: 'ជំហានទី៣៖ មេរៀនថ្មី & PISA',
        activityTitle: 'បង្រៀនខ្លឹមសារមេរៀនថ្មី និងសកម្មភាព PISA',
        lessonContent: steps.step3.map((a, i) => `សកម្មភាព ${i + 1} (${a.activityTitle}): ${a.content}`).join('\n\n'),
        teacherActivity: steps.step3.map((a, i) => `[សកម្មភាព ${i + 1}] ${a.teacherActivity}`).join('\n'),
        studentActivity: steps.step3.map((a, i) => `[សកម្មភាព ${i + 1}] ${a.studentActivity}`).join('\n'),
        exerciseQuestion: steps.step3Exercises?.map((e) => `${e.title}: ${e.question}`).join('\n') || '',
        exerciseHint: steps.step3Exercises?.map((e) => e.solutionHint).filter(Boolean).join('\n') || '',
      };
    }

    if (stepKey === 'step2') {
      return {
        stepKey,
        stepName: 'ជំហានទី២៖ រំឭកមេរៀនចាស់',
        activityTitle: 'រំឭកចំណេះដឹងគ្រឹះ និងភ្ជាប់ទៅមេរៀនថ្មី',
        lessonContent: steps.step2.content,
        teacherActivity: steps.step2.teacherActivity,
        studentActivity: steps.step2.studentActivity,
        exerciseQuestion: steps.step2.exercises?.join('\n') || '',
        exerciseHint: '',
      };
    }

    if (stepKey === 'step4') {
      return {
        stepKey,
        stepName: 'ជំហានទី៤៖ ពង្រឹងចំណេះដឹង',
        activityTitle: 'ពង្រឹងពុទ្ធិ និងវាស់ស្ទង់សមត្ថភាពសិស្ស',
        lessonContent: steps.step4.content,
        teacherActivity: steps.step4.teacherActivity,
        studentActivity: steps.step4.studentActivity,
        exerciseQuestion: steps.step4.exercises?.join('\n') || '',
        exerciseHint: '',
      };
    }

    if (stepKey === 'step5') {
      return {
        stepKey,
        stepName: 'ជំហានទី៥៖ កិច្ចការផ្ទះ & បណ្តាំផ្ញើ',
        activityTitle: 'កិច្ចការអនុវត្តស្វ័យសិក្សា និងត្រៀមមេរៀនបន្ទាប់',
        lessonContent: steps.step5.content,
        teacherActivity: steps.step5.teacherActivity,
        studentActivity: steps.step5.studentActivity,
        exerciseQuestion: '',
        exerciseHint: '',
      };
    }

    if (stepKey === 'step1') {
      return {
        stepKey,
        stepName: 'ជំហានទី១៖ រដ្ឋបាលថ្នាក់',
        activityTitle: 'ពិនិត្យវត្តមាន និងសណ្តាប់ធ្នាប់ថ្នាក់',
        lessonContent: steps.step1.content,
        teacherActivity: steps.step1.teacherActivity,
        studentActivity: steps.step1.studentActivity,
        exerciseQuestion: '',
        exerciseHint: '',
      };
    }

    return {
      stepKey,
      stepName: stepKey,
      activityTitle: 'សកម្មភាពមេរៀន',
      lessonContent: '',
      teacherActivity: '',
      studentActivity: '',
      exerciseQuestion: '',
      exerciseHint: '',
    };
  };

  const getStepContent = (stepKey: string | null) => {
    if (!stepKey) return '';
    if (stepKey === 'step1') return steps.step1.content;
    if (stepKey === 'step2') return steps.step2.content;
    if (stepKey === 'step3') return steps.step3.map((a, i) => `សកម្មភាព ${i + 1} (${a.activityTitle}): ${a.content}`).join('\n\n');
    if (stepKey === 'step4') return steps.step4.content;
    if (stepKey === 'step5') return steps.step5.content;
    if (stepKey.startsWith('step3_act_')) {
      const idx = parseInt(stepKey.replace('step3_act_', ''), 10);
      return steps.step3[idx]?.content || '';
    }
    return '';
  };

  const saveImageModal = () => {
    if (!imageModalStep) return;
    const stepKey = imageModalStep;
    const cleanUrl = tempImageUrl.trim() || undefined;
    const cleanCap = tempImageCaption.trim() || undefined;

    if (stepKey === 'step1') {
      onUpdatePlan({ ...plan, steps: { ...steps, step1: { ...steps.step1, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    } else if (stepKey === 'step2') {
      onUpdatePlan({ ...plan, steps: { ...steps, step2: { ...steps.step2, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    } else if (stepKey === 'step3') {
      onUpdatePlan({ ...plan, steps: { ...steps, step3ImageUrl: cleanUrl, step3ImageCaption: cleanCap } });
    } else if (stepKey.startsWith('step3_act_')) {
      const actIdx = parseInt(stepKey.replace('step3_act_', ''), 10);
      const acts = [...steps.step3];
      if (acts[actIdx]) {
        acts[actIdx] = { ...acts[actIdx], imageUrl: cleanUrl, imageCaption: cleanCap };
        onUpdatePlan({ ...plan, steps: { ...steps, step3: acts } });
      }
    } else if (stepKey === 'step4') {
      onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    } else if (stepKey === 'step5') {
      onUpdatePlan({ ...plan, steps: { ...steps, step5: { ...steps.step5, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    }
    setImageModalStep(null);
  };

  const removeStepImage = (stepKey: string) => {
    if (stepKey === 'step1') {
      onUpdatePlan({ ...plan, steps: { ...steps, step1: { ...steps.step1, imageUrl: undefined, imageCaption: undefined } } });
    } else if (stepKey === 'step2') {
      onUpdatePlan({ ...plan, steps: { ...steps, step2: { ...steps.step2, imageUrl: undefined, imageCaption: undefined } } });
    } else if (stepKey === 'step3') {
      onUpdatePlan({ ...plan, steps: { ...steps, step3ImageUrl: undefined, step3ImageCaption: undefined } });
    } else if (stepKey.startsWith('step3_act_')) {
      const actIdx = parseInt(stepKey.replace('step3_act_', ''), 10);
      const acts = [...steps.step3];
      if (acts[actIdx]) {
        acts[actIdx] = { ...acts[actIdx], imageUrl: undefined, imageCaption: undefined };
        onUpdatePlan({ ...plan, steps: { ...steps, step3: acts } });
      }
    } else if (stepKey === 'step4') {
      onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, imageUrl: undefined, imageCaption: undefined } } });
    } else if (stepKey === 'step5') {
      onUpdatePlan({ ...plan, steps: { ...steps, step5: { ...steps.step5, imageUrl: undefined, imageCaption: undefined } } });
    }
  };

  // Upload file processor with client-side image scaling to preserve A4 crispness without memory bloat
  const handleImageFile = (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      return;
    }
    setUploadFileName(file.name);
    setUploadFileSize(`${(file.size / 1024).toFixed(1)} KB`);

    if (file.type === 'image/svg+xml' || file.size < 300 * 1024) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setTempImageUrl(result);
        if (!tempImageCaption) {
          const cleanName = file.name.replace(/\.[^/.]+$/, '');
          setTempImageCaption(`រូបភាពឧបទេស៖ ${cleanName}`);
        }
      };
      reader.readAsDataURL(file);
    } else {
      // High-res photo optimization (scale max dimension to 1200px at 85% quality)
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_DIM = 1200;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setTempImageUrl(optimizedDataUrl);
          if (!tempImageCaption) {
            const cleanName = file.name.replace(/\.[^/.]+$/, '');
            setTempImageCaption(`រូបភាពឧបទេស៖ ${cleanName}`);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Generate AI diagram/illustration strictly tailored to current lesson content and activity
  const handleGenerateAiDiagram = async (overrides?: {
    customNote?: string;
    focusStyle?: 'auto' | 'geometry' | 'group_work' | 'formula' | 'flow' | 'experiment' | 'compare';
  }) => {
    if (!imageModalStep) return;
    const activeFocusStyle = overrides?.focusStyle ?? aiDiagramFocusStyle;
    const activeCustomNote = (overrides?.customNote ?? aiDiagramCustomNote).trim();
    if (overrides?.focusStyle !== undefined) setAiDiagramFocusStyle(overrides.focusStyle);
    if (overrides?.customNote !== undefined) setAiDiagramCustomNote(overrides.customNote);

    setImageModalTab('ai');
    setIsGeneratingAiDiagram(true);
    setAiDiagramError(null);
    setAiDiagramSuccess(false);
    setAiDiagramSource(null);
    const detail = getStepFullDetail(imageModalStep);

    try {
      const res = await fetch('/api/generate-diagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: generalInfo.subject,
          grade: generalInfo.grade,
          chapter: generalInfo.chapter,
          lessonTitle: generalInfo.lessonTitle,
          subTopic: generalInfo.subTopic,
          stepKey: imageModalStep,
          stepName: detail.stepName,
          activityTitle: detail.activityTitle,
          lessonContent: detail.lessonContent,
          content: detail.lessonContent,
          teacherActivity: detail.teacherActivity,
          studentActivity: detail.studentActivity,
          exerciseQuestion: detail.exerciseQuestion,
          exerciseHint: detail.exerciseHint,
          materials: materials?.teacherMaterials?.concat(materials?.studentMaterials || []).join(', ') || '',
          objectives: objectives.knowledge,
          focusStyle: activeFocusStyle,
          customNote: activeCustomNote,
        }),
      });
      const data = await res.json();
      if (data.success && data.dataUri) {
        setTempImageUrl(data.dataUri);
        const caption =
          data.caption ||
          `រូបភាព និងដ្យាក្រាមមេរៀន៖ ${activeCustomNote || generalInfo.subTopic || generalInfo.lessonTitle}`;
        setTempImageCaption(caption);
        setDrawingInitialImg(data.dataUri);
        setDrawingInitialCaption(caption);
        setAiDiagramSuccess(true);
        setAiDiagramSource(data.isAiGenerated ? 'ai' : 'local');
        if (data.isFallback && data.note) {
          setAiDiagramError(data.note);
        }
        setDiagramFeedback(
          data.isAiGenerated
            ? 'បានបង្កើតរូបភាពដោយ AI ត្រូវនឹងខ្លឹមសារមេរៀន!'
            : 'បានបង្កើតរូបភាពគរុកោសល្យត្រូវនឹងខ្លឹមសារមេរៀន!'
        );
        setTimeout(() => setDiagramFeedback(null), 3500);
      } else {
        resetToDefaultDiagram();
        setAiDiagramSource('local');
        setAiDiagramError(data.error || 'មិនអាចភ្ជាប់ AI បាន — ប្រព័ន្ធបានបង្កើតដ្យាក្រាមគរុកោសល្យតាមមេរៀន');
      }
    } catch (err: unknown) {
      console.warn('AI Diagram error:', err);
      resetToDefaultDiagram();
      setAiDiagramSource('local');
      setAiDiagramError('ការតភ្ជាប់ទៅកាន់ AI មានបញ្ហា — បានបង្កើតដ្យាក្រាមគរុកោសល្យតាមមេរៀន');
    } finally {
      setIsGeneratingAiDiagram(false);
    }
  };

  const resetToDefaultDiagram = () => {
    if (!imageModalStep) return;
    const detail = getStepFullDetail(imageModalStep);
    const tailoredSvg = generateActivityTailoredSvg({
      subject: generalInfo.subject,
      grade: generalInfo.grade,
      chapter: generalInfo.chapter,
      lessonTitle: generalInfo.lessonTitle,
      subTopic: generalInfo.subTopic,
      stepKey: imageModalStep,
      stepName: detail.stepName,
      activityTitle: detail.activityTitle,
      lessonContent: detail.lessonContent,
      teacherActivity: detail.teacherActivity,
      studentActivity: detail.studentActivity,
      exerciseQuestion: detail.exerciseQuestion,
      focusStyle: aiDiagramFocusStyle,
    });
    const dataUri = encodeSvg(tailoredSvg);
    let caption = `ដ្យាក្រាមគរុកោសល្យ៖ ${detail.activityTitle || generalInfo.subTopic || generalInfo.lessonTitle}`;
    if (isSequencesLesson) {
      caption = 'ដ្យាក្រាមគណិតវិទ្យា៖ ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ (Sequences & Series)';
    } else if (isNumberLineLesson) {
      caption = 'ដ្យាក្រាមគណិតវិទ្យា៖ សញ្ញាណនៃចំនួនគត់រ៉ឺឡាទីវនៅលើអ័ក្សចំនួន (បន្ទាត់ចំនួនពិត)';
    }
    setTempImageUrl(dataUri);
    setTempImageCaption(caption);
    setDrawingInitialImg(dataUri);
    setDrawingInitialCaption(caption);
    setAiDiagramSuccess(true);
    setDiagramFeedback('បានប្តូរទៅដ្យាក្រាមត្រូវតាមខ្លឹមសារជាក់ស្តែង');
    setTimeout(() => setDiagramFeedback(null), 3000);
  };

  // Apply Sequences Diagram (ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ)
  const applySequencesDiagram = () => {
    const seqSvg = getMathSequencesDiagram();
    const seqUrl = encodeSvg(seqSvg);
    const caption = 'ដ្យាក្រាមគណិតវិទ្យា៖ ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ (Sequences & Series)';
    setTempImageUrl(seqUrl);
    setTempImageCaption(caption);
    setDrawingInitialImg(seqUrl);
    setDrawingInitialCaption(caption);
    setAiDiagramSuccess(true);
    setAiDiagramError(null);
    setDiagramFeedback('បានប្តូរទៅដ្យាក្រាមស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ');
    setTimeout(() => setDiagramFeedback(null), 3000);
  };

  // Apply Real Number Line Diagram directly (បន្ទាត់ចំនួនពិត / អ័ក្សចំនួន)
  const applyRealNumberLineDiagram = () => {
    const numLineSvg = getMathRealNumberLineDiagram();
    const numLineUrl = encodeSvg(numLineSvg);
    const caption = 'ដ្យាក្រាមគណិតវិទ្យា៖ សញ្ញាណនៃចំនួនគត់រ៉ឺឡាទីវនៅលើអ័ក្សចំនួន (បន្ទាត់ចំនួនពិត)';
    setTempImageUrl(numLineUrl);
    setTempImageCaption(caption);
    setDrawingInitialImg(numLineUrl);
    setDrawingInitialCaption(caption);
    setAiDiagramSuccess(true);
    setAiDiagramError(null);
    setDiagramFeedback('បានប្តូរទៅគំនូសបន្ទាត់ចំនួនពិត');
    setTimeout(() => setDiagramFeedback(null), 3000);
  };

  // Apply Core Concept Diagram (ផែនទីគំនិតមេរៀន និងរូបមន្តគន្លឹះ)
  const applyCoreConceptDiagram = () => {
    const conceptSvg = getMathUniversalConceptDiagram(
      generalInfo.lessonTitle,
      generalInfo.subTopic,
      generalInfo.chapter,
      objectives?.knowledge
    );
    const conceptUrl = encodeSvg(conceptSvg);
    const caption = `ដ្យាក្រាមខ្លឹមសារគោល & រូបមន្ត៖ ${generalInfo.subTopic || generalInfo.lessonTitle}`;
    setTempImageUrl(conceptUrl);
    setTempImageCaption(caption);
    setDrawingInitialImg(conceptUrl);
    setDrawingInitialCaption(caption);
    setAiDiagramSuccess(true);
    setAiDiagramError(null);
    setDiagramFeedback('បានប្តូរទៅដ្យាក្រាមខ្លឹមសារគោល និងរូបមន្ត');
    setTimeout(() => setDiagramFeedback(null), 3000);
  };

  // Apply Quick Pedagogical Diagram (ដ្យាក្រាមគរុកោសល្យរហ័ស ៣ ដំណាក់កាល)
  const applyQuickPedagogicalDiagram = () => {
    const quickSvg = getDynamicLessonDiagram(
      generalInfo.subject,
      generalInfo.lessonTitle,
      generalInfo.subTopic,
      generalInfo.chapter,
      objectives?.knowledge
    );
    const quickUrl = encodeSvg(quickSvg);
    const caption = `ដ្យាក្រាមគរុកោសល្យរហ័ស (៣ ដំណាក់កាល)៖ ${generalInfo.subTopic || generalInfo.lessonTitle}`;
    setTempImageUrl(quickUrl);
    setTempImageCaption(caption);
    setDrawingInitialImg(quickUrl);
    setDrawingInitialCaption(caption);
    setAiDiagramSuccess(true);
    setAiDiagramError(null);
    setDiagramFeedback('បានប្តូរទៅដ្យាក្រាមគរុកោសល្យរហ័ស (៣ ដំណាក់កាល)');
    setTimeout(() => setDiagramFeedback(null), 3000);
  };

  const applyCatalogDiagram = (svgUrl: string, title: string) => {
    setTempImageUrl(svgUrl);
    setTempImageCaption(title);
    setDrawingInitialImg(svgUrl);
    setDrawingInitialCaption(title);
  };

  // Draw or generate illustration specifically tailored to lesson content
  const handleDrawLessonIllustration = () => {
    let generatedUrl = tempImageUrl;
    let generatedCaption = tempImageCaption;

    if (!generatedUrl && imageModalStep) {
      const detail = getStepFullDetail(imageModalStep);
      const tailoredSvg = generateActivityTailoredSvg({
        subject: generalInfo.subject,
        grade: generalInfo.grade,
        chapter: generalInfo.chapter,
        lessonTitle: generalInfo.lessonTitle,
        subTopic: generalInfo.subTopic,
        stepKey: imageModalStep,
        stepName: detail.stepName,
        activityTitle: detail.activityTitle,
        lessonContent: detail.lessonContent,
        teacherActivity: detail.teacherActivity,
        studentActivity: detail.studentActivity,
        exerciseQuestion: detail.exerciseQuestion,
        focusStyle: aiDiagramFocusStyle,
      });
      generatedUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(tailoredSvg.trim());
      generatedCaption = `ដ្យាក្រាមគរុកោសល្យ៖ ${detail.activityTitle} — ${generalInfo.subTopic || generalInfo.lessonTitle}`;
      setTempImageUrl(generatedUrl);
      setTempImageCaption(generatedCaption);
    }

    setDrawingInitialImg(generatedUrl);
    setDrawingInitialCaption(generatedCaption);

    // Switch to Draw tab so teacher can see diagram and sketch/annotate directly over it
    setImageModalTab('draw');
  };

  // Save freehand drawing from overlay directly to a specific step
  const handleSaveOverlayDrawingToStep = (stepKey: string, dataUrl: string, caption: string) => {
    const cleanUrl = dataUrl.trim() || undefined;
    const cleanCap = caption.trim() || undefined;

    if (stepKey === 'step1') {
      onUpdatePlan({ ...plan, steps: { ...steps, step1: { ...steps.step1, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    } else if (stepKey === 'step2') {
      onUpdatePlan({ ...plan, steps: { ...steps, step2: { ...steps.step2, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    } else if (stepKey === 'step3') {
      onUpdatePlan({ ...plan, steps: { ...steps, step3ImageUrl: cleanUrl, step3ImageCaption: cleanCap } });
    } else if (stepKey.startsWith('step3_act_')) {
      const actIdx = parseInt(stepKey.replace('step3_act_', ''), 10);
      const acts = [...steps.step3];
      if (acts[actIdx]) {
        acts[actIdx] = { ...acts[actIdx], imageUrl: cleanUrl, imageCaption: cleanCap };
        onUpdatePlan({ ...plan, steps: { ...steps, step3: acts } });
      }
    } else if (stepKey === 'step4') {
      onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    } else if (stepKey === 'step5') {
      onUpdatePlan({ ...plan, steps: { ...steps, step5: { ...steps.step5, imageUrl: cleanUrl, imageCaption: cleanCap } } });
    }
  };

  // Direct image upload for Step 2, Step 3, Step 4 without mandatory modal
  const handleDirectStepFileUpload = (stepKey: string, file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      let caption = `រូបភាពឧបទេស៖ ${cleanName}`;
      if (stepKey === 'step2') caption = `ដ្យាក្រាមរំលឹកមេរៀនចាស់៖ ${cleanName}`;
      else if (stepKey === 'step3') caption = `ដ្យាក្រាមមេរៀនថ្មី៖ ${cleanName}`;
      else if (stepKey === 'step4') caption = `លំហាត់ពង្រឹងចំណេះដឹង៖ ${cleanName}`;

      handleSaveOverlayDrawingToStep(stepKey, result, caption);
      const stepNameKm = stepKey === 'step2' ? 'ជំហានទី២' : stepKey === 'step3' ? 'ជំហានទី៣' : stepKey === 'step4' ? 'ជំហានទី៤' : stepKey;
      setPendingAction(`បាន Upload រូបភាពចូល ${stepNameKm} ដោយជោគជ័យ`);
      setTimeout(() => setPendingAction(null), 3000);
    };
    reader.readAsDataURL(file);
  };

  // Upload school logo directly from device
  const handleSchoolLogoUpload = (file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      onUpdatePlan({
        ...plan,
        teacherInfo: {
          ...teacherInfo,
          schoolLogoUrl: result,
        },
      });
      setPendingAction('បាន Upload LOGO សាលារៀនដោយជោគជ័យ');
      setTimeout(() => setPendingAction(null), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleResetSchoolLogo = () => {
    onUpdatePlan({
      ...plan,
      teacherInfo: {
        ...teacherInfo,
        schoolLogoUrl: '/assets/aistudio/skun_school_logo.png',
      },
    });
    setPendingAction('បានកំណត់ LOGO វិទ្យាល័យ ហ៊ុន សែន ស្គន់ ឡើងវិញ');
    setTimeout(() => setPendingAction(null), 3000);
  };

  // Step 2 exercises (1 or 2 review exercises)
  const step2Exercises = steps.step2.exercises || [];
  const updateStep2Exercise = (idx: number, val: string) => {
    const list = [...step2Exercises];
    list[idx] = val;
    onUpdatePlan({ ...plan, steps: { ...steps, step2: { ...steps.step2, exercises: list } } });
  };
  const addStep2Exercise = () => {
    const list = [...step2Exercises, `លំហាត់រំឭកទី ${step2Exercises.length + 1}៖ `];
    onUpdatePlan({ ...plan, steps: { ...steps, step2: { ...steps.step2, exercises: list } } });
  };
  const removeStep2Exercise = (idx: number) => {
    onUpdatePlan({
      ...plan,
      steps: { ...steps, step2: { ...steps.step2, exercises: step2Exercises.filter((_, i) => i !== idx) } },
    });
  };

  // Helper to detect generic placeholder math text
  const isGenericMathText = (q?: string, h?: string) =>
    !q ||
    q.includes('គណនា និងដោះស្រាយលំហាត់មូលដ្ឋានលើ') ||
    q.includes('ដោះស្រាយលំហាត់កម្រិតមធ្យមទាក់ទងនឹង') ||
    q.includes('វិភាគលក្ខខណ្ឌ និងអនុវត្តជំហានដោះស្រាយ') ||
    q.includes('នៅក្នុងជីវភាពរស់នៅជាក់ស្តែង ការប្រើប្រាស់ចំណេះដឹង') ||
    q.includes('អនុវត្តរូបមន្តគន្លឹះដើម្បីទាញរកតម្លៃពិតប្រាកដ') ||
    q.includes('សំណួរលំហាត់ថ្មី') ||
    (h && (
      h.includes('បំប្លែងកន្សោមគណិតវិទ្យា និងផ្ទៀងផ្ទាត់លក្ខខណ្ឌចម្លើយ') ||
      h.includes('ជំនួសតម្លៃលេខចូលក្នុងរូបមន្ត') ||
      h.includes('បំប្លែងកន្សោម និងអនុវត្តជំហានដោះស្រាយតាមលំដាប់លំដោយ') ||
      h.includes('ទាញយកទិន្នន័យជាក់ស្តែង បង្កើតគំរូគណិតវិទ្យា') ||
      h.includes('គន្លឹះដោះស្រាយ...')
    ));

  // Step 3 exercises (1, 2, 3 including PISA) - Resolved to concrete math if generic or empty
  const resolvedStep3Exercises = useMemo(() => {
    const raw = steps.step3Exercises || [];
    if (isMathSubject && (raw.length === 0 || raw.some((e) => isGenericMathText(e.question, e.solutionHint)))) {
      const concrete = generateConcreteMathContent(generalInfo, generalInfo?.grade || '');
      if (concrete?.step3Exercises?.length) {
        return concrete.step3Exercises;
      }
    }
    return raw;
  }, [steps.step3Exercises, isMathSubject, generalInfo]);

  const step3Exercises = resolvedStep3Exercises;

  // Step 3 activities (Station setup, Gallery walk, Synthesis PISA) - Resolved to concrete math if generic or incomplete
  const resolvedStep3Activities = useMemo(() => {
    const raw = steps.step3 || [];
    if (isMathSubject) {
      const isGeneric =
        raw.length < 3 ||
        raw.some(
          (a) =>
            !a.exercise ||
            isGenericMathText(a.exercise?.question, a.exercise?.solutionHint) ||
            a.teacherActivity?.includes('• លើកឧទាហរណ៍ជាក់ស្តែងទាក់ទងនឹង') ||
            a.studentActivity?.includes('• រួមគ្នាដោះស្រាយលំហាត់ទី២ លើកិច្ចសហការក្រុម')
        );
      if (isGeneric) {
        const concrete = generateConcreteMathContent(generalInfo, generalInfo?.grade || '');
        if (concrete?.activities?.length) {
          return concrete.activities;
        }
      }
    }
    return raw;
  }, [steps.step3, isMathSubject, generalInfo]);

  const updateStep3Ex = (idx: number, updatedFields: Partial<Step3Exercise>) => {
    const list = step3Exercises.map((ex, i) => (i === idx ? { ...ex, ...updatedFields } : ex));
    onUpdatePlan({ ...plan, steps: { ...steps, step3Exercises: list } });
  };
  const addStep3Ex = () => {
    const isPisa = step3Exercises.length >= 2;
    const newEx: Step3Exercise = {
      title: isPisa ? `លំហាត់ទី ${step3Exercises.length + 1} (បែប PISA)` : `លំហាត់ទី ${step3Exercises.length + 1}`,
      question: 'សំណួរលំហាត់ថ្មី...',
      isPisa: isPisa,
      solutionHint: 'គន្លឹះដោះស្រាយ...',
    };
    onUpdatePlan({ ...plan, steps: { ...steps, step3Exercises: [...step3Exercises, newEx] } });
  };
  const removeStep3Ex = (idx: number) => {
    onUpdatePlan({
      ...plan,
      steps: { ...steps, step3Exercises: step3Exercises.filter((_, i) => i !== idx) },
    });
  };

  // Step 4 exercises (3 to 4 consolidation exercises: Easy & Medium) - Resolved to concrete math if generic or empty
  const resolvedStep4Exercises = useMemo(() => {
    const raw = steps.step4.exercises || [];
    if (
      isMathSubject &&
      (raw.length === 0 ||
        raw.some(
          (ex) =>
            ex.includes('លំហាត់អនុវត្តផ្ទាល់មាត់កម្រិតសាមញ្ញ') ||
            ex.includes('បញ្ជាក់លក្ខណៈ និងរូបមន្ត') ||
            ex.includes('លំហាត់អនុវត្តន៍ទី')
        ))
    ) {
      const concrete = generateConcreteMathContent(generalInfo, generalInfo?.grade || '');
      if (concrete?.step4?.exercises?.length) {
        return concrete.step4.exercises;
      }
    }
    return raw;
  }, [steps.step4.exercises, isMathSubject, generalInfo]);

  const step4Exercises = resolvedStep4Exercises;

  // Resolved Step 4 package (teacherActivity, studentActivity, content) for math lessons
  const resolvedStep4 = useMemo(() => {
    const s4 = steps.step4;
    const isGenericS4 =
      !s4.teacherActivity ||
      s4.teacherActivity.includes('ដាក់សំណួរ ឬលំហាត់ខ្លីៗ') ||
      !s4.content ||
      s4.content.includes('ចម្លើយសង្ខេប ឬលទ្ធផលនៃសំណួរពង្រឹង') ||
      !s4.studentActivity ||
      s4.studentActivity.includes('ឆ្លើយសំណួរ ឬដោះស្រាយលំហាត់ខ្លីៗ');

    if (isMathSubject && isGenericS4) {
      const concrete = generateConcreteMathContent(generalInfo, generalInfo?.grade || '');
      if (concrete?.step4) {
        return {
          ...s4,
          time: s4.time || concrete.step4.time || '៨ នាទី',
          content: concrete.step4.content,
          teacherActivity: concrete.step4.teacherActivity,
          studentActivity: concrete.step4.studentActivity,
          exercises: concrete.step4.exercises,
        };
      }
    }
    return s4;
  }, [steps.step4, isMathSubject, generalInfo]);

  const updateStep4Exercise = (idx: number, val: string) => {
    const list = [...step4Exercises];
    list[idx] = val;
    onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, exercises: list } } });
  };
  const addStep4Exercise = () => {
    const list = [...step4Exercises, `លំហាត់អនុវត្តន៍ទី ${step4Exercises.length + 1}៖ `];
    onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, exercises: list } } });
  };
  const addStep4EasyExercise = () => {
    const list = [...step4Exercises, `លំហាត់ទី ${step4Exercises.length + 1} (កម្រិតងាយ)៖ `];
    onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, exercises: list } } });
  };
  const addStep4MediumExercise = () => {
    const list = [...step4Exercises, `លំហាត់ទី ${step4Exercises.length + 1} (កម្រិតមធ្យម)៖ `];
    onUpdatePlan({ ...plan, steps: { ...steps, step4: { ...steps.step4, exercises: list } } });
  };
  // Populate concrete, solvable math exercises across Step 3 (cards + activities) and Step 4
  const applyConcreteMathPackage = () => {
    const concrete = generateConcreteMathContent(generalInfo, generalInfo.grade || '');
    const updatedActs = concrete.activities
      ? concrete.activities.map((a) => ({ ...a }))
      : steps.step3.map((act, i) => {
          const assigned =
            i === 0
              ? (concrete.activity1Exercise || concrete.step3Exercises[0])
              : i === 1
              ? (concrete.activity2Exercise || concrete.step3Exercises[1])
              : concrete.step3Exercises[Math.min(i, concrete.step3Exercises.length - 1)];
          return {
            ...act,
            exercise: assigned ? { ...assigned } : act.exercise,
          };
        });

    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step3Exercises: concrete.step3Exercises.map((e) => ({ ...e })),
        step3: updatedActs,
        step4: {
          ...steps.step4,
          time: concrete.step4.time || steps.step4.time || '៨ នាទី',
          content: concrete.step4.content,
          teacherActivity: concrete.step4.teacherActivity,
          studentActivity: concrete.step4.studentActivity,
          exercises: [...concrete.step4.exercises],
        },
      },
    });
    setPendingAction('បំពេញលំហាត់គំរូ និង PISA គណិតវិទ្យាគ្រប់ចំនុច', 'preset');
  };

  const applyTailoredStep4Package = () => {
    if (generalInfo.subject.includes('គណិត') || generalInfo.subject.toLowerCase().includes('math')) {
      const concrete = generateConcreteMathContent(generalInfo, generalInfo.grade || '');
      onUpdatePlan({
        ...plan,
        steps: {
          ...steps,
          step4: {
            ...steps.step4,
            time: concrete.step4.time || steps.step4.time || '៨ នាទី',
            content: concrete.step4.content,
            teacherActivity: concrete.step4.teacherActivity,
            studentActivity: concrete.step4.studentActivity,
            exercises: [...concrete.step4.exercises],
          },
        },
      });
      setPendingAction('បំពេញលំហាត់ពង្រឹងចំណេះដឹងគណិតវិទ្យា (៤ លំហាត់)', 'preset');
      return;
    }
    const pkg = generateTailoredStep4Package(generalInfo);
    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step4: {
          ...steps.step4,
          time: pkg.time || steps.step4.time || '៥ នាទី',
          content: pkg.content,
          teacherActivity: pkg.teacherActivity,
          studentActivity: pkg.studentActivity,
          exercises: pkg.exercises,
        },
      },
    });
  };

  const handleSyncStep4Exercises = () => {
    const res = syncExercisesToTeacherAndStudent(
      step4Exercises,
      steps.step4.content,
      generalInfo
    );
    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step4: {
          ...steps.step4,
          teacherActivity: res.teacherActivity,
          studentActivity: res.studentActivity,
          content: res.content,
        },
      },
    });
  };

  const removeStep4Exercise = (idx: number) => {
    onUpdatePlan({
      ...plan,
      steps: { ...steps, step4: { ...steps.step4, exercises: step4Exercises.filter((_, i) => i !== idx) } },
    });
  };

  // Synchronize all exercises and solution steps directly into Teacher & Student activities across all steps
  const handleSyncAllExercisesAcrossSteps = () => {
    // 1. Step 2
    let updatedStep2Teacher = steps.step2.teacherActivity;
    let updatedStep2Student = steps.step2.studentActivity;
    if (step2Exercises.length > 0 && !updatedStep2Teacher.includes('សំណួរ/លំហាត់រំឭក៖')) {
      const qList = step2Exercises
        .map((ex, i) => {
          const qPart =
            ex.split('(ចម្លើយ')[0]
              ?.replace(/^[0-9\.\s]+/, '')
              .replace(/^សំណួរទី[^\s]+៖?\s*/, '')
              .replace(/^លំហាត់រំឭកទី[^\s]+៖?\s*/, '')
              .trim() || ex;
          return `  ${i + 1}. ${qPart}`;
        })
        .join('\n');
      updatedStep2Teacher = `${updatedStep2Teacher.trim()}\n\n• គ្រូដាក់សំណួរ/លំហាត់រំឭក៖\n${qList}`;
    }
    if (step2Exercises.length > 0 && !updatedStep2Student.includes('ចម្លើយរំឭក៖')) {
      const aList = step2Exercises
        .map((ex, i) => {
          let ansPart = ex;
          if (ex.includes('ចម្លើយ៖')) {
            ansPart = ex.split('ចម្លើយ៖')[1]?.replace(/\)$/, '').trim() || ex;
          } else if (ex.includes('(')) {
            ansPart = ex.split('(')[1]?.replace(/\)$/, '').trim() || ex;
          }
          return `  ${i + 1}. ${ansPart}`;
        })
        .join('\n');
      updatedStep2Student = `${updatedStep2Student.trim()}\n\n• សិស្សឆ្លើយចម្លើយរំឭក៖\n${aList}`;
    }

    // 2. Step 3 Activities
    const updatedStep3 = resolvedStep3Activities.map((act, idx) => {
      let tAct = act.teacherActivity;
      let sAct = act.studentActivity;
      const ex = act.exercise || step3Exercises[idx];
      if (ex) {
        const qSnip = (ex.question || '').slice(0, 15);
        if (qSnip && !tAct.includes(qSnip)) {
          tAct = `${tAct.trim()}\n\n• គ្រូដាក់ប្រធានលំហាត់ (${ex.title})៖\n${ex.question}`;
        }
        const sSnip = (ex.solutionHint || '').slice(0, 15);
        if (sSnip && !sAct.includes(sSnip)) {
          sAct = `${sAct.trim()}\n\n• សិស្សអនុវត្តដំណោះស្រាយ (${ex.title})៖\n💡 ជំហានដោះស្រាយ៖ ${ex.solutionHint}`;
        }
      }
      return {
        ...act,
        teacherActivity: tAct,
        studentActivity: sAct,
        exercise: ex,
      };
    });

    // 3. Step 4
    const s4Sync = syncExercisesToTeacherAndStudent(
      step4Exercises,
      steps.step4.content,
      generalInfo
    );

    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step2: {
          ...steps.step2,
          teacherActivity: updatedStep2Teacher,
          studentActivity: updatedStep2Student,
        },
        step3: updatedStep3,
        step4: {
          ...steps.step4,
          teacherActivity: s4Sync.teacherActivity,
          studentActivity: s4Sync.studentActivity,
          content: s4Sync.content,
        },
      },
    });

    setPendingAction('បានដាក់ខ្លឹមសារលំហាត់ និងដំណោះស្រាយចូលសកម្មភាពគ្រូ & សិស្សគ្រប់ជំហាន');
    setDocxToast('🎉 បានដាក់ខ្លឹមសារលំហាត់ និងដំណោះស្រាយចូលសកម្មភាពគ្រូ & សិស្សគ្រប់ជំហានដោយជោគជ័យ!');
    setTimeout(() => setDocxToast(null), 4000);
  };

  // HTML Download
  const handleDownloadHtml = () => {
    const htmlContent = generateStandaloneLessonPlanHTML(plan);
    const filename = `កិច្ចតែងការ_${generalInfo.subject}_${generalInfo.grade}_${generalInfo.subTopic.slice(0, 20)}.html`;
    downloadFile(htmlContent, filename, 'text/html');
  };

  // Structured DOCX Download using 'docx' library with Microsoft Word compatibility
  const handleDownloadWord = async () => {
    setIsExportingDocx(true);
    try {
      await downloadLessonPlanDocx(plan);
      setDocxToast('🎉 បានទាញយកកិច្ចតែងការជាឯកសារ Word (.docx) ដោយជោគជ័យ! (គាំទ្ររូបមន្ត អថេរ និងលេខតាមទម្រង់ MathType / Office Math)');
      setTimeout(() => setDocxToast(null), 5000);
    } catch (err) {
      console.error('DOCX export error, falling back to standalone word:', err);
      const docContent = generateStandaloneWordDoc(plan);
      const filename = `កិច្ចតែងការ_${generalInfo.subject}_${generalInfo.grade}_${generalInfo.subTopic.slice(0, 20)}.doc`;
      downloadFile(docContent, filename, 'application/msword');
    } finally {
      setIsExportingDocx(false);
    }
  };

  // Copy full text
  const handleCopyText = () => {
    const text = `ព្រះរាជាណាចក្រកម្ពុជា
ជាតិ សាសនា ព្រះមហាក្សត្រ

${teacherInfo.schoolName}
ក្រុមបច្ចេកទេស៖ ${generalInfo.subject}
គ្រូបង្រៀន៖ ${teacherInfo.teacherName}

កិច្ចតែងការបង្រៀន
ឯកទេស៖ ${generalInfo.subject} | កម្រិតថ្នាក់៖ ${generalInfo.grade}
${generalInfo.chapter}
${generalInfo.lessonTitle}
ប្រធានបទរង៖ ${generalInfo.subTopic}
រយៈពេល៖ ${generalInfo.duration}
វិធីសាស្ត្រ៖ ${generalInfo.methodology}
យុទ្ធវិធី៖ ${generalInfo.strategy}

I. វត្ថុបំណងមេរៀន
១. ចំណេះដឹង៖
${objectives.knowledge.map((k) => `- ${k}`).join('\n')}
២. បំណិន៖
${objectives.skills.map((s) => `- ${s}`).join('\n')}
៣. ចរិយាសម្បទា៖
${objectives.attitude.map((a) => `- ${a}`).join('\n')}

II. សម្ភារឧបទេស
- សម្រាប់គ្រូ៖ ${materials.teacherMaterials.join(', ')}
- សម្រាប់សិស្ស៖ ${materials.studentMaterials.join(', ')}

III. ដំណើរការបង្រៀន និងរៀន
[ជំហានទី១៖ រដ្ឋបាលថ្នាក់ (${steps.step1.time})]
- ខ្លឹមសារ៖ ${steps.step1.content}
- សកម្មភាពគ្រូ៖ ${steps.step1.teacherActivity}
- សកម្មភាពសិស្ស៖ ${steps.step1.studentActivity}

[ជំហានទី២៖ រំឭកមេរៀនចាស់ (${steps.step2.time})]
- ខ្លឹមសារ៖ ${steps.step2.content}
- សកម្មភាពគ្រូ៖ ${steps.step2.teacherActivity}
- សកម្មភាពសិស្ស៖ ${steps.step2.studentActivity}

[ជំហានទី៣៖ មេរៀនថ្មី]
${steps.step3
  .map(
    (act, i) => `
សកម្មភាពទី ${i + 1} (${act.time})៖ ${act.activityTitle}
ខ្លឹមសារ៖ ${act.content}
សកម្មភាពគ្រូ៖ ${act.teacherActivity}
សកម្មភាពសិស្ស៖ ${act.studentActivity}
`
  )
  .join('\n')}

[ជំហានទី៤៖ ពង្រឹងចំណេះដឹង (${steps.step4.time})]
- សកម្មភាពគ្រូ៖ ${steps.step4.teacherActivity}
- សកម្មភាពសិស្ស៖ ${steps.step4.studentActivity}

[ជំហានទី៥៖ កិច្ចការផ្ទះ និងបណ្តាំផ្ញើ (${steps.step5.time})]
- សកម្មភាពគ្រូ៖ ${steps.step5.teacherActivity}
- សកម្មភាពសិស្ស៖ ${steps.step5.studentActivity}

IV. ការវាយតម្លៃ
- ដើមទី៖ ${assessment.diagnostic}
- ដំណើរការ៖ ${assessment.formative}
- ចុងក្រោយ៖ ${assessment.summative}
`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const triggerIframePrint = (htmlContent: string) => {
    try {
      const existingIframe = document.getElementById('lesson-print-iframe');
      if (existingIframe && existingIframe.parentNode) {
        existingIframe.parentNode.removeChild(existingIframe);
      }

      const iframe = document.createElement('iframe');
      iframe.id = 'lesson-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '10px';
      iframe.style.height = '10px';
      iframe.style.border = '0';
      iframe.style.opacity = '0.01';
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-9999';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(htmlContent);
        iframeDoc.close();

        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch (err) {
            console.warn('Iframe print restricted:', err);
          }
        }, 500);
      }
    } catch (e) {
      console.warn('Cannot create print iframe:', e);
    }
  };

  const handlePrint = () => {
    if (onOpenPrintModal) {
      onOpenPrintModal();
    } else {
      setShowPrintModal(true);
    }
  };

  // Helper updates
  const updateKnowledge = (index: number, val: string) => {
    const list = [...objectives.knowledge];
    list[index] = val;
    onUpdatePlan({ ...plan, objectives: { ...objectives, knowledge: list } });
  };

  const addKnowledge = () => {
    onUpdatePlan({
      ...plan,
      objectives: {
        ...objectives,
        knowledge: [...objectives.knowledge, 'ចំណុចវត្ថុបំណងថ្មី...'],
      },
    });
  };

  const removeKnowledge = (index: number) => {
    onUpdatePlan({
      ...plan,
      objectives: {
        ...objectives,
        knowledge: objectives.knowledge.filter((_, i) => i !== index),
      },
    });
  };

  const updateSkills = (index: number, val: string) => {
    const list = [...objectives.skills];
    list[index] = val;
    onUpdatePlan({ ...plan, objectives: { ...objectives, skills: list } });
  };

  const addSkills = () => {
    onUpdatePlan({
      ...plan,
      objectives: {
        ...objectives,
        skills: [...objectives.skills, 'ចំណុចបំណិនថ្មី...'],
      },
    });
  };

  const removeSkills = (index: number) => {
    onUpdatePlan({
      ...plan,
      objectives: {
        ...objectives,
        skills: objectives.skills.filter((_, i) => i !== index),
      },
    });
  };

  const updateAttitude = (index: number, val: string) => {
    const list = [...objectives.attitude];
    list[index] = val;
    onUpdatePlan({ ...plan, objectives: { ...objectives, attitude: list } });
  };

  const addAttitude = () => {
    onUpdatePlan({
      ...plan,
      objectives: {
        ...objectives,
        attitude: [...objectives.attitude, 'ចំណុចចរិយាសម្បទាថ្មី...'],
      },
    });
  };

  const removeAttitude = (index: number) => {
    onUpdatePlan({
      ...plan,
      objectives: {
        ...objectives,
        attitude: objectives.attitude.filter((_, i) => i !== index),
      },
    });
  };

  // Step 3 Activities modification
  const updateStep3Activity = (index: number, updatedFields: Partial<Step3Activity>) => {
    const updatedActivities = steps.step3.map((act, i) =>
      i === index ? { ...act, ...updatedFields } : act
    );
    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step3: updatedActivities,
      },
    });
  };

  const addStep3Activity = () => {
    const newAct: Step3Activity = {
      activityTitle: `សកម្មភាពទី ${steps.step3.length + 1}៖ សកម្មភាពបន្ថែម`,
      time: '៥ នាទី',
      content: 'ខ្លឹមសារសកម្មភាពថ្មី...',
      teacherActivity: '• គ្រូណែនាំ...',
      studentActivity: '• សិស្សអនុវត្ត...',
    };
    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step3: [...steps.step3, newAct],
      },
    });
  };

  const removeStep3Activity = (index: number) => {
    onUpdatePlan({
      ...plan,
      steps: {
        ...steps,
        step3: steps.step3.filter((_, i) => i !== index),
      },
    });
  };

  const triggerEnhance = async (key: string, sectionName: string, currentContent: string, applyFn: (text: string) => void) => {
    if (!onEnhanceSection) return;
    setEnhancingKey(key);
    try {
      const enhanced = await onEnhanceSection(sectionName, currentContent);
      if (enhanced) {
        setPendingAction(`កែលម្អដោយ AI៖ ${sectionName}`, 'ai');
        applyFn(enhanced);
      }
    } finally {
      setEnhancingKey(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 no-print transition-colors duration-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditable(!isEditable)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              isEditable
                ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isEditable ? <Eye className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" /> : <Edit3 className="w-3.5 h-3.5" />}
            <span>{isEditable ? 'បញ្ចប់ការកែ (Done Editing)' : 'កែសម្រួលផ្ទាល់ (Direct Edit)'}</span>
          </button>

          {/* Undo Button */}
          <button
            type="button"
            onClick={handleUndo}
            disabled={currentIndex <= 0}
            title="ត្រឡប់ក្រោយ (Undo - Ctrl+Z)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer border border-slate-200 dark:border-slate-700 active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span className="hidden sm:inline">Undo</span>
          </button>

          {/* Redo Button */}
          <button
            type="button"
            onClick={handleRedo}
            disabled={currentIndex >= history.length - 1}
            title="ទៅមុខវិញ (Redo - Ctrl+Y)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer border border-slate-200 dark:border-slate-700 active:scale-95"
          >
            <RotateCw className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span className="hidden sm:inline">Redo</span>
          </button>

          {/* History Log Drawer Toggle */}
          <button
            type="button"
            onClick={() => setShowHistoryDrawer(true)}
            title="បើកមើលប្រវត្តិនៃការកែសម្រួលកិច្ចតែងការ (History Log)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-sky-800 dark:text-sky-200 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 border border-sky-300 dark:border-sky-800 shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>ប្រវត្តិ ({history.length})</span>
          </button>

          <span className="text-xs text-slate-400 hidden sm:inline">|</span>

          <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline">
            {isEditable ? '✏️ អ្នកអាចចុចលើប្រអប់អត្ថបទដើម្បីកែសម្រួលបាន' : '👁️ កំពុងបង្ហាញទម្រង់ផ្លូវការ (សន្លឹក A4 ក្រដាសសច្បាស់)'}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onOpenWorksheetModal && (
            <>
              <button
                onClick={() => onOpenWorksheetModal('worksheet')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition cursor-pointer"
                title="បង្កើតសន្លឹកកិច្ចការសិស្ស (Student Worksheet)"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>សន្លឹកកិច្ចការ</span>
              </button>

              <button
                onClick={() => onOpenWorksheetModal('materials')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 transition cursor-pointer"
                title="បង្កើតសម្ភារៈឩទេស (Teaching Aids / Instructional Materials)"
              >
                <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>សម្ភារៈឩទេស</span>
              </button>
            </>
          )}

          {/* Direct Freehand Drawing & Annotation Toggle over Lesson Sheet */}
          <button
            type="button"
            onClick={() => setIsAnnotatingSheet((prev) => !prev)}
            title="គូសចំណាំ ឬដ្យាក្រាមដោយដៃលើកិច្ចតែងការ (Sketch / Annotate Directly over Lesson Sheet)"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
              isAnnotatingSheet
                ? 'bg-rose-600 text-white border-rose-700 shadow-xs ring-2 ring-rose-400/30'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 border-rose-300 dark:border-rose-800'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>{isAnnotatingSheet ? '✕ បិទការគូសចំណាំ' : '✏️ គូសចំណាំលើកិច្ចតែងការ'}</span>
          </button>

          <button
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-600 dark:text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'បានចម្លង!' : 'ចម្លងអត្ថបទ'}</span>
          </button>

          <button
            onClick={handlePrint}
            title="បោះពុម្ព ឬរក្សាទុកជា PDF (A4 MoEYS)"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>បោះពុម្ព / PDF</span>
          </button>

          {/* Save Lesson Plan to Grade-Level File Button */}
          <button
            type="button"
            onClick={openSaveToGradeModal}
            title={`រក្សាទុកកិច្ចតែងការនេះចូល File តាមកម្រិតថ្នាក់ (${plan.generalInfo.grade || 'ទី១–១២'}) ដើម្បីងាយស្រួលស្វែងរក និងបើកប្រើវិញ`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>រក្សាទុកចូល File តាមថ្នាក់</span>
          </button>

          {/* Grade-Level MoEYS Textbook & Reference Documents Repository Button */}
          {onOpenDocumentRepository && (
            <button
              type="button"
              onClick={() => onOpenDocumentRepository(plan.generalInfo.grade)}
              title={`បើកមើលសៀវភៅពុម្ព កិច្ចតែងការគំរូ និងឯកសារជំនួយសម្រាប់ ${plan.generalInfo.grade || 'គ្រប់កម្រិត'}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-indigo-900 dark:text-indigo-200 bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border border-indigo-300 dark:border-indigo-700 shadow-2xs transition active:scale-95 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>សៀវភៅពុម្ព & ឯកសារ</span>
            </button>
          )}

          {/* Lesson Documents Folder Button */}
          {onOpenFolderModal && (
            <button
              type="button"
              onClick={onOpenFolderModal}
              title="បើកមើល និងគ្រប់គ្រងថតឯកសារមេរៀន (Lesson Documents Folder)"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 border border-amber-300 dark:border-amber-700 shadow-2xs transition active:scale-95 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>ថតឯកសារ ({plan.documentFolder?.documents?.length || 0})</span>
            </button>
          )}

          <button
            onClick={handleDownloadWord}
            disabled={isExportingDocx}
            title="ទាញយកជាឯកសារ Microsoft Word (.docx) រចនាសម្ព័ន្ធផ្លូវការ មានតារាង ៥ ជំហាន និងរូបមន្តគណិតវិទ្យាត្រឹមត្រូវ"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 transition active:scale-95 disabled:opacity-50 cursor-pointer shadow-2xs"
          >
            {isExportingDocx ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" />
            ) : (
              <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            )}
            <span>{isExportingDocx ? 'កំពុងបង្កើត Word MathType...' : 'Word (.docx MathType)'}</span>
          </button>

          <button
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800 transition active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>HTML</span>
          </button>

          {/* Sync All Exercises to Teacher and Student Activities across all steps */}
          <button
            type="button"
            onClick={handleSyncAllExercisesAcrossSteps}
            title="ដាក់សំណួរលំហាត់ និងដំណោះស្រាយទាំងអស់ពីប្រអប់ខ្លឹមសារចូលក្នុងសកម្មភាពគ្រូ និងសិស្សគ្រប់ជំហាន"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 border border-amber-300 dark:border-amber-700 shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>ដាក់លំហាត់ &amp; ដំណោះស្រាយចូលសកម្មភាពគ្រូ-សិស្ស</span>
          </button>

          {/* MathType Formula Toolbar Toggle Button */}
          <button
            type="button"
            onClick={() => setShowMathToolbar((prev) => !prev)}
            title="បើក/បិទ របាររូបមន្ត MathType (Cambria Math & Times New Roman)"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
              showMathToolbar || isMathSubject
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 shadow-2xs hover:bg-indigo-100'
                : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 border-transparent'
            }`}
          >
            <span className="font-serif italic font-bold text-sm leading-none">∑</span>
            <span>MathType Font</span>
            {isMathSubject && (
              <span className="bg-indigo-600 text-white text-[9px] px-1.5 py-0.2 rounded-full font-sans font-bold">
                សកម្ម
              </span>
            )}
          </button>
        </div>

        {/* MathType Toolbar when toggled or in Direct Edit mode */}
        {(isEditable || showMathToolbar) && (
          <div className="w-full mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 animate-in fade-in duration-150">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <span className="font-serif text-sm italic font-bold">📐 MathType</span>
                <span>របាររូបមន្តគណិតវិទ្យា (Cambria Math & Times New Roman)</span>
                <span className="text-[10px] text-slate-500 font-normal font-sans">(ចុចដើម្បីចម្លងរូបមន្ត)</span>
              </span>
              <div className="flex items-center gap-2">
                {copied && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 animate-pulse">
                    <Check className="w-3.5 h-3.5" /> បានចម្លងរូបមន្តចូល Clipboard រួចរាល់!
                  </span>
                )}
                {!isEditable && (
                  <button
                    type="button"
                    onClick={() => setShowMathToolbar(false)}
                    className="text-slate-400 hover:text-slate-600 text-[11px] px-1.5 py-0.5 rounded hover:bg-slate-100 transition cursor-pointer"
                  >
                    ✕ បិទ
                  </button>
                )}
              </div>
            </div>
            <MathToolbar
              onInsertSymbol={(sym) => {
                navigator.clipboard.writeText(sym);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            />
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 italic flex items-center justify-between">
              <span>💡 ចុចលើរូបមន្ត MathType ខាងលើដើម្បីចម្លង (Copy) រួចចុច Ctrl+V (ឬ Paste) ចូលក្នុងប្រអប់អត្ថបទដែលអ្នកចង់បាន។</span>
              <span className="font-serif text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">✨ Font: Cambria Math / STIX Two Math / Times New Roman</span>
            </div>
          </div>
        )}
      </div>

      {/* Freehand Annotation Studio directly over the Lesson Sheet */}
      {isAnnotatingSheet && (
        <div className="max-w-[900px] mx-auto mb-4 animate-in fade-in zoom-in-95 duration-200 no-print">
          <LessonDrawingCanvas
            mode="overlay"
            lessonTitle={generalInfo.lessonTitle}
            subTopic={generalInfo.subTopic}
            subject={generalInfo.subject}
            grade={generalInfo.grade}
            onClose={() => setIsAnnotatingSheet(false)}
            availableSteps={[
              { key: 'step1', label: 'ជំហានទី១៖ រដ្ឋបាលថ្នាក់' },
              { key: 'step2', label: 'ជំហានទី២៖ រំឭកមេរៀនចាស់' },
              { key: 'step3', label: 'ជំហានទី៣៖ មេរៀនថ្មី & PISA' },
              { key: 'step4', label: 'ជំហានទី៤៖ ពង្រឹងចំណេះដឹង' },
              { key: 'step5', label: 'ជំហានទី៥៖ កិច្ចការផ្ទះ & បណ្តាំផ្ញើ' },
            ]}
            onSaveToStep={handleSaveOverlayDrawingToStep}
          />
        </div>
      )}

      {/* Lesson Sheet Paper (A4 Preview) */}
      <div
        id="printable-lesson-sheet"
        className="lesson-sheet bg-white rounded-xl shadow-lg border border-slate-200/80 p-6 sm:p-10 max-w-[900px] mx-auto text-slate-900 transition font-khmer"
      >
        {/* Admin Review & Approval Stamp */}
        {planRecord && (
          <div className="mb-5 no-print">
            {planRecord.status === 'approved' && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500 rounded-xl flex items-center justify-between gap-3 text-xs text-emerald-950 dark:text-emerald-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    ✓
                  </div>
                  <div>
                    <div className="font-bold flex items-center gap-1.5">
                      <span>បានត្រួតពិនិត្យ និងអនុម័តផ្លូវការ (MoEYS Approved)</span>
                      <span className="text-[10px] bg-emerald-200 dark:bg-emerald-900 px-1.5 py-0.2 rounded font-semibold">
                        {planRecord.reviewedBy || 'នាយកសាលា'}
                      </span>
                    </div>
                    {planRecord.feedback && (
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                        💬 <strong>មតិយោបល់៖</strong> {planRecord.feedback}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold text-right">
                  {planRecord.reviewedAt && new Date(planRecord.reviewedAt).toLocaleDateString('km-KH')}
                </div>
              </div>
            )}

            {planRecord.status === 'submitted' && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 animate-spin" />
                  <span>
                    កិច្ចតែងការនេះត្រូវបានដាក់ស្នើ និង<strong>កំពុងរង់ចាំការពិនិត្យពីនាយកសាលា (Pending Review)</strong>
                  </span>
                </div>
                {currentUser?.role === 'admin' && onApprovePlan && (
                  <button
                    type="button"
                    onClick={() => onApprovePlan()}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer"
                  >
                    ✓ អនុម័តឥឡូវនេះ
                  </button>
                )}
              </div>
            )}

            {planRecord.status === 'needs_revision' && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 rounded-xl space-y-1.5 text-xs text-red-950 dark:text-red-200">
                <div className="flex items-center justify-between">
                  <div className="font-bold flex items-center gap-1.5 text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4" />
                    <span>នាយកសាលាបានស្នើសុំឱ្យកែសម្រួលចំណុចខាងក្រោម៖</span>
                  </div>
                  {onSubmitForReview && (
                    <button
                      type="button"
                      onClick={onSubmitForReview}
                      className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded text-[11px] shadow-xs cursor-pointer"
                    >
                      📤 ដាក់ស្នើឡើងវិញ
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-line pl-5">
                  {planRecord.feedback}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Top Header: Kingdom of Cambodia & School (with Uploadable Logo) */}
        <div className="flex justify-between items-start border-b border-slate-300 pb-5 mb-6 gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4 text-left">
            {/* School Emblem / Logo with Upload Capability */}
            <div className="relative group shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-sky-600 p-0.5 bg-white shadow-xs flex items-center justify-center overflow-hidden">
                <img
                  src={teacherInfo.schoolLogoUrl || '/assets/aistudio/skun_school_logo.png'}
                  alt={teacherInfo.schoolName || 'LOGO សាលារៀន'}
                  className="w-full h-full object-contain rounded-full"
                />
              </div>

              {/* Hover / click overlay to upload */}
              <label
                htmlFor="school-logo-input"
                className="no-print absolute inset-0 bg-slate-900/70 rounded-full flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition cursor-pointer p-1 text-center"
                title="ចុចដើម្បី Upload LOGO សាលារៀនថ្មី"
              >
                <Upload className="w-4 h-4 mb-0.5 text-white" />
                <span className="text-[9px] font-bold leading-tight">ប្តូរ LOGO</span>
              </label>
              <input
                id="school-logo-input"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleSchoolLogoUpload(file);
                }}
                className="hidden"
              />

              {/* Action buttons under logo */}
              <div className="no-print flex items-center gap-1 mt-1.5 justify-center">
                <label
                  htmlFor="school-logo-input"
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded cursor-pointer transition shadow-2xs"
                  title="Upload LOGO សាលាពីកុំព្យូទ័រ/ទូរស័ព្ទ"
                >
                  <Upload className="w-2.5 h-2.5 text-sky-600" />
                  <span>Upload</span>
                </label>
                {teacherInfo.schoolLogoUrl && teacherInfo.schoolLogoUrl !== '/assets/aistudio/skun_school_logo.png' && (
                  <button
                    type="button"
                    onClick={handleResetSchoolLogo}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer transition shadow-2xs"
                    title="កំណត់ LOGO វិទ្យាល័យ ហ៊ុន សែន ស្គន់ ឡើងវិញ"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* School Metadata Details */}
            <div className="space-y-1">
              {isEditable ? (
                <input
                  type="text"
                  value={teacherInfo.schoolName}
                  onChange={(e) =>
                    onUpdatePlan({
                      ...plan,
                      teacherInfo: { ...teacherInfo, schoolName: e.target.value },
                    })
                  }
                  className="font-bold text-slate-900 text-sm border-b border-dashed border-sky-400 focus:outline-none w-full"
                />
              ) : (
                <div className="font-moul text-slate-900 text-xs sm:text-sm leading-snug">
                  {teacherInfo.schoolName}
                </div>
              )}

              <div className="text-xs font-medium text-slate-700">
                ក្រុមបច្ចេកទេស៖ <strong>{generalInfo.subject}</strong>
              </div>

              <div className="text-xs text-slate-600">
                គ្រូបង្រៀន៖ <strong>{teacherInfo.teacherName}</strong>{' '}
                {teacherInfo.phoneNumber && `(${teacherInfo.phoneNumber})`}
              </div>
            </div>
          </div>

          <div className="text-center shrink-0">
            <div className="font-moul text-slate-900 text-xs sm:text-sm tracking-wide">
              ព្រះរាជាណាចក្រកម្ពុជា
            </div>
            <div className="font-moul text-slate-800 text-[11px] sm:text-xs mt-1">
              ជាតិ សាសនា ព្រះមហាក្សត្រ
            </div>
            <div className="text-sky-600 text-xs tracking-widest mt-0.5">៚ ៚ ៚</div>
          </div>
        </div>

        {/* Document Title */}
        <div className="text-center my-5">
          <h1 className="font-moul text-xl sm:text-2xl text-slate-900 tracking-wide mb-1">
            កិច្ចតែងការបង្រៀន
          </h1>
          <p className="text-xs text-sky-700 font-semibold uppercase tracking-wider">
            ស្តង់ដារ ៥ ជំហាន (ក្រសួងអប់រំ យុវជន និងកីឡា)
          </p>
        </div>

        {/* General Info Metadata Grid */}
        <div className="bg-slate-50 border border-slate-300 rounded-lg p-3 sm:p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div>
            <span className="font-semibold text-slate-700">ឯកទេស៖</span>{' '}
            <span className="font-medium text-slate-900">{generalInfo.subject}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-700">កម្រិតថ្នាក់៖</span>{' '}
            <span className="font-medium text-slate-900">{generalInfo.grade}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-700">ជំពូក៖</span>{' '}
            <span className="font-moul text-slate-900">{generalInfo.chapter}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-700">មេរៀន៖</span>{' '}
            <span className="font-moul text-slate-900">{generalInfo.lessonTitle}</span>
          </div>
          <div className="sm:col-span-2">
            <span className="font-semibold text-slate-700">ប្រធានបទរង៖</span>{' '}
            {isEditable ? (
              <input
                type="text"
                value={generalInfo.subTopic}
                onChange={(e) =>
                  onUpdatePlan({
                    ...plan,
                    generalInfo: { ...generalInfo, subTopic: e.target.value },
                  })
                }
                className="font-bold text-sky-900 border-b border-dashed border-sky-400 focus:outline-none w-3/4 ml-1"
              />
            ) : (
              <span className="font-bold text-sky-900">
                <MathText text={sanitizeLessonPlanText(generalInfo.subTopic)} />
              </span>
            )}
          </div>
          <div>
            <span className="font-semibold text-slate-700">រយៈពេលបង្រៀន៖</span>{' '}
            <span className="font-medium text-slate-900">{generalInfo.duration}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-700">កាលបរិច្ឆេទ៖</span>{' '}
            <span className="font-medium text-slate-900">{teacherInfo.date}</span>
          </div>
          <div className="sm:col-span-2">
            <span className="font-semibold text-slate-700">កម្រិតលំបាកមេរៀន៖</span>{' '}
            {isEditable ? (
              <select
                aria-label="កែប្រែកម្រិតលំបាកមេរៀន"
                value={generalInfo.difficultyLevel || 'medium'}
                onChange={(e) =>
                  onUpdatePlan({
                    ...plan,
                    generalInfo: {
                      ...generalInfo,
                      difficultyLevel: e.target.value as any,
                    },
                  })
                }
                className="text-xs border border-slate-300 rounded px-1.5 py-0.5 font-bold text-slate-800 bg-white ml-1"
              >
                <option value="easy">🟢 មូលដ្ឋាន / ងាយ (Easy)</option>
                <option value="medium">🔵 ស្តង់ដារ / មធ្យម (Medium)</option>
                <option value="advanced">🟣 ខ្ពស់ / PISA (Advanced)</option>
              </select>
            ) : (
              <span
                className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded text-[11px] ml-1 ${
                  (generalInfo.difficultyLevel || 'medium') === 'easy'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                    ? 'bg-purple-100 text-purple-800 border border-purple-300'
                    : 'bg-sky-100 text-sky-800 border border-sky-300'
                }`}
              >
                {(generalInfo.difficultyLevel || 'medium') === 'easy'
                  ? '🟢 មូលដ្ឋាន / ងាយ (Easy)'
                  : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                  ? '🟣 ខ្ពស់ / PISA & សិស្សពូកែ (Advanced)'
                  : '🔵 ស្តង់ដារ / មធ្យម (Medium)'}
              </span>
            )}
          </div>
          <div className="sm:col-span-2">
            <span className="font-semibold text-slate-700">វិធីសាស្ត្របង្រៀន៖</span>{' '}
            <span className="text-slate-900 font-medium">{generalInfo.methodology}</span>
          </div>
          <div className="sm:col-span-2">
            <span className="font-semibold text-slate-700">យុទ្ធវិធីបង្រៀន៖</span>{' '}
            <span className="text-slate-900 font-medium">{generalInfo.strategy}</span>
          </div>
        </div>

        {/* Section I: Objectives */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-moul text-sm text-slate-900 border-b-2 border-sky-600 pb-1 inline-block">
              I. វត្ថុបំណងមេរៀន (Lesson Objectives)
            </h2>
            {isEditable && onEnhanceSection && (
              <button
                onClick={() =>
                  triggerEnhance(
                    'objectives',
                    'វត្ថុបំណងមេរៀន',
                    `ចំណេះដឹង:\n${objectives.knowledge.join('\n')}\nបំណិន:\n${objectives.skills.join('\n')}\nចរិយាសម្បទា:\n${objectives.attitude.join('\n')}`,
                    () => {}
                  )
                }
                disabled={enhancingKey === 'objectives'}
                className="no-print inline-flex items-center gap-1 text-[11px] text-sky-700 hover:text-sky-900"
              >
                <Sparkles className="w-3 h-3" />
                <span>{enhancingKey === 'objectives' ? 'កំពុងកែសម្រួល...' : 'កែលម្អដោយ AI'}</span>
              </button>
            )}
          </div>

          <div className="space-y-3 text-xs pl-2">
            {/* Knowledge */}
            <div>
              <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                <span>១. ចំណេះដឹង (Knowledge)</span>
                {isEditable && (
                  <button
                    onClick={addKnowledge}
                    className="no-print text-sky-600 hover:text-sky-800 text-[11px] flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> បន្ថែម
                  </button>
                )}
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-800 pl-2">
                {objectives.knowledge.map((k, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="mt-1">•</span>
                    {isEditable ? (
                      <div className="flex-1 flex items-center gap-1">
                        <input
                          type="text"
                          value={k}
                          onChange={(e) => updateKnowledge(i, e.target.value)}
                          className="w-full border border-slate-200 rounded px-2 py-0.5"
                        />
                        <button
                          onClick={() => removeKnowledge(i)}
                          className="text-red-500 hover:text-red-700 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <MathText text={k} />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Skills */}
            <div>
              <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                <span>២. បំណិន (Skills)</span>
                {isEditable && (
                  <button
                    onClick={addSkills}
                    className="no-print text-sky-600 hover:text-sky-800 text-[11px] flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> បន្ថែម
                  </button>
                )}
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-800 pl-2">
                {objectives.skills.map((s, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="mt-1">•</span>
                    {isEditable ? (
                      <div className="flex-1 flex items-center gap-1">
                        <input
                          type="text"
                          value={s}
                          onChange={(e) => updateSkills(i, e.target.value)}
                          className="w-full border border-slate-200 rounded px-2 py-0.5"
                        />
                        <button
                          onClick={() => removeSkills(i)}
                          className="text-red-500 hover:text-red-700 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <MathText text={s} />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Attitude */}
            <div>
              <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                <span>៣. ចរិយាសម្បទា (Attitude)</span>
                {isEditable && (
                  <button
                    onClick={addAttitude}
                    className="no-print text-sky-600 hover:text-sky-800 text-[11px] flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> បន្ថែម
                  </button>
                )}
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-800 pl-2">
                {objectives.attitude.map((a, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="mt-1">•</span>
                    {isEditable ? (
                      <div className="flex-1 flex items-center gap-1">
                        <input
                          type="text"
                          value={a}
                          onChange={(e) => updateAttitude(i, e.target.value)}
                          className="w-full border border-slate-200 rounded px-2 py-0.5"
                        />
                        <button
                          onClick={() => removeAttitude(i)}
                          className="text-red-500 hover:text-red-700 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <MathText text={a} />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Section II: Materials */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <h2 className="font-moul text-sm text-slate-900 border-b-2 border-sky-600 pb-1 inline-block">
              II. សម្ភារឧបទេស និងធនធានសិក្សា (Teaching Aids & Materials)
            </h2>
            <div className="flex items-center gap-1.5 no-print">
              {onOpenFolderModal && (
                <button
                  type="button"
                  onClick={onOpenFolderModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-md transition shadow-2xs cursor-pointer"
                  title="បើកមើលថតឯកសារមេរៀន (Lesson Documents Folder)"
                >
                  <FolderOpen className="w-3 h-3 text-amber-600" />
                  <span>ថតឯកសារមេរៀន ({plan.documentFolder?.documents?.length || 0})</span>
                </button>
              )}
              {onOpenWorksheetModal && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenWorksheetModal('materials')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-md transition shadow-2xs cursor-pointer"
                    title="បង្កើត Flashcards, ផ្ទាំងគំនូរបំព្រួញ, ឬការណែនាំពិសោធន៍"
                  >
                    <Layers className="w-3 h-3 text-emerald-600" />
                    <span>បង្កើតសម្ភារៈឩទេស</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWorksheetModal('worksheet')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 rounded-md transition shadow-2xs cursor-pointer"
                    title="បង្កើតសន្លឹកកិច្ចការសិស្ស"
                  >
                    <Sparkles className="w-3 h-3 text-indigo-600" />
                    <span>បង្កើតសន្លឹកកិច្ចការ</span>
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pl-2">
            <div className="bg-slate-50/70 p-3 rounded border border-slate-200">
              <div className="font-bold text-slate-800 mb-1">១. សម្រាប់គ្រូ (Teacher)៖</div>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {materials.teacherMaterials.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-50/70 p-3 rounded border border-slate-200">
              <div className="font-bold text-slate-800 mb-1">២. សម្រាប់សិស្ស (Students)៖</div>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {materials.studentMaterials.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Section II.3: Lesson Documents Folder Card */}
          <div className="mt-3.5 pl-2">
            <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 shrink-0 mt-0.5">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-amber-950">
                      ៣. {plan.documentFolder?.folderName || 'ថតឯកសារមេរៀន (Lesson Documents Folder)'}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-amber-200 text-amber-800">
                      {plan.documentFolder?.documents?.length || 0} ឯកសារ
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {plan.documentFolder?.description || 'បណ្តុំឯកសារយោង សៀវភៅគោល សន្លឹកកិច្ចការ និងសម្ភារឧបទេស'}
                  </p>

                  {/* Document Quick Chips */}
                  {plan.documentFolder && plan.documentFolder.documents.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {plan.documentFolder.documents.slice(0, 4).map((doc) => (
                        <div
                          key={doc.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white text-slate-700 border border-slate-200 shadow-2xs"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span className="max-w-[170px] truncate">{doc.title}</span>
                          {doc.fileName && (
                            <span className="text-slate-400 text-[9px]">({doc.fileSize || doc.fileType})</span>
                          )}
                        </div>
                      ))}
                      {plan.documentFolder.documents.length > 4 && (
                        <span className="text-[10px] text-amber-700 font-semibold">
                          +{plan.documentFolder.documents.length - 4} ឯកសារទៀត
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {onOpenFolderModal && (
                <div className="no-print self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={onOpenFolderModal}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-200/80 hover:bg-amber-300 rounded-lg transition cursor-pointer shadow-2xs"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-amber-700" />
                    <span>បើកមើលថតឯកសារ</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section III: 5 Steps Teaching Process Table */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-moul text-sm text-slate-900 border-b-2 border-sky-600 pb-1 inline-block">
              III. ដំណើរការបង្រៀន និងរៀន (Teaching and Learning Process)
            </h2>
            {isEditable && (
              <button
                onClick={addStep3Activity}
                className="no-print text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> បន្ថែមសកម្មភាពក្នុងជំហានទី៣
              </button>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-900 rounded-sm">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900">
                  <th className="border-r border-slate-400 p-2.5 text-center w-[33%]">
                    សកម្មភាពគ្រូ
                  </th>
                  <th className="border-r border-slate-400 p-2.5 text-center w-[34%]">
                    ជំហានបង្រៀន និង ខ្លឹមសារមេរៀន
                  </th>
                  <th className="p-2.5 text-center w-[33%]">
                    សកម្មភាពសិស្ស
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400 text-slate-900">
                {/* Step 1: Admin */}
                <tr className="align-top">
                  {/* Column 1: Teacher Activity */}
                  <td className="border-r border-slate-400 p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <textarea
                        value={steps.step1.teacherActivity}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step1: { ...steps.step1, teacherActivity: e.target.value },
                            },
                          })
                        }
                        rows={4}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <MathText text={steps.step1.teacherActivity} />
                    )}
                  </td>

                  {/* Column 2: Step & Content */}
                  <td className="border-r border-slate-400 p-2.5 font-medium w-[34%]">
                    <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-slate-200">
                      <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <span className="font-moul text-xs text-sky-950">ជំហានទី១៖ រដ្ឋបាលថ្នាក់</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="px-2 py-0.5 bg-sky-100 text-sky-800 rounded-full font-semibold text-[10.5px]">
                          {steps.step1.time}
                        </span>
                        {steps.step1.imageUrl ? (
                          <div className="no-print flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openImageModal('step1', steps.step1.imageUrl, steps.step1.imageCaption)}
                              className="text-[10px] text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-medium transition"
                              title="ប្តូររូបភាព ឬ Upload ថ្មី"
                            >
                              <ImageIcon className="w-3 h-3 text-sky-600" /> រូបភាព/Upload
                            </button>
                            {isEditable && (
                              <button
                                type="button"
                                onClick={() => removeStepImage('step1')}
                                className="text-[10px] text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50"
                                title="លុបរូបភាពចេញ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openImageModal('step1')}
                            className="no-print text-[10px] text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-dashed border-sky-300 px-1.5 py-0.5 rounded flex items-center gap-1 font-medium transition"
                            title="បន្ថែមរូបភាព ឬ Upload"
                          >
                            <Upload className="w-3 h-3 text-sky-600" />
                            <span>Upload រូបភាព</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditable ? (
                      <textarea
                        value={steps.step1.content}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step1: { ...steps.step1, content: e.target.value },
                            },
                          })
                        }
                        rows={2}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <div className="text-slate-800 leading-relaxed font-normal">
                        <MathText text={steps.step1.content} />
                      </div>
                    )}

                    {/* Step 1 Illustration */}
                    {steps.step1.imageUrl && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-300 rounded-lg text-center">
                        <img
                          src={steps.step1.imageUrl}
                          alt={steps.step1.imageCaption || 'ដ្យាក្រាមរដ្ឋបាលថ្នាក់'}
                          className="max-h-28 mx-auto rounded object-contain"
                        />
                        {isEditable ? (
                          <div className="mt-2 text-left bg-white p-2 rounded-lg border-2 border-sky-300 shadow-xs">
                            <label className="text-xs font-bold text-slate-900 block mb-1 flex items-center gap-1">
                              <span className="text-sky-600 font-black">🔍</span>
                              <span>កែសម្រួលចំណងជើងពន្យល់រូបភាព៖</span>
                            </label>
                            <input
                              type="text"
                              value={steps.step1.imageCaption || ''}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  steps: {
                                    ...steps,
                                    step1: { ...steps.step1, imageCaption: e.target.value },
                                  },
                                })
                              }
                              placeholder="វាយបញ្ចូលចំណងជើងពន្យល់រូបភាព..."
                              className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div className="text-xs sm:text-sm font-bold text-slate-950 mt-2 px-3 py-1.5 bg-white border-2 border-slate-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs max-w-full">
                            <span className="text-sky-700 font-black text-sm shrink-0">🔍</span>
                            <span className="text-slate-950 font-bold">{steps.step1.imageCaption || 'ដ្យាក្រាមរដ្ឋបាលថ្នាក់'}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Column 3: Student Activity */}
                  <td className="p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <textarea
                        value={steps.step1.studentActivity}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step1: { ...steps.step1, studentActivity: e.target.value },
                            },
                          })
                        }
                        rows={4}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <MathText text={steps.step1.studentActivity} />
                    )}
                  </td>
                </tr>

                {/* Step 2: Review & Exercises */}
                <tr className="align-top bg-amber-50/20">
                  {/* Column 1: Teacher Activity */}
                  <td className="border-r border-slate-400 p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <textarea
                        value={steps.step2.teacherActivity}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step2: { ...steps.step2, teacherActivity: e.target.value },
                            },
                          })
                        }
                        rows={5}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <MathText text={steps.step2.teacherActivity} />
                    )}

                    {/* Teacher Question Box for Step 2 (matching red box design) */}
                    {step2Exercises.length > 0 && (
                      <div className="mt-2.5 p-2.5 rounded-xl border-2 border-amber-300 bg-amber-50/70 shadow-xs text-xs space-y-1.5">
                        <div className="font-bold text-amber-950 flex items-center gap-1.5 pb-1 border-b border-amber-300/80">
                          <span className="text-amber-700">✏️</span>
                          <span>ប្រធានសំណួរ/លំហាត់រំឭក (គ្រូដាក់)៖</span>
                        </div>
                        {step2Exercises.map((ex, i) => {
                          const qPart =
                            ex.split('(ចម្លើយ')[0]
                              ?.replace(/^[0-9\.\s]+/, '')
                              .replace(/^សំណួរទី[^\s]+៖?\s*/, '')
                              .replace(/^លំហាត់រំឭកទី[^\s]+៖?\s*/, '')
                              .trim() || ex;
                          return (
                            <div key={i} className="bg-white p-2 rounded-lg border border-amber-300/80 text-xs text-slate-900 leading-relaxed font-normal shadow-2xs">
                              <strong className="text-amber-900">{i + 1}.</strong> <MathText text={qPart} />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </td>

                  {/* Column 2: Step & Content */}
                  <td className="border-r border-slate-400 p-2.5 font-medium w-[34%]">
                    <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-amber-200">
                      <div className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
                        <span className="font-moul text-xs text-amber-950">ជំហានទី២៖ រំឭកមេរៀនចាស់</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full font-semibold text-[10.5px]">
                          {steps.step2.time}
                        </span>
                        {steps.step2.imageUrl ? (
                          <div className="no-print flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openImageModal('step2', steps.step2.imageUrl, steps.step2.imageCaption)}
                              className="text-[10px] text-amber-800 hover:text-amber-950 bg-amber-100/70 hover:bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-medium transition"
                              title="ប្តូររូបភាព ឬ Upload ថ្មី"
                            >
                              <ImageIcon className="w-3 h-3 text-amber-700" /> រូបភាព/Upload
                            </button>
                            {isEditable && (
                              <button
                                type="button"
                                onClick={() => removeStepImage('step2')}
                                className="text-[10px] text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50"
                                title="លុបរូបភាពចេញ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openImageModal('step2')}
                            className="no-print text-[10px] text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-300 px-1.5 py-0.5 rounded flex items-center gap-1 font-medium transition"
                            title="បន្ថែមរូបភាព ឬ Upload"
                          >
                            <Upload className="w-3 h-3 text-amber-700" />
                            <span>Upload រូបភាព</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditable ? (
                      <textarea
                        value={steps.step2.content}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step2: { ...steps.step2, content: e.target.value },
                            },
                          })
                        }
                        rows={2}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <div className="text-slate-800 leading-relaxed font-normal mb-2">
                        <MathText text={steps.step2.content} />
                      </div>
                    )}

                    {/* Step 2 Diagram / Image with Direct Upload Zone */}
                    {steps.step2.imageUrl ? (
                      <div className="mt-2 mb-2 p-2.5 bg-white border-2 border-amber-300 rounded-xl text-center shadow-xs">
                        <img
                          src={steps.step2.imageUrl}
                          alt={steps.step2.imageCaption || 'ដ្យាក្រាមរំឭកមេរៀន'}
                          className="max-h-36 mx-auto rounded-lg object-contain border border-slate-200"
                        />

                        {/* Action buttons under image */}
                        <div className="no-print mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                          <label
                            htmlFor="upload-direct-step2"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md cursor-pointer transition shadow-2xs"
                            title="Upload រូបភាពថ្មីពីកុំព្យូទ័រ/ទូរស័ព្ទ"
                          >
                            <Upload className="w-3 h-3 text-amber-700" />
                            <span>ប្តូររូបភាព (Upload ថ្មី)</span>
                          </label>
                          <input
                            id="upload-direct-step2"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleDirectStepFileUpload('step2', f);
                            }}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => openImageModal('step2', steps.step2.imageUrl, steps.step2.imageCaption)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition shadow-2xs"
                            title="កែសម្រួលដ្យាក្រាម ឬគំនូរ"
                          >
                            <PenTool className="w-3 h-3 text-slate-600" />
                            <span>កែ/គំនូរ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStepImage('step2')}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition shadow-2xs"
                            title="លុបរូបភាពចេញ"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>លុប</span>
                          </button>
                        </div>

                        {isEditable ? (
                          <div className="mt-2 text-left bg-amber-50 p-2 rounded-lg border-2 border-amber-300 shadow-xs">
                            <label className="text-xs font-bold text-amber-950 block mb-1 flex items-center gap-1">
                              <span className="text-amber-700 font-black">🔍</span>
                              <span>កែសម្រួលចំណងជើងពន្យល់រូបភាព៖</span>
                            </label>
                            <input
                              type="text"
                              value={steps.step2.imageCaption || ''}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  steps: {
                                    ...steps,
                                    step2: { ...steps.step2, imageCaption: e.target.value },
                                  },
                                })
                              }
                              placeholder="វាយបញ្ចូលចំណងជើងពន្យល់រូបភាព..."
                              className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border border-amber-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div className="text-xs sm:text-sm font-bold text-slate-950 mt-2 px-3 py-1.5 bg-amber-50 border-2 border-amber-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs max-w-full">
                            <span className="text-amber-800 font-black text-sm shrink-0">🔍</span>
                            <span className="text-slate-950 font-bold">{steps.step2.imageCaption || 'ដ្យាក្រាមរំឭកមេរៀនចាស់'}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Dedicated Empty State Upload Zone for Step 2 */
                      <div className="no-print mt-2 mb-2 p-3 bg-amber-50/70 hover:bg-amber-100/70 border-2 border-dashed border-amber-300 rounded-xl text-center transition">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <div className="p-2 bg-amber-100 rounded-full text-amber-700">
                            <ImagePlus className="w-5 h-5" />
                          </div>
                          <div className="text-xs font-bold text-amber-950">
                            📷 កន្លែងដាក់រូបភាព ឬ Upload រូបភាព (ជំហានទី២)
                          </div>
                          <p className="text-[10.5px] text-slate-600 max-w-xs">
                            រូបភាពឧបទេស គំនូសបន្ទាត់ចំនួន ឬរូបភាពរំលឹកមេរៀនចាស់
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <label
                              htmlFor="upload-direct-step2"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-200/90 hover:bg-amber-300 border border-amber-400 rounded-lg cursor-pointer transition shadow-2xs"
                              title="Upload រូបភាពពីឧបករណ៍ (PC / ទូរស័ព្ទ)"
                            >
                              <Upload className="w-3.5 h-3.5 text-amber-800" />
                              <span>Upload រូបភាព</span>
                            </label>
                            <input
                              id="upload-direct-step2"
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleDirectStepFileUpload('step2', f);
                              }}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => openImageModal('step2')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition shadow-2xs"
                              title="ជ្រើសរើសដ្យាក្រាម ឬគូររូបភាព"
                            >
                              <Layers className="w-3.5 h-3.5 text-slate-600" />
                              <span>ដ្យាក្រាម/គំនូរ</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 2 Review Exercises Box (matching red box design) */}
                    <div className="mt-2 p-2.5 bg-amber-50/70 border-2 border-amber-300 rounded-xl shadow-xs">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-950 mb-2 pb-1.5 border-b border-amber-300/80">
                        <span className="flex items-center gap-1.5">
                          <span className="text-amber-700">✏️</span>
                          <span>លំហាត់រំឭកមេរៀនចាស់ (Review Exercises)</span>
                        </span>
                        {isEditable && (
                          <button
                            onClick={addStep2Exercise}
                            className="no-print text-amber-800 hover:text-amber-950 text-[10px] font-bold flex items-center gap-0.5 bg-white px-2 py-0.5 rounded border border-amber-300 shadow-2xs"
                          >
                            <Plus className="w-3 h-3" /> ថែមលំហាត់
                          </button>
                        )}
                      </div>
                      <div className="space-y-2 text-xs">
                        {step2Exercises.map((ex, i) => {
                          const qPart =
                            ex.split('(ចម្លើយ')[0]
                              ?.replace(/^[0-9\.\s]+/, '')
                              .replace(/^សំណួរទី[^\s]+៖?\s*/, '')
                              .replace(/^លំហាត់រំឭកទី[^\s]+៖?\s*/, '')
                              .trim() || ex;
                          let ansPart = '';
                          if (ex.includes('ចម្លើយ៖')) {
                            ansPart = ex.split('ចម្លើយ៖')[1]?.replace(/\)$/, '').trim() || '';
                          } else if (ex.includes('(')) {
                            ansPart = ex.split('(')[1]?.replace(/\)$/, '').trim() || '';
                          }
                          return (
                            <div key={i} className="p-2.5 rounded-lg border border-amber-300/80 bg-white shadow-2xs space-y-1.5">
                              {/* Question box */}
                              <div className="flex items-start justify-between gap-1">
                                <div className="text-slate-900 leading-relaxed font-normal flex-1">
                                  <strong className="text-amber-900 mr-1">{i + 1}.</strong>
                                  {isEditable ? (
                                    <input
                                      type="text"
                                      value={ex}
                                      onChange={(e) => updateStep2Exercise(i, e.target.value)}
                                      className="w-full text-xs border border-amber-300 rounded px-1.5 py-0.5"
                                    />
                                  ) : (
                                    <MathText text={qPart} />
                                  )}
                                </div>
                                {isEditable && (
                                  <button
                                    onClick={() => removeStep2Exercise(i)}
                                    className="text-red-500 hover:text-red-700 p-0.5 shrink-0"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              {/* Solution Hint / Answer box */}
                              {ansPart && (
                                <div className="p-2 bg-emerald-50/90 rounded-md border border-emerald-300 text-xs text-emerald-950 font-normal">
                                  💡 <strong className="text-emerald-950 font-bold">គន្លឹះ និងចម្លើយ (Solution)៖</strong>{' '}
                                  <MathText text={ansPart} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </td>

                  {/* Column 3: Student Activity */}
                  <td className="p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <textarea
                        value={steps.step2.studentActivity}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step2: { ...steps.step2, studentActivity: e.target.value },
                            },
                          })
                        }
                        rows={5}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <MathText text={steps.step2.studentActivity} />
                    )}

                    {/* Student Solution Steps Box for Step 2 (matching red box design) */}
                    {step2Exercises.length > 0 && (
                      <div className="mt-2.5 p-2.5 rounded-xl border-2 border-emerald-300 bg-emerald-50/70 shadow-xs text-xs space-y-1.5">
                        <div className="font-bold text-emerald-950 flex items-center gap-1.5 pb-1 border-b border-emerald-300/80">
                          <span className="text-emerald-700">💡</span>
                          <span>គន្លឹះ និងចម្លើយរំឭក (សិស្សឆ្លើយ និងកត់ត្រា)៖</span>
                        </div>
                        {step2Exercises.map((ex, i) => {
                          let ansPart = ex;
                          if (ex.includes('ចម្លើយ៖')) {
                            ansPart = ex.split('ចម្លើយ៖')[1]?.replace(/\)$/, '').trim() || ex;
                          } else if (ex.includes('(')) {
                            ansPart = ex.split('(')[1]?.replace(/\)$/, '').trim() || ex;
                          }
                          return (
                            <div key={i} className="bg-white p-2 rounded-lg border border-emerald-300/80 text-xs text-emerald-950 leading-relaxed font-normal shadow-2xs">
                              <strong className="text-emerald-900">{i + 1}.</strong> 💡 <strong>ចម្លើយ៖</strong> <MathText text={ansPart} />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </td>
                </tr>

                {/* Step 3: Main Header Banner & 3 Exercises (Including PISA) */}
                <tr className="bg-slate-100/90 border-y-2 border-slate-400">
                  <td colSpan={3} className="p-3 text-center">
                    <div className="relative mb-2">
                      <div className="flex flex-col items-center justify-center text-center gap-1">
                        <div className="font-moul text-sm text-slate-900 tracking-wide">
                          ជំហានទី៣
                        </div>
                        <div className="font-moul text-xs text-sky-800">
                          ខ្លឹមសារមេរៀនថ្មី ({steps.step3?.[0]?.time || '៦០នាទី'})
                        </div>
                        <div className="font-moul text-xs text-slate-900">
                          {generalInfo.chapter ? `${generalInfo.chapter}៖ ${generalInfo.lessonTitle}` : generalInfo.lessonTitle}
                        </div>
                        {generalInfo.subTopic && (
                          <div className="font-bold text-xs text-sky-950 mt-0.5 space-y-0.5">
                            {step3SelectedSubTopics.length > 1 ? (
                              step3SelectedSubTopics.slice(0, MAX_SUBTOPICS_PER_SESSION).map((st, idx) => (
                                <div key={`${st}-${idx}`} className="leading-relaxed">
                                  <MathText text={sanitizeLessonPlanText(st)} />
                                </div>
                              ))
                            ) : (
                              <MathText text={sanitizeLessonPlanText(generalInfo.subTopic)} />
                            )}
                          </div>
                        )}

                        {/* Interactive 1-or-2 Sub-point Switcher & Inline Picker (no-print) */}
                        <div className="no-print mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                          <span className="text-[10.5px] font-semibold text-slate-600">
                            ចំណងជើងរង៖
                          </span>
                          <div className="inline-flex items-center rounded-lg border border-sky-200 bg-white p-0.5 shadow-2xs">
                            <button
                              type="button"
                              onClick={() => handleStep3SelectCount(1)}
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                                step3SubTopicCount === 1
                                  ? 'bg-sky-600 text-white shadow-2xs'
                                  : 'text-slate-700 hover:bg-sky-50'
                              }`}
                              title="បង្ហាញ និងបង្រៀនម្ដង ១ ចំណុច"
                            >
                              ១ ចំណុច
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStep3SelectCount(2)}
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                                step3SubTopicCount === 2
                                  ? 'bg-sky-600 text-white shadow-2xs'
                                  : 'text-slate-700 hover:bg-sky-50'
                              }`}
                              title="បង្ហាញ និងបង្រៀនម្ដង ២ ចំណុច"
                            >
                              ២ ចំណុច
                            </button>
                          </div>

                          {step3AvailableSubTopics.length > 1 && (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStep3StepThrough(-1)}
                                className="px-1.5 py-0.5 rounded-md border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-300 text-[10.5px] font-semibold text-slate-700 inline-flex items-center gap-0.5 transition cursor-pointer"
                                title="ទៅចំណុចរងមុន"
                              >
                                <ChevronLeft className="w-3 h-3" />
                                <span>មុន</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStep3StepThrough(1)}
                                className="px-1.5 py-0.5 rounded-md border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-300 text-[10.5px] font-semibold text-slate-700 inline-flex items-center gap-0.5 transition cursor-pointer"
                                title="ប្តូរទៅចំណុចរងបន្ទាប់"
                              >
                                <span>បន្ទាប់</span>
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setStep3SubTopicHint(null);
                              setShowStep3SubTopicPicker((prev) => !prev);
                            }}
                            className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                              showStep3SubTopicPicker
                                ? 'bg-sky-100 text-sky-900 border-sky-400'
                                : 'bg-white text-sky-800 border-sky-300 hover:bg-sky-50'
                            }`}
                            title="ជ្រើសរើសចំណុចរងលម្អិត (១ ឬ ២ ចំណុច)"
                          >
                            <Layers className="w-3 h-3 text-sky-600" />
                            <span>
                              ជ្រើសចំណុចរង ({Math.min(step3SelectedSubTopics.length || 1, 2)}/2)
                            </span>
                            {showStep3SubTopicPicker ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>

                        {step3SubTopicHint && (
                          <div className="no-print mt-1.5 max-w-xl mx-auto text-[10.5px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 flex items-center justify-between gap-2 text-left">
                            <span>{step3SubTopicHint}</span>
                            <button
                              type="button"
                              onClick={() => setStep3SubTopicHint(null)}
                              className="text-amber-600 hover:text-amber-900 cursor-pointer shrink-0"
                              aria-label="បិទ"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {showStep3SubTopicPicker && (
                          <div className="no-print mt-2 max-w-3xl mx-auto w-full bg-white border border-sky-300 rounded-xl p-2.5 shadow-sm text-left">
                            <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-slate-100">
                              <span className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5 text-sky-600" />
                                <span>
                                  ជ្រើសចំណងជើងរងម្ដង ១ ចំណុច ឬ ២ ចំណុច ({Math.min(step3SelectedSubTopics.length, 2)}/2)
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowStep3SubTopicPicker(false)}
                                className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5 rounded"
                                aria-label="បិទផ្ទាំងជ្រើសចំណងជើងរង"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {step3AvailableSubTopics.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mb-2">
                                {step3AvailableSubTopics.map((st, idx) => {
                                  const pickedOrder = step3SelectedSubTopics.indexOf(st);
                                  const isSelected = pickedOrder !== -1;
                                  const isAtCap =
                                    !isSelected && step3SelectedSubTopics.length >= MAX_SUBTOPICS_PER_SESSION;
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => handleStep3ToggleSubTopic(st)}
                                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-[11px] text-left transition cursor-pointer ${
                                        isSelected
                                          ? 'bg-sky-600 text-white border-sky-700 font-bold shadow-2xs'
                                          : isAtCap
                                          ? 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800'
                                          : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-sky-50 hover:border-sky-300'
                                      }`}
                                      title={st}
                                    >
                                      <span
                                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[9.5px] font-extrabold shrink-0 border ${
                                          isSelected
                                            ? 'bg-white text-sky-700 border-white'
                                            : 'bg-white text-slate-500 border-slate-300'
                                        }`}
                                      >
                                        {isSelected ? pickedOrder + 1 : idx + 1}
                                      </span>
                                      <span className="line-clamp-2 leading-snug">{st}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100">
                              <span className="text-[10.5px] font-semibold text-slate-600 shrink-0">
                                កែអក្សរផ្ទាល់៖
                              </span>
                              <input
                                type="text"
                                value={generalInfo.subTopic}
                                onChange={(e) =>
                                  onUpdatePlan({
                                    ...plan,
                                    generalInfo: { ...generalInfo, subTopic: e.target.value },
                                  })
                                }
                                className="flex-1 text-[11px] rounded-md border border-slate-200 px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium"
                                placeholder="វាយបញ្ចូលចំណងជើងរង..."
                              />
                            </div>
                          </div>
                        )}

                        <div className="text-[11px] text-slate-600 mt-1">
                          (វិធីសាស្ត្រ៖ {generalInfo.methodology} | យុទ្ធវិធី៖ {generalInfo.strategy})
                        </div>
                      </div>

                      <div className="no-print mt-2 flex justify-center items-center gap-1.5">
                        {steps.step3ImageUrl ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                openImageModal('step3', steps.step3ImageUrl, steps.step3ImageCaption)
                              }
                              className="text-[11px] text-sky-800 bg-white hover:bg-sky-50 border border-sky-300 px-2.5 py-1 rounded shadow-xs flex items-center gap-1 font-medium transition"
                              title="ប្តូរដ្យាក្រាម ឬ Upload រូបភាពថ្មី"
                            >
                              <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                              <span>ប្តូរដ្យាក្រាម/Upload រូបភាព</span>
                            </button>
                            {isEditable && (
                              <button
                                type="button"
                                onClick={() => removeStepImage('step3')}
                                className="text-xs text-red-500 hover:text-red-700 p-1 bg-white hover:bg-red-50 rounded border border-red-200"
                                title="លុបរូបភាពជំហានទី៣ចេញ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openImageModal('step3')}
                            className="text-[11px] text-sky-800 bg-white hover:bg-sky-50 border border-dashed border-sky-400 px-2.5 py-1 rounded shadow-xs flex items-center gap-1 font-medium transition"
                            title="បន្ថែមដ្យាក្រាម ឬ Upload រូបភាព"
                          >
                            <Upload className="w-3.5 h-3.5 text-sky-600" />
                            <span>+ Upload រូបភាព/ដ្យាក្រាមជំហានទី៣</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Step 3 Visual & 3 Exercises Grid */}
                    <div className="flex flex-col lg:flex-row gap-3 items-start mt-2">
                      {/* Step 3 Diagram Card or Dedicated Upload Zone */}
                      {steps.step3ImageUrl ? (
                        <div className="w-full lg:w-[34%] shrink-0 p-2.5 bg-white rounded-xl border-2 border-sky-300 text-center shadow-xs">
                          <img
                            src={steps.step3ImageUrl}
                            alt={steps.step3ImageCaption || 'ដ្យាក្រាមមេរៀនថ្មី'}
                            className="max-h-36 mx-auto rounded-lg object-contain border border-slate-200"
                          />

                          {/* Quick action buttons under image */}
                          <div className="no-print mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                            <label
                              htmlFor="upload-direct-step3"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 border border-sky-300 rounded-md cursor-pointer transition shadow-2xs"
                              title="Upload រូបភាពថ្មីពីកុំព្យូទ័រ/ទូរស័ព្ទ"
                            >
                              <Upload className="w-3 h-3 text-sky-700" />
                              <span>ប្តូររូបភាព</span>
                            </label>
                            <input
                              id="upload-direct-step3"
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleDirectStepFileUpload('step3', f);
                              }}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => openImageModal('step3', steps.step3ImageUrl, steps.step3ImageCaption)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition shadow-2xs"
                              title="កែសម្រួលដ្យាក្រាម ឬគូររូបភាព"
                            >
                              <PenTool className="w-3 h-3 text-slate-600" />
                              <span>កែ/គំនូរ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStepImage('step3')}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition shadow-2xs"
                              title="លុបរូបភាពជំហានទី៣ចេញ"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>លុប</span>
                            </button>
                          </div>

                          {isEditable ? (
                            <div className="mt-2 text-left bg-sky-50 p-2 rounded-lg border-2 border-sky-300 shadow-xs">
                              <label className="text-xs font-bold text-sky-950 block mb-1 flex items-center gap-1">
                                <span className="text-sky-700 font-black">🔍</span>
                                <span>កែសម្រួលចំណងជើងពន្យល់ដ្យាក្រាម៖</span>
                              </label>
                              <input
                                type="text"
                                value={steps.step3ImageCaption || ''}
                                onChange={(e) =>
                                  onUpdatePlan({
                                    ...plan,
                                    steps: {
                                      ...steps,
                                      step3ImageCaption: e.target.value,
                                    },
                                  })
                                }
                                placeholder="វាយបញ្ចូលចំណងជើងពន្យល់ដ្យាក្រាម..."
                                className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border border-sky-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                              />
                            </div>
                          ) : (
                            <div className="text-xs sm:text-sm font-bold text-slate-950 mt-2 px-3 py-1.5 bg-sky-50 border-2 border-sky-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs max-w-full">
                              <span className="text-sky-800 font-black text-sm shrink-0">🔍</span>
                              <span className="text-slate-950 font-bold">{steps.step3ImageCaption || 'ដ្យាក្រាមមេរៀនថ្មី'}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Dedicated Empty State Upload Zone for Step 3 */
                        <div className="no-print w-full lg:w-[32%] shrink-0 p-3 bg-white/90 hover:bg-white border-2 border-dashed border-sky-400 rounded-xl text-center shadow-xs transition">
                          <div className="flex flex-col items-center justify-center gap-1.5">
                            <div className="p-2 bg-sky-100 rounded-full text-sky-700">
                              <ImagePlus className="w-5 h-5" />
                            </div>
                            <div className="text-xs font-bold text-sky-950">
                              📷 កន្លែងដាក់រូបភាព ឬ Upload រូបភាព (ជំហានទី៣)
                            </div>
                            <p className="text-[10px] text-slate-600">
                              ដ្យាក្រាមខ្លឹមសារមេរៀនថ្មី ឬរូបភាពតារាងលេខ
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <label
                                htmlFor="upload-direct-step3-empty"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 border border-sky-300 rounded-lg cursor-pointer transition shadow-2xs"
                                title="Upload រូបភាពពីឧបករណ៍"
                              >
                                <Upload className="w-3 h-3 text-sky-700" />
                                <span>Upload រូបភាព</span>
                              </label>
                              <input
                                id="upload-direct-step3-empty"
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleDirectStepFileUpload('step3', f);
                                }}
                                className="hidden"
                              />
                              <button
                                type="button"
                                onClick={() => openImageModal('step3')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition shadow-2xs"
                                title="ជ្រើសរើសដ្យាក្រាម"
                              >
                                <Layers className="w-3 h-3 text-slate-600" />
                                <span>ដ្យាក្រាម</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 3 Exercises Container (3 Exercises: Direct, Intermediate, and PISA) */}
                      <div className="flex-1 w-full p-2.5 bg-emerald-50/70 border border-emerald-300 rounded-lg">
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-emerald-950 mb-2">
                          <span className="flex items-center gap-1.5">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                            <span>លំហាត់អនុវត្ត ៣ កម្រិត (រួមទាំងលំហាត់ស្តង់ដារអន្តរជាតិ PISA)</span>
                          </span>
                          <div className="no-print flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={applyConcreteMathPackage}
                              className="text-emerald-800 hover:text-emerald-950 bg-white hover:bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 shadow-2xs transition"
                              title="បំពេញលំហាត់គំរូ និង PISA ជាក់ស្តែងគ្រប់ចំនុចក្នុងជំហានទី៣ និងទី៤"
                            >
                              <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
                              <span>⚡ បំពេញលំហាត់គំរូ &amp; PISA គ្រប់ចំនុច</span>
                            </button>
                            {isEditable && (
                              <button
                                onClick={addStep3Ex}
                                className="no-print text-emerald-700 hover:text-emerald-900 text-[10px] font-semibold flex items-center gap-0.5 bg-white px-2 py-0.5 rounded border border-emerald-200"
                              >
                                <Plus className="w-3 h-3" /> ថែមលំហាត់
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          {step3Exercises.map((ex, idx) => (
                            <div
                              key={idx}
                              className={`p-2 rounded-lg border text-xs flex flex-col justify-between ${
                                ex.isPisa
                                  ? 'bg-amber-50/95 border-amber-400 ring-1 ring-amber-300 shadow-xs'
                                  : 'bg-white border-slate-200 shadow-xs'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  {isEditable ? (
                                    <input
                                      type="text"
                                      value={ex.title}
                                      onChange={(e) =>
                                        updateStep3Ex(idx, { title: e.target.value })
                                      }
                                      className="font-bold text-[11px] text-slate-900 border rounded px-1 py-0.5 w-full"
                                    />
                                  ) : (
                                    <span className="font-bold text-[11px] text-slate-900">
                                      <MathText text={ex.title} />
                                    </span>
                                  )}
                                  {ex.isPisa && (
                                    <span className="bg-amber-600 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-full shrink-0 flex items-center gap-0.5">
                                      <Star className="w-2.5 h-2.5 fill-white" /> PISA
                                    </span>
                                  )}
                                  {isEditable && (
                                    <button
                                      onClick={() => removeStep3Ex(idx)}
                                      className="text-red-500 hover:text-red-700 p-0.5 shrink-0"
                                      title="លុបលំហាត់"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                {isEditable ? (
                                  <textarea
                                    value={ex.question}
                                    onChange={(e) =>
                                      updateStep3Ex(idx, { question: e.target.value })
                                    }
                                    rows={3}
                                    className="w-full text-[11px] border rounded p-1 mb-1"
                                  />
                                ) : (
                                  <p className="text-[11px] text-slate-800 leading-relaxed">
                                    <MathText text={ex.question} />
                                  </p>
                                )}
                              </div>
                              {ex.solutionHint && (
                                <div className="mt-1 pt-1 border-t border-slate-100 text-[10px] text-slate-600">
                                  {isEditable ? (
                                    <input
                                      type="text"
                                      value={ex.solutionHint}
                                      onChange={(e) =>
                                        updateStep3Ex(idx, { solutionHint: e.target.value })
                                      }
                                      placeholder="គន្លឹះដោះស្រាយ..."
                                      className="w-full text-[10px] border rounded px-1 py-0.5"
                                    />
                                  ) : (
                                    <span>💡 <strong>គន្លឹះ៖</strong> <MathText text={ex.solutionHint} /></span>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>

                {/* Step 3: Activities Rows */}
                {resolvedStep3Activities.map((act, index) => {
                  const actEx = act.exercise || step3Exercises[index];
                  return (
                    <tr key={index} className="align-top bg-white">
                      {/* Column 1: Teacher Activity */}
                      <td className="border-r border-slate-400 p-2.5 whitespace-pre-line w-[33%]">
                        {isEditable ? (
                          <textarea
                            value={act.teacherActivity}
                            onChange={(e) =>
                              updateStep3Activity(index, { teacherActivity: e.target.value })
                            }
                            rows={5}
                            className="w-full border rounded p-1 text-xs"
                          />
                        ) : (
                          <MathText text={sanitizeLessonPlanText(act.teacherActivity)} />
                        )}

                        {/* Teacher Question Box for Step 3 Activity (matching red box design) */}
                        {actEx && (
                          <div className="mt-2.5 p-2.5 rounded-xl border-2 border-amber-300 bg-amber-50/70 shadow-xs text-xs space-y-1.5">
                            <div className="flex items-center justify-between gap-1 pb-1 border-b border-amber-300/80 font-bold text-amber-950">
                              <div className="flex items-center gap-1.5">
                                <span className="text-amber-700 font-bold text-sm">👨‍🏫</span>
                                <span>
                                  ប្រធានលំហាត់ដែលគ្រូដាក់ (<MathText text={sanitizeLessonPlanText(actEx.title)} />)
                                </span>
                              </div>
                              {actEx.isPisa && (
                                <span className="bg-amber-600 text-white font-bold text-[9px] px-1.5 py-0.2 rounded-full flex items-center gap-0.5 shadow-2xs">
                                  <Star className="w-2.5 h-2.5 fill-white" /> PISA
                                </span>
                              )}
                            </div>
                            <div className="bg-white p-2.5 rounded-lg border border-amber-300/80 shadow-2xs text-xs text-slate-900 leading-relaxed font-normal">
                              <MathText text={sanitizeLessonPlanText(actEx.question || '')} />
                            </div>
                          </div>
                        )}
                      </td>

                    {/* Column 2: Step & Content */}
                    <td className="border-r border-slate-400 p-2.5 w-[34%]">
                      <div className="flex items-center justify-between gap-1 mb-2 pb-1 border-b border-slate-200">
                        <div className="font-semibold text-sky-800 text-xs">សកម្មភាព {index + 1}</div>
                        <div className="flex items-center gap-1">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full font-medium text-[10px]">
                            {act.time}
                          </span>
                          {act.imageUrl ? (
                            <button
                              type="button"
                              onClick={() => openImageModal(`step3_act_${index}`, act.imageUrl, act.imageCaption)}
                              className="no-print text-[9.5px] text-sky-700 hover:text-sky-900 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded flex items-center gap-0.5"
                              title="ប្តូររូបភាពសកម្មភាព"
                            >
                              <ImageIcon className="w-2.5 h-2.5" /> រូបភាព
                            </button>
                          ) : isEditable ? (
                            <button
                              type="button"
                              onClick={() => openImageModal(`step3_act_${index}`)}
                              className="no-print text-[9.5px] text-slate-500 hover:text-sky-700 hover:bg-sky-50 px-1.5 py-0.5 rounded border border-dashed border-slate-300 flex items-center gap-0.5"
                              title="ថែមរូបភាពសកម្មភាព"
                            >
                              <Plus className="w-2.5 h-2.5" /> រូប
                            </button>
                          ) : null}
                          {isEditable && steps.step3.length > 1 && (
                            <button
                              onClick={() => removeStep3Activity(index)}
                              className="no-print text-red-500 hover:text-red-700 p-0.5"
                              title="លុបសកម្មភាពនេះ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditable ? (
                        <div className="space-y-1">
                          <input
                            type="text"
                            value={act.activityTitle}
                            onChange={(e) =>
                              updateStep3Activity(index, { activityTitle: e.target.value })
                            }
                            className="w-full font-bold text-sky-900 border rounded p-1 text-xs"
                          />
                          <textarea
                            value={act.content}
                            onChange={(e) =>
                              updateStep3Activity(index, { content: e.target.value })
                            }
                            rows={3}
                            className="w-full border rounded p-1 text-xs"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="font-bold text-sky-900 mb-1 whitespace-pre-line">
                            <MathText text={sanitizeLessonPlanText(act.activityTitle)} />
                          </div>
                          <div className="whitespace-pre-line text-slate-800 leading-relaxed font-normal">
                            <MathText text={sanitizeLessonPlanText(act.content)} />
                          </div>
                        </>
                      )}

                      {/* Step 3 Dedicated Activity Exercise Box */}
                      {(() => {
                        let actEx = act.exercise || step3Exercises[index];
                        if (isMathSubject && (!actEx || isGenericMathText(actEx.question, actEx.solutionHint))) {
                          const concrete = generateConcreteMathContent(generalInfo, generalInfo?.grade || '');
                          if (concrete?.activities?.[index]?.exercise) {
                            actEx = concrete.activities[index].exercise;
                          } else if (concrete?.step3Exercises?.[index]) {
                            actEx = concrete.step3Exercises[index];
                          }
                        }
                        if (!actEx && !isEditable) return null;
                        if (!actEx && isEditable) {
                          return (
                            <div className="mt-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  const fallbackEx =
                                    step3Exercises[index] || {
                                      title: `លំហាត់អនុវត្តសកម្មភាពទី ${index + 1}`,
                                      question: `លំហាត់អនុវត្តជាក់ស្តែងសម្រាប់សកម្មភាពទី ${index + 1} លើ ${generalInfo.subTopic || generalInfo.lessonTitle}`,
                                      solutionHint: 'អនុវត្តរូបមន្តគន្លឹះនៃមេរៀនដើម្បីដោះស្រាយ',
                                      isPisa: index >= 2,
                                    };
                                  updateStep3Activity(index, { exercise: fallbackEx });
                                }}
                                className="no-print text-[10px] text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-300 px-2 py-0.5 rounded inline-flex items-center gap-1 font-bold transition shadow-2xs"
                              >
                                <Plus className="w-3 h-3 text-amber-600" />
                                <span>+ ដាក់លំហាត់ក្នុងសកម្មភាពនេះ</span>
                              </button>
                            </div>
                          );
                        }
                        return (
                          <div
                            className={`mt-3 p-3 rounded-xl border-2 shadow-xs text-xs ${
                              actEx.isPisa
                                ? 'bg-amber-50/90 border-amber-400 ring-1 ring-amber-300'
                                : 'bg-amber-50/50 border-amber-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 mb-2 pb-1.5 border-b border-amber-300/80 text-xs font-bold text-amber-950">
                              <div className="flex items-center gap-1.5 flex-1">
                                <span className="text-amber-700 font-black text-sm">✏️</span>
                                {isEditable ? (
                                  <input
                                    type="text"
                                    value={actEx.title}
                                    onChange={(e) =>
                                      updateStep3Activity(index, {
                                        exercise: { ...(act.exercise || actEx), title: e.target.value },
                                      })
                                    }
                                    className="font-bold text-xs text-amber-950 bg-white border border-amber-300 rounded px-2 py-0.5 flex-1"
                                    placeholder="ចំណងជើងលំហាត់..."
                                  />
                                ) : (
                                  <span className="text-amber-950 font-bold">
                                    <MathText text={sanitizeLessonPlanText(actEx.title)} />
                                  </span>
                                )}
                                {actEx.isPisa && (
                                  <span className="bg-amber-600 text-white font-bold text-[9px] px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 shadow-2xs">
                                    <Star className="w-2.5 h-2.5 fill-white" /> PISA
                                  </span>
                                )}
                              </div>
                              {isEditable && (
                                <div className="flex items-center gap-1 shrink-0 ml-1">
                                  <label className="text-[10px] text-amber-900 font-semibold flex items-center gap-0.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={!!actEx.isPisa}
                                      onChange={(e) =>
                                        updateStep3Activity(index, {
                                          exercise: { ...(act.exercise || actEx), isPisa: e.target.checked },
                                        })
                                      }
                                      className="rounded text-amber-600 text-xs"
                                    />
                                    <span>PISA</span>
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => updateStep3Activity(index, { exercise: undefined })}
                                    className="text-red-500 hover:text-red-700 p-0.5"
                                    title="លុបលំហាត់ចេញពីសកម្មភាពនេះ"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Exercise Question with MathText support */}
                            <div className="bg-white p-2.5 rounded-lg border border-amber-300/80 shadow-2xs text-xs text-slate-900 leading-relaxed font-normal">
                              {isEditable ? (
                                <textarea
                                  value={actEx.question}
                                  onChange={(e) =>
                                    updateStep3Activity(index, {
                                      exercise: { ...(act.exercise || actEx), question: e.target.value },
                                    })
                                  }
                                  rows={3}
                                  placeholder="វាយបញ្ចូលសំណួរលំហាត់ (គាំទ្រ $LaTeX$)..."
                                  className="w-full text-xs border border-amber-300 rounded p-1.5 bg-white font-normal"
                                />
                              ) : (
                                <MathText text={sanitizeLessonPlanText(actEx.question || '')} />
                              )}
                            </div>

                            {/* Solution Hint */}
                            {(actEx.solutionHint || isEditable) && (
                              <div className="mt-2 p-2.5 bg-emerald-50/90 rounded-lg border border-emerald-300 shadow-2xs text-xs text-emerald-950 leading-relaxed font-normal">
                                {isEditable ? (
                                  <div className="flex items-center gap-1.5">
                                    <span className="shrink-0 font-bold text-xs text-emerald-900">💡 គន្លឹះ និងជំហានដោះស្រាយ៖</span>
                                    <input
                                      type="text"
                                      value={actEx.solutionHint || ''}
                                      onChange={(e) =>
                                        updateStep3Activity(index, {
                                          exercise: { ...(act.exercise || actEx), solutionHint: e.target.value },
                                        })
                                      }
                                      placeholder="គន្លឹះ ឬចម្លើយដោះស្រាយ..."
                                      className="w-full text-xs border border-emerald-300 rounded px-2 py-0.5 bg-white font-normal"
                                    />
                                  </div>
                                ) : (
                                  <div>
                                    💡 <strong className="text-emerald-950 font-bold">គន្លឹះ និងជំហានដោះស្រាយ (Solution Steps)៖</strong>{' '}
                                    <MathText text={sanitizeLessonPlanText(actEx.solutionHint || '')} />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Step 3 Activity Image */}
                      {act.imageUrl && (
                        <div className="mt-2 p-2 bg-sky-50/70 border border-sky-300 rounded-lg text-center">
                          <img
                            src={act.imageUrl}
                            alt={act.imageCaption || 'រូបភាពសកម្មភាព'}
                            className="max-h-28 mx-auto rounded object-contain"
                          />
                          {isEditable ? (
                            <div className="mt-2 text-left bg-white p-2 rounded-lg border-2 border-sky-300 shadow-xs">
                              <label className="text-xs font-bold text-sky-950 block mb-1 flex items-center gap-1">
                                <span className="text-sky-700 font-black">🔍</span>
                                <span>កែសម្រួលចំណងជើងពន្យល់រូបភាព៖</span>
                              </label>
                              <input
                                type="text"
                                value={act.imageCaption || ''}
                                onChange={(e) => updateStep3Activity(index, { imageCaption: e.target.value })}
                                placeholder="វាយបញ្ចូលចំណងជើងពន្យល់រូបភាព..."
                                className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border border-sky-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                              />
                            </div>
                          ) : (
                            <div className="text-xs sm:text-sm font-bold text-slate-950 mt-2 px-3 py-1.5 bg-white border-2 border-sky-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs max-w-full">
                              <span className="text-sky-800 font-black text-sm shrink-0">🔍</span>
                              <span className="text-slate-950 font-bold">{act.imageCaption || 'រូបភាពសកម្មភាព'}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Column 3: Student Activity */}
                    <td className="p-2.5 whitespace-pre-line w-[33%]">
                      {isEditable ? (
                        <textarea
                          value={act.studentActivity}
                          onChange={(e) =>
                            updateStep3Activity(index, { studentActivity: e.target.value })
                          }
                          rows={5}
                          className="w-full border rounded p-1 text-xs"
                        />
                      ) : (
                        <MathText text={sanitizeLessonPlanText(act.studentActivity)} />
                      )}

                      {/* Student Solution Steps Box for Step 3 Activity (matching red box design) */}
                      {actEx && actEx.solutionHint && (
                        <div className="mt-2.5 p-2.5 rounded-xl border-2 border-emerald-300 bg-emerald-50/70 shadow-xs text-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-1 pb-1 border-b border-emerald-300/80 font-bold text-emerald-950">
                            <div className="flex items-center gap-1.5">
                              <span className="text-emerald-700 font-bold text-sm">🧑‍🎓</span>
                              <span>
                                ដំណោះស្រាយ និងចម្លើយដែលសិស្សអនុវត្ត (<MathText text={sanitizeLessonPlanText(actEx.title)} />)
                              </span>
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded-lg border border-emerald-300/80 shadow-2xs text-xs text-emerald-950 leading-relaxed font-normal">
                            💡 <strong className="text-emerald-950 font-bold">គន្លឹះ និងជំហានដោះស្រាយ (Solution Steps)៖</strong>{' '}
                            <MathText text={sanitizeLessonPlanText(actEx.solutionHint || '')} />
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

                {/* Step 4: Reinforcement & Exercises */}
                <tr className="align-top bg-purple-50/20">
                  {/* Column 1: Teacher Activity */}
                  <td className="border-r border-slate-400 p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-purple-950 mb-0.5">
                          <span className="flex items-center gap-1">
                            <span>👩‍🏫</span>
                            <span>សកម្មភាពគ្រូ (លំហាត់ ងាយ & មធ្យម)</span>
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={handleSyncStep4Exercises}
                              className="no-print text-[10px] text-purple-700 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold transition shadow-2xs"
                              title="ដាក់ខ្លឹមសារលំហាត់ពីប្រអប់ (Column 2) ចូលក្នុងសកម្មភាពគ្រូ និងសិស្ស"
                            >
                              <ArrowLeftRight className="w-3 h-3 text-purple-600" /> ដាក់ខ្លឹមសារលំហាត់
                            </button>
                            <button
                              type="button"
                              onClick={applyTailoredStep4Package}
                              className="no-print text-[10px] text-purple-700 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold transition shadow-2xs"
                              title="បំពេញលំហាត់ងាយ និងមធ្យម ព្រមទាំងចម្លើយក្នុងខ្លឹមសារ និងសកម្មភាពសិស្សដោយស្វ័យប្រវត្តិ"
                            >
                              <Sparkles className="w-3 h-3 text-purple-600" /> ស្វ័យប្រវត្តិ
                            </button>
                          </div>
                        </div>
                        <textarea
                          value={steps.step4.teacherActivity}
                          onChange={(e) =>
                            onUpdatePlan({
                              ...plan,
                              steps: {
                                ...steps,
                                step4: { ...steps.step4, teacherActivity: e.target.value },
                              },
                            })
                          }
                          rows={6}
                          placeholder="សកម្មភាពគ្រូ៖ ដាក់លំហាត់អនុវត្តន៍កម្រិតងាយ និងកម្រិតមធ្យម..."
                          className="w-full border rounded p-1.5 text-xs font-normal bg-white"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="no-print flex items-center justify-between text-[10px] text-purple-900 font-bold pb-1 mb-1 border-b border-purple-200">
                          <span className="flex items-center gap-1">
                            <span>👩‍🏫</span>
                            <span>សកម្មភាពគ្រូ</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleSyncStep4Exercises}
                            className="text-[9.5px] text-purple-700 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 font-bold transition shadow-2xs"
                            title="ដាក់ខ្លឹមសារលំហាត់ពីប្រអប់ចូលក្នុងសកម្មភាពគ្រូ និងសិស្ស"
                          >
                            <ArrowLeftRight className="w-2.5 h-2.5 text-purple-600" /> ដាក់ខ្លឹមសារលំហាត់
                          </button>
                        </div>
                        <MathText text={resolvedStep4.teacherActivity || steps.step4.teacherActivity} />

                        {/* Teacher Question Box for Step 4 (matching red box design) */}
                        {step4Exercises.length > 0 && (
                          <div className="mt-2.5 p-2.5 rounded-xl border-2 border-amber-300 bg-amber-50/70 shadow-xs text-xs space-y-1.5">
                            <div className="font-bold text-amber-950 flex items-center gap-1.5 pb-1 border-b border-amber-300/80">
                              <span className="text-amber-700">✏️</span>
                              <span>ប្រធានលំហាត់ពង្រឹងចំណេះដឹង (គ្រូដាក់) ({step4Exercises.length} លំហាត់)៖</span>
                            </div>
                            <div className="space-y-1.5">
                              {step4Exercises.map((ex, i) => {
                                const parts = ex.split('=');
                                const qOnly = parts[0]?.trim() || ex;
                                const isEasy = ex.includes('ងាយ') || (!ex.includes('មធ្យម') && i < 2);
                                return (
                                  <div key={i} className="bg-white p-2 rounded-lg border border-amber-300/80 text-xs text-slate-900 leading-relaxed font-normal shadow-2xs">
                                    <div className="flex items-center gap-1.5 mb-0.5">
                                      <strong className="text-amber-900">{i + 1}.</strong>
                                      <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold ${isEasy ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                        {isEasy ? 'ងាយ' : 'មធ្យម'}
                                      </span>
                                    </div>
                                    <MathText text={qOnly + (qOnly.includes('?') ? '' : ' = ?')} />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Column 2: Step & Content */}
                  <td className="border-r border-slate-400 p-2.5 font-medium w-[34%]">
                    <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-purple-200">
                      <div className="font-bold text-purple-950 text-xs flex items-center gap-1.5">
                        <span className="font-moul text-xs text-purple-950">ជំហានទី៤៖ ពង្រឹងចំណេះដឹង</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-900 rounded-full font-semibold text-[10.5px]">
                          {resolvedStep4.time || steps.step4.time}
                        </span>
                        {steps.step4.imageUrl ? (
                          <div className="no-print flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openImageModal('step4', steps.step4.imageUrl, steps.step4.imageCaption)}
                              className="text-[10px] text-purple-800 hover:text-purple-950 bg-purple-100/70 hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-medium transition"
                              title="ប្តូររូបភាព ឬ Upload ថ្មី"
                            >
                              <ImageIcon className="w-3 h-3 text-purple-700" /> រូបភាព/Upload
                            </button>
                            {isEditable && (
                              <button
                                type="button"
                                onClick={() => removeStepImage('step4')}
                                className="text-[10px] text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50"
                                title="លុបរូបភាពចេញ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openImageModal('step4')}
                            className="no-print text-[10px] text-purple-800 hover:text-purple-950 bg-purple-50 hover:bg-purple-100 border border-dashed border-purple-300 px-1.5 py-0.5 rounded flex items-center gap-1 font-medium transition"
                            title="បន្ថែមរូបភាព ឬ Upload"
                          >
                            <Upload className="w-3 h-3 text-purple-700" />
                            <span>Upload រូបភាព</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditable ? (
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-purple-950 mb-0.5 flex items-center gap-1">
                          <span>📝</span>
                          <span>ខ្លឹមសារ & ចម្លើយលំហាត់ (Solutions)</span>
                        </div>
                        <textarea
                          value={steps.step4.content}
                          onChange={(e) =>
                            onUpdatePlan({
                              ...plan,
                              steps: {
                                ...steps,
                                step4: { ...steps.step4, content: e.target.value },
                              },
                            })
                          }
                          rows={4}
                          placeholder="ខ្លឹមសារ៖ ចម្លើយ និងដំណោះស្រាយលំហាត់អនុវត្តន៍ (កម្រិតងាយ & មធ្យម)..."
                          className="w-full border rounded p-1.5 text-xs font-normal bg-white"
                        />
                      </div>
                    ) : (
                      <div className="text-slate-800 leading-relaxed font-normal mb-2">
                        <MathText text={resolvedStep4.content || steps.step4.content} />
                      </div>
                    )}

                    {/* Step 4 Diagram / Image with Direct Upload Zone */}
                    {steps.step4.imageUrl ? (
                      <div className="mt-2 mb-2 p-2.5 bg-white border-2 border-purple-300 rounded-xl text-center shadow-xs">
                        <img
                          src={steps.step4.imageUrl}
                          alt={steps.step4.imageCaption || 'ដ្យាក្រាមពង្រឹងពុទ្ធិ'}
                          className="max-h-36 mx-auto rounded-lg object-contain border border-slate-200"
                        />

                        {/* Action buttons under image */}
                        <div className="no-print mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                          <label
                            htmlFor="upload-direct-step4"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-purple-900 bg-purple-100 hover:bg-purple-200 border border-purple-300 rounded-md cursor-pointer transition shadow-2xs"
                            title="Upload រូបភាពថ្មីពីកុំព្យូទ័រ/ទូរស័ព្ទ"
                          >
                            <Upload className="w-3 h-3 text-purple-700" />
                            <span>ប្តូររូបភាព (Upload ថ្មី)</span>
                          </label>
                          <input
                            id="upload-direct-step4"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleDirectStepFileUpload('step4', f);
                            }}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => openImageModal('step4', steps.step4.imageUrl, steps.step4.imageCaption)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition shadow-2xs"
                            title="កែសម្រួលដ្យាក្រាម ឬគូររូបភាព"
                          >
                            <PenTool className="w-3 h-3 text-slate-600" />
                            <span>កែ/គំនូរ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStepImage('step4')}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition shadow-2xs"
                            title="លុបរូបភាពចេញ"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>លុប</span>
                          </button>
                        </div>

                        {isEditable ? (
                          <div className="mt-2 text-left bg-purple-50 p-2 rounded-lg border-2 border-purple-300 shadow-xs">
                            <label className="text-xs font-bold text-purple-950 block mb-1 flex items-center gap-1">
                              <span className="text-purple-700 font-black">🔍</span>
                              <span>កែសម្រួលចំណងជើងពន្យល់រូបភាព៖</span>
                            </label>
                            <input
                              type="text"
                              value={steps.step4.imageCaption || ''}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  steps: {
                                    ...steps,
                                    step4: { ...steps.step4, imageCaption: e.target.value },
                                  },
                                })
                              }
                              placeholder="វាយបញ្ចូលចំណងជើងពន្យល់រូបភាព..."
                              className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border border-purple-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div className="text-xs sm:text-sm font-bold text-slate-950 mt-2 px-3 py-1.5 bg-purple-50 border-2 border-purple-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs max-w-full">
                            <span className="text-purple-700 font-black text-sm shrink-0">🔍</span>
                            <span className="text-slate-950 font-bold">{steps.step4.imageCaption || 'ដ្យាក្រាមពង្រឹងពុទ្ធិ'}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Dedicated Empty State Upload Zone for Step 4 */
                      <div className="no-print mt-2 mb-2 p-3 bg-purple-50/70 hover:bg-purple-100/70 border-2 border-dashed border-purple-300 rounded-xl text-center transition">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <div className="p-2 bg-purple-100 rounded-full text-purple-700">
                            <ImagePlus className="w-5 h-5" />
                          </div>
                          <div className="text-xs font-bold text-purple-950">
                            📷 កន្លែងដាក់រូបភាព ឬ Upload រូបភាព (ជំហានទី៤)
                          </div>
                          <p className="text-[10.5px] text-slate-600 max-w-xs">
                            រូបភាពលំហាត់អនុវត្តន៍ ដ្យាក្រាមក្ដារខៀន ឬសន្លឹកកិច្ចការ
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <label
                              htmlFor="upload-direct-step4"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-purple-900 bg-purple-200/90 hover:bg-purple-300 border border-purple-400 rounded-lg cursor-pointer transition shadow-2xs"
                              title="Upload រូបភាពពីឧបករណ៍ (PC / ទូរស័ព្ទ)"
                            >
                              <Upload className="w-3.5 h-3.5 text-purple-800" />
                              <span>Upload រូបភាព</span>
                            </label>
                            <input
                              id="upload-direct-step4"
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleDirectStepFileUpload('step4', f);
                              }}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => openImageModal('step4')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition shadow-2xs"
                              title="ជ្រើសរើសដ្យាក្រាម ឬគូររូបភាព"
                            >
                              <Layers className="w-3.5 h-3.5 text-slate-600" />
                              <span>ដ្យាក្រាម/គំនូរ</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 4 Consolidation Exercises Box (3-4 exercises with Easy & Medium badges) */}
                    <div className="mt-2 p-2.5 bg-gradient-to-br from-purple-50 to-indigo-50/60 border-2 border-purple-300 rounded-lg shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-purple-950 mb-1.5 pb-1 border-b border-purple-200">
                        <div className="flex items-center gap-1.5">
                          <span>🎯</span>
                          <span>លំហាត់អនុវត្តន៍ពង្រឹងចំណេះដឹង (ងាយ & មធ្យម)</span>
                          <span className="text-[10px] bg-purple-200/80 text-purple-900 px-1.5 py-0.2 rounded-full font-bold">
                            {step4Exercises.length} លំហាត់
                          </span>
                        </div>
                        <div className="no-print flex items-center gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={handleSyncStep4Exercises}
                            className="text-purple-800 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition shadow-2xs"
                            title="ដាក់ខ្លឹមសារលំហាត់ទាំងនេះចូលក្នុងសកម្មភាពគ្រូ និងសកម្មភាពសិស្ស"
                          >
                            <ArrowLeftRight className="w-3 h-3 text-purple-700" />
                            <span>ដាក់ខ្លឹមសារចូលសកម្មភាពគ្រូ & សិស្ស</span>
                          </button>
                          {isEditable && (
                            <>
                              <button
                                type="button"
                                onClick={addStep4EasyExercise}
                                className="text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 transition shadow-2xs"
                                title="បន្ថែមលំហាត់កម្រិតងាយ"
                              >
                                <Plus className="w-3 h-3" /> ងាយ
                              </button>
                              <button
                                type="button"
                                onClick={addStep4MediumExercise}
                                className="text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-300 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 transition shadow-2xs"
                                title="បន្ថែមលំហាត់កម្រិតមធ្យម"
                              >
                                <Plus className="w-3 h-3" /> មធ្យម
                              </button>
                              <button
                                type="button"
                                onClick={applyTailoredStep4Package}
                                className="text-purple-700 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 transition shadow-2xs"
                                title="បំពេញលំហាត់ងាយ និងមធ្យម ព្រមទាំងចម្លើយក្នុងខ្លឹមសារ និងសកម្មភាពសិស្សស្វ័យប្រវត្តិ"
                              >
                                <Sparkles className="w-3 h-3 text-purple-600" /> ស្វ័យប្រវត្តិ
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2 text-xs">
                        {step4Exercises.map((ex, i) => {
                          const isEasy = ex.includes('ងាយ') || (!ex.includes('មធ្យម') && i < 2);
                          const isMedium = ex.includes('មធ្យម') || (!ex.includes('ងាយ') && i >= 2);
                          const parts = ex.split('=');
                          const qPart = parts[0]?.replace(/^[0-9\.\s]+/, '').replace(/^លំហាត់ទី[^\s]+(\([^)]+\))?៖?\s*/, '').trim() || ex;
                          const aPart = parts.length > 1 ? parts.slice(1).join('=').trim() : '';

                          return (
                            <div key={i} className="p-2.5 rounded-xl border border-amber-300/80 bg-white shadow-2xs space-y-1.5">
                              {/* Question box (matching top card of red box) */}
                              <div className="flex items-start justify-between gap-1">
                                <div className="text-slate-900 leading-relaxed font-normal flex-1">
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <strong className="text-amber-900 text-xs">លំហាត់ទី {i + 1}</strong>
                                    {isEasy && (
                                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[9.5px] font-bold">
                                        កម្រិតងាយ
                                      </span>
                                    )}
                                    {isMedium && (
                                      <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 border border-blue-300 rounded text-[9.5px] font-bold">
                                        កម្រិតមធ្យម
                                      </span>
                                    )}
                                  </div>
                                  {isEditable ? (
                                    <input
                                      type="text"
                                      value={ex}
                                      onChange={(e) => updateStep4Exercise(i, e.target.value)}
                                      className="w-full text-xs border border-purple-300 rounded px-1.5 py-0.5"
                                    />
                                  ) : (
                                    <div className="bg-amber-50/50 p-2 rounded-lg border border-amber-200">
                                      <MathText text={qPart + (qPart.includes('?') ? '' : ' = ?')} />
                                    </div>
                                  )}
                                </div>
                                {isEditable && (
                                  <button
                                    onClick={() => removeStep4Exercise(i)}
                                    className="text-red-500 hover:text-red-700 p-0.5 shrink-0"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              {/* Solution Steps box (matching bottom card of red box) */}
                              {aPart && (
                                <div className="p-2 bg-emerald-50/90 rounded-lg border border-emerald-300 text-xs text-emerald-950 font-normal">
                                  💡 <strong className="text-emerald-950 font-bold">គន្លឹះ និងជំហានដោះស្រាយ (Solution Steps)៖</strong>{' '}
                                  <MathText text={`${qPart} = ${aPart}`} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </td>

                  {/* Column 3: Student Activity */}
                  <td className="p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-purple-950 mb-0.5 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <span>🧑‍🎓</span>
                            <span>សកម្មភាពសិស្ស (ចម្លើយ & ដំណោះស្រាយ)</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleSyncStep4Exercises}
                            className="no-print text-[10px] text-purple-700 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold transition shadow-2xs"
                            title="ដាក់ខ្លឹមសារដំណោះស្រាយលំហាត់ចូលក្នុងសកម្មភាពសិស្ស"
                          >
                            <ArrowLeftRight className="w-3 h-3 text-purple-600" /> ដាក់ដំណោះស្រាយ
                          </button>
                        </div>
                        <textarea
                          value={steps.step4.studentActivity}
                          onChange={(e) =>
                            onUpdatePlan({
                              ...plan,
                              steps: {
                                ...steps,
                                step4: { ...steps.step4, studentActivity: e.target.value },
                              },
                            })
                          }
                          rows={6}
                          placeholder="សកម្មភាពសិស្ស៖ គណនា និងដោះស្រាយលំហាត់ទាំង ៤ ក្នុងសៀវភៅព្រាង..."
                          className="w-full border rounded p-1.5 text-xs font-normal bg-white"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="no-print flex items-center justify-between text-[10px] text-purple-900 font-bold pb-1 mb-1 border-b border-purple-200">
                          <span className="flex items-center gap-1">
                            <span>🧑‍🎓</span>
                            <span>សកម្មភាពសិស្ស</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleSyncStep4Exercises}
                            className="text-[9.5px] text-purple-700 hover:text-purple-950 bg-white hover:bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 font-bold transition shadow-2xs"
                            title="ដាក់ខ្លឹមសារដំណោះស្រាយលំហាត់ចូលក្នុងសកម្មភាពសិស្ស"
                          >
                            <ArrowLeftRight className="w-2.5 h-2.5 text-purple-600" /> ដាក់ដំណោះស្រាយ
                          </button>
                        </div>
                        <MathText text={resolvedStep4.studentActivity || steps.step4.studentActivity} />

                        {/* Student Solution Steps Box for Step 4 (matching red box design) */}
                        {step4Exercises.length > 0 && (
                          <div className="mt-2.5 p-2.5 rounded-xl border-2 border-emerald-300 bg-emerald-50/70 shadow-xs text-xs space-y-1.5">
                            <div className="font-bold text-emerald-950 flex items-center gap-1.5 pb-1 border-b border-emerald-300/80">
                              <span className="text-emerald-700">💡</span>
                              <span>គន្លឹះ និងជំហានដោះស្រាយដែលសិស្សអនុវត្ត (Solution Steps)៖</span>
                            </div>
                            <div className="space-y-1.5">
                              {step4Exercises.map((ex, i) => {
                                const isEasy = ex.includes('ងាយ') || (!ex.includes('មធ្យម') && i < 2);
                                return (
                                  <div key={i} className="bg-white p-2 rounded-lg border border-emerald-300/80 text-xs text-emerald-950 leading-relaxed font-normal shadow-2xs">
                                    <div className="flex items-center gap-1.5 mb-0.5">
                                      <strong className="text-emerald-900">{i + 1}.</strong>
                                      <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold ${isEasy ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                        {isEasy ? 'ងាយ' : 'មធ្យម'}
                                      </span>
                                    </div>
                                    <div>
                                      💡 <strong>ដំណោះស្រាយ៖</strong> <MathText text={ex} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                </tr>

                {/* Step 5: Homework & Guidance */}
                <tr className="align-top">
                  {/* Column 1: Teacher Activity */}
                  <td className="border-r border-slate-400 p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <textarea
                        value={steps.step5.teacherActivity}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step5: { ...steps.step5, teacherActivity: e.target.value },
                            },
                          })
                        }
                        rows={4}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <MathText text={steps.step5.teacherActivity} />
                    )}
                  </td>

                  {/* Column 2: Step & Content */}
                  <td className="border-r border-slate-400 p-2.5 font-medium w-[34%]">
                    <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-sky-200">
                      <div className="font-bold text-sky-950 text-xs flex items-center gap-1.5">
                        <span className="font-moul text-xs text-sky-950">ជំហានទី៥៖ កិច្ចការផ្ទះ & បណ្តាំផ្ញើ</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="px-2 py-0.5 bg-sky-100 text-sky-800 rounded-full font-semibold text-[10.5px]">
                          {steps.step5.time}
                        </span>
                        {steps.step5.imageUrl ? (
                          <div className="no-print flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openImageModal('step5', steps.step5.imageUrl, steps.step5.imageCaption)}
                              className="text-[10px] text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-medium transition"
                              title="ប្តូររូបភាព ឬ Upload ថ្មី"
                            >
                              <ImageIcon className="w-3 h-3 text-sky-600" /> រូបភាព/Upload
                            </button>
                            {isEditable && (
                              <button
                                type="button"
                                onClick={() => removeStepImage('step5')}
                                className="text-[10px] text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50"
                                title="លុបរូបភាពចេញ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openImageModal('step5')}
                            className="no-print text-[10px] text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-dashed border-sky-300 px-1.5 py-0.5 rounded flex items-center gap-1 font-medium transition"
                            title="បន្ថែមរូបភាព ឬ Upload"
                          >
                            <Upload className="w-3 h-3 text-sky-600" />
                            <span>Upload រូបភាព</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditable ? (
                      <textarea
                        value={steps.step5.content}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step5: { ...steps.step5, content: e.target.value },
                            },
                          })
                        }
                        rows={2}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <div className="text-slate-800 leading-relaxed font-normal">
                        <MathText text={steps.step5.content} />
                      </div>
                    )}

                    {/* Step 5 Illustration */}
                    {steps.step5.imageUrl && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-300 rounded-lg text-center">
                        <img
                          src={steps.step5.imageUrl}
                          alt={steps.step5.imageCaption || 'កិច្ចការផ្ទះ'}
                          className="max-h-24 mx-auto rounded object-contain"
                        />
                        {isEditable ? (
                          <div className="mt-2 text-left bg-white p-2 rounded-lg border-2 border-sky-300 shadow-xs">
                            <label className="text-xs font-bold text-sky-950 block mb-1 flex items-center gap-1">
                              <span className="text-sky-700 font-black">🔍</span>
                              <span>កែសម្រួលចំណងជើងពន្យល់រូបភាព៖</span>
                            </label>
                            <input
                              type="text"
                              value={steps.step5.imageCaption || ''}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  steps: {
                                    ...steps,
                                    step5: { ...steps.step5, imageCaption: e.target.value },
                                  },
                                })
                              }
                              placeholder="វាយបញ្ចូលចំណងជើងពន្យល់រូបភាព..."
                              className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border border-sky-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div className="text-xs sm:text-sm font-bold text-slate-950 mt-2 px-3 py-1.5 bg-white border-2 border-slate-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs max-w-full">
                            <span className="text-sky-800 font-black text-sm shrink-0">🔍</span>
                            <span className="text-slate-950 font-bold">{steps.step5.imageCaption || 'រូបភាពកិច្ចការផ្ទះ & បណ្តាំផ្ញើ'}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Column 3: Student Activity */}
                  <td className="p-2.5 whitespace-pre-line w-[33%]">
                    {isEditable ? (
                      <textarea
                        value={steps.step5.studentActivity}
                        onChange={(e) =>
                          onUpdatePlan({
                            ...plan,
                            steps: {
                              ...steps,
                              step5: { ...steps.step5, studentActivity: e.target.value },
                            },
                          })
                        }
                        rows={4}
                        className="w-full border rounded p-1 text-xs"
                      />
                    ) : (
                      <MathText text={steps.step5.studentActivity} />
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Section IV: Assessment */}
        <div className="mb-6">
          <h2 className="font-moul text-sm text-slate-900 border-b-2 border-sky-600 pb-1 mb-2 inline-block">
            IV. ការវាយតម្លៃ (Assessment)
          </h2>
          <div className="bg-slate-50 border border-slate-300 rounded p-3 text-xs space-y-2 text-slate-800">
            <div>
              <span className="font-bold text-slate-900">១. ការវាយតម្លៃដើមទី (Diagnostic)៖</span>{' '}
              <MathText text={assessment.diagnostic} />
            </div>
            <div>
              <span className="font-bold text-slate-900">២. ការវាយតម្លៃដំណើរការ (Formative)៖</span>{' '}
              <MathText text={assessment.formative} />
            </div>
            <div>
              <span className="font-bold text-slate-900">៣. ការវាយតម្លៃចុងក្រោយ (Summative)៖</span>{' '}
              <MathText text={assessment.summative} />
            </div>
          </div>
        </div>

        {/* Section V: Reflection (if present) */}
        {selfReflection && (
          <div className="mb-6">
            <h2 className="font-moul text-sm text-slate-900 border-b-2 border-sky-600 pb-1 mb-2 inline-block">
              V. ការឆ្លុះបញ្ចាំងរបស់គ្រូបង្រៀន (Self-Reflection)
            </h2>
            <div className="bg-amber-50/60 border border-amber-200 rounded p-3 text-xs text-slate-800 italic">
              {selfReflection}
            </div>
          </div>
        )}

        {/* Helper edit badge for screen view */}
        <div className="no-print flex items-center justify-between text-xs text-slate-700 mb-2 px-1 flex-wrap gap-2 bg-sky-50 border border-sky-200 rounded-xl p-2.5 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sky-950 text-xs flex items-center gap-1.5">
              <span>✍️</span>
              <span>ផ្នែកហត្ថលេខា ៣ ភាគី (នាយកវិទ្យាល័យ, គ្រូប្រឹក្សាគរុកោសល្យ និងគ្រូបង្រៀន)</span>
            </span>
          </div>
          <button
            type="button"
            onClick={openSignaturesModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 active:scale-95 text-white rounded-lg font-bold text-xs shadow-xs transition cursor-pointer"
            title="ចុចដើម្បីកែសម្រួលកាលបរិច្ឆេទ និងហត្ថលេខា"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>កែសម្រួលកាលបរិច្ឆេទ និងហត្ថលេខា</span>
          </button>
        </div>

        {/* Official Stepped 3-Party Signature Block (Exact Image 2 Layout) */}
        <div
          className="w-full mt-4 pt-2 text-slate-950 break-inside-avoid"
          style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
        >
          {/* Top-right Lunar & Solar dates */}
          <div className="w-full flex justify-end mb-1">
            <div className="w-full sm:w-[46%] text-center space-y-1 text-[13px] leading-relaxed text-slate-950">
              {/* Screen editable lunar date */}
              <div className="no-print">
                <input
                  type="text"
                  value={teacherInfo.lunarDateKhmer !== undefined ? teacherInfo.lunarDateKhmer : DEFAULT_LUNAR_DATE}
                  onChange={(e) =>
                    onUpdatePlan({
                      ...plan,
                      teacherInfo: { ...teacherInfo, lunarDateKhmer: e.target.value },
                    })
                  }
                  placeholder={DEFAULT_LUNAR_DATE}
                  title="ចុចដើម្បីកែសម្រួលថ្ងៃខែចន្ទគតិ"
                  className="w-full text-center text-[13px] bg-transparent hover:bg-sky-50/70 focus:bg-white border-b border-transparent hover:border-dashed hover:border-sky-400 focus:border-sky-600 focus:outline-none px-1 py-0.5 rounded text-slate-950"
                />
              </div>
              <div className="print-only hidden whitespace-pre">
                {teacherInfo.lunarDateKhmer || DEFAULT_LUNAR_DATE}
              </div>

              {/* Screen editable solar date */}
              <div className="no-print">
                <input
                  type="text"
                  value={teacherInfo.date !== undefined ? teacherInfo.date : DEFAULT_SOLAR_DATE}
                  onChange={(e) =>
                    onUpdatePlan({
                      ...plan,
                      teacherInfo: { ...teacherInfo, date: e.target.value },
                    })
                  }
                  placeholder={DEFAULT_SOLAR_DATE}
                  title="ចុចដើម្បីកែសម្រួលថ្ងៃខែសុរិយគតិ"
                  className="w-full text-center text-[13px] bg-transparent hover:bg-sky-50/70 focus:bg-white border-b border-transparent hover:border-dashed hover:border-sky-400 focus:border-sky-600 focus:outline-none px-1 py-0.5 rounded text-slate-950"
                />
              </div>
              <div className="print-only hidden whitespace-pre">
                {teacherInfo.date || DEFAULT_SOLAR_DATE}
              </div>
            </div>
          </div>

          {/* Stepped 3-Column Signatures Table */}
          <table
            className="w-full table-fixed border-none text-center text-slate-950 break-inside-avoid"
            style={{ pageBreakInside: 'avoid', breakInside: 'avoid', tableLayout: 'fixed', width: '100%' }}
          >
            <tbody>
              <tr className="border-none" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                {/* Column 1 (Left, lowest): Principal */}
                <td className="w-1/3 align-top border-none px-2 pt-14 pb-12 text-center">
                  <div className="font-moul text-[13px] leading-7 text-slate-950">បានឃើញ និងឯកភាព</div>
                  <div className="font-moul text-[13px] leading-7 text-slate-950 mt-0.5">នាយកវិទ្យាល័យ</div>
                </td>

                {/* Column 2 (Center, middle): Pedagogical Advisor */}
                <td className="w-1/3 align-top border-none px-2 pt-7 pb-12 text-center">
                  <div className="font-moul text-[13px] leading-7 text-slate-950">បានឃើញ និងពិនិត្យ</div>
                  <div className="font-moul text-[13px] leading-7 text-slate-950 mt-0.5">គ្រូប្រឹក្សាគរុកោសល្យ</div>
                </td>

                {/* Column 3 (Right, highest): Teacher */}
                <td className="w-1/3 align-top border-none px-2 pt-1 pb-12 text-center">
                  <div className="font-moul text-[13px] leading-7 text-slate-950">គ្រូបង្រៀន</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Image & Diagram Selection Modal */}
      {imageModalStep && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-5 sm:p-6 my-8 max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="shrink-0 flex items-center justify-between border-b border-slate-200 pb-3 mb-3">
              <div>
                <h3 className="font-moul text-sm text-slate-900 flex items-center gap-2 flex-wrap">
                  <ImageIcon className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>គ្រប់គ្រងរូបភាព & ដ្យាក្រាមឧបទេស</span>
                  <span className="text-[11px] font-sans font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                    {getStepName(imageModalStep)}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  បង្កើតរូបភាពឱ្យត្រូវនឹងខ្លឹមសារមេរៀន ផ្ទុកឡើងរូបភាពផ្ទាល់ខ្លួន ឬជ្រើសរើសពីបណ្ណាល័យ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImageModalStep(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="shrink-0 flex border-b border-slate-200 mb-3 gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setImageModalTab('ai')}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold rounded-t-lg flex items-center gap-1.5 transition border-b-2 cursor-pointer ${
                  imageModalTab === 'ai'
                    ? 'border-indigo-600 text-indigo-700 bg-indigo-50/70'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                <span>បង្កើតរូបភាព &amp; ដ្យាក្រាមមេរៀន</span>
              </button>

              <button
                type="button"
                onClick={() => setImageModalTab('catalog')}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold rounded-t-lg flex items-center gap-1.5 transition border-b-2 cursor-pointer ${
                  imageModalTab === 'catalog'
                    ? 'border-emerald-600 text-emerald-700 bg-emerald-50/70'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>បណ្ណាល័យដ្យាក្រាម</span>
              </button>

              <button
                type="button"
                onClick={() => setImageModalTab('upload')}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold rounded-t-lg flex items-center gap-1.5 transition border-b-2 cursor-pointer ${
                  imageModalTab === 'upload'
                    ? 'border-sky-600 text-sky-700 bg-sky-50/70'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>ផ្ទុកឡើង (Upload)</span>
              </button>

              <button
                type="button"
                onClick={() => setImageModalTab('draw')}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold rounded-t-lg flex items-center gap-1.5 transition border-b-2 cursor-pointer ${
                  imageModalTab === 'draw'
                    ? 'border-violet-600 text-violet-700 bg-violet-50/70'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <PenTool className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                <span>គូសរូបដោយដៃ</span>
              </button>

              <button
                type="button"
                onClick={() => setImageModalTab('url')}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold rounded-t-lg flex items-center gap-1.5 transition border-b-2 cursor-pointer ${
                  imageModalTab === 'url'
                    ? 'border-slate-600 text-slate-800 bg-slate-100'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span>តំណភ្ជាប់</span>
              </button>
            </div>

            {/* Modal Body / Tab Contents */}
            <div className="overflow-y-auto space-y-3.5 flex-1 pr-1">
              {/* TAB 1: AI & LESSON CONTENT INSPECTED DIAGRAM */}
              {imageModalTab === 'ai' && (() => {
                const matchedDiagram = getMatchedDiagramInfo();
                return (
                  <div className="space-y-3">
                    <div className="p-3.5 sm:p-4 bg-gradient-to-br from-indigo-50/90 via-sky-50/80 to-emerald-50/80 border-2 border-indigo-200 rounded-2xl shadow-xs space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="font-moul text-xs text-indigo-950 flex items-center gap-2">
                          <span className="text-base">📋</span>
                          <span>ការត្រួតពិនិត្យខ្លឹមសារមេរៀនមុនផលិតដ្យាក្រាម</span>
                        </div>
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-300">
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>បានពិនិត្យ និងផ្ទៀងផ្ទាត់ត្រូវខ្លឹមសារ ១០០% កុំឱ្យខាតពេល</span>
                        </div>
                      </div>

                      {/* Verification Details Grid */}
                      <div className="bg-white/95 rounded-xl p-3 border border-indigo-100 shadow-2xs grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500 font-semibold block text-[11px]">📘 មុខវិជ្ជា &amp; កម្រិតថ្នាក់៖</span>
                          <span className="font-bold text-slate-900">{generalInfo.subject} ({generalInfo.grade})</span>
                        </div>
                        <div>
                          <span className="text-slate-500 font-semibold block text-[11px]">📖 ជំពូក &amp; មេរៀន៖</span>
                          <span className="font-bold text-slate-900">{generalInfo.chapter} — {generalInfo.lessonTitle}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 font-semibold block text-[11px]">🎯 ប្រធានបទរងជាក់ស្តែង៖</span>
                          <strong className="text-sky-800">{generalInfo.subTopic || generalInfo.lessonTitle}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 font-semibold block text-[11px]">📍 ផ្នែក/ជំហានដែលត្រូវបំពាក់៖</span>
                          <span className="text-emerald-700 font-bold">{getStepName(imageModalStep)}</span>
                        </div>
                      </div>

                      {/* Auto-Matched Diagram Banner */}
                      <div className="p-3 bg-sky-100/80 border-2 border-sky-300 rounded-xl flex items-start gap-2.5 shadow-2xs">
                        <span className="text-2xl mt-0.5 shrink-0">{matchedDiagram.icon}</span>
                        <div className="flex-1">
                          <div className="text-xs font-bold text-sky-950 flex items-center justify-between flex-wrap gap-1">
                            <span className="flex items-center gap-1.5">
                              <span>ដ្យាក្រាមដែលពិនិត្យត្រូវតាមមេរៀន៖</span>
                              <span className="text-sky-900 underline font-black">{matchedDiagram.name}</span>
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-200 text-sky-900 font-bold">
                              {matchedDiagram.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-sky-800 mt-1 leading-snug">
                            {matchedDiagram.detail}
                          </p>
                        </div>
                      </div>

                      {/* Custom Lesson-Matched Image Generation Panel */}
                      <div className="p-3 bg-white/95 rounded-xl border-2 border-indigo-200 shadow-2xs space-y-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-1.5">
                          <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400" />
                            <span>បង្កើតរូបភាពឱ្យត្រូវនឹងខ្លឹមសារមេរៀន</span>
                          </label>
                          <span className="text-[10.5px] text-indigo-700 font-semibold">
                            កំណត់រចនាប័ទ្ម ឬពិពណ៌នារូបភាពដែលចង់បាន
                          </span>
                        </div>

                        {/* Style Chips */}
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: 'auto', label: 'ស្វ័យប្រវត្តិ (តាមមេរៀន)' },
                              { id: 'geometry', label: 'រូបធរណីមាត្រ / ក្រាហ្វ' },
                              { id: 'group_work', label: 'សិស្សធ្វើការងារជាក្រុម' },
                              { id: 'formula', label: 'រូបមន្ត & ទ្រឹស្តី' },
                              { id: 'experiment', label: 'ពិសោធន៍ / ឧបករណ៍' },
                              { id: 'compare', label: 'តារាងប្រៀបធៀប' },
                              { id: 'flow', label: 'លំហូរដំណើរការ' },
                            ] as const
                          ).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setAiDiagramFocusStyle(st.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                                aiDiagramFocusStyle === st.id
                                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-300'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        {/* Custom Prompt Input */}
                        <input
                          type="text"
                          value={aiDiagramCustomNote}
                          onChange={(e) => setAiDiagramCustomNote(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !isGeneratingAiDiagram) {
                              handleGenerateAiDiagram();
                            }
                          }}
                          placeholder={`ពិពណ៌នារូបភាពបន្ថែម (ឧ. រូបតារាងតួចែក និងពហុគុណ ឬ សិស្ស ៤ នាក់ពិភាក្សា ${generalInfo.lessonTitle})...`}
                          className="w-full px-3 py-2 text-xs text-slate-900 bg-slate-50 focus:bg-white border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 placeholder:text-slate-400"
                        />

                        {/* Primary Generate Button */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleGenerateAiDiagram()}
                            disabled={isGeneratingAiDiagram}
                            className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 disabled:opacity-60 active:scale-95 rounded-lg shadow-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            {isGeneratingAiDiagram ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                <span>កំពុងបង្កើតរូបភាពឱ្យត្រូវនឹងមេរៀន...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 text-amber-300 fill-amber-300" />
                                <span>បង្កើតរូបភាពឱ្យត្រូវនឹងខ្លឹមសារមេរៀន</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleGenerateAiDiagram({
                                focusStyle: 'group_work',
                                customNote: `សិស្សពិភាក្សាជាក្រុមអំពី ${generalInfo.subTopic || generalInfo.lessonTitle}`,
                              })
                            }
                            disabled={isGeneratingAiDiagram}
                            className="px-3 py-2 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 disabled:opacity-60 rounded-lg border border-sky-300 inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <span>👥 បង្កើតរូបសិស្សជាក្រុម</span>
                          </button>
                        </div>
                      </div>

                      {/* Instant Preset Action Bar */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            matchedDiagram.applyFn();
                          }}
                          className="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-lg shadow-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                          title="ផលិត និងបំពាក់ដ្យាក្រាមដែលត្រូវនឹងខ្លឹមសារមេរៀននេះភ្លាមៗ"
                        >
                          <Zap className="w-3.5 h-3.5 text-amber-300" />
                          <span>បំពាក់ដ្យាក្រាមគំរូភ្លាមៗ</span>
                        </button>

                        {isNumberLineLesson && (
                          <button
                            type="button"
                            onClick={applyRealNumberLineDiagram}
                            className="px-3 py-1.5 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 active:scale-95 border border-sky-300 rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition cursor-pointer"
                            title="គំនូសបន្ទាត់ចំនួនពិត x'Ox"
                          >
                            <span>📏 គំនូសបន្ទាត់ចំនួនពិត</span>
                          </button>
                        )}

                        {isSequencesLesson && (
                          <button
                            type="button"
                            onClick={applySequencesDiagram}
                            className="px-3 py-1.5 text-xs font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 active:scale-95 border border-emerald-300 rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition cursor-pointer"
                            title="ដ្យាក្រាមស្វ៊ីតនព្វន្ត/ធរណីមាត្រ"
                          >
                            <span>📊 ដ្យាក្រាមស្វ៊ីត</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={applyCoreConceptDiagram}
                          className="px-3 py-1.5 text-xs font-bold text-indigo-900 bg-indigo-100 hover:bg-indigo-200 active:scale-95 border border-indigo-300 rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition cursor-pointer"
                          title="ដ្យាក្រាមខ្លឹមសារគោលសំខាន់"
                        >
                          <span>🎯 ខ្លឹមសារគោល</span>
                        </button>

                        <button
                          type="button"
                          onClick={applyQuickPedagogicalDiagram}
                          className="px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 active:scale-95 border border-amber-300 rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition cursor-pointer"
                          title="ដ្យាក្រាមគរុកោសល្យរហ័ស (៣ ដំណាក់កាល)"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-amber-700" />
                          <span>ដ្យាក្រាមរហ័ស</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setImageModalTab('catalog')}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-lg transition cursor-pointer inline-flex items-center gap-1"
                        >
                          <Layers className="w-3.5 h-3.5 text-slate-600" />
                          <span>បណ្ណាល័យដ្យាក្រាម</span>
                        </button>
                      </div>

                      {aiDiagramError && (
                        <div className="mt-2 text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{aiDiagramError}</span>
                        </div>
                      )}
                    </div>

                    {/* LIVE PREVIEW OF GENERATED DIAGRAM */}
                    {tempImageUrl && (
                      <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>លទ្ធផលរូបភាព/ដ្យាក្រាមដែលបានបង្កើត</span>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            {aiDiagramSource === 'ai' ? '✨ បង្កើតដោយ AI (SVG)' : '⚡ គំនូសឧបទេស SVG'}
                          </span>
                        </div>

                        {/* Image Preview Box */}
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center max-h-60 overflow-hidden">
                          <img
                            src={tempImageUrl}
                            alt={tempImageCaption || 'ដ្យាក្រាម'}
                            className="max-h-56 w-auto object-contain rounded"
                          />
                        </div>

                        {/* Caption input */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            ចំណងជើងដ្យាក្រាម (Caption)៖
                          </label>
                          <input
                            type="text"
                            value={tempImageCaption}
                            onChange={(e) => setTempImageCaption(e.target.value)}
                            placeholder="ឧ. រូបភាព និងដ្យាក្រាមពន្យល់៖ ..."
                            className="w-full px-3.5 py-2 text-xs sm:text-sm text-slate-950 font-semibold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-hidden placeholder:text-slate-400"
                          />
                        </div>

                        {/* Quick action buttons right next to preview */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={saveImageModal}
                            className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>យល់ព្រមប្រើរូបភាពនេះក្នុងកិច្ចតែងការ</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleDrawLessonIllustration}
                            className="px-3.5 py-2 text-xs font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition cursor-pointer"
                            title="បើកផ្ទាំងគូរដើម្បីគូរ ឬបន្ថែមចំណាំដោយសេរីពីលើរូបភាពនេះ"
                          >
                            <PenTool className="w-3.5 h-3.5 text-violet-600" />
                            <span>គូរ/បន្ថែមចំណាំលើរូបនេះ</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleGenerateAiDiagram()}
                            disabled={isGeneratingAiDiagram}
                            className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingAiDiagram ? 'animate-spin' : ''}`} />
                            <span>បង្កើតម្តងទៀត</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              {/* TAB 1: UPLOAD IMAGE */}
              {imageModalTab === 'upload' && (
                <div className="space-y-3">
                  {/* Hidden file input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFile(file);
                    }}
                  />

                  {/* Drag and Drop Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleImageFile(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                      isDragging
                        ? 'border-sky-500 bg-sky-50/70 scale-[0.99]'
                        : 'border-slate-300 hover:border-sky-500 bg-slate-50 hover:bg-sky-50/30'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shadow-xs">
                      <FolderUp className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        ចុចទីនេះដើម្បីជ្រើសរើសរូបភាព ឬ អូសទម្លាក់រូបភាពដាក់ទីនេះ
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        គាំទ្រ PNG, JPG, JPEG, SVG, WebP, GIF (ប្រព័ន្ធបង្រួមទំហំស្វ័យប្រវត្តិកុំឱ្យលើសទំព័រ A4)
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mt-1 px-4 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-xs flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>ជ្រើសរើសរូបភាពពីម៉ាស៊ីន (Choose File)</span>
                    </button>
                  </div>

                  {uploadFileName && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-900">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold truncate max-w-xs">{uploadFileName}</span>
                        <span className="text-[10px] text-emerald-700 font-mono">({uploadFileSize})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-bold text-emerald-700 hover:underline shrink-0"
                      >
                        ប្តូររូបផ្សេង
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CATALOG OF PEDAGOGICAL DIAGRAMS */}
              {imageModalTab === 'catalog' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-slate-700 font-semibold flex items-center gap-1.5">
                      <span>🎨 ជ្រើសរើសដ្យាក្រាមគរុកោសល្យតាមមុខវិជ្ជា៖</span>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    {[
                      { id: 'all', label: 'ទាំងអស់' },
                      { id: 'គណិតវិទ្យា', label: '📐 គណិតវិទ្យា' },
                      { id: 'រូបវិទ្យា', label: '⚡ រូបវិទ្យា' },
                      { id: 'គីមីវិទ្យា', label: '🧪 គីមីវិទ្យា' },
                      { id: 'ជីវវិទ្យា', label: '🔬 ជីវវិទ្យា' },
                      { id: 'ផែនដីវិទ្យា / ភូមិវិទ្យា', label: '🌍 ផែនដី/ភូមិ' },
                      { id: 'ភាសាខ្មែរ', label: '📚 ភាសាខ្មែរ' },
                    ].map((tab) => {
                      const isActive = catalogSubjectFilter === tab.id;
                      const count =
                        tab.id === 'all'
                          ? AVAILABLE_DIAGRAMS_CATALOG.length
                          : AVAILABLE_DIAGRAMS_CATALOG.filter((c) => c.subject.includes(tab.id)).length;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCatalogSubjectFilter(tab.id)}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition cursor-pointer flex items-center gap-1 ${
                            isActive
                              ? 'bg-sky-600 text-white shadow-xs font-bold'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`text-[9px] px-1 rounded-full ${
                              isActive ? 'bg-sky-700 text-sky-100' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1.5 border border-slate-200 rounded-xl bg-slate-50/50">
                    {AVAILABLE_DIAGRAMS_CATALOG.filter((cat) =>
                      catalogSubjectFilter === 'all' ? true : cat.subject.includes(catalogSubjectFilter)
                    ).map((cat) => (
                      <div
                        key={cat.id}
                        onClick={() => applyCatalogDiagram(cat.svgUrl, cat.title)}
                        className="p-2.5 rounded-lg border border-slate-200 hover:border-sky-500 bg-white hover:bg-sky-50/50 cursor-pointer transition shadow-2xs group flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <span className="text-[11px] font-bold text-slate-900 group-hover:text-sky-700 leading-tight">
                            {cat.title}
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                              cat.subject.includes('គណិត')
                                ? 'bg-blue-100 text-blue-700'
                                : cat.subject.includes('រូប')
                                ? 'bg-amber-100 text-amber-700'
                                : cat.subject.includes('គីមី')
                                ? 'bg-cyan-100 text-cyan-700'
                                : cat.subject.includes('ជីវ')
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {cat.subject}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-1 mb-1.5">
                          {cat.description}
                        </p>
                        <div className="mt-auto h-12 bg-slate-50 rounded border border-slate-100 overflow-hidden flex items-center justify-center p-1">
                          <img
                            src={cat.svgUrl}
                            alt={cat.title}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: DIRECT URL / SVG */}
              {imageModalTab === 'url' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    តំណភ្ជាប់រូបភាពពីអ៊ីនធឺណិត ឬ Data-URI (Image URL / SVG)៖
                  </label>
                  <input
                    type="text"
                    value={tempImageUrl}
                    onChange={(e) => setTempImageUrl(e.target.value)}
                    placeholder="https://example.com/diagram.png ឬ data:image/svg+xml..."
                    className="w-full text-xs sm:text-sm text-slate-950 font-medium bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none placeholder:text-slate-400"
                  />
                  <p className="text-[10px] text-slate-500">
                    អ្នកអាចបិទភ្ជាប់តំណភ្ជាប់រូបភាពផ្ទាល់ (HTTPS) ឬកូដរូបភាព SVG data-uri។
                  </p>
                </div>
              )}

              {/* TAB 5: FREEHAND DRAWING CANVAS (Powered by React-Canvas-Draw) */}
              {imageModalTab === 'draw' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-2.5 bg-violet-50/90 border border-violet-200 rounded-xl text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <PenTool className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-violet-950">គូសរូប និងដ្យាក្រាមដោយដៃផ្ទាល់ (Draw Canvas)</span>
                        <p className="text-[11px] text-violet-700">
                          គូសវាសគំនូរពីក្រដាសទទេ ឬគូសបន្ថែមលើដ្យាក្រាមមេរៀនស្វ័យប្រវត្តិតាមខ្លឹមសារ
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDrawLessonIllustration}
                      className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                      title="ទាញយកដ្យាក្រាមមេរៀនមកធ្វើជាគំរូសម្រាប់គូសបន្ថែម"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                      <span>ផ្ទុកដ្យាក្រាមមេរៀន</span>
                    </button>
                  </div>

                  <LessonDrawingCanvas
                    mode="modal"
                    initialImgSrc={tempImageUrl || drawingInitialImg}
                    initialCaption={tempImageCaption || drawingInitialCaption}
                    lessonTitle={generalInfo.lessonTitle}
                    subTopic={generalInfo.subTopic}
                    subject={generalInfo.subject}
                    grade={generalInfo.grade}
                    onSave={(dataUrl, cap) => {
                      setTempImageUrl(dataUrl);
                      if (cap) setTempImageCaption(cap);
                    }}
                  />
                </div>
              )}

              {/* Caption Input (Shared across all tabs) */}
              <div className="pt-3 border-t-2 border-slate-200 bg-slate-50/70 -mx-5 px-5 sm:-mx-6 sm:px-6 py-3">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="text-sky-600 text-base">🔍</span>
                    <span>ចំណងជើងពន្យល់រូបភាព (Image Caption)៖</span>
                  </label>
                  <span className="text-[11px] font-semibold text-slate-500">
                    បង្ហាញក្រោមរូបភាពច្បាស់ៗ
                  </span>
                </div>
                <input
                  type="text"
                  value={tempImageCaption}
                  onChange={(e) => setTempImageCaption(e.target.value)}
                  placeholder="វាយបញ្ចូលចំណងជើងពន្យល់រូបភាពនៅទីនេះ (ឧ. ដ្យាក្រាមប្រៀបធៀបមាត្រដ្ឋានសីតុណ្ហភាព Celsius, Kelvin)..."
                  className="w-full text-xs sm:text-sm font-bold text-slate-950 bg-white border-2 border-sky-400 focus:border-sky-600 rounded-lg px-3 py-2.5 shadow-xs focus:ring-2 focus:ring-sky-500/20 focus:outline-none placeholder:text-slate-400"
                />

                {/* Quick suggestions to populate caption with 1 click */}
                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  <span className="text-[10px] font-bold text-slate-600">គន្លឹះបំពេញរហ័ស៖</span>

                  <button
                    type="button"
                    onClick={() =>
                      handleGenerateAiDiagram({
                        customNote: tempImageCaption.trim() || `រូបភាពពន្យល់មេរៀន ${generalInfo.subTopic || generalInfo.lessonTitle}`,
                      })
                    }
                    disabled={isGeneratingAiDiagram}
                    className="text-[10.5px] px-2.5 py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white border border-emerald-500 rounded-md font-bold shadow-xs hover:shadow transition inline-flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="បង្កើតរូបភាព/ដ្យាក្រាមស្វ័យប្រវត្តិឱ្យត្រូវនឹងខ្លឹមសារមេរៀន"
                  >
                    {isGeneratingAiDiagram ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                    )}
                    <span>បង្កើតរូបភាពត្រូវនឹងខ្លឹមសារមេរៀន</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDrawLessonIllustration}
                    className="text-[10.5px] px-2.5 py-1 bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-600 hover:from-violet-700 hover:to-indigo-700 text-white border border-indigo-400 rounded-md font-bold shadow-xs hover:shadow transition inline-flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="គូសរូប និងដ្យាក្រាមទាក់ទងនឹងខ្លឹមសារមេរៀនស្វ័យប្រវត្តិ ឬដោយដៃ"
                  >
                    <PenTool className="w-3.5 h-3.5 text-amber-300" />
                    <span>គូសរូបទាក់ទងនិងខ្លឹមសារមេរៀន</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTempImageCaption(
                        `ដ្យាក្រាមពន្យល់៖ ${generalInfo.subTopic || generalInfo.lessonTitle}`
                      )
                    }
                    className="text-[10.5px] px-2 py-0.5 bg-white hover:bg-sky-50 text-sky-800 border border-sky-300 rounded font-medium transition cursor-pointer"
                  >
                    + មេរៀន {generalInfo.lessonTitle}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTempImageCaption(
                        `រូបភាពពិសោធន៍ និងការសង្កេត៖ ${generalInfo.subTopic || generalInfo.lessonTitle}`
                      )
                    }
                    className="text-[10.5px] px-2 py-0.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded font-medium transition cursor-pointer"
                  >
                    + រូបភាពពិសោធន៍
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTempImageCaption(
                        `ដ្យាក្រាមសង្ខេប និងគំនូរបំព្រួញ៖ ${generalInfo.chapter}`
                      )
                    }
                    className="text-[10.5px] px-2 py-0.5 bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 rounded font-medium transition cursor-pointer"
                  >
                    + គំនូរបំព្រួញជំពូក
                  </button>
                </div>
              </div>

              {/* Live Preview Box */}
              {tempImageUrl ? (
                <div className="p-3.5 bg-slate-100 border-2 border-slate-300 rounded-xl text-center space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800 px-1">
                    <span className="flex items-center gap-1.5">
                      <span className="text-sky-600">👁️</span>
                      <span>ការបង្ហាញមើលជាមុន (Live Preview)</span>
                    </span>
                    <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> សមស្របសម្រាប់បោះពុម្ព A4 &amp; Word
                    </span>
                  </div>

                  {/* Detect if user currently has the legacy 3-card preview and wants to switch to real number line */}
                  {(() => {
                    let isOldPreview = false;
                    try {
                      const decoded = decodeURIComponent(tempImageUrl);
                      isOldPreview =
                        decoded.includes('ខ្លឹមសារមេរៀន') ||
                        decoded.includes('សកម្មភាពគ្រូ') ||
                        decoded.includes('សកម្មភាពសិស្ស') ||
                        decoded.includes('គំរូតំណាង') ||
                        decoded.includes('ដំណាក់កាលទី') ||
                        decoded.includes('cardShadow') ||
                        decoded.includes('boxGrad');
                    } catch {
                      isOldPreview = tempImageUrl.includes('ខ្លឹមសារមេរៀន') || tempImageUrl.includes('cardShadow');
                    }
                    if (!isOldPreview && !isNumberLineLesson) return null;

                    return (
                      <div className="p-2.5 bg-sky-50 border-2 border-sky-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-left">
                        <div className="text-xs text-sky-950 font-bold flex items-center gap-1.5">
                          <span className="text-base">📏</span>
                          <span>ចង់បាន «គំនូសបង្ហាញលើបន្ទាត់ចំនួនពិត» ឬ «ខ្លឹមសារគោលសំខាន់»?</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={applyRealNumberLineDiagram}
                            className="px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:scale-95 rounded-md shadow-xs transition flex items-center gap-1 cursor-pointer"
                          >
                            <span>📏 ប្តូរទៅគំនូសបន្ទាត់ចំនួនពិត</span>
                          </button>
                          <button
                            type="button"
                            onClick={applyCoreConceptDiagram}
                            className="px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-white hover:bg-indigo-50 border border-indigo-200 active:scale-95 rounded-md transition flex items-center gap-1 cursor-pointer"
                          >
                            <span>🎯 ខ្លឹមសារគោល</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="bg-white p-2.5 rounded-lg border-2 border-slate-300 shadow-xs max-h-52 overflow-hidden flex items-center justify-center">
                    <img
                      src={tempImageUrl}
                      alt={tempImageCaption || 'Preview'}
                      className="max-h-48 max-w-full object-contain mx-auto rounded"
                    />
                  </div>

                  {/* Quick Action Switcher Bar */}
                  {(() => {
                    const isNumberLineActive = tempImageUrl.includes("x%27Ox") || tempImageUrl.includes("x'Ox");
                    const isSequencesActive = tempImageUrl.includes('A.P') || tempImageUrl.includes('G.P') || tempImageUrl.includes('u_n') || tempImageUrl.includes('ផលសងរួម');
                    const isCoreConceptActive = tempImageUrl.includes('mathGrid') || tempImageUrl.includes('២.%20រូបមន្ត') || tempImageUrl.includes('A%20%3D%20B');
                    const isQuickPedagogicalActive = tempImageUrl.includes('boxGrad1') || tempImageUrl.includes('ដំណាក់កាលទី១');

                    return (
                      <div className="flex flex-col items-center justify-center gap-2 pt-1">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-700">ជម្រើសដ្យាក្រាម៖</span>

                          {/* 1. Main Lesson-Specific Diagram Button */}
                          {isSequencesLesson ? (
                            <button
                              type="button"
                              onClick={applySequencesDiagram}
                              className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer flex items-center gap-1 shadow-2xs ${
                                isSequencesActive
                                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-400/40'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                              }`}
                              title="ដ្យាក្រាមស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ"
                            >
                              <span>📊 ស្វ៊ីតនព្វន្ត &amp; ធរណីមាត្រ</span>
                            </button>
                          ) : isNumberLineLesson ? (
                            <button
                              type="button"
                              onClick={applyRealNumberLineDiagram}
                              className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer flex items-center gap-1 shadow-2xs ${
                                isNumberLineActive
                                  ? 'bg-sky-600 text-white border-sky-700 shadow-xs ring-2 ring-sky-400/40'
                                  : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-300'
                              }`}
                              title="គំនូសបន្ទាត់ចំនួនពិត x'Ox"
                            >
                              <span>📏 គំនូសបន្ទាត់ចំនួនពិត</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={resetToDefaultDiagram}
                              className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer flex items-center gap-1 shadow-2xs ${
                                !isCoreConceptActive && !isQuickPedagogicalActive
                                  ? 'bg-sky-600 text-white border-sky-700 shadow-xs ring-2 ring-sky-400/40'
                                  : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-300'
                              }`}
                              title="ដ្យាក្រាមជាក់ស្តែងតាមមេរៀន"
                            >
                              <span>📐 ដ្យាក្រាមតាមមេរៀន</span>
                            </button>
                          )}

                          {/* 2. Core Concept & Formulas Map Button */}
                          <button
                            type="button"
                            onClick={applyCoreConceptDiagram}
                            className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer flex items-center gap-1 shadow-2xs ${
                              isCoreConceptActive
                                ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-400/40'
                                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border-indigo-300'
                            }`}
                            title="ដ្យាក្រាមខ្លឹមសារគោល និងរូបមន្តគន្លឹះ"
                          >
                            <span>🎯 ខ្លឹមសារគោល &amp; រូបមន្ត</span>
                          </button>

                          {/* 3. Quick Pedagogical 3-Stage Diagram Button (ដ្យាក្រាមរហ័ស) */}
                          <button
                            type="button"
                            onClick={applyQuickPedagogicalDiagram}
                            className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer flex items-center gap-1 shadow-2xs ${
                              isQuickPedagogicalActive
                                ? 'bg-amber-600 text-white border-amber-700 shadow-xs ring-2 ring-amber-400/40'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                            title="ដ្យាក្រាមគរុកោសល្យរហ័ស (៣ ដំណាក់កាលបង្រៀន)"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isQuickPedagogicalActive ? 'text-white' : 'text-amber-700'}`} />
                            <span>🔄 ដ្យាក្រាមរហ័ស</span>
                          </button>

                          {/* 4. Switch to Catalog Button */}
                          <button
                            type="button"
                            onClick={() => setImageModalTab('catalog')}
                            className="text-[11px] font-medium px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg transition cursor-pointer flex items-center gap-1"
                            title="មើលបណ្ណាល័យដ្យាក្រាមទាំងអស់"
                          >
                            <Layers className="w-3.5 h-3.5 text-slate-500" />
                            <span>🎨 បណ្ណាល័យ</span>
                          </button>
                        </div>

                        {/* Instant Feedback Badge */}
                        {diagramFeedback && (
                          <div className="animate-in fade-in zoom-in-95 duration-150 text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{diagramFeedback}</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  
                  {/* High-visibility caption preview */}
                  <div className="mt-2.5 px-3 py-2 bg-white border-2 border-amber-400 rounded-lg text-center shadow-xs">
                    <div className="text-[10.5px] font-bold text-amber-900 uppercase tracking-wide mb-0.5">
                      ចំណងជើងពន្យល់រូបភាព (អក្សរបង្ហាញក្រោមរូបភាព)៖
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-950 flex items-center justify-center gap-1.5 flex-wrap">
                      <span className="text-sky-700 font-black text-sm">🔍</span>
                      {tempImageCaption ? (
                        <span className="text-slate-950 font-bold">{tempImageCaption}</span>
                      ) : (
                        <span className="text-rose-600 font-medium italic text-xs">
                          (មិនទាន់មានចំណងជើងពន្យល់នៅឡើយទេ — សូមវាយបញ្ចូលក្នុងប្រអប់ «ចំណងជើងពន្យល់រូបភាព» ខាងលើ)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-slate-50/60 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                  មិនទាន់មានរូបភាពត្រូវបានជ្រើសរើសនៅឡើយទេ។
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="shrink-0 flex items-center justify-between border-t border-slate-200 pt-3 mt-3">
              <button
                type="button"
                onClick={() => {
                  setTempImageUrl('');
                  setTempImageCaption('');
                  setUploadFileName('');
                  setUploadFileSize('');
                }}
                className="text-xs text-red-600 hover:text-red-800 font-medium px-2 py-1 rounded hover:bg-red-50 transition"
              >
                លុបរូបភាពចេញ
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImageModalStep(null)}
                  className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition"
                >
                  បោះបង់
                </button>
                <button
                  type="button"
                  onClick={saveImageModal}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-xs transition"
                >
                  រក្សាទុកការផ្លាស់ប្តូរ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Log Slide-Over Drawer */}
      {showHistoryDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs no-print animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setShowHistoryDrawer(false)}
            aria-hidden="true"
          />

          <div className="relative w-full max-w-md sm:max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-right duration-250">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 flex items-center justify-center text-sky-600 dark:text-sky-400">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                      ប្រវត្តិនៃការកែសម្រួល (History Log)
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300">
                      {history.length} កំណែ
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    តាមដានរាល់ការកែសម្រួលដោយដៃ និងដោយ AI និងអាចត្រឡប់ (Restore) បាន
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
                title="បិទ (Close)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions & Shortcut Hint Bar */}
            <div className="px-4 py-3 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={currentIndex <= 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={currentIndex >= history.length - 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs transition"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Redo</span>
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-1">
                  កំណែទី {currentIndex + 1} / {history.length}
                </span>
              </div>

              {history.length > 1 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
                  title="សម្អាតកំណែចាស់ៗ និងរក្សាទុកតែកំណែបច្ចុប្បន្ន"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>សម្អាត</span>
                </button>
              )}
            </div>

            {/* Shortcut hint */}
            <div className="px-4 py-1.5 bg-sky-50/60 dark:bg-sky-950/30 border-b border-sky-100 dark:border-sky-900/40 text-[11px] text-sky-800 dark:text-sky-300 flex items-center justify-between">
              <span>⌨️ ផ្លូវកាត់ក្តារចុច៖</span>
              <span className="font-mono text-[10px] text-sky-700 dark:text-sky-300">
                Ctrl+Z (Undo) • Ctrl+Y / Ctrl+Shift+Z (Redo)
              </span>
            </div>

            {/* Timeline List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {history
                .slice()
                .reverse()
                .map((entry, reversedIndex) => {
                  const actualIndex = history.length - 1 - reversedIndex;
                  const isActive = actualIndex === currentIndex;

                  return (
                    <div
                      key={entry.id}
                      className={`relative p-3.5 rounded-xl border transition-all ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-400 dark:border-sky-600 shadow-sm ring-1 ring-sky-300 dark:ring-sky-700'
                          : 'bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${entry.badgeColor}`}
                          >
                            {entry.badgeLabel}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {entry.timestamp}
                          </span>
                        </div>

                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-600 text-white shadow-2xs">
                            <CheckCheck className="w-3 h-3" />
                            <span>បច្ចុប្បន្ន</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRestore(actualIndex)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/60 dark:hover:bg-sky-800 transition active:scale-95 cursor-pointer"
                            title="ស្ដារកិច្ចតែងការទៅកំណែមួយនេះ"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>ស្ដារ (Restore)</span>
                          </button>
                        )}
                      </div>

                      <div className="font-semibold text-xs text-slate-800 dark:text-slate-100 mt-1">
                        {entry.title}
                      </div>

                      {(entry.lessonTitle || entry.subTopic) && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {entry.lessonTitle} {entry.subTopic ? `— ${entry.subTopic}` : ''}
                        </div>
                      )}

                      <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-slate-400">
                        <span>កំណែទី #{actualIndex + 1}</span>
                        <span>{entry.dateStr}</span>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                រក្សាទុកដោយស្វ័យប្រវត្តិនូវរាល់ការកែប្រែ
              </span>
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                រួចរាល់
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating History Toast Notification */}
      {historyToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900/95 dark:bg-slate-800/95 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700/80 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200 backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">{historyToast}</span>
        </div>
      )}

      {/* Floating DOCX Export Toast Notification */}
      {docxToast && (
        <div className="fixed bottom-6 left-6 z-50 max-w-sm bg-blue-900/95 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-blue-500/80 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200 backdrop-blur-md">
          <FileText className="w-4 h-4 text-blue-300 shrink-0" />
          <span>{docxToast}</span>
        </div>
      )}

      {/* 3-Signature & Names Quick Edit Modal */}
      {showSignaturesModal && (
        <div className="fixed inset-0 z-60 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-5 sm:p-6 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-sky-950 flex items-center justify-center text-sky-600 dark:text-sky-400 font-bold shadow-xs">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-950 dark:text-white flex items-center gap-1.5">
                    <span>កែសម្រួលកាលបរិច្ឆេទ និងហត្ថលេខាទាំង ៣ ភាគី</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    តាមទម្រង់ផ្លូវការ៖ នាយកវិទ្យាល័យ, គ្រូប្រឹក្សាគរុកោសល្យ និងគ្រូបង្រៀន
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSignaturesModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Action Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">គំរូរហ័ស៖</span>
              <button
                type="button"
                onClick={() => {
                  setTempLunarDate(DEFAULT_LUNAR_DATE);
                  setTempDate(DEFAULT_SOLAR_DATE);
                  setTempSchoolName('វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)');
                }}
                className="text-[10.5px] font-bold px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 transition cursor-pointer"
              >
                🏛️ ទម្រង់ស្តង់ដារ ស្គន់ (២០២៦)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTempPrincipalName('');
                  setTempTechnicalTeamHead('');
                  setTempTeacherName('');
                }}
                className="text-[10.5px] font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition cursor-pointer"
              >
                🗑️ សម្អាតឈ្មោះ
              </button>
            </div>

            {/* Form Fields */}
            <div className="space-y-3.5 text-xs">
              {/* Lunar & Solar Date Fields (Displayed at top-right of signature block) */}
              <div className="space-y-1">
                <label className="font-bold text-slate-900 dark:text-slate-100 block">
                  កាលបរិច្ឆេទចន្ទគតិ (ជួរទី១ ខាងស្ដាំ)៖
                </label>
                <input
                  type="text"
                  value={tempLunarDate}
                  onChange={(e) => setTempLunarDate(e.target.value)}
                  placeholder={DEFAULT_LUNAR_DATE}
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3.5 py-2 text-xs font-bold text-slate-950 bg-white border-2 border-sky-300 dark:border-slate-600 rounded-xl focus:border-sky-600 focus:ring-2 focus:ring-sky-200 focus:outline-none shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-900 dark:text-slate-100 block">
                  កាលបរិច្ឆេទសុរិយគតិ (ជួរទី២ ខាងស្ដាំ)៖
                </label>
                <input
                  type="text"
                  value={tempDate}
                  onChange={(e) => setTempDate(e.target.value)}
                  placeholder={DEFAULT_SOLAR_DATE}
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3.5 py-2 text-xs font-bold text-slate-950 bg-white border-2 border-sky-300 dark:border-slate-600 rounded-xl focus:border-sky-600 focus:ring-2 focus:ring-sky-200 focus:outline-none shadow-2xs"
                />
              </div>

              {/* Optional Name Records */}
              <div className="space-y-1">
                <label className="font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                    <span>១. នាយកវិទ្យាល័យ (ស្រេចចិត្ត)៖</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">បានឃើញ និងឯកភាព</span>
                </label>
                <input
                  type="text"
                  value={tempPrincipalName}
                  onChange={(e) => setTempPrincipalName(e.target.value)}
                  placeholder="ឈ្មោះនាយកវិទ្យាល័យ..."
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3.5 py-2 text-xs font-bold text-slate-950 bg-white border border-slate-300 dark:border-slate-600 rounded-xl focus:border-sky-600 focus:outline-none shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span>២. គ្រូប្រឹក្សាគរុកោសល្យ (ស្រេចចិត្ត)៖</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">បានឃើញ និងពិនិត្យ</span>
                </label>
                <input
                  type="text"
                  value={tempTechnicalTeamHead}
                  onChange={(e) => setTempTechnicalTeamHead(e.target.value)}
                  placeholder="ឈ្មោះគ្រូប្រឹក្សាគរុកោសល្យ..."
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3.5 py-2 text-xs font-bold text-slate-950 bg-white border border-slate-300 dark:border-slate-600 rounded-xl focus:border-sky-600 focus:outline-none shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                    <span>៣. គ្រូបង្រៀន (ស្រេចចិត្ត)៖</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">គ្រូបង្រៀន</span>
                </label>
                <input
                  type="text"
                  value={tempTeacherName}
                  onChange={(e) => setTempTeacherName(e.target.value)}
                  placeholder="ឈ្មោះគ្រូបង្រៀន..."
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3.5 py-2 text-xs font-bold text-slate-950 bg-white border border-slate-300 dark:border-slate-600 rounded-xl focus:border-sky-600 focus:outline-none shadow-2xs"
                />
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowSignaturesModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={saveSignaturesModal}
                className="px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:scale-95 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>រក្សាទុកការផ្លាស់ប្តូរ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Lesson Plan to Grade-Level File Modal */}
      {showSaveToGradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs no-print">
          <form
            onSubmit={handleConfirmSaveToGradeFolder}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-emerald-700/60 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FolderCheck className="w-5 h-5 text-emerald-200 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">
                    រក្សាទុកកិច្ចតែងការចូល File តាមកម្រិតថ្នាក់
                  </h3>
                  <p className="text-[11px] text-emerald-100 truncate">
                    រក្សាទុកជា Word (.docx) និងទម្រង់កិច្ចតែងការ ៥ ជំហានដើម្បីងាយស្រួលស្វែងរក
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveToGradeModal(false)}
                className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {savedToGradeResult ? (
              <div className="p-5 space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>បានរក្សាទុកកិច្ចតែងការចូល File តាមថ្នាក់រួចរាល់!</span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1 pl-7">
                    <div>
                      <strong>កម្រិតថ្នាក់៖</strong> {savedToGradeResult.grade}
                    </div>
                    <div>
                      <strong>ថតឯកសារ៖</strong> {savedToGradeResult.folderName}
                    </div>
                    <div className="truncate">
                      <strong>ឈ្មោះឯកសារ៖</strong> {savedToGradeResult.fileName}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowSaveToGradeModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    បិទផ្ទាំងនេះ
                  </button>
                  {onOpenWorkspaceFolders && (
                    <button
                      type="button"
                      onClick={() => {
                        const fId = savedToGradeResult.folderId;
                        setShowSaveToGradeModal(false);
                        onOpenWorkspaceFolders(fId);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>បើកមើលក្នុង File តាមថ្នាក់ →</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-3.5 text-xs">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-slate-100">
                    ឈ្មោះកិច្ចតែងការ / ឯកសារ *
                  </label>
                  <input
                    type="text"
                    required
                    value={saveFileTitle}
                    onChange={(e) => setSaveFileTitle(e.target.value)}
                    placeholder="ឧ. មេរៀនទី១៖ ចំនួនគត់..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-800 dark:text-slate-100">
                      កម្រិតថ្នាក់ (ទី១ – ទី១២) *
                    </label>
                    <select
                      value={saveFileGrade}
                      onChange={(e) => setSaveFileGrade(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold cursor-pointer"
                    >
                      {[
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
                        'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ',
                        'ថ្នាក់ទី១១ សង្គម',
                        'ថ្នាក់ទី១២',
                        'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ',
                        'ថ្នាក់ទី១២ សង្គម',
                        'គ្រប់កម្រិតថ្នាក់',
                      ].map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                      {![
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
                        'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ',
                        'ថ្នាក់ទី១១ សង្គម',
                        'ថ្នាក់ទី១២',
                        'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ',
                        'ថ្នាក់ទី១២ សង្គម',
                        'គ្រប់កម្រិតថ្នាក់',
                      ].includes(saveFileGrade) && (
                        <option value={saveFileGrade}>{saveFileGrade}</option>
                      )}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-800 dark:text-slate-100">
                      មុខវិជ្ជា
                    </label>
                    <input
                      type="text"
                      value={saveFileSubject}
                      onChange={(e) => setSaveFileSubject(e.target.value)}
                      placeholder="គណិតវិទ្យា..."
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-slate-100">
                    ថតឯកសារគោលដៅ (Folder)
                  </label>
                  <select
                    value={saveTargetFolderId}
                    onChange={(e) => setSaveTargetFolderId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold cursor-pointer"
                  >
                    <option value="auto-grade">
                      📁 ថតតាមកម្រិតថ្នាក់ដោយស្វ័យប្រវត្តិ (កិច្ចតែងការបង្រៀន — {normalizeGradeFolderKey(saveFileGrade)})
                    </option>
                    {availableLessonFolders.map((f) => (
                      <option key={f.id} value={f.id}>
                        📂 {f.name} ({f.grade})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-slate-100">
                    កំណត់ត្រាសង្ខេប (ស្រេចចិត្ត)
                  </label>
                  <textarea
                    rows={2}
                    value={saveFileNotes}
                    onChange={(e) => setSaveFileNotes(e.target.value)}
                    placeholder="ជំពូក មេរៀន រយៈពេលបង្រៀន..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200 leading-relaxed">
                  💡 ឯកសារនឹងត្រូវបានរក្សាទុកជា <strong>Word (.docx MathType)</strong> ផ្លូវការ ព្រមទាំងអាចបើកកែសម្រួលវិញក្នុងកម្មវិធីបានគ្រប់ពេលតាមរយៈ <strong>ថតឯកសារ (Folder)</strong> ឬ <strong>សៀវភៅពុម្ព &amp; ឯកសារ</strong>។
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowSaveToGradeModal(false)}
                    disabled={isSavingToGradeFolder}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                  >
                    បោះបង់
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingToGradeFolder || !saveFileTitle.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {isSavingToGradeFolder ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>កំពុងរក្សាទុក (.docx)...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>រក្សាទុកចូល File តាមថ្នាក់</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Print & PDF Modal */}
      <PrintPdfModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        plan={plan}
      />
    </div>
  );
}

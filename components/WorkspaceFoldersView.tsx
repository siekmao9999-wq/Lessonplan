'use client';

import React, { useState, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  FileText,
  UploadCloud,
  Link as LinkIcon,
  StickyNote,
  Search,
  Trash2,
  Download,
  Eye,
  X,
  Plus,
  Edit3,
  Check,
  ArrowRightLeft,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  BookOpen,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  Award,
  Loader2,
  RotateCcw,
  GraduationCap,
  School,
  Layers,
  Library,
  Sparkles,
  BookMarked,
} from 'lucide-react';
import {
  WorkspaceFolder,
  WorkspaceFolderFile,
  FolderDomain,
  FolderAccent,
  WorkspaceFileType,
  ExamAutoDocTab,
  DEFAULT_WORKSPACE_FOLDERS,
  loadWorkspaceFolders,
  saveWorkspaceFolders,
  saveWorkspaceFileBinary,
  loadWorkspaceFileBinary,
  deleteWorkspaceFileBinary,
  loadSavedLessonPlanData,
  deleteSavedLessonPlanData,
} from '@/lib/workspace-folders';
import {
  MOEYS_GRADE_RESOURCES,
  GradeResourceItem,
} from '@/lib/grade-resources';
import {
  getSubjectsForGrade,
  getLessonsForGradeAndSubject,
  CurriculumLesson,
} from '@/lib/curriculum';
import { MathText } from '@/components/MathText';
import { formatLatexForPlainText } from '@/lib/utils';
import { toKhmerDigits } from '@/types/exam';
import { LessonPlanData } from '@/types/lesson-plan';

const PdfCanvasViewer = dynamic(() => import('@/components/PdfCanvasViewer'), {
  ssr: false,
});

type ExplorerStep = 'grade' | 'category' | 'content';
type WorkspaceCategory = 'lesson_plan' | 'exam_prep' | 'textbooks' | 'curriculum';

interface ApplyLessonParams {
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
}

interface WorkspaceFoldersViewProps {
  initialFolderId?: string | null;
  onOpenLessonEditor?: () => void;
  onOpenExamStudio?: () => void;
  onOpenExamFile?: (examPackageId: string, docTab: ExamAutoDocTab) => void;
  onOpenSavedLessonPlan?: (savedPlan: LessonPlanData) => void;
  onApplyLesson?: (params: ApplyLessonParams) => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

const ALL_GRADES_KEY = 'គ្រប់កម្រិតថ្នាក់';

interface GradeCardDef {
  id: string;
  label: string;
  shortLabel: string;
  level: 'primary' | 'lower' | 'upper';
  subtitle: string;
  hasStreams?: boolean;
}

const LOWER_SECONDARY_GRADES: GradeCardDef[] = [
  { id: 'ថ្នាក់ទី៧', label: 'ថ្នាក់ទី ៧', shortLabel: 'ទី៧', level: 'lower', subtitle: 'អនុវិទ្យាល័យ · NGS & MoEYS' },
  { id: 'ថ្នាក់ទី៨', label: 'ថ្នាក់ទី ៨', shortLabel: 'ទី៨', level: 'lower', subtitle: 'អនុវិទ្យាល័យ · MoEYS' },
  { id: 'ថ្នាក់ទី៩', label: 'ថ្នាក់ទី ៩', shortLabel: 'ទី៩', level: 'lower', subtitle: 'អនុវិទ្យាល័យ · ត្រៀមឌីប្លូម' },
];

const UPPER_SECONDARY_GRADES: GradeCardDef[] = [
  { id: 'ថ្នាក់ទី១០', label: 'ថ្នាក់ទី ១០', shortLabel: 'ទី១០', level: 'upper', subtitle: 'វិទ្យាល័យ · ឯកសារពេញលេញ' },
  { id: 'ថ្នាក់ទី១១', label: 'ថ្នាក់ទី ១១', shortLabel: 'ទី១១', level: 'upper', subtitle: 'វិទ្យាល័យ · វិទ្យាសាស្ត្រ & សង្គម', hasStreams: true },
  { id: 'ថ្នាក់ទី១២', label: 'ថ្នាក់ទី ១២', shortLabel: 'ទី១២', level: 'upper', subtitle: 'វិទ្យាល័យ · ត្រៀមបាក់ឌុប BacII', hasStreams: true },
];

const PRIMARY_GRADES: GradeCardDef[] = [
  { id: 'ថ្នាក់ទី១', label: 'ថ្នាក់ទី ១', shortLabel: 'ទី១', level: 'primary', subtitle: 'បឋមសិក្សា' },
  { id: 'ថ្នាក់ទី២', label: 'ថ្នាក់ទី ២', shortLabel: 'ទី២', level: 'primary', subtitle: 'បឋមសិក្សា' },
  { id: 'ថ្នាក់ទី៣', label: 'ថ្នាក់ទី ៣', shortLabel: 'ទី៣', level: 'primary', subtitle: 'បឋមសិក្សា' },
  { id: 'ថ្នាក់ទី៤', label: 'ថ្នាក់ទី ៤', shortLabel: 'ទី៤', level: 'primary', subtitle: 'បឋមសិក្សា' },
  { id: 'ថ្នាក់ទី៥', label: 'ថ្នាក់ទី ៥', shortLabel: 'ទី៥', level: 'primary', subtitle: 'បឋមសិក្សា' },
  { id: 'ថ្នាក់ទី៦', label: 'ថ្នាក់ទី ៦', shortLabel: 'ទី៦', level: 'primary', subtitle: 'បឋមសិក្សា' },
];

const ALL_SPECIFIC_GRADES: GradeCardDef[] = [
  ...LOWER_SECONDARY_GRADES,
  ...UPPER_SECONDARY_GRADES,
  ...PRIMARY_GRADES,
];

const CATEGORY_META: Record<
  WorkspaceCategory,
  {
    id: WorkspaceCategory;
    label: string;
    shortLabel: string;
    subtitle: string;
    border: string;
    bg: string;
    iconBg: string;
    textAccent: string;
    badge: string;
    activeTab: string;
  }
> = {
  lesson_plan: {
    id: 'lesson_plan',
    label: 'កិច្ចតែងការ',
    shortLabel: 'កិច្ចតែងការ',
    subtitle: 'ថតឯកសារកិច្ចតែងការ ៥ ជំហាន សន្លឹកកិច្ចការសិស្ស ស្លាយបង្រៀន និងកំណត់ត្រា',
    border: 'border-emerald-200 dark:border-emerald-900/70 hover:border-emerald-500',
    bg: 'bg-emerald-50/40 dark:bg-emerald-950/20',
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300',
    textAccent: 'text-emerald-800 dark:text-emerald-300',
    badge: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300',
    activeTab: 'bg-emerald-600 text-white shadow-xs',
  },
  exam_prep: {
    id: 'exam_prep',
    label: 'វិញ្ញាសាប្រឡង',
    shortLabel: 'វិញ្ញាសាប្រឡង',
    subtitle: 'វិញ្ញាសាប្រឡង ចម្លើយ & អត្រាកំណែ ប័ណ្ណសំណួរ គម្រោងលម្អិត ១១ ជួរឈរ និង PISA',
    border: 'border-amber-200 dark:border-amber-900/70 hover:border-amber-500',
    bg: 'bg-amber-50/40 dark:bg-amber-950/20',
    iconBg: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300',
    textAccent: 'text-amber-900 dark:text-amber-300',
    badge: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300',
    activeTab: 'bg-amber-500 text-slate-950 shadow-xs',
  },
  textbooks: {
    id: 'textbooks',
    label: 'ឯកសារគោល (សៀវភៅពុម្ព)',
    shortLabel: 'ឯកសារគោល',
    subtitle: 'សៀវភៅពុម្ពផ្លូវការ MoEYS ឯកសារស្រាវជ្រាវ NIE និងកម្រងដំណោះស្រាយលំហាត់ PDF',
    border: 'border-sky-200 dark:border-sky-900/70 hover:border-sky-500',
    bg: 'bg-sky-50/40 dark:bg-sky-950/20',
    iconBg: 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300',
    textAccent: 'text-sky-800 dark:text-sky-300',
    badge: 'bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300',
    activeTab: 'bg-sky-600 text-white shadow-xs',
  },
  curriculum: {
    id: 'curriculum',
    label: 'កម្មវិធីសិក្សា (តាមកម្រិតថ្នាក់)',
    shortLabel: 'កម្មវិធីសិក្សា',
    subtitle: 'បំណែងចែកកម្មវិធីសិក្សាប្រចាំឆ្នាំ ជំពូក និងមេរៀនផ្លូវការ MoEYS តាមមុខវិជ្ជា',
    border: 'border-indigo-200 dark:border-indigo-900/70 hover:border-indigo-500',
    bg: 'bg-indigo-50/40 dark:bg-indigo-950/20',
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300',
    textAccent: 'text-indigo-800 dark:text-indigo-300',
    badge: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300',
    activeTab: 'bg-indigo-600 text-white shadow-xs',
  },
};

const ACCENT_STYLES: Record<
  FolderAccent,
  { iconBg: string; borderActive: string; badge: string }
> = {
  emerald: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    borderActive: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35',
    badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300',
  },
  sky: {
    iconBg: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
    borderActive: 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35',
    badge: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300',
  },
  indigo: {
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
    borderActive: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/35',
    badge: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300',
  },
  amber: {
    iconBg: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
    borderActive: 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/35',
    badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300',
  },
  navy: {
    iconBg: 'bg-[#152552]/10 dark:bg-blue-950/60 text-[#152552] dark:text-blue-300',
    borderActive: 'border-[#152552] dark:border-amber-400 bg-slate-100/90 dark:bg-[#162244]',
    badge: 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200',
  },
  rose: {
    iconBg: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
    borderActive: 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/35',
    badge: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300',
  },
};

const GRADE_OPTIONS = [
  'គ្រប់កម្រិតថ្នាក់',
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
  'ថ្នាក់ទី៧ – ទី១២',
];

const SUBJECT_OPTIONS = [
  'គ្រប់មុខវិជ្ជា',
  'គណិតវិទ្យា',
  'រូបវិទ្យា',
  'គីមីវិទ្យា',
  'ជីវវិទ្យា',
  'ភាសាខ្មែរ / អំណាន',
  'ប្រវត្តិវិទ្យា',
  'ភូមិវិទ្យា',
  'វិទ្យាសាស្ត្រទូទៅ',
  'គរុកោសល្យស្តង់ដារ',
];

function khmerToAsciiDigits(str: string): string {
  const map: Record<string, string> = {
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
  return str.replace(/[០-៩]/g, (d) => map[d] || d);
}

function extractGradeNumber(raw?: string): number | null {
  if (!raw) return null;
  const ascii = khmerToAsciiDigits(raw);
  const m = ascii.match(/ទី\s*(\d{1,2})/);
  if (m) return parseInt(m[1], 10);
  return null;
}

function gradeMatchesTarget(
  rawGrade: string | undefined,
  selectedGrade: string,
  includeShared: boolean
): { matches: boolean; isExact: boolean } {
  if (selectedGrade === ALL_GRADES_KEY) {
    return { matches: true, isExact: true };
  }
  const targetNum = extractGradeNumber(selectedGrade);
  if (targetNum === null) {
    return { matches: true, isExact: true };
  }
  if (!rawGrade || !rawGrade.trim() || rawGrade.includes('គ្រប់កម្រិតថ្នាក់')) {
    return { matches: includeShared, isExact: false };
  }
  const ascii = khmerToAsciiDigits(rawGrade);
  // Check explicit range like "ទី7 – ទី12" or "ទី7-ទី11"
  const rangeMatch = ascii.match(/ទី\s*(\d{1,2})\s*[–—-]\s*(?:ទី\s*)?(\d{1,2})/);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1], 10);
    const end = parseInt(rangeMatch[2], 10);
    if (targetNum >= start && targetNum <= end) {
      return { matches: includeShared, isExact: false };
    }
    return { matches: false, isExact: false };
  }
  // Check explicit single grade mention
  const singleMatch = ascii.match(/ទី\s*(\d{1,2})/g);
  if (singleMatch && singleMatch.length > 0) {
    const nums = singleMatch.map((token) => parseInt(token.replace(/[^\d]/g, ''), 10));
    if (nums.includes(targetNum)) {
      return { matches: true, isExact: true };
    }
    return { matches: false, isExact: false };
  }
  // Primary catch-all label
  if (rawGrade.includes('បឋមសិក្សា') && targetNum >= 1 && targetNum <= 6) {
    return { matches: true, isExact: false };
  }
  return { matches: includeShared, isExact: false };
}

function isSyllabusFile(file: { title: string; fileName?: string }): boolean {
  const hay = `${file.title} ${file.fileName || ''}`.toLowerCase();
  return hay.includes('កម្មវិធីសិក្សា') || hay.includes('syllabus');
}

function isPisaResource(res: GradeResourceItem): boolean {
  return res.title.toUpperCase().includes('PISA') || res.id.includes('pisa');
}

function isCoreTextbookFile(file: WorkspaceFolderFile, folder: WorkspaceFolder): boolean {
  if (isSyllabusFile(file)) return false;
  if (
    folder.id === 'folder-lp-textbooks-curriculum' ||
    folder.id === 'folder-lp-grade10-math-docs'
  ) {
    return true;
  }
  if (folder.domain === 'lesson_plan') {
    const t = file.title;
    if (
      t.includes('សៀវភៅពុម្ព') ||
      t.includes('សៀវភៅសិក្សាគោល') ||
      t.includes('កិច្ចការស្រាវជ្រាវ') ||
      t.includes('សៀវភៅស្រាវជ្រាវ') ||
      t.includes('ដំណោះស្រាយលំហាត់') ||
      (file.fileType === 'pdf' && Boolean(file.isOfficial))
    ) {
      return true;
    }
  }
  return false;
}

function detectFileTypeFromName(fileName: string): WorkspaceFileType {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx'].includes(ext)) return 'doc';
  if (['ppt', 'pptx'].includes(ext)) return 'slide';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'sheet';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) return 'image';
  return 'doc';
}

function getFileTypeMeta(type: WorkspaceFileType): { label: string; colorClass: string } {
  switch (type) {
    case 'pdf':
      return {
        label: 'PDF',
        colorClass: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      };
    case 'doc':
      return {
        label: 'Word',
        colorClass: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      };
    case 'slide':
      return {
        label: 'Slide',
        colorClass: 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      };
    case 'sheet':
      return {
        label: 'Excel',
        colorClass: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      };
    case 'image':
      return {
        label: 'រូបភាព',
        colorClass: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      };
    case 'link':
      return {
        label: 'តំណភ្ជាប់',
        colorClass: 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
      };
    case 'note':
    default:
      return {
        label: 'កំណត់ត្រា',
        colorClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      };
  }
}

function renderFileTypeIcon(type: WorkspaceFileType) {
  switch (type) {
    case 'pdf':
      return <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
    case 'slide':
      return <Presentation className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    case 'sheet':
      return <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'image':
      return <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    case 'link':
      return <LinkIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />;
    case 'note':
      return <StickyNote className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
    case 'doc':
    default:
      return <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
  }
}

function getCurriculumSubjects(
  grade: string,
  stream: 'all' | 'science' | 'social'
): string[] {
  const baseGrade = grade === ALL_GRADES_KEY ? 'ថ្នាក់ទី១០' : grade;
  const rawSubjects = getSubjectsForGrade(baseGrade);
  const result: string[] = [];
  for (const sub of rawSubjects) {
    if (baseGrade === 'ថ្នាក់ទី១១' || baseGrade === 'ថ្នាក់ទី១២') {
      if (sub.includes('គណិតវិទ្យា')) {
        if (stream === 'science' && sub.includes('សង្គម')) continue;
        if (stream === 'social' && sub.includes('វិទ្យាសាស្ត្រ') && !sub.includes('សង្គម')) continue;
      }
    }
    if (!result.includes(sub)) result.push(sub);
  }
  return result.length > 0 ? result : Array.from(new Set(rawSubjects));
}

function countCurriculumLessonsForGrade(grade: string): number {
  if (grade === ALL_GRADES_KEY) {
    return ALL_SPECIFIC_GRADES.reduce((sum, g) => sum + countCurriculumLessonsForGrade(g.id), 0);
  }
  const subjects = getCurriculumSubjects(grade, 'all');
  return subjects.reduce(
    (sum, sub) => sum + getLessonsForGradeAndSubject(grade, sub).length,
    0
  );
}

function groupLessonsByChapter(
  lessons: CurriculumLesson[]
): { chapter: string; lessons: CurriculumLesson[] }[] {
  const map = new Map<string, CurriculumLesson[]>();
  for (const lesson of lessons) {
    const key = lesson.chapter?.trim() || 'មេរៀនទូទៅ';
    const existing = map.get(key);
    if (existing) {
      existing.push(lesson);
    } else {
      map.set(key, [lesson]);
    }
  }
  return Array.from(map.entries()).map(([chapter, items]) => ({
    chapter,
    lessons: items,
  }));
}

interface UnifiedTextbookItem {
  id: string;
  source: 'workspace' | 'moeys';
  title: string;
  fileType: WorkspaceFileType;
  fileName?: string;
  fileUrl?: string;
  fileSize?: string;
  grade: string;
  subject: string;
  publisher?: string;
  year?: string;
  pageCount?: number;
  notes?: string;
  isOfficial?: boolean;
  isExactGrade: boolean;
  chapters?: string[];
  workspaceFile?: WorkspaceFolderFile;
  workspaceFolder?: WorkspaceFolder;
}

function buildTextbookItemsForGrade(
  folders: WorkspaceFolder[],
  selectedGrade: string,
  includeShared: boolean
): UnifiedTextbookItem[] {
  const items: UnifiedTextbookItem[] = [];
  const seenUrls = new Set<string>();

  // 1. Real files stored inside workspace folders (official textbooks, NIE research, G10 PDFs, custom uploaded textbooks)
  for (const folder of folders) {
    for (const file of folder.files) {
      if (!isCoreTextbookFile(file, folder)) continue;
      const gMatch = gradeMatchesTarget(file.grade || folder.grade, selectedGrade, includeShared);
      if (!gMatch.matches) continue;
      if (file.fileUrl) seenUrls.add(file.fileUrl);
      items.push({
        id: `tb-wf-${file.id}`,
        source: 'workspace',
        title: file.title,
        fileType: file.fileType,
        fileName: file.fileName,
        fileUrl: file.fileUrl,
        fileSize: file.fileSize,
        grade: file.grade || folder.grade,
        subject: file.subject || folder.subject,
        notes: file.notes,
        isOfficial: file.isOfficial,
        isExactGrade: gMatch.isExact,
        workspaceFile: file,
        workspaceFolder: folder,
      });
    }
  }

  // 2. Official MoEYS catalog entries (deduplicated by fileUrl)
  for (const res of MOEYS_GRADE_RESOURCES) {
    if (res.type === 'sample_plan') continue;
    if (isPisaResource(res)) continue;
    if (isSyllabusFile({ title: res.title, fileName: res.fileName })) continue;
    if (res.fileUrl && seenUrls.has(res.fileUrl)) continue;
    const gMatch = gradeMatchesTarget(res.grade, selectedGrade, includeShared);
    if (!gMatch.matches) continue;
    if (res.fileUrl) seenUrls.add(res.fileUrl);
    items.push({
      id: `tb-moeys-${res.id}`,
      source: 'moeys',
      title: res.title,
      fileType: res.fileType,
      fileName: res.fileName,
      fileUrl: res.fileUrl,
      fileSize: res.fileSize,
      grade: res.grade,
      subject: res.subject,
      publisher: res.publisher,
      year: res.year,
      pageCount: res.pageCount,
      notes: res.description,
      isOfficial: true,
      isExactGrade: gMatch.isExact,
      chapters: res.sampleContent?.chapters,
    });
  }

  // Exact grade first, then PDFs with real local fileUrl first
  items.sort((a, b) => {
    if (a.isExactGrade !== b.isExactGrade) return a.isExactGrade ? -1 : 1;
    const aHasUrl = Boolean(a.fileUrl || a.workspaceFile?.hasIndexedDbFile);
    const bHasUrl = Boolean(b.fileUrl || b.workspaceFile?.hasIndexedDbFile);
    if (aHasUrl !== bHasUrl) return aHasUrl ? -1 : 1;
    return 0;
  });

  return items;
}

function buildSyllabusFilesForGrade(
  folders: WorkspaceFolder[],
  selectedGrade: string,
  includeShared: boolean
): UnifiedTextbookItem[] {
  const items: UnifiedTextbookItem[] = [];
  const seenUrls = new Set<string>();

  for (const folder of folders) {
    for (const file of folder.files) {
      if (!isSyllabusFile(file)) continue;
      const gMatch = gradeMatchesTarget(file.grade || folder.grade, selectedGrade, includeShared);
      if (!gMatch.matches) continue;
      if (file.fileUrl) seenUrls.add(file.fileUrl);
      items.push({
        id: `syl-wf-${file.id}`,
        source: 'workspace',
        title: file.title,
        fileType: file.fileType,
        fileName: file.fileName,
        fileUrl: file.fileUrl,
        fileSize: file.fileSize,
        grade: file.grade || folder.grade,
        subject: file.subject || folder.subject,
        notes: file.notes,
        isOfficial: file.isOfficial,
        isExactGrade: gMatch.isExact,
        workspaceFile: file,
        workspaceFolder: folder,
      });
    }
  }

  for (const res of MOEYS_GRADE_RESOURCES) {
    if (!isSyllabusFile({ title: res.title, fileName: res.fileName })) continue;
    if (res.fileUrl && seenUrls.has(res.fileUrl)) continue;
    const gMatch = gradeMatchesTarget(res.grade, selectedGrade, includeShared);
    if (!gMatch.matches) continue;
    items.push({
      id: `syl-moeys-${res.id}`,
      source: 'moeys',
      title: res.title,
      fileType: res.fileType,
      fileName: res.fileName,
      fileUrl: res.fileUrl,
      fileSize: res.fileSize,
      grade: res.grade,
      subject: res.subject,
      publisher: res.publisher,
      year: res.year,
      pageCount: res.pageCount,
      notes: res.description,
      isOfficial: true,
      isExactGrade: gMatch.isExact,
      chapters: res.sampleContent?.chapters,
    });
  }

  return items;
}

export default function WorkspaceFoldersView({
  initialFolderId,
  onOpenLessonEditor,
  onOpenExamStudio,
  onOpenExamFile,
  onOpenSavedLessonPlan,
  onApplyLesson,
  onNotify,
}: WorkspaceFoldersViewProps) {
  const [folders, setFolders] = useState<WorkspaceFolder[]>(() => loadWorkspaceFolders());

  // Determine initial step: jump directly to content if Exam Studio or Save modal passed initialFolderId,
  // otherwise ALWAYS start at Step 1 (Select Grade Level first).
  const [initialJump] = useState<{
    step: ExplorerStep;
    grade: string | null;
    category: WorkspaceCategory | null;
    folderId: string;
  }>(() => {
    const loaded = loadWorkspaceFolders();
    if (initialFolderId) {
      const target = loaded.find((f) => f.id === initialFolderId);
      if (target) {
        const matchedGrade = ALL_SPECIFIC_GRADES.find(
          (g) => gradeMatchesTarget(target.grade, g.id, false).isExact
        );
        return {
          step: 'content',
          grade: matchedGrade ? matchedGrade.id : ALL_GRADES_KEY,
          category: target.domain === 'exam_prep' ? 'exam_prep' : 'lesson_plan',
          folderId: target.id,
        };
      }
    }
    return {
      step: 'grade',
      grade: null,
      category: null,
      folderId: loaded[0]?.id || DEFAULT_WORKSPACE_FOLDERS[0].id,
    };
  });

  const [step, setStep] = useState<ExplorerStep>(initialJump.step);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(initialJump.grade);
  const [selectedCategory, setSelectedCategory] = useState<WorkspaceCategory | null>(
    initialJump.category
  );
  const [activeFolderId, setActiveFolderId] = useState<string>(initialJump.folderId);
  const [includeShared, setIncludeShared] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Textbook & Curriculum local UI state
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [curriculumStream, setCurriculumStream] = useState<'all' | 'science' | 'social'>('all');
  const [curriculumSubject, setCurriculumSubject] = useState<string>('');
  const [curriculumGradeOverride, setCurriculumGradeOverride] = useState<string>('ថ្នាក់ទី១០');
  const [expandedTextbookIds, setExpandedTextbookIds] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  // Create Folder Modal State
  const [showCreateFolderModal, setShowCreateFolderModal] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>('');
  const [newFolderDomain, setNewFolderDomain] = useState<FolderDomain>('lesson_plan');
  const [newFolderGrade, setNewFolderGrade] = useState<string>('គ្រប់កម្រិតថ្នាក់');
  const [newFolderSubject, setNewFolderSubject] = useState<string>('គណិតវិទ្យា');
  const [newFolderAccent, setNewFolderAccent] = useState<FolderAccent>('amber');
  const [newFolderDesc, setNewFolderDesc] = useState<string>('');

  // Rename / Delete Folder Inline State
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);

  // Add File Modal State
  const [showAddFileModal, setShowAddFileModal] = useState<boolean>(false);
  const [addFileTargetFolderId, setAddFileTargetFolderId] = useState<string | null>(null);
  const [addFileMode, setAddFileMode] = useState<'upload' | 'link' | 'note'>('upload');
  const [newFileTitle, setNewFileTitle] = useState<string>('');
  const [newFileGrade, setNewFileGrade] = useState<string>('គ្រប់កម្រិតថ្នាក់');
  const [newFileSubject, setNewFileSubject] = useState<string>('គណិតវិទ្យា');
  const [newFileUrl, setNewFileUrl] = useState<string>('');
  const [newFileNotes, setNewFileNotes] = useState<string>('');
  const [pendingUpload, setPendingUpload] = useState<{
    name: string;
    size: string;
    type: WorkspaceFileType;
    dataUrl: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview Modal State
  const [previewFile, setPreviewFile] = useState<WorkspaceFolderFile | null>(null);
  const [previewBinaryUrl, setPreviewBinaryUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  // Move / Delete File inline controls
  const [movingFileId, setMovingFileId] = useState<string | null>(null);
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<string | null>(null);

  const persistFolders = (next: WorkspaceFolder[]) => {
    setFolders(next);
    saveWorkspaceFolders(next);
  };

  // Summary counts for top banner
  const totalFilesCount = useMemo(
    () => folders.reduce((sum, f) => sum + f.files.length, 0),
    [folders]
  );
  const lessonFilesCount = useMemo(
    () =>
      folders
        .filter((f) => f.domain === 'lesson_plan')
        .reduce((sum, f) => sum + f.files.length, 0),
    [folders]
  );
  const examFilesCount = useMemo(
    () =>
      folders
        .filter((f) => f.domain === 'exam_prep')
        .reduce((sum, f) => sum + f.files.length, 0),
    [folders]
  );

  // Per-grade counts helper for Step 1 cards & Step 2 category cards
  const getCountsForGrade = (gradeId: string) => {
    let lessonCount = 0;
    let examCount = 0;
    for (const folder of folders) {
      for (const file of folder.files) {
        const gMatch = gradeMatchesTarget(file.grade || folder.grade, gradeId, false);
        const gShared = gradeMatchesTarget(file.grade || folder.grade, gradeId, true);
        if (folder.domain === 'lesson_plan') {
          if (gMatch.matches && !isCoreTextbookFile(file, folder) && !isSyllabusFile(file)) {
            lessonCount++;
          } else if (gradeId === ALL_GRADES_KEY && !isCoreTextbookFile(file, folder) && !isSyllabusFile(file)) {
            lessonCount++;
          }
        } else if (folder.domain === 'exam_prep') {
          if (gShared.matches) examCount++;
        }
      }
    }
    const textbooks = buildTextbookItemsForGrade(folders, gradeId, gradeId === ALL_GRADES_KEY);
    const curriculumLessons = countCurriculumLessonsForGrade(gradeId);
    const exactExamCount = folders
      .filter((f) => f.domain === 'exam_prep')
      .reduce(
        (sum, f) =>
          sum +
          f.files.filter((file) => gradeMatchesTarget(file.grade || f.grade, gradeId, true).matches)
            .length,
        0
      );
    return {
      lessonCount:
        gradeId === ALL_GRADES_KEY
          ? lessonFilesCount
          : Math.max(lessonCount, 0),
      examCount: gradeId === ALL_GRADES_KEY ? examFilesCount : exactExamCount,
      textbooksCount: textbooks.length,
      curriculumLessonsCount: curriculumLessons,
    };
  };

  // Current selected grade counts (for Step 2 cards)
  const selectedGradeCounts = useMemo(() => {
    if (!selectedGrade) {
      return { lessonCount: 0, examCount: 0, textbooksCount: 0, curriculumLessonsCount: 0 };
    }
    const lpFolders = folders.filter((f) => f.domain === 'lesson_plan');
    const exFolders = folders.filter((f) => f.domain === 'exam_prep');
    const lessonCount = lpFolders.reduce(
      (sum, f) =>
        sum +
        f.files.filter((file) =>
          gradeMatchesTarget(file.grade || f.grade, selectedGrade, includeShared).matches
        ).length,
      0
    );
    const examCount = exFolders.reduce(
      (sum, f) =>
        sum +
        f.files.filter((file) =>
          gradeMatchesTarget(file.grade || f.grade, selectedGrade, includeShared).matches
        ).length,
      0
    );
    const textbooksCount = buildTextbookItemsForGrade(
      folders,
      selectedGrade,
      includeShared
    ).length;
    const curriculumLessonsCount = countCurriculumLessonsForGrade(selectedGrade);
    return { lessonCount, examCount, textbooksCount, curriculumLessonsCount };
  }, [folders, selectedGrade, includeShared]);

  // Navigation Handlers
  const handleSelectGrade = (gradeId: string) => {
    setSelectedGrade(gradeId);
    setSelectedCategory(null);
    setSearchQuery('');
    setSubjectFilter('all');
    setCurriculumStream('all');
    setCurriculumSubject('');
    if (gradeId !== ALL_GRADES_KEY) {
      setCurriculumGradeOverride(gradeId);
    }
    setStep('category');
  };

  const handleSelectCategory = (cat: WorkspaceCategory) => {
    setSelectedCategory(cat);
    setSearchQuery('');
    setSubjectFilter('all');
    if (cat === 'lesson_plan' || cat === 'exam_prep') {
      const domainFolders = folders.filter((f) => f.domain === cat);
      const exactFolder =
        selectedGrade && selectedGrade !== ALL_GRADES_KEY
          ? domainFolders.find((f) =>
              gradeMatchesTarget(f.grade, selectedGrade, false).isExact
            )
          : undefined;
      const folderWithMatchingFiles =
        selectedGrade && selectedGrade !== ALL_GRADES_KEY
          ? domainFolders.find((f) =>
              f.files.some((file) =>
                gradeMatchesTarget(file.grade || f.grade, selectedGrade, false).isExact
              )
            )
          : undefined;
      const picked = exactFolder || folderWithMatchingFiles || domainFolders[0];
      if (picked) setActiveFolderId(picked.id);
    }
    if (cat === 'curriculum') {
      const curGrade =
        selectedGrade && selectedGrade !== ALL_GRADES_KEY
          ? selectedGrade
          : curriculumGradeOverride;
      const subs = getCurriculumSubjects(curGrade, 'all');
      setCurriculumSubject(subs[0] || '');
      setExpandedChapters({});
    }
    setStep('content');
  };

  const handleGoBack = () => {
    if (step === 'content') {
      setSearchQuery('');
      setStep('category');
    } else if (step === 'category') {
      setSelectedCategory(null);
      setStep('grade');
    }
  };

  // Filtered folders for Step 3 (lesson_plan & exam_prep)
  const categoryDomain: FolderDomain | null =
    selectedCategory === 'lesson_plan' || selectedCategory === 'exam_prep'
      ? selectedCategory
      : null;

  const domainFolders = useMemo(() => {
    if (!categoryDomain) return [];
    return folders.filter((f) => {
      if (f.domain !== categoryDomain) return false;
      if (
        categoryDomain === 'lesson_plan' &&
        selectedGrade &&
        selectedGrade !== ALL_GRADES_KEY &&
        f.id.startsWith('folder-lp-grade-')
      ) {
        return gradeMatchesTarget(f.grade, selectedGrade, false).isExact;
      }
      return true;
    });
  }, [folders, categoryDomain, selectedGrade]);

  const activeFolder = useMemo(() => {
    if (domainFolders.length === 0) return folders[0];
    return domainFolders.find((f) => f.id === activeFolderId) || domainFolders[0];
  }, [domainFolders, activeFolderId, folders]);

  // Helper to get matching files inside a folder for the selected grade
  const getFolderMatchingFiles = (folder: WorkspaceFolder) => {
    if (!selectedGrade || selectedGrade === ALL_GRADES_KEY) {
      return folder.files.map((file) => ({ file, isExact: true }));
    }
    const matched: { file: WorkspaceFolderFile; isExact: boolean }[] = [];
    for (const file of folder.files) {
      const m = gradeMatchesTarget(file.grade || folder.grade, selectedGrade, includeShared);
      if (m.matches) matched.push({ file, isExact: m.isExact });
    }
    matched.sort((a, b) => (a.isExact === b.isExact ? 0 : a.isExact ? -1 : 1));
    return matched;
  };

  const visibleFolderFiles = useMemo(() => {
    if (!categoryDomain || !selectedGrade) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      if (!activeFolder) return [];
      const list =
        selectedGrade === ALL_GRADES_KEY
          ? activeFolder.files.map((file) => ({ file, folder: activeFolder, isExact: true }))
          : activeFolder.files
              .map((file) => {
                const m = gradeMatchesTarget(
                  file.grade || activeFolder.grade,
                  selectedGrade,
                  includeShared
                );
                return m.matches ? { file, folder: activeFolder, isExact: m.isExact } : null;
              })
              .filter(
                (item): item is { file: WorkspaceFolderFile; folder: WorkspaceFolder; isExact: boolean } =>
                  item !== null
              );
      list.sort((a, b) => (a.isExact === b.isExact ? 0 : a.isExact ? -1 : 1));
      return list;
    }

    const results: { file: WorkspaceFolderFile; folder: WorkspaceFolder; isExact: boolean }[] = [];
    for (const f of domainFolders) {
      for (const file of f.files) {
        const m = gradeMatchesTarget(file.grade || f.grade, selectedGrade, includeShared);
        if (!m.matches) continue;
        if (
          file.title.toLowerCase().includes(q) ||
          (file.fileName && file.fileName.toLowerCase().includes(q)) ||
          (file.notes && file.notes.toLowerCase().includes(q)) ||
          (file.grade && file.grade.toLowerCase().includes(q)) ||
          (file.subject && file.subject.toLowerCase().includes(q)) ||
          f.name.toLowerCase().includes(q)
        ) {
          results.push({ file, folder: f, isExact: m.isExact });
        }
      }
    }
    results.sort((a, b) => (a.isExact === b.isExact ? 0 : a.isExact ? -1 : 1));
    return results;
  }, [activeFolder, categoryDomain, domainFolders, includeShared, searchQuery, selectedGrade]);

  // Textbooks view data
  const textbookItems = useMemo(() => {
    if (!selectedGrade || selectedCategory !== 'textbooks') return [];
    const list = buildTextbookItemsForGrade(folders, selectedGrade, includeShared);
    const q = searchQuery.trim().toLowerCase();
    return list.filter((item) => {
      if (subjectFilter !== 'all' && !item.subject.includes(subjectFilter)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.grade.toLowerCase().includes(q) ||
        (item.notes && item.notes.toLowerCase().includes(q)) ||
        (item.publisher && item.publisher.toLowerCase().includes(q))
      );
    });
  }, [folders, includeShared, searchQuery, selectedCategory, selectedGrade, subjectFilter]);

  const textbookSubjects = useMemo(() => {
    if (!selectedGrade || selectedCategory !== 'textbooks') return [];
    const base = buildTextbookItemsForGrade(folders, selectedGrade, includeShared);
    const set = new Set<string>();
    for (const item of base) {
      if (item.subject && !item.subject.includes('គ្រប់')) {
        set.add(item.subject.split(/[&·,]/)[0].trim());
      }
    }
    return Array.from(set);
  }, [folders, includeShared, selectedCategory, selectedGrade]);

  // Curriculum view data
  const effectiveCurriculumGrade =
    selectedGrade && selectedGrade !== ALL_GRADES_KEY
      ? selectedGrade
      : curriculumGradeOverride;

  const syllabusFiles = useMemo(() => {
    if (selectedCategory !== 'curriculum' || !selectedGrade) return [];
    return buildSyllabusFilesForGrade(folders, effectiveCurriculumGrade, includeShared);
  }, [effectiveCurriculumGrade, folders, includeShared, selectedCategory, selectedGrade]);

  const availableCurriculumSubjects = useMemo(
    () => getCurriculumSubjects(effectiveCurriculumGrade, curriculumStream),
    [effectiveCurriculumGrade, curriculumStream]
  );

  const activeCurriculumSubject = availableCurriculumSubjects.includes(curriculumSubject)
    ? curriculumSubject
    : availableCurriculumSubjects[0] || '';

  const activeCurriculumLessons = useMemo(() => {
    if (!activeCurriculumSubject) return [];
    const raw = getLessonsForGradeAndSubject(effectiveCurriculumGrade, activeCurriculumSubject);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (lesson) =>
        lesson.lessonTitle.toLowerCase().includes(q) ||
        (lesson.chapter && lesson.chapter.toLowerCase().includes(q)) ||
        (lesson.subTopic && lesson.subTopic.toLowerCase().includes(q)) ||
        (lesson.keyConcepts && lesson.keyConcepts.some((k) => k.toLowerCase().includes(q)))
    );
  }, [activeCurriculumSubject, effectiveCurriculumGrade, searchQuery]);

  const curriculumChapters = useMemo(
    () => groupLessonsByChapter(activeCurriculumLessons),
    [activeCurriculumLessons]
  );

  const gradeHasStreams =
    effectiveCurriculumGrade === 'ថ្នាក់ទី១១' || effectiveCurriculumGrade === 'ថ្នាក់ទី១២';

  // CRUD Handlers
  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const created: WorkspaceFolder = {
      id: `folder-custom-${Date.now()}`,
      name: newFolderName.trim(),
      domain: newFolderDomain,
      description:
        newFolderDesc.trim() ||
        (newFolderDomain === 'lesson_plan'
          ? 'ថតឯកសារជំនួយសម្រាប់រៀបចំកិច្ចតែងការបង្រៀន'
          : 'ថតឯកសារជំនួយសម្រាប់រៀបចំវិញ្ញាសាប្រឡង'),
      grade: newFolderGrade,
      subject: newFolderSubject,
      accent: newFolderAccent,
      isDefault: false,
      createdAt: new Date().toISOString().slice(0, 10),
      files: [],
    };
    const next = [...folders, created];
    persistFolders(next);
    setActiveFolderId(created.id);
    setSelectedCategory(created.domain);
    setStep('content');
    setShowCreateFolderModal(false);
    setNewFolderName('');
    setNewFolderDesc('');
    onNotify?.('success', `បានបង្កើត Folder ថ្មី «${created.name}» រួចរាល់!`);
  };

  const handleSaveRename = (folderId: string) => {
    if (!renameValue.trim()) {
      setRenamingFolderId(null);
      return;
    }
    const next = folders.map((f) =>
      f.id === folderId ? { ...f, name: renameValue.trim() } : f
    );
    persistFolders(next);
    setRenamingFolderId(null);
    onNotify?.('success', 'បានកែឈ្មោះ Folder រួចរាល់!');
  };

  const handleDeleteFolder = async (folder: WorkspaceFolder) => {
    for (const file of folder.files) {
      if (file.hasIndexedDbFile) {
        await deleteWorkspaceFileBinary(file.id);
      }
    }
    const next = folders.filter((f) => f.id !== folder.id);
    persistFolders(next);
    const remainingSameDomain = next.filter((f) => f.domain === folder.domain);
    if (activeFolderId === folder.id) {
      setActiveFolderId(remainingSameDomain[0]?.id || next[0]?.id || '');
    }
    setConfirmDeleteFolderId(null);
    onNotify?.('info', `បានលុប Folder «${folder.name}» រួចរាល់`);
  };

  const processFile = (file: File) => {
    const sizeMB = file.size / (1024 * 1024);
    const sizeStr =
      sizeMB >= 1 ? `${sizeMB.toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const detectedType = detectFileTypeFromName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPendingUpload({
        name: file.name,
        size: sizeStr,
        type: detectedType,
        dataUrl,
      });
      if (!newFileTitle.trim()) {
        setNewFileTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
      }
    };
    reader.readAsDataURL(file);
  };

  const openAddFileModalForFolder = (targetFolderId: string, presetGrade?: string, presetSubject?: string) => {
    setAddFileTargetFolderId(targetFolderId);
    const targetFolder = folders.find((f) => f.id === targetFolderId);
    setNewFileGrade(
      presetGrade ||
        (selectedGrade && selectedGrade !== ALL_GRADES_KEY
          ? selectedGrade
          : targetFolder?.grade || 'គ្រប់កម្រិតថ្នាក់')
    );
    setNewFileSubject(presetSubject || targetFolder?.subject || 'គណិតវិទ្យា');
    setPendingUpload(null);
    setNewFileTitle('');
    setNewFileUrl('');
    setNewFileNotes('');
    setAddFileMode('upload');
    setShowAddFileModal(true);
  };

  const handleSaveNewFile = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetFolder =
      folders.find((f) => f.id === addFileTargetFolderId) || activeFolder;
    if (!targetFolder || !newFileTitle.trim()) return;

    const newId = `wf-file-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let fileType: WorkspaceFileType = 'note';
    let fileName: string | undefined;
    let fileSize: string | undefined = 'កំណត់ត្រា';
    let fileUrl: string | undefined;
    let hasIndexedDbFile = false;

    if (addFileMode === 'upload' && pendingUpload) {
      fileType = pendingUpload.type;
      fileName = pendingUpload.name;
      fileSize = pendingUpload.size;
      const saved = await saveWorkspaceFileBinary(newId, pendingUpload.dataUrl, pendingUpload.name);
      hasIndexedDbFile = saved;
    } else if (addFileMode === 'link') {
      fileType = 'link';
      fileUrl = newFileUrl.trim();
      fileSize = 'តំណភ្ជាប់អនឡាញ';
    }

    const newItem: WorkspaceFolderFile = {
      id: newId,
      title: newFileTitle.trim(),
      fileType,
      fileName,
      fileSize,
      fileUrl,
      hasIndexedDbFile,
      grade: newFileGrade,
      subject: newFileSubject,
      notes: newFileNotes.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const next = folders.map((f) =>
      f.id === targetFolder.id ? { ...f, files: [newItem, ...f.files] } : f
    );
    persistFolders(next);
    setShowAddFileModal(false);
    setNewFileTitle('');
    setNewFileUrl('');
    setNewFileNotes('');
    setPendingUpload(null);
    onNotify?.(
      'success',
      `បានបញ្ចូលឯកសារ «${newItem.title}» ទៅក្នុង Folder «${targetFolder.name}» រួចរាល់!`
    );
  };

  const handleDeleteFile = async (folderId: string, file: WorkspaceFolderFile) => {
    if (file.hasIndexedDbFile) {
      await deleteWorkspaceFileBinary(file.id);
    }
    if (file.hasSavedLessonPlan) {
      await deleteSavedLessonPlanData(file.id);
    }
    const next = folders.map((f) =>
      f.id === folderId ? { ...f, files: f.files.filter((item) => item.id !== file.id) } : f
    );
    persistFolders(next);
    setConfirmDeleteFileId(null);
    if (previewFile?.id === file.id) {
      setPreviewFile(null);
      setPreviewBinaryUrl(null);
    }
    onNotify?.('info', `បានដកឯកសារ «${file.title}» ចេញពី Folder`);
  };

  const handleOpenSavedPlanInEditor = async (file: WorkspaceFolderFile) => {
    if (!onOpenSavedLessonPlan) return;
    const saved = await loadSavedLessonPlanData(file.id);
    if (saved) {
      setPreviewFile(null);
      setPreviewBinaryUrl(null);
      onOpenSavedLessonPlan(saved);
    } else {
      onNotify?.('error', 'មិនអាចផ្ទុកទិន្នន័យកិច្ចតែងការនេះបានទេ សូមសាកល្បងទាញយក .docx ជំនួស');
    }
  };

  const handleMoveFile = (fromFolderId: string, toFolderId: string, file: WorkspaceFolderFile) => {
    if (fromFolderId === toFolderId) {
      setMovingFileId(null);
      return;
    }
    const targetFolder = folders.find((f) => f.id === toFolderId);
    const next = folders.map((f) => {
      if (f.id === fromFolderId) {
        return { ...f, files: f.files.filter((it) => it.id !== file.id) };
      }
      if (f.id === toFolderId) {
        return { ...f, files: [file, ...f.files] };
      }
      return f;
    });
    persistFolders(next);
    setMovingFileId(null);
    onNotify?.(
      'success',
      `បានផ្លាស់ទី «${file.title}» ទៅ Folder «${targetFolder?.name || ''}» រួចរាល់!`
    );
  };

  const handleOpenPreview = async (file: WorkspaceFolderFile) => {
    if (file.examPackageId && file.examDocTab && onOpenExamFile) {
      onOpenExamFile(file.examPackageId, file.examDocTab);
      return;
    }
    setPreviewFile(file);
    setPreviewBinaryUrl(null);
    if (file.fileUrl && file.fileUrl.startsWith('/')) {
      setPreviewBinaryUrl(file.fileUrl);
      setIsLoadingPreview(false);
    } else if (file.hasIndexedDbFile) {
      setIsLoadingPreview(true);
      const data = await loadWorkspaceFileBinary(file.id);
      setPreviewBinaryUrl(data);
      setIsLoadingPreview(false);
    } else {
      setIsLoadingPreview(false);
    }
  };

  const handleOpenUnifiedPreview = async (item: UnifiedTextbookItem) => {
    if (item.workspaceFile) {
      await handleOpenPreview(item.workspaceFile);
      return;
    }
    const virtualFile: WorkspaceFolderFile = {
      id: item.id,
      title: item.title,
      fileType: item.fileType,
      fileName: item.fileName,
      fileSize: item.fileSize,
      fileUrl: item.fileUrl,
      grade: item.grade,
      subject: item.subject,
      notes: [
        item.publisher ? `អ្នកបោះពុម្ព៖ ${item.publisher}` : '',
        item.year ? `ឆ្នាំបោះពុម្ព៖ ${item.year}` : '',
        item.pageCount ? `ចំនួនទំព័រ៖ ${toKhmerDigits(item.pageCount)} ទំព័រ` : '',
        item.notes || '',
        item.chapters && item.chapters.length > 0
          ? `\nមាតិកាមេរៀន៖\n${item.chapters.map((c) => `• ${c}`).join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
      createdAt: item.year || '',
      isOfficial: item.isOfficial,
    };
    await handleOpenPreview(virtualFile);
  };

  const handleDownloadFile = async (file: WorkspaceFolderFile) => {
    let href: string | null = null;
    if (file.fileUrl && file.fileUrl.startsWith('/')) {
      href = file.fileUrl;
    } else if (file.hasIndexedDbFile) {
      href = await loadWorkspaceFileBinary(file.id);
    }
    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.download = file.fileName || `${file.title}.${file.fileType === 'pdf' ? 'pdf' : 'bin'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onNotify?.('success', `កំពុងទាញយក «${file.title}»...`);
      return;
    }
    const textContent = `${file.title}\nកម្រិតថ្នាក់៖ ${file.grade || '-'}\nមុខវិជ្ជា៖ ${file.subject || '-'}\n${file.fileUrl ? `តំណភ្ជាប់៖ ${file.fileUrl}\n` : ''}\n${file.notes || ''}`;
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file.title}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify?.('success', `បានទាញយកឯកសារកំណត់ត្រា «${file.title}»`);
  };

  const handleDownloadUnified = async (item: UnifiedTextbookItem) => {
    if (item.workspaceFile) {
      await handleDownloadFile(item.workspaceFile);
      return;
    }
    const virtualFile: WorkspaceFolderFile = {
      id: item.id,
      title: item.title,
      fileType: item.fileType,
      fileName: item.fileName,
      fileSize: item.fileSize,
      fileUrl: item.fileUrl,
      grade: item.grade,
      subject: item.subject,
      notes: item.notes,
      createdAt: item.year || '',
    };
    await handleDownloadFile(virtualFile);
  };

  const renderFolderRow = (folder: WorkspaceFolder) => {
    const isActive = activeFolder?.id === folder.id && !searchQuery.trim();
    const accent = ACCENT_STYLES[folder.accent] || ACCENT_STYLES.sky;
    const isRenaming = renamingFolderId === folder.id;
    const isConfirmingDel = confirmDeleteFolderId === folder.id;
    const matchedCount = getFolderMatchingFiles(folder).length;

    return (
      <div
        key={folder.id}
        onClick={() => {
          setActiveFolderId(folder.id);
          setSearchQuery('');
          setConfirmDeleteFolderId(null);
        }}
        className={`p-3 rounded-xl border transition cursor-pointer ${
          isActive
            ? `${accent.borderActive} shadow-2xs`
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-400/70'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg}`}
          >
            {isActive ? <FolderOpen className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            {isRenaming ? (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveRename(folder.id);
                    if (e.key === 'Escape') setRenamingFolderId(null);
                  }}
                  autoFocus
                  className="w-full px-2 py-1 text-xs font-bold rounded-md border border-amber-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSaveRename(folder.id)}
                  className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"
                  aria-label="រក្សាទុកឈ្មោះ"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                  {folder.name}
                </h4>
                <span
                  title={`មាន ${toKhmerDigits(matchedCount)} ឯកសារត្រូវនឹងកម្រិតថ្នាក់នេះ (សរុប ${toKhmerDigits(folder.files.length)})`}
                  className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums shrink-0 ${accent.badge}`}
                >
                  {toKhmerDigits(matchedCount)}
                </span>
              </div>
            )}

            <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
              <span className="truncate">
                {folder.grade} • {folder.subject}
              </span>
              {!isRenaming && (
                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingFolderId(folder.id);
                      setRenameValue(folder.name);
                    }}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-pointer"
                    title="ប្តូរឈ្មោះ Folder"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  {!folder.isDefault &&
                    (isConfirmingDel ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        បញ្ជាក់លុប
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFolderId(folder.id)}
                        className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="លុប Folder"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderGradeCard = (g: GradeCardDef, compact = false) => {
    const counts = getCountsForGrade(g.id);
    const IconComp = g.level === 'upper' ? GraduationCap : g.level === 'lower' ? School : BookOpen;
    const toneClass =
      g.level === 'upper'
        ? 'border-indigo-200 dark:border-indigo-900/70 hover:border-amber-400 bg-white dark:bg-slate-900'
        : g.level === 'lower'
        ? 'border-sky-200 dark:border-sky-900/70 hover:border-amber-400 bg-white dark:bg-slate-900'
        : 'border-slate-200 dark:border-slate-800 hover:border-amber-400 bg-white dark:bg-slate-900';
    const iconTone =
      g.level === 'upper'
        ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
        : g.level === 'lower'
        ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
        : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300';

    if (compact) {
      return (
        <button
          key={g.id}
          type="button"
          onClick={() => handleSelectGrade(g.id)}
          className={`group p-3 rounded-xl border text-left transition shadow-2xs hover:shadow-sm cursor-pointer flex items-center justify-between gap-2 ${toneClass}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
              <IconComp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#152552] dark:group-hover:text-amber-300">
                {g.label}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                {toKhmerDigits(counts.curriculumLessonsCount)} មេរៀន
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-500 shrink-0" />
        </button>
      );
    }

    return (
      <button
        key={g.id}
        type="button"
        onClick={() => handleSelectGrade(g.id)}
        className={`group p-4 sm:p-5 rounded-2xl border text-left transition shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between gap-3 ${toneClass}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}
            >
              <IconComp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 group-hover:text-[#152552] dark:group-hover:text-amber-300">
                {g.label}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{g.subtitle}</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-bold">
          <div className="px-2 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 flex items-center justify-between gap-1">
            <span className="truncate">ឯកសារគោល</span>
            <span className="tabular-nums">{toKhmerDigits(counts.textbooksCount)}</span>
          </div>
          <div className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 flex items-center justify-between gap-1">
            <span className="truncate">កម្មវិធីសិក្សា</span>
            <span className="tabular-nums">{toKhmerDigits(counts.curriculumLessonsCount)}</span>
          </div>
          <div className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-1">
            <span className="truncate">កិច្ចតែងការ</span>
            <span className="tabular-nums">{toKhmerDigits(counts.lessonCount)}</span>
          </div>
          <div className="px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 flex items-center justify-between gap-1">
            <span className="truncate">វិញ្ញាសាប្រឡង</span>
            <span className="tabular-nums">{toKhmerDigits(counts.examCount)}</span>
          </div>
        </div>
      </button>
    );
  };

  const activeCategoryMeta = selectedCategory ? CATEGORY_META[selectedCategory] : null;
  const targetFolderForAdd =
    folders.find((f) => f.id === addFileTargetFolderId) || activeFolder;

  return (
    <div className="space-y-5">
      {/* Top Header Banner — Khmer Royal Navy & Gold */}
      <div className="rounded-2xl bg-gradient-to-r from-[#101c3d] via-[#152552] to-[#1a2b5e] text-white border border-amber-500/30 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-moul text-sm sm:text-base text-amber-200 leading-relaxed flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-amber-400 shrink-0" />
              <span>ឃ្លាំងឯកសារបង្រៀន សៀវភៅពុម្ព វិញ្ញាសា &amp; កម្មវិធីសិក្សា</span>
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              ជ្រើសរើសកម្រិតថ្នាក់ជាមុនសិន បន្ទាប់មកជ្រើសរើស កិច្ចតែងការ, វិញ្ញាសាប្រឡង, ឯកសារគោល (សៀវភៅពុម្ព) ឬកម្មវិធីសិក្សាតាមកម្រិតថ្នាក់
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNewFolderDomain(selectedCategory === 'exam_prep' ? 'exam_prep' : 'lesson_plan');
                setNewFolderGrade(selectedGrade || 'គ្រប់កម្រិតថ្នាក់');
                setShowCreateFolderModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer shadow-xs"
            >
              <FolderPlus className="w-4 h-4" />
              <span>+ បង្កើត Folder ថ្មី</span>
            </button>

            {onOpenLessonEditor && (
              <button
                type="button"
                onClick={onOpenLessonEditor}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                <span>ទៅសរសេរកិច្ចតែងការ</span>
              </button>
            )}

            {onOpenExamStudio && (
              <button
                type="button"
                onClick={onOpenExamStudio}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition cursor-pointer"
              >
                <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
                <span>ទៅធ្វើវិញ្ញាសាប្រឡង</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
          <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2">
            <div className="text-[11px] text-slate-300">Folder &amp; ឯកសារសរុប</div>
            <div className="text-sm sm:text-base font-bold text-amber-200 tabular-nums">
              {toKhmerDigits(folders.length)} Folder ({toKhmerDigits(totalFilesCount)})
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 px-3 py-2">
            <div className="text-[11px] text-emerald-200">កិច្ចតែងការ</div>
            <div className="text-sm sm:text-base font-bold text-white tabular-nums">
              {toKhmerDigits(lessonFilesCount)} ឯកសារ
            </div>
          </div>
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2">
            <div className="text-[11px] text-amber-200">វិញ្ញាសាប្រឡង</div>
            <div className="text-sm sm:text-base font-bold text-white tabular-nums">
              {toKhmerDigits(examFilesCount)} ឯកសារ
            </div>
          </div>
          <div className="rounded-xl bg-sky-500/15 border border-sky-400/25 px-3 py-2">
            <div className="text-[11px] text-sky-200">សៀវភៅពុម្ព &amp; កម្មវិធីសិក្សា</div>
            <div className="text-sm sm:text-base font-bold text-white tabular-nums">
              {toKhmerDigits(ALL_SPECIFIC_GRADES.length)} កម្រិតថ្នាក់
            </div>
          </div>
        </div>
      </div>

      {/* Breadcrumb Stepper + Back Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs font-bold">
          {step !== 'grade' && (
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#152552] hover:bg-[#1e3370] dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition cursor-pointer mr-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ត្រឡប់ក្រោយ</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setStep('grade');
              setSelectedCategory(null);
              setSearchQuery('');
            }}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
              step === 'grade'
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            ១. កម្រិតថ្នាក់{selectedGrade ? `៖ ${selectedGrade}` : ''}
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <button
            type="button"
            disabled={!selectedGrade}
            onClick={() => {
              if (selectedGrade) {
                setStep('category');
                setSearchQuery('');
              }
            }}
            className={`px-2.5 py-1 rounded-lg transition ${
              step === 'category'
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 cursor-pointer'
                : selectedGrade
                ? 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
            }`}
          >
            ២. ប្រភេទឯកសារ{activeCategoryMeta ? `៖ ${activeCategoryMeta.shortLabel}` : ''}
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <span
            className={`px-2.5 py-1 rounded-lg ${
              step === 'content'
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'text-slate-400 dark:text-slate-600'
            }`}
          >
            ៣. បញ្ជីថត &amp; ឯកសារ
          </span>
        </div>

        {step !== 'grade' && (
          <button
            type="button"
            onClick={() => {
              setStep('grade');
              setSelectedGrade(null);
              setSelectedCategory(null);
              setSearchQuery('');
            }}
            className="text-[11px] font-bold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            ប្តូរកម្រិតថ្នាក់ផ្សេង
          </button>
        )}
      </div>

      {/* =================================================================
          STEP 1: SELECT GRADE LEVEL FIRST (ជ្រើសរើសកម្រិតថ្នាក់ជាមុនសិន)
         ================================================================= */}
      {step === 'grade' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#152552] dark:text-amber-400" />
                <span>ជំហានទី ១៖ សូមជ្រើសរើសកម្រិតថ្នាក់ជាមុនសិន</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                ចុចលើកម្រិតថ្នាក់ណាមួយដើម្បីចូលទៅជ្រើសរើស កិច្ចតែងការ, វិញ្ញាសាប្រឡង, ឯកសារគោល (សៀវភៅពុម្ព) ឬកម្មវិធីសិក្សា
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectGrade(ALL_GRADES_KEY)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-amber-950/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-amber-200 transition cursor-pointer shrink-0"
            >
              <Layers className="w-4 h-4" />
              <span>មើលគ្រប់កម្រិតថ្នាក់ទាំងអស់</span>
            </button>
          </div>

          {/* Lower Secondary (Grades 7-9) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5 px-1">
              <School className="w-4 h-4" />
              <span>អនុវិទ្យាល័យ (ថ្នាក់ទី ៧ – ទី ៩)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {LOWER_SECONDARY_GRADES.map((g) => renderGradeCard(g))}
            </div>
          </div>

          {/* Upper Secondary (Grades 10-12) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5 px-1">
              <GraduationCap className="w-4 h-4" />
              <span>វិទ្យាល័យ (ថ្នាក់ទី ១០ – ទី ១២)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {UPPER_SECONDARY_GRADES.map((g) => renderGradeCard(g))}
            </div>
          </div>

          {/* Primary (Grades 1-6) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 px-1">
              <BookOpen className="w-4 h-4" />
              <span>បឋមសិក្សា (ថ្នាក់ទី ១ – ទី ៦)</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {PRIMARY_GRADES.map((g) => renderGradeCard(g, true))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          STEP 2: CHOOSE ONE OF THE 4 CATEGORIES (ជ្រើសរើសប្រភេទឯកសារ)
         ================================================================= */}
      {step === 'category' && selectedGrade && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 px-1">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#152552]/10 dark:bg-amber-950/60 text-[#152552] dark:text-amber-300 text-[11px] font-bold mb-1.5">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>កម្រិតថ្នាក់ដែលបានជ្រើស៖ {selectedGrade}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                ជំហានទី ២៖ សូមជ្រើសរើសប្រភេទឯកសារដែលចង់បើក
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                ឯកសារទាំងអស់នឹងត្រូវចម្រាញ់តាមកម្រិតថ្នាក់ «{selectedGrade}» ដោយស្វ័យប្រវត្តិ
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                {
                  id: 'lesson_plan' as const,
                  icon: BookOpen,
                  countLabel: `${toKhmerDigits(selectedGradeCounts.lessonCount)} ឯកសារ`,
                },
                {
                  id: 'exam_prep' as const,
                  icon: ClipboardList,
                  countLabel: `${toKhmerDigits(selectedGradeCounts.examCount)} ឯកសារ`,
                },
                {
                  id: 'textbooks' as const,
                  icon: Library,
                  countLabel: `${toKhmerDigits(selectedGradeCounts.textbooksCount)} សៀវភៅ/ឯកសារ`,
                },
                {
                  id: 'curriculum' as const,
                  icon: BookMarked,
                  countLabel: `${toKhmerDigits(selectedGradeCounts.curriculumLessonsCount)} មេរៀន`,
                },
              ]
            ).map((entry) => {
              const meta = CATEGORY_META[entry.id];
              const Icon = entry.icon;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelectCategory(entry.id)}
                  className={`group p-5 sm:p-6 rounded-2xl border-2 text-left transition shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between gap-4 ${meta.border} ${meta.bg}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${meta.iconBg}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${meta.badge}`}
                        >
                          {entry.countLabel}
                        </span>
                        <h3 className={`text-base sm:text-lg font-bold leading-snug ${meta.textAccent}`}>
                          {meta.label}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {meta.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-amber-300 group-hover:translate-x-1 transition shrink-0 mt-1" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <span>បើកមើលសម្រាប់ {selectedGrade}</span>
                    <span className="text-amber-600 dark:text-amber-400 group-hover:underline">
                      ចូលមើល →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================
          STEP 3: CONTENT FOR SELECTED GRADE + CATEGORY
         ================================================================= */}
      {step === 'content' && selectedGrade && selectedCategory && (
        <div className="space-y-4">
          {/* Quick 4-Category Switcher + Shared Toggle */}
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex-1">
              {(['lesson_plan', 'exam_prep', 'textbooks', 'curriculum'] as WorkspaceCategory[]).map(
                (catId) => {
                  const meta = CATEGORY_META[catId];
                  const isActive = selectedCategory === catId;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => handleSelectCategory(catId)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer truncate ${
                        isActive
                          ? meta.activeTab
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                }
              )}
            </div>

            {selectedGrade !== ALL_GRADES_KEY && selectedCategory !== 'curriculum' && (
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={includeShared}
                  onChange={(e) => setIncludeShared(e.target.checked)}
                  className="rounded border-slate-300 text-[#152552] focus:ring-amber-500 cursor-pointer"
                />
                <span>រួមបញ្ចូលឯកសារទូទៅ (គ្រប់កម្រិតថ្នាក់)</span>
              </label>
            )}
          </div>

          {/* ---------- MODE A: LESSON PLAN OR EXAM PREP (2-PANE EXPLORER) ---------- */}
          {(selectedCategory === 'lesson_plan' || selectedCategory === 'exam_prep') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT PANE: Folder List */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      selectedCategory === 'exam_prep'
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {selectedCategory === 'exam_prep' ? (
                      <Award className="w-3.5 h-3.5" />
                    ) : (
                      <BookOpen className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {selectedCategory === 'exam_prep'
                        ? `ថតវិញ្ញាសាប្រឡង (${selectedGrade})`
                        : `ថតកិច្ចតែងការ (${selectedGrade})`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewFolderDomain(selectedCategory);
                      setNewFolderAccent(selectedCategory === 'exam_prep' ? 'amber' : 'emerald');
                      setNewFolderGrade(selectedGrade);
                      setShowCreateFolderModal(true);
                    }}
                    className="text-[11px] font-bold text-sky-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    + បន្ថែម Folder
                  </button>
                </div>

                <div className="space-y-2">{domainFolders.map(renderFolderRow)}</div>
              </div>

              {/* RIGHT PANE: Files inside Active Folder */}
              <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            selectedCategory === 'exam_prep'
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {selectedCategory === 'exam_prep'
                            ? 'វិញ្ញាសាប្រឡង'
                            : 'កិច្ចតែងការ'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          {selectedGrade}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                          {activeFolder?.subject}
                        </span>
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                        {searchQuery.trim()
                          ? `លទ្ធផលស្វែងរក «${searchQuery}» (${toKhmerDigits(visibleFolderFiles.length)} ឯកសារ)`
                          : activeFolder?.name}
                      </h2>
                      {!searchQuery.trim() && activeFolder?.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {activeFolder.description}
                        </p>
                      )}
                    </div>

                    {activeFolder && (
                      <button
                        type="button"
                        onClick={() => openAddFileModalForFolder(activeFolder.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer shadow-xs shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>បញ្ចូលឯកសារក្នុង Folder នេះ</span>
                      </button>
                    )}
                  </div>

                  {/* Search bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ស្វែងរកឯកសារ (ឈ្មោះឯកសារ មុខវិជ្ជា កម្រិតថ្នាក់ ឬ PISA)..."
                      className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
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
                </div>

                {/* Files List */}
                <div className="p-4 sm:p-5 flex-1 space-y-3">
                  {visibleFolderFiles.length === 0 ? (
                    <div className="py-12 px-4 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/30 space-y-3">
                      <UploadCloud className="w-10 h-10 text-sky-500 mx-auto" />
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          {searchQuery.trim()
                            ? 'មិនមានឯកសារត្រូវនឹងពាក្យស្វែងរកនេះទេ'
                            : `មិនទាន់មានឯកសារសម្រាប់ ${selectedGrade} ក្នុង Folder នេះនៅឡើយទេ`}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                          លោកគ្រូ-អ្នកគ្រូអាចផ្ទុកឡើង PDF, Word, Slide, Excel, រូបភាព តំណភ្ជាប់ Google Drive ឬកំណត់ត្រាចូលក្នុង Folder នេះបានភ្លាមៗ។
                        </p>
                      </div>
                      {!searchQuery.trim() && activeFolder && (
                        <button
                          type="button"
                          onClick={() => openAddFileModalForFolder(activeFolder.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer"
                        >
                          <UploadCloud className="w-4 h-4" />
                          <span>ផ្ទុកឡើងឯកសារដំបូងសម្រាប់ {selectedGrade}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    visibleFolderFiles.map(({ file, folder, isExact }) => {
                      const meta = getFileTypeMeta(file.fileType);
                      const isMoving = movingFileId === file.id;
                      const isConfirmDel = confirmDeleteFileId === file.id;

                      return (
                        <div
                          key={file.id}
                          className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-amber-400/70 transition space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                                {renderFileTypeIcon(file.fileType)}
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                                  <span className={`px-2 py-0.5 rounded-md border ${meta.colorClass}`}>
                                    {meta.label}
                                  </span>
                                  {file.isOfficial && (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700">
                                      ឯកសារផ្លូវការ MoEYS
                                    </span>
                                  )}
                                  {file.autoArchived && (
                                    <span className="px-2 py-0.5 rounded-md bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-300/70 dark:border-teal-700">
                                      រក្សាទុកអូតូ
                                    </span>
                                  )}
                                  {file.hasSavedLessonPlan && (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-700">
                                      កិច្ចតែងការ ៥ ជំហាន
                                    </span>
                                  )}
                                  {selectedGrade !== ALL_GRADES_KEY && !isExact && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                      ទូទៅ
                                    </span>
                                  )}
                                  {file.grade && (
                                    <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                      • {file.grade}
                                    </span>
                                  )}
                                  {file.subject && (
                                    <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                      • {file.subject}
                                    </span>
                                  )}
                                  {searchQuery.trim() && (
                                    <span className="text-sky-700 dark:text-sky-300">
                                      • ក្នុង Folder: {folder.name}
                                    </span>
                                  )}
                                </div>

                                <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 leading-relaxed">
                                  {file.title}
                                </h3>

                                {file.notes && (
                                  <p className="text-[11.5px] text-slate-600 dark:text-slate-400 line-clamp-2 whitespace-pre-line leading-relaxed">
                                    {file.notes}
                                  </p>
                                )}

                                <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                  {file.fileSize ? `${file.fileSize} • ` : ''}
                                  កាលបរិច្ឆេទ៖ {file.createdAt}
                                </div>
                              </div>
                            </div>

                            {/* File Actions */}
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {file.hasSavedLessonPlan && onOpenSavedLessonPlan && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenSavedPlanInEditor(file)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer shadow-2xs"
                                  title="បើកកិច្ចតែងការនេះចូលទៅក្នុងផ្ទាំងកែសម្រួល និងបោះពុម្ព"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>បើកកែក្នុងកម្មវិធី</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenPreview(file)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#152552] dark:bg-amber-500 hover:opacity-90 text-white dark:text-slate-950 text-[11px] font-bold transition cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{file.examPackageId ? 'បើកមើល' : 'បើកអាន'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDownloadFile(file)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-amber-500 text-slate-800 dark:text-slate-200 text-[11px] font-bold transition cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>ទាញយក</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setMovingFileId(isMoving ? null : file.id)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition cursor-pointer"
                                title="ផ្លាស់ទីទៅ Folder ផ្សេង"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                <span>ផ្លាស់ទី</span>
                              </button>

                              {isConfirmDel ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFile(folder.id, file)}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  បញ្ជាក់លុប
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteFileId(file.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                  title="លុបឯកសារ"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Inline Move-to-Folder Picker */}
                          {isMoving && (
                            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-slate-700 dark:text-amber-200">
                                ផ្លាស់ទីទៅ Folder ៖
                              </span>
                              <select
                                defaultValue={folder.id}
                                onChange={(e) => handleMoveFile(folder.id, e.target.value, file)}
                                className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                              >
                                {folders.map((target) => (
                                  <option key={target.id} value={target.id}>
                                    [{target.domain === 'exam_prep' ? 'វិញ្ញាសា' : 'កិច្ចតែងការ'}]{' '}
                                    {target.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => setMovingFileId(null)}
                                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                              >
                                បោះបង់
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------- MODE B: CORE REFERENCE / TEXTBOOKS (ឯកសារគោល / សៀវភៅពុម្ព) ---------- */}
          {selectedCategory === 'textbooks' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-sky-50/50 dark:bg-sky-950/20 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 text-[11px] font-bold">
                        ឯកសារគោល (សៀវភៅពុម្ព)
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold">
                        {selectedGrade}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold tabular-nums">
                        {toKhmerDigits(textbookItems.length)} ឯកសារ
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                      សៀវភៅពុម្ព MoEYS &amp; ឯកសារគោលសម្រាប់ {selectedGrade}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      បើកអាន PDF ផ្ទាល់ ទាញយកសៀវភៅពុម្ព មើលមាតិកាជំពូក ឬបញ្ចូលឯកសារគោលថ្មីសម្រាប់កម្រិតថ្នាក់នេះ
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const targetId =
                        selectedGrade === 'ថ្នាក់ទី១០'
                          ? 'folder-lp-grade10-math-docs'
                          : 'folder-lp-textbooks-curriculum';
                      const exists = folders.some((f) => f.id === targetId)
                        ? targetId
                        : folders[0]?.id || '';
                      openAddFileModalForFolder(exists, selectedGrade);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer shadow-xs shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>បញ្ចូលសៀវភៅពុម្ព / ឯកសារគោល</span>
                  </button>
                </div>

                {/* Search + Subject filter */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ស្វែងរកសៀវភៅពុម្ព ឯកសារស្រាវជ្រាវ ឬដំណោះស្រាយលំហាត់..."
                      className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {textbookSubjects.length > 1 && (
                    <select
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      <option value="all">គ្រប់មុខវិជ្ជា</option>
                      {textbookSubjects.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-3">
                {textbookItems.length === 0 ? (
                  <div className="py-12 px-4 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 space-y-3">
                    <Library className="w-10 h-10 text-sky-400 mx-auto" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        មិនទាន់មានសៀវភៅពុម្ព ឬឯកសារគោលសម្រាប់ {selectedGrade} នៅឡើយទេ
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        លោកគ្រូ-អ្នកគ្រូអាចបញ្ចូលឯកសារ PDF សៀវភៅពុម្ព ឬតំណភ្ជាប់ Google Drive ផ្ទាល់បានទីនេះ
                      </p>
                    </div>
                  </div>
                ) : (
                  textbookItems.map((item) => {
                    const meta = getFileTypeMeta(item.fileType);
                    const hasDownloadable = Boolean(
                      item.fileUrl || item.workspaceFile?.hasIndexedDbFile
                    );
                    const isExpanded = Boolean(expandedTextbookIds[item.id]);

                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-sky-400 transition space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                              {renderFileTypeIcon(item.fileType)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                                <span className={`px-2 py-0.5 rounded-md border ${meta.colorClass}`}>
                                  {meta.label}
                                </span>
                                {item.isOfficial && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700">
                                    ផ្លូវការ MoEYS
                                  </span>
                                )}
                                {hasDownloadable ? (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                                    មានឯកសារពេញលេញ
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    ព័ត៌មាន &amp; មាតិកា
                                  </span>
                                )}
                                {selectedGrade !== ALL_GRADES_KEY && !item.isExactGrade && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    ទូទៅ
                                  </span>
                                )}
                                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                  • {item.grade} • {item.subject}
                                </span>
                              </div>
                              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 leading-relaxed">
                                {item.title}
                              </h3>
                              {item.publisher && (
                                <p className="text-[11px] font-medium text-sky-800 dark:text-sky-300">
                                  {item.publisher}
                                  {item.year ? ` • ឆ្នាំ ${item.year}` : ''}
                                </p>
                              )}
                              {item.notes && (
                                <p className="text-[11.5px] text-slate-600 dark:text-slate-400 line-clamp-2 whitespace-pre-line leading-relaxed">
                                  {item.notes}
                                </p>
                              )}
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                {item.fileSize || ''}
                                {item.pageCount ? ` • ${toKhmerDigits(item.pageCount)} ទំព័រ` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenUnifiedPreview(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#152552] dark:bg-amber-500 hover:opacity-90 text-white dark:text-slate-950 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{hasDownloadable ? 'បើកអាន PDF' : 'មើលព័ត៌មាន'}</span>
                            </button>
                            {hasDownloadable && (
                              <button
                                type="button"
                                onClick={() => handleDownloadUnified(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-sky-500 text-slate-800 dark:text-slate-200 text-[11px] font-bold transition cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>ទាញយក</span>
                              </button>
                            )}
                            {item.chapters && item.chapters.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTextbookIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                              >
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition ${isExpanded ? 'rotate-180' : ''}`}
                                />
                                <span>មាតិកា</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {isExpanded && item.chapters && item.chapters.length > 0 && (
                          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800">
                            <div className="text-[11px] font-bold text-slate-700 dark:text-amber-200 mb-1.5">
                              មាតិកាជំពូក &amp; មេរៀន៖
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11.5px] text-slate-700 dark:text-slate-300">
                              {item.chapters.map((ch, idx) => (
                                <div
                                  key={`${item.id}-ch-${idx}`}
                                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                                >
                                  <MathText text={ch} />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ---------- MODE C: CURRICULUM BY GRADE (កម្មវិធីសិក្សាតាមកម្រិតថ្នាក់) ---------- */}
          {selectedCategory === 'curriculum' && (
            <div className="space-y-4">
              {/* Official Syllabus PDFs for this grade (if any) */}
              {syllabusFiles.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/70 rounded-2xl p-4 sm:p-5 space-y-3">
                  <h3 className="text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>ឯកសារកម្មវិធីសិក្សាលម្អិត PDF ({effectiveCurriculumGrade})</span>
                  </h3>
                  <div className="space-y-2.5">
                    {syllabusFiles.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50">
                            {item.title}
                          </div>
                          {item.notes && (
                            <p className="text-[11.5px] text-slate-600 dark:text-slate-400 line-clamp-2">
                              {item.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenUnifiedPreview(item)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>បើកអាន PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadUnified(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>ទាញយក</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive MoEYS Curriculum Browser */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 text-[11px] font-bold">
                          កម្មវិធីសិក្សា MoEYS
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold">
                          {effectiveCurriculumGrade}
                        </span>
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                        ជំពូក &amp; មេរៀនលម្អិត {effectiveCurriculumGrade}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        ជ្រើសរើសមុខវិជ្ជា ដើម្បីពិនិត្យជំពូក មេរៀន និងអាចចុចប្រើមេរៀនផ្ទាល់សម្រាប់សរសេរកិច្ចតែងការ
                      </p>
                    </div>

                    {/* Grade override dropdown if user chose ALL_GRADES */}
                    {selectedGrade === ALL_GRADES_KEY && (
                      <select
                        value={curriculumGradeOverride}
                        onChange={(e) => {
                          setCurriculumGradeOverride(e.target.value);
                          setCurriculumStream('all');
                          setCurriculumSubject('');
                        }}
                        className="px-3 py-2 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                      >
                        {ALL_SPECIFIC_GRADES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Stream tabs for Grades 11 & 12 */}
                  {gradeHasStreams && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                      <span className="text-slate-500 dark:text-slate-400 mr-1">ខ្សែសិក្សា៖</span>
                      {(
                        [
                          { id: 'all', label: 'ទាំងអស់' },
                          { id: 'science', label: 'វិទ្យាសាស្ត្រ' },
                          { id: 'social', label: 'វិទ្យាសាស្ត្រសង្គម' },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setCurriculumStream(st.id);
                            setCurriculumSubject('');
                          }}
                          className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                            curriculumStream === st.id
                              ? 'bg-[#152552] dark:bg-amber-500 text-white dark:text-slate-950'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Subject selector tabs */}
                  <div className="flex flex-wrap gap-1.5">
                    {availableCurriculumSubjects.map((sub) => {
                      const isSubActive = sub === activeCurriculumSubject;
                      const count = getLessonsForGradeAndSubject(effectiveCurriculumGrade, sub).length;
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => {
                            setCurriculumSubject(sub);
                            setExpandedChapters({});
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                            isSubActive
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                          }`}
                        >
                          <span>{sub}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                              isSubActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {toKhmerDigits(count)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Search inside curriculum */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`ស្វែងរកជំពូក ឬមេរៀនក្នុងមុខវិជ្ជា ${activeCurriculumSubject}...`}
                      className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Chapters & Lessons */}
                <div className="p-4 sm:p-5 space-y-3">
                  {curriculumChapters.length === 0 ? (
                    <div className="py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                      មិនមានមេរៀនត្រូវនឹងការស្វែងរកទេ
                    </div>
                  ) : (
                    curriculumChapters.map((group, chIdx) => {
                      const isCollapsed = expandedChapters[group.chapter] === false;
                      return (
                        <div
                          key={`${group.chapter}-${chIdx}`}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedChapters((prev) => ({
                                ...prev,
                                [group.chapter]: prev[group.chapter] === false ? true : false,
                              }))
                            }
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 text-[10.5px] font-bold shrink-0 tabular-nums">
                                {toKhmerDigits(group.lessons.length)} មេរៀន
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                                {formatLatexForPlainText(group.chapter)}
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-500 shrink-0 transition ${
                                isCollapsed ? '-rotate-90' : ''
                              }`}
                            />
                          </button>

                          {!isCollapsed && (
                            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                              {group.lessons.map((lesson) => (
                                <div
                                  key={lesson.id}
                                  className="p-3.5 sm:p-4 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
                                >
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 leading-relaxed">
                                      <MathText text={lesson.lessonTitle} />
                                    </div>
                                    {lesson.subTopic && (
                                      <div className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
                                        <MathText text={lesson.subTopic} />
                                      </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                                      {lesson.referenceFile?.page && (
                                        <span className="inline-flex items-center gap-1">
                                          <FileText className="w-3 h-3" />
                                          <span>ទំព័រ {lesson.referenceFile.page}</span>
                                        </span>
                                      )}
                                      {lesson.keyConcepts && lesson.keyConcepts.length > 0 && (
                                        <span>
                                          • គន្លឹះ៖{' '}
                                          {lesson.keyConcepts
                                            .slice(0, 3)
                                            .map((k) => formatLatexForPlainText(k))
                                            .join(' · ')}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {onApplyLesson && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onApplyLesson({
                                          grade: effectiveCurriculumGrade,
                                          subject: activeCurriculumSubject,
                                          chapter: group.chapter,
                                          lessonTitle: lesson.lessonTitle,
                                          subTopic: lesson.subTopic || '',
                                          keyConcepts: lesson.keyConcepts,
                                          suggestedMaterials: lesson.suggestedMaterials,
                                          objectives: lesson.objectives,
                                          referenceFile: lesson.referenceFile
                                            ? {
                                                name: lesson.referenceFile.name,
                                                type: lesson.referenceFile.type,
                                                size: lesson.referenceFile.size,
                                                page: lesson.referenceFile.page,
                                              }
                                            : undefined,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer shrink-0 self-start"
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      <span>ប្រើសរសេរកិច្ចតែងការ</span>
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
          CREATE FOLDER MODAL
         ================================================================= */}
      {showCreateFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs">
          <form
            onSubmit={handleCreateFolder}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#152552] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                <FolderPlus className="w-4 h-4 text-amber-400" />
                <span>បង្កើត Folder ឯកសារថ្មី</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateFolderModal(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ប្រភេទក្រុម Folder *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewFolderDomain('lesson_plan')}
                    className={`p-2.5 rounded-xl border font-bold text-left flex items-center gap-2 cursor-pointer transition ${
                      newFolderDomain === 'lesson_plan'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>សរសេរកិច្ចតែងការ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewFolderDomain('exam_prep')}
                    className={`p-2.5 rounded-xl border font-bold text-left flex items-center gap-2 cursor-pointer transition ${
                      newFolderDomain === 'exam_prep'
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <ClipboardList className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>ធ្វើវិញ្ញាសាប្រឡង</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ឈ្មោះ Folder *
                </label>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="ឧ. វិញ្ញាសាគណិតវិទ្យា ថ្នាក់ទី៩ ប្រចាំខែធ្នូ ឬ កិច្ចតែងការជំពូកទី២"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    កម្រិតថ្នាក់
                  </label>
                  <select
                    value={newFolderGrade}
                    onChange={(e) => setNewFolderGrade(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    មុខវិជ្ជា
                  </label>
                  <select
                    value={newFolderSubject}
                    onChange={(e) => setNewFolderSubject(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ការពិពណ៌នាខ្លី (ស្រេចចិត្ត)
                </label>
                <textarea
                  rows={2}
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  placeholder="បញ្ជាក់ខ្លឹមសារឯកសារដែលនឹងដាក់ក្នុង Folder នេះ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateFolderModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  បង្កើត Folder
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================
          ADD FILE INTO FOLDER MODAL
         ================================================================= */}
      {showAddFileModal && targetFolderForAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs">
          <form
            onSubmit={handleSaveNewFile}
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#152552] text-white flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-200">
                  បញ្ចូលឯកសារចូល Folder
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  Folder៖ {targetFolderForAdd.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddFileModal(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Mode Switch */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { id: 'upload', label: 'Upload ឯកសារ' },
                    { id: 'link', label: 'តំណ Drive / Link' },
                    { id: 'note', label: 'សរសេរកំណត់ត្រា' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAddFileMode(m.id)}
                    className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                      addFileMode === m.id
                        ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-amber-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {addFileMode === 'upload' && (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) processFile(f);
                    }}
                    className="hidden"
                  />
                  {pendingUpload ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-emerald-950 dark:text-emerald-200 truncate">
                          {pendingUpload.name}
                        </div>
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          ទំហំ៖ {pendingUpload.size} • ប្រភេទ៖ {pendingUpload.type.toUpperCase()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingUpload(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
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
                        const f = e.dataTransfer.files?.[0];
                        if (f) processFile(f);
                      }}
                      className={`p-5 rounded-xl border-2 border-dashed text-center cursor-pointer transition ${
                        isDragging
                          ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/30'
                          : 'border-slate-300 dark:border-slate-700 hover:border-sky-500 bg-slate-50 dark:bg-slate-800/40'
                      }`}
                    >
                      <UploadCloud className="w-8 h-8 text-sky-500 mx-auto mb-1.5" />
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        ចុចជ្រើសរើសឯកសារ ឬអូសទម្លាក់ទីនេះ (PDF, Word, Slide, Excel, រូបភាព)
                      </div>
                    </div>
                  )}
                </div>
              )}

              {addFileMode === 'link' && (
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    តំណភ្ជាប់ Google Drive / URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={newFileUrl}
                    onChange={(e) => setNewFileUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-mono"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ចំណងជើងឯកសារ *
                </label>
                <input
                  type="text"
                  required
                  value={newFileTitle}
                  onChange={(e) => setNewFileTitle(e.target.value)}
                  placeholder="ឧ. វិញ្ញាសាគណិតវិទ្យា ថ្នាក់ទី១២ ឆមាសទី១ ឬ កិច្ចតែងការសមីការដឺក្រេទី២"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    កម្រិតថ្នាក់
                  </label>
                  <select
                    value={newFileGrade}
                    onChange={(e) => setNewFileGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    មុខវិជ្ជា
                  </label>
                  <select
                    value={newFileSubject}
                    onChange={(e) => setNewFileSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  កំណត់ត្រា / ខ្លឹមសារសង្ខេប
                </label>
                <textarea
                  rows={3}
                  value={newFileNotes}
                  onChange={(e) => setNewFileNotes(e.target.value)}
                  placeholder="កត់ត្រាចំណុចសំខាន់ៗ ជំពូក មេរៀន ឬការណែនាំប្រើប្រាស់ឯកសារនេះ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddFileModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                >
                  រក្សាទុកចូល Folder
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================
          INLINE DOCUMENT PREVIEW MODAL (PDF / Image / Note / Link)
         ================================================================= */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-5xl max-h-[92vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#152552] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-amber-200 truncate">
                  {previewFile.title}
                </h3>
                <p className="text-[11px] text-slate-300">
                  {previewFile.grade || 'គ្រប់កម្រិតថ្នាក់'} • {previewFile.subject || 'ទូទៅ'}{' '}
                  {previewFile.fileSize ? `• ${previewFile.fileSize}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewFile.hasSavedLessonPlan && onOpenSavedLessonPlan && (
                  <button
                    type="button"
                    onClick={() => handleOpenSavedPlanInEditor(previewFile)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>បើកកែក្នុងកម្មវិធី</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadFile(previewFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ទាញយក</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewFile(null);
                    setPreviewBinaryUrl(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {isLoadingPreview && (
                <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
                  <span className="text-xs font-bold">កំពុងផ្ទុកឯកសារ...</span>
                </div>
              )}

              {!isLoadingPreview &&
                previewBinaryUrl &&
                (previewFile.fileType === 'pdf' ||
                  previewBinaryUrl.startsWith('data:application/pdf') ||
                  previewBinaryUrl.endsWith('.pdf')) && (
                  <PdfCanvasViewer
                    src={previewBinaryUrl}
                    title={previewFile.title}
                    downloadFileName={previewFile.fileName || `${previewFile.title}.pdf`}
                    heightClass="h-[66vh] min-h-[460px]"
                  />
                )}

              {!isLoadingPreview &&
                previewBinaryUrl &&
                (previewFile.fileType === 'image' ||
                  previewBinaryUrl.startsWith('data:image')) && (
                  <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewBinaryUrl}
                      alt={previewFile.title}
                      className="max-h-[62vh] mx-auto object-contain rounded-lg"
                    />
                  </div>
                )}

              {previewFile.fileType === 'link' && previewFile.fileUrl && (
                <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-2 text-xs">
                  <div className="font-bold text-sky-900 dark:text-sky-200">
                    តំណភ្ជាប់ឯកសារ៖
                  </div>
                  <a
                    href={previewFile.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-mono text-sky-700 dark:text-sky-300 underline break-all"
                  >
                    {previewFile.fileUrl}
                  </a>
                </div>
              )}

              {previewFile.notes && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                  <div className="font-bold text-slate-900 dark:text-amber-200 mb-1.5">
                    កំណត់ត្រា &amp; ខ្លឹមសារសង្ខេប៖
                  </div>
                  {previewFile.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

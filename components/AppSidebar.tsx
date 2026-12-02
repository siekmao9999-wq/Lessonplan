'use client';

import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  FileText,
  Edit3,
  BarChart3,
  Sparkles,
  Layers,
  HelpCircle,
  FolderOpen,
  Printer,
  Download,
  Database,
  Sun,
  Moon,
  Copy,
  Check,
  Send,
  ArrowRightLeft,
  Compass,
  ShieldCheck,
  FileCheck,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Search,
  School,
  X,
  ArrowRight,
  User,
  Users,
  GraduationCap,
  Calculator,
  Star,
  Library,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { COMPREHENSIVE_PRESETS, ALL_MATH_PRESETS, MATH_PRESETS_BY_GRADE } from '@/lib/presets';
import { LessonPlanData } from '@/types/lesson-plan';
import { UserProfile, PlanStatus } from '@/types/auth';
import {
  LEVEL_GROUPS,
  LevelGroupId,
  toKhmerNum,
} from '@/components/SchoolDashboardView';

interface AppSidebarProps {
  currentPlan: LessonPlanData;
  onSelectPreset: (plan: LessonPlanData) => void;
  onOpenPresetModal: () => void;
  onDownloadHtml: () => void;
  onPrint: () => void;
  onOpenPromptGuide: () => void;
  isGenerating: boolean;
  onGenerateClick: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentUser: UserProfile;
  pendingReviewCount?: number;
  currentPlanStatus?: PlanStatus;
  onOpenRoleSwitcher: () => void;
  onOpenAdminDashboard: () => void;
  onSubmitPlanForReview?: () => void;
  onOpenSupabaseModal: () => void;
  isSupabaseConnected: boolean;
  onOpenFolderModal: () => void;
  activeTab: 'dashboard' | 'sheet' | 'form' | 'exam-studio' | 'folders';
  onTabChange: (tab: 'dashboard' | 'sheet' | 'form' | 'exam-studio' | 'folders') => void;
  onOpenDocumentRepository: (grade?: string) => void;
  onOpenWorksheetModal: (tab?: 'worksheet' | 'materials') => void;
  onSelectGrade?: (grade: string) => void;
  onOpenMeetingModal?: (type: 'monthly' | 'technical' | 'parents' | 'discipline') => void;
  onOpenCurriculumWizard?: () => void;
  onOpenQuestionBank?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

function getLevelGroupIcon(id: LevelGroupId) {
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

export function AppSidebar({
  currentPlan,
  onSelectPreset,
  onOpenPresetModal,
  onDownloadHtml,
  onPrint,
  onOpenPromptGuide,
  isGenerating,
  onGenerateClick,
  theme,
  onToggleTheme,
  currentUser,
  pendingReviewCount = 0,
  currentPlanStatus = 'draft',
  onOpenRoleSwitcher,
  onOpenAdminDashboard,
  onSubmitPlanForReview,
  onOpenSupabaseModal,
  isSupabaseConnected,
  onOpenFolderModal,
  activeTab,
  onTabChange,
  onOpenDocumentRepository,
  onOpenWorksheetModal,
  onSelectGrade,
  onOpenMeetingModal,
  onOpenCurriculumWizard,
  onOpenQuestionBank,
  isOpenMobile = false,
  onCloseMobile,
}: AppSidebarProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);

  // Drill-down state for 4 Level Groups
  const [selectedLevelGroup, setSelectedLevelGroup] = useState<LevelGroupId | null>(null);
  const [groupGradeFilter, setGroupGradeFilter] = useState<string>('all');
  const [groupSearchQuery, setGroupSearchQuery] = useState<string>('');

  // Dedicated Math Quick-Browser State (collapsed by default to keep sidebar tidy)
  const [isMathSectionOpen, setIsMathSectionOpen] = useState(false);
  const [mathFilterGrade, setMathFilterGrade] = useState<string>('all');
  const [mathSearchTerm, setMathSearchTerm] = useState<string>('');

  // Sequential collapsible sections (secondary libraries & export collapsed by default)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    views: true,
    levelGroups: true,
    aiTools: true,
    library: false,
    export: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeLevelGroupDef = useMemo(() => {
    return LEVEL_GROUPS.find((g) => g.id === selectedLevelGroup) || null;
  }, [selectedLevelGroup]);

  const filteredMathPresets = useMemo(() => {
    const list = ALL_MATH_PRESETS.filter((preset) => {
      if (mathFilterGrade !== 'all') {
        if (mathFilterGrade === '11_sci') {
          if (!(preset.grade === 'ថ្នាក់ទី១១' && preset.subject.includes('វិទ្យាសាស្ត្រ'))) return false;
        } else if (mathFilterGrade === '11_soc') {
          if (!(preset.grade === 'ថ្នាក់ទី១១' && preset.subject.includes('សង្គម'))) return false;
        } else if (mathFilterGrade === '12_sci') {
          if (!(preset.grade === 'ថ្នាក់ទី១២' && preset.subject.includes('វិទ្យាសាស្ត្រ'))) return false;
        } else if (mathFilterGrade === '12_soc') {
          if (!(preset.grade === 'ថ្នាក់ទី១២' && preset.subject.includes('សង្គម'))) return false;
        } else if (preset.grade !== mathFilterGrade) {
          return false;
        }
      }
      if (!mathSearchTerm.trim()) return true;
      const q = mathSearchTerm.toLowerCase();
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.data.generalInfo.lessonTitle.toLowerCase().includes(q) ||
        preset.data.generalInfo.chapter.toLowerCase().includes(q) ||
        preset.data.generalInfo.subTopic.toLowerCase().includes(q)
      );
    });
    return Array.from(new Map(list.map((p) => [p.id, p])).values());
  }, [mathFilterGrade, mathSearchTerm]);

  const filteredGroupPresets = useMemo(() => {
    if (!selectedLevelGroup) return [];
    const list = COMPREHENSIVE_PRESETS.filter((preset) => {
      const matchCat =
        selectedLevelGroup === 'skun_ngs'
          ? preset.category === 'skun_ngs' || (preset.school && preset.school.includes('ស្គន់'))
          : preset.category === selectedLevelGroup;
      if (!matchCat) return false;

      const matchGrd = groupGradeFilter === 'all' || preset.grade === groupGradeFilter;
      if (!matchGrd) return false;

      if (!groupSearchQuery.trim()) return true;
      const q = groupSearchQuery.toLowerCase();
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.subject.toLowerCase().includes(q) ||
        preset.data.generalInfo.lessonTitle.toLowerCase().includes(q) ||
        (preset.data.generalInfo.subTopic &&
          preset.data.generalInfo.subTopic.toLowerCase().includes(q))
      );
    });
    return Array.from(new Map(list.map((p) => [p.id, p])).values());
  }, [selectedLevelGroup, groupGradeFilter, groupSearchQuery]);

  const handleCopyPrompt = () => {
    const promptText = `សូមដើរតួជាគ្រូបង្រៀនកម្រិតវិទ្យាល័យ/អនុវិទ្យាល័យ/បឋមសិក្សាដ៏មានបទពិសោធន៍នៅកម្ពុជា។ សូមជួយរៀបចំកិច្ចតែងការបង្រៀនចំនួន ១ម៉ោងសិក្សា (${currentPlan.generalInfo.duration}) យ៉ាងលម្អិត ដោយផ្អែកលើព័ត៌មានខាងក្រោម៖
១. ព័ត៌មានទូទៅ៖
* មុខវិជ្ជា៖ ${currentPlan.generalInfo.subject}
* ថ្នាក់ទី៖ ${currentPlan.generalInfo.grade}
* ${currentPlan.generalInfo.chapter}
* ${currentPlan.generalInfo.lessonTitle}
* ប្រធានបទរង/ចំណងជើងរង៖ ${currentPlan.generalInfo.subTopic}
* រយៈពេលបង្រៀន៖ ${currentPlan.generalInfo.duration}
* សាលារៀន៖ ${currentPlan.teacherInfo.schoolName}

២. វិធីសាស្ត្រ និងយុទ្ធវិធីបង្រៀនដែលត្រូវប្រើ៖
* វិធីសាស្ត្របង្រៀន៖ ${currentPlan.generalInfo.methodology}
* យុទ្ធវិធីបង្រៀន៖ ${currentPlan.generalInfo.strategy}

៣. រចនាសម្ព័ន្ធកិច្ចតែងការដែលទាមទារ (សរសេរជាទម្រង់ស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា)៖
* វត្ថុបំណងមេរៀន (ចំណេះដឹង បំណិន ចរិយាសម្បទា)
* សម្ភារឧបទេស
* ដំណើរការបង្រៀននិងរៀន (មាន៥ជំហាន ជាមួយនឹងការបែងចែកពេលវេលា ជំហានទី៣បញ្ជាក់សកម្មភាពគ្រូនិងសិស្សយ៉ាងច្បាស់)
* ការវាយតម្លៃ

សូមសរសេរកិច្ចតែងការនេះជាភាសាខ្មែរឱ្យបានក្បោះក្បាយ និងត្រឹមត្រូវតាមបច្ចេកទេសគរុកោសល្យ។`;

    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const roleLabel = currentUser.isPermanentAdmin
    ? 'Admin អចិន្ត្រៃយ៍'
    : currentUser.role === 'admin'
    ? 'Admin'
    : 'គ្រូបង្រៀន';

  const attachedDocsCount = currentPlan.documentFolder?.documents?.length || 0;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}

      {/* Desktop Re-Open Sidebar Toggle (visible only when collapsed on lg+) */}
      {isDesktopCollapsed && (
        <button
          type="button"
          onClick={() => setIsDesktopCollapsed(false)}
          className="hidden lg:flex fixed top-4 left-4 z-40 items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700/90 shadow-lg text-xs font-bold transition-colors cursor-pointer no-print"
          title="បើកម៉ឺនុយខាងឆ្វេង"
          aria-label="បើកម៉ឺនុយខាងឆ្វេង"
        >
          <PanelLeftOpen className="w-4 h-4 shrink-0" />
          <span>ម៉ឺនុយ</span>
        </button>
      )}

      {/* Main Left Sidebar Container (Sticky Viewport-Height on Desktop — Zero Empty Void on Scroll) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 sm:w-80 bg-slate-950 text-slate-100 border-r border-slate-800/90 flex flex-col transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:self-start lg:h-screen lg:shrink-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        } ${isDesktopCollapsed ? 'lg:hidden' : 'lg:translate-x-0'} no-print`}
      >
        {/* Pinned Top Brand Header */}
        <div className="px-4 py-3.5 border-b border-slate-800/90 shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-sky-400 shrink-0">
              <BookOpen className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-moul text-slate-50 text-xs tracking-wide truncate">
                គ្រូប្លែន KrouPlan
              </h1>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                កិច្ចតែងការ ៥ ជំហាន · MoEYS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDesktopCollapsed(true)}
            className="hidden lg:inline-flex p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer shrink-0"
            title="បង្រួមម៉ឺនុយខាងឆ្វេង (បង្ហាញផ្ទៃពេញ)"
            aria-label="បង្រួមម៉ឺនុយខាងឆ្វេង"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer shrink-0"
            title="បិទម៉ឺនុយ"
            aria-label="បិទម៉ឺនុយ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pinned User Profile & Primary CTA Zone (Never Clips on Scroll) */}
        <div className="px-4 py-3 border-b border-slate-800/90 shrink-0 space-y-3 bg-slate-900/40">
          {/* Compact User Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 flex items-center justify-center shrink-0">
                {currentUser.role === 'admin' ? (
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                ) : (
                  <User className="w-4 h-4 text-slate-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs min-w-0">
                  <span className="font-semibold text-slate-100 truncate">
                    {currentUser.name}
                  </span>
                  <span className="text-slate-600 shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[11px] text-sky-400 font-medium whitespace-nowrap shrink-0">
                    {roleLabel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {currentUser.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={onOpenAdminDashboard}
                  className="relative p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                  title="ផ្ទាំងគ្រប់គ្រងរដ្ឋបាល"
                  aria-label="ផ្ទាំងគ្រប់គ្រងរដ្ឋបាល"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {pendingReviewCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                      {pendingReviewCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenRoleSwitcher}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                title="ប្តូរតួនាទី (Switch Role)"
                aria-label="ប្តូរតួនាទី"
              >
                <ArrowRightLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Non-admin submit action */}
          {currentUser.role !== 'admin' && onSubmitPlanForReview && (
            <button
              type="button"
              onClick={onSubmitPlanForReview}
              className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer border ${
                currentPlanStatus === 'approved'
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/80'
                  : currentPlanStatus === 'submitted'
                  ? 'bg-amber-950/60 text-amber-300 border-amber-800/80'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
              }`}
            >
              {currentPlanStatus === 'approved' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">កិច្ចតែងការបានអនុម័ត</span>
                </>
              ) : currentPlanStatus === 'submitted' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">រង់ចាំការពិនិត្យពី Admin</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">ដាក់ស្នើកិច្ចតែងការជូននាយក</span>
                </>
              )}
            </button>
          )}

          {/* Single Primary Focal CTA: 5-Step Curriculum Wizard */}
          {onOpenCurriculumWizard && (
            <button
              type="button"
              onClick={() => {
                onOpenCurriculumWizard();
                onCloseMobile?.();
              }}
              className="w-full px-3.5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Compass className="w-4 h-4 text-slate-950 shrink-0" />
                <div className="text-left min-w-0">
                  <div className="text-xs font-bold text-slate-950 truncate">
                    រើសមេរៀន ៥ ជំហាន (MoEYS)
                  </div>
                  <div className="text-[10px] font-medium text-slate-900/85 truncate mt-0.5">
                    ថ្នាក់ → មុខវិជ្ជា → ជំពូក → មេរៀន
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-950 shrink-0" />
            </button>
          )}
        </div>

        {/* Scrollable Sequential Navigation Body */}
        <nav
          aria-label="ម៉ឺនុយចម្បង"
          className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1 text-xs"
        >
          {/* =========================================================
             ១. ទិដ្ឋភាពចម្បង (PRIMARY VIEWS)
             ========================================================= */}
          <div className="pb-2">
            <button
              type="button"
              onClick={() => toggleSection('views')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <span>១. ទិដ្ឋភាពចម្បង</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                  openSections.views ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            {openSections.views && (
              <div className="mt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onTabChange('dashboard');
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                    activeTab === 'dashboard'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BarChart3
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'dashboard' ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">ផ្ទាំងដើម (Dashboard)</span>
                  </div>
                  {activeTab === 'dashboard' && (
                    <span className="text-[10px] text-sky-400 font-medium shrink-0 ml-2">
                      សកម្ម
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTabChange('sheet');
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                    activeTab === 'sheet'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'sheet' ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">ទិដ្ឋភាពកិច្ចតែងការ (A4)</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">MoEYS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTabChange('form');
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                    activeTab === 'form'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Edit3
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'form' ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">កែទិន្នន័យ & វិធីសាស្ត្រ</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">៥ ជំហាន</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTabChange('exam-studio');
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                    activeTab === 'exam-studio'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClipboardList
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'exam-studio' ? 'text-sky-400' : 'text-amber-400'
                      }`}
                    />
                    <span className="truncate">វិញ្ញាសា ប័ណ្ណសំណួរ & គម្រោង</span>
                  </div>
                  <span
                    className={`text-[10px] shrink-0 ml-2 font-semibold ${
                      activeTab === 'exam-studio' ? 'text-sky-400' : 'text-amber-400'
                    }`}
                  >
                    {activeTab === 'exam-studio' ? 'សកម្ម' : '៤ ឯកសារ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTabChange('folders');
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                    activeTab === 'folders'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'folders' ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    />
                    <span className="truncate">ថតឯកសារ (កិច្ចតែងការ &amp; វិញ្ញាសា)</span>
                  </div>
                  <span
                    className={`text-[10px] shrink-0 ml-2 font-semibold ${
                      activeTab === 'folders' ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {activeTab === 'folders' ? 'សកម្ម' : '៦ Folder'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* =========================================================
             ២. កម្រិតសាលា · ៤ ក្រុម (SCHOOL LEVEL GROUPS)
             ========================================================= */}
          <div className="pt-2 pb-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => toggleSection('levelGroups')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <span>២. កម្រិតសាលា · ៤ ក្រុម</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                  openSections.levelGroups ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            {openSections.levelGroups && (
              <div className="mt-1">
                {selectedLevelGroup !== null ? (
                  /* Clean Drill-Down Panel */
                  <div className="space-y-2.5 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLevelGroup(null);
                        setGroupGradeFilter('all');
                        setGroupSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-md bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <ArrowLeft className="w-3.5 h-3.5 text-sky-400" />
                        <span>ត្រឡប់ទៅបញ្ជីក្រុម</span>
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {toKhmerNum(filteredGroupPresets.length)} គំរូ
                      </span>
                    </button>

                    {activeLevelGroupDef && (
                      <div className="px-1">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {activeLevelGroupDef.shortTitle}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {activeLevelGroupDef.description}
                        </p>
                      </div>
                    )}

                    {/* Search within group */}
                    <div className="relative">
                      <input
                        type="text"
                        value={groupSearchQuery}
                        onChange={(e) => setGroupSearchQuery(e.target.value)}
                        placeholder="ស្វែងរកមេរៀន ឬមុខវិជ្ជា..."
                        className="w-full text-[11px] bg-slate-950 border border-slate-800 text-slate-100 rounded-md pl-7 pr-6 py-1.5 focus:outline-none focus:border-sky-500 placeholder:text-slate-500"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-2 pointer-events-none" />
                      {groupSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setGroupSearchQuery('')}
                          className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-100 cursor-pointer"
                          aria-label="សម្អាតការស្វែងរក"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Interactive Grade Filter Tabs */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setGroupGradeFilter('all')}
                        className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                          groupGradeFilter === 'all'
                            ? 'bg-sky-500 text-slate-950 font-semibold'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        ទាំងអស់
                      </button>
                      {activeLevelGroupDef?.grades.map((grd) => (
                        <button
                          key={grd}
                          type="button"
                          onClick={() => {
                            setGroupGradeFilter(grd);
                            onSelectGrade?.(grd);
                          }}
                          className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                            groupGradeFilter === grd
                              ? 'bg-sky-500 text-slate-950 font-semibold'
                              : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {grd.replace('ថ្នាក់ទី', 'ទី')}
                        </button>
                      ))}
                    </div>

                    {/* Filtered Preset Rows */}
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/80 pr-0.5">
                      {filteredGroupPresets.length === 0 ? (
                        <p className="text-[11px] text-slate-400 text-center py-4">
                          មិនមានគំរូត្រូវនឹងការស្វែងរកទេ
                        </p>
                      ) : (
                        filteredGroupPresets.map((preset) => (
                          <div key={preset.id} className="py-2 first:pt-0.5 last:pb-0.5 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                              <span className="truncate">
                                {preset.subject} · {preset.grade}
                              </span>
                              <span className="shrink-0 tabular-nums">
                                {preset.data.generalInfo.duration}
                              </span>
                            </div>
                            <h4 className="text-[11px] font-medium text-slate-100 line-clamp-1">
                              {preset.data.generalInfo.lessonTitle}
                            </h4>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectPreset(preset.data);
                                onTabChange('sheet');
                                onCloseMobile?.();
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer pt-0.5"
                            >
                              <span>ផ្ទុកកិច្ចតែងការនេះ</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  /* Uniform 4-Group List */
                  <div className="space-y-0.5">
                    {LEVEL_GROUPS.map((grp) => {
                      const GroupIcon = getLevelGroupIcon(grp.id);
                      const count = COMPREHENSIVE_PRESETS.filter((p) =>
                        grp.id === 'skun_ngs'
                          ? p.category === 'skun_ngs' || (p.school && p.school.includes('ស្គន់'))
                          : p.category === grp.id
                      ).length;

                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => {
                            setSelectedLevelGroup(grp.id);
                            setGroupGradeFilter('all');
                            setGroupSearchQuery('');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer group flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-md bg-slate-900 border border-slate-800 group-hover:border-slate-700 flex items-center justify-center text-slate-300 group-hover:text-sky-400 transition-colors shrink-0">
                              <GroupIcon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-200 group-hover:text-white truncate">
                                {grp.shortTitle}
                              </div>
                              <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
                                {grp.description}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                              {toKhmerNum(count)}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* =========================================================
             ៣. ឧបករណ៍ AI & ធនាគារសំណួរ (AI & ASSESSMENT TOOLS)
             ========================================================= */}
          <div className="pt-2 pb-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => toggleSection('aiTools')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <span>៣. ឧបករណ៍ AI & ធនាគារសំណួរ</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                  openSections.aiTools ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            {openSections.aiTools && (
              <div className="mt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onGenerateClick();
                    onCloseMobile?.();
                  }}
                  disabled={isGenerating}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-100 font-medium transition-colors cursor-pointer disabled:opacity-50 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles
                      className={`w-4 h-4 text-sky-400 shrink-0 ${
                        isGenerating ? 'animate-spin' : ''
                      }`}
                    />
                    <span className="truncate">
                      {isGenerating ? 'កំពុងបង្កើត...' : 'បង្កើតកិច្ចតែងការ AI'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 ml-2">Gemini</span>
                </button>

                {onOpenQuestionBank && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenQuestionBank();
                      onCloseMobile?.();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">ធនាគារសំណួរ & វិញ្ញាសា</span>
                    </div>
                    <span className="text-[10px] text-slate-500 tabular-nums shrink-0 ml-2">
                      Bloom 6
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onOpenWorksheetModal('worksheet');
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">បង្កើតសន្លឹកកិច្ចការសិស្ស</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">Worksheet</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenWorksheetModal('materials');
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">បង្កើតសម្ភារៈឧបទេស</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">Materials</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {copiedPrompt ? (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {copiedPrompt ? 'បានចម្លង Prompt ជោគជ័យ' : 'ចម្លង Prompt គំរូ'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">Prompt</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenPromptGuide();
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">ការណែនាំពីការប្រើ Prompt</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">Guide</span>
                </button>
              </div>
            )}
          </div>

          {/* =========================================================
             ៤. បណ្ណាល័យឯកសារ & កំណត់ហេតុ (LIBRARY, MATH & MEETINGS)
             ========================================================= */}
          <div className="pt-2 pb-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => toggleSection('library')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <span>៤. បណ្ណាល័យឯកសារ & កំណត់ហេតុ</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-normal text-slate-500 tabular-nums">
                  {toKhmerNum(COMPREHENSIVE_PRESETS.length)}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                    openSections.library ? 'rotate-0' : '-rotate-90'
                  }`}
                />
              </div>
            </button>

            {openSections.library && (
              <div className="mt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onOpenPresetModal();
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Library className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">គំរូកិច្ចតែងការទាំងអស់</span>
                  </div>
                  <span className="text-[10px] text-slate-500 tabular-nums shrink-0 ml-2">
                    {toKhmerNum(COMPREHENSIVE_PRESETS.length)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenDocumentRepository();
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">សៀវភៅពុម្ព & ឯកសារ MoEYS</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenFolderModal();
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">ថតឯកសារភ្ជាប់មេរៀន</span>
                  </div>
                  <span className="text-[10px] text-slate-400 tabular-nums shrink-0 ml-2">
                    {attachedDocsCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenMeetingModal?.('technical');
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileCheck className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">កំណត់ហេតុប្រជុំបច្ចេកទេស</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">MoEYS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenMeetingModal?.('parents');
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Users className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">កំណត់ហេតុប្រជុំអាណាព្យាបាល</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">PDF ៤ទំព័រ</span>
                </button>

                {/* Collapsible Math 7-12 Finder */}
                <div className="pt-2 mt-1 border-t border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => setIsMathSectionOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Calculator className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">រកមេរៀនគណិតវិទ្យា (៧–១២)</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] text-slate-500 tabular-nums">
                        {toKhmerNum(ALL_MATH_PRESETS.length)}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                          isMathSectionOpen ? 'rotate-0' : '-rotate-90'
                        }`}
                      />
                    </div>
                  </button>

                  {isMathSectionOpen && (
                    <div className="mt-1.5 p-2 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2">
                      {/* Grade Filter Tabs */}
                      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
                        {[
                          { id: 'all', label: 'ទាំងអស់' },
                          { id: 'ថ្នាក់ទី៧', label: 'ទី៧' },
                          { id: 'ថ្នាក់ទី៨', label: 'ទី៨' },
                          { id: 'ថ្នាក់ទី៩', label: 'ទី៩' },
                          { id: 'ថ្នាក់ទី១០', label: 'ទី១០' },
                          { id: '11_sci', label: '១១វិទ្យា' },
                          { id: '11_soc', label: '១១សង្គម' },
                          { id: '12_sci', label: '១២វិទ្យា' },
                          { id: '12_soc', label: '១២សង្គម' },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setMathFilterGrade(tab.id)}
                            className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                              mathFilterGrade === tab.id
                                ? 'bg-sky-500 text-slate-950 font-semibold'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {/* Math Search Input */}
                      <div className="relative">
                        <input
                          type="text"
                          value={mathSearchTerm}
                          onChange={(e) => setMathSearchTerm(e.target.value)}
                          placeholder="ស្វែងរកមេរៀនគណិតវិទ្យា..."
                          className="w-full text-[11px] bg-slate-950 border border-slate-800 text-slate-100 rounded-md pl-7 pr-6 py-1.5 focus:outline-none focus:border-sky-500 placeholder:text-slate-500"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-2 pointer-events-none" />
                        {mathSearchTerm && (
                          <button
                            type="button"
                            onClick={() => setMathSearchTerm('')}
                            className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-100 cursor-pointer"
                            aria-label="សម្អាតការស្វែងរកគណិតវិទ្យា"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Math Lessons Scrollable List */}
                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/80 pr-0.5">
                        {filteredMathPresets.length === 0 ? (
                          <p className="text-[11px] text-slate-400 text-center py-3">
                            មិនមានមេរៀនគណិតវិទ្យាត្រូវនឹងការស្វែងរក
                          </p>
                        ) : (
                          filteredMathPresets.slice(0, 40).map((preset) => (
                            <div key={preset.id} className="py-2 first:pt-0.5 last:pb-0.5 space-y-0.5">
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                <span className="truncate">
                                  {preset.grade} · {preset.subject.replace('គណិតវិទ្យា', 'គណិត')}
                                </span>
                                <span className="truncate max-w-[96px]">
                                  {preset.data.generalInfo.chapter.split('៖')[0]}
                                </span>
                              </div>
                              <h5 className="text-[11px] font-medium text-slate-100 line-clamp-1">
                                {preset.data.generalInfo.lessonTitle}
                              </h5>
                              <p className="text-[10px] text-slate-400 line-clamp-1">
                                {preset.data.generalInfo.subTopic}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectPreset(preset.data);
                                  onTabChange('sheet');
                                  onCloseMobile?.();
                                }}
                                className="inline-flex items-center gap-1 text-[10.5px] font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer pt-0.5"
                              >
                                <span>ផ្ទុកកិច្ចតែងការនេះ</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          ))
                        )}
                        {filteredMathPresets.length > 40 && (
                          <p className="text-[10px] text-slate-400 text-center py-2">
                            នៅសល់ {toKhmerNum(filteredMathPresets.length - 40)} មេរៀនទៀត (ប្រើប្រអប់ស្វែងរក)
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Preset Selector Dropdown */}
                <div className="pt-2 px-1">
                  <label
                    htmlFor="sidebar-quick-preset"
                    className="text-[11px] text-slate-400 font-medium flex items-center justify-between mb-1.5"
                  >
                    <span>ជ្រើសរើសគំរូរហ័ស</span>
                    <span className="text-[10px] text-slate-500">គ្រប់មុខវិជ្ជា</span>
                  </label>
                  <select
                    id="sidebar-quick-preset"
                    aria-label="ជ្រើសរើសគំរូរហ័ស"
                    className="w-full text-[11px] bg-slate-900 border border-slate-800 text-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:border-sky-500 truncate cursor-pointer"
                    onChange={(e) => {
                      const selected =
                        COMPREHENSIVE_PRESETS.find((p) => p.id === e.target.value) ||
                        ALL_MATH_PRESETS.find((p) => p.id === e.target.value);
                      if (selected) {
                        onSelectPreset(selected.data);
                        onTabChange('sheet');
                        onCloseMobile?.();
                      }
                    }}
                    value={currentPlan.id || ''}
                  >
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី៧ (២ ផ្នែក · ២២ មេរៀន — MoEYS/NGS)">
                      {MATH_PRESETS_BY_GRADE.grade7.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី៨ (១០ ជំពូក · ២៤ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade8.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី៩ (១១ ជំពូក · ២៥ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade9.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី១០ (៨ ជំពូក · ២០ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade10.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ (៦ ជំពូក · ១៨ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade11Sci.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី១១ សង្គម (៥ ជំពូក · ១៤ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade11Soc.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ (៧ ជំពូក · ១៩ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade12Sci.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="គណិតវិទ្យា ថ្នាក់ទី១២ សង្គម (៥ ជំពូក · ១២ មេរៀន)">
                      {MATH_PRESETS_BY_GRADE.grade12Soc.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)">
                      {COMPREHENSIVE_PRESETS.filter((p) => p.category === 'skun_ngs').map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="បឋមសិក្សា (ថ្នាក់ទី១ ដល់ ទី៦)">
                      {COMPREHENSIVE_PRESETS.filter((p) => p.category === 'primary').map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="អនុវិទ្យាល័យ · មុខវិជ្ជាដទៃ">
                      {COMPREHENSIVE_PRESETS.filter(
                        (p) =>
                          p.category === 'lower_secondary' &&
                          p.subject !== 'គណិតវិទ្យា' &&
                          !p.id.startsWith('lower-math-7') &&
                          !p.id.startsWith('math-curriculum-')
                      ).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="វិទ្យាល័យ · មុខវិជ្ជាដទៃ">
                      {COMPREHENSIVE_PRESETS.filter(
                        (p) =>
                          p.category === 'upper_secondary' &&
                          !p.subject.includes('គណិតវិទ្យា') &&
                          !p.id.startsWith('math-curriculum-')
                      ).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* =========================================================
             ៥. ការនាំចេញ & បោះពុម្ព (EXPORT & PRINT)
             ========================================================= */}
          <div className="pt-2 pb-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => toggleSection('export')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <span>៥. ការនាំចេញ & បោះពុម្ព</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                  openSections.export ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            {openSections.export && (
              <div className="mt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onPrint();
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Printer className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">បោះពុម្ព / រក្សាទុកជា PDF</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDownloadHtml();
                    onCloseMobile?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-900 hover:text-slate-100 font-medium transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Download className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">ទាញយកជាឯកសារ HTML</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0 ml-2">Offline</span>
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Pinned Compact Footer Utility Bar */}
        <div className="px-3 py-2.5 border-t border-slate-800/90 shrink-0 bg-slate-950 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenSupabaseModal();
              onCloseMobile?.();
            }}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isSupabaseConnected
                ? 'bg-slate-900 border-emerald-800/70 text-emerald-300 hover:bg-slate-800'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title={isSupabaseConnected ? 'Supabase បានភ្ជាប់ជោគជ័យ' : 'កំណត់ការភ្ជាប់ Supabase Cloud'}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isSupabaseConnected ? 'Cloud · ភ្ជាប់' : 'Cloud DB'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
            title={theme === 'dark' ? 'ប្តូរទៅផ្ទៃពន្លឺ' : 'ប្តូរទៅផ្ទៃងងឹត'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">ផ្ទៃពន្លឺ</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">ផ្ទៃងងឹត</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}

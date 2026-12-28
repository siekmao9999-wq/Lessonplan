'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  BookOpen,
  Users,
  GraduationCap,
  Clock,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Sparkles,
  School,
  FileText,
  Lock,
  Coins,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  FolderOpen,
  Filter,
  Check,
  RotateCcw,
  ShieldCheck,
  FileCheck,
  Wrench,
  Compass,
  HeartHandshake,
  Scale,
  Atom,
  Globe2,
  ArrowLeft,
  Folder,
  Search,
} from 'lucide-react';
import { COMPREHENSIVE_PRESETS } from '@/lib/presets';
import { PRIMARY_GRADES, LOWER_SECONDARY_GRADES } from '@/lib/curriculum';
import { MOEYS_GRADE_RESOURCES } from '@/lib/grade-resources';
import { DEFAULT_WORKSPACE_FOLDERS } from '@/lib/workspace-folders';
import { LessonPlanData } from '@/types/lesson-plan';
import { UserProfile, ManagedLessonPlanRecord } from '@/types/auth';
import { MeetingMinutesModal, MeetingType } from '@/components/MeetingMinutesModal';

export type LevelGroupId = 'skun_ngs' | 'primary' | 'lower_secondary' | 'upper_secondary';

export const LEVEL_GROUPS: {
  id: LevelGroupId;
  title: string;
  shortTitle: string;
  icon: string;
  badgeColor: string;
  bgGradient: string;
  borderColor: string;
  description: string;
  grades: string[];
}[] = [
  {
    id: 'skun_ngs',
    title: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)',
    shortTitle: 'វិទ្យាល័យ ស្គន់ (NGS)',
    icon: '⭐',
    badgeColor: 'bg-amber-400 text-slate-950 font-black',
    bgGradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
    borderColor: 'border-amber-400/40 hover:border-amber-400',
    description: 'ថ្នាក់ទី១០ (រូប/គណិត/គីមី/ជីវៈ STEM)',
    grades: ['ថ្នាក់ទី១០', 'ថ្នាក់ទី១១', 'ថ្នាក់ទី១២'],
  },
  {
    id: 'primary',
    title: 'កម្រិតបឋមសិក្សា (ថ្នាក់ទី១ ដល់ ទី៦)',
    shortTitle: 'បឋមសិក្សា (ថ្នាក់ទី១-៦)',
    icon: '🎒',
    badgeColor: 'bg-emerald-500 text-white font-bold',
    bgGradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    borderColor: 'border-emerald-400/40 hover:border-emerald-400',
    description: 'ភាសាខ្មែរ គណិតវិទ្យា មូលដ្ឋានគ្រឹះ',
    grades: PRIMARY_GRADES,
  },
  {
    id: 'lower_secondary',
    title: 'កម្រិតអនុវិទ្យាល័យ (ថ្នាក់ទី៧ ដល់ ទី៩)',
    shortTitle: 'អនុវិទ្យាល័យ (ថ្នាក់ទី៧-៩)',
    icon: '📗',
    badgeColor: 'bg-blue-500 text-white font-bold',
    bgGradient: 'from-blue-500/20 via-sky-500/10 to-transparent',
    borderColor: 'border-blue-400/40 hover:border-blue-400',
    description: 'ត្រៀមប្រឡងឌីប្លូម និងស្ទង់សមត្ថភាព',
    grades: LOWER_SECONDARY_GRADES,
  },
  {
    id: 'upper_secondary',
    title: 'កម្រិតវិទ្យាល័យ (ថ្នាក់ទី១០ ដល់ ទី១២)',
    shortTitle: 'វិទ្យាល័យ (ថ្នាក់ទី១០-១២)',
    icon: '🎓',
    badgeColor: 'bg-purple-500 text-white font-bold',
    bgGradient: 'from-purple-500/20 via-fuchsia-500/10 to-transparent',
    borderColor: 'border-purple-400/40 hover:border-purple-400',
    description: 'វិទ្យាសាស្ត្រពិត & វិទ្យាសាស្ត្រសង្គម (បាក់ឌុប BacII)',
    grades: ['ថ្នាក់ទី១០', 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ', 'ថ្នាក់ទី១១ សង្គម', 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ', 'ថ្នាក់ទី១២ សង្គម'],
  },
];

interface SchoolDashboardViewProps {
  onSelectGrade?: (grade: string) => void;
  onSelectPreset?: (plan: LessonPlanData) => void;
  onNavigateToTab?: (tab: 'sheet' | 'form') => void;
  allUsers?: UserProfile[];
  managedPlans?: ManagedLessonPlanRecord[];
  currentPlan?: LessonPlanData;
  onOpenDocumentRepository?: (grade?: string) => void;
  onOpenPresetModal?: () => void;
  onOpenCurriculumWizard?: () => void;
  showSidebar?: boolean;
}

// Helper to convert Arabic digits to Khmer digits
export function toKhmerNum(num: number | string): string {
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).replace(/[0-9]/g, (d) => khmerDigits[parseInt(d, 10)]);
}

export function SchoolDashboardView({
  onSelectGrade,
  onSelectPreset,
  onNavigateToTab,
  allUsers = [],
  managedPlans = [],
  currentPlan,
  onOpenDocumentRepository,
  onOpenPresetModal,
  onOpenCurriculumWizard,
  showSidebar = false,
}: SchoolDashboardViewProps) {
  // Time period filter state (Today, This Week, This Month, This Year)
  const [timePeriod, setTimePeriod] = useState<'today' | 'week' | 'month' | 'year'>('month');

  // Meeting Minutes Modal State
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [activeMeetingType, setActiveMeetingType] = useState<MeetingType>('monthly');

  // Accordion open/close state for the left sidebar menu (modeled on the red box)
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    grades: true,
    documents: true,
    meetings: true,
    subjects: false,
    curriculum: false,
    presets: false,
    teachers: false,
    review: false,
    schedules: false,
    tools: false,
  });

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Selected Subject filter
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string | null>(null);

  // Hovered Chart elements
  const [hoveredPieIndex, setHoveredPieIndex] = useState<number | null>(null);

  // Refresh feedback animation
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  // Level Groups Navigation State (4 Groups from the red box moved to left side)
  const [selectedLevelGroup, setSelectedLevelGroup] = useState<LevelGroupId | null>(null);
  const [groupGradeFilter, setGroupGradeFilter] = useState<string>('all');
  const [groupSearchQuery, setGroupSearchQuery] = useState<string>('');

  const activeLevelGroupDef = useMemo(() => {
    return LEVEL_GROUPS.find((g) => g.id === selectedLevelGroup) || null;
  }, [selectedLevelGroup]);

  const filteredGroupPresets = useMemo(() => {
    if (!selectedLevelGroup) return [];
    return COMPREHENSIVE_PRESETS.filter((p) => {
      const matchCategory =
        selectedLevelGroup === 'skun_ngs'
          ? p.category === 'skun_ngs' || (p.school && p.school.includes('ស្គន់'))
          : p.category === selectedLevelGroup;

      const matchGrade =
        groupGradeFilter === 'all' || p.grade === groupGradeFilter;

      const q = groupSearchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subject.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.data.generalInfo.lessonTitle && p.data.generalInfo.lessonTitle.toLowerCase().includes(q));

      return matchCategory && matchGrade && matchQuery;
    });
  }, [selectedLevelGroup, groupGradeFilter, groupSearchQuery]);

  // Real data calculations
  const totalTeachers = Math.max(allUsers.length || 0, 35);
  const femaleTeachers = Math.round(totalTeachers * 0.44);
  const totalPresets = COMPREHENSIVE_PRESETS.length;
  const approvedPlans = managedPlans.filter((p) => p.status === 'approved').length;

  // 4 School Meeting Minutes Cards (Monthly, Technical, Parents, Discipline)
  const dashboardCards = useMemo(() => [
    // 1. Meeting Minutes: ប្រជុំប្រចាំខែ
    {
      id: 'meet_monthly',
      type: 'meeting' as const,
      meetingType: 'monthly' as MeetingType,
      title: 'កំណត់ហេតុប្រជុំ',
      tag: 'ប្រចាំខែ',
      value: '១២ លើក/ឆ្នាំ',
      sub: 'បូកសរុបការងារ & ទិសដៅបន្ត',
      countLabel: 'បើកកំណត់ហេតុ',
      icon: Calendar,
      badge: 'ប្រជុំខែ',
      theme: {
        cardBorder: 'hover:border-emerald-400',
        iconBg: 'bg-emerald-600 text-white shadow-emerald-500/30',
        activeRing: 'border-emerald-500 ring-2 ring-emerald-500/20',
      },
    },
    // 10. Meeting Minutes: ប្រជុំបច្ចេកទេស
    {
      id: 'meet_technical',
      type: 'meeting' as const,
      meetingType: 'technical' as MeetingType,
      title: 'ប្រជុំបច្ចេកទេស',
      tag: 'មុខវិជ្ជា/គរុកោសល្យ',
      value: '២ លើក/ខែ',
      sub: 'វិធីសាស្ត្រ & កិច្ចតែងការ ៥ជំហាន',
      countLabel: 'បើកកំណត់ហេតុ',
      icon: Compass,
      badge: 'បច្ចេកទេស',
      theme: {
        cardBorder: 'hover:border-sky-400',
        iconBg: 'bg-sky-600 text-white shadow-sky-500/30',
        activeRing: 'border-sky-500 ring-2 ring-sky-500/20',
      },
    },
    // 11. Meeting Minutes: ប្រជុំអាណាព្យាបាលសិស្ស
    {
      id: 'meet_parents',
      type: 'meeting' as const,
      meetingType: 'parents' as MeetingType,
      title: 'ប្រជុំអាណាព្យាបាល',
      tag: 'សមាគមមាតាបិតា',
      value: '៣ លើក/ឆ្នាំ',
      sub: 'លទ្ធផលសិក្សា & វិន័យសិស្ស',
      countLabel: 'បើកកំណត់ហេតុ',
      icon: HeartHandshake,
      badge: 'អាណាព្យាបាល',
      theme: {
        cardBorder: 'hover:border-amber-400',
        iconBg: 'bg-amber-600 text-white shadow-amber-500/30',
        activeRing: 'border-amber-500 ring-2 ring-amber-500/20',
      },
    },
    // 12. Meeting Minutes: ក្រុមប្រឹក្សាវិន័យ & រដ្ឋបាល
    {
      id: 'meet_discipline',
      type: 'meeting' as const,
      meetingType: 'discipline' as MeetingType,
      title: 'ក្រុមប្រឹក្សាវិន័យ',
      tag: 'វិសាមញ្ញ/សីលធម៌',
      value: '៤ លើក/ឆ្នាំ',
      sub: 'បទបញ្ជាផ្ទៃក្នុង & សីលធម៌សិស្ស',
      countLabel: 'បើកកំណត់ហេតុ',
      icon: ShieldCheck,
      badge: 'វិន័យ',
      theme: {
        cardBorder: 'hover:border-red-400',
        iconBg: 'bg-red-600 text-white shadow-red-500/30',
        activeRing: 'border-red-500 ring-2 ring-red-500/20',
      },
    },
  ], []);

  // Deduplicated document/file counts per grade (Grades 1–12) from official repository & default workspace folders
  const gradeDocumentSummary = useMemo(() => {
    const ALL_12_GRADES = [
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

    const byGrade: Record<string, { fileCount: number; pdfCount: number }> = {};
    for (const g of ALL_12_GRADES) {
      byGrade[g] = { fileCount: 0, pdfCount: 0 };
    }

    const seenKeys = new Map<string, Set<string>>();
    const addEntry = (targetGrade: string, key: string, isPdf: boolean) => {
      if (!byGrade[targetGrade]) return;
      if (!seenKeys.has(targetGrade)) seenKeys.set(targetGrade, new Set());
      const bucket = seenKeys.get(targetGrade)!;
      if (bucket.has(key)) return;
      bucket.add(key);
      byGrade[targetGrade].fileCount += 1;
      if (isPdf) byGrade[targetGrade].pdfCount += 1;
    };

    const normalizeGrade = (raw: string): string | null => {
      if (raw.startsWith('ថ្នាក់ទី១២')) return 'ថ្នាក់ទី១២';
      if (raw.startsWith('ថ្នាក់ទី១១')) return 'ថ្នាក់ទី១១';
      if (ALL_12_GRADES.includes(raw)) return raw;
      return null;
    };

    for (const res of MOEYS_GRADE_RESOURCES) {
      const g = normalizeGrade(res.grade);
      if (!g) continue;
      const key = res.fileUrl || res.title;
      addEntry(g, key, res.fileType === 'pdf');
    }

    for (const folder of DEFAULT_WORKSPACE_FOLDERS) {
      for (const file of folder.files) {
        const g = file.grade ? normalizeGrade(file.grade) : null;
        if (!g) continue;
        const key = file.fileUrl || file.title;
        addEntry(g, key, file.fileType === 'pdf');
      }
    }

    const totalFiles = ALL_12_GRADES.reduce((sum, g) => sum + byGrade[g].fileCount, 0);
    const totalPdfs = ALL_12_GRADES.reduce((sum, g) => sum + byGrade[g].pdfCount, 0);

    return {
      byGrade,
      totalFiles,
      totalPdfs,
      sharedGuideCount: MOEYS_GRADE_RESOURCES.filter((r) => r.grade === 'គ្រប់កម្រិតថ្នាក់').length,
    };
  }, []);

  // Subjects Proportion Data
  const subjectDistribution = [
    { name: 'គណិតវិទ្យា', hours: 16, color: '#8b5cf6', percent: 18 },
    { name: 'រូបវិទ្យា', hours: 12, color: '#0ea5e9', percent: 14 },
    { name: 'គីមីវិទ្យា', hours: 12, color: '#ec4899', percent: 14 },
    { name: 'ជីវវិទ្យា', hours: 12, color: '#ef4444', percent: 14 },
    { name: 'ភាសាខ្មែរ', hours: 16, color: '#f59e0b', percent: 18 },
    { name: 'ភាសាអង់គ្លេស', hours: 14, color: '#06b6d4', percent: 15 },
    { name: 'ប្រវត្តិវិទ្យា', hours: 10, color: '#f97316', percent: 11 },
    { name: 'ភូមិវិទ្យា', hours: 10, color: '#10b981', percent: 11 },
  ];

  // SVG Pie chart calculation
  const totalPieHours = subjectDistribution.reduce((acc, s) => acc + s.hours, 0);
  let cumulativeAngle = 0;
  const pieSlices = subjectDistribution.map((item, index) => {
    const angle = (item.hours / totalPieHours) * 360;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle += angle;

    const r = 80;
    const cx = 100;
    const cy = 100;
    const startRad = ((startAngle - 90) * Math.PI) / 180;
    const endRad = ((endAngle - 90) * Math.PI) / 180;

    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);

    const largeArc = angle > 180 ? 1 : 0;
    const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return {
      ...item,
      pathData,
      startAngle,
      endAngle,
      index,
    };
  });



  return (
    <div className={`w-full ${showSidebar ? 'flex flex-col lg:flex-row gap-6 items-start' : 'space-y-6'} font-sans`}>
      {/* 1. LEFT SIDEBAR MENU (Optional if AppSidebar is not present) */}
      {showSidebar && (
        <aside className="w-full lg:w-80 shrink-0 bg-[#1c244b] text-white rounded-2xl shadow-xl p-3 sm:p-4 border border-[#2b356d] transition-all">
        {selectedLevelGroup !== null ? (
          /* =========================================================
             SUB-FUNCTIONS VIEW (មុខងារបន្តទៀតប្រចាំក្រុម + ប៊ូតុងត្រឡប់ក្រោយ)
             ========================================================= */
          <div className="space-y-3">
            {/* 1. Back Button (ប៊ូតុងត្រឡប់ក្រោយ) */}
            <button
              type="button"
              onClick={() => {
                setSelectedLevelGroup(null);
                setGroupGradeFilter('all');
                setGroupSearchQuery('');
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/25 to-orange-500/20 hover:from-amber-500/35 hover:to-orange-500/30 text-amber-300 border-2 border-amber-400/50 font-bold text-xs shadow-md transition cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4 text-amber-400 group-hover:-translate-x-1 transition-transform" />
                <span>« ត្រឡប់ក្រោយ (Back to Groups)</span>
              </div>
              <span className="text-[10px] bg-black/50 text-amber-300 px-2 py-0.5 rounded-md font-semibold">
                បញ្ជីក្រុមមេ
              </span>
            </button>

            {/* 2. Group Header Banner */}
            {activeLevelGroupDef && (
              <div
                className={`p-3 rounded-xl border bg-gradient-to-r ${activeLevelGroupDef.bgGradient} ${activeLevelGroupDef.borderColor}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl p-1.5 bg-black/40 rounded-xl">
                    {activeLevelGroupDef.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-xs text-white truncate">
                      {activeLevelGroupDef.title}
                    </h3>
                    <p className="text-[10px] text-slate-300">
                      {activeLevelGroupDef.description}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 3. Sub-function 1: Grade Filter Chips (ជ្រើសរើសថ្នាក់) */}
            <div className="p-2.5 rounded-xl bg-black/25 border border-white/10">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1.5 px-0.5">
                <span>ជ្រើសរើសថ្នាក់ (Grade Filter)៖</span>
                {groupGradeFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setGroupGradeFilter('all')}
                    className="text-[10px] text-amber-400 hover:underline cursor-pointer"
                  >
                    ទាំងអស់ ✕
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setGroupGradeFilter('all');
                  }}
                  className={`px-2 py-0.8 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    groupGradeFilter === 'all'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  ទាំងអស់
                </button>
                {activeLevelGroupDef?.grades.map((grd) => {
                  const isSel = groupGradeFilter === grd;
                  return (
                    <button
                      key={grd}
                      type="button"
                      onClick={() => {
                        setGroupGradeFilter(grd);
                        onSelectGrade?.(grd);
                      }}
                      className={`px-2 py-0.8 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        isSel
                          ? 'bg-amber-400 text-slate-950 shadow-xs'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {grd.replace('ថ្នាក់ទី', 'ទី')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Sub-function 2: Quick Action Buttons */}
            <div className="grid grid-cols-1 gap-1.5">
              {onOpenDocumentRepository && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenDocumentRepository(
                      groupGradeFilter !== 'all'
                        ? groupGradeFilter
                        : activeLevelGroupDef?.grades[0]
                    )
                  }
                  className="w-full text-left p-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold flex items-center justify-between transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">
                      សៀវភៅពុម្ព & ឯកសារ (
                      {groupGradeFilter !== 'all' ? groupGradeFilter : 'កម្រិតនេះ'}
                      )
                    </span>
                  </span>
                  <span className="text-indigo-400 text-[10px]">&rarr;</span>
                </button>
              )}

              {groupGradeFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectGrade?.(groupGradeFilter);
                    onNavigateToTab?.('sheet');
                  }}
                  className="w-full text-left p-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center justify-between transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">
                      ចូលធ្វើកិច្ចតែងការ ({groupGradeFilter})
                    </span>
                  </span>
                  <span className="text-emerald-400 text-[10px]">&rarr;</span>
                </button>
              )}
            </div>

            {/* 5. Sub-function 3: Search within this group */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={groupSearchQuery}
                onChange={(e) => setGroupSearchQuery(e.target.value)}
                placeholder="ស្វែងរកគំរូក្នុងក្រុមនេះ..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-black/30 border border-white/10 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* 6. Sub-function 4: Presets List with 1-Click Load */}
            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold px-0.5">
                <span>
                  គំរូកិច្ចតែងការ ({toKhmerNum(filteredGroupPresets.length)})
                </span>
                <span className="text-[10px] text-amber-300">ចុចផ្ទុកភ្លាមៗ</span>
              </div>

              {filteredGroupPresets.map((preset) => (
                <div
                  key={preset.id}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/50 transition-all flex flex-col justify-between gap-1.5 group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {preset.subject} • {preset.grade}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[100px]">
                        {preset.data.generalInfo.duration}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white group-hover:text-amber-200 transition line-clamp-2">
                      {preset.data.generalInfo.lessonTitle}
                    </h4>
                    {preset.data.generalInfo.subTopic && (
                      <p className="text-[10px] text-slate-300 line-clamp-1 mt-0.5">
                        {preset.data.generalInfo.subTopic}
                      </p>
                    )}
                    <div className="mt-1 text-[10px] text-emerald-300 flex items-center gap-1 truncate">
                      <span>🎯</span>
                      <span className="truncate">
                        {preset.data.generalInfo.strategy ||
                          preset.data.generalInfo.methodology}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectPreset?.(preset.data);
                      onNavigateToTab?.('sheet');
                    }}
                    className="w-full mt-1 py-1.5 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <span>ផ្ទុកកិច្ចតែងការនេះ</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {filteredGroupPresets.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  <p>មិនមានគំរូដែលត្រូវនឹងការស្វែងរកឡើយ</p>
                  <button
                    type="button"
                    onClick={() => {
                      setGroupGradeFilter('all');
                      setGroupSearchQuery('');
                    }}
                    className="mt-2 text-amber-400 underline font-bold cursor-pointer"
                  >
                    បង្ហាញទាំងអស់ឡើងវិញ
                  </button>
                </div>
              )}
            </div>

            {/* 7. Bottom Back Button */}
            <div className="pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setSelectedLevelGroup(null);
                  setGroupGradeFilter('all');
                  setGroupSearchQuery('');
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>« ត្រឡប់ទៅបញ្ជីក្រុមមេ</span>
              </button>
            </div>
          </div>
        ) : (
          /* =========================================================
             ROOT VIEW (៤ ក្រុមធំៗ + ម៉ឺនុយទូទៅ)
             ========================================================= */
          <>
            {/* Top Active Highlight Button (Orange/Amber) */}
            <button
              type="button"
              onClick={() => {
                setSelectedSubjectFilter(null);
              }}
              className="w-full mb-3 flex items-center justify-between px-3.5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-lg transition-all cursor-pointer transform hover:scale-[1.01]"
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-slate-950 shrink-0" />
                <span className="tracking-wide">ផ្ទាំងគ្រប់គ្រងចម្បង</span>
              </div>
              <span className="w-2 h-2 rounded-full bg-slate-950/70 animate-ping" />
            </button>

            {/* ៤ ក្រុមធំៗ៖ កម្រិតសាលា & គំរូកិច្ចតែងការ (ផ្លាស់ប្តូរពីប្រអប់ក្រហមផ្ដេកមកខាងឆ្វេង) */}
            <div className="mb-3.5 p-2.5 rounded-2xl bg-black/25 border border-white/10 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                  <School className="w-3.5 h-3.5 text-amber-400" />
                  <span>កម្រិតសាលា & គំរូកិច្ចតែងការ</span>
                </span>
                <span className="text-[10px] text-slate-400 font-semibold bg-white/10 px-1.5 py-0.5 rounded">
                  ៤ ក្រុម
                </span>
              </div>

              <div className="space-y-1.5">
                {LEVEL_GROUPS.map((grp) => {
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
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer bg-gradient-to-r ${grp.bgGradient} ${grp.borderColor} hover:bg-white/10 group flex items-center justify-between shadow-xs`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0 p-1 rounded-lg bg-black/30">
                          {grp.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-white truncate group-hover:text-amber-200 transition">
                            {grp.shortTitle}
                          </div>
                          <p className="text-[10px] text-slate-300 truncate">
                            {grp.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-md ${grp.badgeColor}`}
                        >
                          {toKhmerNum(count)} គំរូ
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  );
                })}

                {/* All Presets Modal Link */}
                {onOpenPresetModal && (
                  <button
                    type="button"
                    onClick={onOpenPresetModal}
                    className="w-full py-2 px-2.5 text-left text-[11px] font-bold text-sky-300 hover:text-white hover:bg-white/10 rounded-xl transition flex items-center justify-between cursor-pointer border border-sky-500/20"
                  >
                    <span className="flex items-center gap-1.5">
                      <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
                      <span>
                        មើលគំរូទាំងអស់ ({toKhmerNum(COMPREHENSIVE_PRESETS.length)}{' '}
                        គំរូ)
                      </span>
                    </span>
                    <span className="text-sky-400 font-bold">&rarr;</span>
                  </button>
                )}
              </div>
            </div>

            {/* Accordion Menu Group List with '<' Chevron Indicators */}
            <div className="space-y-1.5 text-xs">


          {/* Menu Item 2: បណ្ណាល័យសៀវភៅពុម្ព & ឯកសារ (MoEYS Grade-Level Repository) */}
          <div className="rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <button
              type="button"
              onClick={() => toggleAccordion('documents')}
              className="w-full flex items-center justify-between px-3 py-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer font-bold"
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>សៀវភៅពុម្ព & ឯកសារ</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  MoEYS
                </span>
                <ChevronLeft
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    openAccordions.documents ? '-rotate-90 text-indigo-400' : ''
                  }`}
                />
              </div>
            </button>

            {openAccordions.documents && (
              <div className="px-2 py-1.5 bg-black/20 space-y-1 text-[11px] border-t border-white/5">
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('all')}
                  className="w-full text-left px-2.5 py-1.5 text-indigo-200 hover:bg-white/10 rounded flex justify-between items-center font-bold"
                >
                  <span>📚 បើកបណ្ណាល័យទាំងអស់</span>
                  <span className="text-[10px] text-indigo-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('ថ្នាក់ទី១០')}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>📖 ថ្នាក់ទី១០ (គណិត/រូប/គីមី...)</span>
                  <span className="text-[10px] text-sky-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ')}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>🔬 ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ</span>
                  <span className="text-[10px] text-indigo-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('ថ្នាក់ទី១១ សង្គម')}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>🌏 ថ្នាក់ទី១១ សង្គម</span>
                  <span className="text-[10px] text-teal-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ')}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>🎓 ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ (BacII)</span>
                  <span className="text-[10px] text-purple-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('ថ្នាក់ទី១២ សង្គម')}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>📜 ថ្នាក់ទី១២ សង្គម (BacII)</span>
                  <span className="text-[10px] text-amber-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDocumentRepository?.('គ្រប់កម្រិតថ្នាក់')}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>🧭 សៀវភៅណែនាំគ្រូ (Pedagogy)</span>
                  <span className="text-[10px] text-emerald-400">&rarr;</span>
                </button>
              </div>
            )}
          </div>

          {/* Menu Item 3: កំណត់ហេតុប្រជុំនានា (Meeting Minutes) */}
          <div className="rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <button
              type="button"
              onClick={() => toggleAccordion('meetings')}
              className="w-full flex items-center justify-between px-3 py-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer font-bold"
            >
              <div className="flex items-center gap-2.5">
                <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>កំណត់ហេតុប្រជុំនានា</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ៤ ផ្នែក
                </span>
                <ChevronLeft
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    openAccordions.meetings ? '-rotate-90 text-emerald-400' : ''
                  }`}
                />
              </div>
            </button>

            {openAccordions.meetings && (
              <div className="px-2 py-1.5 bg-black/20 space-y-1 text-[11px] border-t border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMeetingType('monthly');
                    setIsMeetingModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>📅 ប្រជុំបូកសរុបប្រចាំខែ</span>
                  <span className="text-[10px] text-emerald-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMeetingType('technical');
                    setIsMeetingModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>⚙️ ប្រជុំបច្ចេកទេសមុខវិជ្ជា</span>
                  <span className="text-[10px] text-sky-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMeetingType('parents');
                    setIsMeetingModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>👨‍👩‍👧‍👦 ប្រជុំអាណាព្យាបាលសិស្ស</span>
                  <span className="text-[10px] text-amber-400">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMeetingType('discipline');
                    setIsMeetingModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded flex justify-between items-center"
                >
                  <span>⚖️ ក្រុមប្រឹក្សាវិន័យ & សីលធម៌</span>
                  <span className="text-[10px] text-rose-400">&rarr;</span>
                </button>
              </div>
            )}
          </div>

          {/* Menu Item 3: មុខវិជ្ជាបង្រៀន (១៥ មុខវិជ្ជា) */}
          <div className="rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <button
              type="button"
              onClick={() => toggleAccordion('subjects')}
              className="w-full flex items-center justify-between px-3 py-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer font-bold"
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                <span>មុខវិជ្ជាបង្រៀន</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  ១៥
                </span>
                <ChevronLeft
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    openAccordions.subjects ? '-rotate-90 text-sky-400' : ''
                  }`}
                />
              </div>
            </button>

            {openAccordions.subjects && (
              <div className="px-2 py-1.5 bg-black/20 space-y-1 text-[11px] border-t border-white/5">
                {[
                  'គណិតវិទ្យា',
                  'រូបវិទ្យា',
                  'គីមីវិទ្យា',
                  'ជីវវិទ្យា',
                  'ភាសាខ្មែរ',
                  'ភាសាអង់គ្លេស',
                  'ប្រវត្តិវិទ្យា',
                  'ភូមិវិទ្យា',
                  'ព័ត៌មានវិទ្យា ICT',
                ].map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubjectFilter(sub)}
                    className={`w-full flex items-center justify-between px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      selectedSubjectFilter === sub
                        ? 'bg-sky-500/20 text-sky-300 font-bold border border-sky-500/40'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span>{sub}</span>
                    <span className="text-[10px] text-slate-400">មេរៀន</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Menu Item 4: កម្មវិធីសិក្សា & បន្ទុកម៉ោង */}
          <div className="rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <button
              type="button"
              onClick={() => toggleAccordion('curriculum')}
              className="w-full flex items-center justify-between px-3 py-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer font-bold"
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>កម្មវិធីសិក្សា & ម៉ោង</span>
              </div>
              <ChevronLeft
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  openAccordions.curriculum ? '-rotate-90 text-emerald-400' : ''
                }`}
              />
            </button>

            {openAccordions.curriculum && (
              <div className="px-2 py-1.5 bg-black/20 space-y-1 text-[11px] border-t border-white/5">
                <div className="px-2.5 py-1 text-slate-300 flex justify-between">
                  <span>បន្ទុកម៉ោងសរុប</span>
                  <span className="font-bold text-emerald-300">១៧៦ ម៉ោង</span>
                </div>
                <div className="px-2.5 py-1 text-slate-300 flex justify-between">
                  <span>ម៉ោងកាតព្វកិច្ច</span>
                  <span className="font-bold text-emerald-300">៣៨៤ ម៉ោង</span>
                </div>
                <div className="px-2.5 py-1 text-slate-300 flex justify-between">
                  <span>ម៉ោងបន្ថែមសរុប</span>
                  <span className="font-bold text-amber-300">៣៦ ម៉ោង</span>
                </div>
              </div>
            )}
          </div>

          {/* Menu Item 5: គ្រូបង្រៀន & គណនី (Teachers) */}
          <div className="rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <button
              type="button"
              onClick={() => toggleAccordion('teachers')}
              className="w-full flex items-center justify-between px-3 py-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer font-bold"
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>គ្រូបង្រៀន & គណនី</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {toKhmerNum(totalTeachers)} នាក់
                </span>
                <ChevronLeft
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    openAccordions.teachers ? '-rotate-90 text-emerald-400' : ''
                  }`}
                />
              </div>
            </button>

            {openAccordions.teachers && (
              <div className="px-2 py-1.5 bg-black/20 space-y-1 text-[11px] border-t border-white/5">
                <div className="px-2.5 py-1 text-slate-300 flex justify-between">
                  <span>គ្រូប្រុស</span>
                  <span className="font-bold text-white">
                    {toKhmerNum(totalTeachers - femaleTeachers)} នាក់
                  </span>
                </div>
                <div className="px-2.5 py-1 text-slate-300 flex justify-between">
                  <span>គ្រូស្រី</span>
                  <span className="font-bold text-pink-300">
                    {toKhmerNum(femaleTeachers)} នាក់
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Menu Item 6: ការត្រួតពិនិត្យ & វាយតម្លៃ (Review & Approval) */}
          <div className="rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <button
              type="button"
              onClick={() => toggleAccordion('review')}
              className="w-full flex items-center justify-between px-3 py-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer font-bold"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
                <span>ការត្រួតពិនិត្យ & អនុម័ត</span>
              </div>
              <ChevronLeft
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  openAccordions.review ? '-rotate-90 text-rose-400' : ''
                }`}
              />
            </button>

            {openAccordions.review && (
              <div className="px-2 py-1.5 bg-black/20 space-y-1 text-[11px] border-t border-white/5">
                <div className="px-2.5 py-1 text-emerald-300 flex justify-between">
                  <span>បានអនុម័ត</span>
                  <span className="font-bold">{toKhmerNum(approvedPlans)}</span>
                </div>
                <div className="px-2.5 py-1 text-amber-300 flex justify-between">
                  <span>រង់ចាំពិនិត្យ</span>
                  <span className="font-bold">
                    {toKhmerNum(
                      managedPlans.filter((p) => p.status === 'submitted').length
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

            {/* Bottom Orange Button with '<' Arrow Indicator */}
            <div className="mt-5 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => onNavigateToTab?.('sheet')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  <span>ចូលរៀបចំកិច្ចតែងការ</span>
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-950 font-black" />
              </button>
            </div>
          </>
        )}
      </aside>
      )}

      {/* 2. MAIN DASHBOARD CONTENT AREA */}
      <div className="flex-1 w-full space-y-5">
        {/* Top Header Filter Bar (Today | This Week | This Month | This Year + Refresh) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          {/* Time Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTimePeriod('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                timePeriod === 'today'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              ថ្ងៃនេះ (Today)
            </button>
            <button
              type="button"
              onClick={() => setTimePeriod('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                timePeriod === 'week'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              សប្តាហ៍នេះ (This Week)
            </button>
            <button
              type="button"
              onClick={() => setTimePeriod('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                timePeriod === 'month'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs ring-1 ring-amber-500/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              ខែនេះ (This Month)
            </button>
            <button
              type="button"
              onClick={() => setTimePeriod('year')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                timePeriod === 'year'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              ឆ្នាំនេះ (This Year)
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              className={`p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer ${
                isRefreshing ? 'animate-spin' : ''
              }`}
              title="ធ្វើបច្ចុប្បន្នភាពទិន្នន័យ"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Active School Badge & Clear Filter */}
          <div className="flex items-center gap-2">
            {selectedSubjectFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubjectFilter(null);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold transition hover:bg-amber-100"
              >
                បង្ហាញទាំងអស់ ✕
              </button>
            )}

            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <School className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="font-bold">វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS)</span>
            </div>

            {onOpenCurriculumWizard && (
              <button
                type="button"
                onClick={onOpenCurriculumWizard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-xs hover:brightness-105 transition cursor-pointer"
              >
                <span>🎯</span>
                <span>រើសមេរៀន ៥ ជំហាន (MoEYS)</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. MEETING MINUTES CARDS GRID (4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {dashboardCards.map((card) => {
            return (
              <div
                key={card.id}
                onClick={() => {
                  setActiveMeetingType(card.meetingType);
                  setIsMeetingModalOpen(true);
                }}
                className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group relative"
              >
                {/* Left Large Rounded Squircle Icon Box */}
                <div
                  className={`w-14 h-14 rounded-2xl ${card.theme.iconBg} flex flex-col items-center justify-center shrink-0 shadow-md transform group-hover:scale-105 transition-transform`}
                >
                  {card.icon && <card.icon className="w-6 h-6 drop-shadow-xs" />}
                  <span className="text-[8px] font-bold mt-0.5 opacity-90">
                    {card.badge}
                  </span>
                </div>

                {/* Right Card Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition truncate">
                      {card.title}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-semibold shrink-0">
                      {card.tag}
                    </span>
                  </div>

                  <div className="font-black text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5 tracking-tight truncate">
                    {card.value}
                  </div>

                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {card.sub}
                    </span>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0 flex items-center gap-0.5">
                      {card.countLabel} &rarr;
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 5. VISUAL ANALYTICS SECTION (Two High-Fidelity Charts) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT ~7 COLS: ឯកសារតាមកម្រិតថ្នាក់ (ថ្នាក់ទី១ – ទី១២) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-xs" />
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                      ឯកសារតាមកម្រិតថ្នាក់ (ទី១ – ទី១២)
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    ចុចលើថតកម្រិតថ្នាក់ណាមួយដើម្បីបើកមើលសៀវភៅពុម្ព ឯកសារ PDF និងកិច្ចតែងការ
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shrink-0">
                  {toKhmerNum(gradeDocumentSummary.totalFiles)} ឯកសារ
                </span>
              </div>

              {/* Grouped Grade 1–12 Folders */}
              <div className="pt-4 space-y-3.5">
                {/* Primary (Grades 1–6) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      <BookOpen className="w-3.5 h-3.5" />
                      បឋមសិក្សា (ថ្នាក់ទី១ – ទី៦)
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenDocumentRepository?.('បឋមសិក្សា')}
                      className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      បើកទាំង ៦ ថ្នាក់
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {PRIMARY_GRADES.map((grade, idx) => {
                      const stats = gradeDocumentSummary.byGrade[grade] || { fileCount: 0, pdfCount: 0 };
                      return (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => onOpenDocumentRepository?.(grade)}
                          className="group flex flex-col items-center justify-center p-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-400 dark:hover:border-emerald-600 hover:-translate-y-0.5 transition-all cursor-pointer text-center"
                        >
                          <Folder className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-1 group-hover:scale-110 transition-transform" />
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                            ទី{toKhmerNum(idx + 1)}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {stats.fileCount > 0 ? `${toKhmerNum(stats.fileCount)} ឯកសារ` : 'បញ្ចូលថ្មី'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Lower Secondary (Grades 7–9) */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2 text-[11px] font-bold text-sky-700 dark:text-sky-400">
                    <School className="w-3.5 h-3.5" />
                    អនុវិទ្យាល័យ (ថ្នាក់ទី៧ – ទី៩)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {LOWER_SECONDARY_GRADES.map((grade) => {
                      const stats = gradeDocumentSummary.byGrade[grade] || { fileCount: 0, pdfCount: 0 };
                      const subtitle =
                        grade === 'ថ្នាក់ទី៧'
                          ? 'សៀវភៅពុម្ព & កម្មវិធី NGS'
                          : grade === 'ថ្នាក់ទី៩'
                          ? 'ត្រៀមប្រឡងឌីប្លូម'
                          : 'ឯកសារ & កិច្ចតែងការ';
                      return (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => onOpenDocumentRepository?.(grade)}
                          className="group flex items-center justify-between gap-2 p-2.5 rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/50 dark:bg-sky-950/20 hover:bg-sky-50 dark:hover:bg-sky-950/50 hover:border-sky-400 dark:hover:border-sky-600 transition-all cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-sky-500/15 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                              <FolderOpen className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {grade}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-sky-700 dark:text-sky-300">
                              {toKhmerNum(stats.fileCount)}
                            </div>
                            <div className="text-[9px] font-semibold text-slate-400">
                              {stats.pdfCount > 0 ? `${toKhmerNum(stats.pdfCount)} PDF` : 'ឯកសារ'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Upper Secondary (Grades 10–12) */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2 text-[11px] font-bold text-purple-700 dark:text-purple-400">
                    <GraduationCap className="w-3.5 h-3.5" />
                    វិទ្យាល័យ (ថ្នាក់ទី១០ – ទី១២)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['ថ្នាក់ទី១០', 'ថ្នាក់ទី១១', 'ថ្នាក់ទី១២'] as const).map((grade) => {
                      const stats = gradeDocumentSummary.byGrade[grade] || { fileCount: 0, pdfCount: 0 };
                      const subtitle =
                        grade === 'ថ្នាក់ទី១០'
                          ? 'សៀវភៅពុម្ព & PDF រួម'
                          : grade === 'ថ្នាក់ទី១១'
                          ? 'វិទ្យាសាស្ត្រ & សង្គម'
                          : 'បាក់ឌុប BacII (វិ./ស.)';
                      return (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => onOpenDocumentRepository?.(grade)}
                          className="group flex items-center justify-between gap-2 p-2.5 rounded-xl border border-purple-200/80 dark:border-purple-900/60 bg-purple-50/50 dark:bg-purple-950/20 hover:bg-purple-50 dark:hover:bg-purple-950/50 hover:border-purple-400 dark:hover:border-purple-600 transition-all cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-purple-500/15 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                              <FolderOpen className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {grade}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-purple-700 dark:text-purple-300">
                              {toKhmerNum(stats.fileCount)}
                            </div>
                            <div className="text-[9px] font-semibold text-slate-400">
                              {stats.pdfCount > 0 ? `${toKhmerNum(stats.pdfCount)} PDF` : 'ឯកសារ'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                សៀវភៅណែនាំគ្រូរួម៖ <strong className="text-slate-700 dark:text-slate-200">{toKhmerNum(gradeDocumentSummary.sharedGuideCount)}</strong> ឯកសារ • PDF សរុប៖ <strong className="text-slate-700 dark:text-slate-200">{toKhmerNum(gradeDocumentSummary.totalPdfs)}</strong>
              </span>
              <button
                type="button"
                onClick={() => onOpenDocumentRepository?.('all')}
                className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
              >
                បើកឃ្លាំងឯកសារទាំងអស់
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* CHART 2 (RIGHT ~5 COLS): សមាមាត្រម៉ោងតាមមុខវិជ្ជា */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            {/* Header */}
            <div>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-xs" />
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                      សមាមាត្រម៉ោងតាមមុខវិជ្ជា
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    ភាគរយបែងចែកម៉ោងបង្រៀនតាមមុខវិជ្ជា
                  </p>
                </div>

                {/* Badge */}
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
                  ៨ មុខវិជ្ជា
                </span>
              </div>

              {/* SVG Circular Donut / Pie Chart */}
              <div className="my-4 flex items-center justify-center relative">
                <svg
                  viewBox="0 0 200 200"
                  className="w-48 h-48 transform -rotate-90 drop-shadow-sm transition-all"
                >
                  {pieSlices.map((slice) => {
                    const isHovered = hoveredPieIndex === slice.index;
                    return (
                      <path
                        key={slice.name}
                        d={slice.pathData}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="transition-transform duration-200 cursor-pointer"
                        style={{
                          transformOrigin: '100px 100px',
                          transform: isHovered ? 'scale(1.05)' : 'scale(1)',
                        }}
                        onMouseEnter={() => setHoveredPieIndex(slice.index)}
                        onMouseLeave={() => setHoveredPieIndex(null)}
                      />
                    );
                  })}
                  <circle cx="100" cy="100" r="38" className="fill-white dark:fill-slate-900" />
                </svg>

                {/* Center Stats overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">
                    {hoveredPieIndex !== null ? pieSlices[hoveredPieIndex].name : 'សរុប'}
                  </span>
                  <span className="text-sm font-black text-slate-900 dark:text-white">
                    {hoveredPieIndex !== null
                      ? `${toKhmerNum(pieSlices[hoveredPieIndex].hours)} ម៉ោង`
                      : `${toKhmerNum(totalPieHours)} ម៉ោង`}
                  </span>
                </div>
              </div>
            </div>

            {/* Crisp Callout / Legend Grid */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              {subjectDistribution.map((item, idx) => (
                <div
                  key={item.name}
                  onMouseEnter={() => setHoveredPieIndex(idx)}
                  onMouseLeave={() => setHoveredPieIndex(null)}
                  className={`flex items-center justify-between p-1 rounded-md transition cursor-pointer ${
                    hoveredPieIndex === idx
                      ? 'bg-slate-100 dark:bg-slate-800 font-bold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 dark:text-slate-300 truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-slate-500 dark:text-slate-400 font-semibold shrink-0">
                    {toKhmerNum(item.hours)}ម
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Official Meeting Minutes Modal */}
      <MeetingMinutesModal
        isOpen={isMeetingModalOpen}
        onClose={() => setIsMeetingModalOpen(false)}
        initialType={activeMeetingType}
        schoolName="វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)"
      />
    </div>
  );
}

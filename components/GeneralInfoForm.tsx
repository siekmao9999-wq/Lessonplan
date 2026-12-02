'use client';

import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  School,
  User,
  Book,
  Clock,
  Lightbulb,
  Layers,
  FileCheck,
  RotateCcw,
  Zap,
  FolderOpen,
  GraduationCap,
  BookOpen,
  Search,
  Filter,
  Check,
  ChevronDown,
  ChevronUp,
  Bookmark,
  CheckCircle2,
  X,
  Gauge,
  Flame,
  ShieldCheck,
  Target,
  Award,
} from 'lucide-react';
import { LessonPlanData, TeacherInfo, LessonGeneralInfo, DifficultyLevel } from '@/types/lesson-plan';

const DIFFICULTY_CONFIG: {
  id: DifficultyLevel;
  titleKh: string;
  badgeKh: string;
  descKh: string;
  targetKh: string;
  exerciseScopeKh: string;
  colorBorderSelected: string;
  colorBadge: string;
}[] = [
  {
    id: 'easy',
    titleKh: 'កម្រិតមូលដ្ឋាន / ងាយ (Easy)',
    badgeKh: 'ងាយស្រួល / គ្រឹះ',
    descKh: 'លំហាត់សាមញ្ញ ច្បាស់លាស់ ជំនួសលេខចូលរូបមន្តផ្ទាល់ ដោយគ្មានអញ្ញាតច្រើន',
    targetKh: 'សម្រាប់សិស្សរៀនយឺត និងពង្រឹងគ្រឹះឱ្យរឹងមាំ (Scaffolding)',
    exerciseScopeKh: 'AI នឹងបង្កើតលំហាត់ជំហានៗ សាមញ្ញ និងដំណោះស្រាយលម្អិតច្បាស់ៗ',
    colorBorderSelected: 'border-emerald-600 bg-emerald-50/90 ring-2 ring-emerald-500/30',
    colorBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    id: 'medium',
    titleKh: 'កម្រិតស្តង់ដារ / មធ្យម (Medium)',
    badgeKh: 'ស្តង់ដារ MoEYS (ណែនាំ)',
    descKh: 'លំហាត់ស្របតាមកម្រិតសៀវភៅពុម្ពក្រសួង មានតុល្យភាពរវាងទ្រឹស្តី និងអនុវត្តន៍',
    targetKh: 'សម្រាប់សិស្សទូទៅក្នុងថ្នាក់ និងស្របតាមកម្រិតថ្នាក់ជាតិ',
    exerciseScopeKh: 'AI នឹងបង្កើតលំហាត់ចម្រុះ ៣ កម្រិត (អនុវត្តផ្ទាល់ វិភាគ និង PISA ស្តង់ដារ)',
    colorBorderSelected: 'border-sky-600 bg-sky-50/90 ring-2 ring-sky-500/30',
    colorBadge: 'bg-sky-100 text-sky-800 border-sky-300',
  },
  {
    id: 'advanced',
    titleKh: 'កម្រិតខ្ពស់ / ស៊ីជម្រៅ & PISA (Advanced)',
    badgeKh: 'ស៊ីជម្រៅ / PISA / សិស្សពូកែ',
    descKh: 'លំហាត់ត្រិះរិះពិចារណាខ្ពស់ (Higher-Order) បែប PISA ផ្សារភ្ជាប់ជីវិតពិត និង STEM',
    targetKh: 'សម្រាប់ថ្នាក់សិស្សពូកែ បំប៉នប្រឡងប្រជែង និងសាលារៀនជំនាន់ថ្មី (NGS)',
    exerciseScopeKh: 'AI នឹងបង្កើតលំហាត់ស្មុគស្មាញ ស៊ីជម្រៅ គំរូទិន្នន័យពិត និងបញ្ហាប្រឈម',
    colorBorderSelected: 'border-purple-600 bg-purple-50/90 ring-2 ring-purple-500/30',
    colorBadge: 'bg-purple-100 text-purple-800 border-purple-300',
  },
];
import { SKUN_NGS_PHYSICS_PRESET } from '@/lib/presets';
import {
  ALL_GRADES,
  PRIMARY_GRADES,
  LOWER_SECONDARY_GRADES,
  UPPER_SECONDARY_GRADES,
  getSubjectsForGrade,
  getLessonsForGradeAndSubject,
  getDetailedSubTopicsForLesson,
  MOEYS_SCHOOL_PRESETS,
} from '@/lib/curriculum';
import { Curriculum5StepSelector } from './Curriculum5StepSelector';
import { generatePedagogicalFallbackPlan } from '@/lib/pedagogical-generator';

interface GeneralInfoFormProps {
  plan: LessonPlanData;
  onChangeTeacherInfo: (info: Partial<TeacherInfo>) => void;
  onChangeGeneralInfo: (info: Partial<LessonGeneralInfo>) => void;
  onChangeObjectives?: (objectives: LessonPlanData['objectives']) => void;
  onChangeTeachingMaterials?: (materials: LessonPlanData['materials']) => void;
  customPrompt: string;
  setCustomPrompt: (val: string) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  onLoadPreset: (data: LessonPlanData) => void;
  onOpenPresetModal: () => void;
}

const COMMON_DURATIONS = [
  '៤០ នាទី (បឋមសិក្សា)',
  '៤៥ នាទី (១ ម៉ោងសិក្សា)',
  '៥០ នាទី',
  '៩០ នាទី (២ ម៉ោងសិក្សាជាប់គ្នា)',
  '១០០ នាទី',
  '១៣៥ នាទី (៣ ម៉ោងសិក្សា)',
  '១៥០ នាទី (៣ ម៉ោងសិក្សា)',
];

const SUBTOPIC_SEPARATOR = ' | ';

function khmerDigitsToAscii(str: string): string {
  const map: Record<string, string> = {
    '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
    '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9',
  };
  return str.replace(/[០-៩]/g, (d) => map[d] || d);
}

function getSubTopicLimitFromDuration(duration?: string): 1 | 2 | 3 {
  if (!duration) return 1;
  const ascii = khmerDigitsToAscii(duration);
  if (/3\s*ម៉ោង/.test(ascii)) return 3;
  if (/2\s*ម៉ោង/.test(ascii)) return 2;
  const match = ascii.match(/(\d+)\s*នាទី/);
  if (match) {
    const mins = parseInt(match[1], 10);
    if (mins >= 120) return 3;
    if (mins >= 75) return 2;
  }
  return 1;
}

function getDurationForSubTopicCount(count: 1 | 2 | 3, currentDuration?: string): string {
  if (getSubTopicLimitFromDuration(currentDuration) === count && currentDuration) {
    return currentDuration;
  }
  if (count === 3) return '១៣៥ នាទី (៣ ម៉ោងសិក្សា)';
  if (count === 2) return '៩០ នាទី (២ ម៉ោងសិក្សាជាប់គ្នា)';
  return '៥០ នាទី';
}

function parseSelectedSubTopics(rawSubTopic?: string): string[] {
  if (!rawSubTopic || !rawSubTopic.trim()) return [];
  return rawSubTopic
    .split(SUBTOPIC_SEPARATOR)
    .map((s) => s.trim())
    .filter(Boolean);
}

const COMMON_METHODS = [
  'វិធីសាស្ត្របង្រៀនតាមបែបសហការ (Collaborative Learning)',
  'វិធីសាស្ត្របង្រៀនតាមបែបសិស្សមជ្ឈមណ្ឌល (Student-Centered Learning)',
  'វិធីសាស្ត្របង្រៀនតាមបែបពិសោធន៍ និងរិះរក (Inquiry-Based Learning)',
  'វិធីសាស្ត្របង្រៀនផ្អែកលើការដោះស្រាយបញ្ហា (Problem-Based Learning)',
  'វិធីសាស្ត្របង្រៀនផ្អែកលើគម្រោង (Project-Based Learning / STEM)',
  'វិធីសាស្ត្របង្រៀនតាមបែបស្ថាបនានិយម (Constructivism)',
  'វិធីសាស្ត្របង្រៀនអំណានដំបូងតាមបែបសូរសំឡេង (Early Phonics Approach)',
  'វិធីសាស្ត្របង្រៀនគណិតវិទ្យាតាមបែប CPA (Concrete-Pictorial-Abstract)',
  'វិធីសាស្ត្របង្រៀនត្រិះរិះពិចារណា (Critical Thinking)',
];

const COMMON_STRATEGIES = [
  'យុទ្ធវិធីបង្រៀនតាមបែបពិព័រណ៍វិចិត្រសាល (Gallery Walk)',
  'យុទ្ធវិធីគិត-ផ្គូផ្គង-ចែករំលែក (Think-Pair-Share)',
  'យុទ្ធវិធីបំណែករូបផ្គុំ (Jigsaw Strategy)',
  'យុទ្ធវិធី "ខ្ញុំធ្វើ - យើងធ្វើ - អ្នកធ្វើ" (I Do, We Do, You Do)',
  'យុទ្ធវិធីតារាង KWL (ដឹង-ចង់ដឹង-បានរៀន)',
  'យុទ្ធវិធីកន្ត្រកគំនិតបំផុស (Brainstorming / Concept Mapping)',
  'យុទ្ធវិធីបង្វិលស្ថានីយសិក្សា (Station Rotation)',
  'យុទ្ធវិធីដើរតួ និងការបង្កើតគំរូជាក់ស្តែង (Role Play / Simulation)',
  'យុទ្ធវិធីសំណួររហ័ស និងប័ណ្ណឆ្លើយ (Exit Ticket / Flashcards)',
];

export function GeneralInfoForm({
  plan,
  onChangeTeacherInfo,
  onChangeGeneralInfo,
  onChangeObjectives,
  onChangeTeachingMaterials,
  customPrompt,
  setCustomPrompt,
  onGenerate,
  isGenerating,
  onLoadPreset,
  onOpenPresetModal,
}: GeneralInfoFormProps) {
  const { teacherInfo, generalInfo } = plan;

  // Determine current education level for badge
  let currentLevel = 'វិទ្យាល័យ (ថ្នាក់ទី១០-១២)';
  if (PRIMARY_GRADES.includes(generalInfo.grade)) {
    currentLevel = 'បឋមសិក្សា (ថ្នាក់ទី១-៦)';
  } else if (LOWER_SECONDARY_GRADES.includes(generalInfo.grade)) {
    currentLevel = 'អនុវិទ្យាល័យ (ថ្នាក់ទី៧-៩)';
  }

  // Get matching curriculum subjects for current grade
  const availableSubjects = getSubjectsForGrade(generalInfo.grade);

  // Get matching curriculum lessons for current grade and subject
  const availableLessons = getLessonsForGradeAndSubject(generalInfo.grade, generalInfo.subject);

  // Active curriculum lesson matching current lessonTitle or chapter
  const activeCurriculumLesson = useMemo(() => {
    if (!generalInfo.lessonTitle) return availableLessons[0] || null;
    return (
      availableLessons.find((l) => l.lessonTitle === generalInfo.lessonTitle) ||
      availableLessons.find(
        (l) =>
          l.lessonTitle.includes(generalInfo.lessonTitle) ||
          generalInfo.lessonTitle.includes(l.lessonTitle)
      ) ||
      availableLessons.find((l) => l.chapter === generalInfo.chapter) ||
      availableLessons[0] ||
      null
    );
  }, [availableLessons, generalInfo.lessonTitle, generalInfo.chapter]);

  // Available detailed subtopics for active lesson
  const availableSubTopics = useMemo(() => {
    return getDetailedSubTopicsForLesson(
      activeCurriculumLesson,
      generalInfo.lessonTitle,
      generalInfo.grade,
      generalInfo.subject
    );
  }, [activeCurriculumLesson, generalInfo.lessonTitle, generalInfo.grade, generalInfo.subject]);

  const [selectedChapterFilter, setSelectedChapterFilter] = useState<string>('all');
  const [lessonSearchQuery, setLessonSearchQuery] = useState<string>('');
  const [isCurriculumExpanded, setIsCurriculumExpanded] = useState<boolean>(true);
  const [showAllSubTopics, setShowAllSubTopics] = useState<boolean>(false);
  const [subTopicLimitHint, setSubTopicLimitHint] = useState<string | null>(null);

  const selectedSubTopics = useMemo(
    () => parseSelectedSubTopics(generalInfo.subTopic),
    [generalInfo.subTopic]
  );

  const recommendedCount: 1 | 2 | 3 = useMemo(
    () => getSubTopicLimitFromDuration(generalInfo.duration),
    [generalInfo.duration]
  );

  const activeSubTopicCount: 1 | 2 | 3 = useMemo(() => {
    if (selectedSubTopics.length >= 3) return 3;
    if (selectedSubTopics.length === 2) return 2;
    return recommendedCount;
  }, [selectedSubTopics.length, recommendedCount]);

  const applySubTopicsAndDuration = (nextItems: string[], nextDuration?: string) => {
    const joined = nextItems.join(SUBTOPIC_SEPARATOR);
    const newGen: LessonGeneralInfo = {
      ...generalInfo,
      subTopic: joined,
      ...(nextDuration ? { duration: nextDuration } : {}),
    };
    onChangeGeneralInfo(newGen);
    const updatedPlan = generatePedagogicalFallbackPlan(teacherInfo, newGen);
    onLoadPreset(updatedPlan);
  };

  const handleSelectSubTopicCount = (count: 1 | 2 | 3) => {
    setSubTopicLimitHint(null);
    const nextDuration = getDurationForSubTopicCount(count, generalInfo.duration);
    if (selectedSubTopics.length > count) {
      applySubTopicsAndDuration(selectedSubTopics.slice(0, count), nextDuration);
      return;
    }
    if (selectedSubTopics.length < count && availableSubTopics.length > 0) {
      const startIdx =
        selectedSubTopics.length > 0
          ? Math.max(0, availableSubTopics.indexOf(selectedSubTopics[0]))
          : 0;
      const merged = [...selectedSubTopics];
      for (let i = startIdx; i < availableSubTopics.length && merged.length < count; i++) {
        if (!merged.includes(availableSubTopics[i])) {
          merged.push(availableSubTopics[i]);
        }
      }
      for (let i = 0; i < availableSubTopics.length && merged.length < count; i++) {
        if (!merged.includes(availableSubTopics[i])) {
          merged.push(availableSubTopics[i]);
        }
      }
      applySubTopicsAndDuration(merged, nextDuration);
      return;
    }
    applySubTopicsAndDuration(selectedSubTopics, nextDuration);
  };

  const handleToggleSubTopic = (st: string) => {
    setSubTopicLimitHint(null);
    const existingIdx = selectedSubTopics.indexOf(st);
    if (existingIdx !== -1) {
      if (selectedSubTopics.length === 1) return; // keep at least 1 selected
      const next = selectedSubTopics.filter((item) => item !== st);
      applySubTopicsAndDuration(next);
      return;
    }
    if (selectedSubTopics.length >= 3) {
      setSubTopicLimitHint(
        'ជ្រើសបានអតិបរមា ៣ ចំណងជើងរង — សូមចុចដកចេញ ១ ចំណុចមុននឹងជ្រើសបន្ថែម'
      );
      return;
    }
    applySubTopicsAndDuration([...selectedSubTopics, st]);
  };

  const handleRemoveSubTopic = (st: string) => {
    setSubTopicLimitHint(null);
    if (selectedSubTopics.length <= 1) return;
    const next = selectedSubTopics.filter((item) => item !== st);
    applySubTopicsAndDuration(next);
  };

  const handleResetToSingleSubTopic = () => {
    setSubTopicLimitHint(null);
    if (selectedSubTopics.length > 1) {
      applySubTopicsAndDuration([selectedSubTopics[0]]);
    }
  };

  // Extract unique chapters in available lessons
  const uniqueChapters = useMemo(() => {
    const chapters: string[] = [];
    for (const l of availableLessons) {
      if (l.chapter && !chapters.includes(l.chapter)) {
        chapters.push(l.chapter);
      }
    }
    return chapters;
  }, [availableLessons]);

  // Filter lessons based on chapter and search query
  const filteredLessons = useMemo(() => {
    const q = lessonSearchQuery.trim().toLowerCase();
    return availableLessons.filter((l) => {
      const matchChapter =
        selectedChapterFilter === 'all' || l.chapter === selectedChapterFilter;
      const matchSearch =
        !q ||
        l.lessonTitle.toLowerCase().includes(q) ||
        l.chapter.toLowerCase().includes(q) ||
        (l.subTopic && l.subTopic.toLowerCase().includes(q)) ||
        (l.keyConcepts && l.keyConcepts.some((k) => k.toLowerCase().includes(q)));
      return matchChapter && matchSearch;
    });
  }, [availableLessons, selectedChapterFilter, lessonSearchQuery]);

  // Group lessons by Chapter
  const lessonsByChapter = useMemo(() => {
    const map = new Map<string, typeof availableLessons>();
    for (const l of filteredLessons) {
      const ch = l.chapter || 'ជំពូកទូទៅ';
      if (!map.has(ch)) {
        map.set(ch, []);
      }
      map.get(ch)!.push(l);
    }
    return map;
  }, [filteredLessons]);

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Banner Header */}
      <div className="bg-gradient-to-r from-sky-800 via-sky-900 to-indigo-950 p-5 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-amber-400 text-slate-950 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                ស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា
              </span>
              <span className="bg-white/20 text-white text-[11px] font-medium px-2 py-0.5 rounded-full">
                {currentLevel}
              </span>
            </div>
            <h2 className="text-lg font-bold">ទម្រង់បង្កើតកិច្ចតែងការបង្រៀន (ថ្នាក់ទី១ ដល់ ទី១២)</h2>
            <p className="text-xs text-sky-100/80 mt-0.5">
              ជ្រើសរើសកម្រិតថ្នាក់ មុខវិជ្ជា និងវិធីសាស្ត្របង្រៀន រួចចុច &quot;បង្កើតដោយ AI&quot;
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onLoadPreset(SKUN_NGS_PHYSICS_PRESET)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-xs font-bold transition shadow-xs"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>គំរូ វិទ្យាល័យ ហ៊ុន សែន ស្គន់</span>
            </button>
            <button
              type="button"
              onClick={onOpenPresetModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-medium backdrop-blur-xs transition border border-white/20"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>មើលគំរូទាំងអស់</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* Section 1: Teacher & School Info */}
        <div>
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
              <School className="w-4 h-4 text-sky-600" />
              <span>ព័ត៌មានសាលារៀន និងគ្រូបង្រៀន (Header Information)</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <span>សាលាគំរូ៖</span>
              <select
                aria-label="ជ្រើសរើសសាលារៀនគំរូ"
                className="bg-slate-50 border border-slate-200 text-slate-700 rounded px-2 py-0.5 text-[11px] focus:outline-none"
                onChange={(e) => {
                  if (e.target.value) {
                    onChangeTeacherInfo({ schoolName: e.target.value });
                  }
                }}
                value=""
              >
                <option value="" disabled>ជ្រើសរើសសាលា</option>
                {MOEYS_SCHOOL_PRESETS.map((sch) => (
                  <option key={sch} value={sch}>
                    {sch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ឈ្មោះសាលារៀន <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={teacherInfo.schoolName}
                onChange={(e) => onChangeTeacherInfo({ schoolName: e.target.value })}
                placeholder="ឧ. វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ឈ្មោះគ្រូបង្រៀន <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={teacherInfo.teacherName}
                onChange={(e) => onChangeTeacherInfo({ teacherName: e.target.value })}
                placeholder="ឧ. សោម រៀង"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                លេខទូរស័ព្ទ (ស្រេចចិត្ត)
              </label>
              <input
                type="text"
                value={teacherInfo.phoneNumber || ''}
                onChange={(e) => onChangeTeacherInfo({ phoneNumber: e.target.value })}
                placeholder="ឧ. 012 345 678"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ប្រធានក្រុមបច្ចេកទេស
              </label>
              <input
                type="text"
                value={teacherInfo.headOfTechnicalTeam || ''}
                onChange={(e) => onChangeTeacherInfo({ headOfTechnicalTeam: e.target.value })}
                placeholder="ឧ. អ៊ុក វណ្ណារ៉ា"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                នាយក / នាយិកាសាលា
              </label>
              <input
                type="text"
                value={teacherInfo.principalName || ''}
                onChange={(e) => onChangeTeacherInfo({ principalName: e.target.value })}
                placeholder="ឧ. នាយកសាលា"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                កាលបរិច្ឆេទបង្រៀន
              </label>
              <input
                type="text"
                value={teacherInfo.date}
                onChange={(e) => onChangeTeacherInfo({ date: e.target.value })}
                placeholder="ឧ. ថ្ងៃទី ០១ ខែ តុលា ឆ្នាំ ២០២៦"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Lesson Identification & Curriculum Alignment */}
        <div>
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
              <Book className="w-4 h-4 text-sky-600" />
              <span>ព័ត៌មានលម្អិតនៃមេរៀន និងកម្មវិធីសិក្សាជាតិ (MoEYS Curriculum)</span>
            </div>
          {/* Grade Quick-Picker Bar across all 12 grades */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4">
            <div className="text-[11px] font-bold text-slate-700 mb-2 flex items-center justify-between">
              <span>ជ្រើសរើសថ្នាក់ទីរហ័ស (ថ្នាក់ទី១ ដល់ ទី១២)៖</span>
              <span className="text-sky-700 font-semibold">{currentLevel}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {/* Primary Grades 1 to 6 */}
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <span>🎒 បឋមសិក្សា (១-៦)</span>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {PRIMARY_GRADES.map((g) => {
                    const isSelected = generalInfo.grade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          const subjects = getSubjectsForGrade(g);
                          onChangeGeneralInfo({
                            grade: g,
                            subject: subjects[0] || generalInfo.subject,
                          });
                        }}
                        className={`py-1 text-center rounded text-[11px] font-semibold transition ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                        title={g}
                      >
                        {g.replace('ថ្នាក់ទី', 'ទី')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lower Secondary Grades 7 to 9 */}
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <span>📚 អនុវិទ្យាល័យ (៧-៩)</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {LOWER_SECONDARY_GRADES.map((g) => {
                    const isSelected = generalInfo.grade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          const subjects = getSubjectsForGrade(g);
                          onChangeGeneralInfo({
                            grade: g,
                            subject: subjects[0] || generalInfo.subject,
                          });
                        }}
                        className={`py-1 text-center rounded text-[11px] font-semibold transition ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                        title={g}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upper Secondary Grades 10 to 12 */}
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <div className="text-[10px] font-bold text-indigo-800 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <span>🎓 វិទ្យាល័យ (១០-១២)</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {UPPER_SECONDARY_GRADES.map((g) => {
                    const isSelected = generalInfo.grade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          const subjects = getSubjectsForGrade(g);
                          onChangeGeneralInfo({
                            grade: g,
                            subject: subjects[0] || generalInfo.subject,
                          });
                        }}
                        className={`py-1 text-center rounded text-[11px] font-semibold transition ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                        title={g}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Grade Selection */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                កម្រិតថ្នាក់ទី <span className="text-red-500">*</span>
              </label>
              <select
                aria-label="កម្រិតថ្នាក់ទី"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                value={generalInfo.grade}
                onChange={(e) => {
                  const newGrade = e.target.value;
                  const subjects = getSubjectsForGrade(newGrade);
                  onChangeGeneralInfo({
                    grade: newGrade,
                    subject: subjects[0] || generalInfo.subject,
                  });
                }}
              >
                <optgroup label="🎒 កម្រិតបឋមសិក្សា (ថ្នាក់ទី១ ដល់ ទី៦)">
                  {PRIMARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="📚 កម្រិតអនុវិទ្យាល័យ (ថ្នាក់ទី៧ ដល់ ទី៩)">
                  {LOWER_SECONDARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="🎓 កម្រិតវិទ្យាល័យ (ថ្នាក់ទី១០ ដល់ ទី១២)">
                  {UPPER_SECONDARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Specialization Selection (Curriculum-aligned) */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ឯកទេស <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={generalInfo.subject}
                  onChange={(e) => onChangeGeneralInfo({ subject: e.target.value })}
                  placeholder="ឧ. រូបវិទ្យា"
                  className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                />
                <select
                  aria-label="ជ្រើសរើសឯកទេសតាមកម្មវិធីសិក្សា"
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 text-slate-700 max-w-[120px] truncate"
                  onChange={(e) => {
                    if (e.target.value) onChangeGeneralInfo({ subject: e.target.value });
                  }}
                  value=""
                >
                  <option value="" disabled>ជ្រើសរើសឯកទេស</option>
                  {availableSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                រយៈពេលបង្រៀន
              </label>
              <select
                aria-label="រយៈពេលបង្រៀន"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                value={generalInfo.duration || COMMON_DURATIONS[2]}
                onChange={(e) => {
                  const newDur = e.target.value;
                  const nextLimit = getSubTopicLimitFromDuration(newDur);
                  setSubTopicLimitHint(null);
                  if (selectedSubTopics.length > nextLimit) {
                    applySubTopicsAndDuration(selectedSubTopics.slice(0, nextLimit), newDur);
                  } else {
                    onChangeGeneralInfo({ duration: newDur });
                  }
                }}
              >
                {!COMMON_DURATIONS.includes(generalInfo.duration) && generalInfo.duration && (
                  <option value={generalInfo.duration}>{generalInfo.duration}</option>
                )}
                {COMMON_DURATIONS.map((dur) => (
                  <option key={dur} value={dur}>
                    {dur}
                  </option>
                ))}
              </select>
            </div>

            {/* Difficulty Level Selection */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  កម្រិតលំបាកមេរៀន <span className="text-red-500">*</span>
                </label>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                  (generalInfo.difficultyLevel || 'medium') === 'easy'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                    ? 'bg-purple-50 text-purple-800 border-purple-300'
                    : 'bg-sky-50 text-sky-800 border-sky-300'
                }`}>
                  {(generalInfo.difficultyLevel || 'medium') === 'easy'
                    ? '🟢 ងាយ'
                    : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                    ? '🟣 ខ្ពស់'
                    : '🔵 មធ្យម'}
                </span>
              </div>
              <select
                aria-label="កម្រិតលំបាកមេរៀន"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                value={generalInfo.difficultyLevel || 'medium'}
                onChange={(e) =>
                  onChangeGeneralInfo({
                    difficultyLevel: e.target.value as DifficultyLevel,
                  })
                }
              >
                <option value="easy">🟢 កម្រិតមូលដ្ឋាន / ងាយ (Easy)</option>
                <option value="medium">🔵 កម្រិតស្តង់ដារ / មធ្យម (Medium)</option>
                <option value="advanced">🟣 កម្រិតខ្ពស់ / PISA & សិស្សពូកែ (Advanced)</option>
              </select>
            </div>

            {/* Comprehensive 5-Step Cascading Curriculum Workflow ("មុននិងចាប់ផ្ដើមកិច្ចតែងការ...") */}
            <div className="sm:col-span-2 lg:col-span-4">
              <Curriculum5StepSelector
                currentGrade={generalInfo.grade}
                currentSubject={generalInfo.subject}
                currentChapter={generalInfo.chapter}
                currentLessonTitle={generalInfo.lessonTitle}
                currentSubTopic={generalInfo.subTopic}
                onApplyLesson={(params) => {
                  const newGeneralInfo: LessonGeneralInfo = {
                    ...generalInfo,
                    grade: params.grade,
                    subject: params.subject,
                    chapter: params.chapter,
                    lessonTitle: params.lessonTitle,
                    subTopic: params.subTopic,
                  };
                  onChangeGeneralInfo(newGeneralInfo);
                  if (params.objectives && onChangeObjectives) {
                    onChangeObjectives(params.objectives);
                  }
                  if (params.suggestedMaterials && onChangeTeachingMaterials) {
                    onChangeTeachingMaterials({
                      ...plan.materials,
                      teacherMaterials: params.suggestedMaterials,
                    });
                  }
                  // Synchronize entire plan steps to match selected curriculum lesson
                  const updatedFallback = generatePedagogicalFallbackPlan(teacherInfo, newGeneralInfo);
                  if (params.objectives) {
                    updatedFallback.objectives = params.objectives;
                  }
                  if (params.suggestedMaterials) {
                    updatedFallback.materials.teacherMaterials = params.suggestedMaterials;
                  }
                  onLoadPreset(updatedFallback);
                  if (params.autoGenerateAI) {
                    onGenerate();
                  }
                }}
              />
            </div>

            {/* Quick Specialization / Subject Switcher Bar right above Chapter & Lesson */}
            <div className="sm:col-span-2 lg:col-span-4 bg-white p-2.5 sm:p-3 rounded-xl border border-sky-200 shadow-2xs">
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <span>🎯 ជ្រើសរើសឯកទេស / មុខវិជ្ជា ({generalInfo.grade})៖</span>
                </span>
                <span className="text-[11px] text-sky-800 font-bold bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                  កំពុងជ្រើស៖ {generalInfo.subject} ({uniqueChapters.length} ជំពូក • {availableLessons.length} មេរៀន)
                </span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                {availableSubjects.map((sub) => {
                  const isCurrent =
                    generalInfo.subject === sub ||
                    (generalInfo.subject && (generalInfo.subject.includes(sub) || sub.includes(generalInfo.subject)));
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => {
                        const lessons = getLessonsForGradeAndSubject(generalInfo.grade, sub);
                        const firstL = lessons[0];
                        onChangeGeneralInfo({
                          subject: sub,
                          ...(firstL
                            ? {
                                chapter: firstL.chapter,
                                lessonTitle: firstL.lessonTitle,
                                subTopic: firstL.subTopic,
                              }
                            : {}),
                        });
                        setSelectedChapterFilter('all');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                        isCurrent
                          ? 'bg-sky-600 text-white border-sky-700 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50 hover:border-sky-300'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  ជំពូកទី <span className="text-red-500">*</span>
                </label>
                {uniqueChapters.length > 0 && (
                  <span className="text-[10px] text-sky-700 font-semibold">
                    (មាន {uniqueChapters.length} ជំពូក)
                  </span>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={generalInfo.chapter}
                  onChange={(e) => onChangeGeneralInfo({ chapter: e.target.value })}
                  placeholder="ឧ. ជំពូកទី៣៖ ទែម៉ូឌីណាមិច"
                  className="font-moul w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {uniqueChapters.length > 0 && (
                  <select
                    aria-label="ជ្រើសរើសជំពូកតាមកម្មវិធីសិក្សា"
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 text-slate-700 max-w-[130px] truncate"
                    value={uniqueChapters.includes(generalInfo.chapter) ? generalInfo.chapter : ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        const ch = e.target.value;
                        const firstLessonInCh = availableLessons.find((l) => l.chapter === ch);
                        const subTopics = firstLessonInCh
                          ? getDetailedSubTopicsForLesson(firstLessonInCh, firstLessonInCh.lessonTitle, generalInfo.grade, generalInfo.subject)
                          : [];
                        onChangeGeneralInfo({
                          chapter: ch,
                          ...(firstLessonInCh
                            ? {
                                lessonTitle: firstLessonInCh.lessonTitle,
                                subTopic: subTopics[0] || firstLessonInCh.subTopicsList?.[0] || firstLessonInCh.subTopic,
                              }
                            : {}),
                        });
                        setSelectedChapterFilter(ch);
                      }
                    }}
                  >
                    <option value="" disabled>រើសជំពូក</option>
                    {uniqueChapters.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  មេរៀនទី <span className="text-red-500">*</span>
                </label>
                {availableLessons.length > 0 && (
                  <span className="text-[10px] text-sky-700 font-semibold">
                    (មាន {availableLessons.length} មេរៀន)
                  </span>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={generalInfo.lessonTitle}
                  onChange={(e) => onChangeGeneralInfo({ lessonTitle: e.target.value })}
                  placeholder="ឧ. មេរៀនទី១៖ សីតុណ្ហភាព និងកម្តៅ"
                  className="font-moul w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {availableLessons.length > 0 && (
                  <select
                    aria-label="ជ្រើសរើសមេរៀនតាមកម្មវិធីសិក្សា"
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 text-slate-700 max-w-[130px] truncate"
                    value={availableLessons.some((l) => l.lessonTitle === generalInfo.lessonTitle) ? generalInfo.lessonTitle : ''}
                    onChange={(e) => {
                      const found = availableLessons.find((l) => l.lessonTitle === e.target.value);
                      if (found) {
                        const subTopics = getDetailedSubTopicsForLesson(found, found.lessonTitle, generalInfo.grade, generalInfo.subject);
                        const newGen: LessonGeneralInfo = {
                          ...generalInfo,
                          chapter: found.chapter,
                          lessonTitle: found.lessonTitle,
                          subTopic: subTopics[0] || found.subTopicsList?.[0] || found.subTopic,
                        };
                        onChangeGeneralInfo(newGen);
                        const updatedPlan = generatePedagogicalFallbackPlan(teacherInfo, newGen);
                        onLoadPreset(updatedPlan);
                      }
                    }}
                  >
                    <option value="" disabled>រើសមេរៀន</option>
                    {availableLessons.map((l) => (
                      <option key={l.id} value={l.lessonTitle}>
                        {l.lessonTitle}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-sky-600" />
                  <span>ប្រធានបទរង / ចំណងជើងរង <span className="text-red-500">*</span></span>
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${
                      selectedSubTopics.length > 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    បានជ្រើស {selectedSubTopics.length}/3 ចំណងជើងរង
                  </span>
                  {availableSubTopics.length > 0 && (
                    <span className="text-[10.5px] text-sky-800 font-bold bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">
                      (មាន {availableSubTopics.length} ខ្លឹមសាររងលម្អិត)
                    </span>
                  )}
                </div>
              </div>

              {/* Duration-based 1 / 2 / 3 Sub-topic Quick Preset Bar */}
              <div className="mb-2 flex items-center justify-between gap-2 flex-wrap bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>រើសរហ័សតាមរយៈពេល៖</span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      { count: 1 as const, label: '១ ចំណងជើង', sub: '១ ម៉ោង (៤៥–៥០នាទី)' },
                      { count: 2 as const, label: '២ ចំណងជើង', sub: '២ ម៉ោង (៩០–១០០នាទី)' },
                      { count: 3 as const, label: '៣ ចំណងជើង', sub: '៣ ម៉ោង (១៣៥–១៥០នាទី)' },
                    ]
                  ).map((opt) => {
                    const isActive = activeSubTopicCount === opt.count;
                    return (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => handleSelectSubTopicCount(opt.count)}
                        title={opt.sub}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-bold transition cursor-pointer border flex items-center gap-1 ${
                          isActive
                            ? 'bg-sky-600 text-white border-sky-700 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:border-sky-300'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`text-[9.5px] font-medium hidden sm:inline ${
                            isActive ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          ({opt.count === 1 ? '១ម៉ោង' : opt.count === 2 ? '២ម៉ោង' : '៣ម៉ោង'})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Sub-topics Tags Strip (shows 1, 2, or 3 chosen items with remove button) */}
              {selectedSubTopics.length > 0 && (
                <div className="mb-2 flex items-center gap-1.5 flex-wrap bg-sky-50/70 border border-sky-200/80 rounded-lg px-2.5 py-1.5">
                  <span className="text-[10.5px] font-bold text-sky-900 shrink-0">
                    បានជ្រើស ({selectedSubTopics.length}/3)៖
                  </span>
                  {selectedSubTopics.map((st, idx) => (
                    <span
                      key={`${st}-${idx}`}
                      className="inline-flex items-center gap-1 bg-white text-sky-900 border border-sky-300 rounded-md px-2 py-0.5 text-[10.5px] font-semibold max-w-[260px]"
                      title={st}
                    >
                      <span className="w-4 h-4 rounded-full bg-sky-600 text-white text-[9.5px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{st}</span>
                      {selectedSubTopics.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSubTopic(st)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0 ml-0.5"
                          title="ដកចំណងជើងរងនេះចេញ"
                          aria-label="ដកចំណងជើងរងនេះចេញ"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                  {selectedSubTopics.length > 1 && (
                    <button
                      type="button"
                      onClick={handleResetToSingleSubTopic}
                      className="text-[10px] font-semibold text-slate-600 hover:text-red-600 bg-white border border-slate-200 hover:border-red-200 rounded-md px-2 py-0.5 transition cursor-pointer ml-auto"
                    >
                      សម្អាតសល់ ១
                    </button>
                  )}
                </div>
              )}

              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <input
                    type="text"
                    list="subtopic-datalist-options"
                    value={generalInfo.subTopic}
                    onChange={(e) => {
                      setSubTopicLimitHint(null);
                      onChangeGeneralInfo({ subTopic: e.target.value });
                    }}
                    placeholder="ឧ. ដឺក្រេពហុធា ផលបូក ផលគុណ និងវិធីចែកពហុធាតាមក្ដារខៀននៃ..."
                    className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium bg-white shadow-2xs"
                  />
                  <datalist id="subtopic-datalist-options">
                    {availableSubTopics.map((st, idx) => (
                      <option key={idx} value={st} />
                    ))}
                  </datalist>
                </div>

                {availableSubTopics.length > 0 && (
                  <select
                    aria-label="ជ្រើសរើសខ្លឹមសាររងតាមចំណុចនីមួយៗ"
                    className="text-xs bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded-lg px-2.5 py-2 text-sky-900 font-bold max-w-[175px] sm:max-w-[215px] truncate cursor-pointer transition shadow-2xs"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleToggleSubTopic(e.target.value);
                      }
                    }}
                  >
                    <option value="" disabled>
                      ▼ បន្ថែម/ដកខ្លឹមសាររង ({availableSubTopics.length})
                    </option>
                    {availableSubTopics.map((st, idx) => {
                      const isPicked = selectedSubTopics.includes(st);
                      return (
                        <option key={idx} value={st}>
                          {isPicked ? `✓ ${st}` : st}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              {subTopicLimitHint && (
                <div className="mt-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 flex items-center justify-between gap-2">
                  <span>{subTopicLimitHint}</span>
                  <button
                    type="button"
                    onClick={() => setSubTopicLimitHint(null)}
                    className="text-amber-600 hover:text-amber-900 cursor-pointer shrink-0"
                    aria-label="បិទសារដាស់តឿន"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Quick Clickable Multi-Select Chips (Always allows checking 1, 2, or 3 sub-topics directly) */}
              {availableSubTopics.length > 0 && (
                <div className="mt-2 p-2 rounded-lg bg-slate-50/70 border border-slate-200/80">
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="text-[10.5px] text-slate-600 font-semibold">
                      ចំណុចរងរហ័ស (ចុចធីកជ្រើសបាន ១, ២ ឬ ៣ ចំណងជើងរង)៖
                    </span>
                    <span className="text-[10px] font-bold text-sky-700">
                      បានធីក {selectedSubTopics.length} / 3
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(showAllSubTopics ? availableSubTopics : availableSubTopics.slice(0, 8)).map((st, idx) => {
                      const selectedOrder = selectedSubTopics.indexOf(st);
                      const isSelected = selectedOrder !== -1;
                      const isAtCapacity = !isSelected && selectedSubTopics.length >= 3;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleToggleSubTopic(st)}
                          className={`inline-flex items-center gap-1.5 text-[10.5px] px-2 py-1 rounded-md border transition cursor-pointer text-left max-w-[310px] ${
                            isSelected
                              ? 'bg-sky-600 text-white border-sky-700 font-bold shadow-2xs'
                              : isAtCapacity
                              ? 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:border-sky-300'
                          }`}
                          title={isSelected ? `បានជ្រើសលេខ ${selectedOrder + 1} — ចុចដើម្បីដកចេញ` : st}
                        >
                          <span
                            className={`w-4 h-4 rounded-[4px] flex items-center justify-center text-[9.5px] font-extrabold shrink-0 border ${
                              isSelected
                                ? 'bg-white text-sky-700 border-white'
                                : 'bg-white text-transparent border-slate-300'
                            }`}
                          >
                            {isSelected ? selectedOrder + 1 : '✓'}
                          </span>
                          <span className="truncate">{st}</span>
                        </button>
                      );
                    })}
                    {availableSubTopics.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setShowAllSubTopics((prev) => !prev)}
                        className="text-[10.5px] px-2 py-1 rounded-md border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold cursor-pointer transition inline-flex items-center gap-0.5"
                      >
                        {showAllSubTopics ? (
                          <>
                            <span>បង្រួម</span>
                            <ChevronUp className="w-3 h-3" />
                          </>
                        ) : (
                          <>
                            <span>មើលទាំងអស់ ({availableSubTopics.length})</span>
                            <ChevronDown className="w-3 h-3" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Difficulty Level Selector with rich pedagogical guidance */}
        <div className="bg-gradient-to-br from-slate-50 via-sky-50/30 to-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5 pb-3 border-b border-slate-200/80">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Gauge className="w-5 h-5 text-sky-600" />
                <span className="text-sm font-bold text-slate-900">
                  កម្រិតលំបាកនៃមេរៀន និងលំហាត់សម្រាប់ AI (Lesson Difficulty Level) <span className="text-red-500">*</span>
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
                  តម្រូវតាមកម្រិតសិស្ស
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                ជ្រើសរើសកម្រិតលំបាក ដើម្បីឱ្យ AI រៀបចំខ្លឹមសារលំហាត់រំឭក (ជំហានទី២), លំហាត់មេរៀនថ្មី (ជំហានទី៣), និងលំហាត់ពង្រឹង (ជំហានទី៤) ឱ្យសមស្របតាមសមត្ថភាពសិស្សក្នុងថ្នាក់។
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
              <span className="text-slate-500 font-medium">កម្រិតបច្ចុប្បន្ន៖</span>
              <span className={`font-bold ${
                (generalInfo.difficultyLevel || 'medium') === 'easy'
                  ? 'text-emerald-700'
                  : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                  ? 'text-purple-700'
                  : 'text-sky-700'
              }`}>
                {(generalInfo.difficultyLevel || 'medium') === 'easy'
                  ? '🟢 មូលដ្ឋាន / ងាយ (Easy)'
                  : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                  ? '🟣 ខ្ពស់ / PISA (Advanced)'
                  : '🔵 ស្តង់ដារ / មធ្យម (Medium)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DIFFICULTY_CONFIG.map((opt) => {
              const isSelected = (generalInfo.difficultyLevel || 'medium') === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => onChangeGeneralInfo({ difficultyLevel: opt.id })}
                  className={`relative p-3.5 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between shadow-2xs ${
                    isSelected
                      ? opt.colorBorderSelected
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${opt.colorBadge}`}>
                        {opt.badgeKh}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition ${
                          isSelected
                            ? 'bg-sky-600 text-white shadow-2xs'
                            : 'border border-slate-300 text-transparent'
                        }`}
                      >
                        ✓
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm font-bold text-slate-900 mb-1.5 flex items-center gap-1.5">
                      {opt.id === 'easy' && <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
                      {opt.id === 'medium' && <Target className="w-4 h-4 text-sky-600 shrink-0" />}
                      {opt.id === 'advanced' && <Flame className="w-4 h-4 text-purple-600 shrink-0" />}
                      <span>{opt.titleKh}</span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                      {opt.descKh}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 space-y-1 text-[11px]">
                    <div className="flex items-start gap-1 text-slate-600">
                      <span className="font-semibold text-slate-700 shrink-0">🎯 សិស្សគោលដៅ៖</span>
                      <span>{opt.targetKh}</span>
                    </div>
                    <div className="flex items-start gap-1 text-sky-800">
                      <span className="font-semibold text-sky-900 shrink-0">⚡ ខ្លឹមសារលំហាត់ AI៖</span>
                      <span>{opt.exerciseScopeKh}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 3: Methodology and Strategies */}
        <div>
          <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm border-b border-slate-100 pb-2">
            <Lightbulb className="w-4 h-4 text-sky-600" />
            <span>វិធីសាស្ត្រ និងយុទ្ធវិធីបង្រៀន (Teaching Methodology & Strategies)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                វិធីសាស្ត្របង្រៀន (Teaching Method)
              </label>
              <select
                aria-label="វិធីសាស្ត្របង្រៀន"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 mb-2"
                value={generalInfo.methodology}
                onChange={(e) => onChangeGeneralInfo({ methodology: e.target.value })}
              >
                {COMMON_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={generalInfo.methodology}
                onChange={(e) => onChangeGeneralInfo({ methodology: e.target.value })}
                placeholder="ឬសរសេរវិធីសាស្ត្រដោយផ្ទាល់..."
                className="w-full text-xs rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                យុទ្ធវិធីបង្រៀន (Strategy / Technique)
              </label>
              <select
                aria-label="យុទ្ធវិធីបង្រៀន"
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 mb-2"
                value={generalInfo.strategy}
                onChange={(e) => onChangeGeneralInfo({ strategy: e.target.value })}
              >
                {COMMON_STRATEGIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={generalInfo.strategy}
                onChange={(e) => onChangeGeneralInfo({ strategy: e.target.value })}
                placeholder="ឬសរសេរយុទ្ធវិធីដោយផ្ទាល់..."
                className="w-full text-xs rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-slate-700"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Additional Notes / Prompt Customization */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              ការណែនាំបន្ថែមទៅកាន់ AI (ស្រេចចិត្ត / Additional Instructions)
            </label>
            <span className="text-[11px] text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full font-medium">
              💡 ចុចជ្រើសសំណើរគំរូ ៤ ចំណុច ឬសរសេរបន្ថែមដោយសេរី
            </span>
          </div>

          {/* 4 Sample Prompt Suggestions (សំណើរគំរូ ៤ ចំណុចនៅមុខ) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              {
                num: '១',
                title: 'សំណួរបំផុសគំនិត & ជីវភាពជាក់ស្តែង',
                desc: 'ចោទសួរគន្លឹះ និងភ្ជាប់ទៅជីវិតរស់នៅជាក់ស្តែង',
                text: 'សូមបន្ថែមសំណួរបំផុសគំនិតគន្លឹះ និងភ្ជាប់ខ្លឹមសារមេរៀនទៅនឹងជីវភាពរស់នៅជាក់ស្តែងរបស់សិស្សឱ្យបានច្រើន។',
              },
              {
                num: '២',
                title: 'ការអនុវត្តជាក្រុម (Think-Pair-Share)',
                desc: 'ពិភាក្សាជាដៃគូ និងសកម្មភាពជាក្រុមតូច',
                text: 'សូមផ្តោតលើការពិភាក្សាជាដៃគូ (Think-Pair-Share) និងកិច្ចការជាក្រុមតូចៗ ឱ្យសិស្សបានធ្វើសកម្មភាពច្រើន។',
              },
              {
                num: '៣',
                title: 'ការវាយតម្លៃរហ័ស (Exit Ticket / Sticky Notes)',
                desc: 'វាស់ស្ទង់ការយល់ដឹងសិស្សគ្រប់គ្នានៅចុងម៉ោង',
                text: 'សូមដាក់ការវាយតម្លៃរហ័សនៅចុងម៉ោងតាមរយៈ Exit Ticket ឬ Sticky Notes ដើម្បីវាស់ស្ទង់ការយល់ដឹងសិស្សគ្រប់គ្នា។',
              },
              {
                num: '៤',
                title: 'សម្ភារឧបទេស & ការពិសោធជាក់ស្តែង',
                desc: 'ណែនាំសម្ភារងាយរក និងជំហានបង្ហាញជាក់ស្តែង',
                text: 'សូមណែនាំសម្ភារឧបទេសងាយរកក្នុងមូលដ្ឋាន និងជំហានអនុវត្ត/ពិសោធន៍ជាក់ស្តែងឱ្យបានច្បាស់លាស់។',
              },
            ].map((item) => {
              const isSelected = customPrompt.includes(item.text);
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => {
                    if (!customPrompt.trim()) {
                      setCustomPrompt(item.text);
                    } else if (isSelected) {
                      const updated = customPrompt
                        .replace(item.text, '')
                        .replace(/•\s*$/, '')
                        .replace(/\n\s*\n+/g, '\n')
                        .trim();
                      setCustomPrompt(updated);
                    } else {
                      setCustomPrompt(`${customPrompt.trim()}\n• ${item.text}`);
                    }
                  }}
                  className={`text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 cursor-pointer shadow-2xs ${
                    isSelected
                      ? 'bg-sky-50/90 border-sky-400 text-sky-950 ring-1 ring-sky-400/50'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 hover:border-sky-300'
                  }`}
                >
                  <span
                    className={`shrink-0 w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {isSelected ? '✓' : item.num}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold truncate flex items-center gap-1">
                      <span>{item.title}</span>
                      {isSelected && <span className="text-[10px] text-sky-600 font-semibold">(បានរើស)</span>}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Textarea for custom prompt - 100% visible high contrast */}
          <div className="relative">
            <textarea
              rows={3}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="ឧទាហរណ៍៖ សូមផ្តោតខ្លាំងលើការបំប្លែងខ្នាត Kelvin និងការបិទ sticky notes វាយតម្លៃ... ឬ ចុចលើចំណុចគំរូទាំង ៤ ខាងលើដើម្បីបញ្ចូលស្វ័យប្រវត្តិ..."
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-950 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs leading-relaxed"
            />
            {customPrompt.trim() && (
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1 px-1">
                <span>អក្សរសរុប៖ {customPrompt.length} តួអក្សរ</span>
                <button
                  type="button"
                  onClick={() => setCustomPrompt('')}
                  className="text-rose-600 hover:text-rose-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
                >
                  ✕ សម្អាតការណែនាំ (Clear)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500">
              💡 កម្រិតលំបាកលំហាត់ AI៖
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                (generalInfo.difficultyLevel || 'medium') === 'easy'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                  ? 'bg-purple-50 text-purple-800 border-purple-300'
                  : 'bg-sky-50 text-sky-800 border-sky-300'
              }`}
            >
              {(generalInfo.difficultyLevel || 'medium') === 'easy' && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />}
              {(generalInfo.difficultyLevel || 'medium') === 'medium' && <Target className="w-3.5 h-3.5 text-sky-600" />}
              {(generalInfo.difficultyLevel || 'medium') === 'advanced' && <Flame className="w-3.5 h-3.5 text-purple-600" />}
              <span>
                {(generalInfo.difficultyLevel || 'medium') === 'easy'
                  ? 'កម្រិតមូលដ្ឋាន / ងាយ (Easy)'
                  : (generalInfo.difficultyLevel || 'medium') === 'advanced'
                  ? 'កម្រិតខ្ពស់ / PISA (Advanced)'
                  : 'កម្រិតស្តង់ដារ / មធ្យម (Medium)'}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-sky-600 via-sky-700 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white rounded-lg font-semibold text-xs shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'កំពុងរៀបចំកិច្ចតែងការដោយ AI...' : 'បង្កើតកិច្ចតែងការឥឡូវនេះ (Generate)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

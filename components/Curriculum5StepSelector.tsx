'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  GraduationCap,
  BookOpen,
  Bookmark,
  Layers,
  ListOrdered,
  FileText,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Check,
  Search,
  Filter,
  Download,
  ExternalLink,
  ChevronRight,
  BookMarked,
  Info,
  Calendar,
  X,
  FileCheck,
} from 'lucide-react';
import {
  ALL_GRADES,
  PRIMARY_GRADES,
  LOWER_SECONDARY_GRADES,
  UPPER_SECONDARY_GRADES,
  getSubjectsForGrade,
  getLessonsForGradeAndSubject,
  getDetailedSubTopicsForLesson,
  CurriculumLesson,
  SUBTOPIC_SEPARATOR,
  MAX_SUBTOPICS_PER_SESSION,
  parseSelectedSubTopics,
} from '@/lib/curriculum';
import { LessonPlanData, LessonGeneralInfo } from '@/types/lesson-plan';

interface Curriculum5StepSelectorProps {
  currentGrade: string;
  currentSubject: string;
  currentChapter?: string;
  currentLessonTitle?: string;
  currentSubTopic?: string;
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
  isModal?: boolean;
  onClose?: () => void;
}

export function Curriculum5StepSelector({
  currentGrade,
  currentSubject,
  currentChapter,
  currentLessonTitle,
  currentSubTopic,
  onApplyLesson,
  isModal = false,
  onClose,
}: Curriculum5StepSelectorProps) {
  // 5 Step initial state
  const initialGrade = currentGrade || 'ថ្នាក់ទី១១';
  const initialSubject = currentSubject || 'គណិតវិទ្យា';
  const initLessons = useMemo(() => getLessonsForGradeAndSubject(initialGrade, initialSubject), [initialGrade, initialSubject]);
  const initChapters = useMemo(() => Array.from(new Set(initLessons.map((l) => l.chapter).filter(Boolean))), [initLessons]);
  const initChapter = currentChapter && initChapters.includes(currentChapter) ? currentChapter : (initChapters[0] || '');
  const initLesson = initLessons.find((l) => l.lessonTitle === currentLessonTitle) || initLessons.find((l) => l.chapter === initChapter) || initLessons[0] || null;
  const initSubTopic = currentSubTopic || initLesson?.subTopicsList?.[0] || initLesson?.subTopic || '';

  const [selectedGrade, setSelectedGrade] = useState<string>(initialGrade);
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubject);
  const [selectedChapter, setSelectedChapter] = useState<string>(initChapter);
  const [selectedLesson, setSelectedLesson] = useState<CurriculumLesson | null>(initLesson);
  const [selectedSubTopic, setSelectedSubTopic] = useState<string>(initSubTopic);
  const [subTopicHint, setSubTopicHint] = useState<string | null>(null);
  const [activeStepTab, setActiveStepTab] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFilePreview, setShowFilePreview] = useState<boolean>(false);

  // Available subjects for selected grade
  const availableSubjects = useMemo(() => {
    return getSubjectsForGrade(selectedGrade);
  }, [selectedGrade]);

  // Lessons for current grade and subject
  const availableLessons = useMemo(() => {
    return getLessonsForGradeAndSubject(selectedGrade, selectedSubject);
  }, [selectedGrade, selectedSubject]);

  // Unique chapters
  const uniqueChapters = useMemo(() => {
    const list: string[] = [];
    for (const l of availableLessons) {
      if (l.chapter && !list.includes(l.chapter)) {
        list.push(l.chapter);
      }
    }
    return list;
  }, [availableLessons]);

  // Filtered lessons in selected chapter
  const lessonsInChapter = useMemo(() => {
    return availableLessons.filter((l) => {
      const matchChapter = !selectedChapter || l.chapter === selectedChapter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        l.lessonTitle.toLowerCase().includes(q) ||
        (l.subTopic && l.subTopic.toLowerCase().includes(q)) ||
        (l.keyConcepts && l.keyConcepts.some((k) => k.toLowerCase().includes(q)));
      return matchChapter && matchQuery;
    });
  }, [availableLessons, selectedChapter, searchQuery]);

  // Handle step progression
  const handleSelectGrade = (g: string) => {
    setSelectedGrade(g);
    const newSubjects = getSubjectsForGrade(g);
    const newSub = newSubjects.includes(selectedSubject) ? selectedSubject : (newSubjects[0] || 'គណិតវិទ្យា');
    setSelectedSubject(newSub);
    const lessons = getLessonsForGradeAndSubject(g, newSub);
    const chapters = Array.from(new Set(lessons.map((l) => l.chapter).filter(Boolean)));
    const ch = chapters[0] || '';
    setSelectedChapter(ch);
    const inCh = lessons.filter((l) => !ch || l.chapter === ch);
    const chosen = inCh[0] || null;
    setSelectedLesson(chosen);
    setSelectedSubTopic(chosen?.subTopicsList?.[0] || chosen?.subTopic || '');
    setActiveStepTab(2);
  };

  const handleSelectSubject = (s: string) => {
    setSelectedSubject(s);
    const lessons = getLessonsForGradeAndSubject(selectedGrade, s);
    const chapters = Array.from(new Set(lessons.map((l) => l.chapter).filter(Boolean)));
    const ch = chapters[0] || '';
    setSelectedChapter(ch);
    const inCh = lessons.filter((l) => !ch || l.chapter === ch);
    const chosen = inCh[0] || null;
    setSelectedLesson(chosen);
    setSelectedSubTopic(chosen?.subTopicsList?.[0] || chosen?.subTopic || '');
    setActiveStepTab(3);
  };

  const handleSelectChapter = (ch: string) => {
    setSelectedChapter(ch);
    const inCh = availableLessons.filter((l) => !ch || l.chapter === ch);
    const chosen = inCh[0] || null;
    setSelectedLesson(chosen);
    setSelectedSubTopic(chosen?.subTopicsList?.[0] || chosen?.subTopic || '');
    setActiveStepTab(4);
  };

  // Memoize detailed subtopics for selected lesson
  const detailedSubTopics = useMemo(() => {
    return getDetailedSubTopicsForLesson(selectedLesson, selectedLesson?.lessonTitle, selectedGrade, selectedSubject);
  }, [selectedLesson, selectedGrade, selectedSubject]);

  const selectedSubTopicsList = useMemo(
    () => parseSelectedSubTopics(selectedSubTopic),
    [selectedSubTopic]
  );

  const handleSelectLesson = (l: CurriculumLesson) => {
    setSelectedLesson(l);
    setSubTopicHint(null);
    const subTopics = getDetailedSubTopicsForLesson(l, l.lessonTitle, selectedGrade, selectedSubject);
    setSelectedSubTopic(subTopics[0] || l.subTopicsList?.[0] || l.subTopic || '');
    setActiveStepTab(5);
  };

  const handleSelectSubTopicCount = (count: 1 | 2) => {
    setSubTopicHint(null);
    if (selectedSubTopicsList.length > count) {
      setSelectedSubTopic(selectedSubTopicsList.slice(0, count).join(SUBTOPIC_SEPARATOR));
      return;
    }
    if (selectedSubTopicsList.length < count && detailedSubTopics.length > 0) {
      const first = selectedSubTopicsList[0];
      const startIdx = first ? Math.max(0, detailedSubTopics.indexOf(first)) : 0;
      const merged = first ? [first] : [];
      for (let i = startIdx; i < detailedSubTopics.length && merged.length < count; i++) {
        if (!merged.includes(detailedSubTopics[i])) merged.push(detailedSubTopics[i]);
      }
      for (let i = 0; i < detailedSubTopics.length && merged.length < count; i++) {
        if (!merged.includes(detailedSubTopics[i])) merged.push(detailedSubTopics[i]);
      }
      setSelectedSubTopic(merged.join(SUBTOPIC_SEPARATOR));
    }
  };

  const handleSelectSubTopic = (sub: string) => {
    setSubTopicHint(null);
    const idx = selectedSubTopicsList.indexOf(sub);
    if (idx !== -1) {
      if (selectedSubTopicsList.length <= 1) return;
      setSelectedSubTopic(
        selectedSubTopicsList.filter((item) => item !== sub).join(SUBTOPIC_SEPARATOR)
      );
      return;
    }
    if (selectedSubTopicsList.length >= MAX_SUBTOPICS_PER_SESSION) {
      setSubTopicHint('ជ្រើសបានអតិបរមា ២ ចំណុច (ម្ដង ១ ចំណុច ឬ ២ ចំណុច) — សូមដក ១ ចំណុចចេញមុន');
      return;
    }
    setSelectedSubTopic([...selectedSubTopicsList, sub].join(SUBTOPIC_SEPARATOR));
  };

  const handleApply = (autoGenerateAI: boolean = false) => {
    const target = selectedLesson || lessonsInChapter[0];
    if (!target) return;
    onApplyLesson({
      grade: selectedGrade,
      subject: selectedSubject,
      chapter: selectedChapter || target.chapter,
      lessonTitle: target.lessonTitle,
      subTopic: selectedSubTopic || target.subTopicsList?.[0] || target.subTopic,
      keyConcepts: target.keyConcepts,
      suggestedMaterials: target.suggestedMaterials,
      objectives: target.objectives,
      referenceFile: target.referenceFile,
      autoGenerateAI,
    });
    if (onClose) onClose();
  };

  // Education level badge
  const educationLevelLabel = useMemo(() => {
    if (PRIMARY_GRADES.includes(selectedGrade)) return 'កម្រិតបឋមសិក្សា (ថ្នាក់ទី១-៦)';
    if (LOWER_SECONDARY_GRADES.includes(selectedGrade)) return 'កម្រិតអនុវិទ្យាល័យ (ថ្នាក់ទី៧-៩)';
    return 'កម្រិតវិទ្យាល័យ (ថ្នាក់ទី១០-១២)';
  }, [selectedGrade]);

  const stepItems = [
    { num: 1, title: '១. រើសថ្នាក់', subtitle: selectedGrade, done: !!selectedGrade },
    { num: 2, title: '២. រើសមុខវិជ្ជា', subtitle: selectedSubject, done: !!selectedSubject },
    {
      num: 3,
      title: '៣. រើសជំពូក',
      subtitle: selectedChapter ? selectedChapter.slice(0, 24) + '...' : 'មិនទាន់រើស',
      done: !!selectedChapter,
    },
    {
      num: 4,
      title: '៤. រើសមេរៀន',
      subtitle: selectedLesson ? selectedLesson.lessonTitle.slice(0, 24) + '...' : 'មិនទាន់រើស',
      done: !!selectedLesson,
    },
    {
      num: 5,
      title: '៥. ខ្លឹមសាររង',
      subtitle: selectedSubTopic ? selectedSubTopic.slice(0, 24) + '...' : 'មិនទាន់រើស',
      done: !!selectedSubTopic,
    },
  ];

  return (
    <div className={`bg-white rounded-2xl ${isModal ? 'p-6 max-w-5xl mx-auto' : 'p-4 sm:p-5 border border-sky-200 shadow-sm'}`}>
      {/* Top Banner / Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="bg-sky-900 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              លំហូរ ៥ ជំហានស្វ័យប្រវត្តិតាមកម្មវិធីសិក្សាជាតិ
            </span>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold px-2 py-0.5 rounded-full">
              {educationLevelLabel}
            </span>
            <span className="bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold px-2 py-0.5 rounded-full">
              មានគ្រប់ {availableLessons.length} មេរៀន ក្នុង {uniqueChapters.length} ជំពូក
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            មុនចាប់ផ្ដើមកិច្ចតែងការ៖ ជ្រើសរើសមេរៀន និងខ្លឹមសាររងឱ្យបានត្រឹមត្រូវ
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            អនុវត្តតាម ៥ ជំហាន៖ <span className="font-semibold text-sky-800">១. រើសថ្នាក់ → ២. រើសមុខវិជ្ជា → ៣. រើសជំពូក → ៤. រើសមេរៀន → ៥. រើសខ្លឹមសាររង</span>
          </p>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            title="បិទ"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* 5 Step Progress Header Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 my-4">
        {stepItems.map((step) => {
          const isActive = activeStepTab === step.num;
          return (
            <button
              key={step.num}
              type="button"
              onClick={() => setActiveStepTab(step.num)}
              className={`text-left p-2.5 rounded-xl border transition cursor-pointer relative ${
                isActive
                  ? 'bg-sky-600 text-white border-sky-700 shadow-sm ring-2 ring-sky-200'
                  : step.done
                  ? 'bg-sky-50/70 border-sky-200 text-slate-800 hover:bg-sky-100/70'
                  : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-[11px] font-bold ${isActive ? 'text-white' : 'text-slate-800'}`}>
                  {step.title}
                </span>
                {step.done && !isActive && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                )}
              </div>
              <div
                className={`text-[10px] truncate ${
                  isActive ? 'text-sky-100' : 'text-slate-500 font-medium'
                }`}
              >
                {step.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Step Content Container */}
      <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80">
        {/* ================= STEP 1: SELECT GRADE ================= */}
        {activeStepTab === 1 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-sky-600" />
                <span>ជំហានទី១៖ ជ្រើសរើសកម្រិតថ្នាក់ (ថ្នាក់ទី១ ដល់ ទី១២)</span>
              </span>
              <span className="text-[11px] text-slate-500">ចុចលើថ្នាក់ដើម្បីបន្តទៅមុខវិជ្ជា</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Primary */}
              <div className="bg-white p-3 rounded-xl border border-emerald-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-emerald-100">
                  <span className="text-xs font-bold text-emerald-800">🎒 បឋមសិក្សា (ថ្នាក់ទី១-៦)</span>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold">៦ ថ្នាក់</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PRIMARY_GRADES.map((g) => {
                    const isSelected = selectedGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleSelectGrade(g)}
                        className={`py-2 px-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-300'
                            : 'bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200/80'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lower Secondary */}
              <div className="bg-white p-3 rounded-xl border border-blue-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-blue-100">
                  <span className="text-xs font-bold text-blue-800">📚 អនុវិទ្យាល័យ (ថ្នាក់ទី៧-៩)</span>
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold">៣ ថ្នាក់</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {LOWER_SECONDARY_GRADES.map((g) => {
                    const isSelected = selectedGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleSelectGrade(g)}
                        className={`py-2 px-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-300'
                            : 'bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-900 border border-slate-200/80'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upper Secondary */}
              <div className="bg-white p-3 rounded-xl border border-indigo-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-indigo-100">
                  <span className="text-xs font-bold text-indigo-800">🎓 វិទ្យាល័យ (ថ្នាក់ទី១០-១២)</span>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold">៣ ថ្នាក់</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {UPPER_SECONDARY_GRADES.map((g) => {
                    const isSelected = selectedGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleSelectGrade(g)}
                        className={`py-2 px-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300'
                            : 'bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-900 border border-slate-200/80'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 2: SELECT SUBJECT ================= */}
        {activeStepTab === 2 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-sky-600" />
                <span>ជំហានទី២៖ ជ្រើសរើសមុខវិជ្ជាសម្រាប់ {selectedGrade} ({availableSubjects.length} មុខវិជ្ជា)</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveStepTab(1)}
                className="text-[11px] text-sky-600 hover:underline font-semibold"
              >
                ← ប្តូរថ្នាក់
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {availableSubjects.map((sub) => {
                const isSelected = selectedSubject === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => handleSelectSubject(sub)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-sky-600 text-white border-sky-700 shadow-sm ring-2 ring-sky-300'
                        : 'bg-white text-slate-800 hover:bg-sky-50 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <div className="font-bold text-xs truncate">{sub}</div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= STEP 3: SELECT CHAPTER ================= */}
        {activeStepTab === 3 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-sky-600" />
                <span>
                  ជំហានទី៣៖ ជ្រើសរើសជំពូក ({uniqueChapters.length} ជំពូក ក្នុងសៀវភៅពុម្ព MoEYS)
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full">
                  {selectedGrade} • {selectedSubject}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStepTab(2)}
                  className="text-[11px] text-sky-600 hover:underline font-semibold"
                >
                  ← ប្តូរមុខវិជ្ជា
                </button>
              </div>
            </div>

            {uniqueChapters.length === 0 ? (
              <div className="p-4 bg-white rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                កំពុងទាញយកទិន្នន័យជំពូក...
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {uniqueChapters.map((ch, idx) => {
                  const isSelected = selectedChapter === ch;
                  const lessonsCount = availableLessons.filter((l) => l.chapter === ch).length;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => handleSelectChapter(ch)}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-sky-600 text-white border-sky-700 shadow-sm ring-2 ring-sky-300'
                          : 'bg-white text-slate-800 hover:bg-sky-50 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="font-moul text-xs leading-snug">{ch}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {lessonsCount} មេរៀន
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] mt-1 font-medium opacity-90">
                        <span>ចុចដើម្បីមើលមេរៀនក្នុងជំពូកនេះ</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 4: SELECT LESSON ================= */}
        {activeStepTab === 4 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <ListOrdered className="w-4 h-4 text-sky-600" />
                  <span>ជំហានទី៤៖ ជ្រើសរើសមេរៀនក្នុង {selectedChapter}</span>
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  មាន {lessonsInChapter.length} មេរៀន — ចុចលើមេរៀនដើម្បីជ្រើសរើសខ្លឹមសាររងបង្រៀន
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3 h-3 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ស្វែងរកមេរៀន..."
                    className="text-xs rounded-lg border border-slate-200 bg-white pl-7 pr-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStepTab(3)}
                  className="text-[11px] text-sky-600 hover:underline font-semibold shrink-0"
                >
                  ← ប្តូរជំពូក
                </button>
              </div>
            </div>

            {lessonsInChapter.length === 0 ? (
              <div className="p-4 bg-white rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                ពុំមានមេរៀនត្រូវគ្នានឹងពាក្យស្វែងរកឡើយ។
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                {lessonsInChapter.map((l) => {
                  const isSelected = selectedLesson?.id === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => handleSelectLesson(l)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-sky-600 text-white border-sky-700 shadow-sm ring-2 ring-sky-300'
                          : 'bg-white text-slate-800 hover:bg-sky-50 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <h4 className="font-moul text-xs leading-snug">{l.lessonTitle}</h4>
                          {isSelected && <Check className="w-4 h-4 text-white shrink-0" />}
                        </div>
                        <p
                          className={`text-[11px] line-clamp-2 leading-relaxed ${
                            isSelected ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          {l.subTopic}
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100/60 flex items-center justify-between text-[10px]">
                        <span
                          className={`font-semibold ${
                            isSelected ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          {l.subTopicsList ? `${l.subTopicsList.length} ខ្លឹមសាររង` : '១ ខ្លឹមសារ'}
                        </span>
                        {l.referenceFile && (
                          <span
                            className={`font-medium ${
                              isSelected ? 'text-sky-100' : 'text-sky-700'
                            }`}
                          >
                            📖 {l.referenceFile.page || 'សៀវភៅពុម្ព'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 5: SELECT SUB-TOPIC ================= */}
        {activeStepTab === 5 && selectedLesson && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-sky-600" />
                  <span>ជំហានទី៥៖ ជ្រើសរើសខ្លឹមសាររងបង្រៀន (Sub-topic / Section សម្រាប់ ៤៥ នាទី)</span>
                </span>
                <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
                  មេរៀន៖ <span className="font-moul text-sky-900">{selectedLesson.lessonTitle}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveStepTab(4)}
                className="text-[11px] text-sky-600 hover:underline font-semibold"
              >
                ← ប្តូរមេរៀន
              </button>
            </div>

            {/* List of sub-topics */}
            <div className="space-y-2 mb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-slate-700">
                  ជ្រើសរើសចំណុចរងលម្អិត (ម្ដង ១ ឬ ២ ចំណុច — បានជ្រើស {Math.min(selectedSubTopicsList.length, 2)}/2) ៖
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectSubTopicCount(1)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                      selectedSubTopicsList.length <= 1
                        ? 'bg-sky-600 text-white border-sky-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                    }`}
                  >
                    ១ ចំណុច
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSubTopicCount(2)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                      selectedSubTopicsList.length >= 2
                        ? 'bg-sky-600 text-white border-sky-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                    }`}
                  >
                    ២ ចំណុច
                  </button>
                </div>
              </div>

              {subTopicHint && (
                <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span>{subTopicHint}</span>
                  <button
                    type="button"
                    onClick={() => setSubTopicHint(null)}
                    className="text-amber-600 hover:text-amber-900 cursor-pointer"
                    aria-label="បិទ"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {detailedSubTopics.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {detailedSubTopics.map((st, idx) => {
                    const selectedOrder = selectedSubTopicsList.indexOf(st);
                    const isSelected = selectedOrder !== -1;
                    const isAtCap = !isSelected && selectedSubTopicsList.length >= MAX_SUBTOPICS_PER_SESSION;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectSubTopic(st)}
                        className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-sky-600 text-white border-sky-700 shadow-xs ring-2 ring-sky-300'
                            : isAtCap
                            ? 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800'
                            : 'bg-white text-slate-800 hover:bg-sky-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                              isSelected ? 'bg-white text-sky-700' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isSelected ? selectedOrder + 1 : idx + 1}
                          </span>
                          <span className="text-xs font-semibold leading-relaxed line-clamp-2">{st}</span>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Editable input to type or customize freely */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 mt-3">
                <div className="text-xs font-bold text-slate-800 mb-1 flex items-center justify-between">
                  <span>✏️ ខ្លឹមសាររងដែលបានជ្រើស ឬវាយបញ្ចូលផ្ទាល់ខ្លួន៖</span>
                  <span className="text-[10px] text-slate-500 font-normal">អាចកែសម្រួលបានតាមចិត្ត</span>
                </div>
                <input
                  type="text"
                  value={selectedSubTopic}
                  onChange={(e) => {
                    setSubTopicHint(null);
                    setSelectedSubTopic(e.target.value);
                  }}
                  className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium bg-white"
                  placeholder="វាយបញ្ចូល ឬកែប្រែខ្លឹមសាររង..."
                />
              </div>
            </div>

            {/* Reference file & Key Concepts Panel */}
            <div className="bg-white rounded-xl p-3.5 border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mb-3">
              {/* Textbook & File Reference */}
              <div>
                <div className="font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  <span>ឯកសារយោង និងសៀវភៅពុម្ពក្រសួង MoEYS</span>
                </div>
                {selectedLesson.referenceFile ? (
                  <div className="bg-sky-50/80 border border-sky-200 rounded-lg p-2.5 flex items-center justify-between">
                    <div className="truncate pr-2">
                      <div className="font-bold text-sky-950 truncate">
                        {selectedLesson.referenceFile.name}
                      </div>
                      <div className="text-[10.5px] text-sky-700 mt-0.5">
                        ទំហំ៖ {selectedLesson.referenceFile.size} • {selectedLesson.referenceFile.page}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowFilePreview(!showFilePreview)}
                      className="px-2.5 py-1 text-[10.5px] font-bold bg-white text-sky-700 border border-sky-300 rounded hover:bg-sky-100 transition shrink-0"
                    >
                      {showFilePreview ? 'បិទមើល' : '📖 មើលឯកសារ'}
                    </button>
                  </div>
                ) : (
                  <div className="text-slate-500 text-[11px]">
                    សៀវភៅគោលក្រសួងអប់រំ យុវជន និងកីឡា
                  </div>
                )}

                {showFilePreview && selectedLesson.referenceFile && (
                  <div className="mt-2 p-2.5 bg-slate-50 rounded border border-slate-200 text-[11px] text-slate-700 space-y-1">
                    <div><strong>ឯកសារ៖</strong> {selectedLesson.referenceFile.name}</div>
                    <div><strong>ទីតាំងទំព័រ៖</strong> {selectedLesson.referenceFile.page}</div>
                    <div className="text-emerald-700 font-semibold">✓ ផ្ទៀងផ្ទាត់រួចរាល់តាមកម្មវិធីសិក្សាជាតិ ២០២៤-២០២៦</div>
                  </div>
                )}
              </div>

              {/* Key concepts & Materials */}
              <div>
                <div className="font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5 text-amber-600" />
                  <span>គោលគំនិតគន្លឹះ និងសម្ភារឧបទេស</span>
                </div>
                {selectedLesson.keyConcepts && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {selectedLesson.keyConcepts.map((kc, i) => (
                      <span
                        key={i}
                        className="bg-slate-100 text-slate-700 border border-slate-200 text-[10px] px-1.5 py-0.5 rounded font-medium"
                      >
                        {kc}
                      </span>
                    ))}
                  </div>
                )}
                {selectedLesson.suggestedMaterials && (
                  <div className="text-[11px] text-slate-600">
                    <strong>សម្ភារៈ៖</strong> {selectedLesson.suggestedMaterials.join(', ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Summary & Actions Bar */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-900">បានជ្រើស៖</span>
            <span className="bg-sky-100 text-sky-900 font-bold px-2 py-0.5 rounded">
              {selectedGrade}
            </span>
            <span className="bg-sky-100 text-sky-900 font-bold px-2 py-0.5 rounded">
              {selectedSubject}
            </span>
            {selectedLesson && (
              <span className="font-moul bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded truncate max-w-[260px]">
                {selectedLesson.lessonTitle}
              </span>
            )}
          </div>
          {selectedSubTopic && (
            <div className="text-[11px] text-slate-500 mt-1 truncate max-w-xl">
              <strong>ខ្លឹមសាររង៖</strong> {selectedSubTopic}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeStepTab < 5 ? (
            <button
              type="button"
              onClick={() => setActiveStepTab((prev) => Math.min(prev + 1, 5))}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition cursor-pointer shadow-xs"
            >
              <span>ជំហានបន្ទាប់</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleApply(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>🚀 ចាប់ផ្ដើមកិច្ចតែងការនេះ</span>
              </button>

              <button
                type="button"
                onClick={() => handleApply(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 rounded-xl text-xs font-bold hover:brightness-105 transition cursor-pointer shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>⚡ បង្កើតជាមួយ AI ភ្លាមៗ</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

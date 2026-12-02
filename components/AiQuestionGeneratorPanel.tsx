'use client';

import React, { useState, useMemo } from 'react';
import {
  BankQuestion,
  BloomTaxonomyLevel,
  QuestionType,
  DifficultyLevel,
  BLOOM_TAXONOMY_LEVELS,
} from '@/types/question-bank';
import {
  PRIMARY_GRADES,
  LOWER_SECONDARY_GRADES,
  UPPER_SECONDARY_GRADES,
  getSubjectsForGrade,
  getLessonsForGradeAndSubject,
  CurriculumLesson,
} from '@/lib/curriculum';
import { toKhmerNumber } from '@/lib/question-bank-storage';
import { MathText } from './MathText';
import {
  Sparkles,
  Wand2,
  Loader2,
  CheckCircle,
  AlertCircle,
  Save,
  Trash2,
  ChevronDown,
  ChevronUp,
  Check,
  FileText,
  BookOpen,
} from 'lucide-react';

interface AiQuestionGeneratorPanelProps {
  initialGrade?: string;
  initialSubject?: string;
  onSaveToBank: (
    questions: BankQuestion[],
    meta: { grade: string; subject: string; chapter: string }
  ) => void;
  onSaveAndBuildExam?: (
    questions: BankQuestion[],
    meta: { grade: string; subject: string; chapter: string; lessonTitle: string }
  ) => void;
}

function extractSubTopicsFromLesson(lesson: CurriculumLesson | undefined): string[] {
  if (!lesson) return [];
  const items: string[] = [];
  const pushUnique = (val: string) => {
    const clean = val.trim();
    if (clean && !items.includes(clean)) {
      items.push(clean);
    }
  };

  if (Array.isArray(lesson.subTopicsList) && lesson.subTopicsList.length > 0) {
    lesson.subTopicsList.forEach(pushUnique);
  }

  if (lesson.subTopic) {
    pushUnique(lesson.subTopic);
    const parts = lesson.subTopic.split(/[•;\n]|,\s+/);
    if (parts.length > 1) {
      parts.forEach(pushUnique);
    }
  }

  if (Array.isArray(lesson.keyConcepts) && lesson.keyConcepts.length > 0) {
    lesson.keyConcepts.forEach(pushUnique);
  }

  return items;
}

export const AiQuestionGeneratorPanel: React.FC<AiQuestionGeneratorPanelProps> = ({
  initialGrade = 'ថ្នាក់ទី៧',
  initialSubject = 'គណិតវិទ្យា',
  onSaveToBank,
  onSaveAndBuildExam,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Compute initial cascade synchronously without useEffect
  const initGrade = initialGrade || 'ថ្នាក់ទី៧';
  const initSubjects = getSubjectsForGrade(initGrade);
  const initSubject = initSubjects.includes(initialSubject)
    ? initialSubject
    : initSubjects[0] || 'គណិតវិទ្យា';
  const initLessons = getLessonsForGradeAndSubject(initGrade, initSubject);
  const initFirstLesson = initLessons[0];
  const initFirstSubTopics = extractSubTopicsFromLesson(initFirstLesson);

  const [grade, setGrade] = useState<string>(initGrade);
  const [subject, setSubject] = useState<string>(initSubject);
  const [selectedChapter, setSelectedChapter] = useState<string>(
    initFirstLesson?.chapter || ''
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initFirstLesson?.id || ''
  );
  const [selectedSubTopicOption, setSelectedSubTopicOption] = useState<string>(
    initFirstSubTopics[0] || ''
  );
  const [customSubTopic, setCustomSubTopic] = useState<string>(
    initFirstSubTopics[0] || ''
  );
  const [customChapterInput, setCustomChapterInput] = useState<string>('');
  const [customLessonInput, setCustomLessonInput] = useState<string>('');

  // Generation parameters
  const [focusStyle, setFocusStyle] = useState<'mixed' | 'exercises' | 'questions'>('mixed');
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>([
    'multiple_choice',
    'fill_blank',
    'practical_task',
  ]);
  const [bloomLevels, setBloomLevels] = useState<BloomTaxonomyLevel[]>([
    'remembering',
    'understanding',
    'applying',
    'analyzing',
    'evaluating',
    'creating',
  ]);
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'mixed'>('mixed');
  const [count, setCount] = useState<number>(5);
  const [customPrompt, setCustomPrompt] = useState<string>('');

  // API & Staging state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<BankQuestion[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Derived lists
  const availableSubjects = useMemo(() => getSubjectsForGrade(grade), [grade]);
  const allLessonsForSubject = useMemo(
    () => getLessonsForGradeAndSubject(grade, subject),
    [grade, subject]
  );

  const availableChapters = useMemo(() => {
    const set = new Set<string>();
    allLessonsForSubject.forEach((l) => {
      if (l.chapter) set.add(l.chapter);
    });
    return Array.from(set);
  }, [allLessonsForSubject]);

  const lessonsInChapter = useMemo(() => {
    if (!selectedChapter) return allLessonsForSubject;
    return allLessonsForSubject.filter((l) => l.chapter === selectedChapter);
  }, [allLessonsForSubject, selectedChapter]);

  const activeLesson = useMemo(() => {
    return (
      lessonsInChapter.find((l) => l.id === selectedLessonId) ||
      lessonsInChapter[0] ||
      allLessonsForSubject[0]
    );
  }, [lessonsInChapter, selectedLessonId, allLessonsForSubject]);

  const availableSubTopics = useMemo(
    () => extractSubTopicsFromLesson(activeLesson),
    [activeLesson]
  );

  // Cascading change handlers (no useEffect state resets)
  const applyLessonCascade = (lesson: CurriculumLesson | undefined) => {
    if (!lesson) {
      setSelectedLessonId('');
      setSelectedSubTopicOption('__custom__');
      setCustomSubTopic('');
      return;
    }
    setSelectedLessonId(lesson.id);
    const subs = extractSubTopicsFromLesson(lesson);
    const firstSub = subs[0] || lesson.lessonTitle || '';
    setSelectedSubTopicOption(subs.length > 0 ? firstSub : '__custom__');
    setCustomSubTopic(firstSub);
  };

  const handleGradeChange = (newGrade: string) => {
    setGrade(newGrade);
    const subs = getSubjectsForGrade(newGrade);
    const nextSubject = subs.includes(subject) ? subject : subs[0] || 'គណិតវិទ្យា';
    setSubject(nextSubject);

    const lessons = getLessonsForGradeAndSubject(newGrade, nextSubject);
    const firstChap = lessons[0]?.chapter || '';
    setSelectedChapter(firstChap);
    const chapLessons = firstChap ? lessons.filter((l) => l.chapter === firstChap) : lessons;
    applyLessonCascade(chapLessons[0] || lessons[0]);
  };

  const handleSubjectChange = (newSubject: string) => {
    setSubject(newSubject);
    const lessons = getLessonsForGradeAndSubject(grade, newSubject);
    const firstChap = lessons[0]?.chapter || '';
    setSelectedChapter(firstChap);
    const chapLessons = firstChap ? lessons.filter((l) => l.chapter === firstChap) : lessons;
    applyLessonCascade(chapLessons[0] || lessons[0]);
  };

  const handleChapterChange = (newChapter: string) => {
    setSelectedChapter(newChapter);
    if (newChapter === '__custom__') {
      setSelectedLessonId('__custom__');
      setSelectedSubTopicOption('__custom__');
      return;
    }
    const chapLessons = newChapter
      ? allLessonsForSubject.filter((l) => l.chapter === newChapter)
      : allLessonsForSubject;
    applyLessonCascade(chapLessons[0]);
  };

  const handleLessonChange = (newLessonId: string) => {
    if (newLessonId === '__custom__') {
      setSelectedLessonId('__custom__');
      setSelectedSubTopicOption('__custom__');
      return;
    }
    const found = lessonsInChapter.find((l) => l.id === newLessonId);
    applyLessonCascade(found);
  };

  const handleSubTopicSelectChange = (val: string) => {
    setSelectedSubTopicOption(val);
    if (val !== '__custom__') {
      setCustomSubTopic(val);
    }
  };

  const toggleQuestionType = (t: QuestionType) => {
    setQuestionTypes((prev) => {
      if (prev.includes(t)) {
        return prev.length > 1 ? prev.filter((item) => item !== t) : prev;
      }
      return [...prev, t];
    });
  };

  const toggleBloomLevel = (lvl: BloomTaxonomyLevel) => {
    setBloomLevels((prev) => {
      if (prev.includes(lvl)) {
        return prev.length > 1 ? prev.filter((item) => item !== lvl) : prev;
      }
      return [...prev, lvl];
    });
  };

  const resolvedChapter =
    selectedChapter === '__custom__' ? customChapterInput.trim() : selectedChapter;
  const resolvedLessonTitle =
    selectedLessonId === '__custom__' || !activeLesson
      ? customLessonInput.trim()
      : activeLesson.lessonTitle;
  const resolvedSubTopic = customSubTopic.trim() || resolvedLessonTitle;

  const handleGenerate = async () => {
    if (!resolvedLessonTitle && !resolvedSubTopic) {
      setErrorMsg('សូមជ្រើសរើស ឬបញ្ចូលមេរៀន និងចំណងជើងរងជាមុនសិន។');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade,
          subject,
          chapter: resolvedChapter,
          lessonTitle: resolvedLessonTitle,
          subTopic: resolvedSubTopic,
          keyConcepts: activeLesson?.keyConcepts || [],
          questionTypes,
          bloomLevels,
          difficulty,
          count,
          focusStyle,
          customPrompt,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'មិនអាចបង្កើតសំណួរដោយ AI បានទេ');
      }

      const items = (data.questions || []) as BankQuestion[];
      setGeneratedQuestions(items);
      setSelectedIds(new Set(items.map((q) => q.id)));
      setSuccessMsg(
        `AI បានបង្កើតសំណួរ និងលំហាត់ចំនួន ${toKhmerNumber(items.length)} សម្រាប់ «${resolvedSubTopic}» រួចរាល់! សូមពិនិត្យ និងរក្សាទុកចូលធនាគារ។`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការភ្ជាប់ទៅ AI។ សូមព្យាយាមម្តងទៀត។'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleSelectQuestion = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDiscardGenerated = (id: string) => {
    setGeneratedQuestions((prev) => prev.filter((q) => q.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const selectedQuestionsList = useMemo(
    () => generatedQuestions.filter((q) => selectedIds.has(q.id)),
    [generatedQuestions, selectedIds]
  );

  const handleSaveSelected = () => {
    if (selectedQuestionsList.length === 0) return;
    onSaveToBank(selectedQuestionsList, {
      grade,
      subject,
      chapter: resolvedChapter,
    });
    setGeneratedQuestions([]);
    setSelectedIds(new Set());
    setSuccessMsg(
      `បានរក្សាទុកសំណួរ/លំហាត់ចំនួន ${toKhmerNumber(selectedQuestionsList.length)} ចូលទៅក្នុងធនាគារសំណួរដោយជោគជ័យ!`
    );
  };

  const handleSaveAndBuild = () => {
    if (selectedQuestionsList.length === 0 || !onSaveAndBuildExam) return;
    onSaveAndBuildExam(selectedQuestionsList, {
      grade,
      subject,
      chapter: resolvedChapter,
      lessonTitle: resolvedLessonTitle,
    });
    setGeneratedQuestions([]);
    setSelectedIds(new Set());
  };

  return (
    <div className="bg-linear-to-br from-indigo-50/90 via-sky-50/70 to-white dark:from-slate-800/90 dark:via-indigo-950/30 dark:to-slate-900 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl overflow-hidden shadow-xs">
      {/* Header Bar */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-indigo-100/40 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-linear-to-br from-indigo-600 to-sky-600 text-white rounded-xl shadow-xs">
            <Wand2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold font-serif text-indigo-950 dark:text-indigo-100">
                បង្កើតសំណួរ & លំហាត់ដោយ AI (រើសជំពូក → មេរៀន → ចំណងជើងរង)
              </h3>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-600/10 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200 border border-indigo-300/60 dark:border-indigo-700 rounded-md">
                Gemini AI • ៦ កម្រិត Bloom
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              គ្រាន់តែជ្រើសរើសថ្នាក់ មុខវិជ្ជា ជំពូក មេរៀន និងចំណងជើងរង AI នឹងបង្កើតជាសំណួរ និងលំហាត់អនុវត្តពេញលេញដោយស្វ័យប្រវត្តិ
            </p>
          </div>
        </div>

        <div className="p-1.5 text-indigo-700 dark:text-indigo-300 bg-white/70 dark:bg-slate-800 rounded-lg border border-indigo-200 dark:border-slate-700 shrink-0">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isExpanded && (
        <div className="px-5 pb-5 pt-2 border-t border-indigo-100 dark:border-slate-700/70 space-y-4">
          {/* Step 1: Cascading Curriculum Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Grade */}
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ១. កម្រិតថ្នាក់
              </label>
              <select
                value={grade}
                onChange={(e) => handleGradeChange(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold"
              >
                <optgroup label="បឋមសិក្សា (១-៦)">
                  {PRIMARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="អនុវិទ្យាល័យ (៧-៩)">
                  {LOWER_SECONDARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="វិទ្យាល័យ (១០-១២)">
                  {UPPER_SECONDARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ២. មុខវិជ្ជា
              </label>
              <select
                value={subject}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold text-sky-800 dark:text-sky-300"
              >
                {availableSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Chapter */}
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ៣. ជំពូក ({availableChapters.length} ជំពូក)
              </label>
              <select
                value={selectedChapter}
                onChange={(e) => handleChapterChange(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                {availableChapters.length === 0 && (
                  <option value="">-- មិនមានជំពូកកំណត់ជាក់លាក់ --</option>
                )}
                {availableChapters.map((chap) => (
                  <option key={chap} value={chap}>
                    {chap}
                  </option>
                ))}
                <option value="__custom__">+ បញ្ចូលជំពូកដោយខ្លួនឯង...</option>
              </select>
              {selectedChapter === '__custom__' && (
                <input
                  type="text"
                  value={customChapterInput}
                  onChange={(e) => setCustomChapterInput(e.target.value)}
                  placeholder="វាយឈ្មោះជំពូក..."
                  className="mt-1.5 w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              )}
            </div>

            {/* Lesson */}
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ៤. មេរៀន ({lessonsInChapter.length} មេរៀន)
              </label>
              <select
                value={selectedLessonId}
                onChange={(e) => handleLessonChange(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                {lessonsInChapter.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lessonTitle}
                  </option>
                ))}
                <option value="__custom__">+ បញ្ចូលឈ្មោះមេរៀនដោយខ្លួនឯង...</option>
              </select>
              {(selectedLessonId === '__custom__' || lessonsInChapter.length === 0) && (
                <input
                  type="text"
                  value={customLessonInput}
                  onChange={(e) => setCustomLessonInput(e.target.value)}
                  placeholder="វាយឈ្មោះមេរៀន..."
                  className="mt-1.5 w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              )}
            </div>
          </div>

          {/* Step 2: Sub-topic Picker + Editable Sub-topic */}
          <div className="p-3.5 bg-white/90 dark:bg-slate-900/70 rounded-xl border border-indigo-200/80 dark:border-slate-700 space-y-2.5 text-xs">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1">
                <label className="block text-indigo-950 dark:text-indigo-200 font-bold mb-1 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  <span>៥. ជ្រើសរើសចំណងជើងរង (Sub-topic / ខ្លឹមសាររង)</span>
                </label>
                <select
                  value={selectedSubTopicOption}
                  onChange={(e) => handleSubTopicSelectChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  {availableSubTopics.map((sub, idx) => (
                    <option key={idx} value={sub}>
                      {sub}
                    </option>
                  ))}
                  <option value="__custom__">វាយបញ្ចូលចំណងជើងរងដោយខ្លួនឯង...</option>
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  ចំណងជើងរងជាក់ស្តែង (អាចកែសម្រួលបន្ថែម)
                </label>
                <input
                  type="text"
                  value={customSubTopic}
                  onChange={(e) => setCustomSubTopic(e.target.value)}
                  placeholder="ឧ. ដោះស្រាយសមីការដឺក្រេទី១ មានមួយអញ្ញាត"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium"
                />
              </div>
            </div>

            {availableSubTopics.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
                  ចំណងជើងរងស្នើដោយកម្មវិធី៖
                </span>
                {availableSubTopics.slice(0, 6).map((sub, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedSubTopicOption(sub);
                      setCustomSubTopic(sub);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[11px] border transition-colors cursor-pointer ${
                      customSubTopic === sub
                        ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Generation Style, Formats, Count, Difficulty */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
            <div className="md:col-span-3">
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ប្រភេទលទ្ធផល
              </label>
              <select
                value={focusStyle}
                onChange={(e) => setFocusStyle(e.target.value as 'mixed' | 'exercises' | 'questions')}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="mixed">ទាំងសំណួរ & លំហាត់ចម្រុះ</option>
                <option value="exercises">ផ្តោតលើលំហាត់គណនា / អនុវត្ត</option>
                <option value="questions">ផ្តោតលើសំណួរទ្រឹស្តី / ត្រិះរិះ</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ចំនួន
              </label>
              <select
                value={count}
                onChange={(e) => setCount(parseInt(e.target.value, 10) || 5)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value={3}>៣ សំណួរ/លំហាត់</option>
                <option value={5}>៥ សំណួរ/លំហាត់</option>
                <option value={6}>៦ (គ្រប់ Bloom)</option>
                <option value={8}>៨ សំណួរ/លំហាត់</option>
                <option value={10}>១០ សំណួរ/លំហាត់</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                កម្រិតលំបាក
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as DifficultyLevel | 'mixed')
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="mixed">ចម្រុះ (ងាយ-លំបាក)</option>
                <option value="easy">ងាយ (Easy)</option>
                <option value="medium">មធ្យម (Medium)</option>
                <option value="hard">លំបាក (Hard)</option>
              </select>
            </div>

            <div className="md:col-span-5">
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                ទម្រង់សំណួរ / លំហាត់
              </label>
              <div className="flex flex-wrap gap-2 py-1">
                {[
                  { id: 'multiple_choice' as QuestionType, label: 'ពហុជ្រើសរើស (MCQ)' },
                  { id: 'fill_blank' as QuestionType, label: 'បំពេញចន្លោះ' },
                  { id: 'practical_task' as QuestionType, label: 'លំហាត់ / អនុវត្តផ្ទាល់' },
                ].map((fmt) => {
                  const active = questionTypes.includes(fmt.id);
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => toggleQuestionType(fmt.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      <span>{fmt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bloom Levels Selection + Optional Custom Prompt */}
          <div className="space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                កម្រិត Bloom&apos;s Taxonomy ដែលចង់បង្កើត៖
              </span>
              <button
                type="button"
                onClick={() =>
                  setBloomLevels([
                    'remembering',
                    'understanding',
                    'applying',
                    'analyzing',
                    'evaluating',
                    'creating',
                  ])
                }
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
              >
                ជ្រើសរើសទាំង ៦ កម្រិត
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(BLOOM_TAXONOMY_LEVELS) as BloomTaxonomyLevel[]).map((lvl) => {
                const info = BLOOM_TAXONOMY_LEVELS[lvl];
                const isSelected = bloomLevels.includes(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => toggleBloomLevel(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? `${info.colorBadge} font-bold shadow-2xs`
                        : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                    <span>{info.khmerName}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="សំណូមពរបន្ថែមដល់ AI (ស្រេចចិត្ត) — ឧ. សូមបន្ថែមលំហាត់ចំណោទជីវិតប្រចាំថ្ងៃ ឬប្រើសមីការដឺក្រេទី២..."
                className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="px-5 py-2.5 bg-linear-to-r from-indigo-600 via-sky-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60 shrink-0"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AI កំពុងបង្កើតសំណួរ & លំហាត់...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>បង្កើតសំណួរ & លំហាត់ដោយ AI</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Status Feedback */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Staged Generated Questions Preview */}
          {generatedQuestions.length > 0 && (
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border-2 border-indigo-300 dark:border-indigo-700 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    លទ្ធផលដែល AI បានបង្កើត ({toKhmerNumber(generatedQuestions.length)})
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    បានជ្រើសរើស {toKhmerNumber(selectedQuestionsList.length)} សម្រាប់រក្សាទុកចូលធនាគារសំណួរ
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedQuestions([]);
                      setSelectedIds(new Set());
                    }}
                    className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    បោះបង់
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveSelected}
                    disabled={selectedQuestionsList.length === 0}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      រក្សាទុកចូលធនាគារសំណួរ ({toKhmerNumber(selectedQuestionsList.length)})
                    </span>
                  </button>

                  {onSaveAndBuildExam && (
                    <button
                      type="button"
                      onClick={handleSaveAndBuild}
                      disabled={selectedQuestionsList.length === 0}
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>រក្សាទុក & បង្កើតវិញ្ញាសា</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {generatedQuestions.map((q, idx) => {
                  const bloomInfo = BLOOM_TAXONOMY_LEVELS[q.bloomLevel];
                  const isChecked = selectedIds.has(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                        isChecked
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-700'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 opacity-65'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectQuestion(q.id)}
                              className="w-4 h-4 text-indigo-600 rounded-sm cursor-pointer"
                            />
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              ទី {toKhmerNumber(idx + 1)}
                            </span>
                          </label>

                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${
                              bloomInfo?.colorBadge || 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {bloomInfo?.khmerName || q.bloomLevel}
                          </span>

                          <span className="px-2 py-0.5 text-[10px] font-medium bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md">
                            {q.questionType === 'multiple_choice' && 'ពហុជ្រើសរើស (MCQ)'}
                            {q.questionType === 'fill_blank' && 'បំពេញចន្លោះ'}
                            {q.questionType === 'practical_task' && 'លំហាត់ / អនុវត្តផ្ទាល់'}
                          </span>

                          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            {toKhmerNumber(q.points)} ពិន្ទុ
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDiscardGenerated(q.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          title="ដកចេញ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                        <MathText text={q.questionText} />
                      </div>

                      {q.questionType === 'multiple_choice' && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2">
                          {q.options.map((opt, oIdx) => {
                            const isCorrect = q.correctOptionIndex === oIdx;
                            return (
                              <div
                                key={oIdx}
                                className={`p-2 rounded-lg text-[11px] border flex items-start gap-1.5 ${
                                  isCorrect
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-semibold'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {isCorrect && (
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                )}
                                <MathText text={opt} />
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {q.questionType === 'fill_blank' && q.blanks && q.blanks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {q.blanks.map((b, bIdx) => (
                            <span
                              key={bIdx}
                              className="px-2 py-0.5 bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800 rounded-md font-medium"
                            >
                              ចន្លោះ {toKhmerNumber(bIdx + 1)}៖ <MathText text={b} />
                            </span>
                          ))}
                        </div>
                      )}

                      {q.questionType === 'practical_task' &&
                        q.solutionSteps &&
                        q.solutionSteps.length > 0 && (
                          <div className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] space-y-1">
                            <span className="font-bold text-sky-800 dark:text-sky-300 block">
                              ដំណោះស្រាយជាជំហានៗ៖
                            </span>
                            {q.solutionSteps.map((step, sIdx) => (
                              <div key={sIdx} className="text-slate-700 dark:text-slate-300">
                                • <MathText text={step} />
                              </div>
                            ))}
                            {q.markingRubric && (
                              <div className="pt-1 border-t border-slate-200 dark:border-slate-700 text-amber-800 dark:text-amber-300">
                                <span className="font-bold">បំណែងចែកពិន្ទុ៖ </span>
                                {q.markingRubric}
                              </div>
                            )}
                          </div>
                        )}

                      {q.expectedAnswer && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                          ចម្លើយ៖ <MathText text={q.expectedAnswer} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

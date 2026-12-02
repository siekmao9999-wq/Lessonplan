'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  BankQuestion,
  ExamPaper,
  ExamGenerationCriteria,
  BloomTaxonomyLevel,
  QuestionType,
  BLOOM_TAXONOMY_LEVELS,
} from '@/types/question-bank';
import {
  getStoredQuestions,
  saveCustomQuestion,
  saveQuestionsBatch,
  deleteCustomQuestion,
  resetQuestionsToDefault,
  getStoredExamPapers,
  saveExamPaper,
  deleteExamPaper,
  generateExamPaper,
  generateQuestionsForCurriculumLesson,
  downloadExamPaperDocx,
  toKhmerNumber,
} from '@/lib/question-bank-storage';
import {
  ALL_GRADES,
  PRIMARY_GRADES,
  LOWER_SECONDARY_GRADES,
  UPPER_SECONDARY_GRADES,
  getSubjectsForGrade,
  getLessonsForGradeAndSubject,
  CurriculumLesson,
} from '@/lib/curriculum';
import { MathText, MathToolbar } from './MathText';
import { AiQuestionGeneratorPanel } from './AiQuestionGeneratorPanel';
import {
  BookOpen,
  Plus,
  Trash2,
  FileDown,
  Printer,
  Sparkles,
  Search,
  CheckCircle,
  HelpCircle,
  X,
  Layers,
  GraduationCap,
  RefreshCw,
  FileText,
  Edit2,
  Sliders,
  Check,
  Zap,
} from 'lucide-react';

export const ALL_MOEYS_CURRICULUM_SUBJECTS = [
  'គណិតវិទ្យា',
  'ភាសាខ្មែរ',
  'រូបវិទ្យា',
  'គីមីវិទ្យា',
  'ជីវវិទ្យា',
  'ផែនដី និងបរិស្ថានវិទ្យា',
  'ប្រវត្តិវិទ្យា',
  'ភូមិវិទ្យា',
  'សីលធម៌-ពលរដ្ឋវិទ្យា',
  'ភាសាអង់គ្លេស',
  'ព័ត៌មានវិទ្យា',
  'សេដ្ឋកិច្ចវិទ្យា',
  'គេហវិទ្យា',
  'អប់រំកាយ និងកីឡា',
  'វិទ្យាសាស្ត្រ និងសិក្សាសង្គម',
  'វិទ្យាសាស្ត្រ',
  'សិក្សាសង្គម',
  'អប់រំសុខភាព និងកាយវិការ',
  'សិល្បៈ',
];

interface QuestionBankModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSubject?: string;
  initialGrade?: string;
}

export const QuestionBankModal: React.FC<QuestionBankModalProps> = ({
  isOpen,
  onClose,
  initialSubject = 'គណិតវិទ្យា',
  initialGrade = 'ថ្នាក់ទី៧',
}) => {
  const [activeTab, setActiveTab] = useState<'bank' | 'generator' | 'preview'>('bank');

  // Question Repository States (initialized lazily from storage)
  const [questions, setQuestions] = useState<BankQuestion[]>(() => {
    return typeof window !== 'undefined' ? getStoredQuestions() : [];
  });
  const [selectedBloomFilter, setSelectedBloomFilter] = useState<string>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Add/Edit Question Modal State
  const [isAddQuestionOpen, setIsAddQuestionOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Partial<BankQuestion> | null>(null);

  // Lesson Generator Helper State (creates 6 Bloom-level questions for ANY lesson)
  const [selectedLessonToGenerate, setSelectedLessonToGenerate] = useState<string>('');
  const [lessonGenSuccessMsg, setLessonGenSuccessMsg] = useState<string | null>(null);

  // Exam Generator States
  const [examCriteria, setExamCriteria] = useState<ExamGenerationCriteria>(() => ({
    subject: initialSubject,
    grade: initialGrade,
    chapter: '',
    lessonTitle: '',
    examType: 'monthly',
    duration: '៦០ នាទី',
    totalScore: 50,
    totalQuestionsCount: 5,
    schoolName: 'វិទ្យាល័យចំណេះទូទៅ',
    academicYear: '២០២៤-២០២៥',
    selectedQuestionTypes: ['multiple_choice', 'fill_blank', 'practical_task'],
    bloomWeights: {
      remembering: 20,
      understanding: 20,
      applying: 30,
      analyzing: 15,
      evaluating: 10,
      creating: 5,
    },
  }));

  // Current Active Exam Paper
  const [currentExam, setCurrentExam] = useState<ExamPaper | null>(null);
  const [savedExams, setSavedExams] = useState<ExamPaper[]>(() => {
    return typeof window !== 'undefined' ? getStoredExamPapers() : [];
  });
  const [showAnswerKeyInPreview, setShowAnswerKeyInPreview] = useState(true);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  // Available subjects for current generator grade
  const generatorAvailableSubjects = useMemo(() => {
    return getSubjectsForGrade(examCriteria.grade);
  }, [examCriteria.grade]);

  // Available official curriculum lessons for current generator grade + subject
  const generatorCurriculumLessons: CurriculumLesson[] = useMemo(() => {
    return getLessonsForGradeAndSubject(examCriteria.grade, examCriteria.subject);
  }, [examCriteria.grade, examCriteria.subject]);

  // Unique chapters for current generator grade + subject
  const generatorChapters = useMemo(() => {
    const chapters = new Set<string>();
    generatorCurriculumLessons.forEach((l) => {
      if (l.chapter) chapters.add(l.chapter);
    });
    return Array.from(chapters);
  }, [generatorCurriculumLessons]);

  // Refresh questions and saved exams when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      setQuestions(getStoredQuestions());
      setSavedExams(getStoredExamPapers());
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Filtered Questions for Repository
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      // Bloom filter
      if (selectedBloomFilter !== 'all' && q.bloomLevel !== selectedBloomFilter) {
        return false;
      }
      // Subject filter
      if (selectedSubjectFilter !== 'all' && q.subject !== selectedSubjectFilter) {
        return false;
      }
      // Grade filter
      if (selectedGradeFilter !== 'all' && q.grade !== selectedGradeFilter) {
        return false;
      }
      // Type filter
      if (selectedTypeFilter !== 'all' && q.questionType !== selectedTypeFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const textMatch = q.questionText.toLowerCase().includes(query);
        const subjectMatch = q.subject.toLowerCase().includes(query);
        const chapterMatch = q.chapter?.toLowerCase().includes(query);
        const lessonMatch = q.lessonTitle?.toLowerCase().includes(query);
        const ansMatch = q.expectedAnswer?.toLowerCase().includes(query);
        if (!textMatch && !subjectMatch && !chapterMatch && !lessonMatch && !ansMatch) {
          return false;
        }
      }
      return true;
    });
  }, [
    questions,
    selectedBloomFilter,
    selectedSubjectFilter,
    selectedGradeFilter,
    selectedTypeFilter,
    searchQuery,
  ]);

  // Calculate question counts per Bloom level in current pool
  const bloomCounts = useMemo(() => {
    const counts: Record<string, number> = { all: questions.length };
    questions.forEach((q) => {
      counts[q.bloomLevel] = (counts[q.bloomLevel] || 0) + 1;
    });
    return counts;
  }, [questions]);

  // Handlers for Questions
  const handleSaveQuestion = (qData: Partial<BankQuestion>) => {
    if (!qData.questionText || !qData.bloomLevel) return;
    saveCustomQuestion(qData as any);
    setQuestions(getStoredQuestions());
    setIsAddQuestionOpen(false);
    setEditingQuestion(null);
  };

  const handleDeleteQuestion = (id: string) => {
    if (confirm('តើអ្នកពិតជាចង់លុបសំណួរនេះមែនទេ?')) {
      deleteCustomQuestion(id);
      setQuestions(getStoredQuestions());
    }
  };

  const handleResetQuestions = () => {
    if (confirm('តើអ្នកចង់កំណត់ធនាគារសំណួរឡើងវិញទៅតាមគំរូដើមមែនទេ?')) {
      const reset = resetQuestionsToDefault();
      setQuestions(reset);
    }
  };

  // Generate 6 Bloom Questions for ANY Selected MoEYS Curriculum Lesson
  const handleGenerateQuestionsForLesson = () => {
    if (!selectedLessonToGenerate) {
      alert('សូមជ្រើសរើសមេរៀនមួយពីកម្មវិធីសិក្សាក្រសួង MoEYS');
      return;
    }
    const lessonObj = generatorCurriculumLessons.find((l) => l.id === selectedLessonToGenerate);
    if (!lessonObj) return;

    const generated = generateQuestionsForCurriculumLesson(
      lessonObj,
      examCriteria.grade,
      examCriteria.subject,
      true
    );

    setQuestions(getStoredQuestions());
    setLessonGenSuccessMsg(`🎉 បានបង្កើតសំណួរ ៦ កម្រិត Bloom សម្រាប់ «${lessonObj.lessonTitle}» ដោយជោគជ័យ!`);
    setTimeout(() => setLessonGenSuccessMsg(null), 4000);
  };

  // Preset distributions for Bloom's Taxonomy
  const handleApplyBloomPreset = (preset: 'lowerSec' | 'upperSec' | 'practicalHigher') => {
    if (preset === 'lowerSec') {
      // Lower Secondary MoEYS standard
      setExamCriteria((prev) => ({
        ...prev,
        bloomWeights: {
          remembering: 30,
          understanding: 30,
          applying: 25,
          analyzing: 10,
          evaluating: 5,
          creating: 0,
        },
      }));
    } else if (preset === 'upperSec') {
      // Upper Secondary MoEYS standard
      setExamCriteria((prev) => ({
        ...prev,
        bloomWeights: {
          remembering: 15,
          understanding: 20,
          applying: 30,
          analyzing: 20,
          evaluating: 10,
          creating: 5,
        },
      }));
    } else {
      // Practical & High-order thinking
      setExamCriteria((prev) => ({
        ...prev,
        bloomWeights: {
          remembering: 10,
          understanding: 15,
          applying: 35,
          analyzing: 20,
          evaluating: 10,
          creating: 10,
        },
      }));
    }
  };

  const totalBloomWeight = useMemo(() => {
    return Object.values(examCriteria.bloomWeights).reduce((a, b) => a + b, 0);
  }, [examCriteria.bloomWeights]);

  // Generate Exam
  const handleGenerateExam = () => {
    const generated = generateExamPaper(examCriteria, questions);
    setCurrentExam(generated);
    setSavedExams(getStoredExamPapers());
    setActiveTab('preview');
  };

  // Export to Word docx
  const handleExportDocx = async () => {
    if (!currentExam) return;
    try {
      setIsExportingDocx(true);
      await downloadExamPaperDocx(currentExam, { includeAnswers: showAnswerKeyInPreview });
    } catch (err) {
      console.error('Failed to export docx:', err);
      alert('មានបញ្ហាក្នុងការទាញយក Word Docx។ សូមព្យាយាមម្តងទៀត។');
    } finally {
      setIsExportingDocx(false);
    }
  };

  // Print Exam
  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Top Header */}
        <div className="px-6 py-4 bg-linear-to-r from-sky-700 via-indigo-700 to-indigo-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-xs">
              <Layers className="w-6 h-6 text-sky-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold font-serif tracking-wide">
                  ធនាគារសំណួរ & ម៉ាស៊ីនបង្កើតវិញ្ញាសាតេស្ត (Bloom&apos;s Taxonomy)
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-sky-400/25 border border-sky-300/40 rounded-full text-sky-100">
                  MoEYS គ្រប់ថ្នាក់ (១-១២) & គ្រប់មុខវិជ្ជា
                </span>
              </div>
              <p className="text-xs text-sky-150 mt-0.5">
                គាំទ្រកម្មវិធីសិក្សាក្រសួងអប់រំ យុវជន និងកីឡា គ្រប់កម្រិតថ្នាក់ (បឋម អនុវិទ្យាល័យ វិទ្យាល័យ) គ្រប់មេរៀន តាមកម្រិតទាំង ៦ នៃ Bloom&apos;s Taxonomy
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-white/15 rounded-xl transition-colors text-white/80 hover:text-white cursor-pointer"
            title="បិទផ្ទាំង"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shrink-0">
          <div className="flex gap-2 py-2.5">
            <button
              onClick={() => setActiveTab('bank')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>ធនាគារសំណួរ ({questions.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('generator')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'generator'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>បង្កើតវិញ្ញាសាតេស្ត/ប្រឡង</span>
            </button>

            <button
              onClick={() => setActiveTab('preview')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>
                មើល & ទាញយកវិញ្ញាសា {currentExam ? `(${currentExam.questions.length} សំណួរ)` : ''}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {activeTab === 'preview' && currentExam && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportDocx}
                  disabled={isExportingDocx}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <FileDown className="w-4 h-4" />
                  <span>{isExportingDocx ? 'កំពុងទាញយក...' : 'ទាញយក Word (.docx)'}</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>បោះពុម្ព</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB 1: QUESTION BANK REPOSITORY */}
          {activeTab === 'bank' && (
            <div className="space-y-6">
              {/* AI Question & Exercise Generator (Chapter -> Lesson -> Sub-topic) */}
              <AiQuestionGeneratorPanel
                initialGrade={initialGrade}
                initialSubject={initialSubject}
                onSaveToBank={(generatedList, meta) => {
                  saveQuestionsBatch(generatedList);
                  setQuestions(getStoredQuestions());
                  setSelectedGradeFilter(meta.grade);
                  setSelectedSubjectFilter(meta.subject);
                  setSelectedBloomFilter('all');
                  setSelectedTypeFilter('all');
                }}
                onSaveAndBuildExam={(generatedList, meta) => {
                  saveQuestionsBatch(generatedList);
                  setQuestions(getStoredQuestions());
                  setExamCriteria((prev) => ({
                    ...prev,
                    grade: meta.grade,
                    subject: meta.subject,
                    chapter: meta.chapter,
                    lessonTitle: meta.lessonTitle,
                  }));
                  setActiveTab('generator');
                }}
              />

              {/* Filter controls row */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                  {/* Search box */}
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="ស្វែងរកតាមសំណួរ, រូបមន្ត, ជំពូក, ឬមេរៀន..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  {/* Select filters */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Subject Filter (All MoEYS subjects) */}
                    <select
                      value={selectedSubjectFilter}
                      onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                      className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    >
                      <option value="all">គ្រប់មុខវិជ្ជា ({ALL_MOEYS_CURRICULUM_SUBJECTS.length})</option>
                      {ALL_MOEYS_CURRICULUM_SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    {/* Grade Filter (All 12 Grades) */}
                    <select
                      value={selectedGradeFilter}
                      onChange={(e) => setSelectedGradeFilter(e.target.value)}
                      className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    >
                      <option value="all">គ្រប់ថ្នាក់ (១-១២)</option>
                      <optgroup label="🎒 បឋមសិក្សា">
                        {PRIMARY_GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="📚 អនុវិទ្យាល័យ">
                        {LOWER_SECONDARY_GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🎓 វិទ្យាល័យ">
                        {UPPER_SECONDARY_GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    {/* Format Filter */}
                    <select
                      value={selectedTypeFilter}
                      onChange={(e) => setSelectedTypeFilter(e.target.value)}
                      className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    >
                      <option value="all">គ្រប់ទម្រង់</option>
                      <option value="multiple_choice">ពហុជ្រើសរើស (MCQ)</option>
                      <option value="fill_blank">បំពេញចន្លោះ (Fill Blank)</option>
                      <option value="practical_task">អនុវត្តផ្ទាល់ / ដោះស្រាយ</option>
                    </select>

                    <button
                      onClick={() => {
                        setEditingQuestion(null);
                        setIsAddQuestionOpen(true);
                      }}
                      className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    >
                      <Plus className="w-4 h-4" />
                      <span>បន្ថែមសំណួរថ្មី</span>
                    </button>

                    <button
                      onClick={handleResetQuestions}
                      className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="កំណត់ធនាគារសំណួរឡើងវិញទៅគំរូដើម"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 6 Bloom's Taxonomy Filters Buttons */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                    <span>ចាត់ថ្នាក់តាមកម្រិត Bloom&apos;s Taxonomy ទាំង ៦៖</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => setSelectedBloomFilter('all')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        selectedBloomFilter === 'all'
                          ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 font-bold'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      ទាំងអស់ ({bloomCounts.all || 0})
                    </button>

                    {(Object.keys(BLOOM_TAXONOMY_LEVELS) as BloomTaxonomyLevel[]).map((lvl) => {
                      const info = BLOOM_TAXONOMY_LEVELS[lvl];
                      const count = bloomCounts[lvl] || 0;
                      const isSelected = selectedBloomFilter === lvl;
                      return (
                        <button
                          key={lvl}
                          onClick={() => setSelectedBloomFilter(lvl)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${
                            isSelected
                              ? `${info.colorBadge} ring-2 ring-sky-400 font-bold shadow-xs`
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{info.khmerName}</span>
                          <span className="text-[10px] px-1 py-0.2 bg-black/10 dark:bg-white/10 rounded-full font-bold">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                  <span>
                    បង្ហាញ {filteredQuestions.length} សំណួរ ក្នុងចំណោម {questions.length} សំណួរសរុប
                  </span>
                </div>

                {filteredQuestions.length === 0 ? (
                  <div className="p-12 text-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl space-y-3">
                    <HelpCircle className="w-10 h-10 mx-auto text-slate-400" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      មិនមានសំណួរត្រូវគ្នានឹងលក្ខខណ្ឌចម្រាញ់នេះទេ
                    </p>
                    <button
                      onClick={() => {
                        setSelectedBloomFilter('all');
                        setSelectedSubjectFilter('all');
                        setSelectedGradeFilter('all');
                        setSelectedTypeFilter('all');
                        setSearchQuery('');
                      }}
                      className="px-4 py-1.5 bg-sky-600 text-white rounded-lg text-xs font-semibold hover:bg-sky-700 transition-colors cursor-pointer"
                    >
                      កំណត់លក្ខខណ្ឌចម្រាញ់ឡើងវិញ
                    </button>
                  </div>
                ) : (
                  filteredQuestions.map((q, idx) => {
                    const bloomInfo = BLOOM_TAXONOMY_LEVELS[q.bloomLevel];
                    return (
                      <div
                        key={q.id}
                        className="p-5 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xs hover:border-sky-300 dark:hover:border-sky-600 transition-all space-y-3"
                      >
                        {/* Question Metadata Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700/60">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold font-serif text-slate-900 dark:text-slate-100">
                              សំណួរទី {toKhmerNumber(idx + 1)}
                            </span>

                            {/* Bloom Badge */}
                            <span
                              className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-md border ${
                                bloomInfo?.colorBadge || 'bg-slate-100 text-slate-800'
                              }`}
                              title={bloomInfo?.description}
                            >
                              {bloomInfo?.khmerName || q.bloomLevel}
                            </span>

                            {/* Question Type Badge */}
                            <span className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md">
                              {q.questionType === 'multiple_choice' && 'ពហុជ្រើសរើស (MCQ)'}
                              {q.questionType === 'fill_blank' && 'បំពេញចន្លោះ (Fill Blank)'}
                              {q.questionType === 'practical_task' && 'អនុវត្តផ្ទាល់ / ដោះស្រាយ'}
                            </span>

                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 rounded-md">
                              {q.subject} • {q.grade}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 font-serif">
                              {toKhmerNumber(q.points)} ពិន្ទុ
                            </span>

                            <button
                              onClick={() => {
                                setEditingQuestion(q);
                                setIsAddQuestionOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                              title="កែប្រែសំណួរ"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                              title="លុបសំណួរ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Chapter / Lesson Title if present */}
                        {(q.chapter || q.lessonTitle) && (
                          <div className="text-[11px] text-sky-800 dark:text-sky-300 font-medium">
                            {q.chapter} {q.lessonTitle && `• ${q.lessonTitle}`}
                          </div>
                        )}

                        {/* Question Text with KaTeX */}
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed font-sans">
                          <MathText text={q.questionText} />
                        </div>

                        {/* Multiple Choice Options */}
                        {q.questionType === 'multiple_choice' && q.options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-2">
                            {q.options.map((opt, oIdx) => {
                              const isCorrect = q.correctOptionIndex === oIdx;
                              return (
                                <div
                                  key={oIdx}
                                  className={`p-2 rounded-lg text-xs border transition-colors flex items-start gap-2 ${
                                    isCorrect
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-semibold'
                                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {isCorrect && (
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  )}
                                  <div>
                                    <MathText text={opt} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Fill in the Blanks preview */}
                        {q.questionType === 'fill_blank' && q.blanks && (
                          <div className="p-2.5 bg-slate-50 dark:bg-slate-900/80 rounded-lg text-xs space-y-1 border border-slate-200 dark:border-slate-800">
                            <span className="font-semibold text-slate-600 dark:text-slate-400">
                              ពាក្យគន្លឹះត្រូវបំពេញ៖
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {q.blanks.map((b, bIdx) => (
                                <span
                                  key={bIdx}
                                  className="px-2 py-0.5 bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800 rounded-md font-medium"
                                >
                                  ចន្លោះ {toKhmerNumber(bIdx + 1)}៖ {b}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Practical Task Rubrics / Steps */}
                        {q.questionType === 'practical_task' && (
                          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg text-xs space-y-2 border border-slate-200 dark:border-slate-800">
                            {q.solutionSteps && q.solutionSteps.length > 0 && (
                              <div>
                                <span className="font-semibold text-sky-800 dark:text-sky-300 block mb-1">
                                  ដំណោះស្រាយជាជំហានៗ៖
                                </span>
                                <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-300">
                                  {q.solutionSteps.map((s, sIdx) => (
                                    <li key={sIdx}>
                                      <MathText text={s} />
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {q.markingRubric && (
                              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-amber-800 dark:text-amber-300">
                                <span className="font-bold">បំណែងចែកពិន្ទុ (Rubric)៖</span>
                                <p className="whitespace-pre-line mt-0.5">{q.markingRubric}</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Expected Answer & Explanation */}
                        {q.explanation && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-1">
                            💡 គរុកោសល្យ៖ {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: EXAM GENERATOR */}
          {activeTab === 'generator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Controls Column (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                <div className="p-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold font-serif text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-sky-600" />
                      <span>ព័ត៌មានទូទៅនៃវិញ្ញាសាតេស្ត / ប្រឡង (MoEYS Standard)</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        ចំណងជើងវិញ្ញាសា
                      </label>
                      <input
                        type="text"
                        value={examCriteria.title || ''}
                        placeholder="ឧ. វិញ្ញាសាតេស្តប្រចាំខែវិច្ឆិកា គណិតវិទ្យា ថ្នាក់ទី៧"
                        onChange={(e) =>
                          setExamCriteria((prev) => ({ ...prev, title: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        ប្រភេទវិញ្ញាសា
                      </label>
                      <select
                        value={examCriteria.examType}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({ ...prev, examType: e.target.value as any }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      >
                        <option value="monthly">តេស្តប្រចាំខែ (Monthly Test)</option>
                        <option value="midterm">ប្រឡងពាក់កណ្តាលឆមាស (Midterm)</option>
                        <option value="semester">ប្រឡងបញ្ចប់ឆមាស (Semester Exam)</option>
                        <option value="diagnostic">តេស្តស្ទង់សមត្ថភាព (Diagnostic)</option>
                      </select>
                    </div>

                    {/* Grade Selector (All 12 Grades) */}
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        កម្រិតថ្នាក់ (១ ដល់ ១២)
                      </label>
                      <select
                        value={examCriteria.grade}
                        onChange={(e) => {
                          const newGrade = e.target.value;
                          const allowedSubs = getSubjectsForGrade(newGrade);
                          setExamCriteria((prev) => ({
                            ...prev,
                            grade: newGrade,
                            subject: allowedSubs[0] || prev.subject,
                            chapter: '',
                            lessonTitle: '',
                          }));
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden font-semibold"
                      >
                        <optgroup label="🎒 បឋមសិក្សា (ថ្នាក់ទី១ ដល់ ទី៦)">
                          {PRIMARY_GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="📚 អនុវិទ្យាល័យ (ថ្នាក់ទី៧ ដល់ ទី៩)">
                          {LOWER_SECONDARY_GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="🎓 វិទ្យាល័យ (ថ្នាក់ទី១០ ដល់ ទី១២)">
                          {UPPER_SECONDARY_GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    {/* Subject Selector (Dynamic by Grade) */}
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        មុខវិជ្ជា (តាមកម្មវិធីសិក្សា {examCriteria.grade})
                      </label>
                      <select
                        value={examCriteria.subject}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({
                            ...prev,
                            subject: e.target.value,
                            chapter: '',
                            lessonTitle: '',
                          }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden font-semibold text-sky-800 dark:text-sky-300"
                      >
                        {generatorAvailableSubjects.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Chapter Scope Selector */}
                    <div className="sm:col-span-2">
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        ជំពូក / វិសាលភាពមេរៀន (Scope)
                      </label>
                      <select
                        value={examCriteria.chapter || 'all'}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({
                            ...prev,
                            chapter: e.target.value === 'all' ? '' : e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      >
                        <option value="all">
                          គ្រប់ជំពូកទាំងអស់ក្នុង {examCriteria.subject} ({examCriteria.grade})
                        </option>
                        {generatorChapters.map((c, cIdx) => (
                          <option key={cIdx} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        រយៈពេលប្រឡង
                      </label>
                      <input
                        type="text"
                        value={examCriteria.duration}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({ ...prev, duration: e.target.value }))
                        }
                        placeholder="ឧ. ៦០ នាទី"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        ពិន្ទុសរុប
                      </label>
                      <input
                        type="number"
                        min="10"
                        max="100"
                        value={examCriteria.totalScore}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({
                            ...prev,
                            totalScore: parseInt(e.target.value, 10) || 50,
                          }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        ចំនួនសំណួរសរុប
                      </label>
                      <input
                        type="number"
                        min="3"
                        max="20"
                        value={examCriteria.totalQuestionsCount}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({
                            ...prev,
                            totalQuestionsCount: parseInt(e.target.value, 10) || 5,
                          }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                        ឈ្មោះសាលា / គ្រឹះស្ថាន
                      </label>
                      <input
                        type="text"
                        value={examCriteria.schoolName || ''}
                        onChange={(e) =>
                          setExamCriteria((prev) => ({ ...prev, schoolName: e.target.value }))
                        }
                        placeholder="ឧ. វិទ្យាល័យ ហ៊ុន សែន ស្គន់"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Question Types Checkboxes */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      ទម្រង់សំណួរដែលត្រូវបញ្ចូលក្នុងវិញ្ញាសា៖
                    </label>
                    <div className="flex flex-wrap gap-4 text-xs">
                      {[
                        { id: 'multiple_choice', label: 'ពហុជ្រើសរើស (MCQ)' },
                        { id: 'fill_blank', label: 'បំពេញចន្លោះ (Fill Blank)' },
                        { id: 'practical_task', label: 'អនុវត្តផ្ទាល់ / ដោះស្រាយជាក់ស្តែង' },
                      ].map((t) => {
                        const checked = examCriteria.selectedQuestionTypes.includes(t.id as any);
                        return (
                          <label
                            key={t.id}
                            className="flex items-center gap-2 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setExamCriteria((prev) => ({
                                    ...prev,
                                    selectedQuestionTypes: [
                                      ...prev.selectedQuestionTypes,
                                      t.id as any,
                                    ],
                                  }));
                                } else {
                                  if (examCriteria.selectedQuestionTypes.length > 1) {
                                    setExamCriteria((prev) => ({
                                      ...prev,
                                      selectedQuestionTypes: prev.selectedQuestionTypes.filter(
                                        (x) => x !== t.id
                                      ),
                                    }));
                                  }
                                }
                              }}
                              className="w-4 h-4 text-sky-600 rounded-sm border-slate-300 focus:ring-sky-500"
                            />
                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                              {t.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Instant Generator for ANY Lesson from MoEYS Curriculum */}
                <div className="p-4 bg-linear-to-r from-sky-50 via-indigo-50 to-purple-50 dark:from-slate-800 dark:to-indigo-950/40 rounded-xl border border-sky-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                        បង្កើតសំណួរ ៦ កម្រិត Bloom ស្វ័យប្រវត្តិតាមមេរៀន MoEYS ({generatorCurriculumLessons.length} មេរៀន)
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    ជ្រើសរើសមេរៀនណាមួយក្នុងកម្មវិធីសិក្សា {examCriteria.grade} {examCriteria.subject} ដើម្បីបង្កើតសំណួរគ្រប់ ៦ កម្រិត Bloom (MCQ, បំពេញចន្លោះ, អនុវត្តផ្ទាល់) ដោយចុចតែមួយប៉ក់៖
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={selectedLessonToGenerate}
                      onChange={(e) => setSelectedLessonToGenerate(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    >
                      <option value="">-- សូមជ្រើសរើសមេរៀនដែលចង់បង្កើតសំណួរ --</option>
                      {generatorCurriculumLessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.lessonTitle} ({l.chapter})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleGenerateQuestionsForLesson}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
                    >
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>បង្កើតសំណួរ ៦ កម្រិត Bloom</span>
                    </button>
                  </div>

                  {lessonGenSuccessMsg && (
                    <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-200 font-medium flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>{lessonGenSuccessMsg}</span>
                    </div>
                  )}
                </div>

                {/* Bloom's Taxonomy Distribution Config */}
                <div className="p-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold font-serif text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-indigo-600" />
                        <span>កំណត់ភាគរយបំណែងចែកតាម Bloom&apos;s Taxonomy ទាំង ៦</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        កែសម្រួលភាគរយ % តាមកម្រិតនីមួយៗ (ផលបូកសរុបត្រូវស្មើ ១០០%)
                      </p>
                    </div>

                    <div
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                        totalBloomWeight === 100
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      សរុប៖ {totalBloomWeight}%
                    </div>
                  </div>

                  {/* Preset quick buttons */}
                  <div className="flex flex-wrap gap-2 pt-1 pb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 self-center">
                      គំរូស្តង់ដារ៖
                    </span>
                    <button
                      type="button"
                      onClick={() => handleApplyBloomPreset('lowerSec')}
                      className="px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-700 hover:bg-sky-50 dark:hover:bg-sky-900/40 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg font-medium transition-colors cursor-pointer"
                    >
                      បឋម/អនុវិទ្យាល័យ (ចងចាំ+យល់ ៦០%)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyBloomPreset('upperSec')}
                      className="px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-700 hover:bg-sky-50 dark:hover:bg-sky-900/40 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg font-medium transition-colors cursor-pointer"
                    >
                      វិទ្យាល័យ (អនុវត្ត+វិភាគ ៥០%)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyBloomPreset('practicalHigher')}
                      className="px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-700 hover:bg-sky-50 dark:hover:bg-sky-900/40 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg font-medium transition-colors cursor-pointer"
                    >
                      ត្រិះរិះ និងអនុវត្តជាក់ស្តែង
                    </button>
                  </div>

                  {/* 6 Sliders */}
                  <div className="space-y-3 pt-2">
                    {(Object.keys(BLOOM_TAXONOMY_LEVELS) as BloomTaxonomyLevel[]).map((lvl) => {
                      const info = BLOOM_TAXONOMY_LEVELS[lvl];
                      const currentVal = examCriteria.bloomWeights[lvl] || 0;
                      return (
                        <div key={lvl} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {info.khmerName}
                            </span>
                            <span className="font-bold text-sky-700 dark:text-sky-300">
                              {currentVal}%
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={currentVal}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                setExamCriteria((prev) => ({
                                  ...prev,
                                  bloomWeights: {
                                    ...prev.bloomWeights,
                                    [lvl]: val,
                                  },
                                }));
                              }}
                              className="w-full accent-sky-600 cursor-pointer"
                            />
                            <span className="w-10 text-right text-xs font-mono font-bold">
                              {currentVal}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Generate Button */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-700/60">
                    <button
                      onClick={handleGenerateExam}
                      className="w-full py-3 bg-linear-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
                    >
                      <Sparkles className="w-5 h-5 text-amber-300" />
                      <span>បង្កើតវិញ្ញាសាតេស្តស្វ័យប្រវត្តិ ({examCriteria.grade} - {examCriteria.subject})</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Educational Guide & Saved Exams (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                {/* Bloom's Taxonomy Pedagogical Guide */}
                <div className="p-5 bg-linear-to-br from-indigo-50/70 to-sky-50/70 dark:from-slate-800 dark:to-slate-800/60 rounded-xl border border-indigo-200/70 dark:border-slate-700 space-y-3">
                  <h3 className="text-sm font-bold font-serif text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    <span>គោលការណ៍គរុកោសល្យ Bloom&apos;s Taxonomy</span>
                  </h3>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2">
                    <p>
                      ក្រសួងអប់រំ យុវជន និងកីឡា ណែនាំឱ្យរៀបចំសំណួរតេស្ត និងវិញ្ញាសាប្រឡងដោយគ្របដណ្តប់ទាំង
                      ៦ កម្រិតនៃការយល់ដឹង ដើម្បីវាយតម្លៃសមត្ថភាពសិស្សគ្រប់ជ្រុងជ្រោយ៖
                    </p>
                    <div className="space-y-1.5 pt-1">
                      {(Object.keys(BLOOM_TAXONOMY_LEVELS) as BloomTaxonomyLevel[]).map((lvl) => {
                        const info = BLOOM_TAXONOMY_LEVELS[lvl];
                        return (
                          <div
                            key={lvl}
                            className="p-2 bg-white/80 dark:bg-slate-900/60 rounded-lg border border-slate-200/80 dark:border-slate-700/60 text-[11px]"
                          >
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {info.khmerName}៖{' '}
                            </span>
                            <span className="text-slate-600 dark:text-slate-400">
                              {info.description} (កិរិយាសព្ទសកម្ម៖ {info.actionVerbs.join(', ')})
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Saved Exam Papers History */}
                <div className="p-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <h3 className="text-sm font-bold font-serif text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-600" />
                    <span>វិញ្ញាសាដែលបានបង្កើតកន្លងមក ({savedExams.length})</span>
                  </h3>

                  {savedExams.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">មិនទាន់មានវិញ្ញាសារក្សាទុកនៅឡើយទេ</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {savedExams.map((ex) => (
                        <div
                          key={ex.id}
                          className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs flex items-center justify-between gap-2 hover:border-sky-400 transition-colors"
                        >
                          <div className="truncate">
                            <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                              {ex.title}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {ex.subject} • {ex.grade} • {toKhmerNumber(ex.questions.length)} សំណួរ •{' '}
                              {toKhmerNumber(ex.totalScore)} ពិន្ទុ
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => {
                                setCurrentExam(ex);
                                setActiveTab('preview');
                              }}
                              className="px-2 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-md text-[10px] font-bold cursor-pointer"
                            >
                              មើល
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('តើអ្នកពិតជាចង់លុបវិញ្ញាសានេះមែនទេ?')) {
                                  deleteExamPaper(ex.id);
                                  setSavedExams(getStoredExamPapers());
                                  if (currentExam?.id === ex.id) setCurrentExam(null);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EXAM PAPER PREVIEW & EXPORT */}
          {activeTab === 'preview' && (
            <div className="space-y-6">
              {!currentExam ? (
                <div className="p-12 text-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl space-y-3">
                  <FileText className="w-10 h-10 mx-auto text-slate-400" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    មិនទាន់មានវិញ្ញាសាត្រូវបានបង្កើតនៅឡើយទេ
                  </p>
                  <button
                    onClick={() => setActiveTab('generator')}
                    className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold hover:bg-sky-700 transition-colors cursor-pointer"
                  >
                    ទៅកាន់ទំព័របង្កើតវិញ្ញាសា
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Top Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={showAnswerKeyInPreview}
                          onChange={(e) => setShowAnswerKeyInPreview(e.target.checked)}
                          className="w-4 h-4 text-sky-600 rounded-sm"
                        />
                        <span>បង្ហាញកម្រងចម្លើយ និងបំណែងចែកពិន្ទុ (Answer Key & Rubrics)</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleExportDocx}
                        disabled={isExportingDocx}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <FileDown className="w-4 h-4" />
                        <span>{isExportingDocx ? 'កំពុងទាញយក...' : 'ទាញយក Word (.docx)'}</span>
                      </button>

                      <button
                        onClick={handlePrint}
                        className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>បោះពុម្ពវិញ្ញាសា</span>
                      </button>
                    </div>
                  </div>

                  {/* Printable Exam Paper Container */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-10 shadow-lg print:shadow-none print:border-none space-y-6 max-w-4xl mx-auto">
                    {/* Official MoEYS Header */}
                    <div className="space-y-3 pb-4 border-b-2 border-slate-800 dark:border-slate-200">
                      <div className="flex justify-between items-start text-xs sm:text-sm">
                        <div className="text-left font-serif space-y-0.5">
                          <p className="font-bold text-slate-800 dark:text-slate-200">
                            ក្រសួងអប់រំ យុវជន និងកីឡា
                          </p>
                          <p className="text-slate-600 dark:text-slate-400">
                            {currentExam.schoolName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            ឆ្នាំសិក្សា៖ {currentExam.academicYear}
                          </p>
                        </div>

                        <div className="text-right font-serif space-y-0.5">
                          <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                            ព្រះរាជាណាចក្រកម្ពុជា
                          </p>
                          <p className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                            ជាតិ សាសនា ព្រះមហាក្សត្រ
                          </p>
                        </div>
                      </div>

                      {/* Exam Title */}
                      <div className="text-center pt-2 space-y-1">
                        <h2 className="text-base sm:text-lg font-bold font-serif text-sky-900 dark:text-sky-300">
                          {currentExam.title}
                        </h2>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          មុខវិជ្ជា៖ {currentExam.subject} | {currentExam.grade} | រយៈពេល៖{' '}
                          {currentExam.duration} | ពិន្ទុសរុប៖ {toKhmerNumber(currentExam.totalScore)}{' '}
                          ពិន្ទុ
                        </p>
                      </div>

                      {/* Student Info Box */}
                      <div className="mt-4 p-3 border border-slate-300 dark:border-slate-700 rounded-lg text-xs flex flex-col sm:flex-row justify-between gap-2 bg-slate-50/60 dark:bg-slate-800/40">
                        <div>
                          <span>នាម និងគោត្តនាមសិស្ស៖ .................................................</span>
                        </div>
                        <div className="flex gap-4">
                          <span>បន្ទប់លេខ៖ .............</span>
                          <span>តុលេខ៖ .............</span>
                        </div>
                      </div>

                      {/* Instructions */}
                      <div className="text-xs italic text-slate-600 dark:text-slate-400 pt-1">
                        <span className="font-bold not-italic text-sky-800 dark:text-sky-300">
                          សេចក្តីណែនាំ៖{' '}
                        </span>
                        {currentExam.instructions}
                      </div>
                    </div>

                    {/* Questions Body */}
                    <div className="space-y-6 pt-2">
                      {currentExam.questions.map((q, idx) => {
                        const bloomInfo = BLOOM_TAXONOMY_LEVELS[q.bloomLevel];
                        return (
                          <div key={q.id || idx} className="space-y-2">
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-bold font-serif text-slate-900 dark:text-slate-100 shrink-0">
                                សំណួរទី {toKhmerNumber(idx + 1)}.
                              </span>
                              <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                                [{bloomInfo ? bloomInfo.khmerName : q.bloomLevel}]
                              </span>
                              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 ml-auto shrink-0">
                                ({toKhmerNumber(q.points)} ពិន្ទុ)
                              </span>
                            </div>

                            <div className="pl-6 text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans">
                              <MathText text={q.questionText} />
                            </div>

                            {/* Multiple Choice Options */}
                            {q.questionType === 'multiple_choice' && q.options && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-6 pt-1">
                                {q.options.map((opt, oIdx) => (
                                  <div
                                    key={oIdx}
                                    className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200"
                                  >
                                    <MathText text={opt} />
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Blank Lines for Practical Tasks */}
                            {q.questionType === 'practical_task' && (
                              <div className="pl-6 pt-2 space-y-2">
                                <div className="text-xs text-slate-400 italic">ដំណោះស្រាយ៖</div>
                                <div className="h-20 border-b border-dashed border-slate-300 dark:border-slate-700" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Section: Answer Key & Marking Scheme */}
                    {showAnswerKeyInPreview && (
                      <div className="mt-12 pt-8 border-t-2 border-slate-300 dark:border-slate-700 space-y-6">
                        <div className="text-center space-y-1">
                          <h3 className="text-base font-bold font-serif text-emerald-800 dark:text-emerald-300">
                            កម្រងចម្លើយ និងបំណែងចែកពិន្ទុ (Answer Key & Rubrics)
                          </h3>
                          <p className="text-xs text-slate-500">
                            សម្រាប់គ្រូបង្រៀនក្នុងការកែ និងកំណត់ពិន្ទុ
                          </p>
                        </div>

                        <div className="space-y-4">
                          {currentExam.questions.map((q, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between font-bold text-emerald-900 dark:text-emerald-200">
                                <span>
                                  ចម្លើយសំណួរទី {toKhmerNumber(idx + 1)} ({toKhmerNumber(q.points)}{' '}
                                  ពិន្ទុ)៖
                                </span>
                                <span className="text-[11px] font-normal text-emerald-700">
                                  {q.bloomLevel}
                                </span>
                              </div>

                              <div className="pl-2 font-medium text-emerald-950 dark:text-emerald-100 font-sans">
                                <MathText
                                  text={q.expectedAnswer || 'សូមមើលដំណោះស្រាយលម្អិត'}
                                />
                              </div>

                              {q.solutionSteps && q.solutionSteps.length > 0 && (
                                <div className="pl-2 pt-1 space-y-1 text-slate-700 dark:text-slate-300">
                                  <span className="font-semibold text-slate-600 dark:text-slate-400 block">
                                    ជំហានដោះស្រាយ៖
                                  </span>
                                  {q.solutionSteps.map((s, sIdx) => (
                                    <div key={sIdx}>
                                      • <MathText text={s} />
                                    </div>
                                  ))}
                                </div>
                              )}

                              {q.markingRubric && (
                                <div className="pl-2 pt-1 text-amber-800 dark:text-amber-300 text-[11px] whitespace-pre-line border-t border-emerald-200/60 dark:border-emerald-800/40">
                                  <span className="font-bold">បំណែងចែកពិន្ទុ៖ </span>
                                  {q.markingRubric}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-6 py-3 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span>
            ស្តង់ដារវិញ្ញាសាតេស្ត និងប្រឡង MoEYS • គាំទ្រគ្រប់កម្រិតថ្នាក់ (១-១២) គ្រប់មុខវិជ្ជា និងគ្រប់មេរៀនក្រសួង
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-semibold transition-colors cursor-pointer"
          >
            បិទ
          </button>
        </div>
      </div>

      {/* SUB-MODAL: Add or Edit Question Dialog */}
      {isAddQuestionOpen && (
        <AddEditQuestionDialog
          initialData={editingQuestion}
          onSave={handleSaveQuestion}
          onClose={() => {
            setIsAddQuestionOpen(false);
            setEditingQuestion(null);
          }}
        />
      )}
    </div>
  );
};

// Sub-Component: Add/Edit Question Dialog (with MoEYS Lesson Picker)
interface AddEditQuestionDialogProps {
  initialData: Partial<BankQuestion> | null;
  onSave: (question: Partial<BankQuestion>) => void;
  onClose: () => void;
}

const AddEditQuestionDialog: React.FC<AddEditQuestionDialogProps> = ({
  initialData,
  onSave,
  onClose,
}) => {
  const [grade, setGrade] = useState(initialData?.grade || 'ថ្នាក់ទី៧');
  const [subject, setSubject] = useState(initialData?.subject || 'គណិតវិទ្យា');
  const [chapter, setChapter] = useState(initialData?.chapter || '');
  const [lessonTitle, setLessonTitle] = useState(initialData?.lessonTitle || '');
  const [bloomLevel, setBloomLevel] = useState<BloomTaxonomyLevel>(
    initialData?.bloomLevel || 'applying'
  );
  const [questionType, setQuestionType] = useState<QuestionType>(
    initialData?.questionType || 'multiple_choice'
  );
  const [points, setPoints] = useState(initialData?.points || 2);
  const [questionText, setQuestionText] = useState(initialData?.questionText || '');

  // Available subjects for selected grade
  const availableSubjects = useMemo(() => {
    return getSubjectsForGrade(grade);
  }, [grade]);

  // Available official lessons for selected grade + subject
  const availableLessons: CurriculumLesson[] = useMemo(() => {
    return getLessonsForGradeAndSubject(grade, subject);
  }, [grade, subject]);

  // MCQ
  const [options, setOptions] = useState<string[]>(
    initialData?.options || ['ក. ', 'ខ. ', 'គ. ', 'ឃ. ']
  );
  const [correctOptionIndex, setCorrectOptionIndex] = useState<number>(
    initialData?.correctOptionIndex !== undefined ? initialData.correctOptionIndex : 0
  );

  // Fill in blanks
  const [blanksStr, setBlanksStr] = useState<string>(
    initialData?.blanks ? initialData.blanks.join(', ') : ''
  );

  // Practical Task
  const [solutionStepsStr, setSolutionStepsStr] = useState<string>(
    initialData?.solutionSteps ? initialData.solutionSteps.join('\n') : ''
  );
  const [markingRubric, setMarkingRubric] = useState<string>(initialData?.markingRubric || '');
  const [expectedAnswer, setExpectedAnswer] = useState<string>(initialData?.expectedAnswer || '');
  const [explanation, setExplanation] = useState<string>(initialData?.explanation || '');

  const handleInsertSymbol = (latex: string) => {
    setQuestionText((prev) => prev + ' ' + latex + ' ');
  };

  const handlePickCurriculumLesson = (lessonId: string) => {
    if (!lessonId) return;
    const lObj = availableLessons.find((l) => l.id === lessonId);
    if (!lObj) return;
    setChapter(lObj.chapter || '');
    setLessonTitle(lObj.lessonTitle || '');
    if (lObj.keyConcepts && lObj.keyConcepts.length > 0) {
      setExplanation(`ផ្អែកលើមេរៀន ${lObj.lessonTitle}៖ ${lObj.keyConcepts.join(', ')}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      alert('សូមបញ្ចូលខ្លឹមសារសំណួរ');
      return;
    }

    const blanks =
      questionType === 'fill_blank'
        ? blanksStr
            .split(',')
            .map((b) => b.trim())
            .filter(Boolean)
        : undefined;

    const solutionSteps =
      questionType === 'practical_task'
        ? solutionStepsStr
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    onSave({
      id: initialData?.id,
      subject,
      grade,
      chapter,
      lessonTitle,
      bloomLevel,
      questionType,
      points,
      questionText,
      options: questionType === 'multiple_choice' ? options : undefined,
      correctOptionIndex: questionType === 'multiple_choice' ? correctOptionIndex : undefined,
      blanks,
      solutionSteps,
      markingRubric: questionType === 'practical_task' ? markingRubric : undefined,
      expectedAnswer,
      explanation,
    });
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <h3 className="text-sm font-bold font-serif flex items-center gap-2">
            <Plus className="w-4 h-4 text-sky-400" />
            <span>{initialData ? 'កែប្រែសំណួរ' : 'បង្កើតសំណួរថ្មីក្នុងធនាគារ (MoEYS Curriculum)'}</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-lg text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {/* Row 1: Grade, Subject, Points */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                ថ្នាក់ទី (១ ដល់ ១២)
              </label>
              <select
                value={grade}
                onChange={(e) => {
                  const newG = e.target.value;
                  setGrade(newG);
                  const allowedSubs = getSubjectsForGrade(newG);
                  if (allowedSubs.length > 0 && !allowedSubs.includes(subject)) {
                    setSubject(allowedSubs[0]);
                  }
                }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500 font-semibold"
              >
                <optgroup label="🎒 បឋមសិក្សា">
                  {PRIMARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="📚 អនុវិទ្យាល័យ">
                  {LOWER_SECONDARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="🎓 វិទ្យាល័យ">
                  {UPPER_SECONDARY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                មុខវិជ្ជា
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500 font-semibold text-sky-800 dark:text-sky-300"
              >
                {availableSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                ពិន្ទុ
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={points}
                onChange={(e) => setPoints(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* MoEYS Official Curriculum Lesson Selector */}
          {availableLessons.length > 0 && (
            <div className="p-3 bg-sky-50/70 dark:bg-sky-950/30 rounded-xl border border-sky-200 dark:border-sky-800/60">
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                📖 ជ្រើសរើសមេរៀនតាមកម្មវិធីសិក្សាក្រសួង MoEYS ({availableLessons.length} មេរៀន)៖
              </label>
              <select
                onChange={(e) => handlePickCurriculumLesson(e.target.value)}
                defaultValue=""
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              >
                <option value="">-- ចុចទីនេះដើម្បីបំពេញជំពូក និងមេរៀនដោយស្វ័យប្រវត្តិ --</option>
                {availableLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lessonTitle} ({l.chapter})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Chapter & Lesson Title Manual Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                ជំពូក
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="ឧ. ជំពូកទី១៖ ចំនួនគត់រ៉ឺឡាទីវ"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                ចំណងជើងមេរៀន
              </label>
              <input
                type="text"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="ឧ. មេរៀនទី១៖ និយមន័យចំនួនគត់"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Row 2: Bloom Level & Question Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                កម្រិត Bloom&apos;s Taxonomy
              </label>
              <select
                value={bloomLevel}
                onChange={(e) => setBloomLevel(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              >
                {(Object.keys(BLOOM_TAXONOMY_LEVELS) as BloomTaxonomyLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {BLOOM_TAXONOMY_LEVELS[lvl].khmerName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                ទម្រង់សំណួរ
              </label>
              <select
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              >
                <option value="multiple_choice">ពហុជ្រើសរើស (MCQ: ក, ខ, គ, ឃ)</option>
                <option value="fill_blank">បំពេញចន្លោះ (Fill in the blanks)</option>
                <option value="practical_task">អនុវត្តផ្ទាល់ / ដោះស្រាយជាក់ស្តែង</option>
              </select>
            </div>
          </div>

          {/* Quick Math Toolbar */}
          <MathToolbar onInsertSymbol={handleInsertSymbol} />

          {/* Question Text */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
              ខ្លឹមសារសំណួរ (អាចប្រើរូបមន្ត $...$ ឬសរសេរសមីការ $4(x-5)...$)
            </label>
            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="បញ្ចូលសំណួរនៅទីនេះ..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500 text-xs"
              required
            />
          </div>

          {/* Type Specific Fields */}
          {questionType === 'multiple_choice' && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                ជម្រើសចម្លើយ (ជ្រើសរើសប៊ូតុងមូលមុខចម្លើយដែលត្រឹមត្រូវ)៖
              </label>
              {options.map((opt, oIdx) => (
                <div key={oIdx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOption"
                    checked={correctOptionIndex === oIdx}
                    onChange={() => setCorrectOptionIndex(oIdx)}
                    className="w-4 h-4 text-emerald-600 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const updated = [...options];
                      updated[oIdx] = e.target.value;
                      setOptions(updated);
                    }}
                    className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {questionType === 'fill_blank' && (
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                ពាក្យដែលត្រូវបំពេញក្នុងចន្លោះ (ខណ្ឌដោយសញ្ញាក្បៀស , )
              </label>
              <input
                type="text"
                value={blanksStr}
                onChange={(e) => setBlanksStr(e.target.value)}
                placeholder="ឧ. ឯកធា, ពហុធា"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
          )}

          {questionType === 'practical_task' && (
            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  ជំហានដោះស្រាយ (មួយជួរមួយជំហាន)
                </label>
                <textarea
                  rows={3}
                  value={solutionStepsStr}
                  onChange={(e) => setSolutionStepsStr(e.target.value)}
                  placeholder="ជំហានទី១៖ ...&#10;ជំហានទី២៖ ..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  បំណែងចែកពិន្ទុ (Marking Rubric)
                </label>
                <textarea
                  rows={2}
                  value={markingRubric}
                  onChange={(e) => setMarkingRubric(e.target.value)}
                  placeholder="• ជំហានទី១៖ ២ ពិន្ទុ&#10;• ចម្លើយចុងក្រោយ៖ ៣ ពិន្ទុ"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500 text-xs"
                />
              </div>
            </div>
          )}

          {/* Expected Answer */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
              ចម្លើយរំពឹងទុក (Expected Answer)
            </label>
            <input
              type="text"
              value={expectedAnswer}
              onChange={(e) => setExpectedAnswer(e.target.value)}
              placeholder="ឧ. A = 2x^2 - 5x - 10"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Explanation */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
              ការពន្យល់គរុកោសល្យ
            </label>
            <input
              type="text"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="ឧ. អនុវត្តវិធានចែកចាយនៃផលគុណធៀបនឹងផលបូក..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Submit Buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-semibold hover:bg-slate-300 transition-colors cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold transition-colors shadow-xs cursor-pointer"
            >
              រក្សាទុកសំណួរ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import {
  BankQuestion,
  ExamPaper,
  ExamGenerationCriteria,
  BloomTaxonomyLevel,
  BLOOM_TAXONOMY_LEVELS,
} from '@/types/question-bank';
import { SEED_QUESTIONS } from './question-bank-seed';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
  ShadingType,
} from 'docx';
import { textToParagraphChildren } from './export-docx';
import { applyNoProofToDocx, buildNoProofStyles } from './docx-proofing';

const STORAGE_KEY_QUESTIONS = 'khmer_lesson_question_bank_v1';
const STORAGE_KEY_EXAMS = 'khmer_lesson_exam_papers_v1';

export function toKhmerNumber(num: number | string): string {
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).replace(/[0-9]/g, (d) => khmerDigits[parseInt(d, 10)]);
}

/**
 * Loads all questions from localStorage, merging default seed questions with custom questions.
 */
export function getStoredQuestions(): BankQuestion[] {
  if (typeof window === 'undefined') {
    return SEED_QUESTIONS;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_QUESTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(SEED_QUESTIONS));
      return SEED_QUESTIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.warn('Failed to parse stored questions, falling back to seed:', err);
  }

  return SEED_QUESTIONS;
}

/**
 * Saves a new or edited question to local storage.
 */
export function saveCustomQuestion(question: Partial<BankQuestion> & { questionText: string; bloomLevel: BloomTaxonomyLevel }): BankQuestion {
  const current = getStoredQuestions();
  const id = question.id || `custom-q-${Date.now()}`;
  const now = new Date().toISOString();

  const newQuestion: BankQuestion = {
    id,
    subject: question.subject || 'គណិតវិទ្យា',
    grade: question.grade || 'ថ្នាក់ទី៧',
    chapter: question.chapter || '',
    lessonTitle: question.lessonTitle || '',
    bloomLevel: question.bloomLevel,
    questionType: question.questionType || 'multiple_choice',
    difficulty: question.difficulty || 'medium',
    points: question.points || 2,
    questionText: question.questionText,
    options: question.options,
    correctOptionIndex: question.correctOptionIndex,
    blanks: question.blanks,
    solutionSteps: question.solutionSteps,
    markingRubric: question.markingRubric,
    expectedAnswer: question.expectedAnswer || '',
    explanation: question.explanation || '',
    createdAt: question.createdAt || now,
    isCustom: true,
  };

  const existingIndex = current.findIndex((q) => q.id === id);
  let updatedList: BankQuestion[];

  if (existingIndex >= 0) {
    updatedList = [...current];
    updatedList[existingIndex] = newQuestion;
  } else {
    updatedList = [newQuestion, ...current];
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(updatedList));
  }

  return newQuestion;
}

/**
 * Saves multiple questions at once to local storage (newest first).
 */
export function saveQuestionsBatch(
  questionsToAdd: Array<Partial<BankQuestion> & { questionText: string; bloomLevel: BloomTaxonomyLevel }>
): BankQuestion[] {
  const current = getStoredQuestions();
  const now = new Date().toISOString();
  const baseTs = Date.now();

  const normalized: BankQuestion[] = questionsToAdd.map((question, idx) => ({
    id: question.id || `custom-q-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    subject: question.subject || 'គណិតវិទ្យា',
    grade: question.grade || 'ថ្នាក់ទី៧',
    chapter: question.chapter || '',
    lessonTitle: question.lessonTitle || '',
    bloomLevel: question.bloomLevel,
    questionType: question.questionType || 'multiple_choice',
    difficulty: question.difficulty || 'medium',
    points: question.points || 2,
    questionText: question.questionText,
    options: question.options,
    correctOptionIndex: question.correctOptionIndex,
    blanks: question.blanks,
    solutionSteps: question.solutionSteps,
    markingRubric: question.markingRubric,
    expectedAnswer: question.expectedAnswer || '',
    explanation: question.explanation || '',
    createdAt: question.createdAt || now,
    isCustom: true,
  }));

  const existingIds = new Set(normalized.map((q) => q.id));
  const updatedList = [...normalized, ...current.filter((q) => !existingIds.has(q.id))];

  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(updatedList));
  }

  return updatedList;
}

/**
 * Deletes a question by ID.
 */
export function deleteCustomQuestion(id: string): void {
  const current = getStoredQuestions();
  const filtered = current.filter((q) => q.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(filtered));
  }
}

/**
 * Resets question bank to seed questions.
 */
export function resetQuestionsToDefault(): BankQuestion[] {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(SEED_QUESTIONS));
  }
  return SEED_QUESTIONS;
}

/**
 * Retrieves saved exam papers from localStorage.
 */
export function getStoredExamPapers(): ExamPaper[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EXAMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Failed to parse stored exam papers:', err);
    return [];
  }
}

/**
 * Saves a compiled exam paper.
 */
export function saveExamPaper(exam: ExamPaper): void {
  const current = getStoredExamPapers();
  const existingIndex = current.findIndex((e) => e.id === exam.id);
  let updated: ExamPaper[];

  if (existingIndex >= 0) {
    updated = [...current];
    updated[existingIndex] = exam;
  } else {
    updated = [exam, ...current];
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_EXAMS, JSON.stringify(updated));
  }
}

/**
 * Deletes an exam paper by ID.
 */
export function deleteExamPaper(id: string): void {
  const current = getStoredExamPapers();
  const filtered = current.filter((e) => e.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_EXAMS, JSON.stringify(filtered));
  }
}

/**
 * Automatically generates a complete suite of 6 questions across Bloom's Taxonomy (Levels 1 to 6)
 * for ANY MoEYS Curriculum Lesson across all subjects and grades.
 */
export function generateQuestionsForCurriculumLesson(
  lesson: { chapter?: string; lessonTitle: string; subTopic?: string; keyConcepts?: string[] },
  grade: string,
  subject: string,
  saveToBank: boolean = true
): BankQuestion[] {
  const ts = Date.now();
  const cTitle = lesson.chapter || 'ជំពូកទូទៅ';
  const lTitle = lesson.lessonTitle;
  const sTopic = lesson.subTopic || lTitle;
  const concepts =
    lesson.keyConcepts && lesson.keyConcepts.length > 0 ? lesson.keyConcepts : [sTopic];

  const c1 = concepts[0] || 'គោលគំនិតគ្រឹះ';
  const c2 = concepts[1] || 'ទ្រឹស្តី និងរូបមន្ត';

  const newQuestions: BankQuestion[] = [
    // Level 1: Remembering (MCQ)
    {
      id: `gen-q1-${ts}-rem`,
      subject,
      grade,
      chapter: cTitle,
      lessonTitle: lTitle,
      bloomLevel: 'remembering',
      questionType: 'multiple_choice',
      difficulty: 'easy',
      points: 2,
      questionText: `តើចំណុចណាជានិយមន័យ ឬលក្ខណៈគ្រឹះត្រឹមត្រូវនៃ «${c1}» ក្នុង ${lTitle}?`,
      options: [
        `ក. ជាគោលគំនិតគ្រឹះសំខាន់នៃ ${c1}`,
        `ខ. មិនមានទំនាក់ទំនងជាមួយ ${lTitle} ទេ`,
        `គ. ផ្ទុយស្រឡះពីគោលការណ៍វិទ្យាសាស្ត្រ`,
        `ឃ. គ្មានចំណុចណាមួយត្រឹមត្រូវឡើយ`,
      ],
      correctOptionIndex: 0,
      expectedAnswer: `ក. ជាគោលគំនិតគ្រឹះសំខាន់នៃ ${c1}`,
      explanation: `យោងតាមខ្លឹមសារមេរៀន ${lTitle} និយមន័យ និងលក្ខណៈនៃ ${c1} ជាចំណុចស្នូលដែលសិស្សត្រូវចងចាំ។`,
      createdAt: new Date().toISOString(),
      isCustom: true,
    },
    // Level 2: Understanding (Fill in blank)
    {
      id: `gen-q2-${ts}-und`,
      subject,
      grade,
      chapter: cTitle,
      lessonTitle: lTitle,
      bloomLevel: 'understanding',
      questionType: 'fill_blank',
      difficulty: 'medium',
      points: 2,
      questionText: `នៅក្នុង ${lTitle} គោលការណ៍នៃ [___] ត្រូវបានប្រើដើម្បីពន្យល់ និងបកស្រាយអំពី [___]។`,
      blanks: [c1, c2],
      expectedAnswer: `ចន្លោះទី១៖ ${c1}, ចន្លោះទី២៖ ${c2}`,
      explanation: `ការយល់ដឹងអំពីទំនាក់ទំនងរវាង ${c1} និង ${c2} ជួយឱ្យសិស្សបកស្រាយខ្លឹមសារមេរៀនបានក្បោះក្បាយ។`,
      createdAt: new Date().toISOString(),
      isCustom: true,
    },
    // Level 3: Applying (Practical Task)
    {
      id: `gen-q3-${ts}-app`,
      subject,
      grade,
      chapter: cTitle,
      lessonTitle: lTitle,
      bloomLevel: 'applying',
      questionType: 'practical_task',
      difficulty: 'medium',
      points: 5,
      questionText: `ចូរអនុវត្តចំណេះដឹង និងវិធានដែលបានរៀនក្នុង ${lTitle} ដើម្បីដោះស្រាយ និងគណនា ឬពន្យល់អំពីស្ថានភាពជាក់ស្តែងទាក់ទងនឹង «${sTopic}»។`,
      solutionSteps: [
        `ជំហានទី១៖ កំណត់ទិន្នន័យ និងលក្ខខណ្ឌដែលបានផ្តល់ឱ្យទាក់ទងនឹង ${c1}`,
        `ជំហានទី២៖ ជ្រើសរើសរូបមន្ត ឬទ្រឹស្តីបទ ${c2} មកអនុវត្ត`,
        `ជំហានទី៣៖ ជំនួសតម្លៃ ឬធ្វើការគណនា និងវិភាគតាមលំដាប់លំដោយ`,
        `ជំហានទី៤៖ សន្និដ្ឋានចម្លើយត្រឹមត្រូវស្របតាមស្តង់ដារគរុកោសល្យ`,
      ],
      markingRubric: `• កំណត់លក្ខខណ្ឌ និងរូបមន្តត្រូវ៖ ២ ពិន្ទុ\n• ដំណើរការដោះស្រាយត្រឹមត្រូវ៖ ២ ពិន្ទុ\n• ចម្លើយ និងសេចក្តីសន្និដ្ឋានត្រឹមត្រូវ៖ ១ ពិន្ទុ`,
      expectedAnswer: `ដំណើរការដោះស្រាយ និងចម្លើយត្រឹមត្រូវស្របតាម ${sTopic}។`,
      explanation: `កម្រិតអនុវត្តតម្រូវឱ្យសិស្សចេះប្រើប្រាស់រូបមន្ត និងទ្រឹស្តីទៅដោះស្រាយលំហាត់ជាក់ស្តែង។`,
      createdAt: new Date().toISOString(),
      isCustom: true,
    },
    // Level 4: Analyzing (Multiple Choice)
    {
      id: `gen-q4-${ts}-ana`,
      subject,
      grade,
      chapter: cTitle,
      lessonTitle: lTitle,
      bloomLevel: 'analyzing',
      questionType: 'multiple_choice',
      difficulty: 'hard',
      points: 3,
      questionText: `តាមរយៈការសិក្សាអំពី ${lTitle} តើការវិភាគណាខាងក្រោមនេះបង្ហាញពីទំនាក់ទំនង ឬភាពខុសគ្នារវាង «${c1}» និង «${c2}» បានត្រឹមត្រូវបំផុត?`,
      options: [
        `ក. ${c1} និង ${c2} មានទំនាក់ទំនងបំពេញបន្ថែមគ្នាទៅវិញទៅមកយ៉ាងជិតស្និទ្ធ`,
        `ខ. ${c1} មិនមានឥទ្ធិពលអ្វីទាល់តែសោះទៅលើ ${c2}`,
        `គ. ${c1} តែងតែស្មើនឹងសូន្យជានិច្ចក្នុងគ្រប់កាលៈទេសៈ`,
        `ឃ. ${c2} កើតឡើងដោយចៃដន្យគ្មានមូលហេតុវិទ្យាសាស្ត្រ`,
      ],
      correctOptionIndex: 0,
      expectedAnswer: `ក. ${c1} និង ${c2} មានទំនាក់ទំនងបំពេញបន្ថែមគ្នាទៅវិញទៅមកយ៉ាងជិតស្និទ្ធ`,
      explanation: `កម្រិតវិភាគតម្រូវឱ្យសិស្សពិនិត្យមើលធាតុផ្សំ និងទំនាក់ទំនងរវាងផ្នែកនីមួយៗនៃ ${lTitle}។`,
      createdAt: new Date().toISOString(),
      isCustom: true,
    },
    // Level 5: Evaluating (Practical Task)
    {
      id: `gen-q5-${ts}-eva`,
      subject,
      grade,
      chapter: cTitle,
      lessonTitle: lTitle,
      bloomLevel: 'evaluating',
      questionType: 'practical_task',
      difficulty: 'hard',
      points: 5,
      questionText: `បុគ្គលម្នាក់បានលើកឡើងថា "ការអនុវត្តលើ «${c1}» មិនចាំបាច់ផ្អែកលើគោលការណ៍នៃ «${c2}» នោះទេ"។ ចូរវាយតម្លៃការលើកឡើងនេះ និងផ្តល់អំណះអំណាងផ្អែកលើស្តង់ដារវិទ្យាសាស្ត្រ/គរុកោសល្យដើម្បីបញ្ជាក់។`,
      solutionSteps: [
        `ជំហានទី១ (វាយតម្លៃ): ការលើកឡើងខាងលើគឺមិនត្រឹមត្រូវតាមក្បួនខ្នាតនោះទេ`,
        `ជំហានទី២ (ផ្តល់ហេតុផល): នៅក្នុង ${lTitle} ការអនុវត្តលើ ${c1} ត្រូវតែឈរលើមូលដ្ឋានរឹងមាំនៃ ${c2} ជានិច្ច`,
        `ជំហានទី៣ (លើកឧទាហរណ៍ជាក់ស្តែង): បង្ហាញពីហានិភ័យ ឬកំហុសឆ្គងដែលអាចកើតមានប្រសិនបើមិនគោរពតាមវិធាន`,
        `ជំហានទី៤ (សន្និដ្ឋាន): ការវាយតម្លៃបញ្ជាក់ថាទ្រឹស្តី និងការអនុវត្តត្រូវតែដើរទន្ទឹមគ្នា`,
      ],
      markingRubric: `• ការវិនិច្ឆ័យវាយតម្លៃត្រឹមត្រូវ៖ ១.៥ ពិន្ទុ\n• អំណះអំណាង និងហេតុផលគាំទ្រច្បាស់លាស់៖ ២.០ ពិន្ទុ\n• លើកឧទាហរណ៍ជាក់ស្តែង និងសេចក្តីសន្និដ្ឋាន៖ ១.៥ ពិន្ទុ`,
      expectedAnswer: `ការវាយតម្លៃបដិសេធការលើកឡើងមិនត្រឹមត្រូវ ដោយផ្អែកលើអំណះអំណាងវិទ្យាសាស្ត្រនៃ ${c1} និង ${c2}។`,
      explanation: `កម្រិតវាយតម្លៃទាមទារឱ្យសិស្សចេះវិនិច្ឆ័យ ផ្ទៀងផ្ទាត់ និងការពារគំនិតត្រឹមត្រូវតាមស្តង់ដារ។`,
      createdAt: new Date().toISOString(),
      isCustom: true,
    },
    // Level 6: Creating (Practical Task)
    {
      id: `gen-q6-${ts}-cre`,
      subject,
      grade,
      chapter: cTitle,
      lessonTitle: lTitle,
      bloomLevel: 'creating',
      questionType: 'practical_task',
      difficulty: 'hard',
      points: 6,
      questionText: `ចូរបង្កើតគម្រោង ឬស្នើដំណោះស្រាយបែបច្នៃប្រឌិតមួយ ដោយផ្អែកលើមេរៀន «${lTitle}» ស្តីពី «${sTopic}» ដើម្បីដោះស្រាយបញ្ហាជាក់ស្តែងក្នុងសាលារៀន ឬសហគមន៍របស់អ្នក។`,
      solutionSteps: [
        `ជំហានទី១ (កំណត់បញ្ហា): កំណត់បញ្ហាប្រឈមជាក់ស្តែងដែលទាក់ទងនឹង ${c1}`,
        `ជំហានទី២ (រចនាគម្រោង/ដំណោះស្រាយ): រៀបចំផែនការអនុវត្តជា ៣ ដំណាក់កាល ដោយប្រើប្រាស់គោលការណ៍នៃ ${c2}`,
        `ជំហានទី៣ (ការវាស់វែង និងវាយតម្លៃ): កំណត់វិធីសាស្ត្រវាស់វែងប្រសិទ្ធភាព និងផលជះជាវិជ្ជមាន`,
        `ជំហានទី៤ (បទបង្ហាញ): សង្ខេបលទ្ធផលរំពឹងទុក និងសារៈសំខាន់នៃគម្រោង`,
      ],
      markingRubric: `• ភាពច្នៃប្រឌិត និងការផ្សារភ្ជាប់នឹងបញ្ហាជាក់ស្តែង៖ ២.៥ ពិន្ទុ\n• ដំណាក់កាលផែនការច្បាស់លាស់ និងសមហេតុផល៖ ២.០ ពិន្ទុ\n• ការវាស់វែងលទ្ធផល និងការសរសេរក្បោះក្បាយ៖ ១.៥ ពិន្ទុ`,
      expectedAnswer: `គម្រោងដំណោះស្រាយច្នៃប្រឌិតផ្អែកលើមេរៀន ${lTitle} ដែលអាចអនុវត្តជាក់ស្តែងបាន។`,
      explanation: `កម្រិតបង្កើតថ្មីតម្រូវឱ្យសិស្សចេះសំយោគចំណេះដឹងមកបង្កើតគំនិត ឬដំណោះស្រាយថ្មី។`,
      createdAt: new Date().toISOString(),
      isCustom: true,
    },
  ];

  if (saveToBank && typeof window !== 'undefined') {
    const current = getStoredQuestions();
    const updated = [...newQuestions, ...current];
    localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(updated));
  }

  return newQuestions;
}

/**
 * Smart Algorithm: Generates an Exam Paper based on Bloom's Taxonomy distribution, subject, grade, and question types.
 */
export function generateExamPaper(
  criteria: ExamGenerationCriteria,
  pool?: BankQuestion[]
): ExamPaper {
  const allQuestions = pool && pool.length > 0 ? pool : getStoredQuestions();

  // 1. Filter by subject
  let subjectQuestions = allQuestions.filter(
    (q) => q.subject.trim().toLowerCase() === criteria.subject.trim().toLowerCase()
  );

  if (subjectQuestions.length === 0) {
    // Fallback: take questions matching subject keyword
    subjectQuestions = allQuestions.filter((q) =>
      q.subject.includes(criteria.subject) || criteria.subject.includes(q.subject)
    );
  }
  if (subjectQuestions.length === 0) {
    subjectQuestions = allQuestions;
  }

  // Filter by chapter if specified
  if (criteria.chapter && criteria.chapter !== 'all' && criteria.chapter.trim() !== '') {
    const chapterMatched = subjectQuestions.filter(
      (q) => q.chapter && q.chapter.toLowerCase().includes(criteria.chapter!.toLowerCase())
    );
    if (chapterMatched.length >= Math.min(3, criteria.totalQuestionsCount)) {
      subjectQuestions = chapterMatched;
    }
  }

  // Filter by allowed question types
  const allowedTypes =
    criteria.selectedQuestionTypes && criteria.selectedQuestionTypes.length > 0
      ? criteria.selectedQuestionTypes
      : ['multiple_choice', 'fill_blank', 'practical_task'];

  let typeFiltered = subjectQuestions.filter((q) => allowedTypes.includes(q.questionType));
  if (typeFiltered.length === 0) {
    typeFiltered = subjectQuestions;
  }

  // 2. Filter by grade (with fallback if grade is too sparse)
  let gradeMatched = typeFiltered.filter((q) => q.grade === criteria.grade);
  if (gradeMatched.length < criteria.totalQuestionsCount) {
    // Blend with questions from adjacent grades or whole subject pool
    gradeMatched = [
      ...gradeMatched,
      ...typeFiltered.filter((q) => q.grade !== criteria.grade),
    ];
  }

  // 3. Compute target counts for each of the 6 Bloom taxonomy levels
  const bloomLevels: BloomTaxonomyLevel[] = [
    'remembering',
    'understanding',
    'applying',
    'analyzing',
    'evaluating',
    'creating',
  ];

  const totalQuestions = Math.max(3, criteria.totalQuestionsCount || 5);
  const targetCounts: Record<BloomTaxonomyLevel, number> = {
    remembering: 0,
    understanding: 0,
    applying: 0,
    analyzing: 0,
    evaluating: 0,
    creating: 0,
  };

  let allocatedCount = 0;
  bloomLevels.forEach((lvl) => {
    const weight = criteria.bloomWeights[lvl] || 0;
    const count = Math.round((weight / 100) * totalQuestions);
    targetCounts[lvl] = count;
    allocatedCount += count;
  });

  // Reconcile rounding discrepancy
  let diff = totalQuestions - allocatedCount;
  if (diff !== 0) {
    // Add or subtract from the highest weighted level
    const sortedLevels = [...bloomLevels].sort(
      (a, b) => (criteria.bloomWeights[b] || 0) - (criteria.bloomWeights[a] || 0)
    );
    for (const lvl of sortedLevels) {
      if (diff === 0) break;
      if (diff > 0) {
        targetCounts[lvl] += 1;
        diff -= 1;
      } else if (targetCounts[lvl] > 0) {
        targetCounts[lvl] -= 1;
        diff += 1;
      }
    }
  }

  // 4. Select questions per Bloom level
  const selectedQuestions: BankQuestion[] = [];
  const usedIds = new Set<string>();

  bloomLevels.forEach((lvl) => {
    const needed = targetCounts[lvl];
    if (needed <= 0) return;

    // Filter available pool for this level
    const availableForLevel = gradeMatched.filter(
      (q) => q.bloomLevel === lvl && !usedIds.has(q.id)
    );

    // Pick questions (prioritizing target grade first)
    const exactGrade = availableForLevel.filter((q) => q.grade === criteria.grade);
    const otherGrade = availableForLevel.filter((q) => q.grade !== criteria.grade);
    const ordered = [...exactGrade, ...otherGrade];

    const picked = ordered.slice(0, needed);
    picked.forEach((q) => {
      selectedQuestions.push(q);
      usedIds.add(q.id);
    });

    // If not enough questions in this exact Bloom level, pick remaining from general pool
    if (picked.length < needed) {
      const remainder = needed - picked.length;
      const genericBackfill = gradeMatched.filter((q) => !usedIds.has(q.id)).slice(0, remainder);
      genericBackfill.forEach((q) => {
        selectedQuestions.push(q);
        usedIds.add(q.id);
      });
    }
  });

  // If still fewer than total questions requested, backfill from remaining
  if (selectedQuestions.length < totalQuestions) {
    const remainders = gradeMatched
      .filter((q) => !usedIds.has(q.id))
      .slice(0, totalQuestions - selectedQuestions.length);
    remainders.forEach((q) => {
      selectedQuestions.push(q);
      usedIds.add(q.id);
    });
  }

  // 5. Scale/normalize points so the sum equals criteria.totalScore
  const basePointsSum = selectedQuestions.reduce((acc, q) => acc + (q.points || 2), 0);
  const targetTotalScore = criteria.totalScore || 50;

  const questionsWithNormalizedPoints = selectedQuestions.map((q) => {
    if (basePointsSum === 0) {
      return { ...q, points: Math.round(targetTotalScore / selectedQuestions.length) };
    }
    // Proportional scaling
    const rawScaled = (q.points / basePointsSum) * targetTotalScore;
    const rounded = Math.max(1, Math.round(rawScaled));
    return { ...q, points: rounded };
  });

  // Adjust any point rounding diff
  const currentTotal = questionsWithNormalizedPoints.reduce((acc, q) => acc + q.points, 0);
  const scoreDiff = targetTotalScore - currentTotal;
  if (scoreDiff !== 0 && questionsWithNormalizedPoints.length > 0) {
    // Apply adjustment to the question with highest points
    questionsWithNormalizedPoints[questionsWithNormalizedPoints.length - 1].points += scoreDiff;
  }

  // Count actual distribution
  const actualBloomDist: Record<BloomTaxonomyLevel, number> = {
    remembering: 0,
    understanding: 0,
    applying: 0,
    analyzing: 0,
    evaluating: 0,
    creating: 0,
  };
  questionsWithNormalizedPoints.forEach((q) => {
    if (actualBloomDist[q.bloomLevel] !== undefined) {
      actualBloomDist[q.bloomLevel] += 1;
    }
  });

  const now = new Date().toISOString();
  const examTypeTitle =
    criteria.examType === 'monthly'
      ? 'វិញ្ញាសាតេស្តប្រចាំខែ'
      : criteria.examType === 'midterm'
      ? 'វិញ្ញាសាប្រឡងឆមាសលើកទី១'
      : criteria.examType === 'semester'
      ? 'វិញ្ញាសាប្រឡងបញ្ចប់ឆមាស'
      : 'វិញ្ញាសាតេស្តស្ទង់កម្រិតសមត្ថភាព (Diagnostic Test)';

  const defaultTitle = `${examTypeTitle} មុខវិជ្ជា៖ ${criteria.subject} ${criteria.grade}`;

  const examPaper: ExamPaper = {
    id: `exam-${Date.now()}`,
    title: criteria.title || defaultTitle,
    examType: criteria.examType,
    subject: criteria.subject,
    grade: criteria.grade,
    schoolName: criteria.schoolName || 'វិទ្យាល័យចំណេះទូទៅ',
    academicYear: criteria.academicYear || '២០២៤-២០២៥',
    duration: criteria.duration || '៦០ នាទី',
    totalScore: targetTotalScore,
    instructions:
      'ការណែនាំ៖ សិស្សត្រូវអានសំណួរនីមួយៗឱ្យបានម៉ត់ចត់មុននឹងឆ្លើយ។ ហាមលួចចម្លងគ្នា និងហាមប្រើប្រាស់ឯកសារផ្សេងៗដោយគ្មានការអនុញ្ញាត។',
    questions: questionsWithNormalizedPoints,
    bloomDistribution: actualBloomDist,
    createdAt: now,
    updatedAt: now,
  };

  saveExamPaper(examPaper);
  return examPaper;
}

/**
 * Exports the Exam Paper to native Word (.docx) with Kingdom of Cambodia MoEYS official header and MathType equations.
 */
export async function generateExamPaperDocxBlob(
  exam: ExamPaper,
  options: { includeAnswers?: boolean } = { includeAnswers: true }
): Promise<Blob> {
  const FONT_KHMER = 'Kantumruy Pro';
  const FONT_HEADER = 'Moul';
  const COLOR_HEADER = '0F172A';
  const COLOR_PRIMARY = '0284C7';
  const COLOR_BORDER = 'CBD5E1';

  // Section 1: Header - Kingdom of Cambodia official format
  const headerParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 40 },
      children: [
        new TextRun({
          text: 'ព្រះរាជាណាចក្រកម្ពុជា',
          font: FONT_HEADER,
          size: 24, // 12pt
          bold: true,
          color: COLOR_HEADER,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 120 },
      children: [
        new TextRun({
          text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ',
          font: FONT_HEADER,
          size: 22, // 11pt
          bold: true,
          color: COLOR_HEADER,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 0, after: 40 },
      children: [
        new TextRun({
          text: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
          font: FONT_KHMER,
          size: 20, // 10pt
          bold: true,
          color: COLOR_HEADER,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 0, after: 160 },
      children: [
        new TextRun({
          text: `${exam.schoolName || 'វិទ្យាល័យ'} | ឆ្នាំសិក្សា៖ ${exam.academicYear || '២០២៤-២០២៥'}`,
          font: FONT_KHMER,
          size: 19,
          color: '475569',
        }),
      ],
    }),
    // Exam Title Box
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 60 },
      children: [
        new TextRun({
          text: exam.title,
          font: FONT_HEADER,
          size: 26, // 13pt
          bold: true,
          color: '0369A1',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 120 },
      children: [
        new TextRun({
          text: `មុខវិជ្ជា៖ ${exam.subject} | ${exam.grade} | រយៈពេល៖ ${exam.duration} | ពិន្ទុសរុប៖ ${toKhmerNumber(exam.totalScore)} ពិន្ទុ`,
          font: FONT_KHMER,
          size: 21,
          bold: true,
          color: '334155',
        }),
      ],
    }),
  ];

  // Student Info Field Row Table
  const studentInfoTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 60, type: WidthType.PERCENTAGE },
            margins: { top: 80, bottom: 80, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: 'នាម និងគោត្តនាមសិស្ស៖ .................................................', font: FONT_KHMER, size: 20 }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 40, type: WidthType.PERCENTAGE },
            margins: { top: 80, bottom: 80, left: 100, right: 100 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'បន្ទប់លេខ៖ ............. តុលេខ៖ .............', font: FONT_KHMER, size: 20 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // Instructions
  const instructionParagraph = new Paragraph({
    spacing: { before: 140, after: 180 },
    children: [
      new TextRun({
        text: 'សេចក្តីណែនាំ៖ ',
        font: FONT_KHMER,
        size: 20,
        bold: true,
        color: '0369A1',
      }),
      new TextRun({
        text: exam.instructions,
        font: FONT_KHMER,
        size: 20,
        italics: true,
        color: '475569',
      }),
    ],
  });

  // Section 2: Questions Body
  const questionParagraphs: Paragraph[] = [];

  exam.questions.forEach((q, index) => {
    const qIndexKhmer = toKhmerNumber(index + 1);
    const bloomInfo = BLOOM_TAXONOMY_LEVELS[q.bloomLevel];
    const pointsKhmer = toKhmerNumber(q.points);

    // Question header with Bloom Level and Points
    const questionHeaderChildren = [
      new TextRun({
        text: `សំណួរទី ${qIndexKhmer} `,
        font: FONT_HEADER,
        size: 21,
        bold: true,
        color: '0F172A',
      }),
      new TextRun({
        text: `[${bloomInfo ? bloomInfo.khmerName : q.bloomLevel}] `,
        font: FONT_KHMER,
        size: 19,
        bold: true,
        color: '0284C7',
      }),
      new TextRun({
        text: `(${pointsKhmer} ពិន្ទុ)៖`,
        font: FONT_KHMER,
        size: 20,
        bold: true,
        color: 'B45309',
      }),
    ];

    questionParagraphs.push(
      new Paragraph({
        spacing: { before: 180, after: 60 },
        children: questionHeaderChildren,
      })
    );

    // Question content (supports math formulas natively)
    const contentChildren = textToParagraphChildren(q.questionText, {
      font: FONT_KHMER,
      size: 21,
      color: '0F172A',
    });

    questionParagraphs.push(
      new Paragraph({
        spacing: { before: 40, after: 80 },
        indent: { left: 360 },
        children: contentChildren,
      })
    );

    // If Multiple Choice, render options ក, ខ, គ, ឃ
    if (q.questionType === 'multiple_choice' && q.options && q.options.length > 0) {
      q.options.forEach((opt) => {
        const optChildren = textToParagraphChildren(opt, {
          font: FONT_KHMER,
          size: 20,
          color: '1E293B',
        });
        questionParagraphs.push(
          new Paragraph({
            spacing: { before: 30, after: 40 },
            indent: { left: 720 },
            children: optChildren,
          })
        );
      });
    }

    // If Practical Task or Fill in Blank, add writing space
    if (q.questionType === 'practical_task') {
      questionParagraphs.push(
        new Paragraph({
          spacing: { before: 40, after: 120 },
          indent: { left: 360 },
          children: [
            new TextRun({
              text: 'ដំណោះស្រាយ៖ ...................................................................................................................................................',
              font: FONT_KHMER,
              size: 19,
              color: '94A3B8',
            }),
            new TextRun({ break: 1 }),
            new TextRun({
              text: '.........................................................................................................................................................................',
              font: FONT_KHMER,
              size: 19,
              color: '94A3B8',
            }),
            new TextRun({ break: 1 }),
            new TextRun({
              text: '.........................................................................................................................................................................',
              font: FONT_KHMER,
              size: 19,
              color: '94A3B8',
            }),
          ],
        })
      );
    }
  });

  // Section 3: Answer Key & Marking Scheme (កម្រងចម្លើយ និងបំណែងចែកពិន្ទុ)
  const answerKeyParagraphs: Paragraph[] = [];
  if (options.includeAnswers) {
    answerKeyParagraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
        spacing: { before: 360, after: 140 },
        children: [
          new TextRun({
            text: '═══════════════════════════════════════════',
            font: FONT_KHMER,
            size: 18,
            color: '94A3B8',
          }),
          new TextRun({ break: 1 }),
          new TextRun({
            text: 'កម្រងចម្លើយ និងបំណែងចែកពិន្ទុ (Answer Key & Rubrics)',
            font: FONT_HEADER,
            size: 24,
            bold: true,
            color: '0369A1',
          }),
        ],
      })
    );

    exam.questions.forEach((q, index) => {
      const qIndexKhmer = toKhmerNumber(index + 1);
      const pointsKhmer = toKhmerNumber(q.points);

      answerKeyParagraphs.push(
        new Paragraph({
          spacing: { before: 140, after: 40 },
          children: [
            new TextRun({
              text: `ចម្លើយសំណួរទី ${qIndexKhmer} (${pointsKhmer} ពិន្ទុ)៖ `,
              font: FONT_HEADER,
              size: 20,
              bold: true,
              color: '15803D',
            }),
            ...textToParagraphChildren(q.expectedAnswer || 'សូមមើលដំណោះស្រាយខាងក្រោម', {
              font: FONT_KHMER,
              size: 20,
              bold: true,
              color: '15803D',
            }),
          ],
        })
      );

      // Rubric / Solution Steps
      if (q.solutionSteps && q.solutionSteps.length > 0) {
        q.solutionSteps.forEach((step) => {
          answerKeyParagraphs.push(
            new Paragraph({
              spacing: { before: 20, after: 20 },
              indent: { left: 400 },
              children: textToParagraphChildren(step, {
                font: FONT_KHMER,
                size: 19,
                color: '334155',
              }),
            })
          );
        });
      }

      if (q.markingRubric) {
        answerKeyParagraphs.push(
          new Paragraph({
            spacing: { before: 40, after: 60 },
            indent: { left: 400 },
            children: [
              new TextRun({
                text: 'បំណែងចែកពិន្ទុ (Rubric)៖\n',
                font: FONT_KHMER,
                size: 18,
                bold: true,
                color: 'B45309',
              }),
              ...textToParagraphChildren(q.markingRubric, {
                font: FONT_KHMER,
                size: 18,
                color: '475569',
              }),
            ],
          })
        );
      }

      if (q.explanation) {
        answerKeyParagraphs.push(
          new Paragraph({
            spacing: { before: 30, after: 60 },
            indent: { left: 400 },
            children: [
              new TextRun({
                text: 'ការពន្យល់គរុកោសល្យ៖ ',
                font: FONT_KHMER,
                size: 18,
                bold: true,
                color: '0369A1',
              }),
              ...textToParagraphChildren(q.explanation, {
                font: FONT_KHMER,
                size: 18,
                italics: true,
                color: '475569',
              }),
            ],
          })
        );
      }
    });
  }

  // Construct Document with Word proofing suppression across every run/page
  const doc = applyNoProofToDocx(
    new Document({
      styles: buildNoProofStyles({
        font: FONT_KHMER,
        size: 20,
      }),
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1000,
                bottom: 1000,
                left: 1200,
                right: 1200,
              },
            },
          },
          children: [
            ...headerParagraphs,
            studentInfoTable,
            instructionParagraph,
            ...questionParagraphs,
            ...answerKeyParagraphs,
          ],
        },
      ],
    })
  );

  return await Packer.toBlob(doc);
}

/**
 * Initiates direct browser download of the compiled exam paper as Word .docx
 */
export async function downloadExamPaperDocx(
  exam: ExamPaper,
  options: { includeAnswers?: boolean } = { includeAnswers: true }
): Promise<void> {
  const blob = await generateExamPaperDocxBlob(exam, options);
  const cleanSubject = exam.subject.replace(/[^a-zA-Z0-9\u1780-\u17FF]/g, '_');
  const filename = `${exam.title.replace(/\s+/g, '_')}_${cleanSubject}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

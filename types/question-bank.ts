export type BloomTaxonomyLevel =
  | 'remembering'    // កម្រិត ១៖ ចំណេះដឹង / ចងចាំ (Remembering / Knowledge)
  | 'understanding'  // កម្រិត ២៖ ការយល់ដឹង (Understanding / Comprehension)
  | 'applying'       // កម្រិត ៣៖ ការអនុវត្ត (Applying / Application)
  | 'analyzing'      // កម្រិត ៤៖ ការវិភាគ (Analyzing / Analysis)
  | 'evaluating'     // កម្រិត ៥៖ ការវាយតម្លៃ (Evaluating / Evaluation)
  | 'creating';      // កម្រិត ៦៖ ការបង្កើតថ្មី / សំយោគ (Creating / Synthesis)

export type QuestionType =
  | 'multiple_choice' // ពហុជ្រើសរើស (MCQ: ក, ខ, គ, ឃ)
  | 'fill_blank'      // បំពេញចន្លោះ (Fill in the Blanks)
  | 'practical_task'; // អនុវត្តផ្ទាល់ / ដោះស្រាយជាក់ស្តែង / សំណួរត្រិះរិះ (Practical / Problem Solving / Essay)

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface BloomLevelInfo {
  level: BloomTaxonomyLevel;
  index: number;
  khmerName: string;
  englishName: string;
  description: string;
  actionVerbs: string[];
  colorBadge: string;
  bgLight: string;
  borderColor: string;
  textColor: string;
}

export const BLOOM_TAXONOMY_LEVELS: Record<BloomTaxonomyLevel, BloomLevelInfo> = {
  remembering: {
    level: 'remembering',
    index: 1,
    khmerName: 'កម្រិត ១៖ ចងចាំ (Remembering)',
    englishName: 'Remembering',
    description: 'រំឭកឡើងវិញនូវព័ត៌មាន និយមន័យ រូបមន្ត ឬការពិតជាក់លាក់',
    actionVerbs: ['កំណត់', 'រៀបរាប់', 'ចង្អុលបង្ហាញ', 'សូត្រឡើងវិញ', 'ជ្រើសរើស', 'ផ្គូផ្គង'],
    colorBadge: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700',
    bgLight: 'bg-blue-50/70',
    borderColor: 'border-blue-400',
    textColor: 'text-blue-700 dark:text-blue-300',
  },
  understanding: {
    level: 'understanding',
    index: 2,
    khmerName: 'កម្រិត ២៖ យល់ដឹង (Understanding)',
    englishName: 'Understanding',
    description: 'បកស្រាយ ពន្យល់អត្ថន័យ សង្ខេប ឬបំប្លែងព័ត៌មានតាមភាសាផ្ទាល់ខ្លួន',
    actionVerbs: ['ពន្យល់', 'បកស្រាយ', 'សង្ខេប', 'លើកឧទាហរណ៍', 'បែងចែកប្រភេទ', 'ទស្សន៍ទាយ'],
    colorBadge: 'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-700',
    bgLight: 'bg-cyan-50/70',
    borderColor: 'border-cyan-400',
    textColor: 'text-cyan-700 dark:text-cyan-300',
  },
  applying: {
    level: 'applying',
    index: 3,
    khmerName: 'កម្រិត ៣៖ អនុវត្ត (Applying)',
    englishName: 'Applying',
    description: 'ប្រើប្រាស់វិធាន រូបមន្ត ឬទ្រឹស្តីដើម្បីដោះស្រាយបញ្ហាក្នុងស្ថានភាពជាក់ស្តែង',
    actionVerbs: ['គណនា', 'ដោះស្រាយ', 'អនុវត្ត', 'បង្ហាញ', 'ប្រើប្រាស់', 'កែប្រែ'],
    colorBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700',
    bgLight: 'bg-emerald-50/70',
    borderColor: 'border-emerald-400',
    textColor: 'text-emerald-700 dark:text-emerald-300',
  },
  analyzing: {
    level: 'analyzing',
    index: 4,
    khmerName: 'កម្រិត ៤៖ វិភាគ (Analyzing)',
    englishName: 'Analyzing',
    description: 'បំបែកព័ត៌មានជាផ្នែកៗ ពិនិត្យទំនាក់ទំនង និងមូលហេតុនៃបាតុភូត',
    actionVerbs: ['វិភាគ', 'ប្រៀបធៀប', 'ពិនិត្យពិច័យ', 'ញែកលក្ខខណ្ឌ', 'រកទំនាក់ទំនង', 'សន្និដ្ឋាន'],
    colorBadge: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700',
    bgLight: 'bg-amber-50/70',
    borderColor: 'border-amber-400',
    textColor: 'text-amber-700 dark:text-amber-300',
  },
  evaluating: {
    level: 'evaluating',
    index: 5,
    khmerName: 'កម្រិត ៥៖ វាយតម្លៃ (Evaluating)',
    englishName: 'Evaluating',
    description: 'វិនិច្ឆ័យ ផ្ទៀងផ្ទាត់ភាពត្រឹមត្រូវ ផ្តល់ហេតុផល ឬរិះគន់ផ្អែកលើស្តង់ដារ',
    actionVerbs: ['វាយតម្លៃ', 'វិនិច្ឆ័យ', 'ផ្ទៀងផ្ទាត់', 'ការពារគំនិត', 'ជ្រើសរើសដំណោះស្រាយល្អបំផុត'],
    colorBadge: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-700',
    bgLight: 'bg-purple-50/70',
    borderColor: 'border-purple-400',
    textColor: 'text-purple-700 dark:text-purple-300',
  },
  creating: {
    level: 'creating',
    index: 6,
    khmerName: 'កម្រិត ៦៖ បង្កើតថ្មី (Creating)',
    englishName: 'Creating',
    description: 'សំយោគគំនិត បង្កើតរូបមន្តថ្មី រចនា ឬបង្កើតចំណោទ/ដំណោះស្រាយបែបច្នៃប្រឌិត',
    actionVerbs: ['បង្កើត', 'រចនា', 'សំយោគ', 'បង្កើតចំណោទ', 'រៀបចំគម្រោង', 'ស្នើដំណោះស្រាយ'],
    colorBadge: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700',
    bgLight: 'bg-rose-50/70',
    borderColor: 'border-rose-400',
    textColor: 'text-rose-700 dark:text-rose-300',
  },
};

export interface BankQuestion {
  id: string;
  subject: string;
  grade: string;
  chapter?: string;
  lessonTitle?: string;
  bloomLevel: BloomTaxonomyLevel;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  points: number;
  questionText: string;
  // Multiple Choice specific fields
  options?: string[]; // e.g. [option A, option B, option C, option D]
  correctOptionIndex?: number; // 0, 1, 2, 3
  // Fill in the blank specific fields
  blanks?: string[]; // Expected words/expressions for blanks
  // Practical / Problem solving specific fields
  solutionSteps?: string[];
  markingRubric?: string;
  expectedAnswer: string;
  explanation?: string;
  diagramUrl?: string;
  diagramCaption?: string;
  createdAt: string;
  isCustom?: boolean;
}

export interface ExamPaper {
  id: string;
  title: string; // e.g. "វិញ្ញាសាតេស្តប្រចាំខែវិច្ឆិកា គណិតវិទ្យា ថ្នាក់ទី៧"
  examType: 'monthly' | 'midterm' | 'semester' | 'diagnostic' | 'remedial';
  subject: string;
  grade: string;
  schoolName: string;
  academicYear: string;
  duration: string; // e.g. "៦០ នាទី"
  totalScore: number; // e.g. 50
  instructions: string;
  questions: BankQuestion[];
  bloomDistribution: Record<BloomTaxonomyLevel, number>; // counts of questions per level
  createdAt: string;
  updatedAt: string;
}

export interface ExamGenerationCriteria {
  subject: string;
  grade: string;
  chapter?: string;
  lessonTitle?: string;
  examType: 'monthly' | 'midterm' | 'semester' | 'diagnostic';
  title?: string;
  duration: string;
  totalScore: number;
  schoolName?: string;
  academicYear?: string;
  selectedQuestionTypes: QuestionType[];
  bloomWeights: Record<BloomTaxonomyLevel, number>; // Percentage target, e.g. { remembering: 20, understanding: 30, ... }
  totalQuestionsCount: number;
}

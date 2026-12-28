export type ExamType = 'monthly' | 'semester1' | 'semester2' | 'promotion';

export type ExamTrack = 'វិទ្យាសាស្ត្រ' | 'វិទ្យាសាស្ត្រសង្គម' | 'ទូទៅ';

export type QuestionFormat = 'mcq' | 'fill_blank' | 'essay';

export type CognitiveLevel =
  | 'ចងចាំ'
  | 'យល់'
  | 'អនុវត្ត'
  | 'វិភាគ'
  | 'វាយតម្លៃ'
  | 'បង្កើត';

export type DifficultyKhmer = 'ងាយ' | 'មធ្យម' | 'លំបាក';

export type QuestionSource = 'សៀវភៅសិក្សាគោល' | 'សៀវភៅគ្រូ' | 'អ្នកនិពន្ធ';

export type CurriculumAlignment = 'standard' | 'program';

export interface ExamMetadata {
  schoolName: string;
  provinceOrDistrict?: string;
  examType: ExamType;
  examTitle: string; // e.g. ប្រឡងឆមាសលើកទី២ / ប្រឡងប្រចាំខែវិច្ឆិកា
  monthLabel: string; // e.g. ខែវិច្ឆិកា, ខែមីនា, ឆមាសលើកទី១
  academicYear: string; // e.g. ២០២៥-២០២៦
  examSessionDate: string; // e.g. ០៥ កក្កដា ២០២៦
  grade: string; // e.g. ថ្នាក់ទី១២
  track: ExamTrack;
  subject: string; // e.g. គណិតវិទ្យា
  durationMinutes: number;
  totalScore: number;
  authorName: string;
  authorPhone: string;
  lunarDate: string;
  solarDate: string;
  locationName?: string;
}

export interface McqOption {
  label: 'ក' | 'ខ' | 'គ' | 'ឃ';
  text: string;
  isCorrect: boolean;
  analysis: string; // Distractor / misconception analysis (ការវិភាគជម្រើសចម្លើយ)
}

export interface StudentMistakeSolution {
  wrongAnswer: string;
  wrongSteps: string[];
  misconception: string;
}

export interface RubricTier {
  scoreValue: number;
  label: string; // e.g. "ពិន្ទុពេញ (៧)", "ពិន្ទុមធ្យម (៦)", "ពិន្ទុតិច (២)", "ពិន្ទុ ០"
  criteria: string;
  sampleNote?: string;
}

export interface ExamSubItem {
  subLabel: string; // e.g. ក., ខ., គ., ១., ២.
  prompt: string;
  points: number;
  solutionSteps: string[];
  finalAnswer?: string;
}

export interface VariationTableData {
  xValues: string[]; // e.g. ['-∞', '-2', '-1', '0', '+∞']
  derivativeSigns: string[]; // e.g. ['+', '0', '-', '||', '-', '0', '+']
  fxEntries: {
    text: string;
    position?: 'top' | 'mid' | 'bottom' | 'doublebar';
    arrowAfter?: 'up' | 'down' | 'none';
  }[];
  helperTable?: {
    x: string[];
    y: string[];
  };
}

export interface GraphCurveSpec {
  type: 'rational' | 'ellipse' | 'hyperbola' | 'parabola' | 'circle';
  title: string;
  // Center or vertex (h, k), defaults to (0, 0)
  h?: number;
  k?: number;
  // For rational y = (a*x^2 + b*x + c) / (x - p) OR parabola y = a*x^2 + b*x + c / (y-k)^2 = 4p(x-h) / (x-h)^2 = 4p(y-k)
  a?: number;
  b?: number;
  c?: number;
  p?: number; // vertical asymptote x = p (rational) OR focal parameter p (parabola)
  parabolaAxis?: 'horizontal' | 'vertical'; // horizontal: (y-k)^2 = 4p(x-h), vertical: (x-h)^2 = 4p(y-k)
  obliqueM?: number; // y = m*x + k
  obliqueK?: number;
  // For ellipse (x-h)^2/rx^2 + (y-k)^2/ry^2 = 1, hyperbola, or circle (rx = ry = r)
  rx?: number;
  ry?: number;
  verticalAxis?: boolean; // true if transverse axis is y-axis (y^2/a^2 - x^2/b^2 = 1)
  directrix?: { axis: 'x' | 'y'; value: number; label: string };
  helperGuides?: { x: number; y: number }[];
  keyPoints?: { x: number; y: number; label: string; color?: string }[];
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}

export interface ExamQuestionItem {
  id: string;
  code: string; // e.g. M12-1-1-A, M11-1-2-1
  orderLabel: string; // e.g. I., II., ១., ៤; ក; ខ
  sectionGroup: string; // e.g. "I.", "II.", "ផ្នែកទី១៖ ពហុជ្រើសរើស"
  domain: string; // សមត្ថភាព / មុខវិជ្ជារង / ខ្លឹមសាររង
  chapterLesson: string; // e.g. ជ.១ ម.១
  learningOutcome: string; // លទ្ធផលសិក្សា
  curriculumAlignment: CurriculumAlignment;
  format: QuestionFormat;
  cognitiveLevel: CognitiveLevel;
  difficulty: DifficultyKhmer;
  durationMinutes: number;
  points: number;
  source: QuestionSource;
  contextPassage?: string; // អត្ថបទ៖ (optional)
  prompt: string; // ប្រធាន៖
  subItems?: ExamSubItem[];
  mcqOptions?: McqOption[];
  studentMistakeSolutions?: StudentMistakeSolution[];
  solutionSteps: string[]; // Step-by-step full solution with inline (ពិន្ទុ ...)
  alternativeSolutionSteps?: string[]; // Optional របៀបទី២
  finalAnswer: string; // Boxed conclusion: ដូចនេះ ...
  questionPurpose: string; // គោលបំណងនៃសំណួរ
  rubricTiers: RubricTier[]; // ការដាក់ពិន្ទុ ៖ 0, ...
  variationTable?: VariationTableData;
  graphSpec?: GraphCurveSpec;
  // PISA Test integration (តេស្ត PISA សម្រាប់ថ្នាក់ទី៧-ទី១១ វិទ្យាសាស្ត្រ & សង្គម)
  isPisa?: boolean;
  pisaContext?: string; // ផ្ទាល់ខ្លួន / សង្គម / វិជ្ជាជីវៈ / វិទ្យាសាស្ត្រ
  pisaCompetency?: string; // បង្កើតទម្រង់ / អនុវត្ត / បកស្រាយ និងវាយតម្លៃ / ពន្យល់បាតុភូតវិទ្យាសាស្ត្រ
  pisaLevel?: string; // កម្រិត ២, កម្រិត ៣, កម្រិត ៤, កម្រិត ៥
}

export interface ExamPackage {
  id: string;
  title: string;
  createdAt: string;
  metadata: ExamMetadata;
  instructions: string[];
  items: ExamQuestionItem[];
}

export const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function toKhmerDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)] ?? d);
}

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  monthly: 'ប្រឡងប្រចាំខែ',
  semester1: 'ប្រឡងឆមាសលើកទី១',
  semester2: 'ប្រឡងឆមាសលើកទី២',
  promotion: 'ប្រឡងឡើងថ្នាក់',
};

export const KHMER_MONTHS = [
  'វិច្ឆិកា',
  'ធ្នូ',
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
];

export const COGNITIVE_LEVELS: CognitiveLevel[] = [
  'ចងចាំ',
  'យល់',
  'អនុវត្ត',
  'វិភាគ',
  'វាយតម្លៃ',
  'បង្កើត',
];

export const DIFFICULTY_LEVELS: DifficultyKhmer[] = ['ងាយ', 'មធ្យម', 'លំបាក'];

export const PISA_TARGET_GRADES = [
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
] as const;

export function isPisaTargetGrade(grade: string): boolean {
  return (PISA_TARGET_GRADES as readonly string[]).includes(grade);
}

export const PISA_CONTEXTS = [
  'ផ្ទាល់ខ្លួន (Personal)',
  'សង្គម (Societal)',
  'វិជ្ជាជីវៈ (Occupational)',
  'វិទ្យាសាស្ត្រ (Scientific)',
] as const;

export const PISA_LEVELS = [
  'កម្រិត ២ (មូលដ្ឋាន)',
  'កម្រិត ៣ (មធ្យម)',
  'កម្រិត ៤ (ខ្ពស់)',
  'កម្រិត ៥ (ស៊ីជម្រៅ)',
] as const;


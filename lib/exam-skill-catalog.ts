import {
  ExamPackage,
  ExamQuestionItem,
  ExamTrack,
  ExamType,
  EXAM_TYPE_LABELS,
  toKhmerDigits,
} from '@/types/exam';
import { CurriculumLesson } from '@/lib/curriculum-types';

const NON_GEOMETRY_TITLE_EXCLUSIONS = [
  'បន្ទាត់ចំនួន',
  'អាំងតេក្រាល',
  'ព្រីមីទីវ',
  'អថេរភាព',
  'អនុគមន៍ត្រីកោណមាត្រ',
  'ដេរីវេ',
  'លីមីត',
  'ស្ថិតិ',
  'ប្រូបាប',
  'ក្រាបសសរ',
  'ក្រាបផ្លិត',
  'តម្រែតម្រង់',
  'ចំនួនសនិទាន',
  'ស្វ័យគុណ',
  'កន្សោមពីជគណិត',
  'កន្សោមសនិទាន',
  'សមីការឌីផេរ៉ង់ស្យែល',
  'ភាពចែកដាច់',
  'វិធីចែកអឺគ្លីត',
  'ម៉ាទ្រីស',
  'ដេទែរមីណង់',
  'លោការីត',
  'អិចស្ប៉ូណង់ស្យែល',
  'ស្វ៊ីត',
  'ពហុធា',
  'សមីការដឺក្រេ',
  'វិសមីការ',
  'ទំហំសមាមាត្រ',
  'ភាគរយ',
  'ប្រភាគ',
  'ចំនួនទសភាគ',
  'ចំនួនគត់',
  'ប្លង់កូអរដោនេ',
];

const GEOMETRY_LESSON_KEYWORDS = [
  'ធរណីមាត្រ',
  'ត្រីកោណ',
  'រង្វង់',
  'វ៉ិចទ័រ',
  'កូនិក',
  'កូនីច',
  'ប៉ារ៉ាបូល',
  'អេលីប',
  'អ៊ីពែបូល',
  'អ៊ីពែរបូល',
  'មុំ',
  'បន្ទាត់ស្រប',
  'បន្ទាត់កែង',
  'សមីការបន្ទាត់',
  'ប្លង់',
  'លំហ',
  'ចតុកោណ',
  'ពហុកោណ',
  'ពីតាគ័រ',
  'ពីតាករ',
  'តាលែស',
  'ផ្ទៃក្រឡា',
  'បរិមាត្រ',
  'មាឌ',
  'សូលីត',
  'សូលីដ',
  'ស្វ៊ែរ',
  'បម្លែងរូប',
  'បំប្លែងរូប',
  'បំលែងលីនេអ៊ែរ',
  'ភាពឆ្លុះ',
  'សមមាត្រ',
  'ផលធៀបត្រីកោណមាត្រ',
  'រូបធរណីមាត្រ',
  'geometry',
  'conic',
  'vector',
  'triangle',
  'circle',
  'polygon',
  'angle',
  'solid',
];

export function isGeometryCurriculumLesson(lesson: CurriculumLesson): boolean {
  const chapter = (lesson.chapter || '').toLowerCase();
  const title = (lesson.lessonTitle || '').toLowerCase();
  const titleAndChapter = `${chapter} ${title}`;

  // Strong explicit geometry titles override generic chapter labels (e.g., Grade 12 review chapter "ចំនួនកុំផ្លិច និងកោនិច")
  const explicitGeoInTitle = [
    'ធរណីមាត្រ',
    'កោនិច',
    'កូនីច',
    'ប៉ារ៉ាបូល',
    'អេលីប',
    'អ៊ីពែបូល',
    'អ៊ីពែរបូល',
    'វ៉ិចទ័រ',
    'បំប្លែងរូប',
    'បំលែងលីនេអ៊ែរ',
    'ត្រីកោណប៉ុនគ្នា',
    'ត្រីកោណដូចគ្នា',
    'ត្រីកោណកែង',
    'ផលធៀបត្រីកោណមាត្រ',
    'ពីតាគ័រ',
    'ពីតាករ',
    'តាលែស',
    'ចតុកោណ',
    'ពហុកោណ',
    'រង្វង់',
    'សូលីត',
    'សូលីដ',
    'បន្ទាត់ស្រប',
    'បន្ទាត់កែង',
    'ភាពឆ្លុះ',
    'មុំ',
  ];
  if (
    explicitGeoInTitle.some((kw) => title.includes(kw)) &&
    !title.includes('អនុគមន៍ត្រីកោណមាត្រ') &&
    !title.includes('អាំងតេក្រាល')
  ) {
    return true;
  }

  // Exclude clearly algebraic / calculus / statistics lessons from false geometry matches
  if (NON_GEOMETRY_TITLE_EXCLUSIONS.some((kw) => title.includes(kw))) {
    return false;
  }
  if (chapter.includes('អាំងតេក្រាល') || chapter.includes('ស្ថិតិ') || chapter.includes('ប្រូបាប') || chapter.includes('អថេរភាព')) {
    return false;
  }

  // Special case: Grade 9 "ធរណីមាត្រវិភាគ និងប្រព័ន្ធសមីការ" — analytic geometry belongs with Geometry
  if (chapter.includes('ធរណីមាត្រ') || chapter.includes('កោនិច') || chapter.includes('វ៉ិចទ័រ') || chapter.includes('បំប្លែងរូប') || chapter.includes('បំលែងលីនេអ៊ែរ')) {
    return true;
  }

  if (GEOMETRY_LESSON_KEYWORDS.some((kw) => titleAndChapter.includes(kw.toLowerCase()))) {
    return true;
  }

  // Fallback check on subTopic only when chapter doesn't explicitly say Algebra/Calculus
  if (chapter.includes('ពីជគណិត') || chapter.includes('ពិជគណិត')) {
    return false;
  }
  const sub = (lesson.subTopic || '').toLowerCase();
  return GEOMETRY_LESSON_KEYWORDS.some((kw) => sub.includes(kw.toLowerCase()));
}

export type ExamTermTab = 'semester1' | 'semester2' | 'year_end';

export interface TermChapterGroup {
  chapterKey: string;
  chapterTitle: string;
  semester: 1 | 2;
  branch?: 'algebra' | 'geometry';
  lessons: CurriculumLesson[];
}

export interface TermCurriculumPartition {
  semester1: TermChapterGroup[];
  semester2: TermChapterGroup[];
  yearEnd: TermChapterGroup[];
  lessonSemesterMap: Record<string, 1 | 2>;
}

const KHMER_DIGIT_TO_ASCII: Record<string, string> = {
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

function parseChapterNumber(text: string): number | null {
  if (!text) return null;
  const ascii = text.replace(/[០-៩]/g, (d) => KHMER_DIGIT_TO_ASCII[d] ?? d);
  const match = ascii.match(/(?:ជំពូក|ផ្នែក|មេរៀន|chapter|part|lesson)\s*(?:ទី)?\s*(\d+)/i);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function groupByChapterPreservingOrder(
  lessons: CurriculumLesson[],
  semester: 1 | 2,
  branch?: 'algebra' | 'geometry'
): TermChapterGroup[] {
  const order: string[] = [];
  const map = new Map<string, CurriculumLesson[]>();
  lessons.forEach((lesson) => {
    const title = (lesson.chapter || 'ជំពូកទូទៅ').trim();
    if (!map.has(title)) {
      order.push(title);
      map.set(title, []);
    }
    map.get(title)!.push(lesson);
  });

  const sortedTitles = [...order].sort((a, b) => {
    const na = parseChapterNumber(a);
    const nb = parseChapterNumber(b);
    if (na !== null && nb !== null && na !== nb) return na - nb;
    return order.indexOf(a) - order.indexOf(b);
  });

  return sortedTitles.map((title) => ({
    chapterKey: `${branch || 'gen'}:s${semester}:${title}`,
    chapterTitle: title,
    semester,
    branch,
    lessons: map.get(title)!,
  }));
}

function splitBranchLessonsBySemester(
  lessons: CurriculumLesson[],
  branch: 'algebra' | 'geometry' | undefined,
  lessonSemesterMap: Record<string, 1 | 2>
): { sem1Lessons: CurriculumLesson[]; sem2Lessons: CurriculumLesson[] } {
  const sem1Lessons: CurriculumLesson[] = [];
  const sem2Lessons: CurriculumLesson[] = [];
  if (lessons.length === 0) return { sem1Lessons, sem2Lessons };

  // Sort by chapter number then lesson number so semester 1 always gets earlier syllabus items
  const ordered = [...lessons].sort((a, b) => {
    const ca = parseChapterNumber(a.chapter || '');
    const cb = parseChapterNumber(b.chapter || '');
    if (ca !== null && cb !== null && ca !== cb) return ca - cb;
    const la = parseChapterNumber(a.lessonTitle || '');
    const lb = parseChapterNumber(b.lessonTitle || '');
    if (la !== null && lb !== null && la !== lb) return la - lb;
    return lessons.indexOf(a) - lessons.indexOf(b);
  });

  // Group by chapter first
  const chapterOrder: string[] = [];
  const chapterMap = new Map<string, CurriculumLesson[]>();
  ordered.forEach((l) => {
    const ch = (l.chapter || 'ជំពូកទូទៅ').trim();
    if (!chapterMap.has(ch)) {
      chapterOrder.push(ch);
      chapterMap.set(ch, []);
    }
    chapterMap.get(ch)!.push(l);
  });

  if (chapterOrder.length === 1) {
    // Split lessons inside the single chapter evenly between Semester 1 and Semester 2
    const items = chapterMap.get(chapterOrder[0])!;
    const splitAt = Math.ceil(items.length / 2);
    items.forEach((lesson, idx) => {
      const sem: 1 | 2 =
        lesson.semester === 1 || lesson.semester === 2
          ? lesson.semester
          : idx < splitAt
          ? 1
          : 2;
      lessonSemesterMap[lesson.id] = sem;
      if (sem === 1) sem1Lessons.push(lesson);
      else sem2Lessons.push(lesson);
    });
    // Edge case: strictly 1 lesson in branch -> keep it visible in Semester 2 too so both terms have access
    if (items.length === 1 && sem2Lessons.length === 0) {
      sem2Lessons.push(items[0]);
    }
  } else {
    const splitAt = Math.ceil(chapterOrder.length / 2);
    chapterOrder.forEach((chTitle, idx) => {
      const items = chapterMap.get(chTitle)!;
      const explicitSem = items.find((l) => l.semester === 1 || l.semester === 2)?.semester;
      const sem: 1 | 2 = explicitSem || (idx < splitAt ? 1 : 2);
      items.forEach((l) => {
        const finalSem: 1 | 2 = l.semester === 1 || l.semester === 2 ? l.semester : sem;
        lessonSemesterMap[l.id] = finalSem;
        if (finalSem === 1) sem1Lessons.push(l);
        else sem2Lessons.push(l);
      });
    });

    // Rebalance by ordered lesson index if chapter sizes skew heavily (e.g., Grade 7/8/9/12 Math)
    // and no lesson explicitly pins `lesson.semester`
    const hasExplicitSemester = ordered.some((l) => l.semester === 1 || l.semester === 2);
    if (
      !hasExplicitSemester &&
      ordered.length >= 4 &&
      Math.max(sem1Lessons.length, sem2Lessons.length) > Math.ceil(ordered.length * 0.65)
    ) {
      sem1Lessons.length = 0;
      sem2Lessons.length = 0;
      const balancedSplit = Math.ceil(ordered.length / 2);
      ordered.forEach((lesson, idx) => {
        const sem: 1 | 2 = idx < balancedSplit ? 1 : 2;
        lessonSemesterMap[lesson.id] = sem;
        if (sem === 1) sem1Lessons.push(lesson);
        else sem2Lessons.push(lesson);
      });
    }
  }

  // Note: branch is used by callers for chapterKey grouping
  void branch;
  return { sem1Lessons, sem2Lessons };
}

/**
 * Separates curriculum lessons cleanly into Semester 1, Semester 2, and Year-End (both semesters).
 * For Mathematics (or when both Algebra & Geometry lessons exist), splits BOTH branches in parallel
 * so Semester 1 AND Semester 2 each include Algebra AND Geometry per MoEYS Cambodia's official syllabus.
 */
export function partitionCurriculumByTerm(
  lessons: CurriculumLesson[],
  isMathSubject = false
): TermCurriculumPartition {
  const lessonSemesterMap: Record<string, 1 | 2> = {};
  if (lessons.length === 0) {
    return { semester1: [], semester2: [], yearEnd: [], lessonSemesterMap };
  }

  const algLessons = isMathSubject
    ? lessons.filter((l) => !isGeometryCurriculumLesson(l))
    : lessons;
  const geoLessons = isMathSubject
    ? lessons.filter((l) => isGeometryCurriculumLesson(l))
    : [];

  if (isMathSubject && algLessons.length > 0 && geoLessons.length > 0) {
    const algSplit = splitBranchLessonsBySemester(algLessons, 'algebra', lessonSemesterMap);
    const geoSplit = splitBranchLessonsBySemester(geoLessons, 'geometry', lessonSemesterMap);

    const semester1: TermChapterGroup[] = [
      ...groupByChapterPreservingOrder(algSplit.sem1Lessons, 1, 'algebra'),
      ...groupByChapterPreservingOrder(geoSplit.sem1Lessons, 1, 'geometry'),
    ];
    const semester2: TermChapterGroup[] = [
      ...groupByChapterPreservingOrder(algSplit.sem2Lessons, 2, 'algebra'),
      ...groupByChapterPreservingOrder(geoSplit.sem2Lessons, 2, 'geometry'),
    ];

    // Year-End deduplicates any single-lesson shared item while showing ALL Algebra + Geometry chapters
    const yearEnd: TermChapterGroup[] = [
      ...groupByChapterPreservingOrder(algSplit.sem1Lessons, 1, 'algebra'),
      ...groupByChapterPreservingOrder(
        algSplit.sem2Lessons.filter((l) => !algSplit.sem1Lessons.some((x) => x.id === l.id)),
        2,
        'algebra'
      ),
      ...groupByChapterPreservingOrder(geoSplit.sem1Lessons, 1, 'geometry'),
      ...groupByChapterPreservingOrder(
        geoSplit.sem2Lessons.filter((l) => !geoSplit.sem1Lessons.some((x) => x.id === l.id)),
        2,
        'geometry'
      ),
    ];

    return { semester1, semester2, yearEnd, lessonSemesterMap };
  }

  // Non-math or single-branch fallback
  const split = splitBranchLessonsBySemester(
    lessons,
    isMathSubject ? (geoLessons.length > 0 ? 'geometry' : 'algebra') : undefined,
    lessonSemesterMap
  );
  const singleBranch = isMathSubject
    ? geoLessons.length > 0
      ? 'geometry'
      : 'algebra'
    : undefined;

  const semester1 = groupByChapterPreservingOrder(split.sem1Lessons, 1, singleBranch);
  const semester2 = groupByChapterPreservingOrder(split.sem2Lessons, 2, singleBranch);
  const yearEnd: TermChapterGroup[] = [
    ...semester1,
    ...groupByChapterPreservingOrder(
      split.sem2Lessons.filter((l) => !split.sem1Lessons.some((x) => x.id === l.id)),
      2,
      singleBranch
    ),
  ];

  return { semester1, semester2, yearEnd, lessonSemesterMap };
}



export type EducationLevelId = 'primary' | 'lower_secondary' | 'upper_secondary';

export type SubjectIconId =
  | 'calculator'
  | 'book-open'
  | 'zap'
  | 'flask'
  | 'microscope'
  | 'globe'
  | 'map'
  | 'landmark'
  | 'scale'
  | 'languages'
  | 'laptop'
  | 'home'
  | 'leaf'
  | 'users';

export interface SkillLevelConfig {
  id: EducationLevelId;
  label: string;
  englishLabel: string;
  grades: string[];
  defaultGrade: string;
  defaultScore: number;
  defaultDuration: number;
  description: string;
  accentGradient: string;
  badgeClass: string;
}

export interface SkillSubjectConfig {
  id: string;
  name: string;
  code: string;
  icon: SubjectIconId;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  levels: EducationLevelId[];
  defaultChapters: string[];
  description: string;
}

export interface ExamSkillPresetTemplate {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  examType: ExamType;
  totalScore: number;
  durationMinutes: number;
  fillBlankCount: number;
  mcqCount: number;
  essayCount: number;
  difficultyProfile: 'standard' | 'easy' | 'medium' | 'hard' | 'advanced';
  includePisa: boolean;
  pisaCount: number;
  accentClass: string;
}

export const SKILL_LEVELS: SkillLevelConfig[] = [
  {
    id: 'primary',
    label: 'បឋមសិក្សា',
    englishLabel: 'Grades 1–6',
    grades: ['ថ្នាក់ទី១', 'ថ្នាក់ទី២', 'ថ្នាក់ទី៣', 'ថ្នាក់ទី៤', 'ថ្នាក់ទី៥', 'ថ្នាក់ទី៦'],
    defaultGrade: 'ថ្នាក់ទី៥',
    defaultScore: 20,
    defaultDuration: 45,
    description: 'ភាសាងាយយល់ សមស្របនឹងវ័យសិស្សបឋមសិក្សា (លំហាត់រាប់ អាន សរសេរ និងអនុវត្តមូលដ្ឋាន)',
    accentGradient: 'from-emerald-500 to-teal-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    id: 'lower_secondary',
    label: 'អនុវិទ្យាល័យ',
    englishLabel: 'Grades 7–9',
    grades: ['ថ្នាក់ទី៧', 'ថ្នាក់ទី៨', 'ថ្នាក់ទី៩'],
    defaultGrade: 'ថ្នាក់ទី៩',
    defaultScore: 75,
    defaultDuration: 90,
    description: 'គ្របដណ្តប់មុខវិជ្ជាទូទៅ និងត្រៀមប្រឡងឌីប្លូម (រួមបញ្ចូលតេស្ត PISA ស្របតាម MoEYS)',
    accentGradient: 'from-sky-500 to-indigo-600',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
  },
  {
    id: 'upper_secondary',
    label: 'វិទ្យាល័យ',
    englishLabel: 'Grades 10–12',
    grades: ['ថ្នាក់ទី១០', 'ថ្នាក់ទី១១', 'ថ្នាក់ទី១២'],
    defaultGrade: 'ថ្នាក់ទី១២',
    defaultScore: 100,
    defaultDuration: 120,
    description: 'គាំទ្រទាំងថ្នាក់វិទ្យាសាស្ត្រ និងថ្នាក់វិទ្យាសាស្ត្រសង្គម ស្តង់ដាឆមាស និងបាក់ឌុប',
    accentGradient: 'from-indigo-600 to-purple-700',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  },
];

export const SKILL_SUBJECTS: SkillSubjectConfig[] = [
  {
    id: 'math',
    name: 'គណិតវិទ្យា',
    code: 'M',
    icon: 'calculator',
    colorClass: 'text-blue-600 dark:text-blue-400',
    bgClass: 'bg-blue-50 dark:bg-blue-950/50',
    borderClass: 'border-blue-200 dark:border-blue-800',
    levels: ['primary', 'lower_secondary', 'upper_secondary'],
    defaultChapters: ['ចំនួន និងប្រមាណវិធី', 'ពីជគណិត & សមីការ', 'ធរណីមាត្រ & ស្ថិតិ'],
    description: 'រូបមន្ត LaTeX ដំណោះស្រាយលម្អិតជាជំហាន និងតារាងពិន្ទុ',
  },
  {
    id: 'khmer',
    name: 'ភាសាខ្មែរ',
    code: 'K',
    icon: 'book-open',
    colorClass: 'text-rose-600 dark:text-rose-400',
    bgClass: 'bg-rose-50 dark:bg-rose-950/50',
    borderClass: 'border-rose-200 dark:border-rose-800',
    levels: ['primary', 'lower_secondary', 'upper_secondary'],
    defaultChapters: ['អំណានយល់ន័យ', 'វេយ្យាករណ៍ & វាក្យសព្ទ', 'តែងសេចក្តី / អក្សរសិល្ប៍'],
    description: 'សំណួរអត្ថបទ វេយ្យាករណ៍ អក្សរសិល្ប៍ និងតែងសេចក្តីមានគម្រោងពិន្ទុ',
  },
  {
    id: 'physics',
    name: 'រូបវិទ្យា',
    code: 'P',
    icon: 'zap',
    colorClass: 'text-amber-600 dark:text-amber-400',
    bgClass: 'bg-amber-50 dark:bg-amber-950/50',
    borderClass: 'border-amber-200 dark:border-amber-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['មេកានិច & កម្លាំង', 'កម្តៅ & ថាមពល', 'អគ្គិសនី & អុបទិច'],
    description: 'បំប្លែងខ្នាត SI រូបមន្តរូបវិទ្យា និងដំណោះស្រាយវិភាគបាតុភូត',
  },
  {
    id: 'chemistry',
    name: 'គីមីវិទ្យា',
    code: 'C',
    icon: 'flask',
    colorClass: 'text-cyan-600 dark:text-cyan-400',
    bgClass: 'bg-cyan-50 dark:bg-cyan-950/50',
    borderClass: 'border-cyan-200 dark:border-cyan-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['អាតូម & ម៉ូលេគុល', 'សមីការប្រតិកម្មគីមី', 'អាស៊ីត-បាស & គណនាម៉ូល'],
    description: 'ថ្លឹងសមីការគីមី ម៉ាសម៉ូល pH និងលំហាត់អនុវត្ត',
  },
  {
    id: 'biology',
    name: 'ជីវវិទ្យា',
    code: 'B',
    icon: 'microscope',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
    borderClass: 'border-emerald-200 dark:border-emerald-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['កោសិកា & រុក្ខជាតិ', 'សរីរាង្គ & សុខភាព', 'ពន្ធុវិទ្យា & បរិស្ថាន'],
    description: 'សំណួរចំណេះដឹង វិភាគប្រព័ន្ធជីវសាស្ត្រ និងបាតុភូតធម្មជាតិ',
  },
  {
    id: 'science_primary',
    name: 'វិទ្យាសាស្ត្រ',
    code: 'SC',
    icon: 'leaf',
    colorClass: 'text-green-600 dark:text-green-400',
    bgClass: 'bg-green-50 dark:bg-green-950/50',
    borderClass: 'border-green-200 dark:border-green-800',
    levels: ['primary'],
    defaultChapters: ['រាងកាយមនុស្ស & សុខភាព', 'រុក្ខជាតិ & សត្វ', 'ទឹក ខ្យល់ & ថាមពល'],
    description: 'វិញ្ញាសាវិទ្យាសាស្ត្រសាមញ្ញ សង្កេតបរិស្ថាន និងការអនុវត្តប្រចាំថ្ងៃ',
  },
  {
    id: 'social_primary',
    name: 'សិក្សាសង្គម',
    code: 'SS',
    icon: 'users',
    colorClass: 'text-orange-600 dark:text-orange-400',
    bgClass: 'bg-orange-50 dark:bg-orange-950/50',
    borderClass: 'border-orange-200 dark:border-orange-800',
    levels: ['primary'],
    defaultChapters: ['សុជីវធម៌ & គ្រួសារ', 'សហគមន៍ & ប្រវត្តិ', 'ភូមិសាស្ត្រកម្ពុជា'],
    description: 'សំណួរអប់រំសីលធម៌ ទំនៀមទម្លាប់ សហគមន៍ និងចំណេះដឹងទូទៅ',
  },
  {
    id: 'earth',
    name: 'ផែនដីវិទ្យា',
    code: 'E',
    icon: 'globe',
    colorClass: 'text-teal-600 dark:text-teal-400',
    bgClass: 'bg-teal-50 dark:bg-teal-950/50',
    borderClass: 'border-teal-200 dark:border-teal-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['ស្រទាប់ផែនដី & ថ្ម', 'វដ្តទឹក & បរិយាកាស', 'អាកាសធាតុ & ប្រព័ន្ធព្រះអាទិត្យ'],
    description: 'វិភាគបាតុភូតធម្មជាតិ ភូគព្ភសាស្ត្រ និងការប្រែប្រួលអាកាសធាតុ',
  },
  {
    id: 'geography',
    name: 'ភូមិវិទ្យា',
    code: 'G',
    icon: 'map',
    colorClass: 'text-sky-600 dark:text-sky-400',
    bgClass: 'bg-sky-50 dark:bg-sky-950/50',
    borderClass: 'border-sky-200 dark:border-sky-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['ភូមិសាស្ត្រកម្ពុជា', 'ប្រជាជន & សេដ្ឋកិច្ច', 'អាស៊ី & ពិភពលោក'],
    description: 'សំណួរផែនទី ធនធានធម្មជាតិ ប្រជាសាស្ត្រ និងសេដ្ឋកិច្ចតំបន់',
  },
  {
    id: 'history',
    name: 'ប្រវត្តិវិទ្យា',
    code: 'H',
    icon: 'landmark',
    colorClass: 'text-amber-700 dark:text-amber-400',
    bgClass: 'bg-amber-50/80 dark:bg-amber-950/40',
    borderClass: 'border-amber-200 dark:border-amber-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['ប្រវត្តិសាស្ត្រខ្មែរសម័យអង្គរ', 'សម័យកណ្តាល & អាណាព្យាបាល', 'ប្រវត្តិពិភពលោកទំនើប'],
    description: 'ព្រឹត្តិការណ៍ កាលបរិច្ឆេទ មូលហេតុ និងការវិភាគផលវិបាក',
  },
  {
    id: 'civics',
    name: 'សីលធម៌-ពលរដ្ឋ',
    code: 'CV',
    icon: 'scale',
    colorClass: 'text-violet-600 dark:text-violet-400',
    bgClass: 'bg-violet-50 dark:bg-violet-950/50',
    borderClass: 'border-violet-200 dark:border-violet-800',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['សិទ្ធិ & កាតព្វកិច្ច', 'ច្បាប់ & ប្រជាធិបតេយ្យ', 'តម្លៃសីលធម៌ក្នុងសង្គម'],
    description: 'ករណីសិក្សាសីលធម៌ ពលរដ្ឋល្អ និងរចនាសម្ព័ន្ធច្បាប់',
  },
  {
    id: 'english',
    name: 'ភាសាអង់គ្លេស',
    code: 'EN',
    icon: 'languages',
    colorClass: 'text-indigo-600 dark:text-indigo-400',
    bgClass: 'bg-indigo-50 dark:bg-indigo-950/50',
    borderClass: 'border-indigo-200 dark:border-indigo-800',
    levels: ['primary', 'lower_secondary', 'upper_secondary'],
    defaultChapters: ['Vocabulary & Grammar', 'Reading Comprehension', 'Writing & Sentences'],
    description: 'ពាក្យវេយ្យាករណ៍ អំណានយល់ន័យ និងការសរសេរប្រយោគ/កថាខណ្ឌ',
  },
  {
    id: 'ict',
    name: 'ព័ត៌មានវិទ្យា',
    code: 'IT',
    icon: 'laptop',
    colorClass: 'text-slate-700 dark:text-slate-300',
    bgClass: 'bg-slate-100 dark:bg-slate-800/70',
    borderClass: 'border-slate-300 dark:border-slate-700',
    levels: ['lower_secondary', 'upper_secondary'],
    defaultChapters: ['ផ្នែករឹង & ប្រព័ន្ធប្រតិបត្តិការ', 'ការិយាល័យអេឡិចត្រូនិក', 'ឡូជីខល & អ៊ិនធឺណិតសុវត្ថិភាព'],
    description: 'សំណួរកុំព្យូទ័រ កម្មវិធីការិយាល័យ បណ្តាញ និងសុវត្ថិភាពឌីជីថល',
  },
  {
    id: 'home_eco',
    name: 'គេហវិទ្យា',
    code: 'HE',
    icon: 'home',
    colorClass: 'text-pink-600 dark:text-pink-400',
    bgClass: 'bg-pink-50 dark:bg-pink-950/50',
    borderClass: 'border-pink-200 dark:border-pink-800',
    levels: ['lower_secondary'],
    defaultChapters: ['អាហារូបត្ថម្ភ & សុខភាព', 'ការគ្រប់គ្រងគ្រួសារ', 'សិប្បកម្ម & បរិស្ថានផ្ទះ'],
    description: 'ចំណេះដឹងអាហារ សុខភាព ការថែទាំ និងជំនាញជីវិតប្រចាំថ្ងៃ',
  },
];

export const EXAM_SKILL_TEMPLATES: ExamSkillPresetTemplate[] = [
  {
    id: 'monthly-quick',
    title: 'តេស្តរហ័ស / ប្រចាំខែ',
    subtitle: 'សមស្របសម្រាប់វាយតម្លៃមេរៀនខ្លីៗប្រចាំខែ ៤៥–៦០ នាទី',
    badge: 'ងាយប្រើ',
    examType: 'monthly',
    totalScore: 50,
    durationMinutes: 60,
    fillBlankCount: 3,
    mcqCount: 4,
    essayCount: 2,
    difficultyProfile: 'standard',
    includePisa: false,
    pisaCount: 0,
    accentClass: 'border-sky-300 bg-sky-50/70 dark:bg-sky-950/30',
  },
  {
    id: 'semester-standard',
    title: 'ប្រឡងឆមាសស្តង់ដា MoEYS',
    subtitle: 'រចនាសម្ព័ន្ធពេញលេញ មានបំពេញចន្លោះ ពហុជ្រើសរើស និងសរសេរ',
    badge: 'ពេញនិយម',
    examType: 'semester1',
    totalScore: 75,
    durationMinutes: 90,
    fillBlankCount: 2,
    mcqCount: 4,
    essayCount: 3,
    difficultyProfile: 'standard',
    includePisa: false,
    pisaCount: 0,
    accentClass: 'border-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30',
  },
  {
    id: 'national-prep',
    title: 'វិញ្ញាសាត្រៀមឌីប្លូម / បាក់ឌុប',
    subtitle: 'លំហាត់ស៊ីជម្រៅគ្របដណ្តប់គ្រប់កម្រិត Bloom (ងាយ-មធ្យម-លំបាក)',
    badge: 'កម្រិតខ្ពស់',
    examType: 'promotion',
    totalScore: 100,
    durationMinutes: 120,
    fillBlankCount: 0,
    mcqCount: 0,
    essayCount: 5,
    difficultyProfile: 'advanced',
    includePisa: false,
    pisaCount: 0,
    accentClass: 'border-purple-300 bg-purple-50/70 dark:bg-purple-950/30',
  },
  {
    id: 'pisa-integrated',
    title: 'វិញ្ញាសាបូកបញ្ចូលតេស្ត PISA',
    subtitle: 'បន្ថែមស្ថានភាពជីវភាពជាក់ស្តែង (EQID / MoEYS) សម្រាប់ថ្នាក់ទី៧–១១',
    badge: 'PISA',
    examType: 'semester2',
    totalScore: 75,
    durationMinutes: 90,
    fillBlankCount: 2,
    mcqCount: 3,
    essayCount: 3,
    difficultyProfile: 'medium',
    includePisa: true,
    pisaCount: 2,
    accentClass: 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30',
  },
];

export interface OfficialModelBlueprint {
  id:
    | 'primary-g4-math-homework'
    | 'ngs-g6-g7-placement'
    | 'ngs-skun-g7-sem2'
    | 'skun-g11-sci-nov-full'
    | 'skun-g12-social-dec'
    | 'skun-g12-social-sem1'
    | 'skun-g12-social-march'
    | 'skun-g12-social-sem2'
    | 'bacii-g12-social';
  title: string;
  schoolLabel: string;
  levelId: EducationLevelId;
  grade: string;
  track: ExamTrack;
  subjectId: string;
  subject: string;
  examType: ExamType;
  totalScore: number;
  durationMinutes: number;
  fillBlankCount: number;
  mcqCount: number;
  essayCount: number;
  includePisa: boolean;
  pisaCount: number;
  difficultyProfile: 'standard' | 'easy' | 'medium' | 'hard' | 'advanced';
  badge: string;
  pointsBreakdown: string;
  summary: string;
  recommendedTopics: string[];
  referencePdfUrl: string;
  referencePdfLabel: string;
  secondaryPdfUrl?: string;
  secondaryPdfLabel?: string;
  accentClass: string;
  headerNote?: string;
}

export const OFFICIAL_MODEL_BLUEPRINTS: OfficialModelBlueprint[] = [
  {
    id: 'primary-g4-math-homework',
    title: 'កិច្ចការផ្ទះ / វិញ្ញាសាគណិតវិទ្យា (ថ្នាក់ទី៤)',
    schoolLabel: 'បឋមសិក្សា (គម្រូស្កេន)',
    levelId: 'primary',
    grade: 'ថ្នាក់ទី៤',
    track: 'ទូទៅ',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'monthly',
    totalScore: 50,
    durationMinutes: 45,
    fillBlankCount: 0,
    mcqCount: 2,
    essayCount: 3,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'easy',
    badge: 'ថ្នាក់ទី៤ • 50pt',
    pointsBreakdown: 'I. គូសវង់ខ្នាតទម្ងន់ ១០ព. • II. ប្រមាណវិធី ១៥ព. • III. សង់រូបធរណីមាត្រ ១០ព. • IV. តារាងផលដក ១៥ព.',
    summary:
      'គំរូកិច្ចការផ្ទះ និងវិញ្ញាសាថ្នាក់ទី៤ មាន ៤ ផ្នែកងាយយល់៖ បម្លែងខ្នាត kg/g, បូកដកលេខតាមជួរឈរ, សង់រូបធរណីមាត្រ (ការេ ចតុកោណកែង ត្រីកោណ) និងបំពេញតារាងផលដកតាមជួរដេក/ជួរឈរ។',
    recommendedTopics: [
      'រង្វាស់ទម្ងន់ (បម្លែងខ្នាត kg និង g)',
      'ប្រមាណវិធីបូក និងដកចំនួនមាន ៤–៥ ខ្ទង់',
      'ធរណីមាត្រ៖ រូបការេ ចតុកោណកែង និងត្រីកោណ',
      'តារាងផលដកតាមជួរដេក និងជួរឈរ (ប្រមាណវិធី)',
    ],
    referencePdfUrl: '/assets/aistudio/Scan__4__16556d57.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (១ ទំព័រ)',
    accentClass: 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/25',
    headerNote: 'ទម្រង់កិច្ចការផ្ទះ/វិញ្ញាសាបឋមសិក្សា៖ ឈ្មោះ ថ្នាក់ទី៤ និងរង្វង់ពិន្ទុនៅជ្រុងខាងស្តាំ',
  },
  {
    id: 'ngs-g6-g7-placement',
    title: 'តេស្តសាកល្បង NGS (ថ្នាក់ទី៦ → ទី៧)',
    schoolLabel: 'វិទ្យាល័យព្រះយុគន្ធរ (NGS)',
    levelId: 'primary',
    grade: 'ថ្នាក់ទី៦',
    track: 'ទូទៅ',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'promotion',
    totalScore: 100,
    durationMinutes: 60,
    fillBlankCount: 0,
    mcqCount: 10,
    essayCount: 0,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'advanced',
    badge: 'NGS Placement',
    pointsBreakdown: 'ពហុជ្រើសរើស ២ ជួរឈរ (ក–ឃ ២×២) • គម្រូ ១០០ ពិន្ទុ',
    summary:
      'វិញ្ញាសាពហុជ្រើសរើសសុទ្ធ ប្លង់ ២ ជួរឈរ គ្របដណ្តប់ខ្ទង់លេខ ប្រភាគ ទសភាគ ត.ធ.ប ព.ត.ប សមីការងាយ បរិមាត្រ ផ្ទៃក្រឡា មាឌ និងចំណោទជីវភាព។',
    recommendedTopics: [
      'ខ្ទង់លេខ ប្រភាគ និងទសភាគ',
      'កត្តាបឋម ត.ធ.ប (GCD) និង ព.ត.ប (LCM)',
      'សមីការងាយៗ និងភាគរយ',
      'ធរណីមាត្រ (បរិមាត្រ ផ្ទៃក្រឡា មាឌ) និងចំណោទជីវភាព',
    ],
    referencePdfUrl: '/assets/aistudio/__________________________________________00279675.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (៧ ទំព័រ)',
    accentClass: 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/25',
  },
  {
    id: 'ngs-skun-g7-sem2',
    title: 'ប្រឡងឆមាសលើកទី២ NGS (ថ្នាក់ទី៧)',
    schoolLabel: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (NGS)',
    levelId: 'lower_secondary',
    grade: 'ថ្នាក់ទី៧',
    track: 'ទូទៅ',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'semester2',
    totalScore: 80,
    durationMinutes: 120,
    fillBlankCount: 0,
    mcqCount: 4,
    essayCount: 4,
    includePisa: true,
    pisaCount: 1,
    difficultyProfile: 'standard',
    badge: 'NGS Skun • 80pt',
    pointsBreakdown: 'I. MCQ ២០ព. • II. សរសេរ ៤០ព. (១០+១០+២០) • III. PISA ២០ព.',
    summary:
      'គំរូផ្លូវការ ៣ ផ្នែកមានខ្សែកាត់ & អក្សរសម្ងាត់៖ I. ពហុជ្រើសរើស ៤×៥ព. · II. សរសេរ ៣ លំហាត់ · III. ស្ថានភាពទិញទំនិញ PISA ២០ព.។',
    recommendedTopics: [
      'លំដាប់ប្រមាណវិធី ឬសការ៉េ និងឬសគូប',
      'ចំនួនគត់គូ ចំនួនគត់សេស និងការបង្គត់ចំនួន',
      'កន្សោមលេខមានវង់ក្រចក និងរ៉ាឌីកាល់ (A–D)',
      'ស្ថានភាព PISA៖ ប៉ាន់ស្មានតម្លៃ គណនាសរុប និងលុយអាប់',
    ],
    referencePdfUrl: '/assets/aistudio/____________________NGS________________6519946b.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (១ ទំព័រ)',
    accentClass: 'border-sky-300 bg-sky-50/70 dark:bg-sky-950/25',
    headerNote: 'ពិន្ទុប្រឡងស្មើ ៨០ ពិន្ទុ និងកិច្ចសកម្មភាពស្មើ ២០ ពិន្ទុ (សរុប ១០០ ពិន្ទុ)',
  },
  {
    id: 'skun-g12-social-sem1',
    title: 'ប្រឡងឆមាសទី១ (ទី១២ សង្គម)',
    schoolLabel: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    levelId: 'upper_secondary',
    grade: 'ថ្នាក់ទី១២',
    track: 'វិទ្យាសាស្ត្រសង្គម',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'semester1',
    totalScore: 75,
    durationMinutes: 90,
    fillBlankCount: 0,
    mcqCount: 0,
    essayCount: 5,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'standard',
    badge: 'ទី១២ សង្គម • 75pt',
    pointsBreakdown: '១. លីមីត ២០ព. • ២. ជាប់ ៧ព. • ៣. ដេរីវេ ៨ព. • ៤. អេលីប ១៥ព. • ៥. សិក្សាអនុគមន៍ ២៥ព.',
    summary:
      'គំរូប្រឡងឆមាសទី១ ផ្លូវការ ៥ លំហាត់សរសេរ សរុប ៧៥ ពិន្ទុ រយៈពេល ៩០ នាទី មានត្រាពិន្ទុ __/75 និងប្រអប់លេខសម្ងាត់។',
    recommendedTopics: [
      'លីមីតអនុគមន៍ (សនិទាន រ៉ាឌីកាល់ e^x ត្រីកោណមាត្រ)',
      'ភាពជាប់នៃអនុគមន៍បែកមែក (រកប៉ារ៉ាម៉ែត្រ a)',
      'ដេរីវេត្រង់ចំណុច x0',
      'សមីការស្តង់ដានៃអេលីប កំពូល កំណុំ និងសង់ក្រាប',
      'សិក្សាអថេរភាព អាស៊ីមតូត និងសង់ក្រាបអនុគមន៍សនិទាន',
    ],
    referencePdfUrl: '/assets/aistudio/___________________________9b19be2a.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (១ ទំព័រ)',
    accentClass: 'border-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/25',
  },
  {
    id: 'skun-g11-sci-nov-full',
    title: 'ប្រឡងប្រចាំខែវិច្ឆិកា ឈុតពេញ (ទី១១ វិទ្យាសាស្ត្រ)',
    schoolLabel: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    levelId: 'upper_secondary',
    grade: 'ថ្នាក់ទី១១',
    track: 'វិទ្យាសាស្ត្រ',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'monthly',
    totalScore: 125,
    durationMinutes: 150,
    fillBlankCount: 0,
    mcqCount: 3,
    essayCount: 7,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'standard',
    badge: 'ឈុតពេញ • 125pt',
    pointsBreakdown: 'I. MCQ ២៥ព. (៨+៧+១០) • II. សរសេរ ១០០ព. (៧+១០+២១+១០+១០+២១+២១)',
    summary:
      'ឈុតស្តង់ដា MoEYS ១៨ ទំព័រ៖ បំណែងចែកកម្មវិធី + តារាងគម្រោង ១១ ជួរឈរ + ប័ណ្ណសំណួរ (កំហុសញឹកញាប់ របៀបទី១-២ ការដាក់ពិន្ទុជាថ្នាក់) + វិញ្ញាសា ២ ទំព័រ។',
    recommendedTopics: [
      'ស្វ៊ីតចំនួនពិត (និយមន័យ ភាពកើន-ចុះ និងតួទី n)',
      'ស្វ៊ីតនព្វន្ត (តួទី n ផលបូក និងចំណោទជីវភាព)',
      'ស្វ៊ីតធរណីមាត្រ (តួទី n និងរកទីតាំងតួ)',
      'វ៉ិចទ័រក្នុងលំហ (វ៉ិចទ័រស្មើគ្នា និងផ្ទុយគ្នាលើគូប)',
    ],
    referencePdfUrl: '/assets/aistudio/_________a95cd080.pdf',
    referencePdfLabel: 'មើលឈុតពេញ (១៨ ទំព័រ)',
    secondaryPdfUrl: '/assets/aistudio/__________________________________________32997e3b.pdf',
    secondaryPdfLabel: 'វិញ្ញាសា (២ ទំព័រ)',
    accentClass: 'border-rose-300 bg-rose-50/70 dark:bg-rose-950/25',
  },
  {
    id: 'skun-g12-social-dec',
    title: 'ប្រឡងប្រចាំខែធ្នូ ទម្រង់ចម្រុះ (ទី១២ សង្គម)',
    schoolLabel: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    levelId: 'upper_secondary',
    grade: 'ថ្នាក់ទី១២',
    track: 'វិទ្យាសាស្ត្រសង្គម',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'monthly',
    totalScore: 75,
    durationMinutes: 90,
    fillBlankCount: 5,
    mcqCount: 3,
    essayCount: 2,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'standard',
    badge: 'ចម្រុះ ៣ ទម្រង់',
    pointsBreakdown: 'I. MCQ ១៥ព. (៣×៥) • II. បំពេញចន្លោះ ២៥ព. (៥×៥) • III. លីមីត ២០ព. • IV. ប៉ារ៉ាបូល ១៥ព.',
    summary:
      'គំរូប្រឡងប្រចាំខែដែលរួមបញ្ចូលគ្រប់ទម្រង់ទាំង ៣៖ ពហុជ្រើសរើស (□ ក–ឃ) បំពេញចន្លោះរូបមន្ត/ប៉ារ៉ាបូល និងសំណួរសរសេរ។',
    recommendedTopics: [
      'លីមីតអនុគមន៍ (សនិទាន រ៉ាឌីកាល់ e^x ត្រីកោណមាត្រ)',
      'រូបមន្តគុណលេខសំខាន់ៗ (a-b)^2, (x-b)^3, a^3-b^3',
      'សមីការស្តង់ដាប៉ារ៉ាបូល កំពូល កំណុំ បន្ទាត់ប្រាប់ទិស និងសង់ក្រាប',
    ],
    referencePdfUrl: '/assets/aistudio/_________1234567____________5aa9fa62.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (១ ទំព័រ)',
    accentClass: 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/25',
  },
  {
    id: 'skun-g12-social-march',
    title: 'ប្រឡងប្រចាំខែមីនា (ទី១២ សង្គម)',
    schoolLabel: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    levelId: 'upper_secondary',
    grade: 'ថ្នាក់ទី១២',
    track: 'វិទ្យាសាស្ត្រសង្គម',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'monthly',
    totalScore: 75,
    durationMinutes: 90,
    fillBlankCount: 0,
    mcqCount: 0,
    essayCount: 5,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'standard',
    badge: 'ខែមីនា • 75pt',
    pointsBreakdown: '១. លីមីត ២០ព. • ២. ព្រីមីទីវ ៧ព. • ៣. អាំងតេក្រាល ៨ព. • ៤. អេលីប ១៥ព. • ៥. អនុគមន៍ ២៥ព.',
    summary:
      'គំរូប្រឡងប្រចាំខែមីនា ៥ លំហាត់សរសេរ ៧៥ ពិន្ទុ៖ លីមីត ៤ កន្សោម ព្រីមីទីវមានលក្ខខណ្ឌដើម អាំងតេក្រាល អេលីប និងសិក្សាអនុគមន៍សនិទាន។',
    recommendedTopics: [
      'លីមីត (0/0 សនិទាន រ៉ាឌីកាល់ e^x ត្រីកោណមាត្រ)',
      'ព្រីមីទីវ F(x) មានលក្ខខណ្ឌ F(0) = 5',
      'អាំងតេក្រាលមិនកំណត់ (ពហុធា sin x និង e^x)',
      'សមីការអេលីប ផ្ចិត កំពូល កំណុំ និងសង់ក្រាប',
      'សិក្សាអថេរភាព អាស៊ីមតូត និងសង់ក្រាបអនុគមន៍សនិទាន',
    ],
    referencePdfUrl: '/assets/aistudio/__________________________________5616262d.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (១ ទំព័រ)',
    accentClass: 'border-cyan-300 bg-cyan-50/70 dark:bg-cyan-950/25',
  },
  {
    id: 'skun-g12-social-sem2',
    title: 'ប្រឡងឆមាសលើកទី២ (ទី១២ សង្គម)',
    schoolLabel: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    levelId: 'upper_secondary',
    grade: 'ថ្នាក់ទី១២',
    track: 'វិទ្យាសាស្ត្រសង្គម',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'semester2',
    totalScore: 75,
    durationMinutes: 90,
    fillBlankCount: 0,
    mcqCount: 0,
    essayCount: 5,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'advanced',
    badge: 'ឆមាស២ • អ៊ីពែបូល',
    pointsBreakdown: 'I. លីមីត ១២ព. • II. អាំងតេក្រាល ១២ព. • III. ប្រូបាប ១០ព. • IV. អ៊ីពែបូល ១១ព. • V. អនុគមន៍ ៣០ព.',
    summary:
      'គំរូប្រឡងឆមាសលើកទី២ ថ្នាក់ទី១២ សង្គម ៧៥ ពិន្ទុ រួមមានលីមីត អាំងតេក្រាលកំណត់ ប្រូបាប៊ីលីតេ អ៊ីពែបូល និងសិក្សាអនុគមន៍សនិទាន។',
    recommendedTopics: [
      'លីមីត (សនិទាន ត្រីកោណមាត្រ និង ln)',
      'អាំងតេក្រាលកំណត់ និងមិនកំណត់',
      'ប្រូបាប៊ីលីតេ (បន្សំ C(n,k))',
      'អ៊ីពែបូល (ទម្រង់ស្តង់ដា កំពូល កំណុំ អាស៊ីមតូត និងសង់ក្រាប)',
      'សិក្សាអថេរភាព អាស៊ីមតូតទ្រេត និងសង់ក្រាបអនុគមន៍សនិទាន',
    ],
    referencePdfUrl: '/assets/aistudio/________________________________4554c1da.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (១ ទំព័រ)',
    accentClass: 'border-fuchsia-300 bg-fuchsia-50/70 dark:bg-fuchsia-950/25',
  },
  {
    id: 'bacii-g12-social',
    title: 'វិញ្ញាសាបាក់ឌុប (ទី១២ សង្គម)',
    schoolLabel: 'ក្រសួងអប់រំ យុវជន និងកីឡា (២០១២–២០២៥)',
    levelId: 'upper_secondary',
    grade: 'ថ្នាក់ទី១២',
    track: 'វិទ្យាសាស្ត្រសង្គម',
    subjectId: 'math',
    subject: 'គណិតវិទ្យា',
    examType: 'promotion',
    totalScore: 75,
    durationMinutes: 150,
    fillBlankCount: 0,
    mcqCount: 0,
    essayCount: 5,
    includePisa: false,
    pisaCount: 0,
    difficultyProfile: 'advanced',
    badge: 'Bac II • 75pt',
    pointsBreakdown: 'I. លីមីត ១៥ព. • II. អាំងតេក្រាល/ODE ១០ព. • III. ប្រូបាប ១០ព. • IV. កោនិក ១០ព. • V. អនុគមន៍ ៣០ព.',
    summary:
      'គំរូប្រឡងសញ្ញាបត្រមធ្យមសិក្សាទុតិយភូមិ ថ្នាក់វិទ្យាសាស្ត្រសង្គម ៥ លំហាត់ និងអត្រាកំណែ «សម្រាយបញ្ជាក់» មានប្រអប់ដូចនេះ។',
    recommendedTopics: [
      'លីមីត (ពហុធា រ៉ាឌីកាល់ e^x និង ln)',
      'អាំងតេក្រាល ដេរីវេ ឬសមីការឌីផេរ៉ង់ស្យែលលំដាប់១',
      'ប្រូបាប៊ីលីតេ (បន្សំ C(n,k))',
      'កោនិក (ប៉ារ៉ាបូល ឬអេលីប)',
      'សិក្សាអថេរភាព តារាងសញ្ញា អាស៊ីមតូត និងសង់ក្រាបអនុគមន៍សនិទាន',
    ],
    referencePdfUrl: '/assets/aistudio/_________________________71629507.pdf',
    referencePdfLabel: 'មើល PDF គំរូ (៩៩ ទំព័រ)',
    accentClass: 'border-purple-300 bg-purple-50/70 dark:bg-purple-950/25',
  },
];


export const SKILL_DIFFICULTY_PROFILES: Record<
  'standard' | 'easy' | 'medium' | 'hard' | 'advanced',
  { label: string; easy: number; medium: number; hard: number; description: string }
> = {
  standard: {
    label: 'ស្តង់ដា MoEYS',
    easy: 30,
    medium: 50,
    hard: 20,
    description: 'តុល្យភាពល្អបំផុតសម្រាប់ថ្នាក់ទូទៅ',
  },
  easy: {
    label: 'កម្រិតងាយ (គ្រឹះ)',
    easy: 75,
    medium: 25,
    hard: 0,
    description: 'វាស់ស្ទង់ចំណេះដឹងមូលដ្ឋាន និងលើកទឹកចិត្តសិស្ស',
  },
  medium: {
    label: 'កម្រិតមធ្យម',
    easy: 20,
    medium: 65,
    hard: 15,
    description: 'ផ្តោតលើការយល់ដឹង និងការអនុវត្តផ្ទាល់',
  },
  hard: {
    label: 'កម្រិតលំបាក',
    easy: 10,
    medium: 30,
    hard: 60,
    description: 'ពង្រឹងការគិតវិភាគ និងដោះស្រាយបញ្ហាស្មុគស្មាញ',
  },
  advanced: {
    label: 'ស៊ីជម្រៅ / NGS & បាក់ឌុប',
    easy: 15,
    medium: 45,
    hard: 40,
    description: 'ត្រៀមប្រឡងថ្នាក់ជាតិ និងសិស្សពូកែ',
  },
};

export function getSubjectsForLevel(levelId: EducationLevelId): SkillSubjectConfig[] {
  return SKILL_SUBJECTS.filter((s) => s.levels.includes(levelId));
}

export function getLevelForGrade(grade: string): EducationLevelId {
  const found = SKILL_LEVELS.find((lvl) => lvl.grades.includes(grade));
  return found?.id || 'upper_secondary';
}

export function buildLocalSkillExamPackage(params: {
  grade: string;
  track: ExamTrack;
  subject: string;
  examType: ExamType;
  monthLabel: string;
  academicYear: string;
  schoolName: string;
  authorName: string;
  authorPhone: string;
  totalScore: number;
  durationMinutes: number;
  fillBlankCount?: number;
  mcqCount: number;
  essayCount: number;
  chapters: string[];
  includePisa: boolean;
  pisaCount: number;
  modelBlueprintId?: string;
}): ExamPackage {
  const {
    grade,
    track,
    subject,
    examType,
    monthLabel,
    academicYear,
    schoolName,
    authorName,
    authorPhone,
    totalScore,
    durationMinutes,
    fillBlankCount = 0,
    mcqCount,
    essayCount,
    chapters,
    includePisa,
    pisaCount,
    modelBlueprintId,
  } = params;

  const subjectMeta = SKILL_SUBJECTS.find((s) => s.name === subject) || SKILL_SUBJECTS[0];
  const activeChapters = chapters.length > 0 ? chapters : subjectMeta.defaultChapters;
  const totalItems = Math.max(1, fillBlankCount + mcqCount + essayCount);
  const examTitle =
    examType === 'monthly' ? `ប្រឡងប្រចាំខែ${monthLabel}` : EXAM_TYPE_LABELS[examType];

  const basePoint = Math.floor(totalScore / totalItems);
  const remPoint = totalScore - basePoint * totalItems;
  const baseDur = Math.floor(durationMinutes / totalItems);
  const remDur = durationMinutes - baseDur * totalItems;

  // Apply official MoEYS/NGS exact point & duration splits when a model blueprint is active
  let presetFillPoints: number[] | null = null;
  let presetFillDurations: number[] | null = null;
  let presetMcqPoints: number[] | null = null;
  let presetEssayPoints: number[] | null = null;
  let presetEssayDurations: number[] | null = null;
  let presetMcqDurations: number[] | null = null;

  if (modelBlueprintId === 'primary-g4-math-homework' && totalScore === 50 && mcqCount === 2 && essayCount === 3 && fillBlankCount === 0) {
    presetMcqPoints = [5, 5];
    presetMcqDurations = [5, 5];
    presetEssayPoints = [15, 10, 15];
    presetEssayDurations = [12, 10, 13];
  } else if (modelBlueprintId === 'ngs-skun-g7-sem2' && totalScore === 80 && mcqCount === 4 && essayCount === 4) {
    presetMcqPoints = [5, 5, 5, 5];
    presetMcqDurations = [6, 6, 6, 7];
    presetEssayPoints = [10, 10, 20, 20];
    presetEssayDurations = [15, 15, 35, 30];
  } else if (modelBlueprintId === 'skun-g11-sci-nov-full' && totalScore === 125 && mcqCount === 3 && essayCount === 7 && fillBlankCount === 0) {
    presetMcqPoints = [8, 7, 10];
    presetMcqDurations = [10, 8, 12];
    presetEssayPoints = [7, 10, 21, 10, 10, 21, 21];
    presetEssayDurations = [8, 12, 25, 12, 12, 25, 26];
  } else if (modelBlueprintId === 'skun-g12-social-dec' && totalScore === 75 && mcqCount === 3 && fillBlankCount === 5 && essayCount === 2) {
    presetMcqPoints = [5, 5, 5];
    presetMcqDurations = [6, 6, 6];
    presetFillPoints = [5, 5, 5, 5, 5];
    presetFillDurations = [5, 5, 5, 5, 5];
    presetEssayPoints = [20, 15];
    presetEssayDurations = [27, 20];
  } else if (
    (modelBlueprintId === 'skun-g12-social-sem1' || modelBlueprintId === 'skun-g12-social-march') &&
    totalScore === 75 &&
    essayCount === 5 &&
    mcqCount === 0 &&
    fillBlankCount === 0
  ) {
    presetEssayPoints = [20, 7, 8, 15, 25];
    presetEssayDurations = [22, 10, 10, 18, 30];
  } else if (modelBlueprintId === 'skun-g12-social-sem2' && totalScore === 75 && essayCount === 5 && mcqCount === 0 && fillBlankCount === 0) {
    presetEssayPoints = [12, 12, 10, 11, 30];
    presetEssayDurations = [15, 15, 12, 13, 35];
  } else if (modelBlueprintId === 'bacii-g12-social' && totalScore === 75 && essayCount === 5 && mcqCount === 0 && fillBlankCount === 0) {
    presetEssayPoints = [15, 10, 10, 10, 30];
    presetEssayDurations = [25, 20, 20, 25, 60];
  }

  const items: ExamQuestionItem[] = [];
  let runningIdx = 0;

  let sectionNum = 1;
  const fillSectionLabel =
    fillBlankCount > 0 ? `ផ្នែកទី${toKhmerDigits(sectionNum++)}៖ សំណួរបំពេញចន្លោះ` : '';
  const mcqSectionLabel =
    mcqCount > 0 ? `ផ្នែកទី${toKhmerDigits(sectionNum++)}៖ សំណួរពហុជ្រើសរើស` : '';
  const essaySectionLabel =
    essayCount > 0 ? `ផ្នែកទី${toKhmerDigits(sectionNum++)}៖ សំណួរសរសេរ` : '';
  const pisaSectionLabel = `ផ្នែកទី${toKhmerDigits(sectionNum)}៖ សំណួរតេស្ត PISA (ការអនុវត្តក្នុងជីវភាពជាក់ស្តែង)`;

  // Dedicated authentic Grade 4 Math fallback matching Scan__4__16556d57.pdf
  if (
    modelBlueprintId === 'primary-g4-math-homework' &&
    totalScore === 50 &&
    mcqCount === 2 &&
    essayCount === 3 &&
    fillBlankCount === 0
  ) {
    const now = Date.now();
    return {
      id: `exam-skill-${now}`,
      title: `${examTitle} — គណិតវិទ្យា ${grade}`,
      createdAt: new Date().toISOString().split('T')[0],
      metadata: {
        schoolName: schoolName || 'សាលាបឋមសិក្សា',
        provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា',
        examType,
        examTitle,
        monthLabel,
        academicYear,
        examSessionDate: 'ថ្ងៃទី ... ខែ ... ឆ្នាំ២០២៦',
        grade,
        track,
        subject: 'គណិតវិទ្យា',
        durationMinutes,
        totalScore,
        authorName: authorName || 'គ្រូបង្រៀន',
        authorPhone: authorPhone || '',
        lunarDate: 'ថ្ងៃ.......... ........កើត/រោច ខែ.......... ឆ្នាំ.......... ពុទ្ធសករាជ ២៥៦៩',
        solarDate: 'ថ្ងៃទី..... ខែ.......... ឆ្នាំ២០២៦',
        locationName: '.............',
      },
      instructions: [
        'សូមអានប្រធានសំណួរឱ្យបានច្បាស់ មុននឹងជ្រើសរើស ឬគណនាចម្លើយ ។',
        'ត្រូវបង្ហាញប្រមាណវិធី និងសង់រូបធរណីមាត្រដោយប្រើបន្ទាត់ឱ្យស្អាតមានរបៀប ។',
      ],
      items: [
        {
          id: `skill-g4-mcq-${now}-1`,
          code: 'M4-M-1',
          orderLabel: 'I.',
          sectionGroup: 'I. គូសវង់ជុំវិញអក្សរជាចម្លើយត្រឹមត្រូវ',
          domain: 'រង្វាស់ទម្ងន់',
          chapterLesson: 'បម្លែងខ្នាត kg ទៅ g',
          learningOutcome: 'បម្លែងខ្នាតគីឡូក្រាម (kg) ទៅក្រាម (g) បានត្រឹមត្រូវ',
          curriculumAlignment: 'standard',
          format: 'mcq',
          cognitiveLevel: 'ចងចាំ',
          difficulty: 'ងាយ',
          durationMinutes: 5,
          points: 5,
          source: 'អ្នកនិពន្ធ',
          prompt: 'ចូរគូសវង់ជុំវិញអក្សរជាចម្លើយត្រឹមត្រូវ៖ $5\\text{ kg}$ ស្មើនឹងប៉ុន្មាន?',
          mcqOptions: [
            { label: 'ក', text: '$2\\,000\\text{ g}$', isCorrect: false, analysis: 'សិស្សច្រឡំមេគុណបម្លែងខ្នាត។' },
            { label: 'ខ', text: '$5\\,000\\text{ g}$', isCorrect: true, analysis: 'ត្រឹមត្រូវ ព្រោះ $1\\text{ kg} = 1\\,000\\text{ g}$។' },
            { label: 'គ', text: '$2\\,500\\text{ g}$', isCorrect: false, analysis: 'សិស្សច្រឡំជាមួយ $2.5\\text{ kg}$។' },
          ],
          solutionSteps: ['ដោយ $1\\text{ kg} = 1\\,000\\text{ g}$ នោះ $5\\text{ kg} = 5 \\times 1\\,000\\text{ g} = 5\\,000\\text{ g}$ ។ (ពិន្ទុ 5)'],
          finalAnswer: 'ដូចនេះ៖ ចម្លើយត្រឹមត្រូវគឺ ខ. $5\\,000\\text{ g}$ ។',
          questionPurpose: 'វាស់ស្ទង់ការចងចាំទំនាក់ទំនង $1\\text{ kg} = 1\\,000\\text{ g}$',
          rubricTiers: [
            { scoreValue: 5, label: 'ពិន្ទុ ៥', criteria: 'ជ្រើសរើសចម្លើយ ខ បានត្រឹមត្រូវ។' },
            { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសខុស ឬមិនឆ្លើយ។' },
          ],
        },
        {
          id: `skill-g4-mcq-${now}-2`,
          code: 'M4-M-2',
          orderLabel: 'II.',
          sectionGroup: 'I. គូសវង់ជុំវិញអក្សរជាចម្លើយត្រឹមត្រូវ',
          domain: 'រង្វាស់ទម្ងន់',
          chapterLesson: 'បម្លែងខ្នាត g ទៅ kg និង g',
          learningOutcome: 'បម្លែងក្រាម (g) ទៅជាគីឡូក្រាម និងក្រាមបានត្រឹមត្រូវ',
          curriculumAlignment: 'standard',
          format: 'mcq',
          cognitiveLevel: 'យល់',
          difficulty: 'ងាយ',
          durationMinutes: 5,
          points: 5,
          source: 'អ្នកនិពន្ធ',
          prompt: 'ចូរគូសវង់ជុំវិញអក្សរជាចម្លើយត្រឹមត្រូវ៖ $2\\,500\\text{ g}$ ស្មើនឹងប៉ុន្មាន?',
          mcqOptions: [
            { label: 'ក', text: '$2\\text{ kg } 500\\text{ g}$', isCorrect: true, analysis: 'ត្រឹមត្រូវ ព្រោះ $2\\,500 = 2\\,000 + 500$។' },
            { label: 'ខ', text: '$3\\text{ kg } 100\\text{ g}$', isCorrect: false, analysis: 'សិស្សបំបែកខ្ទង់ពាន់ និងខ្ទង់រយខុស។' },
            { label: 'គ', text: '$4\\text{ kg}$', isCorrect: false, analysis: 'ខុសពីតម្លៃពិត។' },
          ],
          solutionSteps: ['គេបាន $2\\,500\\text{ g} = 2\\,000\\text{ g} + 500\\text{ g} = 2\\text{ kg } 500\\text{ g}$ ។ (ពិន្ទុ 5)'],
          finalAnswer: 'ដូចនេះ៖ ចម្លើយត្រឹមត្រូវគឺ ក. $2\\text{ kg } 500\\text{ g}$ ។',
          questionPurpose: 'វាស់ស្ទង់ការបំបែកខ្នាតក្រាមទៅជាគីឡូក្រាម និងក្រាម',
          rubricTiers: [
            { scoreValue: 5, label: 'ពិន្ទុ ៥', criteria: 'ជ្រើសរើសចម្លើយ ក បានត្រឹមត្រូវ។' },
            { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសខុស ឬមិនឆ្លើយ។' },
          ],
        },
        {
          id: `skill-g4-es-${now}-1`,
          code: 'M4-OP-1',
          orderLabel: 'III.',
          sectionGroup: 'II. ធ្វើប្រមាណវិធី',
          domain: 'ចំនួន និងប្រមាណវិធី',
          chapterLesson: 'ប្រមាណវិធីបូក និងដកចំនួនមាន ៤–៥ ខ្ទង់',
          learningOutcome: 'ធ្វើប្រមាណវិធីបូក និងដកតាមជួរឈរបានត្រឹមត្រូវ',
          curriculumAlignment: 'standard',
          format: 'essay',
          cognitiveLevel: 'អនុវត្ត',
          difficulty: 'ងាយ',
          durationMinutes: 12,
          points: 15,
          source: 'អ្នកនិពន្ធ',
          prompt: 'ចូរធ្វើប្រមាណវិធីបូក និងដកតាមជួរឈរខាងក្រោម៖',
          subItems: [
            { subLabel: 'A.', prompt: '$45\\,200 + 6\\,734$', points: 3, solutionSteps: ['$45\\,200 + 6\\,734 = 51\\,934$ ។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ $51\\,934$ ។' },
            { subLabel: 'B.', prompt: '$82\\,630 + 3\\,674$', points: 3, solutionSteps: ['$82\\,630 + 3\\,674 = 86\\,304$ ។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ $86\\,304$ ។' },
            { subLabel: 'C.', prompt: '$78\\,954 - 4\\,240$', points: 3, solutionSteps: ['$78\\,954 - 4\\,240 = 74\\,714$ ។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ $74\\,714$ ។' },
            { subLabel: 'D.', prompt: '$78\\,230 - 9\\,344$', points: 3, solutionSteps: ['$78\\,230 - 9\\,344 = 68\\,886$ ។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ $68\\,886$ ។' },
            { subLabel: 'E.', prompt: '$6\\,342 - 455$', points: 3, solutionSteps: ['$6\\,342 - 455 = 5\\,887$ ។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ $5\\,887$ ។' },
          ],
          solutionSteps: [
            'A. $45\\,200 + 6\\,734 = 51\\,934$ (ពិន្ទុ 3)',
            'B. $82\\,630 + 3\\,674 = 86\\,304$ (ពិន្ទុ 3)',
            'C. $78\\,954 - 4\\,240 = 74\\,714$ (ពិន្ទុ 3)',
            'D. $78\\,230 - 9\\,344 = 68\\,886$ (ពិន្ទុ 3)',
            'E. $6\\,342 - 455 = 5\\,887$ (ពិន្ទុ 3)',
          ],
          finalAnswer: 'ដូចនេះ៖ A=$51\\,934$, B=$86\\,304$, C=$74\\,714$, D=$68\\,886$, E=$5\\,887$ ។',
          questionPurpose: 'ពង្រឹងជំនាញរៀបខ្ទង់ និងធ្វើប្រមាណវិធីបូក-ដកមានត្រាទុក និងខ្ចី',
          rubricTiers: [
            { scoreValue: 15, label: 'ពិន្ទុ ១៥', criteria: 'ធ្វើត្រូវទាំង ៥ លំហាត់ (៣ ពិន្ទុ/លំហាត់)។' },
            { scoreValue: 9, label: 'ពិន្ទុ ៩', criteria: 'ធ្វើត្រូវ ៣ លំហាត់។' },
            { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ខុសទាំងអស់ ឬមិនបានធ្វើ។' },
          ],
        },
        {
          id: `skill-g4-es-${now}-2`,
          code: 'M4-GEO-1',
          orderLabel: 'IV.',
          sectionGroup: 'III. សង់រូបធរណីមាត្រ',
          domain: 'ធរណីមាត្រ',
          chapterLesson: 'រូបការេ ចតុកោណកែង និងត្រីកោណ',
          learningOutcome: 'សង់រូបការេ ចតុកោណកែង និងត្រីកោណបានត្រឹមត្រូវ',
          curriculumAlignment: 'standard',
          format: 'essay',
          cognitiveLevel: 'អនុវត្ត',
          difficulty: 'ងាយ',
          durationMinutes: 10,
          points: 10,
          source: 'អ្នកនិពន្ធ',
          prompt: 'ចូរសង់រូបធរណីមាត្រខាងក្រោមដោយប្រើបន្ទាត់ និងអេគែរឱ្យបានស្អាត៖',
          subItems: [
            { subLabel: 'ក.', prompt: 'រូបការេ (ជ្រុងទាំង ៤ ស្មើគ្នា និងមុំទាំង ៤ កែង)', points: 4, solutionSteps: ['សង់រូបការេដែលមានជ្រុងទាំង ៤ ស្មើគ្នា និងមុំទាំង ៤ ជាមុំកែង $90^\\circ$ ។ (ពិន្ទុ 4)'], finalAnswer: 'ដូចនេះ៖ បានរូបការេត្រឹមត្រូវ។' },
            { subLabel: 'ខ.', prompt: 'ចតុកោណកែង (ជ្រុងឈមស្មើគ្នា និងមុំទាំង ៤ កែង)', points: 3, solutionSteps: ['សង់ចតុកោណកែងដែលមានបណ្តោយវែងជាងទទឹង និងមុំទាំង ៤ កែង $90^\\circ$ ។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ បានចតុកោណកែងត្រឹមត្រូវ។' },
            { subLabel: 'គ.', prompt: 'ត្រីកោណ (មានជ្រុង ៣ និងមុំ ៣)', points: 3, solutionSteps: ['សង់ត្រីកោណបិទជិតមានជ្រុង ៣ ត្រង់ៗ ដោយប្រើបន្ទាត់។ (ពិន្ទុ 3)'], finalAnswer: 'ដូចនេះ៖ បានត្រីកោណត្រឹមត្រូវ។' },
          ],
          solutionSteps: [
            'ក. សង់រូបការេ ជ្រុង ៤ ស្មើគ្នា មុំកែង ៤ ។ (ពិន្ទុ 4)',
            'ខ. សង់ចតុកោណកែង ជ្រុងឈមស្មើគ្នា មុំកែង ៤ ។ (ពិន្ទុ 3)',
            'គ. សង់ត្រីកោណ មាន ៣ ជ្រុង និង ៣ មុំ ។ (ពិន្ទុ 3)',
          ],
          finalAnswer: 'ដូចនេះ៖ រូបធរណីមាត្រទាំង ៣ ត្រូវសង់ឱ្យស្អាតតាមលក្ខណៈនីមួយៗ ។',
          questionPurpose: 'វាស់ស្ទង់ការស្គាល់លក្ខណៈ និងជំនាញសង់រូបធរណីមាត្របឋម',
          rubricTiers: [
            { scoreValue: 10, label: 'ពិន្ទុ ១០', criteria: 'សង់រូបទាំង ៣ ត្រឹមត្រូវ និងស្អាត។' },
            { scoreValue: 6, label: 'ពិន្ទុ ៦', criteria: 'សង់បានត្រូវ ២ រូប។' },
            { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'សង់មិនត្រឹមត្រូវ ឬទុកចំហ។' },
          ],
        },
        {
          id: `skill-g4-es-${now}-3`,
          code: 'M4-OP-2',
          orderLabel: 'V.',
          sectionGroup: 'IV. បំពេញតារាងផលដក (ប្រមាណវិធី)',
          domain: 'ចំនួន និងប្រមាណវិធី',
          chapterLesson: 'គណនាផលដកតាមជួរដេក និងជួរឈរ',
          learningOutcome: 'ដោះស្រាយតារាងផលដកតាមជួរដេក និងជួរឈរបានត្រឹមត្រូវ',
          curriculumAlignment: 'standard',
          format: 'essay',
          cognitiveLevel: 'វិភាគ',
          difficulty: 'មធ្យម',
          durationMinutes: 13,
          points: 15,
          source: 'អ្នកនិពន្ធ',
          prompt: 'ចូរបំពេញតារាង (គណនាផលដកតាមជួរដេក និងជួរឈរ) រួចបង្ហាញប្រមាណវិធីខាងក្រោម៖',
          subItems: [
            {
              subLabel: 'ក.',
              prompt: 'តារាងផលដក៖ ជួរទី១ (`21 480`, `8 250`, `[...]`) និងជួរទី២ (`6 725`, `5 780`, `[...]`) រកផលដកជួរដេក ជួរឈរ និងក្រឡាចុងក្រោយ',
              points: 9,
              solutionSteps: [
                'ជួរដេកទី១៖ $21\\,480 - 8\\,250 = 13\\,230$ (ពិន្ទុ 2)',
                'ជួរដេកទី២៖ $6\\,725 - 5\\,780 = 945$ (ពិន្ទុ 2)',
                'ជួរឈរទី១៖ $21\\,480 - 6\\,725 = 14\\,755$ (ពិន្ទុ 2)',
                'ជួរឈរទី២៖ $8\\,250 - 5\\,780 = 2\\,470$ (ពិន្ទុ 1)',
                'ផ្ទៀងផ្ទាត់ក្រឡាចុងក្រោយ៖ $13\\,230 - 945 = 12\\,285$ និង $14\\,755 - 2\\,470 = 12\\,285$ (ពិន្ទុ 2)',
              ],
              finalAnswer: 'ដូចនេះ៖ ជួរដេក ($13\\,230$, $945$), ជួរឈរ ($14\\,755$, $2\\,470$), ចុងក្រោយ $12\\,285$ ។',
            },
            {
              subLabel: 'ខ.',
              prompt: 'តារាងផលដក៖ ជួរទី១ (`30 000`, `12 450`, `[...]`) និងជួរទី២ (`7 350`, `4 120`, `[...]`) គណនាផលដកតាមជួរដេក និងជួរឈរ',
              points: 6,
              solutionSteps: [
                'ជួរដេកទី១៖ $30\\,000 - 12\\,450 = 17\\,550$ (ពិន្ទុ 1)',
                'ជួរដេកទី២៖ $7\\,350 - 4\\,120 = 3\\,230$ (ពិន្ទុ 1)',
                'ជួរឈរទី១៖ $30\\,000 - 7\\,350 = 22\\,650$ (ពិន្ទុ 2)',
                'ជួរឈរទី២៖ $12\\,450 - 4\\,120 = 8\\,330$ (ពិន្ទុ 1)',
                'ក្រឡាចុងក្រោយ៖ $17\\,550 - 3\\,230 = 14\\,320$ និង $22\\,650 - 8\\,330 = 14\\,320$ (ពិន្ទុ 1)',
              ],
              finalAnswer: 'ដូចនេះ៖ ជួរដេក ($17\\,550$, $3\\,230$), ជួរឈរ ($22\\,650$, $8\\,330$), ចុងក្រោយ $14\\,320$ ។',
            },
          ],
          solutionSteps: [
            'ក. ជួរដេក: $13\\,230$ និង $945$ | ជួរឈរ: $14\\,755$ និង $2\\,470$ | ក្រឡាចុងក្រោយ: $12\\,285$ ។ (ពិន្ទុ 9)',
            'ខ. ជួរដេក: $17\\,550$ និង $3\\,230$ | ជួរឈរ: $22\\,650$ និង $8\\,330$ | ក្រឡាចុងក្រោយ: $14\\,320$ ។ (ពិន្ទុ 6)',
          ],
          finalAnswer: 'ដូចនេះ៖ ក្រឡាចុងក្រោយ ក = $12\\,285$ និង ខ = $14\\,320$ ។',
          questionPurpose: 'វាស់ស្ទង់ការគិតផ្ទៀងផ្ទាត់ប្រមាណវិធីដកទាំងជួរដេក និងជួរឈរ',
          rubricTiers: [
            { scoreValue: 15, label: 'ពិន្ទុ ១៥', criteria: 'បំពេញតារាងទាំងពីរ និងផ្ទៀងផ្ទាត់ប្រមាណវិធីត្រូវទាំងស្រុង។' },
            { scoreValue: 9, label: 'ពិន្ទុ ៩', criteria: 'ធ្វើត្រូវតារាង ក ពេញលេញ។' },
            { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ខុសទាំងអស់ ឬមិនបានធ្វើ។' },
          ],
        },
      ],
    };
  }

  for (let i = 0; i < fillBlankCount; i++) {
    const topic = activeChapters[i % activeChapters.length];
    const pts = presetFillPoints?.[i] ?? (basePoint + (runningIdx === totalItems - 1 ? remPoint : 0));
    const dur = presetFillDurations?.[i] ?? (baseDur + (runningIdx === totalItems - 1 ? remDur : 0));
    items.push({
      id: `skill-fb-${Date.now()}-${i + 1}`,
      code: `${subjectMeta.code}-FB-${i + 1}`,
      orderLabel: `${toKhmerDigits(i + 1)}.`,
      sectionGroup: fillSectionLabel,
      domain: topic,
      chapterLesson: topic,
      learningOutcome: `ចងចាំ និងបំពេញពាក្យគន្លឹះ ឬរូបមន្តសំខាន់នៃ «${topic}»`,
      curriculumAlignment: 'program',
      format: 'fill_blank',
      cognitiveLevel: 'ចងចាំ',
      difficulty: 'ងាយ',
      durationMinutes: Math.max(2, dur),
      points: Math.max(1, pts),
      source: 'អ្នកនិពន្ធ',
      prompt: `ចូរបំពេញចន្លោះឱ្យបានត្រឹមត្រូវ៖ នៅក្នុងមេរៀន «${topic}» (${grade}) គោលការណ៍ ឬរូបមន្តសំខាន់គឺ ........................................................ ។`,
      solutionSteps: [
        `ពិនិត្យនិយមន័យ ឬរូបមន្តគ្រឹះក្នុងមេរៀន «${topic}»។ (ពិន្ទុ ${Math.max(1, pts)})`,
      ],
      finalAnswer: `ចម្លើយបំពេញចន្លោះ៖ ខ្លឹមសារ/រូបមន្តគន្លឹះនៃ «${topic}» ។`,
      questionPurpose: `វាស់ស្ទង់ការចងចាំពាក្យបច្ចេកទេស និងរូបមន្តក្នុង «${topic}»`,
      rubricTiers: [
        { scoreValue: Math.max(1, pts), label: `ពិន្ទុពេញ (${Math.max(1, pts)})`, criteria: 'បំពេញពាក្យ ឬរូបមន្តបានត្រឹមត្រូវពេញលេញ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'បំពេញខុស ឬទុកចំហ។' },
      ],
    });
    runningIdx++;
  }

  for (let i = 0; i < mcqCount; i++) {
    const topic = activeChapters[(i + fillBlankCount) % activeChapters.length];
    const pts = presetMcqPoints?.[i] ?? (basePoint + (runningIdx === totalItems - 1 ? remPoint : 0));
    const dur = presetMcqDurations?.[i] ?? (baseDur + (runningIdx === totalItems - 1 ? remDur : 0));
    items.push({
      id: `skill-mcq-${Date.now()}-${i + 1}`,
      code: `${subjectMeta.code}-MCQ-${i + 1}`,
      orderLabel: `${toKhmerDigits(i + 1)}.`,
      sectionGroup: mcqSectionLabel,
      domain: topic,
      chapterLesson: topic,
      learningOutcome: `សម្គាល់ និងពន្យល់សញ្ញាណគ្រឹះនៃ «${topic}»`,
      curriculumAlignment: 'program',
      format: 'mcq',
      cognitiveLevel: i % 2 === 0 ? 'ចងចាំ' : 'យល់',
      difficulty: i === mcqCount - 1 ? 'មធ្យម' : 'ងាយ',
      durationMinutes: Math.max(3, dur),
      points: Math.max(1, pts),
      source: 'អ្នកនិពន្ធ',
      prompt: `តើចំណុចណាមួយដែលត្រឹមត្រូវបំផុតអំពី «${topic}» ក្នុងមុខវិជ្ជា${subject} (${grade})?`,
      mcqOptions: [
        { label: 'ក', text: `និយមន័យ និងគោលការណ៍ត្រឹមត្រូវនៃ ${topic}`, isCorrect: true, analysis: 'ជាចម្លើយត្រឹមត្រូវស្របតាមកម្មវិធីសិក្សា MoEYS។' },
        { label: 'ខ', text: `ការបកស្រាយមិនពេញលេញអំពី ${topic}`, isCorrect: false, analysis: 'ខ្វះលក្ខខណ្ឌសំខាន់នៃមេរៀន។' },
        { label: 'គ', text: `សម្មតិកម្មផ្ទុយពីគោលការណ៍គ្រឹះ`, isCorrect: false, analysis: 'ជាកំហុសយល់ច្រឡំញឹកញាប់របស់សិស្ស។' },
        { label: 'ឃ', text: `ចម្លើយទាំងអស់ខាងលើមិនត្រឹមត្រូវ`, isCorrect: false, analysis: 'ចម្លើយ ក ជាចម្លើយត្រឹមត្រូវរួចហើយ។' },
      ],
      solutionSteps: [
        `រំលឹកគោលការណ៍គ្រឹះ និងលក្ខណៈសំខាន់នៃ «${topic}»។ (ពិន្ទុ ${Math.max(1, pts)})`,
      ],
      finalAnswer: 'ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ ក ។',
      questionPurpose: `វាស់ស្ទង់ការយល់ដឹងមូលដ្ឋានលើ «${topic}»`,
      rubricTiers: [
        { scoreValue: Math.max(1, pts), label: `ពិន្ទុពេញ (${Math.max(1, pts)})`, criteria: 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសខុស ឬមិនឆ្លើយ។' },
      ],
    });
    runningIdx++;
  }

  const buildMathEssaySubItems = (
    topic: string,
    totalPts: number
  ): {
    prompt: string;
    subItems: NonNullable<ExamQuestionItem['subItems']>;
    solutionSteps: string[];
    finalAnswer: string;
  } | null => {
    const t = topic.toLowerCase();
    const p1 = Math.max(1, Math.floor(totalPts * 0.35));
    const p2 = Math.max(1, Math.floor(totalPts * 0.35));
    const p3 = Math.max(1, totalPts - p1 - p2);

    if (topic.includes('អាំងតេក្រាល') || t.includes('integral')) {
      return {
        prompt: 'គណនាអាំងតេក្រាលខាងក្រោម៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: '$I = \\int (3x^2 + 2x - 5)\\,dx$',
            points: p1,
            solutionSteps: [
              `តាមរូបមន្តព្រីមីទីវ៖ $I = 3\\cdot\\frac{x^3}{3} + 2\\cdot\\frac{x^2}{2} - 5x + C = x^3 + x^2 - 5x + C$ ។ (ពិន្ទុ ${p1})`,
            ],
            finalAnswer: 'ដូចនេះ៖ $I = x^3 + x^2 - 5x + C$, $C \\in \\mathbb{R}$ ។',
          },
          {
            subLabel: 'ខ.',
            prompt: '$J = \\int_{1}^{2} (2x + 3)\\,dx$',
            points: p2,
            solutionSteps: [
              `រកព្រីមីទីវ៖ $J = \\left[x^2 + 3x\\right]_{1}^{2} = (2^2 + 6) - (1^2 + 3) = 10 - 4 = 6$ ។ (ពិន្ទុ ${p2})`,
            ],
            finalAnswer: 'ដូចនេះ៖ $J = 6$ ។',
          },
          {
            subLabel: 'គ.',
            prompt: '$K = \\int_{0}^{1} \\frac{e^x}{1 + e^x}\\,dx$',
            points: p3,
            solutionSteps: [
              `ដោយ $(1+e^x)' = e^x$ គេបាន $K = \\int_{0}^{1} \\frac{(1+e^x)'}{1+e^x}\\,dx = \\left[\\ln(1+e^x)\\right]_{0}^{1}$ ។`,
              `ជំនួសគោល៖ $K = \\ln(1+e) - \\ln 2 = \\ln\\left(\\frac{1+e}{2}\\right)$ ។ (ពិន្ទុ ${p3})`,
            ],
            finalAnswer: 'ដូចនេះ៖ $K = \\ln\\left(\\frac{1+e}{2}\\right)$ ។',
          },
        ],
        solutionSteps: [
          `ក. $I = x^3 + x^2 - 5x + C$, $C \\in \\mathbb{R}$ ។ (ពិន្ទុ ${p1})`,
          `ខ. $J = \\left[x^2 + 3x\\right]_{1}^{2} = 10 - 4 = 6$ ។ (ពិន្ទុ ${p2})`,
          `គ. $K = \\left[\\ln(1+e^x)\\right]_{0}^{1} = \\ln\\left(\\frac{1+e}{2}\\right)$ ។ (ពិន្ទុ ${p3})`,
        ],
        finalAnswer: 'ដូចនេះ៖ $I = x^3+x^2-5x+C$, $J = 6$, $K = \\ln\\left(\\frac{1+e}{2}\\right)$ ។',
      };
    }

    if (topic.includes('ប៉ារ៉ាបូល') || t.includes('parabola')) {
      return {
        prompt: 'គេឱ្យប៉ារ៉ាបូល $(P)$ មានកំពូល $V(0, 0)$ និងកំណុំ $F(0, 2)$ ។',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'រកសមីការស្តង់ដារបស់ប៉ារ៉ាបូល $(P)$ និងតម្លៃប៉ារ៉ាម៉ែត្រ $p$ ។',
            points: p1,
            solutionSteps: [
              `ដោយកំពូល $V(0, 0)$ និងកំណុំ $F(0, 2)$ នៅលើអ័ក្ស $y'Oy$ ប៉ារ៉ាបូលមានទម្រង់ $x^2 = 4py$ ។`,
              `គេបាន $p = 2 \\Rightarrow x^2 = 8y$ ។ (ពិន្ទុ ${p1})`,
            ],
            finalAnswer: 'ដូចនេះ៖ សមីការស្តង់ដារបស់ប៉ារ៉ាបូលគឺ $x^2 = 8y$ ។',
          },
          {
            subLabel: 'ខ.',
            prompt: 'រកសមីការបន្ទាត់ប្រាប់ទិស និងសមីការអ័ក្សឆ្លុះរបស់ប៉ារ៉ាបូល $(P)$ ។',
            points: p2,
            solutionSteps: [
              `បន្ទាត់ប្រាប់ទិស៖ $y = k - p = 0 - 2 = -2$ ។`,
              `អ័ក្សឆ្លុះ៖ $x = h = 0$ (អ័ក្ស $y'Oy$) ។ (ពិន្ទុ ${p2})`,
            ],
            finalAnswer: 'ដូចនេះ៖ បន្ទាត់ប្រាប់ទិស $y = -2$ និងអ័ក្សឆ្លុះ $x = 0$ ។',
          },
          {
            subLabel: 'គ.',
            prompt: 'សង់ក្រាបនៃប៉ារ៉ាបូល $(P)$ ក្នុងតម្រុយអរតូណរម៉ាល់ $(O, \\vec{i}, \\vec{j})$ ។',
            points: p3,
            solutionSteps: [
              `កំណត់ចំណុចជំនួយ៖ ត្រង់ $x = \\pm 4 \\Rightarrow y = 2$ បាន $A(-4, 2)$ និង $B(4, 2)$ ។`,
              `គូសកំពូល $V(0,0)$, កំណុំ $F(0,2)$, បន្ទាត់ប្រាប់ទិស $y=-2$ និងខ្សែកោងប៉ារ៉ាបូលឱ្យស្អាត។ (ពិន្ទុ ${p3})`,
            ],
            finalAnswer: 'ដូចនេះ៖ បានក្រាបប៉ារ៉ាបូល $(P)$ ឆ្លងកាត់ $V(0,0), A(-4,2), B(4,2)$ ។',
          },
        ],
        solutionSteps: [
          `ក. $x^2 = 4py$ ដោយ $p = 2 \\Rightarrow x^2 = 8y$ ។ (ពិន្ទុ ${p1})`,
          `ខ. បន្ទាត់ប្រាប់ទិស $y = -2$, អ័ក្សឆ្លុះ $x = 0$ ។ (ពិន្ទុ ${p2})`,
          `គ. សង់ក្រាបឆ្លងកាត់ $V(0,0)$, $(-4,2)$, $(4,2)$ និងបន្ទាត់ $y=-2$ ។ (ពិន្ទុ ${p3})`,
        ],
        finalAnswer: 'ដូចនេះ៖ $x^2 = 8y$, បន្ទាត់ប្រាប់ទិស $y = -2$, អ័ក្សឆ្លុះ $x = 0$ ។',
      };
    }

    if (topic.includes('អេលីប') || t.includes('ellipse')) {
      return {
        prompt: 'គេឱ្យសមីការអេលីប $(E): 9x^2 + 25y^2 = 225$ ។',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'សរសេរសមីការអេលីប $(E)$ ជាទម្រង់ស្តង់ដា ។',
            points: p1,
            solutionSteps: [
              `ចែកអង្គទាំងពីរនឹង $225$៖ $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$ ។ (ពិន្ទុ ${p1})`,
            ],
            finalAnswer: 'ដូចនេះ៖ $(E): \\frac{x^2}{5^2} + \\frac{y^2}{3^2} = 1$ ។',
          },
          {
            subLabel: 'ខ.',
            prompt: 'រកកូអរដោនេផ្ចិត កំពូល និងកំណុំទាំងពីររបស់អេលីប $(E)$ ។',
            points: p2,
            solutionSteps: [
              `គេមាន $h=0, k=0, a=5, b=3$ និង $c = \\sqrt{a^2 - b^2} = \\sqrt{25 - 9} = 4$ ។`,
              `ផ្ចិត $I(0,0)$, កំពូល $V_1(-5,0), V_2(5,0)$, កំណុំ $F_1(-4,0), F_2(4,0)$ ។ (ពិន្ទុ ${p2})`,
            ],
            finalAnswer: 'ដូចនេះ៖ $I(0,0)$, $V(\\pm 5, 0)$, $F(\\pm 4, 0)$ ។',
          },
          {
            subLabel: 'គ.',
            prompt: 'សង់អេលីប $(E)$ ក្នុងតម្រុយអរតូណរម៉ាល់ $(O, \\vec{i}, \\vec{j})$ ។',
            points: p3,
            solutionSteps: [
              `ដៅចំណុចកំពូល $V(\\pm 5, 0)$, ចុងអ័ក្សតូច $B(0, \\pm 3)$ និងកំណុំ $F(\\pm 4, 0)$ រួចភ្ជាប់ជាខ្សែកោងរលោង។ (ពិន្ទុ ${p3})`,
            ],
            finalAnswer: 'ដូចនេះ៖ បានក្រាបអេលីប $(E)$ តាមកូអរដោនេដែលរកឃើញ ។',
          },
        ],
        solutionSteps: [
          `ក. $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$ ។ (ពិន្ទុ ${p1})`,
          `ខ. $I(0,0)$, $V(\\pm 5, 0)$, $F(\\pm 4, 0)$ ។ (ពិន្ទុ ${p2})`,
          `គ. សង់អេលីបតាមកំពូល និងអ័ក្សទាំងពីរ ។ (ពិន្ទុ ${p3})`,
        ],
        finalAnswer: 'ដូចនេះ៖ $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$, $V(\\pm 5, 0)$, $F(\\pm 4, 0)$ ។',
      };
    }

    if (topic.includes('អ៊ីពែបូល') || t.includes('hyperbola')) {
      return {
        prompt: 'គេឱ្យសមីការ $(H): 9y^2 = 225 + 25x^2$ ។',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'បង្ហាញថាសមីការនេះជាសមីការអ៊ីពែបូល រួចរកកំពូល និងកំណុំទាំងពីរ ។',
            points: p1,
            solutionSteps: [
              `ទាញបាន $9y^2 - 25x^2 = 225 \\Leftrightarrow \\frac{y^2}{25} - \\frac{x^2}{9} = 1$ ។`,
              `គេមាន $a=5, b=3, c=\\sqrt{25+9}=\\sqrt{34} \\Rightarrow V(0, \\pm 5)$, $F(0, \\pm\\sqrt{34})$ ។ (ពិន្ទុ ${p1})`,
            ],
            finalAnswer: 'ដូចនេះ៖ $\\frac{y^2}{25} - \\frac{x^2}{9} = 1$, $V(0,\\pm 5)$, $F(0,\\pm\\sqrt{34})$ ។',
          },
          {
            subLabel: 'ខ.',
            prompt: 'រកសមីការអាស៊ីមតូតទាំងពីររបស់អ៊ីពែបូល $(H)$ ។',
            points: p2,
            solutionSteps: [
              `អាស៊ីមតូតមានសមីការ $y = \\pm \\frac{a}{b}x = \\pm \\frac{5}{3}x$ ។ (ពិន្ទុ ${p2})`,
            ],
            finalAnswer: 'ដូចនេះ៖ អាស៊ីមតូតទាំងពីរគឺ $y = \\frac{5}{3}x$ និង $y = -\\frac{5}{3}x$ ។',
          },
          {
            subLabel: 'គ.',
            prompt: 'សង់អ៊ីពែបូល $(H)$ និងអាស៊ីមតូតក្នុងតម្រុយអរតូណរម៉ាល់ $(O, \\vec{i}, \\vec{j})$ ។',
            points: p3,
            solutionSteps: [
              `គូសប្រអប់ជំនួយកំណត់ដោយ $x = \\pm 3, y = \\pm 5$, គូសបន្ទាត់អាស៊ីមតូត $y = \\pm \\frac{5}{3}x$ និងសង់មែកអ៊ីពែបូលទាំងពីរ។ (ពិន្ទុ ${p3})`,
            ],
            finalAnswer: 'ដូចនេះ៖ បានក្រាបអ៊ីពែបូល $(H)$ និងអាស៊ីមតូតទាំងពីរ ។',
          },
        ],
        solutionSteps: [
          `ក. $\\frac{y^2}{25} - \\frac{x^2}{9} = 1$, $V(0, \\pm 5)$, $F(0, \\pm\\sqrt{34})$ ។ (ពិន្ទុ ${p1})`,
          `ខ. $y = \\pm \\frac{5}{3}x$ ។ (ពិន្ទុ ${p2})`,
          `គ. សង់មែកអ៊ីពែបូលទាំងពីរតាមអាស៊ីមតូត ។ (ពិន្ទុ ${p3})`,
        ],
        finalAnswer: 'ដូចនេះ៖ $\\frac{y^2}{25} - \\frac{x^2}{9} = 1$, អាស៊ីមតូត $y = \\pm\\frac{5}{3}x$ ។',
      };
    }

    return null;
  };

  const romanLabels = ['I.', 'II.', 'III.', 'IV.', 'V.', 'VI.', 'VII.', 'VIII.'];
  for (let i = 0; i < essayCount; i++) {
    const topic = activeChapters[(i + fillBlankCount + mcqCount) % activeChapters.length];
    const isPisaItem = includePisa && i >= Math.max(0, essayCount - Math.max(1, pisaCount));
    const pts = presetEssayPoints?.[i] ?? (basePoint + (runningIdx === totalItems - 1 ? remPoint : 0));
    const dur = presetEssayDurations?.[i] ?? (baseDur + (runningIdx === totalItems - 1 ? remDur : 0));
    const mathSubSpec = !isPisaItem && subject.includes('គណិត') ? buildMathEssaySubItems(topic, Math.max(3, pts)) : null;
    items.push({
      id: `skill-essay-${Date.now()}-${i + 1}`,
      code: isPisaItem ? `PISA-${subjectMeta.code}-${i + 1}` : `${subjectMeta.code}-ES-${i + 1}`,
      orderLabel: romanLabels[i] || `${i + 1}.`,
      sectionGroup: isPisaItem
        ? pisaSectionLabel
        : fillBlankCount > 0 || mcqCount > 0
        ? essaySectionLabel
        : 'វិញ្ញាសាសរសេរ',
      domain: topic,
      chapterLesson: topic,
      learningOutcome: isPisaItem
        ? `អនុវត្តចំណេះដឹង «${topic}» ដោះស្រាយបញ្ហាជីវិតពិត`
        : `វិភាគ និងដោះស្រាយលំហាត់ទាក់ទងនឹង «${topic}»`,
      curriculumAlignment: 'program',
      format: 'essay',
      cognitiveLevel: isPisaItem ? 'វិភាគ' : i === essayCount - 1 ? 'វាយតម្លៃ' : 'អនុវត្ត',
      difficulty: isPisaItem || i === essayCount - 1 ? 'លំបាក' : 'មធ្យម',
      durationMinutes: Math.max(5, dur),
      points: Math.max(1, pts),
      source: 'អ្នកនិពន្ធ',
      contextPassage: isPisaItem
        ? `ស្ថានភាពជាក់ស្តែង៖ នៅក្នុងសហគមន៍សិស្ស មានបញ្ហាជាក់ស្តែងទាក់ទងនឹង «${topic}» ដែលត្រូវការការវិភាគ និងដំណោះស្រាយត្រឹមត្រូវ។`
        : undefined,
      prompt: mathSubSpec
        ? mathSubSpec.prompt
        : `ចូរបកស្រាយ វិភាគ និងបង្ហាញដំណោះស្រាយលម្អិតអំពី «${topic}» ដោយលើកឧទាហរណ៍ជាក់ស្តែងឱ្យបានសមស្របតាមកម្រិត ${grade}។`,
      subItems: mathSubSpec ? mathSubSpec.subItems : undefined,
      solutionSteps: mathSubSpec
        ? mathSubSpec.solutionSteps
        : [
            `ជំហានទី១៖ បង្ហាញទិន្នន័យ ឬនិយមន័យគន្លឹះនៃ «${topic}»។ (ពិន្ទុ ${Math.max(1, Math.floor(pts * 0.3))})`,
            `ជំហានទី២៖ ពន្យល់ អនុវត្តគោលការណ៍ ឬដំណោះស្រាយសំខាន់ៗ។ (ពិន្ទុ ${Math.max(1, Math.floor(pts * 0.5))})`,
            `ជំហានទី៣៖ សន្និដ្ឋាន និងបញ្ជាក់ឧទាហរណ៍ជាក់ស្តែងឱ្យបានច្បាស់លាស់។ (ពិន្ទុ ${Math.max(1, pts - Math.floor(pts * 0.3) - Math.floor(pts * 0.5))})`,
          ],
      finalAnswer: mathSubSpec
        ? mathSubSpec.finalAnswer
        : `ដូចនេះ ដំណោះស្រាយត្រឹមត្រូវឆ្លើយតបនឹងខ្លឹមសារ «${topic}» ។`,
      questionPurpose: `វាស់ស្ទង់សមត្ថភាពអនុវត្ត និងការវិភាគលើ «${topic}»`,
      rubricTiers: [
        { scoreValue: Math.max(1, pts), label: `ពិន្ទុពេញ (${Math.max(1, pts)})`, criteria: 'បង្ហាញគ្រប់ជំហាន និងសន្និដ្ឋានត្រឹមត្រូវពេញលេញ។' },
        { scoreValue: Math.max(1, Math.round(pts * 0.5)), label: `ពិន្ទុមធ្យម (${Math.max(1, Math.round(pts * 0.5))})`, criteria: 'បង្ហាញគំនិតសំខាន់បានពាក់កណ្តាល។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយមិនត្រឹមត្រូវ ឬរំលង។' },
      ],
      isPisa: isPisaItem,
      pisaContext: isPisaItem ? 'សង្គម (Societal)' : undefined,
      pisaCompetency: isPisaItem ? 'អនុវត្ត និងបកស្រាយទិន្នន័យក្នុងជីវភាពជាក់ស្តែង' : undefined,
      pisaLevel: isPisaItem ? 'កម្រិត ៣ (មធ្យម)' : undefined,
    });
    runningIdx++;
  }

  return {
    id: `exam-skill-${Date.now()}`,
    title: `${examTitle} — ${subject} ${grade}${track !== 'ទូទៅ' ? ` (${track})` : ''}`,
    createdAt: new Date().toISOString().split('T')[0],
    metadata: {
      schoolName: schoolName || 'សាលារៀន',
      provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា',
      examType,
      examTitle,
      monthLabel,
      academicYear,
      examSessionDate: 'ថ្ងៃទី ... ខែ ... ឆ្នាំ២០២៦',
      grade,
      track,
      subject,
      durationMinutes,
      totalScore,
      authorName: authorName || 'គ្រូបង្រៀន',
      authorPhone: authorPhone || '',
      lunarDate: 'ថ្ងៃ.......... ........កើត/រោច ខែ.......... ឆ្នាំ.......... ពុទ្ធសករាជ ២៥៦៩',
      solarDate: 'ថ្ងៃទី..... ខែ.......... ឆ្នាំ២០២៦',
      locationName: schoolName?.includes('ស្គន់') ? 'ស្គន់' : '.............',
    },
    instructions: [
      'បេក្ខជនមិនត្រូវធ្វើសញ្ញាសម្គាល់អ្វីមួយនៅលើសន្លឹកប្រឡងឡើយ ។',
      'សូមអានប្រធានសំណួរឱ្យបានច្បាស់ និងសរសេរចម្លើយឱ្យមានរបៀបរៀបរយ ។',
    ],
    items,
  };
}

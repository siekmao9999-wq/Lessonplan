export interface SubjectItem {
  id: string;
  name: string;
  category: 'primary' | 'lower_secondary' | 'upper_secondary';
  grades: string[];
}

export const MOEYS_SCHOOL_PRESETS = [
  'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)',
  'វិទ្យាល័យព្រះស៊ីសុវត្ថិ សាលារៀនជំនាន់ថ្មី (NGS)',
  'វិទ្យាល័យ ព្រែកលៀប (ជំនាន់ថ្មី NGS)',
  'វិទ្យាល័យ ហ៊ុន សែន កំពង់ចាម',
  'វិទ្យាល័យ បាក់ទូក',
  'វិទ្យាល័យ ជា ស៊ីម សាមគ្គី',
  'សាលាបឋមសិក្សា ស្គន់',
  'សាលាបឋមសិក្សា អនុវត្តរាជធានី',
  'អនុវិទ្យាល័យ ស្គន់',
];

export const EDUCATION_LEVELS = [
  { id: 'all', label: 'ទាំងអស់ (គ្រប់កម្រិត)' },
  { id: 'skun_ngs', label: '⭐ វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)' },
  { id: 'primary', label: '🎒 បឋមសិក្សា (ថ្នាក់ទី១ ដល់ ទី៦)' },
  { id: 'lower_secondary', label: '📚 អនុវិទ្យាល័យ (ថ្នាក់ទី៧ ដល់ ទី៩)' },
  { id: 'upper_secondary', label: '🎓 វិទ្យាល័យ (ថ្នាក់ទី១០ ដល់ ទី១២)' },
] as const;

export const PRIMARY_GRADES = [
  'ថ្នាក់ទី១',
  'ថ្នាក់ទី២',
  'ថ្នាក់ទី៣',
  'ថ្នាក់ទី៤',
  'ថ្នាក់ទី៥',
  'ថ្នាក់ទី៦',
];

export const LOWER_SECONDARY_GRADES = [
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
];

export const UPPER_SECONDARY_GRADES = [
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
  'ថ្នាក់ទី១២',
];

export const ALL_GRADES = [
  ...PRIMARY_GRADES,
  ...LOWER_SECONDARY_GRADES,
  ...UPPER_SECONDARY_GRADES,
];

// Grade specific subjects based on official MoEYS curriculum (Clean Specializations without parentheses)
export const SUBJECTS_BY_GRADE: Record<string, string[]> = {
  // --- Primary ---
  'ថ្នាក់ទី១': [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ និងសិក្សាសង្គម',
    'អប់រំសុខភាព និងកាយវិការ',
    'សិល្បៈ',
  ],
  'ថ្នាក់ទី២': [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ និងសិក្សាសង្គម',
    'អប់រំសុខភាព និងកាយវិការ',
    'សិល្បៈ',
  ],
  'ថ្នាក់ទី៣': [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ',
    'សិក្សាសង្គម',
    'ភាសាអង់គ្លេស',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី៤': [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ',
    'សិក្សាសង្គម',
    'ភាសាអង់គ្លេស',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី៥': [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ',
    'សិក្សាសង្គម',
    'ភាសាអង់គ្លេស',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី៦': [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ',
    'សិក្សាសង្គម',
    'ភាសាអង់គ្លេស',
    'អប់រំកាយ និងកីឡា',
  ],

  // --- Lower Secondary ---
  'ថ្នាក់ទី៧': [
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
    'គេហវិទ្យា',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី៨': [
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
    'គេហវិទ្យា',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី៩': [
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
    'គេហវិទ្យា',
    'អប់រំកាយ និងកីឡា',
  ],

  // --- Upper Secondary ---
  'ថ្នាក់ទី១០': [
    'រូបវិទ្យា',
    'គីមីវិទ្យា',
    'ជីវវិទ្យា',
    'គណិតវិទ្យា',
    'ភាសាខ្មែរ',
    'ផែនដី និងបរិស្ថានវិទ្យា',
    'ប្រវត្តិវិទ្យា',
    'ភូមិវិទ្យា',
    'សីលធម៌-ពលរដ្ឋវិទ្យា',
    'ភាសាអង់គ្លេស',
    'ព័ត៌មានវិទ្យា',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី១១': [
    'គណិតវិទ្យា (វិទ្យាសាស្ត្រ)',
    'គណិតវិទ្យា (សង្គម)',
    'គណិតវិទ្យា',
    'រូបវិទ្យា',
    'គីមីវិទ្យា',
    'ជីវវិទ្យា',
    'ភាសាខ្មែរ',
    'ផែនដី និងបរិស្ថានវិទ្យា',
    'ប្រវត្តិវិទ្យា',
    'ភូមិវិទ្យា',
    'សីលធម៌-ពលរដ្ឋវិទ្យា',
    'សេដ្ឋកិច្ចវិទ្យា',
    'ភាសាអង់គ្លេស',
    'ព័ត៌មានវិទ្យា',
    'អប់រំកាយ និងកីឡា',
  ],
  'ថ្នាក់ទី១២': [
    'គណិតវិទ្យា (វិទ្យាសាស្ត្រ)',
    'គណិតវិទ្យា (សង្គម)',
    'គណិតវិទ្យា',
    'រូបវិទ្យា',
    'គីមីវិទ្យា',
    'ជីវវិទ្យា',
    'ភាសាខ្មែរ',
    'ផែនដី និងបរិស្ថានវិទ្យា',
    'ប្រវត្តិវិទ្យា',
    'ភូមិវិទ្យា',
    'សីលធម៌-ពលរដ្ឋវិទ្យា',
    'សេដ្ឋកិច្ចវិទ្យា',
    'ភាសាអង់គ្លេស',
    'ព័ត៌មានវិទ្យា',
    'អប់រំកាយ និងកីឡា',
  ],
};

export function getSubjectsForGrade(grade: string): string[] {
  let list: string[];
  if (SUBJECTS_BY_GRADE[grade]) {
    list = SUBJECTS_BY_GRADE[grade];
  } else if (PRIMARY_GRADES.includes(grade)) {
    list = SUBJECTS_BY_GRADE['ថ្នាក់ទី៤'];
  } else if (LOWER_SECONDARY_GRADES.includes(grade)) {
    list = SUBJECTS_BY_GRADE['ថ្នាក់ទី៨'];
  } else {
    list = SUBJECTS_BY_GRADE['ថ្នាក់ទី១១'];
  }
  // Sanitize to clean subject names, but keep track specializations (វិទ្យាសាស្ត្រ & សង្គម)
  return list.map((s) => {
    if (s.includes('វិទ្យាសាស្ត្រ') || s.includes('សង្គម')) {
      return s.trim();
    }
    return s.replace(/\s*\(.*?\)/g, '').trim();
  });
}

import { CurriculumLesson, LessonReferenceFile } from './curriculum-types';
export type { CurriculumLesson, LessonReferenceFile };

import { ALL_CURRICULUM_LESSONS } from './curriculum-lessons';
import { SECONDARY_CURRICULUM_LESSONS } from './curriculum-secondary';
import { PRIMARY_CURRICULUM_LESSONS } from './curriculum-primary';
import { LOWER_SEC_CURRICULUM_LESSONS } from './curriculum-lower-sec';
import { UPPER_SEC_CURRICULUM_LESSONS } from './curriculum-upper-sec';
import { COMPREHENSIVE_SUBJECTS_CURRICULUM } from './curriculum-all-subjects';
import { MATH_ALL_GRADES_CURRICULUM } from './curriculum-math-all-grades';

function mergeCurriculumDatasets(
  ...sources: Record<string, CurriculumLesson[]>[]
): Record<string, CurriculumLesson[]> {
  const result: Record<string, CurriculumLesson[]> = {};
  for (const source of sources) {
    for (const [key, lessons] of Object.entries(source)) {
      if (!result[key]) {
        result[key] = [...lessons];
      } else {
        const existingMap = new Map<string, CurriculumLesson>(
          result[key].map((l) => [l.lessonTitle.trim().toLowerCase(), l])
        );
        const existingIds = new Map<string, CurriculumLesson>(
          result[key].map((l) => [l.id, l])
        );
        for (const les of lessons) {
          const titleKey = les.lessonTitle.trim().toLowerCase();
          const existing = existingMap.get(titleKey) || existingIds.get(les.id);
          if (!existing) {
            result[key].push(les);
            existingMap.set(titleKey, les);
            existingIds.set(les.id, les);
          } else {
            if (!existing.subTopicsList && les.subTopicsList) {
              existing.subTopicsList = les.subTopicsList;
            }
            if (!existing.referenceFile && les.referenceFile) {
              existing.referenceFile = les.referenceFile;
            }
            if (!existing.objectives && les.objectives) {
              existing.objectives = les.objectives;
            }
            if ((!existing.keyConcepts || existing.keyConcepts.length === 0) && les.keyConcepts) {
              existing.keyConcepts = les.keyConcepts;
            }
          }
        }
      }
    }
  }
  return result;
}

const BASE_MANUAL_LESSONS: Record<string, CurriculumLesson[]> = {
  // =================== រូបវិទ្យា (PHYSICS) ===================
  'ថ្នាក់ទី១០_រូបវិទ្យា': [
    {
      id: 'phy-10-1',
      chapter: 'ជំពូកទី៣៖ ទែម៉ូឌីណាមិច',
      lessonTitle: 'មេរៀនទី១៖ សីតុណ្ហភាព និងកម្តៅ',
      subTopic: 'សីតុណ្ហភាព និងការបំប្លែងខ្នាតសីតុណ្ហភាព (Celsius, Fahrenheit, Kelvin)',
      keyConcepts: ['និយមន័យសីតុណ្ហភាព', 'ទែរម៉ូម៉ែត្រ', 'រូបមន្ត T(K) = t(°C) + 273.15', 'រូបមន្ត t(°F) = 1.8*t(°C) + 32'],
      suggestedMaterials: ['ទែរម៉ូម៉ែត្របារ៉ត/ឌីជីថល', 'កែវទឹកក្តៅ និងទឹកកក', 'ផ្ទាំងរូបមន្តបំប្លែងខ្នាត'],
    },
    {
      id: 'phy-10-2',
      chapter: 'ជំពូកទី៣៖ ទែម៉ូឌីណាមិច',
      lessonTitle: 'មេរៀនទី២៖ បរិមាណកម្តៅ និងសមត្ថភាពកម្តៅម៉ាស',
      subTopic: 'ការគណនាបរិមាណកម្តៅ Q = mcΔT និងលំនឹងកម្តៅ',
      keyConcepts: ['បរិមាណកម្តៅ Q', 'សមត្ថភាពកម្តៅម៉ាស c', 'សមីការលំនឹងកម្តៅ Qស្រូប = Qបញ្ចេញ'],
      suggestedMaterials: ['កាឡូរីម៉ែត្រ', 'ឧបករណ៍កម្តៅអគ្គិសនី', 'ជញ្ជីងថ្លឹងម៉ាស'],
    },
    {
      id: 'phy-10-3',
      chapter: 'ជំពូកទី១៖ ចលនាត្រង់',
      lessonTitle: 'មេរៀនទី១៖ ចលនាត្រង់ស្មើ (Uniform Linear Motion)',
      subTopic: 'ល្បឿនមធ្យម ល្បឿនខណៈ និងសមីការចលនា x = vt + x0',
      keyConcepts: ['បម្លាស់ទី', 'ល្បឿន v = d/t', 'ក្រាហ្វល្បឿន-ពេល'],
      suggestedMaterials: ['រង្វាស់ប្រវែង (បន្ទាត់ម៉ែត្រ)', 'នាឡិកាកំណត់ពេល (Stopwatch)', 'រទេះរអិលលើផ្លូវដែក'],
    },
    {
      id: 'phy-10-4',
      chapter: 'ជំពូកទី១៖ ចលនាត្រង់',
      lessonTitle: 'មេរៀនទី២៖ ចលនាត្រង់ប្រែប្រួលស្មើ',
      subTopic: 'សំទុះ (Acceleration) និងសមីការ v = v0 + at, x = 1/2at² + v0t + x0',
      keyConcepts: ['សំទុះ a', 'ចលនាស្ទុះស្មើ', 'ចលនាយឺតស្មើ'],
      suggestedMaterials: ['ផ្លូវជម្រាល', 'បាល់ដែកតូច', 'ឧបករណ៍ចាប់សញ្ញាពេលវេលា'],
    },
    {
      id: 'phy-10-5',
      chapter: 'ជំពូកទី២៖ កម្លាំង និងច្បាប់ញូតុន',
      lessonTitle: 'មេរៀនទី១៖ ច្បាប់ទាំងបីរបស់ញូតុន (Newton\'s Laws)',
      subTopic: 'ច្បាប់ទី១ (និចលភាព), ច្បាប់ទី២ (F = ma) និងច្បាប់ទី៣ (សកម្មភាព-ប្រតិកម្ម)',
      keyConcepts: ['និចលភាព', 'កម្លាំង F = ma', 'កម្លាំងប្រតិកម្ម'],
      suggestedMaterials: ['ឌីណាម៉ូម៉ែត្រ (Dynamometer)', 'ដុំទម្ងន់', 'បន្ទះក្តាររអិល'],
    },
    {
      id: 'phy-10-6',
      chapter: 'ជំពូកទី៤៖ អុបទិចធរណីមាត្រ',
      lessonTitle: 'មេរៀនទី១៖ ចំណាំងផ្លាតនៃពន្លឺ និងកញ្ចក់ប្លង់',
      subTopic: 'ច្បាប់ចំណាំងផ្លាតពន្លឺ និងលក្ខណៈនៃរូបភាពក្នុងកញ្ចក់ប្លង់',
      keyConcepts: ['មុំចាំងផ្លាត = មុំធ្លាក់', 'រូបភាពនិម្មិតក្នុងកញ្ចក់'],
      suggestedMaterials: ['កញ្ចក់ប្លង់', 'ប្រភពពន្លឺឡាស៊ែរចង្អុល', 'ក្រដាសត្រីកោណមាត្រវាស់មុំ'],
    },
  ],

  'ថ្នាក់ទី១១_រូបវិទ្យា': [
    {
      id: 'phy-11-1',
      chapter: 'ជំពូកទី១៖ ថាមពល និងបរិមាណចលនា',
      lessonTitle: 'មេរៀនទី១៖ ការងារ និងអនុភាព (Work & Power)',
      subTopic: 'រូបមន្តការងារ W = F·d·cosα និងអនុភាព P = W/t',
      keyConcepts: ['ការងារមេកានិច', 'ខ្នាតស៊ូល (Joule)', 'អនុភាពវ៉ាត់ (Watt)'],
      suggestedMaterials: ['ឌីណាម៉ូម៉ែត្រ', 'ដុំទម្ងន់', 'បន្ទាត់ និងនាឡិកា'],
    },
    {
      id: 'phy-11-2',
      chapter: 'ជំពូកទី១៖ ថាមពល និងបរិមាណចលនា',
      lessonTitle: 'មេរៀនទី២៖ ថាមពលមេកានិច និងច្បាប់រក្សាថាមពល',
      subTopic: 'ថាមពលស៊ីនេទិច Ek = 1/2mv² និងថាមពលប៉ូតង់ស្យែលទំនាញ Ep = mgh',
      keyConcepts: ['ថាមពលស៊ីនេទិច', 'ថាមពលប៉ូតង់ស្យែល', 'ការរក្សាថាមពលមេកានិច'],
      suggestedMaterials: ['ប៉ោលទោល', 'ឧបករណ៍វាស់កម្ពស់', 'កាមេរ៉ាថតចលនាយឺត'],
    },
    {
      id: 'phy-11-3',
      chapter: 'ជំពូកទី២៖ ចរន្តអគ្គិសនី',
      lessonTitle: 'មេរៀនទី១៖ ច្បាប់អូម និងរេស៊ីស្តង់ (Ohm\'s Law)',
      subTopic: 'ទំនាក់ទំនងតង់ស្យុង អាំងតង់ស៊ីតេ និងរេស៊ីស្តង់ U = R·I ក្នុងសៀគ្វីស៊េរី និងខ្នែង',
      keyConcepts: ['ច្បាប់អូម U = RI', 'រេស៊ីស្តង់សមមូលស៊េរី', 'រេស៊ីស្តង់សមមូលខ្នែង'],
      suggestedMaterials: ['ប្រភពអគ្គិសនី (ថ្មពិល/អាគុយ)', 'រេស៊ីស្តរ', 'អំពែម៉ែត្រ', 'វ៉ុលម៉ែត្រ'],
    },
    {
      id: 'phy-11-4',
      chapter: 'ជំពូកទី៣៖ ដែនម៉ាញេទិច',
      lessonTitle: 'មេរៀនទី១៖ ដែនម៉ាញេទិច និងកម្លាំងម៉ាញេទិច',
      subTopic: 'ខ្សែដែនម៉ាញេទិច ក្បួនដៃស្តាំ និងកម្លាំងឡូរ៉ិន F = qvB·sinθ',
      keyConcepts: ['ប៉ូលមេដែក ជើង-ត្បូង', 'ខ្សែដែនម៉ាញេទិច', 'ក្បួនដៃស្តាំ'],
      suggestedMaterials: ['មេដែករបារ', 'កម្ទេចដែកល្អិត', 'ត្រីវិស័យ'],
    },
  ],

  'ថ្នាក់ទី១២_រូបវិទ្យា': [
    {
      id: 'phy-12-1',
      chapter: 'ជំពូកទី១៖ ទែម៉ូឌីណាមិច',
      lessonTitle: 'មេរៀនទី១៖ ទ្រឹស្តីស៊ីនេទិចនៃឧស្ម័ន និងច្បាប់ឧស្ម័នបរិសុទ្ធ',
      subTopic: 'សមីការស្ថានភាពឧស្ម័នបរិសុទ្ធ PV = nRT និងថាមពលស៊ីនេទិចម៉ូលេគុល',
      keyConcepts: ['សមីការ PV = nRT', 'ថាមពលខាងក្នុង U', 'ច្បាប់ប៊ូយ-ម៉ារីយ៉ូត'],
      suggestedMaterials: ['ស៊ីឡាំងបូមខ្យល់មានរង្វាស់សម្ពាធ (Manometer)', 'ទែរម៉ូម៉ែត្រ'],
    },
    {
      id: 'phy-12-2',
      chapter: 'ជំពូកទី១៖ ទែម៉ូឌីណាមិច',
      lessonTitle: 'មេរៀនទី២៖ ច្បាប់ទីមួយនៃទែម៉ូឌីណាមិច និងម៉ាស៊ីនកម្តៅ',
      subTopic: 'បំលែងទែម៉ូឌីណាមិច ΔU = Q + W និងទិន្នផលម៉ាស៊ីនកម្តៅ e = 1 - Qc/Qh',
      keyConcepts: ['ច្បាប់ទីមួយទែម៉ូឌីណាមិច', 'ការងារបំលែងកម្តៅ W = -PΔV', 'ទិន្នផលម៉ាស៊ីនកម្តៅ'],
      suggestedMaterials: ['គំរូម៉ាស៊ីនស្ទីម/ម៉ាស៊ីនចំហេះក្នុង', 'ដ្យាក្រាមវដ្តកាណូ (Carnot Cycle)'],
    },
    {
      id: 'phy-12-3',
      chapter: 'ជំពូកទី២៖ រលក និងលំយោល',
      lessonTitle: 'មេរៀនទី១៖ លំយោលសេរី និងប៉ោល',
      subTopic: 'ខួប T = 2π√(l/g) និងសមីការចលនាលំយោលអាម៉ូនិច x = A·cos(ωt + φ)',
      keyConcepts: ['អំភ្លីទុត A', 'ប្រេកង់ f និងខួប T', 'ដំណាក់កាលដើម φ'],
      suggestedMaterials: ['ប៉ោលទោល', 'រ៉ឺស័រយឺត', 'ឧបករណ៍ចាប់សញ្ញាអុបទិក'],
    },
    {
      id: 'phy-12-4',
      chapter: 'ជំពូកទី៣៖ ចរន្តអគ្គិសនីឆ្លាស់',
      lessonTitle: 'មេរៀនទី១៖ សៀគ្វីចរន្តឆ្លាស់ RLC ស៊េរី',
      subTopic: 'តង់ស្យុងប្រសិទ្ធ អាំងតង់ស៊ីតេប្រសិទ្ធ និងដ្យាក្រាមហ្វ្រេណែល (Fresnel)',
      keyConcepts: ['អាំងប៉េដង់ Z', 'កត្តាអនុភាព cosφ', 'បាតុភូតអនុភាពអគ្គិសនី'],
      suggestedMaterials: ['ម៉ាស៊ីនបង្កើតអនុគមន៍រលក (Generator)', 'អូស៊ីឡូស្កុប (Oscilloscope)', 'កុងដង់សាទ័រ និងប៊ូប៊ីន'],
    },
    {
      id: 'phy-12-5',
      chapter: 'ជំពូកទី៤៖ រូបវិទ្យានុយក្លេអ៊ែរ',
      lessonTitle: 'មេរៀនទី១៖ វិទ្យុសកម្ម និងប្រតិកម្មនុយក្លេអ៊ែរ',
      subTopic: 'វិទ្យុសកម្មអាល់ហ្វា បេតា ហ្គាម៉ា និងច្បាប់បំបែកវិទ្យុសកម្ម N(t) = N0·e^(-λt)',
      keyConcepts: ['នុយក្លេអ៊ែរ', 'ខួបពាក់កណ្តាលជីវិត T1/2', 'ថាមពលម៉ាស E = mc²'],
      suggestedMaterials: ['តារាងអ៊ីសូតូប', 'ដ្យាក្រាមបំបែកវិទ្យុសកម្ម'],
    },
  ],

  'ថ្នាក់ទី៩_រូបវិទ្យា': [
    {
      id: 'phy-9-1',
      chapter: 'ជំពូកទី១៖ ចរន្តអគ្គិសនី',
      lessonTitle: 'មេរៀនទី១៖ ច្បាប់អូម និងរេស៊ីស្តង់អគ្គិសនី',
      subTopic: 'ការវាស់តង់ស្យុង អាំងតង់ស៊ីតេ និងគណនារេស៊ីស្តង់ R = U/I',
      keyConcepts: ['អាំងតង់ស៊ីតេ I', 'តង់ស្យុង U', 'រេស៊ីស្តង់ R'],
      suggestedMaterials: ['ថ្មពិល', 'អំពូលភ្លើងតូច', 'ឧបករណ៍វាស់ពហុមុខងារ'],
    },
    {
      id: 'phy-9-2',
      chapter: 'ជំពូកទី២៖ ពន្លឺ និងអុបទិច',
      lessonTitle: 'មេរៀនទី១៖ ចំណាំងផ្លាតនៃពន្លឺ និងឡង់ទី',
      subTopic: 'ឡង់ទីពង្រីក (Convex) និងឡង់ទីបង្រួម (Concave)',
      keyConcepts: ['កំណុំពន្លឺ', 'ប្រវែងកំណុំ f', 'រូបភាពពិត និងរូបភាពនិម្មិត'],
      suggestedMaterials: ['ឡង់ទីប៉ោង', 'ប្រភពពន្លឺទៀន/ពិល', 'អេក្រង់ទទួលរូបភាព'],
    },
  ],

  'ថ្នាក់ទី៨_រូបវិទ្យា': [
    {
      id: 'phy-8-1',
      chapter: 'ជំពូកទី១៖ សម្ពាធ',
      lessonTitle: 'មេរៀនទី១៖ សម្ពាធលើអង្គធាតុរឹង និងអង្គធាតុរាវ',
      subTopic: 'រូបមន្តសម្ពាធ P = F/A និងសម្ពាធក្នុងទឹក P = ρgh',
      keyConcepts: ['កម្លាំងសង្កត់', 'ក្រឡាផ្ទៃរងសង្កត់', 'សម្ពាធបរិយាកាស'],
      suggestedMaterials: ['កែវទឹក', 'បំពង់កែវ', 'បន្ទះស្នោ'],
    },
    {
      id: 'phy-8-2',
      chapter: 'ជំពូកទី២៖ កម្តៅ',
      lessonTitle: 'មេរៀនទី១៖ ការចម្លងកម្តៅ',
      subTopic: 'ការនាំកម្តៅ ចរន្តបញ្ជូនកម្តៅ និងវិទ្យុសកម្មកម្តៅ',
      keyConcepts: ['ការនាំកម្តៅ', 'ចរន្តខ្យល់កម្តៅ', 'កាំរស្មីព្រះអាទិត្យ'],
      suggestedMaterials: ['បន្ទះលោហៈ (ដែក ស្ពាន់)', 'ទៀន', 'កែវទឹកក្តៅ'],
    },
  ],

  'ថ្នាក់ទី៧_រូបវិទ្យា': [
    {
      id: 'phy-7-1',
      chapter: 'ជំពូកទី១៖ រង្វាស់រង្វាល់',
      lessonTitle: 'មេរៀនទី១៖ ការវាស់ប្រវែង ម៉ាស និងមាឌ',
      subTopic: 'ការប្រើប្រាស់បន្ទាត់ម៉ែត្រ ត្រីវិស័យវាស់កម្រាស់ និងស៊ីឡាំងវាស់មាឌ',
      keyConcepts: ['ខ្នាតប្រវែង (m)', 'ខ្នាតម៉ាស (kg)', 'ខ្នាតមាឌ (m³, L)'],
      suggestedMaterials: ['បន្ទាត់ម៉ែត្រ', 'ស៊ីឡាំងក្រិត', 'ជញ្ជីង'],
    },
    {
      id: 'phy-7-2',
      chapter: 'ជំពូកទី២៖ កម្លាំង និងចលនា',
      lessonTitle: 'មេរៀនទី១៖ កម្លាំងទំនាញ និងទម្ងន់',
      subTopic: 'ភាពខុសគ្នារវាងម៉ាស (Mass) និងទម្ងន់ (Weight: P = mg)',
      keyConcepts: ['ម៉ាសមិនប្រែប្រួល', 'ទម្ងន់ប្រែប្រួលតាមទីកន្លែង', 'សំទុះទំនាញ g'],
      suggestedMaterials: ['ឌីណាម៉ូម៉ែត្រ', 'ដុំដែកទម្ងន់', 'ជញ្ជីង'],
    },
  ],

  // =================== គីមីវិទ្យា (CHEMISTRY) ===================
  'ថ្នាក់ទី១០_គីមីវិទ្យា': [
    {
      id: 'chem-10-1',
      chapter: 'ជំពូកទី១៖ រចនាសម្ព័ន្ធអាតូម',
      lessonTitle: 'មេរៀនទី១៖ អាតូម និងភាគល្អិតរងអាតូម',
      subTopic: 'ប្រូតុង ណឺត្រុង អេឡិចត្រុង និងលេខលំដាប់អាតូម Z, លេខម៉ាស A',
      keyConcepts: ['ម៉ូដែលអាតូម', 'ភាគល្អិតបន្ទុកអគ្គិសនី', 'ការកំណត់ចំនួនភាគល្អិត'],
      suggestedMaterials: ['គំរូអាតូម 3D', 'តារាងខួបនៃធាតុគីមី', 'ប័ណ្ណរូបភាព'],
    },
    {
      id: 'chem-10-2',
      chapter: 'ជំពូកទី២៖ តារាងខួបនៃធាតុគីមី',
      lessonTitle: 'មេរៀនទី១៖ ការរៀបចំធាតុគីមីក្នុងតារាងខួប',
      subTopic: 'ខួប (Periods) ក្រុម (Groups) និងលក្ខណៈលោហៈ-អលោហៈ',
      keyConcepts: ['ក្រុម I ដល់ VIII', 'អេឡិចត្រុងស្រទាប់ក្រៅ', 'កាំអាតូម'],
      suggestedMaterials: ['តារាងខួបធំ MoEYS', 'កាតធាតុគីមី'],
    },
    {
      id: 'chem-10-3',
      chapter: 'ជំពូកទី៣៖ សម្ព័ន្ធគីមី',
      lessonTitle: 'មេរៀនទី១៖ សម្ព័ន្ធអ៊ីយ៉ុង និងកូវ៉ាឡង់',
      subTopic: 'ការផ្ទេរអេឡិចត្រុង និងការចូលរួមអេឡិចត្រុងបង្កើតម៉ូលេគុល',
      keyConcepts: ['ច្បាប់អoctet (Octet Rule)', 'សម្ព័ន្ធអ៊ីយ៉ុង NaCl', 'សម្ព័ន្ធកូវ៉ាឡង់ H2O'],
      suggestedMaterials: ['គំរូម៉ូលេគុលបាល់និងដំបង', 'ដ្យាក្រាម Lewis'],
    },
  ],

  'ថ្នាក់ទី១១_គីមីវិទ្យា': [
    {
      id: 'chem-11-1',
      chapter: 'ជំពូកទី១៖ សូលុយស្យុង',
      lessonTitle: 'មេរៀនទី១៖ កំហាប់សូលុយស្យុង',
      subTopic: 'កំហាប់ម៉ូល C = n/V និងកំហាប់ជាភាគរយ C%',
      keyConcepts: ['ធាតុរំលាយ', 'អង្គធាតុរលាយ', 'ការរៀបចំសូលុយស្យុងស្តង់ដារ'],
      suggestedMaterials: ['កែវវាស់មាឌ', 'ជញ្ជីងអេឡិចត្រូនិក', 'សារធាតុ NaCl ឬ CuSO4'],
    },
    {
      id: 'chem-11-2',
      chapter: 'ជំពូកទី២៖ ស៊ីនេទិចគីមី',
      lessonTitle: 'មេរៀនទី១៖ ល្បឿនប្រតិកម្មគីមី',
      subTopic: 'កត្តាជះឥទ្ធិពលលើល្បឿនប្រតិកម្ម (សីតុណ្ហភាព កំហាប់ កាតាលីករ ផ្ទៃប៉ះ)',
      keyConcepts: ['ទ្រឹស្តីទង្គិច', 'ល្បឿនមធ្យម', 'កាតាលីករ'],
      suggestedMaterials: ['ទឹកអុកស៊ីសែន H2O2', 'ម៉ង់កាណែសឌីអុកស៊ីត MnO2', 'បំពង់សាក'],
    },
  ],

  'ថ្នាក់ទី១២_គីមីវិទ្យា': [
    {
      id: 'chem-12-1',
      chapter: 'ជំពូកទី១៖ ល្បឿនប្រតិកម្មគីមី',
      lessonTitle: 'មេរៀនទី១៖ ស៊ីនេទិចគីមី និងល្បឿនខណៈ',
      subTopic: 'ការកំណត់ល្បឿនប្រតិកម្មតាមក្រាហ្វ និងកត្តាជម្រុញល្បឿន',
      keyConcepts: ['ល្បឿនបំបាត់ និងល្បឿនកកើត', 'ក្រាហ្វកំហាប់-ពេល'],
      suggestedMaterials: ['នាឡិកាកំណត់ពេល', 'បំពង់កែវវាស់ឧស្ម័ន'],
    },
    {
      id: 'chem-12-2',
      chapter: 'ជំពូកទី២៖ លំនឹងគីមី',
      lessonTitle: 'មេរៀនទី១៖ ថេរលំនឹង Kc និងច្បាប់ឡឺហ្សាដឺលីយេ (Le Chatelier)',
      subTopic: 'កន្សោមថេរលំនឹង Kc, Kp និងការរំកិលលំនឹងតាមកំហាប់ សីតុណ្ហភាព សម្ពាធ',
      keyConcepts: ['ប្រតិកម្មទ្វេទិស', 'ថេរលំនឹង Kc', 'ច្បាប់ Le Chatelier'],
      suggestedMaterials: ['សូលុយស្យុង CoCl2', 'ទឹកកក និងទឹកក្តៅសម្រាប់ពិសោធន៍ប្តូរពណ៌'],
    },
    {
      id: 'chem-12-3',
      chapter: 'ជំពូកទី៣៖ អាស៊ីត-បាស',
      lessonTitle: 'មេរៀនទី១៖ pH និងការកំណត់កំហាប់ដោយអត្រាកម្ម',
      subTopic: 'និយមន័យ pH = -log[H3O+], Ka, Kb និងអត្រាកម្មអាស៊ីត-បាស (Titration)',
      keyConcepts: ['មាត្រដ្ឋាន pH', 'សូចនាករពណ៌ Phenolphthalein', 'ចំណុចសមមូល'],
      suggestedMaterials: ['ប៊ុយរ៉ែត (Burette)', 'អ៊ែរឡែនម៉េយែរ (Erlenmeyer)', 'ក្រដាស pH'],
    },
    {
      id: 'chem-12-4',
      chapter: 'ជំពូកទី៤៖ គីមីសរីរាង្គ',
      lessonTitle: 'មេរៀនទី១៖ អេស្ទែ និងខ្លាញ់',
      subTopic: 'ប្រតិកម្មអេស្ទែរកម្ម និងសាប៊ូកម្ម (Saponification)',
      keyConcepts: ['ក្រុមមុខងារអេស្ទែ -COO-', 'ក្លិនក្រអូបផ្លែឈើ', 'ផលិតកម្មសាប៊ូ'],
      suggestedMaterials: ['អាស៊ីតអាសេទិច', 'អេតាណុល', 'ប្រេងរុក្ខជាតិ', 'NaOH'],
    },
  ],

  'ថ្នាក់ទី៩_គីមីវិទ្យា': [
    {
      id: 'chem-9-1',
      chapter: 'ជំពូកទី១៖ អាស៊ីត បាស អំបិល',
      lessonTitle: 'មេរៀនទី១៖ លក្ខណៈទូទៅនៃអាស៊ីត និងបាស',
      subTopic: 'ការប្រែពណ៌ក្រដាសលីតមុស និងប្រតិកម្មបន្សាបអាស៊ីត-បាស',
      keyConcepts: ['លក្ខណៈអាស៊ីត (ក្រហម)', 'លក្ខណៈបាស (ខៀវ)', 'អំបិល + ទឹក'],
      suggestedMaterials: ['ក្រដាសលីតមុស', 'ទឹកក្រូចឆ្មារ', 'ទឹកសាប៊ូ', 'បំពង់សាក'],
    },
    {
      id: 'chem-9-2',
      chapter: 'ជំពូកទី២៖ លោហៈ',
      lessonTitle: 'មេរៀនទី១៖ លក្ខណៈរូប និងគីមីនៃលោហៈ',
      subTopic: 'ការចម្លងកម្តៅ អគ្គិសនី និងប្រតិកម្មលោហៈជាមួយអុកស៊ីសែន និងអាស៊ីត',
      keyConcepts: ['ជួរប្រតិកម្មលោហៈ', 'ការច្រេះដែក', 'ឧស្ម័នអ៊ីដ្រូសែន H2'],
      suggestedMaterials: ['ដែកគោល', 'ស័ង្កសី', 'អាស៊ីត HCl', 'ដែកកេះ'],
    },
  ],

  // =================== ជីវវិទ្យា (BIOLOGY) ===================
  'ថ្នាក់ទី១០_ជីវវិទ្យា': [
    {
      id: 'bio-10-1',
      chapter: 'ជំពូកទី១៖ ជីវគីមីនៃភាវរស់',
      lessonTitle: 'មេរៀនទី១៖ សមាសធាតុសរីរាង្គក្នុងកោសិកា',
      subTopic: 'គ្លុយស៊ីត លីពីត ប្រូតេអ៊ីន និងអាស៊ីតនុយក្លេអ៊ិច',
      keyConcepts: ['ម៉ូណូសាការីត', 'អាស៊ីតអាមីណេ', 'តួនាទីប្រូតេអ៊ីន'],
      suggestedMaterials: ['តារាងអាហារូបត្ថម្ភ', 'សារធាតុសាកល្បង Biuret/Iodine'],
    },
    {
      id: 'bio-10-2',
      chapter: 'ជំពូកទី២៖ កោសិកា',
      lessonTitle: 'មេរៀនទី១៖ រចនាសម្ព័ន្ធកោសិកា និងតួនាទី',
      subTopic: 'ភាពខុសគ្នារវាងកោសិការុក្ខជាតិ និងកោសិកាសត្វ',
      keyConcepts: ['ភ្នាសកោសិកា', 'ណ្វៃយ៉ូ', 'មីតូកុងឌ្រី', 'ក្លរ៉ូប្លាស'],
      suggestedMaterials: ['មីក្រូទស្សន៍', 'បន្ទះស្លាយកោសិកាខ្ទឹមបារាំង'],
    },
  ],

  'ថ្នាក់ទី១១_ជីវវិទ្យា': [
    {
      id: 'bio-11-1',
      chapter: 'ជំពូកទី១៖ សរីរវិទ្យារុក្ខជាតិ',
      lessonTitle: 'មេរៀនទី១៖ ការសំយោគរស្មី (Photosynthesis)',
      subTopic: 'ប្រតិកម្មពឹងផ្អែកពន្លឺ និងវដ្តកាល់វីន (Calvin Cycle)',
      keyConcepts: ['ក្លរ៉ូភីល', 'ការស្រូប CO2 និងបញ្ចេញ O2', 'សមីការសំយោគរស្មី'],
      suggestedMaterials: ['ស្លឹកឈើបៃតង', 'ដំណោះស្រាយអ៊ីយ៉ូត', 'ទឹកអាល់កុល'],
    },
    {
      id: 'bio-11-2',
      chapter: 'ជំពូកទី២៖ សរីរវិទ្យាសត្វ និងមនុស្ស',
      lessonTitle: 'មេរៀនទី១៖ ប្រព័ន្ធប្រសាទ និងការបញ្ជូនព័ត៌មាន',
      subTopic: 'ណឺរ៉ូន និងស៊ីណាប់ (Neuron & Synapse)',
      keyConcepts: ['រចនាសម្ព័ន្ធណឺរ៉ូន', 'ចរន្តប្រសាទ', 'សារធាតុបញ្ជូនប្រសាទ'],
      suggestedMaterials: ['រូបគំនូរប្រព័ន្ធប្រសាទមនុស្ស', 'ដ្យាក្រាមស៊ីណាប់'],
    },
  ],

  'ថ្នាក់ទី១២_ជីវវិទ្យា': [
    {
      id: 'bio-12-1',
      chapter: 'ជំពូកទី១៖ ក្រមពន្ធុ និងការសំយោគប្រូតេអ៊ីន',
      lessonTitle: 'មេរៀនទី១៖ រចនាសម្ព័ន្ធ DNA និង RNA',
      subTopic: 'នុយក្លេអូទីត (A, T, C, G, U) និងការស្វ័យតម្រងទ្វេនៃ DNA',
      keyConcepts: ['សម្ព័ន្ធអ៊ីដ្រូសែន', 'គោលការណ៍បំពេញបាស A-T, C-G', 'ទម្រង់ Helix ទ្វេ'],
      suggestedMaterials: ['គំរូ 3D នៃ DNA', 'ប័ណ្ណបាសបំពេញ'],
    },
    {
      id: 'bio-12-2',
      chapter: 'ជំពូកទី១៖ ក្រមពន្ធុ និងការសំយោគប្រូតេអ៊ីន',
      lessonTitle: 'មេរៀនទី២៖ ការចម្លងក្រម និងការបកប្រែក្រម',
      subTopic: 'ការបង្កើត mRNA និងការសំយោគច្រវាក់ប៉ូលីប៉ិបទីតនៅរីបូសូម',
      keyConcepts: ['កូដុង (Codon)', 'tRNA និងអង់ទីកូដុង', 'កូដុងផ្តើម AUG និងកូដុងបញ្ចប់'],
      suggestedMaterials: ['តារាងក្រមពន្ធុ (Genetic Code Chart)', 'សន្លឹកលំហាត់សំយោគ'],
    },
    {
      id: 'bio-12-3',
      chapter: 'ជំពូកទី២៖ ពន្ធុវិទ្យាម៉ង់ដែល',
      lessonTitle: 'មេរៀនទី១៖ ច្បាប់ម៉ង់ដែល និងការបង្កាត់ពូជ',
      subTopic: 'ម៉ូណូអ៊ីប្រ៊ីឌីស និងឌីអ៊ីប្រ៊ីឌីស (សមាមាត្រ 3:1 និង 9:3:3:1)',
      keyConcepts: ['អាឡែលលុប-អន់', 'សេណូទីប និងភេណូទីប', 'តារាង Punnett'],
      suggestedMaterials: ['តារាង Punnett Square', 'គ្រាប់សណ្តែកគំរូពណ៌'],
    },
  ],

  'ថ្នាក់ទី៩_ជីវវិទ្យា': [
    {
      id: 'bio-9-1',
      chapter: 'ជំពូកទី១៖ ពន្ធុវិទ្យា',
      lessonTitle: 'មេរៀនទី១៖ ក្រូម៉ូសូម និងការចែកកោសិកា',
      subTopic: 'មីតូស (Mitosis) និងមេយ៉ូស (Meiosis)',
      keyConcepts: ['ចំនួនក្រូម៉ូសូមមនុស្ស 46 (2n)', 'ការចែកកោសិកាលូតលាស់', 'ការបង្កើតកាម៉ែត'],
      suggestedMaterials: ['ដ្យាក្រាមដំណាក់កាលមីតូស', 'មីក្រូទស្សន៍'],
    },
  ],

  // =================== គណិតវិទ្យា (MATHEMATICS) ===================
  'ថ្នាក់ទី១០_គណិតវិទ្យា': UPPER_SEC_CURRICULUM_LESSONS['ថ្នាក់ទី១០_គណិតវិទ្យា'],

  'ថ្នាក់ទី១១_គណិតវិទ្យា': [
    {
      id: 'math-11-1',
      chapter: 'ជំពូកទី១៖ លីមីតនៃអនុគមន៍',
      lessonTitle: 'មេរៀនទី១៖ ការគណនាលីមីត និងរាងមិនកំណត់',
      subTopic: 'ការបំបាត់រាងមិនកំណត់ 0/0 និង ∞/∞ ដោយប្រើកន្សោមឆ្លាស់ ឬបំបែកជាកត្តា',
      keyConcepts: ['លីមីតត្រង់ចំណុច', 'រាងមិនកំណត់ 0/0', 'កន្សោមឆ្លាស់'],
      suggestedMaterials: ['ផ្ទាំងរូបមន្តលីមីតគ្រឹះ', 'សន្លឹកលំហាត់កម្រិតខ្ពស់'],
    },
    {
      id: 'math-11-2',
      chapter: 'ជំពូកទី២៖ ដេរីវេនៃអនុគមន៍',
      lessonTitle: 'មេរៀនទី១៖ រូបមន្តដេរីវេគ្រឹះ និងអនុវត្ត',
      subTopic: 'ដេរីវេនៃអនុគមន៍ស្វ័យគុណ ផលគុណ ផលចែក និងការរកបរមា (Max/Min)',
      keyConcepts: ['និយមន័យដេរីវេ', 'រូបមន្ត (uv)\', (u/v)\'', 'ទិសដៅអថេរភាព'],
      suggestedMaterials: ['ក្រាហ្វបង្ហាញបន្ទាត់ប៉ះ', 'សន្លឹកអនុវត្តដោះស្រាយបញ្ហា'],
    },
  ],

  'ថ្នាក់ទី១២_គណិតវិទ្យា': [
    {
      id: 'math-12-1',
      chapter: 'ជំពូកទី១៖ ដេរីវេ និងការសិក្សាអនុគមន៍',
      lessonTitle: 'មេរៀនទី១៖ អនុគមន៍អិចស្ប៉ូណង់ស្យែល និងលោការីត',
      subTopic: 'ដេរីវេ និងក្រាហ្វនៃ f(x) = e^x និង f(x) = ln(x)',
      keyConcepts: ['លក្ខណៈអនុគមន៍អិចស្ប៉ូណង់ស្យែល', 'ដេរីវេ (e^u)\' = u\'e^u', 'អានក្រាហ្វ'],
      suggestedMaterials: ['ក្រដាសកូអរដោនេ Oxy', 'ម៉ាស៊ីនគិតលេខវិទ្យាសាស្ត្រ Casio'],
    },
    {
      id: 'math-12-2',
      chapter: 'ជំពូកទី២៖ អាំងតេក្រាល',
      lessonTitle: 'មេរៀនទី១៖ ព្រីមីទីវ និងអាំងតេក្រាលមិនកំណត់',
      subTopic: 'រូបមន្តព្រីមីទីវគ្រឹះ និងវិធីសាស្ត្រអាំងតេក្រាលដោយផ្នែក ∫u dv = uv - ∫v du',
      keyConcepts: ['ព្រីមីទីវ F(x)', 'អាំងតេក្រាលដោយផ្នែក', 'ការជំនួសអថេរ'],
      suggestedMaterials: ['តារាងរូបមន្តព្រីមីទីវ', 'សន្លឹកលំហាត់ប្រឡងបាក់ឌុប'],
    },
    {
      id: 'math-12-3',
      chapter: 'ជំពូកទី៣៖ ចំនួនកុំផ្លិច',
      lessonTitle: 'មេរៀនទី១៖ ទម្រង់ពិជគណិត និងទម្រង់ត្រីកោណមាត្រ',
      subTopic: 'ចំនួនកុំផ្លិច z = a + bi, ម៉ូឌុល |z| និងទម្រង់ z = r(cosθ + i sinθ)',
      keyConcepts: ['ឯកតានិម្មិត i² = -1', 'រូបមន្ត Moivre', 'ឬសទី n នៃចំនួនកុំផ្លិច'],
      suggestedMaterials: ['ប្លង់កុំផ្លិច Argand', 'សន្លឹកលំហាត់'],
    },
    {
      id: 'math-12-4',
      chapter: 'ជំពូកទី៤៖ ប្រូបាប',
      lessonTitle: 'មេរៀនទី១៖ ការរាប់ និងប្រូបាបនៃព្រឹត្តិការណ៍',
      subTopic: 'ចម្លាស់ បន្សំ C(n, p) និងរូបមន្តប្រូបាប P(A) = n(A)/n(S)',
      keyConcepts: ['លំហសំណាក S', 'ព្រឹត្តិការណ៍ A', 'រូបមន្តបន្សំ'],
      suggestedMaterials: ['គ្រាប់ឡុកឡាក់គំរូ', 'សន្លឹកបៀរាប់ចំនួន'],
    },
  ],

  'ថ្នាក់ទី៩_គណិតវិទ្យា': [
    {
      id: 'math-9-1',
      chapter: 'ជំពូកទី១៖ ប្រព័ន្ធសមីការ',
      lessonTitle: 'មេរៀនទី១៖ ប្រព័ន្ធសមីការដឺក្រេទីមួយមានពីរអញ្ញាត',
      subTopic: 'វិធីបូកបំបាត់ វិធីជំនួស និងវិធីក្រាហ្វិក',
      keyConcepts: ['អញ្ញាត x និង y', 'ចំណុចប្រសព្វនៃបន្ទាត់ពីរ'],
      suggestedMaterials: ['ក្រដាសក្រឡា', 'បន្ទាត់'],
    },
    {
      id: 'math-9-2',
      chapter: 'ជំពូកទី២៖ ធរណីមាត្រ',
      lessonTitle: 'មេរៀនទី១៖ ទ្រឹស្តីបទពីតាករ (Pythagorean Theorem)',
      subTopic: 'ការអនុវត្តក្នុងត្រីកោណកែង a² + b² = c² និងត្រីកោណមាត្រមុំស្រួច',
      keyConcepts: ['អ៊ីប៉ូតេនុស', 'ជ្រុងជាប់មុំកែង', 'ការអនុវត្តជាក់ស្តែង'],
      suggestedMaterials: ['គំរូត្រីកោណកែងកាត់បិទ', 'បន្ទាត់កែង'],
    },
  ],

  'ថ្នាក់ទី៦_គណិតវិទ្យា': [
    {
      id: 'math-6-1',
      chapter: 'ជំពូកទី១៖ ប្រភាគ និងចំនួនទសភាគ',
      lessonTitle: 'មេរៀនទី១៖ ប្រមាណវិធីគុណ និងចែកប្រភាគ',
      subTopic: 'ការសម្រួលប្រភាគមុនគុណ និងការគុណចម្រាសសម្រាប់ការចែក',
      keyConcepts: ['ភាគយក', 'ភាគបែង', 'ប្រភាគចម្រុះ'],
      suggestedMaterials: ['បន្ទះគំនូរប្រភាគ', 'សន្លឹកកិច្ចការ'],
    },
    {
      id: 'math-6-2',
      chapter: 'ជំពូកទី២៖ ធរណីមាត្រ',
      lessonTitle: 'មេរៀនទី១៖ ក្រឡាផ្ទៃ និងបរិមាត្ររង្វង់',
      subTopic: 'រូបមន្តបរិមាត្រ P = 2πr និងក្រឡាផ្ទៃ S = πr²',
      keyConcepts: ['កាំ r', 'អង្កត់ផ្ចិត d', 'តម្លៃ π ≈ 3.14'],
      suggestedMaterials: ['ដែកឈាន (Compass)', 'បន្ទះកាត់រាងរង្វង់'],
    },
  ],

  'ថ្នាក់ទី៤_គណិតវិទ្យា': [
    {
      id: 'math-4-1',
      chapter: 'ជំពូកទី១៖ ចំនួន និងប្រមាណវិធី',
      lessonTitle: 'មេរៀនទី១៖ ប្រមាណវិធីគុណ និងវិធីចែកចំនួនមានច្រើនខ្ទង់',
      subTopic: 'ការគុណនឹងចំនួនមានពីរខ្ទង់ និងការចែកមានសំណល់',
      keyConcepts: ['តួគុណ', 'តួចែក', 'ផលចែក និងសំណល់'],
      suggestedMaterials: ['តារាងមេលេខ', 'កាតល្បែងលេខ'],
    },
  ],

  // =================== ភាសាខ្មែរ (KHMER) ===================
  'ថ្នាក់ទី១០_ភាសាខ្មែរ': [
    {
      id: 'kh-10-1',
      chapter: 'ជំពូកទី១៖ អក្សរសិល្ប៍ទំនើប',
      lessonTitle: 'មេរៀនទី១៖ រឿងកុលាបប៉ៃលិន (ញ៉ុក ថែម)',
      subTopic: 'វិភាគតួអង្គចៅចិត្រ និងឃុននារី ព្រមទាំងតម្លៃអប់រំនៃភាពស្មោះត្រង់និងព្យាយាម',
      keyConcepts: ['ចរិតលក្ខណៈតួអង្គ', 'ទស្សនៈជីវិត', 'ទំនាស់ក្នុងរឿង'],
      suggestedMaterials: ['សៀវភៅអំណានរឿងកុលាបប៉ៃលិន', 'ផ្ទាំងរូបភាពតួអង្គ'],
    },
    {
      id: 'kh-10-2',
      chapter: 'ជំពូកទី២៖ តែងសេចក្តី',
      lessonTitle: 'មេរៀនទី១៖ តែងសេចក្តីបែបពន្យល់',
      subTopic: 'រចនាសម្ព័ន្ធតែងសេចក្តី ៣ ផ្នែក (អារម្ភកថា តួសេចក្តី និងសេចក្តីបញ្ចប់)',
      keyConcepts: ['ចំណូលបញ្ហា', 'ការបកស្រាយឧទាហរណ៍ជាក់ស្តែង', 'ទស្សនៈផ្ទាល់ខ្លួន'],
      suggestedMaterials: ['ប្លង់តែងសេចក្តីគំរូ', 'សន្លឹកក្រដាសតែងសេចក្តី'],
    },
  ],

  'ថ្នាក់ទី១១_ភាសាខ្មែរ': [
    {
      id: 'kh-11-1',
      chapter: 'ជំពូកទី១៖ អក្សរសិល្ប៍បុរាណ',
      lessonTitle: 'មេរៀនទី១៖ រឿងទុំទាវ (ភិក្ខុសោម)',
      subTopic: 'វិភាគសង្គមសក្តិភូមិ ស្នេហានិងទំនៀមទម្លាប់បុរាណ និងចរិតតួអង្គទុំ-ទាវ-អរជូន',
      keyConcepts: ['អំណាចនិងសិទ្ធិសេរីភាព', 'សោភ័ណភាពកំណាព្យបទពាក្យ ៧', 'តម្លៃអប់រំ'],
      suggestedMaterials: ['សៀវភៅកំណាព្យទុំទាវ', 'ប័ណ្ណកំណាព្យ'],
    },
  ],

  'ថ្នាក់ទី១២_ភាសាខ្មែរ': [
    {
      id: 'kh-12-1',
      chapter: 'ជំពូកទី១៖ អក្សរសិល្ប៍បុរាណជាន់ខ្ពស់',
      lessonTitle: 'មេរៀនទី១៖ រឿងរាមកេរ្តិ៍ខ្មែរ',
      subTopic: 'វិភាគទស្សនៈព្រះរាម ពិភេក និងក្រុងរាពណ៍ និងតម្លៃសីលធម៌នៃការប្រយុទ្ធរវាងធម៌និងអធម្ម',
      keyConcepts: ['វីរបុរសក្នុងអក្សរសិល្ប៍', 'សច្ចធម៌ និងភាពកតញ្ញូ', 'ឥទ្ធិពលសិល្បៈចម្លាក់ប្រាសាទ'],
      suggestedMaterials: ['ផ្ទាំងគំនូររឿងរាមកេរ្តិ៍វត្តព្រះកែវមរកត', 'សន្លឹកសម្រង់កំណាព្យ'],
    },
    {
      id: 'kh-12-2',
      chapter: 'ជំពូកទី២៖ តែងសេចក្តីប្រឡងបាក់ឌុប',
      lessonTitle: 'មេរៀនទី១៖ តែងសេចក្តីបែបពិភាក្សា និងប្រៀបធៀប',
      subTopic: 'យុទ្ធសាស្ត្រដេញដោលទស្សនៈស្រប និងទស្សនៈជំទាស់ ព្រមទាំងការសន្និដ្ឋានរួម',
      keyConcepts: ['គំនិតសំខាន់ក្នុងប្រធាន', 'អំណះអំណាងក្នុងប្រវត្តិសាស្ត្រនិងអក្សរសិល្ប៍', 'ការប្រើប្រាស់ពាក្យភ្ជាប់សេចក្តី'],
      suggestedMaterials: ['ប្រធានតែងសេចក្តីបាក់ឌុបឆ្នាំចាស់ៗ', 'កម្រងសុភាសិតខ្មែរ'],
    },
  ],

  'ថ្នាក់ទី១_ភាសាខ្មែរ': [
    {
      id: 'kh-1-1',
      chapter: 'ជំពូកទី១៖ ព្យញ្ជនៈខ្មែរ',
      lessonTitle: 'មេរៀនទី១៖ ព្យញ្ជនៈពួកអ (ក ខ គ ឃ ង)',
      subTopic: 'ការអាន ការសរសេរតាមគន្លង និងការប្រកបពាក្យងាយៗ',
      keyConcepts: ['រូបរាងតួអក្សរ', 'សូរព្យញ្ជនៈ', 'ការគូសបន្ទាត់តាមស្នាមចុច'],
      suggestedMaterials: ['ប័ណ្ណរូបភាពអក្សរ ក-ង', 'ដីសពណ៌ និងក្តារឆ្នួន'],
    },
    {
      id: 'kh-1-2',
      chapter: 'ជំពូកទី២៖ ស្រៈនិស្ស័យ',
      lessonTitle: 'មេរៀនទី១៖ ស្រៈ អា អិ អី អsynchronous',
      subTopic: 'ការផ្សំស្រៈជាមួយព្យញ្ជនៈពួកអ និងពួកអ៊',
      keyConcepts: ['សំឡេងស្រៈ', 'ការអានផ្សំសូរ'],
      suggestedMaterials: ['កាតស្រៈចម្រុះពណ៌', 'ចម្រៀងអក្ខរក្រម'],
    },
  ],

  // =================== វិទ្យាសាស្ត្រ និងសិក្សាសង្គម (SCIENCE & SOCIAL PRIMARY) ===================
  'ថ្នាក់ទី៥_វិទ្យាសាស្ត្រ': [
    {
      id: 'sci-5-1',
      chapter: 'ជំពូកទី១៖ ថាមពលអគ្គិសនី',
      lessonTitle: 'មេរៀនទី១៖ សៀគ្វីអគ្គិសនីងាយ',
      subTopic: 'ការតភ្ជាប់ថ្មពិល អំពូលភ្លើង កុងតាក់ និងខ្សែចម្លង',
      keyConcepts: ['សៀគ្វីបិទ-សៀគ្វីបើក', 'អង្គធាតុចម្លង និងអង្គធាតុអ៊ីសូឡង់'],
      suggestedMaterials: ['ថ្មពិល', 'អំពូលភ្លើងតូច', 'ខ្សែលួសទង់ដែង', 'ក្រដាសប្រាក់'],
    },
    {
      id: 'sci-5-2',
      chapter: 'ជំពូកទី២៖ ភាវរស់ និងបរិស្ថាន',
      lessonTitle: 'មេរៀនទី១៖ ខ្សែច្រវាក់អាហារក្នុងធម្មជាតិ',
      subTopic: 'អ្នកផលិត (រុក្ខជាតិ) អ្នកទទួលទាន និងអ្នកបំបែកធាតុ',
      keyConcepts: ['ថាមពលពីពន្លឺព្រះអាទិត្យ', 'តុល្យភាពអេកូឡូស៊ី'],
      suggestedMaterials: ['ផ្ទាំងគំនូរសត្វនិងរុក្ខជាតិ', 'កាតផ្គូផ្គងខ្សែច្រវាក់អាហារ'],
    },
  ],

  // =================== ផែនដី និងបរិស្ថានវិទ្យា (EARTH & ENVIRONMENT) ===================
  'ថ្នាក់ទី១០_ផែនដី': [
    {
      id: 'earth-10-1',
      chapter: 'ជំពូកទី១៖ ភូគព្ភវិទ្យា',
      lessonTitle: 'មេរៀនទី១៖ រចនាសម្ព័ន្ធខាងក្នុងនៃផែនដី និងប្លាកតិចតូនិច',
      subTopic: 'សំបកផែនដី ម៉ង់តូ ស្នូល និងចលនារំកិលនៃប្លាក (Tectonic Plates)',
      keyConcepts: ['បន្ទះប្លាករំកិលប៉ះគ្នា/ឃ្លាតចេញ', 'ការកកើតភ្នំភ្លើង និងរញ្ជួយដី'],
      suggestedMaterials: ['គំរូកាត់ផែនដី 3D', 'ផែនទីប្លាកតិចតូនិចពិភពលោក'],
    },
  ],

  // =================== ប្រវត្តិវិទ្យា (HISTORY) ===================
  'ថ្នាក់ទី១០_ប្រវត្តិវិទ្យា': [
    {
      id: 'his-10-1',
      chapter: 'ជំពូកទី១៖ អារ្យធម៌ខ្មែរបុរាណ',
      lessonTitle: 'មេរៀនទី១៖ អាណាចក្រភ្នំ និងចេនឡា',
      subTopic: 'ទីតាំងភូមិសាស្ត្រ នយោបាយ សេដ្ឋកិច្ចពាណិជ្ជកម្ម និងសាសនា',
      keyConcepts: ['កំពង់ផែអូរកែវ', 'ឥទ្ធិពលឥណ្ឌា', 'ប្រព័ន្ធធារាសាស្ត្រ'],
      suggestedMaterials: ['ផែនទីប្រវត្តិសាស្ត្រខ្មែរ', 'រូបថតបុរាណវត្ថុ'],
    },
  ],

  // =================== ភូមិវិទ្យា (GEOGRAPHY) ===================
  'ថ្នាក់ទី១០_ភូមិវិទ្យា': [
    {
      id: 'geo-10-1',
      chapter: 'ជំពូកទី១៖ ភូមិវិទ្យាកម្ពុជា',
      lessonTitle: 'មេរៀនទី១៖ ស្ថានភាពដី និងអាកាសធាតុកម្ពុជា',
      subTopic: 'ឥទ្ធិពលខ្យល់មូសុងវស្សា-ប្រាំង និងតំបន់ធនធានធម្មជាតិទាំង ៤',
      keyConcepts: ['តំបន់ទំនាបកណ្តាល', 'តំបន់បឹងទន្លេសាប', 'តំបន់ឆ្នេរ', 'តំបន់ខ្ពង់រាប'],
      suggestedMaterials: ['ផែនទីភូមិសាស្ត្ររូបវន្តកម្ពុជា', 'តារាងរបបទឹកភ្លៀង'],
    },
  ],

  // =================== សីលធម៌-ពលរដ្ឋវិទ្យា (CIVICS) ===================
  'ថ្នាក់ទី១០_សីលធម៌-ពលរដ្ឋ': [
    {
      id: 'civ-10-1',
      chapter: 'ជំពូកទី១៖ ច្បាប់ និងសង្គម',
      lessonTitle: 'មេរៀនទី១៖ រដ្ឋធម្មនុញ្ញ និងនីតិរដ្ឋ',
      subTopic: 'ច្បាប់កំពូលនៃព្រះរាជាណាចក្រកម្ពុជា សិទ្ធិ និងកាតព្វកិច្ចពលរដ្ឋ',
      keyConcepts: ['សិទ្ធិជាមូលដ្ឋាន', 'កាតព្វកិច្ចគោរពច្បាប់', 'ការបែងចែកអំណាចទាំងបី'],
      suggestedMaterials: ['សៀវភៅរដ្ឋធម្មនុញ្ញកម្ពុជា', 'ប័ណ្ណករណីសិក្សា (Case Studies)'],
    },
  ],

  // =================== ព័ត៌មានវិទ្យា (ICT & CODING) ===================
  'ថ្នាក់ទី១០_ព័ត៌មានវិទ្យា': [
    {
      id: 'ict-10-1',
      chapter: 'ជំពូកទី១៖ មូលដ្ឋានគ្រឹះកូដឌីង (Coding)',
      lessonTitle: 'មេរៀនទី១៖ ក្បួនដោះស្រាយ និងអថេរក្នុង Python (Variables & Logic)',
      subTopic: 'ប្រភេទអថេរ (int, float, string) និងលក្ខខណ្ឌ If-Else',
      keyConcepts: ['Algorithm', 'អថេរ និងតម្លៃ', 'លក្ខខណ្ឌតក្កវិជ្ជា boolean'],
      suggestedMaterials: ['កុំព្យូទ័រ/កូដ Python Online', 'ដ្យាក្រាមលំហូរ Flowchart'],
    },
  ],
};

export const OFFICIAL_CURRICULUM_LESSONS: Record<string, CurriculumLesson[]> = {
  ...mergeCurriculumDatasets(
    MATH_ALL_GRADES_CURRICULUM,
    COMPREHENSIVE_SUBJECTS_CURRICULUM,
    PRIMARY_CURRICULUM_LESSONS,
    LOWER_SEC_CURRICULUM_LESSONS,
    UPPER_SEC_CURRICULUM_LESSONS,
    ALL_CURRICULUM_LESSONS,
    SECONDARY_CURRICULUM_LESSONS,
    BASE_MANUAL_LESSONS
  ),
  ...MATH_ALL_GRADES_CURRICULUM,
};

// Helper function to find lessons for any grade and subject combination
export function getLessonsForGradeAndSubject(grade: string, subject: string): CurriculumLesson[] {
  // Normalize subject by stripping parentheses and extra tags
  const rawSubject = (subject || '').trim();
  const cleanSubject = rawSubject.split('(')[0].trim();

  // Keyword extraction for reliable curriculum matching
  let canonicalSubject = cleanSubject;
  if (rawSubject.includes('គណិត')) canonicalSubject = 'គណិតវិទ្យា';
  else if (rawSubject.includes('រូបវិទ្យា')) canonicalSubject = 'រូបវិទ្យា';
  else if (rawSubject.includes('គីមី')) canonicalSubject = 'គីមីវិទ្យា';
  else if (rawSubject.includes('ជីវវិទ្យា') || rawSubject.includes('ជីវៈ')) canonicalSubject = 'ជីវវិទ្យា';
  else if (rawSubject.includes('ភាសាខ្មែរ') || rawSubject.includes('អក្សរសាស្ត្រ') || rawSubject.includes('ខ្មែរ')) canonicalSubject = 'ភាសាខ្មែរ';
  else if (rawSubject.includes('ប្រវត្តិ')) canonicalSubject = 'ប្រវត្តិវិទ្យា';
  else if (rawSubject.includes('ភូមិវិទ្យា') || rawSubject.includes('ភូមិ')) canonicalSubject = 'ភូមិវិទ្យា';
  else if (rawSubject.includes('សីលធម៌') || rawSubject.includes('ពលរដ្ឋ')) canonicalSubject = 'សីលធម៌-ពលរដ្ឋវិទ្យា';
  else if (rawSubject.includes('ផែនដី')) canonicalSubject = 'ផែនដី និងបរិស្ថានវិទ្យា';
  else if (rawSubject.includes('អង់គ្លេស') || rawSubject.includes('English')) canonicalSubject = 'ភាសាអង់គ្លេស';
  else if (rawSubject.includes('ព័ត៌មានវិទ្យា') || rawSubject.includes('ICT') || rawSubject.includes('Coding') || rawSubject.includes('កុំព្យូទ័រ')) canonicalSubject = 'ព័ត៌មានវិទ្យា';
  else if (rawSubject.includes('សេដ្ឋកិច្ច')) canonicalSubject = 'សេដ្ឋកិច្ចវិទ្យា';
  else if (rawSubject.includes('គេហវិទ្យា') || rawSubject.includes('គេហ')) canonicalSubject = 'គេហវិទ្យា';
  else if (rawSubject.includes('វិទ្យាសាស្ត្រ និងសិក្សាសង្គម')) canonicalSubject = 'វិទ្យាសាស្ត្រ និងសិក្សាសង្គម';
  else if (rawSubject.includes('វិទ្យាសាស្ត្រ')) canonicalSubject = 'វិទ្យាសាស្ត្រ';
  else if (rawSubject.includes('សិក្សាសង្គម')) canonicalSubject = 'សិក្សាសង្គម';
  else if (rawSubject.includes('អប់រំកាយ') || rawSubject.includes('កីឡា') || rawSubject.includes('កាយវិការ')) canonicalSubject = 'អប់រំកាយ និងកីឡា';
  else if (rawSubject.includes('សិល្បៈ')) canonicalSubject = 'សិល្បៈ';

  // 1. Direct key match: prioritize stream-specific matches first (check សង្គម before វិទ្យាសាស្ត្រ because វិទ្យាសាស្ត្រសង្គម contains both)
  const isMathSubject = canonicalSubject === 'គណិតវិទ្យា';
  const candidateKeys = [
    `${grade}_${rawSubject}`,
    isMathSubject && rawSubject.includes('សង្គម') ? `${grade}_គណិតវិទ្យា (សង្គម)` : '',
    isMathSubject && !rawSubject.includes('សង្គម') && rawSubject.includes('វិទ្យាសាស្ត្រ')
      ? `${grade}_គណិតវិទ្យា (វិទ្យាសាស្ត្រ)`
      : '',
    `${grade}_${canonicalSubject}`,
    `${grade}_${cleanSubject}`,
  ].filter(Boolean);

  for (const k of candidateKeys) {
    if (OFFICIAL_CURRICULUM_LESSONS[k] && OFFICIAL_CURRICULUM_LESSONS[k].length > 0) {
      return OFFICIAL_CURRICULUM_LESSONS[k];
    }
  }

  // 2. Try matching subject keywords in existing keys for current grade
  for (const key of Object.keys(OFFICIAL_CURRICULUM_LESSONS)) {
    const [g, s] = key.split('_');
    if (g === grade && (canonicalSubject.includes(s) || s.includes(canonicalSubject) || cleanSubject.includes(s) || s.includes(cleanSubject))) {
      return OFFICIAL_CURRICULUM_LESSONS[key];
    }
  }

  // Determine current educational cycle (Primary, Lower Sec, Upper Sec)
  const isPrimary = PRIMARY_GRADES.includes(grade);
  const isLowerSec = LOWER_SECONDARY_GRADES.includes(grade);
  const isUpperSec = UPPER_SECONDARY_GRADES.includes(grade);

  // 3. Cycle-level fallback: Match within the same education level and pick the richest lesson set
  let bestCycleMatch: CurriculumLesson[] | null = null;
  for (const key of Object.keys(OFFICIAL_CURRICULUM_LESSONS)) {
    const [g, s] = key.split('_');
    const keyInSameCycle =
      (isPrimary && PRIMARY_GRADES.includes(g)) ||
      (isLowerSec && LOWER_SECONDARY_GRADES.includes(g)) ||
      (isUpperSec && UPPER_SECONDARY_GRADES.includes(g));

    if (keyInSameCycle && (canonicalSubject === s || canonicalSubject.includes(s) || s.includes(canonicalSubject))) {
      const lessons = OFFICIAL_CURRICULUM_LESSONS[key];
      if (!bestCycleMatch || lessons.length > bestCycleMatch.length) {
        bestCycleMatch = lessons;
      }
    }
  }
  if (bestCycleMatch && bestCycleMatch.length > 0) {
    return bestCycleMatch;
  }

  // 4. Cross-grade fallback across all grades for same subject, picking richest set
  let bestGlobalMatch: CurriculumLesson[] | null = null;
  for (const key of Object.keys(OFFICIAL_CURRICULUM_LESSONS)) {
    const [, s] = key.split('_');
    if (canonicalSubject === s || (canonicalSubject.length > 2 && (canonicalSubject.includes(s) || s.includes(canonicalSubject)))) {
      const lessons = OFFICIAL_CURRICULUM_LESSONS[key];
      if (!bestGlobalMatch || lessons.length > bestGlobalMatch.length) {
        bestGlobalMatch = lessons;
      }
    }
  }
  if (bestGlobalMatch && bestGlobalMatch.length > 0) {
    return bestGlobalMatch;
  }

  // 5. Generic MoEYS pedagogical lesson structure fallback
  return [
    {
      id: 'gen-1',
      chapter: 'ជំពូកទី១៖ មូលដ្ឋានគ្រឹះនៃមុខវិជ្ជា',
      lessonTitle: `មេរៀនទី១៖ សេចក្តីផ្តើមនៃ ${cleanSubject} (${grade})`,
      subTopic: `គោលគំនិតគ្រឹះ និយមន័យសំខាន់ៗ និងការអនុវត្តជាក់ស្តែង`,
      keyConcepts: ['និយមន័យគោល', 'លក្ខណៈសំខាន់ៗ', 'ការអនុវត្តក្នុងជីវភាពប្រចាំថ្ងៃ'],
      suggestedMaterials: ['សៀវភៅពុម្ពក្រសួងអប់រំ', 'ផ្ទាំងរូបភាពបង្ហាញ', 'សន្លឹកកិច្ចការពិភាក្សា'],
    },
    {
      id: 'gen-2',
      chapter: 'ជំពូកទី២៖ ចំណេះដឹង និងបំណិនស្នូល',
      lessonTitle: `មេរៀនទី២៖ ការវិភាគ និងដោះស្រាយលំហាត់ជាក់ស្តែង`,
      subTopic: `ការអនុវត្តរូបមន្ត ការគិតស៊ីជម្រៅ និងការធ្វើការងារជាក្រុម`,
      keyConcepts: ['វិធីសាស្ត្រវិភាគ', 'ជំហានដោះស្រាយ', 'ការឆ្លុះបញ្ចាំងលទ្ធផល'],
      suggestedMaterials: ['សន្លឹកកិច្ចការជាក្រុម', 'ប័ណ្ណសំណួរ-ចម្លើយ', 'តារាងវាយតម្លៃ'],
    },
  ];
}

/**
 * Returns a comprehensive list of detailed sub-topics/sections for any lesson,
 * across all subjects, grades, and lessons.
 */
export function getDetailedSubTopicsForLesson(
  lesson?: CurriculumLesson | null,
  fallbackLessonTitle?: string,
  grade?: string,
  subject?: string
): string[] {
  const items: string[] = [];

  const addUnique = (str: string) => {
    const trimmed = (str || '').trim();
    if (!trimmed) return;
    if (!items.includes(trimmed)) {
      items.push(trimmed);
    }
  };

  // 1. If explicit subTopicsList exists in the lesson, add them all first
  if (lesson?.subTopicsList && Array.isArray(lesson.subTopicsList) && lesson.subTopicsList.length > 0) {
    lesson.subTopicsList.forEach((st) => addUnique(st));
    if (items.length >= 2) {
      return items;
    }
  }

  // 2. Add the primary subTopic summary and parse granular parts
  if (lesson?.subTopic && lesson.subTopic.trim()) {
    const rawSub = lesson.subTopic.trim();

    // Split compound subtopics by commas, semicolons, colon, or "និង"
    const segments = rawSub
      .split(/[,;៖]|\s+(?:និង|ព្រមទាំង)\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3 && !s.startsWith('(') && !s.endsWith(')'));

    if (segments.length > 1) {
      segments.forEach((seg, i) => {
        if (!items.some((it) => it.includes(seg))) {
          addUnique(`ចំណុចទី ${i + 1} ៖ ${seg}`);
        }
      });
    }

    addUnique(rawSub);
  }

  // 3. Add key concepts as targeted learning topics
  if (lesson?.keyConcepts && Array.isArray(lesson.keyConcepts)) {
    lesson.keyConcepts.forEach((kc) => {
      const cleanKc = kc.trim();
      if (cleanKc && !items.some((it) => it.toLowerCase().includes(cleanKc.toLowerCase()))) {
        addUnique(`ខ្លឹមសារគន្លឹះ ៖ ${cleanKc}`);
      }
    });
  }

  // 4. Fallback or generic structured learning points
  const lTitle = lesson?.lessonTitle || fallbackLessonTitle || '';
  const cleanTitle = lTitle.replace(/^មេរៀនទី\d+៖?\s*/, '').trim() || 'មេរៀន';

  if (items.length < 2) {
    addUnique(`១. និយមន័យ និងគោលគំនិតគ្រឹះនៃ ${cleanTitle}`);
    addUnique(`២. ទ្រឹស្តីបទ រូបមន្ត និងលក្ខណៈសំខាន់ៗនៃ ${cleanTitle}`);
    addUnique(`៣. ឧទាហរណ៍ជាក់ស្តែង និងលំហាត់អនុវត្តន៍គំរូ`);
    addUnique(`៤. ការដោះស្រាយបញ្ហា និងសង្ខេបចំណេះដឹងគន្លឹះ`);
  }

  return items;
}

export const SUBTOPIC_SEPARATOR = ' | ';
export const MAX_SUBTOPICS_PER_SESSION = 2;

function khmerDigitsToAsciiSubTopic(str: string): string {
  const map: Record<string, string> = {
    '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
    '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9',
  };
  return str.replace(/[០-៩]/g, (d) => map[d] || d);
}

export function parseSelectedSubTopics(rawSubTopic?: string): string[] {
  if (!rawSubTopic || !rawSubTopic.trim()) return [];
  return rawSubTopic
    .split(SUBTOPIC_SEPARATOR)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getSubTopicLimitFromDuration(duration?: string): 1 | 2 {
  if (!duration) return 1;
  const ascii = khmerDigitsToAsciiSubTopic(duration);
  if (/2\s*ម៉ោង/.test(ascii)) return 2;
  const match = ascii.match(/(\d+)\s*នាទី/);
  if (match) {
    const mins = parseInt(match[1], 10);
    if (mins >= 75) return 2;
  }
  return 1;
}

export function getDurationForSubTopicCount(count: 1 | 2, currentDuration?: string): string {
  if (getSubTopicLimitFromDuration(currentDuration) === count && currentDuration) {
    return currentDuration;
  }
  if (count === 2) return '៩០ នាទី (២ ម៉ោងសិក្សាជាប់គ្នា)';
  return '៥០ នាទី';
}



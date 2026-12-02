import { ExamQuestionItem } from '@/types/exam';
import { PISA_SECTION_TITLE } from '@/lib/pisa-bank';

export interface OfficialPisaDocument {
  id: string;
  title: string;
  shortTitle: string;
  issuer: string;
  year: string;
  pageCount: number;
  pageCountLabel: string;
  category: 'គណិត-វិទ្យា-អំណាន' | 'វិភាគទិន្នន័យ & គម្រោង' | 'អំណាន (សៀវភៅគោល)';
  pdfUrl: string;
  downloadFileName: string;
  summary: string;
  highlights: string[];
}

export const OFFICIAL_PISA_DOCUMENTS: OfficialPisaDocument[] = [
  {
    id: 'pisa-doc-eqid-item-dev',
    title: 'សំណួរតេស្តកម្មវិធីអន្តរជាតិស្តីពីរង្វាយតម្លៃលទ្ធផលសិក្សារបស់សិស្ស (PISA)',
    shortTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    issuer: 'នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID) • ក្រសួងអប់រំ យុវជន និងកីឡា',
    year: '២០២៥',
    pageCount: 41,
    pageCountLabel: '៤១ ទំព័រ',
    category: 'គណិត-វិទ្យា-អំណាន',
    pdfUrl: '/assets/aistudio/1PISA_Item_development_69a1508e.pdf',
    downloadFileName: 'MoEYS_EQID_PISA_Item_Development_2025.pdf',
    summary:
      'ឯកសារផ្លូវការស្តីពីសេចក្តីណែនាំលេខ ០៥ អយក.សណន (ឆ្នាំ២០២៥) ការពង្រឹងការវាយតម្លៃស្តង់ដាតាមបែប PISA ក្របខណ្ឌវាយតម្លៃអំណាន គណិតវិទ្យា និងវិទ្យាសាស្ត្រ តារាងកម្រិតសមត្ថភាព (ក្រោម ១គ ដល់ កម្រិត ៦) ព្រមទាំងសំណួរគំរូ និងអត្រាកំណែផ្លូវការ។',
    highlights: [
      'សេចក្តីណែនាំលេខ ០៥ អយក.សណន (ឆ្នាំ២០២៥) ស្តីពីការអភិវឌ្ឍសំណួរតេស្តស្តង់ដាសាលា',
      'ក្របខណ្ឌ PISA ២០២២៖ អំណាន គណិតវិទ្យា (Formulate / Employ / Interpret) និងវិទ្យាសាស្ត្រ',
      'សំណួរគំរូផ្លូវការ៖ អត្រាប្តូរប្រាក់, ការដើរ, មាឌគូប, អាចម៍ផ្កាយ, ភ្លៀងអាស៊ីត, បណ្ណាល័យ ម័រលែន, កម្លាំងពលកម្ម',
      'តារាងកម្រិតពិន្ទុសមត្ថភាពផ្លូវការ (ក្រោម ១គ → កម្រិត ៦)',
    ],
  },
  {
    id: 'pisa-doc-eqid-adb',
    title: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA និងការវិភាគលទ្ធផលអប់រំកម្ពុជា (EQID / ADB)',
    shortTitle: 'PISA កម្ពុជា ២០១៧–២០២២ & គម្រោង (ADB)',
    issuer: 'នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID) • សហការជាមួយ ADB',
    year: '២០២៥',
    pageCount: 45,
    pageCountLabel: '៤៥ ទំព័រ',
    category: 'វិភាគទិន្នន័យ & គម្រោង',
    pdfUrl: '/assets/aistudio/1PISA_Item_development_ADB_00d45e75.pdf',
    downloadFileName: 'MoEYS_ADB_PISA_Item_Development_2025.pdf',
    summary:
      'ឯកសារបច្ចេកទេសវិភាគទិន្នន័យលទ្ធផលប្រឡងសញ្ញាបត្រមធ្យមសិក្សាទុតិយភូមិ (២០១៤–២០២៤) ការប្រៀបធៀប PISA-D ២០១៧ និង PISA ២០២២ របស់កម្ពុជា ធៀបនឹងអាស៊ាន និង OECD លទ្ធផលតេស្តអធិការកិច្ចថ្នាក់ទី១១ (២០២៣–២០២៤) និងដំណើរការតាក់តែងសំណួរ PISA។',
    highlights: [
      'លទ្ធផលប្រឡងបាក់ឌុបកម្ពុជា ២០១៤–២០២៤ (៣៧.៨% → ៧៩.០%)',
      'ការប្រៀបធៀប PISA-D ២០១៧ ធៀបនឹង PISA ២០២២ របស់កម្ពុជា អាស៊ាន និង OECD',
      'លទ្ធផលតេស្តអធិការកិច្ចថ្នាក់ទី១១ (២០២៣–២០២៤)៖ អំណាន ៥០.៤ · គណិត ៣៩.៥ · វិទ្យាសាស្ត្រ ៤២.១',
      'គោលការណ៍រៀបចំតារាងគម្រោងលម្អិត (Test Blueprint) និងដំណើរការសាកល្បងសំណួរ',
    ],
  },
  {
    id: 'pisa-doc-reading-handbook-2025',
    title: 'ឯកសារជំនួយស្មារតី៖ សំណួរតេស្តគំរូនៃកម្មវិធីអន្តរជាតិ PISA — អំណាន',
    shortTitle: 'ឯកសារជំនួយស្មារតី PISA អំណាន (មិថុនា ២០២៥)',
    issuer: 'ក្រសួងអប់រំ យុវជន និងកីឡា (EQID / GEIP) • ចុះហត្ថលេខា បណ្ឌិតសភាចារ្យ ហង់ជួន ណារ៉ុន',
    year: 'មិថុនា ២០២៥',
    pageCount: 82,
    pageCountLabel: '៨២ ទំព័រ',
    category: 'អំណាន (សៀវភៅគោល)',
    pdfUrl: '/assets/aistudio/1Reading-PISA-Sample-Items_d76939ab.pdf',
    downloadFileName: 'MoEYS_GEIP_Reading_PISA_Sample_Items_June_2025.pdf',
    summary:
      'សៀវភៅជំនួយស្មារតីផ្លូវការរបស់ក្រសួងអប់រំ យុវជន និងកីឡា (០៤ មិថុនា ២០២៥) ប្រមូលផ្តុំ ៨ មេរៀន/អត្ថបទគំរូអំណាន PISA ពេញលេញ ជាមួយមគ្គុទ្ទេសក៍ដាក់ពិន្ទុ OECD (Full / Partial / No Credit) និងការពិពណ៌នាកម្រិតសមត្ថភាពអំណាន ១គ ដល់ ៦។',
    highlights: [
      '៨ អត្ថបទគំរូផ្លូវការ៖ ជំងឺគ្រុនផ្តាសាយ ACOL, គំនូរលើជញ្ជាំងអគារ, ប៉ូលីស (DNA), អំណោយ',
      'អង្គការផ្លែនអន្តរជាតិ, ច្បាប់ថ្មី, អាម៉ាន់ដា និង ឌុច, ចៅក្រមយុត្តិធម៌',
      'អត្រាកំណែលម្អិតតាមស្តង់ដា OECD (ពិន្ទុពេញ · ពិន្ទុខ្លះ · គ្មានពិន្ទុ) និងភាគរយសិស្សឆ្លើយត្រូវ',
      'ការពិពណ៌នាលម្អិតនៃកម្រិតសមត្ថភាពអំណាន PISA (កម្រិត ១គ ដល់ កម្រិត ៦)',
    ],
  },
];

export interface PisaProficiencyRow {
  level: string;
  readingScienceRange: string;
  mathRange: string;
  meaningKh: string;
  isBaseline?: boolean;
}

export const PISA_PROFICIENCY_TABLES: PisaProficiencyRow[] = [
  {
    level: 'កម្រិត ៦',
    readingScienceRange: '≥ 698.32',
    mathRange: '≥ 669.30',
    meaningKh: 'កម្រិតខ្ពស់បំផុត៖ វិភាគ សំយោគ និងបង្កើតគំរូដោះស្រាយបញ្ហាស្មុគស្មាញ និងមិនធ្លាប់ជួប',
  },
  {
    level: 'កម្រិត ៥',
    readingScienceRange: '625.61 – < 698.32',
    mathRange: '606.99 – < 669.30',
    meaningKh: 'កម្រិតស៊ីជម្រៅ៖ អភិវឌ្ឍ និងប្រើគំរូគណិត/វិទ្យាសាស្ត្រ វាយតម្លៃភស្តុតាងយ៉ាងល្អិតល្អន់',
  },
  {
    level: 'កម្រិត ៤',
    readingScienceRange: '552.89 – < 625.61',
    mathRange: '544.68 – < 606.99',
    meaningKh: 'កម្រិតខ្ពស់៖ ដោះស្រាយបញ្ហាច្រើនជំហាន ផ្សារភ្ជាប់ទិន្នន័យ និងបកស្រាយការសន្និដ្ឋាន',
  },
  {
    level: 'កម្រិត ៣',
    readingScienceRange: '480.18 – < 552.89',
    mathRange: '482.38 – < 544.68',
    meaningKh: 'កម្រិតមធ្យម៖ អនុវត្តនីតិវិធីច្បាស់លាស់ និងបកស្រាយព័ត៌មានពីប្រភពចម្រុះ',
  },
  {
    level: 'កម្រិត ២ (មូលដ្ឋាន)',
    readingScienceRange: '407.47 – < 480.18',
    mathRange: '420.07 – < 482.38',
    meaningKh: 'កម្រិតមូលដ្ឋានអប្បបរមា (Baseline OECD)៖ អាចអនុវត្តចំណេះដឹងក្នុងជីវិតប្រចាំថ្ងៃ',
    isBaseline: true,
  },
  {
    level: 'កម្រិត ១ក',
    readingScienceRange: '334.75 – < 407.47',
    mathRange: '357.77 – < 420.07',
    meaningKh: 'ក្រោមមូលដ្ឋាន៖ ដោះស្រាយកិច្ចការសាមញ្ញដែលមានព័ត៌មានបង្ហាញច្បាស់លាស់',
  },
  {
    level: 'កម្រិត ១ខ',
    readingScienceRange: '262.04 – < 334.75',
    mathRange: '295.16 – < 357.77',
    meaningKh: 'កម្រិតដំបូង៖ ស្វែងរកព័ត៌មានផ្ទាល់ខ្លីៗ ឬធ្វើប្រមាណវិធីមួយជំហានងាយៗ',
  },
  {
    level: 'កម្រិត ១គ',
    readingScienceRange: '189.33 – < 262.04',
    mathRange: '233.17 – < 295.16',
    meaningKh: 'កម្រិតទាបបំផុត៖ យល់ន័យពាក្យ ឬប្រយោគខ្លីៗសាមញ្ញបំផុត',
  },
  {
    level: 'ក្រោម ១គ',
    readingScienceRange: '< 189.33',
    mathRange: '< 233.17',
    meaningKh: 'មិនទាន់សម្រេចកម្រិតអប្បបរមា ១គ',
  },
];

export interface CambodiaPisaBenchmark {
  domain: string;
  pisaD2017: number;
  pisa2022: number;
  delta: number;
  level2Plus2017: string;
  level2Plus2022: string;
  aseanAvg: number;
  oecdAvg: number;
  g11Inspection2024: string;
}

export const CAMBODIA_PISA_BENCHMARKS: CambodiaPisaBenchmark[] = [
  {
    domain: 'អំណាន (Reading)',
    pisaD2017: 321,
    pisa2022: 329,
    delta: 8,
    level2Plus2017: '៧.៥%',
    level2Plus2022: '៧.៩%',
    aseanAvg: 404,
    oecdAvg: 476,
    g11Inspection2024: '៥០.៤',
  },
  {
    domain: 'គណិតវិទ្យា (Mathematics)',
    pisaD2017: 325,
    pisa2022: 336,
    delta: 11,
    level2Plus2017: '៩.៩%',
    level2Plus2022: '១២.០%',
    aseanAvg: 418,
    oecdAvg: 472,
    g11Inspection2024: '៣៩.៥',
  },
  {
    domain: 'វិទ្យាសាស្ត្រ (Science)',
    pisaD2017: 330,
    pisa2022: 347,
    delta: 17,
    level2Plus2017: '៥.២%',
    level2Plus2022: '១០.៤%',
    aseanAvg: 424,
    oecdAvg: 485,
    g11Inspection2024: '៤២.១',
  },
];

export const PISA_DIRECTIVE_05_POINTS: string[] = [
  'សេចក្តីណែនាំលេខ ០៥ អយក.សណន (ឆ្នាំ២០២៥) តម្រូវឱ្យគ្រឹះស្ថានមធ្យមសិក្សាពង្រឹងការតាក់តែងសំណួរតេស្តស្តង់ដាសាលាដោយបញ្ចូលគំរូសំណួរ PISA ដើម្បីវាស់ស្ទង់សមត្ថភាពអនុវត្តក្នុងជីវិតពិត។',
  'គណិតវិទ្យា PISA វាស់ស្ទង់ដំណើរការ ៣៖ បង្កើតជាលំនាំបញ្ហាគណិតវិទ្យា (Formulate), អនុវត្តក្នុងជីវភាពរស់នៅ (Employ), និងបកស្រាយ/វាយតម្លៃ (Interpret & Evaluate) លើខ្លឹមសារ ៤៖ បរិមាណ, ភាពមិនច្បាស់ និងទិន្នន័យ, បម្រែបម្រួល និងទំនាក់ទំនង, លំហ និងទ្រង់ទ្រាយ។',
  'វិទ្យាសាស្ត្រ PISA វាស់ស្ទង់សមត្ថភាព ៣៖ ពន្យល់បាតុភូតតាមបែបវិទ្យាសាស្ត្រ, បកស្រាយទិន្នន័យ និងភស្តុតាងតាមបែបវិទ្យាសាស្ត្រ, និងវាយតម្លៃ និងច្នៃប្រឌិតគំនិតរិះរកតាមបែបវិទ្យាសាស្ត្រ។',
  'អំណាន PISA វាស់ស្ទង់ដំណើរការ ៣៖ ស្វែងរកព័ត៌មាន (Locate Information), យល់អត្ថន័យ (Understand), និងវាយតម្លៃ និងឆ្លុះបញ្ចាំង (Evaluate and Reflect) លើអត្ថបទទោល និងអត្ថបទចម្រុះ។',
];

export type OfficialPisaSubjectFilter = 'គណិតវិទ្យា' | 'រូបវិទ្យា' | 'គីមីវិទ្យា' | 'អំណាន';

export interface OfficialPisaSamplePreset {
  id: string;
  subjectTag: OfficialPisaSubjectFilter;
  gradeRecommendation: string;
  sourceDocTitle: string;
  sourcePageRef: string;
  titleKh: string;
  item: Omit<ExamQuestionItem, 'id' | 'orderLabel'>;
}

export const OFFICIAL_PISA_SAMPLE_ITEMS: OfficialPisaSamplePreset[] = [
  // 1. Math — Exchange Rate (អត្រាប្តូរប្រាក់)
  {
    id: 'moeys-pisa-math-exchange-rate',
    subjectTag: 'គណិតវិទ្យា',
    gradeRecommendation: 'ថ្នាក់ទី៧ – ទី៩',
    sourceDocTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    sourcePageRef: 'ទំព័រ ២៣–២៥',
    titleKh: 'អត្រាប្តូរប្រាក់ (Exchange Rate — SGD / ZAR)',
    item: {
      code: 'PISA-M-EXCH-01',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'បរិមាណ (Quantity) — អត្រាប្តូរប្រាក់ និងសមាមាត្រ',
      chapterLesson: 'PISA គណិតវិទ្យា (EQID)',
      learningOutcome: 'អនុវត្តសមាមាត្រ ការគុណ ការចែក និងការវិភាគបម្រែបម្រួលអត្រាប្តូរប្រាក់ក្នុងជីវភាពប្រចាំថ្ងៃ',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'មធ្យម',
      durationMinutes: 15,
      points: 15,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'ផ្ទាល់ខ្លួន (Personal)',
      pisaCompetency: 'អនុវត្តក្នុងជីវភាពរស់នៅ (Employ) & បកស្រាយ/វាយតម្លៃ (Interpret & Evaluate)',
      pisaLevel: 'កម្រិត ២ – កម្រិត ៤ (៤០៦–៥៨៦ ពិន្ទុ)',
      contextPassage:
        'ម៉ីលីង (Mei-Ling) មកពីប្រទេសសិង្ហបុរី បានរៀបចំខ្លួនទៅសិក្សាផ្លាស់ប្តូរនៅប្រទេសអាហ្វ្រិកខាងត្បូងរយៈពេល ៣ ខែ។ នាងត្រូវប្តូរប្រាក់ដុល្លារសិង្ហបុរី ($\\mathrm{SGD}$) ទៅជាប្រាក់រ៉ង់អាហ្វ្រិកខាងត្បូង ($\\mathrm{ZAR}$)។ មុនចេញដំណើរ អត្រាប្តូរប្រាក់គឺ $1\\ \\mathrm{SGD} = 4.2\\ \\mathrm{ZAR}$។ ក្រោយរយៈពេល ៣ ខែ ពេលនាងត្រឡប់មកវិញ អត្រាប្តូរប្រាក់បានប្តូរទៅជា $1\\ \\mathrm{SGD} = 4.0\\ \\mathrm{ZAR}$។',
      prompt: 'ដោយផ្អែកលើស្ថានភាពអត្រាប្តូរប្រាក់ខាងលើ ចូរដោះស្រាយសំណួរខាងក្រោម៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'ម៉ីលីង បានប្តូរប្រាក់ $3000\\ \\mathrm{SGD}$ ទៅជាប្រាក់រ៉ង់អាហ្វ្រិកខាងត្បូងតាមអត្រា $1\\ \\mathrm{SGD} = 4.2\\ \\mathrm{ZAR}$។ តើនាងទទួលបានប្រាក់ប៉ុន្មាន $\\mathrm{ZAR}$? (កម្រិត ១ក)',
          points: 4,
          solutionSteps: [
            'ប្រាក់រ៉ង់ដែលទទួលបាន $= 3000 \\times 4.2 = 12\\,600\\ \\mathrm{ZAR}$ (ពិន្ទុ ៤)',
          ],
          finalAnswer: '$12\\,600\\ \\mathrm{ZAR}$',
        },
        {
          subLabel: 'ខ.',
          prompt: 'ពេលត្រឡប់មកសិង្ហបុរីវិញ ម៉ីលីង នៅសល់ប្រាក់ $3900\\ \\mathrm{ZAR}$ ហើយនាងប្តូរវាទៅជាប្រាក់ $\\mathrm{SGD}$ វិញតាមអត្រាថ្មី $1\\ \\mathrm{SGD} = 4.0\\ \\mathrm{ZAR}$។ តើនាងទទួលបានប្រាក់ប៉ុន្មាន $\\mathrm{SGD}$? (កម្រិត ២)',
          points: 5,
          solutionSteps: [
            'ប្រាក់ដុល្លារសិង្ហបុរីដែលទទួលបាន $= \\frac{3900}{4.0} = 975\\ \\mathrm{SGD}$ (ពិន្ទុ ៥)',
          ],
          finalAnswer: '$975\\ \\mathrm{SGD}$',
        },
        {
          subLabel: 'គ.',
          prompt: 'តើការផ្លាស់ប្តូរអត្រាប្តូរប្រាក់ពី $4.2\\ \\mathrm{ZAR}$ មក $4.0\\ \\mathrm{ZAR}$ ក្នុង $1\\ \\mathrm{SGD}$ ផ្តល់ផលចំណេញដល់ម៉ីលីងដែរឬទេ នៅពេលនាងប្តូរប្រាក់ $\\mathrm{ZAR}$ ត្រឡប់ទៅជា $\\mathrm{SGD}$ វិញ? ចូរពន្យល់ដោយបង្ហាញការគណនាប្រៀបធៀប។ (កម្រិត ៤)',
          points: 6,
          solutionSteps: [
            'បើប្រើអត្រាចាស់ $4.2\\ \\mathrm{ZAR}$ នោះប្រាក់ $3900\\ \\mathrm{ZAR}$ ប្តូរបាន $\\frac{3900}{4.2} \\approx 928.57\\ \\mathrm{SGD}$ (ពិន្ទុ ៣)',
            'បើប្រើអត្រាថ្មី $4.0\\ \\mathrm{ZAR}$ នាងទទួលបាន $975\\ \\mathrm{SGD}$ ដែលច្រើនជាងមុន $975 - 928.57 \\approx 46.43\\ \\mathrm{SGD}$ (ពិន្ទុ ២)',
            'សន្និដ្ឋាន៖ ផ្តល់ផលចំណេញដល់ម៉ីលីង ព្រោះតម្លៃប្រាក់រ៉ង់ឡើងថ្លៃជាងមុនធៀបនឹងដុល្លារសិង្ហបុរី (ពិន្ទុ ១)',
          ],
          finalAnswer: 'ផ្តល់ផលចំណេញ (ចំណេញប្រមាណ $46.43\\ \\mathrm{SGD}$)',
        },
      ],
      solutionSteps: [
        'ក. គណនាប្រាក់ $\\mathrm{ZAR}$៖ $3000 \\times 4.2 = 12\\,600\\ \\mathrm{ZAR}$ (ពិន្ទុ ៤)',
        'ខ. គណនាប្រាក់ $\\mathrm{SGD}$៖ $\\frac{3900}{4.0} = 975\\ \\mathrm{SGD}$ (ពិន្ទុ ៥)',
        'គ. ប្រៀបធៀបអត្រា៖ បើប្រើអត្រា $4.2$ បាន $\\frac{3900}{4.2} \\approx 928.57\\ \\mathrm{SGD}$។ ដោយសារ $975 > 928.57$ (ចំណេញ $\\approx 46.43\\ \\mathrm{SGD}$) ដូច្នេះការធ្លាក់ចុះអត្រាពី $4.2$ មក $4.0$ ផ្តល់ផលចំណេញដល់ម៉ីលីង (ពិន្ទុ ៦)',
      ],
      finalAnswer: 'ដូចនេះ ក. $12\\,600\\ \\mathrm{ZAR}$, ខ. $975\\ \\mathrm{SGD}$, និង គ. ផ្តល់ផលចំណេញប្រមាណ $46.43\\ \\mathrm{SGD}$ ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពគណនាអត្រាប្តូរប្រាក់ និងការវិភាគផលប៉ះពាល់នៃបម្រែបម្រួលអត្រាប្តូរប្រាក់តាមស្តង់ដា PISA (MoEYS EQID)។',
      rubricTiers: [
        { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'ឆ្លើយត្រូវទាំង ៣ ចំណុច ព្រមទាំងពន្យល់ការប្រៀបធៀបចំណុច គ. បានសមហេតុផល។' },
        { scoreValue: 9, label: 'ពិន្ទុមធ្យម (៩)', criteria: 'គណនាត្រូវចំណុច ក. និង ខ. ប៉ុន្តែពន្យល់ចំណុច គ. មិនទាន់ពេញលេញ។' },
        { scoreValue: 4, label: 'ពិន្ទុតិច (៤)', criteria: 'គណនាត្រូវតែចំណុច ក. ($12\\,600\\ \\mathrm{ZAR}$)។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយខុសទាំងស្រុង ឬមិនឆ្លើយ។' },
      ],
    },
  },

  // 2. Math — Walking (ការដើរ n/P = 140)
  {
    id: 'moeys-pisa-math-walking',
    subjectTag: 'គណិតវិទ្យា',
    gradeRecommendation: 'ថ្នាក់ទី៧ – ទី៩',
    sourceDocTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    sourcePageRef: 'ទំព័រ ២៦–២៧',
    titleKh: 'ការដើរ (Walking — រូបមន្ត n/P = 140)',
    item: {
      code: 'PISA-M-WALK-02',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'បម្រែបម្រួល និងទំនាក់ទំនង (Change and Relationships) — សមីការ និងផលធៀប',
      chapterLesson: 'PISA គណិតវិទ្យា (EQID)',
      learningOutcome: 'ជំនួសតម្លៃអញ្ញាតក្នុងរូបមន្តពិជគណិត ដោះស្រាយរកប្រវែងជំហាន និងគណនាល្បឿនដើរ',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'អនុវត្ត',
      difficulty: 'លំបាក',
      durationMinutes: 12,
      points: 10,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'ផ្ទាល់ខ្លួន (Personal)',
      pisaCompetency: 'អនុវត្តក្នុងជីវភាពរស់នៅ (Employ)',
      pisaLevel: 'កម្រិត ៥ (៦១១ ពិន្ទុ)',
      contextPassage:
        'ចំពោះមនុស្សប្រុស ទំនាក់ទំនងរវាងចំនួនជំហានក្នុងមួយនាទី $n$ និងប្រវែងជំហាន $P$ (គិតជាម៉ែត្រ) ត្រូវបានផ្តល់ដោយរូបមន្តប្រហែល៖ $\\frac{n}{P} = 140$។',
      prompt: 'ប្រសិនបើលោក ដារ៉ា ដើរបាន $70$ ជំហានក្នុងមួយនាទី៖\nក. ចូរគណនាប្រវែងជំហាន $P$ របស់គាត់គិតជាម៉ែត្រ និងជាសង់ទីម៉ែត្រ។\nខ. ប្រសិនបើលោក សុខា មានប្រវែងជំហាន $P = 0.80\\ \\mathrm{m}$ តើគាត់ដើរក្នុងល្បឿនប៉ុន្មានម៉ែត្រក្នុងមួយនាទី ($\\mathrm{m/min}$)?',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'គណនាប្រវែងជំហាន $P$ របស់លោក ដារ៉ា ($n = 70$)។',
          points: 4,
          solutionSteps: [
            'ជំនួស $n = 70$ ក្នុងរូបមន្ត $\\frac{n}{P} = 140 \\Rightarrow \\frac{70}{P} = 140$ (ពិន្ទុ ២)',
            'ទាញបាន $P = \\frac{70}{140} = 0.5\\ \\mathrm{m} = 50\\ \\mathrm{cm}$ (ពិន្ទុ ២)',
          ],
          finalAnswer: '$P = 0.5\\ \\mathrm{m}$ (ឬ $50\\ \\mathrm{cm}$)',
        },
        {
          subLabel: 'ខ.',
          prompt: 'គណនាល្បឿនដើររបស់លោក សុខា ($P = 0.80\\ \\mathrm{m}$) គិតជា $\\mathrm{m/min}$។',
          points: 6,
          solutionSteps: [
            'រកចំនួនជំហានក្នុង ១ នាទី៖ $\\frac{n}{0.80} = 140 \\Rightarrow n = 140 \\times 0.80 = 112$ ជំហាន/នាទី (ពិន្ទុ ៣)',
            'ចម្ងាយដើរក្នុង ១ នាទី៖ $v = n \\times P = 112 \\times 0.80 = 89.6\\ \\mathrm{m/min}$ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$89.6\\ \\mathrm{m/min}$',
        },
      ],
      solutionSteps: [
        'ក. ពី $\\frac{n}{P} = 140$ ដោយ $n = 70$ នាំឱ្យ $\\frac{70}{P} = 140 \\Rightarrow P = \\frac{70}{140} = 0.5\\ \\mathrm{m} = 50\\ \\mathrm{cm}$ (ពិន្ទុ ៤)',
        'ខ. ដោយ $P = 0.80\\ \\mathrm{m}$ នាំឱ្យ $n = 140 \\times 0.80 = 112$ ជំហាន/នាទី (ពិន្ទុ ៣)',
        'ល្បឿនដើរក្នុង ១ នាទី៖ $v = 112 \\times 0.80 = 89.6\\ \\mathrm{m/min}$ (ពិន្ទុ ៣)',
      ],
      finalAnswer: 'ដូចនេះ ក. $P = 0.5\\ \\mathrm{m}$ ($50\\ \\mathrm{cm}$) និង ខ. ល្បឿនដើរគឺ $89.6\\ \\mathrm{m/min}$ ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពអនុវត្តរូបមន្តពិជគណិត និងការផ្សារភ្ជាប់អញ្ញាតច្រើនជំហានតាមគំរូតេស្ត PISA ផ្លូវការ។',
      rubricTiers: [
        { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនាត្រូវទាំងប្រវែងជំហាន $0.5\\ \\mathrm{m}$ និងល្បឿន $89.6\\ \\mathrm{m/min}$។' },
        { scoreValue: 7, label: 'ពិន្ទុមធ្យម (៧)', criteria: 'រកឃើញ $P = 0.5\\ \\mathrm{m}$ និង $n = 112$ ប៉ុន្តែភ្លេចគុណនឹង $0.80$ ដើម្បីរកល្បឿន។' },
        { scoreValue: 4, label: 'ពិន្ទុតិច (៤)', criteria: 'ដោះស្រាយត្រូវតែចំណុច ក. ($P = 0.5\\ \\mathrm{m}$)។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង។' },
      ],
    },
  },

  // 3. Math — Cube Volume (មាឌគូប)
  {
    id: 'moeys-pisa-math-cube-volume',
    subjectTag: 'គណិតវិទ្យា',
    gradeRecommendation: 'ថ្នាក់ទី៨ – ទី១០',
    sourceDocTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    sourcePageRef: 'ទំព័រ ២៨',
    titleKh: 'មាឌគូប និងការបំប្លែងខ្នាត (1 m³ → 1 cm³)',
    item: {
      code: 'PISA-M-CUBE-03',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'លំហ និងទ្រង់ទ្រាយ (Space and Shape) — មាឌសូលីត និងការបំប្លែងខ្នាត',
      chapterLesson: 'PISA គណិតវិទ្យា (EQID)',
      learningOutcome: 'វិភាគការរក្សាមាឌ និងបំប្លែងខ្នាតមាឌពីម៉ែត្រគូបទៅសង់ទីម៉ែត្រគូប និងប្រវែងទៅគីឡូម៉ែត្រ',
      curriculumAlignment: 'standard',
      format: 'mcq',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'មធ្យម',
      durationMinutes: 8,
      points: 6,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
      pisaCompetency: 'បង្កើតជាលំនាំបញ្ហាគណិតវិទ្យា (Formulate)',
      pisaLevel: 'កម្រិត ៣ (៤៩៥ ពិន្ទុ)',
      contextPassage:
        'គេមានគូបធំមួយមានមាឌ $1\\ \\mathrm{m}^3$។ គេកាត់គូបធំនោះជាគូបតូចៗដែលមានទ្រនុង (ជ្រុង) ប្រវែង $1\\ \\mathrm{cm}$ ស្មើៗគ្នា រួចយកគូបតូចៗទាំងអស់មកតម្រៀបបន្តគ្នាជាជួរត្រង់តែមួយ បង្កើតបានជាព្រីសត្រង់ដ៏វែងមួយ។',
      prompt: 'តើសេចក្តីថ្លែងការណ៍ណាមួយខាងក្រោមដែលត្រឹមត្រូវទាំងស្រុងអំពីព្រីសត្រង់ថ្មីនោះ?',
      mcqOptions: [
        {
          label: 'ក',
          text: 'មាឌព្រីសត្រង់ធំជាងមាឌគូបដើម $100$ ដង ហើយបណ្តោយវាស្មើ $100\\ \\mathrm{m}$។',
          isCorrect: false,
          analysis: 'សិស្សភាន់ច្រឡំថាការកាត់រូបធ្វើឱ្យមាឌកើនឡើង និងគិតថា $1\\ \\mathrm{m}^3 = 100\\ \\mathrm{cm}^3$។',
        },
        {
          label: 'ខ',
          text: 'មាឌព្រីសត្រង់ស្មើនឹងមាឌគូបដើម ($1\\ \\mathrm{m}^3$) ហើយបណ្តោយវាស្មើ $10\\ \\mathrm{km}$។',
          isCorrect: true,
          analysis: 'ត្រឹមត្រូវ! មាឌមិនប្រែប្រួលទេ ($1\\ \\mathrm{m}^3 = 100^3\\ \\mathrm{cm}^3 = 1\\,000\\,000\\ \\mathrm{cm}^3$)។ ពេលតម្រៀបជួរ ប្រវែងសរុប $= 1\\,000\\,000\\ \\mathrm{cm} = 10\\,000\\ \\mathrm{m} = 10\\ \\mathrm{km}$។',
        },
        {
          label: 'គ',
          text: 'មាឌព្រីសត្រង់ស្មើនឹងមាឌគូបដើម ហើយបណ្តោយវាស្មើ $1\\ \\mathrm{km}$។',
          isCorrect: false,
          analysis: 'សិស្សបំប្លែងខ្នាតខុសមួយខ្ទង់សូន្យ ($1\\,000\\,000\\ \\mathrm{cm}$ បំប្លែងទៅជា $1\\ \\mathrm{km}$ ជំនួសឱ្យ $10\\ \\mathrm{km}$)។',
        },
        {
          label: 'ឃ',
          text: 'មាឌព្រីសត្រង់តូចជាងមាឌគូបដើម ហើយបណ្តោយវាស្មើ $100\\ \\mathrm{km}$។',
          isCorrect: false,
          analysis: 'សិស្សមិនទាន់យល់ច្បាស់ពីគោលការណ៍រក្សាមាឌ និងទំនាក់ទំនង $1\\ \\mathrm{km} = 100\\,000\\ \\mathrm{cm}$។',
        },
      ],
      solutionSteps: [
        'គោលការណ៍រក្សាមាឌ៖ មាឌសរុបនៃគូបតូចៗទាំងអស់ស្មើនឹងមាឌគូបដើម $1\\ \\mathrm{m}^3$ (ពិន្ទុ ២)',
        'បំប្លែងខ្នាតមាឌ៖ $1\\ \\mathrm{m}^3 = (100\\ \\mathrm{cm})^3 = 1\\,000\\,000\\ \\mathrm{cm}^3$ ដូច្នេះមានគូបតូចចំនួន $1\\,000\\,000$ គូប (ពិន្ទុ ២)',
        'ប្រវែងព្រីសត្រង់ $= 1\\,000\\,000 \\times 1\\ \\mathrm{cm} = 10\\,000\\ \\mathrm{m} = 10\\ \\mathrm{km}$ (ពិន្ទុ ២)',
      ],
      finalAnswer: 'ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ ខ. មាឌស្មើ $1\\ \\mathrm{m}^3$ និងបណ្តោយ $10\\ \\mathrm{km}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការយល់ដឹងអំពីការរក្សាមាឌ និងការបំប្លែងខ្នាតត្រីវិមាត្រតាមសំណួរគំរូ PISA របស់ MoEYS។',
      rubricTiers: [
        { scoreValue: 6, label: 'ពិន្ទុពេញ (៦)', criteria: 'ជ្រើសរើសចម្លើយ ខ. ត្រឹមត្រូវ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬមិនជ្រើសរើស។' },
      ],
    },
  },

  // 4. Physics — Meteoroids and Craters (អាចម៍ផ្កាយ និងរណ្តៅអាចម៍ផ្កាយ)
  {
    id: 'moeys-pisa-physics-meteoroids',
    subjectTag: 'រូបវិទ្យា',
    gradeRecommendation: 'ថ្នាក់ទី៩ – ទី១១',
    sourceDocTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    sourcePageRef: 'ទំព័រ ៣១',
    titleKh: 'អាចម៍ផ្កាយ និងរណ្តៅអាចម៍ផ្កាយ (កម្លាំងទំនាញផែនដី)',
    item: {
      code: 'PISA-P-METEOR-04',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'ប្រព័ន្ធផែនដី និងលំហ — កម្លាំងទំនាញសកល និងចលនា',
      chapterLesson: 'PISA វិទ្យាសាស្ត្រ/រូបវិទ្យា (EQID)',
      learningOutcome: 'ពន្យល់មូលហេតុដែលល្បឿនអាចម៍ផ្កាយកើនឡើងនៅពេលធ្លាក់ចូលជិតផែនដីដោយប្រើច្បាប់ទំនាញសកល',
      curriculumAlignment: 'standard',
      format: 'mcq',
      cognitiveLevel: 'យល់',
      difficulty: 'មធ្យម',
      durationMinutes: 6,
      points: 5,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
      pisaCompetency: 'ពន្យល់បាតុភូតតាមបែបវិទ្យាសាស្ត្រ',
      pisaLevel: 'កម្រិត ២ (៤៨៣ ពិន្ទុ)',
      contextPassage:
        'ដុំថ្មនៅក្នុងលំហដែលជិតចូលមកក្នុងបរិយាកាសផែនដីត្រូវបានគេហៅថា អាចម៍ផ្កាយ (Meteoroids)។ នៅពេលដែលអាចម៍ផ្កាយធ្វើដំណើរឆ្លងកាត់បរិយាកាសផែនដី វាកើនកម្តៅ និងបញ្ចេញពន្លឺភ្លឺច្បាស់។ អាចម៍ផ្កាយភាគច្រើនឆេះអស់មុនពេលធ្លាក់ដល់ផ្ទៃផែនដី ប៉ុន្តែអាចម៍ផ្កាយធំៗអាចធ្លាក់បុកផ្ទៃផែនដីបង្កើតជារណ្តៅអាចម៍ផ្កាយ (Crater)។',
      prompt: 'នៅពេលអាចម៍ផ្កាយធ្វើដំណើរចូលកាន់តែជិតផែនដី ល្បឿនរបស់វាកាន់តែកើនឡើង។ ហេតុអ្វីបានជាកើតមានបាតុភូតនេះ?',
      mcqOptions: [
        {
          label: 'ក',
          text: 'អាចម៍ផ្កាយត្រូវបានរុញច្រានដោយពន្លឺព្រះអាទិត្យ។',
          isCorrect: false,
          analysis: 'សម្ពាធវិទ្យុសកម្មព្រះអាទិត្យតូចខ្លាំងណាស់ និងមិនមែនជាមូលហេតុនៃការបង្កើនល្បឿនឆ្ពោះមកផែនដីទេ។',
        },
        {
          label: 'ខ',
          text: 'អាចម៍ផ្កាយត្រូវបានទាញដោយរង្វិលជុំវិញខ្លួនឯងនៃផែនដី។',
          isCorrect: false,
          analysis: 'សិស្សភាន់ច្រឡំរវាងចលនាវិលរបស់ផែនដី និងកម្លាំងទំនាញផែនដី។',
        },
        {
          label: 'គ',
          text: 'អាចម៍ផ្កាយត្រូវបានទាញដោយម៉ាសនៃផែនដី (កម្លាំងទំនាញសកល)។',
          isCorrect: true,
          analysis: 'ត្រឹមត្រូវ! តាមច្បាប់ទំនាញសកលរបស់ញូតុន $F = G\\frac{Mm}{r^2}$ ពេលចម្ងាយ $r$ កាន់តែជិតផែនដី កម្លាំងទំនាញកាន់តែធំ ធ្វើឱ្យអាចម៍ផ្កាយមានសំទុះ និងល្បឿនកើនឡើង។',
        },
        {
          label: 'ឃ',
          text: 'អាចម៍ផ្កាយត្រូវបានរុញច្រានចេញពីសុញ្ញាកាសនៃលំហអាកាស។',
          isCorrect: false,
          analysis: 'សុញ្ញាកាសគ្មានសម្ពាធ ឬកម្លាំងរុញអាចម៍ផ្កាយទេ។',
        },
      ],
      solutionSteps: [
        'តាមច្បាប់ទំនាញសកលញូតុន ផែនដីដែលមានម៉ាសធំ $M$ បញ្ចេញកម្លាំងទំនាញ $F = G\\frac{Mm}{r^2}$ ទាញអាចម៍ផ្កាយឆ្ពោះមកផ្ចិតផែនដី (ពិន្ទុ ៣)',
        'កម្លាំងទំនាញនេះបង្កើតសំទុះក្នុងទិសដៅចលនា ធ្វើឱ្យល្បឿនអាចម៍ផ្កាយកាន់តែលឿនពេលខិតជិតផែនដី (ពិន្ទុ ២)',
      ],
      finalAnswer: 'ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ គ. អាចម៍ផ្កាយត្រូវបានទាញដោយម៉ាសនៃផែនដី ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពពន្យល់បាតុភូតតារាសាស្ត្រ និងកម្លាំងទំនាញសកលតាមគំរូសំណួរ PISA វិទ្យាសាស្ត្រ (MoEYS EQID)។',
      rubricTiers: [
        { scoreValue: 5, label: 'ពិន្ទុពេញ (៥)', criteria: 'ជ្រើសរើសចម្លើយ គ. ត្រឹមត្រូវ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬមិនឆ្លើយ។' },
      ],
    },
  },

  // 5. Chemistry — Acid Rain MCQ (ភ្លៀងអាស៊ីត — ពិសោធន៍ថ្មម៉ាប)
  {
    id: 'moeys-pisa-chem-acid-rain-mcq',
    subjectTag: 'គីមីវិទ្យា',
    gradeRecommendation: 'ថ្នាក់ទី៨ – ទី១២',
    sourceDocTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    sourcePageRef: 'ទំព័រ ៣៣–៣៤',
    titleKh: 'ភ្លៀងអាស៊ីត និងប្រតិកម្មថ្មម៉ាប CaCO₃ (ពហុជ្រើសរើស)',
    item: {
      code: 'PISA-C-ACID-05',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'ប្រតិកម្មគីមី — អាស៊ីត និងកាបូណាត (CaCO₃)',
      chapterLesson: 'PISA វិទ្យាសាស្ត្រ/គីមីវិទ្យា (EQID)',
      learningOutcome: 'ទស្សន៍ទាយបម្រែបម្រួលម៉ាសថ្មម៉ាបនៅពេលមានប្រតិកម្មជាមួយអាស៊ីតក្នុងទឹកខ្មេះ',
      curriculumAlignment: 'standard',
      format: 'mcq',
      cognitiveLevel: 'អនុវត្ត',
      difficulty: 'ងាយ',
      durationMinutes: 6,
      points: 5,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'សង្គម (Societal)',
      pisaCompetency: 'បកស្រាយទិន្នន័យ និងភស្តុតាងតាមបែបវិទ្យាសាស្ត្រ',
      pisaLevel: 'កម្រិត ២ (៤៦០ ពិន្ទុ)',
      contextPassage:
        'រូបបដិមាការីយ៉ាទីដស៍ (Caryatids) នៅប្រាសាទអាក្រូប៉ូលីស ទីក្រុងអាថែន ត្រូវបានឆ្លាក់ឡើងពីថ្មម៉ាប ($\\mathrm{CaCO_3}$) ហើយបានសឹករេចរិលដោយសារភ្លៀងអាស៊ីត។ ដើម្បីធ្វើគំរូពិសោធន៍អំពីឥទ្ធិពលភ្លៀងអាស៊ីតលើថ្មម៉ាប សិស្សបានថ្លឹងដុំថ្មម៉ាបស្ងួតមួយដុំមានម៉ាស $2.0\\ \\mathrm{g}$ រួចដាក់ត្រាំក្នុងទឹកខ្មេះ (អាស៊ីតអាសេទិក) ពេញមួយយប់។ នៅថ្ងៃបន្ទាប់ សិស្សស្រង់ដុំថ្មម៉ាបនោះចេញ សម្ងួតឱ្យស្ងួត រួចថ្លឹងម៉ាសវាម្តងទៀត។',
      prompt: 'តើម៉ាសដុំថ្មម៉ាបស្ងួតបន្ទាប់ពីដាក់ត្រាំក្នុងទឹកខ្មេះមួយយប់នឹងមានតម្លៃប្រហែលប៉ុន្មាន?',
      mcqOptions: [
        {
          label: 'ក',
          text: 'តិចជាង $2.0\\ \\mathrm{g}$',
          isCorrect: true,
          analysis: 'ត្រឹមត្រូវ! កាល់ស្យូមកាបូណាត ($\\mathrm{CaCO_3}$) មានប្រតិកម្មជាមួយអាស៊ីតបង្កើតជាអំបិលរលាយ ទឹក និងឧស្ម័ន $\\mathrm{CO_2}$ ភាយចេញ ធ្វើឱ្យម៉ាសដុំថ្មម៉ាបថយចុះតិចជាង $2.0\\ \\mathrm{g}$។',
        },
        {
          label: 'ខ',
          text: 'ស្មើនឹង $2.0\\ \\mathrm{g}$ ដដែល',
          isCorrect: false,
          analysis: 'សិស្សមិនបានគិតថាថ្មម៉ាបមានប្រតិកម្មគីមីជាមួយអាស៊ីតក្នុងទឹកខ្មេះទេ។',
        },
        {
          label: 'គ',
          text: 'ចន្លោះពី $2.0\\ \\mathrm{g}$ ទៅ $2.4\\ \\mathrm{g}$',
          isCorrect: false,
          analysis: 'សិស្សភាន់ច្រឡំថាដុំថ្មម៉ាបស្រូបទឹកខ្មេះធ្វើឱ្យឡើងទម្ងន់ ទោះបីបានសម្ងួតរួចក៏ដោយ។',
        },
        {
          label: 'ឃ',
          text: 'ច្រើនជាង $2.4\\ \\mathrm{g}$',
          isCorrect: false,
          analysis: 'ផ្ទុយពីការសឹករេចរិលដោយប្រតិកម្មគីមីរវាងកាបូណាត និងអាស៊ីត។',
        },
      ],
      solutionSteps: [
        'ថ្មម៉ាបផ្សំពី $\\mathrm{CaCO_3}$ មានប្រតិកម្មជាមួយអាស៊ីតអាសេទិក ($\\mathrm{CH_3COOH}$): $\\mathrm{CaCO_3(s) + 2CH_3COOH(aq) \\rightarrow Ca(CH_3COO)_2(aq) + H_2O(l) + CO_2(g)\\uparrow}$ (ពិន្ទុ ៣)',
        'ដោយសារផ្នែកខ្លះនៃ $\\mathrm{CaCO_3}$ រលាយ និងភាយជាឧស្ម័ន $\\mathrm{CO_2}$ ម៉ាសដុំថ្មម៉ាបស្ងួតត្រូវតែតិចជាង $2.0\\ \\mathrm{g}$ (ពិន្ទុ ២)',
      ],
      finalAnswer: 'ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ ក. តិចជាង $2.0\\ \\mathrm{g}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការយល់ដឹងអំពីប្រតិកម្មគីមីរវាងអាស៊ីត និងថ្មម៉ាប (ភ្លៀងអាស៊ីត) តាមសំណួរគំរូ PISA របស់ MoEYS។',
      rubricTiers: [
        { scoreValue: 5, label: 'ពិន្ទុពេញ (៥)', criteria: 'ជ្រើសរើសចម្លើយ ក. ត្រឹមត្រូវ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬមិនឆ្លើយ។' },
      ],
    },
  },

  // 6. Chemistry — Acid Rain Control Experiment Essay (Level 6 — 717 pts)
  {
    id: 'moeys-pisa-chem-acid-rain-control',
    subjectTag: 'គីមីវិទ្យា',
    gradeRecommendation: 'ថ្នាក់ទី៩ – ទី១២',
    sourceDocTitle: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA (MoEYS EQID)',
    sourcePageRef: 'ទំព័រ ៣៥',
    titleKh: 'ភ្លៀងអាស៊ីត — ពិសោធន៍ប្រៀបធៀបជាមួយទឹកសុទ្ធ (កម្រិត ៦)',
    item: {
      code: 'PISA-C-ACID-06',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'វិធីសាស្ត្រស៊ើបអង្កេតវិទ្យាសាស្ត្រ — ការរចនាពិសោធន៍ប្រៀបធៀប (Control Experiment)',
      chapterLesson: 'PISA វិទ្យាសាស្ត្រ/គីមីវិទ្យា (EQID)',
      learningOutcome: 'វាយតម្លៃ និងពន្យល់តួនាទីនៃពិសោធន៍ប្រៀបធៀប (ទឹកសុទ្ធ ធៀបនឹង ទឹកខ្មេះ) ក្នុងការស៊ើបអង្កេតវិទ្យាសាស្ត្រ',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វាយតម្លៃ',
      difficulty: 'លំបាក',
      durationMinutes: 10,
      points: 10,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
      pisaCompetency: 'វាយតម្លៃ និងច្នៃប្រឌិតគំនិតរិះរកតាមបែបវិទ្យាសាស្ត្រ',
      pisaLevel: 'កម្រិត ៦ (៧១៧ ពិន្ទុ)',
      contextPassage:
        'ក្នុងពិសោធន៍សិក្សាឥទ្ធិពលភ្លៀងអាស៊ីតលើថ្មម៉ាប សិស្សមួយក្រុមបានដាក់ដុំថ្មម៉ាប $2.0\\ \\mathrm{g}$ ត្រាំក្នុងទឹកខ្មេះមួយយប់។ ក្នុងពេលជាមួយគ្នា ពួកគេក៏បានធ្វើជំហានបន្ថែមមួយទៀត គឺដាក់ដុំថ្មម៉ាប $2.0\\ \\mathrm{g}$ ដូចគ្នាត្រាំក្នុងទឹកសុទ្ធ (ទឹកបិត) មួយយប់ដែរ។',
      prompt: 'ចូរពន្យល់មូលហេតុដែលសិស្សដាក់បន្ថែមជំហានត្រាំដុំថ្មម៉ាបក្នុងទឹកសុទ្ធ (ទឹកបិត) នៅក្នុងពិសោធន៍របស់ពួកគេ។',
      solutionSteps: [
        'បង្ហាញថាអាស៊ីត (ទឹកខ្មេះ) គឺជាកត្តាចាំបាច់ដែលបង្កឱ្យមានប្រតិកម្មសឹករេចរិលថ្មម៉ាប (ពិន្ទុ ៥)',
        'ប្រើទឹកសុទ្ធជាពិសោធន៍ប្រៀបធៀប (Control Experiment) ដើម្បីផ្ទៀងផ្ទាត់ថាទឹកធម្មតា ឬភ្លៀងធម្មតា (គ្មានអាស៊ីត) មិនធ្វើឱ្យថ្មម៉ាបសឹករេចរិលដូចទឹកខ្មេះទេ (ពិន្ទុ ៥)',
      ],
      finalAnswer: 'ដូចនេះ ការដាក់ថ្មម៉ាបក្នុងទឹកសុទ្ធ គឺជាពិសោធន៍ប្រៀបធៀប (Control) ដើម្បីបញ្ជាក់ថាអាស៊ីត (ទឹកខ្មេះ) ជាមូលហេតុពិតប្រាកដដែលបង្កប្រតិកម្មសឹករេចរិលថ្មម៉ាប មិនមែនដោយសារទឹកធម្មតាទេ ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពកម្រិតខ្ពស់ (PISA Level 6) ក្នុងការយល់ និងពន្យល់ពីការរចនាពិសោធន៍ប្រៀបធៀប (Control Variable)។',
      rubricTiers: [
        { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ពន្យល់ច្បាស់ថាដើម្បីប្រៀបធៀបជាមួយទឹកខ្មេះ និងបង្ហាញថាអាស៊ីតជាកត្តាចាំបាច់បង្កប្រតិកម្ម (ទឹកសុទ្ធគ្មានប្រតិកម្ម)។' },
        { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'ឆ្លើយត្រឹមតែ «ដើម្បីប្រៀបធៀបជាមួយទឹកខ្មេះ» ដោយមិនបានពន្យល់ពីតួនាទីអាស៊ីត។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយមិនត្រឹមត្រូវ ឬរំលង។' },
      ],
    },
  },

  // 7. Reading — ACOL Flu Immunization (ជំងឺគ្រុនផ្តាសាយ ACOL — MoEYS June 2025 Handbook Unit 1)
  {
    id: 'moeys-pisa-reading-acol-flu',
    subjectTag: 'អំណាន',
    gradeRecommendation: 'ថ្នាក់ទី៨ – ទី១១',
    sourceDocTitle: 'ឯកសារជំនួយស្មារតី PISA អំណាន (MoEYS មិថុនា ២០២៥)',
    sourcePageRef: 'ទំព័រ ១–១០ (មេរៀនទី១)',
    titleKh: 'ជំងឺគ្រុនផ្តាសាយ ACOL (ការយល់ និងវាយតម្លៃសេចក្តីជូនដំណឹង)',
    item: {
      code: 'PISA-R-ACOL-07',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'អំណាន PISA — អត្ថបទវិជ្ជាជីវៈ (សេចក្តីជូនដំណឹងបុគ្គលិក)',
      chapterLesson: 'PISA អំណាន (MoEYS ២០២៥)',
      learningOutcome: 'ស្វែងរកព័ត៌មានជាក់លាក់ និងវាយតម្លៃព័ត៌មានសុខភាពពីសេចក្តីជូនដំណឹងផ្លូវការ',
      curriculumAlignment: 'standard',
      format: 'mcq',
      cognitiveLevel: 'យល់',
      difficulty: 'មធ្យម',
      durationMinutes: 8,
      points: 5,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'វិជ្ជាជីវៈ (Occupational)',
      pisaCompetency: 'ស្វែងរកព័ត៌មាន (Locate) & យល់អត្ថន័យ (Understand)',
      pisaLevel: 'កម្រិត ២ (៤៤៣ ពិន្ទុ)',
      contextPassage:
        'សេចក្តីជូនដំណឹងរបស់ក្រុមហ៊ុន ACOL ស្តីពីកម្មវិធីចាក់វ៉ាក់សាំងបង្ការជំងឺគ្រុនផ្តាសាយដោយស្ម័គ្រចិត្ត៖ «ដើម្បីការពារបុគ្គលិកពីជំងឺគ្រុនផ្តាសាយក្នុងរដូវរងា ក្រុមហ៊ុន ACOL បានរៀបចំឱ្យគិលានុបដ្ឋាយិកាមកចាក់វ៉ាក់សាំងជូនបុគ្គលិកដោយឥតគិតថ្លៃនៅកន្លែងធ្វើការ។ បុគ្គលិកដែលមានបំណងចាក់វ៉ាក់សាំង ត្រូវចុះឈ្មោះជាមួយអ្នកស្រី Fiona McSweeney មុនថ្ងៃសុក្រ ទី១៧ ឧសភា។ កម្មវិធីនេះជាការស្ម័គ្រចិត្ត ហើយបុគ្គលិកដែលចូលរួមត្រូវចុះហត្ថលេខាលើលិខិតយល់ព្រម។ អ្នកដែលមានអាលែក្ស៊ីជាមួយស៊ុត ឬកំពុងមានជំងឺក្តៅខ្លួនខ្លាំង មិនគួរចាក់វ៉ាក់សាំងនេះទេ។»',
      prompt: 'យោងតាមសេចក្តីជូនដំណឹងរបស់ក្រុមហ៊ុន ACOL ខាងលើ តើលក្ខណៈពិសេសណាមួយដែលត្រឹមត្រូវអំពីកម្មវិធីចាក់វ៉ាក់សាំងបង្ការជំងឺគ្រុនផ្តាសាយនេះ?',
      mcqOptions: [
        {
          label: 'ក',
          text: 'បុគ្គលិកទាំងអស់ត្រូវតែចាក់វ៉ាក់សាំងជាកាតព្វកិច្ចដោយមិនអាចបដិសេធបានទេ។',
          isCorrect: false,
          analysis: 'ផ្ទុយពីអត្ថបទដែលបញ្ជាក់ច្បាស់ថាកម្មវិធីនេះជា «ការស្ម័គ្រចិត្ត»។',
        },
        {
          label: 'ខ',
          text: 'ការចាក់វ៉ាក់សាំងធ្វើឡើងដោយឥតគិតថ្លៃនៅកន្លែងធ្វើការ សម្រាប់បុគ្គលិកដែលស្ម័គ្រចិត្ត និងបានចុះឈ្មោះមុនថ្ងៃកំណត់។',
          isCorrect: true,
          analysis: 'ត្រឹមត្រូវ! អត្ថបទបញ្ជាក់ថាឥតគិតថ្លៃ នៅកន្លែងធ្វើការ ស្ម័គ្រចិត្ត និងត្រូវចុះឈ្មោះមុនថ្ងៃទី១៧ ឧសភា។',
        },
        {
          label: 'គ',
          text: 'បុគ្គលិកត្រូវបង់ប្រាក់ថ្លៃវ៉ាក់សាំងដោយខ្លួនឯងនៅមន្ទីរពេទ្យខាងក្រៅ។',
          isCorrect: false,
          analysis: 'អត្ថបទបញ្ជាក់ថាក្រុមហ៊ុនរៀបចំជូន «ដោយឥតគិតថ្លៃនៅកន្លែងធ្វើការ»។',
        },
        {
          label: 'ឃ',
          text: 'អ្នកដែលមានអាលែក្ស៊ីជាមួយស៊ុតត្រូវតែមកចាក់វ៉ាក់សាំងមុនគេ។',
          isCorrect: false,
          analysis: 'អត្ថបទណែនាំថាអ្នកអាលែក្ស៊ីស៊ុត «មិនគួរចាក់វ៉ាក់សាំងនេះទេ»។',
        },
      ],
      solutionSteps: [
        'ផ្ទៀងផ្ទាត់ព័ត៌មានក្នុងសេចក្តីជូនដំណឹង ACOL៖ ការចាក់វ៉ាក់សាំងជាការស្ម័គ្រចិត្ត ឥតគិតថ្លៃ ធ្វើនៅកន្លែងធ្វើការ និងត្រូវចុះឈ្មោះមុនថ្ងៃទី១៧ ឧសភា (ពិន្ទុ ៥)',
      ],
      finalAnswer: 'ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ ខ. ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពអំណាន ស្វែងរក និងផ្ទៀងផ្ទាត់ព័ត៌មានជាក់លាក់តាមសៀវភៅគំរូ PISA អំណាន (MoEYS មិថុនា ២០២៥)។',
      rubricTiers: [
        { scoreValue: 5, label: 'ពិន្ទុពេញ (៥)', criteria: 'ជ្រើសរើសចម្លើយ ខ. ត្រឹមត្រូវ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬមិនឆ្លើយ។' },
      ],
    },
  },

  // 8. Reading / Science — Police DNA (ប៉ូលីស DNA — MoEYS June 2025 Handbook Unit 3)
  {
    id: 'moeys-pisa-reading-police-dna',
    subjectTag: 'អំណាន',
    gradeRecommendation: 'ថ្នាក់ទី៨ – ទី១១',
    sourceDocTitle: 'ឯកសារជំនួយស្មារតី PISA អំណាន (MoEYS មិថុនា ២០២៥)',
    sourcePageRef: 'ទំព័រ ២១–២៦ (មេរៀនទី៣)',
    titleKh: 'ប៉ូលីស និងការវិភាគ DNA (អំណានវិទ្យាសាស្ត្រ — កម្រិត ៣)',
    item: {
      code: 'PISA-R-DNA-08',
      sectionGroup: PISA_SECTION_TITLE,
      domain: 'អំណានវិទ្យាសាស្ត្រ — រចនាសម្ព័ន្ធ DNA និងអត្តសញ្ញាណបុគ្គល',
      chapterLesson: 'PISA អំណាន (MoEYS ២០២៥)',
      learningOutcome: 'បកស្រាយការប្រៀបធៀបវិទ្យាសាស្ត្រ (ខ្សែកគុជខ្យង DNA) ដើម្បីពន្យល់មូលហេតុដែល DNA កំណត់អត្តសញ្ញាណបុគ្គលបាន',
      curriculumAlignment: 'standard',
      format: 'mcq',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'មធ្យម',
      durationMinutes: 8,
      points: 5,
      source: 'សៀវភៅគ្រូ',
      isPisa: true,
      pisaContext: 'សង្គម (Societal)',
      pisaCompetency: 'យល់អត្ថន័យ (Understand) & វាយតម្លៃ (Evaluate)',
      pisaLevel: 'កម្រិត ៣ (៥១៥ ពិន្ទុ)',
      contextPassage:
        'កោសិកានីមួយៗក្នុងរាងកាយមនុស្សមានផ្ទុក DNA។ គេអាចប្រៀបធៀប DNA ទៅនឹងខ្សែកគុជខ្យងដ៏វែងមួយដែលដោតតភ្ជាប់ដោយគ្រាប់គុជពណ៌ចំនួន ៤ ប្រភេទ។ គ្រាប់គុជទាំង ៤ ប្រភេទនេះមានដូចគ្នានៅក្នុងមនុស្សគ្រប់រូប ប៉ុន្តែលំដាប់នៃការតម្រៀបគ្រាប់គុជទាំងនោះមានភាពខុសប្លែកគ្នាពីមនុស្សម្នាក់ទៅមនុស្សម្នាក់ទៀត (លើកលែងតែកូនភ្លោះពិតដូចគ្នា)។ ហេតុដូច្នេះ អ្នកវិទ្យាសាស្ត្រកោសល្យវិច័យអាចប្រើគំរូឈាម ឬសក់នៅកន្លែងកើតហេតុ ដើម្បីកំណត់អត្តសញ្ញាណជនសង្ស័យបានយ៉ាងជាក់លាក់។',
      prompt: 'ដើម្បីពន្យល់អំពីរចនាសម្ព័ន្ធនៃ DNA អ្នកនិពន្ធបានប្រៀបធៀបវាទៅនឹងខ្សែកគុជខ្យង។ តើខ្សែកគុជខ្យងទាំងនេះខុសគ្នាយ៉ាងដូចម្តេចពីមនុស្សម្នាក់ទៅមនុស្សម្នាក់ទៀត?',
      mcqOptions: [
        {
          label: 'ក',
          text: 'វាខុសគ្នាទៅតាមប្រវែងខ្សែកគុជខ្យង។',
          isCorrect: false,
          analysis: 'អត្ថបទមិនបាននិយាយថាប្រវែងខ្សែកជាកត្តាបែងចែកអត្តសញ្ញាណទេ។',
        },
        {
          label: 'ខ',
          text: 'លំដាប់នៃការតម្រៀបគ្រាប់គុជខ្យងមានភាពខុសប្លែកគ្នា។',
          isCorrect: true,
          analysis: 'ត្រឹមត្រូវ! (ស្តង់ដា OECD: ៥១៥ ពិន្ទុ) មនុស្សគ្រប់រូបមានគ្រាប់គុជ ៤ ប្រភេទដូចគ្នា ប៉ុន្តែ «លំដាប់នៃការតម្រៀប» គ្រាប់គុជខុសគ្នាពីមនុស្សម្នាក់ទៅមនុស្សម្នាក់។',
        },
        {
          label: 'គ',
          text: 'ចំនួនប្រភេទពណ៌នៃគ្រាប់គុជខ្យងមានភាពខុសប្លែកគ្នា។',
          isCorrect: false,
          analysis: 'ផ្ទុយពីអត្ថបទដែលបញ្ជាក់ថា «គ្រាប់គុជទាំង ៤ ប្រភេទនេះមានដូចគ្នានៅក្នុងមនុស្សគ្រប់រូប»។',
        },
        {
          label: 'ឃ',
          text: 'ពណ៌នៃគ្រាប់គុជខ្យងប្រែប្រួលទៅតាមអាយុរបស់មនុស្ស។',
          isCorrect: false,
          analysis: 'ព័ត៌មាននេះគ្មាននៅក្នុងអត្ថបទ និងមិនត្រឹមត្រូវតាមវិទ្យាសាស្ត្រទេ។',
        },
      ],
      solutionSteps: [
        'វិភាគប្រយោគគន្លឹះក្នុងអត្ថបទ៖ «គ្រាប់គុជទាំង ៤ ប្រភេទនេះមានដូចគ្នានៅក្នុងមនុស្សគ្រប់រូប ប៉ុន្តែលំដាប់នៃការតម្រៀបគ្រាប់គុជទាំងនោះមានភាពខុសប្លែកគ្នាពីមនុស្សម្នាក់ទៅមនុស្សម្នាក់ទៀត» (ពិន្ទុ ៥)',
      ],
      finalAnswer: 'ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ ខ. លំដាប់នៃការតម្រៀបគ្រាប់គុជខ្យងមានភាពខុសប្លែកគ្នា ។',
      questionPurpose: 'វាស់ស្ទង់សមត្ថភាពយល់ និងបកស្រាយការប្រៀបធៀបវិទ្យាសាស្ត្រក្នុងអត្ថបទអំណាន PISA (MoEYS ២០២៥)។',
      rubricTiers: [
        { scoreValue: 5, label: 'ពិន្ទុពេញ (៥)', criteria: 'ជ្រើសរើសចម្លើយ ខ. ត្រឹមត្រូវ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬមិនឆ្លើយ។' },
      ],
    },
  },
];

/**
 * Clones an official MoEYS PISA sample preset into a unique ExamQuestionItem
 * ready to be inserted directly into the active 4-document ExamPackage.
 */
export function cloneOfficialPisaItemForExam(
  preset: OfficialPisaSamplePreset,
  orderLabel: string
): ExamQuestionItem {
  const uid = `${preset.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return {
    ...preset.item,
    id: uid,
    orderLabel,
    subItems: preset.item.subItems
      ? preset.item.subItems.map((s) => ({ ...s, solutionSteps: [...s.solutionSteps] }))
      : undefined,
    mcqOptions: preset.item.mcqOptions
      ? preset.item.mcqOptions.map((o) => ({ ...o }))
      : undefined,
    solutionSteps: [...preset.item.solutionSteps],
    rubricTiers: preset.item.rubricTiers.map((r) => ({ ...r })),
  };
}

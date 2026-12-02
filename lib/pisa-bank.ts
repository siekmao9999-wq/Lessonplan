import {
  ExamPackage,
  ExamQuestionItem,
  ExamTrack,
  isPisaTargetGrade,
  toKhmerDigits,
} from '@/types/exam';

function gradeToNumber(grade: string): number {
  const map: Record<string, string> = {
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
  const ascii = grade.replace(/[០-៩]/g, (d) => map[d] ?? d).replace(/\D/g, '');
  const num = Number(ascii);
  return Number.isFinite(num) && num >= 7 && num <= 12 ? num : 9;
}

function trackToCode(track: ExamTrack): string {
  return track === 'វិទ្យាសាស្ត្រសង្គម' ? 'S' : track === 'វិទ្យាសាស្ត្រ' ? 'N' : 'G';
}

function subjectToCode(subject: string): string {
  if (subject.includes('រូប')) return 'P';
  if (subject.includes('គីមី')) return 'C';
  return 'M';
}

export const PISA_SECTION_TITLE = 'ផ្នែកទី៣៖ សំណួរតេស្ត PISA (ការអនុវត្តក្នុងជីវភាពជាក់ស្តែង)';

/**
 * Generates an authentic, curriculum-aligned PISA Test item tailored to
 * Grade (7–11), Subject (គណិតវិទ្យា, រូបវិទ្យា, គីមីវិទ្យា), and Track (វិទ្យាសាស្ត្រ, វិទ្យាសាស្ត្រសង្គម, ទូទៅ).
 */
export function buildPisaTestItem(
  grade: string,
  subject: string,
  track: ExamTrack,
  opts: {
    id?: string;
    orderLabel?: string;
    points?: number;
    durationMinutes?: number;
    variantIndex?: number;
  } = {}
): ExamQuestionItem {
  const gNum = gradeToNumber(grade);
  const sCode = subjectToCode(subject);
  const tCode = trackToCode(track);
  const isSocial = track === 'វិទ្យាសាស្ត្រសង្គម';
  const variant = (opts.variantIndex ?? 0) % 2;
  const uid = opts.id || `pisa-${sCode.toLowerCase()}${gNum}${tCode.toLowerCase()}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const code = `PISA-${sCode}${gNum}${tCode}-${variant + 1}`;
  const orderLabel = opts.orderLabel || 'PISA.';

  const applyScaling = (base: Omit<ExamQuestionItem, 'id' | 'code' | 'orderLabel' | 'sectionGroup' | 'isPisa'>): ExamQuestionItem => {
    const pts = opts.points ?? base.points;
    const dur = opts.durationMinutes ?? base.durationMinutes;
    const halfPts = Math.floor(pts / 2);

    const subItems = base.subItems
      ? base.subItems.map((s, idx) => ({
          ...s,
          points: idx === 0 ? halfPts : pts - halfPts,
        }))
      : undefined;

    const rubricTiers =
      pts === base.points
        ? base.rubricTiers
        : [
            {
              scoreValue: pts,
              label: `ពិន្ទុពេញ (${toKhmerDigits(pts)})`,
              criteria: base.rubricTiers[0]?.criteria || 'វិភាគស្ថានភាពជាក់ស្តែង គណនា និងបកស្រាយលទ្ធផល PISA ត្រឹមត្រូវទាំងស្រុង។',
            },
            {
              scoreValue: halfPts,
              label: `ពិន្ទុមធ្យម (${toKhmerDigits(halfPts)})`,
              criteria: base.rubricTiers[1]?.criteria || 'បង្កើតគំរូ និងដោះស្រាយបានត្រឹមត្រូវមួយផ្នែក។',
            },
            {
              scoreValue: 0,
              label: 'ពិន្ទុ ០',
              criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។',
            },
          ];

    return {
      ...base,
      id: uid,
      code,
      orderLabel,
      sectionGroup: PISA_SECTION_TITLE,
      isPisa: true,
      points: pts,
      durationMinutes: dur,
      subItems,
      rubricTiers,
    };
  };

  // =========================================================================
  // 1. រូបវិទ្យា (PHYSICS PISA ITEMS — Grades 7 to 11, Science & Social)
  // =========================================================================
  if (sCode === 'P') {
    if (gNum <= 7) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ចលនា ល្បឿន និងសុវត្ថិភាពចរាចរណ៍',
        chapterLesson: 'ជ.២ ម.១',
        learningOutcome: 'អនុវត្តរូបមន្តល្បឿនមធ្យម បំប្លែងខ្នាត SI និងវាយតម្លៃចម្ងាយសុវត្ថិភាពលើផ្លូវល្បឿនលឿន',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'សង្គម (Societal)',
        pisaCompetency: 'ពន្យល់បាតុភូតតាមបែបវិទ្យាសាស្ត្រ និងបកស្រាយទិន្នន័យ',
        pisaLevel: 'កម្រិត ២ (មូលដ្ឋាន)',
        contextPassage:
          'រថយន្តគ្រួសារមួយធ្វើដំណើរតាមផ្លូវល្បឿនលឿនភ្នំពេញ–ព្រះសីហនុ លើចម្ងាយ $180\\text{ km}$ ដោយប្រើរយៈពេល $2\\text{ h}$ ។ នៅពេលអ្នកបើកបរឃើញឧបសគ្គ ត្រូវចំណាយពេលប្រតិកម្ម $t_r = 0.8\\text{ s}$ មុនពេលជាន់ហ្វ្រាំង ។',
        prompt: 'ផ្អែកលើស្ថានភាពចរាចរណ៍ខាងលើ ចូរដោះស្រាយ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាល្បឿនមធ្យមរបស់រថយន្តគិតជា $\\mathrm{km/h}$ និងបំប្លែងជា $\\mathrm{m/s}$ ។',
            points: 5,
            solutionSteps: [
              'រូបមន្តល្បឿនមធ្យម៖ $v = \\frac{d}{t} = \\frac{180}{2} = 90\\text{ km/h}$ (ពិន្ទុ ៣)',
              'បំប្លែងខ្នាត SI៖ $v = \\frac{90}{3.6} = 25\\text{ m/s}$ (ពិន្ទុ ២)',
            ],
            finalAnswer: '$v = 90\\text{ km/h} = 25\\text{ m/s}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាចម្ងាយដែលរថយន្តរំកិលទៅមុខក្នុងរយៈពេលប្រតិកម្ម $0.8\\text{ s}$ រួចសន្និដ្ឋានពីសារៈសំខាន់នៃការរក្សាគម្លាតសុវត្ថិភាព ។',
            points: 5,
            solutionSteps: [
              'ចម្ងាយប្រតិកម្ម៖ $d_r = v \\cdot t_r = 25 \\times 0.8 = 20\\text{ m}$ (ពិន្ទុ ៣)',
              'សន្និដ្ឋាន៖ រថយន្តរំកិលអស់ $20\\text{ m}$ មុនចាប់ហ្វ្រាំង ដូច្នេះត្រូវរក្សាគម្លាតសុវត្ថិភាពធំជាង $20\\text{ m}$ ជានិច្ច (ពិន្ទុ ២)',
            ],
            finalAnswer: '$d_r = 20\\text{ m}$',
          },
        ],
        solutionSteps: [
          'ក. $v = \\frac{180}{2} = 90\\text{ km/h} = 25\\text{ m/s}$ (ពិន្ទុ ៥)',
          'ខ. $d_r = 25 \\times 0.8 = 20\\text{ m}$ — ត្រូវរក្សាគម្លាតសុវត្ថិភាពលើស $20\\text{ m}$ (ពិន្ទុ ៥)',
        ],
        finalAnswer: 'ដូចនេះ ល្បឿនមធ្យម $v = 25\\text{ m/s}$ និងចម្ងាយប្រតិកម្ម $d_r = 20\\text{ m}$ ។',
        questionPurpose: 'វាស់ស្ទង់សមត្ថភាពតេស្ត PISA ក្នុងការអនុវត្តល្បឿន និងសុវត្ថិភាពចរាចរណ៍ជាក់ស្តែង។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនាល្បឿន បំប្លែងខ្នាត គណនាចម្ងាយប្រតិកម្ម និងបកស្រាយសុវត្ថិភាពត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'គណនាត្រូវតែសំណួរ ក. ឬ ខ. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    if (gNum === 8) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ អានុភាពអគ្គិសនី និងការសន្សំថាមពល LED',
        chapterLesson: 'ជ.៤ ម.២',
        learningOutcome: 'គណនាថាមពលអគ្គិសនីសន្សំបាន និងវាយតម្លៃផលប្រយោជន៍សេដ្ឋកិច្ចនៃអំពូល LED',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វាយតម្លៃ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'ផ្ទាល់ខ្លួន (Personal)',
        pisaCompetency: 'បកស្រាយទិន្នន័យ និងវាយតម្លៃដំណោះស្រាយវិទ្យាសាស្ត្រ',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'សាលារៀនមួយសម្រេចប្តូរអំពូលសរសៃឆ្មារ $60\\text{ W}$ ចំនួន $10$ អំពូល មកប្រើអំពូល LED $12\\text{ W}$ ចំនួន $10$ អំពូលវិញ ។ អំពូលទាំងអស់ត្រូវបានបើកប្រើ $5\\text{ h}$ ក្នុងមួយថ្ងៃ រយៈពេល $30$ ថ្ងៃក្នុងមួយខែ ដោយតម្លៃអគ្គិសនី $730\\text{ រៀល/kWh}$ ។',
        prompt: 'ចូរវិភាគប្រសិទ្ធភាពសន្សំសំចៃថាមពលរបស់សាលារៀន៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាថាមពលអគ្គិសនីដែលសន្សំបានក្នុង $1$ ខែ (គិតជា $\\mathrm{kWh}$) ។',
            points: 5,
            solutionSteps: [
              'អានុភាពសន្សំបានសរុប៖ $\\Delta P = 10 \\times (60 - 12) = 480\\text{ W} = 0.48\\text{ kW}$ (ពិន្ទុ ២)',
              'ថាមពលសន្សំក្នុង $1$ ខែ៖ $E = \\Delta P \\cdot t = 0.48 \\times 5 \\times 30 = 72\\text{ kWh}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$E = 72\\text{ kWh}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាប្រាក់ចំណាយអគ្គិសនីដែលសន្សំបានក្នុង $1$ ខែ និងពន្យល់ពីអត្ថប្រយោជន៍បរិស្ថាន ។',
            points: 5,
            solutionSteps: [
              'ប្រាក់សន្សំបាន៖ $72 \\times 730 = 52\\,560\\text{ រៀល}$ (ពិន្ទុ ៣)',
              'អត្ថប្រយោជន៍បរិស្ថាន៖ កាត់បន្ថយការប្រើប្រាស់ឥន្ធនៈផូស៊ីល និងបំភាយឧស្ម័ន $\\mathrm{CO_2}$ (ពិន្ទុ ២)',
            ],
            finalAnswer: '$52\\,560\\text{ រៀល/ខែ}$',
          },
        ],
        solutionSteps: [
          'ក. $\\Delta P = 480\\text{ W} = 0.48\\text{ kW} \\implies E = 0.48 \\times 150 = 72\\text{ kWh}$ (ពិន្ទុ ៥)',
          'ខ. ប្រាក់សន្សំ $= 72 \\times 730 = 52\\,560\\text{ រៀល/ខែ}$ និងជួយកាត់បន្ថយកម្តៅផែនដី (ពិន្ទុ ៥)',
        ],
        finalAnswer: 'ដូចនេះ សន្សំថាមពលបាន $72\\text{ kWh}$ និងប្រាក់ $52\\,560\\text{ រៀល}$ ក្នុងមួយខែ ។',
        questionPurpose: 'វាស់ស្ទង់ការអនុវត្តរូបមន្តថាមពលអគ្គិសនីក្នុងជីវភាពសាលារៀនតាមស្តង់ដា PISA។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនា $72\\text{ kWh}$, $52\\,560\\text{ រៀល}$ និងពន្យល់ផលប្រយោជន៍បរិស្ថានត្រឹមត្រូវ។' },
          { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'គណនាត្រូវតែថាមពលសន្សំ $72\\text{ kWh}$ ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    if (gNum === 9) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ កម្មន្ត អានុភាព និងទិន្នផលម៉ាស៊ីនបូមទឹក',
        chapterLesson: 'ជ.២ ម.៣',
        learningOutcome: 'គណនាកម្មន្ត អានុភាព និងទិន្នផលម៉ាស៊ីនបូមទឹកកសិកម្មក្នុងជីវភាពជាក់ស្តែង',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'វិជ្ជាជីវៈ (Occupational)',
        pisaCompetency: 'ពន្យល់បាតុភូតវិទ្យាសាស្ត្រ និងវាយតម្លៃប្រសិទ្ធភាពឧបករណ៍',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'កសិករម្នាក់ប្រើម៉ាស៊ីនបូមទឹកដើម្បីបូមទឹកម៉ាស $m = 600\\text{ kg}$ ឡើងទៅកាន់អាងស្តុកដែលមានកម្ពស់ $h = 5\\text{ m}$ ក្នុងរយៈពេល $t = 60\\text{ s}$ ។ ម៉ាស៊ីនប្រើអានុភាពអគ្គិសនីបញ្ចូល $P_{\\text{in}} = 625\\text{ W}$ (យក $g = 10\\text{ m/s}^2$) ។',
        prompt: 'ចូរវាយតម្លៃប្រសិទ្ធភាពម៉ាស៊ីនបូមទឹកនេះ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាកម្មន្តបានការ $W$ និងអានុភាពបានការ $P_{\\text{out}}$ របស់ម៉ាស៊ីនបូមទឹក ។',
            points: 5,
            solutionSteps: [
              'កម្មន្តបានការ៖ $W = mgh = 600 \\times 10 \\times 5 = 30\\,000\\text{ J}$ (ពិន្ទុ ៣)',
              'អានុភាពបានការ៖ $P_{\\text{out}} = \\frac{W}{t} = \\frac{30\\,000}{60} = 500\\text{ W}$ (ពិន្ទុ ២)',
            ],
            finalAnswer: '$W = 30\\,000\\text{ J},\\; P_{\\text{out}} = 500\\text{ W}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាទិន្នផល $\\eta$ របស់ម៉ាស៊ីនគិតជាភាគរយ រួចពន្យល់ថាហេតុអ្វីថាមពល $20\\%$ បាត់បង់ ។',
            points: 5,
            solutionSteps: [
              'ទិន្នផលម៉ាស៊ីន៖ $\\eta = \\frac{P_{\\text{out}}}{P_{\\text{in}}} \\times 100\\% = \\frac{500}{625} \\times 100\\% = 80\\%$ (ពិន្ទុ ៣)',
              'ពន្យល់៖ ថាមពល $20\\%$ បាត់បង់ជាកម្តៅ កកិតមេកានិច និងសំឡេងក្នុងម៉ូទ័រ (ពិន្ទុ ២)',
            ],
            finalAnswer: '$\\eta = 80\\%$',
          },
        ],
        solutionSteps: [
          'ក. $W = 600 \\times 10 \\times 5 = 30\\,000\\text{ J}$, $P_{\\text{out}} = 500\\text{ W}$ (ពិន្ទុ ៥)',
          'ខ. $\\eta = \\frac{500}{625} \\times 100\\% = 80\\%$ (បាត់បង់ $20\\%$ ជាកម្តៅ និងកកិត) (ពិន្ទុ ៥)',
        ],
        finalAnswer: 'ដូចនេះ $P_{\\text{out}} = 500\\text{ W}$ និងទិន្នផលម៉ាស៊ីនគឺ $\\eta = 80\\%$ ។',
        questionPurpose: 'វាស់ស្ទង់សមត្ថភាពតេស្ត PISA លើការអនុវត្តថាមពល និងទិន្នផលម៉ាស៊ីនក្នុងកសិកម្ម។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនា $W, P_{\\text{out}}, \\eta$ និងបកស្រាយការបាត់បង់ថាមពលត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    if (gNum === 10) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ឌីណាមិចចលនារថយន្តអគ្គិសនី',
        chapterLesson: 'ជ.២ ម.២',
        learningOutcome: isSocial
          ? 'បកស្រាយសំទុះ និងកម្លាំងក្នុងចលនារថយន្តអគ្គិសនីប្រកបដោយសុវត្ថិភាព'
          : 'អនុវត្តច្បាប់ទី២ញូតុន និងសមីការចលនាស្ទុះស្មើក្នុងការវិភាគរថយន្តអគ្គិសនី',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: isSocial ? 'មធ្យម' : 'លំបាក',
        durationMinutes: 15,
        points: 15,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
        pisaCompetency: 'បកស្រាយទិន្នន័យ និងភស្តុតាងវិទ្យាសាស្ត្រ',
        pisaLevel: isSocial ? 'កម្រិត ៣ (មធ្យម)' : 'កម្រិត ៤ (ខ្ពស់)',
        contextPassage:
          'រថយន្តអគ្គិសនីមួយគ្រឿងមានម៉ាស $m = 1\\,200\\text{ kg}$ ចាប់ផ្តើមចេញដំណើរពីភាពនៅស្ងៀម ($v_0 = 0$) ដោយចលនាត្រង់ស្ទុះស្មើ និងសម្រេចបានល្បឿន $v = 20\\text{ m/s}$ ក្នុងរយៈពេល $t = 10\\text{ s}$ លើផ្លូវដេក (មិនគិតកម្លាំងកកិត) ។',
        prompt: 'ផ្អែកលើទិន្នន័យសាកល្បងរថយន្តអគ្គិសនីនេះ ចូរគណនា៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាសំទុះ $a$ និងចម្ងាយចរ $s$ ដែលរថយន្តរំកិលបានក្នុង $10\\text{ s}$ ។',
            points: 8,
            solutionSteps: [
              'សំទុះ៖ $a = \\frac{v - v_0}{t} = \\frac{20 - 0}{10} = 2\\text{ m/s}^2$ (ពិន្ទុ ៤)',
              'ចម្ងាយចរ៖ $s = \\frac{1}{2}at^2 = \\frac{1}{2}(2)(10^2) = 100\\text{ m}$ (ពិន្ទុ ៤)',
            ],
            finalAnswer: '$a = 2\\text{ m/s}^2,\\; s = 100\\text{ m}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាកម្លាំងចលករ $F$ ដែលម៉ូទ័រអគ្គិសនីបង្កើត និងថាមពលស៊ីនេទិច $E_c$ នៅខណៈ $t = 10\\text{ s}$ ។',
            points: 7,
            solutionSteps: [
              'តាមច្បាប់ទី២ញូតុន៖ $F = ma = 1\\,200 \\times 2 = 2\\,400\\text{ N}$ (ពិន្ទុ ៤)',
              'ថាមពលស៊ីនេទិច៖ $E_c = \\frac{1}{2}mv^2 = \\frac{1}{2}(1\\,200)(20^2) = 240\\,000\\text{ J} = 240\\text{ kJ}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$F = 2\\,400\\text{ N},\\; E_c = 240\\text{ kJ}$',
          },
        ],
        solutionSteps: [
          'ក. $a = \\frac{20}{10} = 2\\text{ m/s}^2$; $s = \\frac{1}{2}(2)(10^2) = 100\\text{ m}$ (ពិន្ទុ ៨)',
          'ខ. $F = ma = 2\\,400\\text{ N}$; $E_c = \\frac{1}{2}(1\\,200)(400) = 240\\text{ kJ}$ (ពិន្ទុ ៧)',
        ],
        finalAnswer: 'ដូចនេះ $a = 2\\text{ m/s}^2$, $s = 100\\text{ m}$, $F = 2\\,400\\text{ N}$ និង $E_c = 240\\text{ kJ}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការអនុវត្តឌីណាមិច និងថាមពលមេកានិចលើបច្ចេកវិទ្យាដឹកជញ្ជូនស្អាតតាមស្តង់ដា PISA។',
        rubricTiers: [
          { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនា $a, s, F, E_c$ ត្រឹមត្រូវទាំងតម្លៃ និងខ្នាត SI ។' },
          { scoreValue: 8, label: 'ពិន្ទុមធ្យម (៨)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    // Grade 11 Physics PISA
    return applyScaling({
      domain: 'តេស្ត PISA ៖ ឧបករណ៍ដាំទឹកដោយថាមពលព្រះអាទិត្យ',
      chapterLesson: 'ជ.១ ម.២',
      learningOutcome: 'គណនាបរិមាណកម្តៅ និងវាយតម្លៃរយៈពេលដំណើរការឧបករណ៍កម្តៅព្រះអាទិត្យ',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វាយតម្លៃ',
      difficulty: isSocial ? 'មធ្យម' : 'លំបាក',
      durationMinutes: 15,
      points: 15,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
      pisaCompetency: 'វាយតម្លៃ និងរចនាដំណោះស្រាយថាមពលស្អាត',
      pisaLevel: isSocial ? 'កម្រិត ៣ (មធ្យម)' : 'កម្រិត ៤ (ខ្ពស់)',
      contextPassage:
        'មន្ទីរពេទ្យបង្អែកស្រុកមួយដំឡើងប្រព័ន្ធដាំទឹកដោយថាមពលព្រះអាទិត្យ ដើម្បីកម្តៅទឹកម៉ាស $m = 50\\text{ kg}$ ពីសីតុណ្ហភាព $T_1 = 25^\\circ\\mathrm{C}$ ដល់ $T_2 = 65^\\circ\\mathrm{C}$ ។ កម្តៅម៉ាសរបស់ទឹកគឺ $c = 4\\,200\\text{ J/(kg}\\cdot^\\circ\\mathrm{C)}$ ហើយបន្ទះស្រូបកម្តៅផ្គត់ផ្គង់អានុភាពកម្តៅបានការ $P = 2\\,000\\text{ W}$ ។',
      prompt: 'ចូរវិភាគប្រសិទ្ធភាពប្រព័ន្ធកម្តៅព្រះអាទិត្យនេះ៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'គណនាបរិមាណកម្តៅ $Q$ ដែលទឹកស្រូបយក (គិតជា $\\mathrm{MJ}$) ។',
          points: 8,
          solutionSteps: [
            'បម្រែបម្រួលសីតុណ្ហភាព៖ $\\Delta T = 65 - 25 = 40^\\circ\\mathrm{C}$ (ពិន្ទុ ២)',
            'បរិមាណកម្តៅ៖ $Q = mc\\Delta T = 50 \\times 4\\,200 \\times 40 = 8\\,400\\,000\\text{ J} = 8.4\\text{ MJ}$ (ពិន្ទុ ៦)',
          ],
          finalAnswer: '$Q = 8.4\\text{ MJ}$',
        },
        {
          subLabel: 'ខ.',
          prompt: 'គណនារយៈពេល $t$ (គិតជា នាទី) ដែលត្រូវការដើម្បីកម្តៅទឹកឱ្យដល់ $65^\\circ\\mathrm{C}$ ។',
          points: 7,
          solutionSteps: [
            'រយៈពេល៖ $t = \\frac{Q}{P} = \\frac{8\\,400\\,000}{2\\,000} = 4\\,200\\text{ s}$ (ពិន្ទុ ៤)',
            'បំប្លែងជានាទី៖ $t = \\frac{4\\,200}{60} = 70\\text{ នាទី}$ (១ ម៉ោង ១០ នាទី) (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$t = 70\\text{ នាទី}$',
        },
      ],
      solutionSteps: [
        'ក. $Q = 50 \\times 4\\,200 \\times (65 - 25) = 8.4 \\times 10^6\\text{ J} = 8.4\\text{ MJ}$ (ពិន្ទុ ៨)',
        'ខ. $t = \\frac{8.4 \\times 10^6}{2\\,000} = 4\\,200\\text{ s} = 70\\text{ នាទី}$ (ពិន្ទុ ៧)',
      ],
      finalAnswer: 'ដូចនេះ បរិមាណកម្តៅ $Q = 8.4\\text{ MJ}$ និងត្រូវការពេល $70\\text{ នាទី}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការអនុវត្តទែម៉ូឌីណាមិច និងថាមពលកកើតឡើងវិញតាមស្តង់ដាតេស្ត PISA។',
      rubricTiers: [
        { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនា $Q = 8.4\\text{ MJ}$ និង $t = 70\\text{ នាទី}$ ត្រឹមត្រូវពេញលេញ។' },
        { scoreValue: 8, label: 'ពិន្ទុមធ្យម (៨)', criteria: 'គណនាត្រូវតែបរិមាណកម្តៅ $Q$ ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  // =========================================================================
  // 2. គីមីវិទ្យា (CHEMISTRY PISA ITEMS — Grades 7 to 11, Science & Social)
  // =========================================================================
  if (sCode === 'C') {
    if (gNum <= 7) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ការលាយសូលុយស្យុងអំបិល និងការបន្សុទ្ធទឹក',
        chapterLesson: 'ជ.២ ម.២',
        learningOutcome: 'គណនាកំហាប់ភាគរយសូលុយស្យុង និងជ្រើសរើសវិធីញែកល្បាយទឹកស្អាតក្នុងជីវភាព',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'ផ្ទាល់ខ្លួន (Personal)',
        pisaCompetency: 'ពន្យល់បាតុភូតវិទ្យាសាស្ត្រ និងអនុវត្តវិធីសាស្ត្រពិសោធន៍',
        pisaLevel: 'កម្រិត ២ (មូលដ្ឋាន)',
        contextPassage:
          'ក្នុងសកម្មភាពសុខភាពសហគមន៍ សិស្សត្រូវលាយទឹកអំបិលដោយរំលាយអំបិលសុទ្ធ $20\\text{ g}$ ក្នុងទឹកស្អាត $180\\text{ g}$ ។ ក្រៅពីនេះ សហគមន៍មានទឹកទន្លេល្អក់ដែលលាយឡំដោយដីខ្សាច់ និងមេរោគ ។',
        prompt: 'ផ្អែកលើស្ថានភាពខាងលើ ចូរឆ្លើយសំណួរ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាម៉ាសសូលុយស្យុងសរុប និងកំហាប់ភាគរយជាម៉ាស ($C\\%$) នៃសូលុយស្យុងទឹកអំបិលនេះ ។',
            points: 6,
            solutionSteps: [
              'ម៉ាសសូលុយស្យុង៖ $m_{\\text{សូលុយស្យុង}} = 20 + 180 = 200\\text{ g}$ (ពិន្ទុ ២)',
              'កំហាប់ភាគរយ៖ $C\\% = \\frac{m_{\\text{ធាតុរលាយ}}}{m_{\\text{សូលុយស្យុង}}} \\times 100\\% = \\frac{20}{200} \\times 100\\% = 10\\%$ (ពិន្ទុ ៤)',
            ],
            finalAnswer: '$C\\% = 10\\%$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'ស្នើជំហានវិទ្យាសាស្ត្រចំនួន $2$ ដើម្បីញែកដីខ្សាច់ និងសម្លាប់មេរោគចេញពីទឹកទន្លេល្អក់ ។',
            points: 4,
            solutionSteps: [
              'ជំហានទី១៖ ការច្រោះ (Filtration) ឬបន្ធូរឱ្យរង ដើម្បីញែកដីខ្សាច់ចេញ (ពិន្ទុ ២)',
              'ជំហានទី២៖ ដាំទឹកឱ្យពុះ ($100^\\circ\\mathrm{C}$) ដើម្បីសម្លាប់មេរោគមុនបរិភោគ (ពិន្ទុ ២)',
            ],
            finalAnswer: 'ការច្រោះ និងការដាំទឹកឱ្យពុះ',
          },
        ],
        solutionSteps: [
          'ក. $m_{\\text{សូលុយស្យុង}} = 200\\text{ g} \\implies C\\% = \\frac{20}{200} \\times 100\\% = 10\\%$ (ពិន្ទុ ៦)',
          'ខ. ប្រើវិធីច្រោះញែកដីខ្សាច់ រួចដាំពុះសម្លាប់មេរោគ (ពិន្ទុ ៤)',
        ],
        finalAnswer: 'ដូចនេះ កំហាប់សូលុយស្យុងគឺ $10\\%$ និងវិធីបន្សុទ្ធទឹកគឺ ការច្រោះ រួចដាំពុះ ។',
        questionPurpose: 'វាស់ស្ទង់ការអនុវត្តចំណេះដឹងសូលុយស្យុង និងការញែកល្បាយសម្រាប់សុខភាពសហគមន៍ (PISA)។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនា $10\\%$ និងរៀបរាប់វិធីបន្សុទ្ធទឹកទាំង ២ ជំហានត្រឹមត្រូវ។' },
          { scoreValue: 6, label: 'ពិន្ទុមធ្យម (៦)', criteria: 'គណនាត្រូវតែកំហាប់ $10\\%$ ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    if (gNum === 8) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ចំហេះឧស្ម័នមេតាន និងការរក្សាម៉ាស',
        chapterLesson: 'ជ.៣ ម.១',
        learningOutcome: 'ថ្លឹងសមីការចំហេះ និងអនុវត្តច្បាប់រក្សាម៉ាសដើម្បីវិភាគបំភាយឧស្ម័នផ្ទះកញ្ចក់',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'សង្គម (Societal)',
        pisaCompetency: 'ពន្យល់បាតុភូតគីមី និងបកស្រាយផលប៉ះពាល់បរិស្ថាន',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'កសិដ្ឋានចិញ្ចឹមសត្វមួយប្រើឡជីវឧស្ម័នដែលផលិតឧស្ម័នមេតាន ($\\mathrm{CH_4}$) សម្រាប់ដុតចម្អិនអាហារ ។ នៅពេលដុតមេតាន $16\\text{ g}$ ឱ្យឆេះសព្វជាមួយអុកស៊ីសែន ($\\mathrm{O_2}$) $64\\text{ g}$ គេទទួលបានទឹក ($\\mathrm{H_2O}$) $36\\text{ g}$ និងឧស្ម័នកាបូនឌីអុកស៊ីត ($\\mathrm{CO_2}$) ។',
        prompt: 'ផ្អែកលើច្បាប់រក្សាម៉ាស និងប្រតិកម្មគីមី ចូរដោះស្រាយ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'សរសេរ និងថ្លឹងសមីការចំហេះសព្វនៃឧស្ម័នមេតាន ($\\mathrm{CH_4}$) ។',
            points: 4,
            solutionSteps: [
              'សមីការគីមីមានលំនឹង៖ $\\mathrm{CH_4 + 2O_2 \\xrightarrow{\\text{កម្តៅ}} CO_2 + 2H_2O}$ (ពិន្ទុ ៤)',
            ],
            finalAnswer: '$\\mathrm{CH_4 + 2O_2 \\longrightarrow CO_2 + 2H_2O}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'អនុវត្តច្បាប់រក្សាម៉ាសដើម្បីគណនាម៉ាសឧស្ម័ន $\\mathrm{CO_2}$ ដែលកកើត ។',
            points: 6,
            solutionSteps: [
              'តាមច្បាប់រក្សាម៉ាស៖ $m_{\\mathrm{CH_4}} + m_{\\mathrm{O_2}} = m_{\\mathrm{CO_2}} + m_{\\mathrm{H_2O}}$ (ពិន្ទុ ២)',
              'ជំនួសលេខ៖ $16 + 64 = m_{\\mathrm{CO_2}} + 36 \\implies m_{\\mathrm{CO_2}} = 80 - 36 = 44\\text{ g}$ (ពិន្ទុ ៤)',
            ],
            finalAnswer: '$m_{\\mathrm{CO_2}} = 44\\text{ g}$',
          },
        ],
        solutionSteps: [
          'ក. $\\mathrm{CH_4 + 2O_2 \\longrightarrow CO_2 + 2H_2O}$ (ពិន្ទុ ៤)',
          'ខ. $m_{\\mathrm{CO_2}} = (16 + 64) - 36 = 44\\text{ g}$ (ពិន្ទុ ៦)',
        ],
        finalAnswer: 'ដូចនេះ ម៉ាសឧស្ម័ន $\\mathrm{CO_2}$ ដែលកកើតគឺ $44\\text{ g}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការថ្លឹងសមីការ និងអនុវត្តច្បាប់រក្សាម៉ាសលើប្រព័ន្ធជីវឧស្ម័នសហគមន៍ (PISA)។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ថ្លឹងសមីការ និងគណនាម៉ាស $\\mathrm{CO_2} = 44\\text{ g}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 6, label: 'ពិន្ទុមធ្យម (៦)', criteria: 'គណនាម៉ាស $\\mathrm{CO_2}$ ត្រូវ ប៉ុន្តែថ្លឹងសមីការខុស។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    if (gNum === 9) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ការបន្សាបដីកសិកម្មមានជាតិអាស៊ីត',
        chapterLesson: 'ជ.៣ ម.២',
        learningOutcome: 'អនុវត្តប្រតិកម្មកាបូណាតជាមួយអាស៊ីត និងគណនាមាឌឧស្ម័នតាមស្តូគ្យូម៉ែត្រី',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'វិជ្ជាជីវៈ (Occupational)',
        pisaCompetency: 'បកស្រាយទិន្នន័យពិសោធន៍ និងដោះស្រាយបញ្ហាកសិកម្ម',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'កសិករប្រើម្សៅថ្មកំបោរ ($\\mathrm{CaCO_3}$) ដើម្បីបន្សាបដីស្រែដែលមានជាតិអាស៊ីតខ្លាំង ។ ក្នុងការពិសោធន៍ គេយក $\\mathrm{CaCO_3}$ ចំនួន $20\\text{ g}$ ឱ្យមានប្រតិកម្មសព្វជាមួយសូលុយស្យុងអាស៊ីតក្លរីឌ្រិច ($\\mathrm{HCl}$) លើស ។ (គេឱ្យ $\\mathrm{Ca}=40, \\mathrm{C}=12, \\mathrm{O}=16$ និងមាឌម៉ូលឧស្ម័ននៅលក្ខខណ្ឌធម្មតា $V_m = 22.4\\text{ L/mol}$)',
        prompt: 'ចូរវិភាគប្រតិកម្មបន្សាបអាស៊ីតនេះ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'សរសេរសមីការគីមីមានលំនឹង និងគណនាចំនួនម៉ូល $\\mathrm{CaCO_3}$ ដែលប្រើ ។',
            points: 5,
            solutionSteps: [
              'សមីការ៖ $\\mathrm{CaCO_3 + 2HCl \\longrightarrow CaCl_2 + H_2O + CO_2\\uparrow}$ (ពិន្ទុ ២)',
              'ម៉ាសម៉ូល៖ $M(\\mathrm{CaCO_3}) = 40 + 12 + 3(16) = 100\\text{ g/mol}$ (ពិន្ទុ ១)',
              'ចំនួនម៉ូល៖ $n(\\mathrm{CaCO_3}) = \\frac{m}{M} = \\frac{20}{100} = 0.2\\text{ mol}$ (ពិន្ទុ ២)',
            ],
            finalAnswer: '$n = 0.2\\text{ mol}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាមាឌឧស្ម័ន $\\mathrm{CO_2}$ ដែលភាយឡើងនៅលក្ខខណ្ឌធម្មតា ។',
            points: 5,
            solutionSteps: [
              'តាមសមីការ៖ $n(\\mathrm{CO_2}) = n(\\mathrm{CaCO_3}) = 0.2\\text{ mol}$ (ពិន្ទុ ២)',
              'មាឌឧស្ម័ន៖ $V(\\mathrm{CO_2}) = 0.2 \\times 22.4 = 4.48\\text{ L}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$V(\\mathrm{CO_2}) = 4.48\\text{ L}$',
          },
        ],
        solutionSteps: [
          'ក. $\\mathrm{CaCO_3 + 2HCl \\longrightarrow CaCl_2 + H_2O + CO_2\\uparrow}$; $n = \\frac{20}{100} = 0.2\\text{ mol}$ (ពិន្ទុ ៥)',
          'ខ. $V(\\mathrm{CO_2}) = 0.2 \\times 22.4 = 4.48\\text{ L}$ (ពិន្ទុ ៥)',
        ],
        finalAnswer: 'ដូចនេះ ចំនួនម៉ូល $\\mathrm{CaCO_3}$ គឺ $0.2\\text{ mol}$ និងមាឌ $\\mathrm{CO_2}$ គឺ $4.48\\text{ L}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការអនុវត្តស្តូគ្យូម៉ែត្រី និងការកែលម្អដីកសិកម្មតាមស្តង់ដាតេស្ត PISA។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'សរសេរសមីការ រក $n = 0.2\\text{ mol}$ និង $V = 4.48\\text{ L}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    if (gNum === 10) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ការរៀបចំសូលុយស្យុងគីមីក្នុងមន្ទីរពិសោធន៍',
        chapterLesson: 'ជ.៣ ម.១',
        learningOutcome: 'គណនាម៉ាសធាតុរលាយដើម្បីរៀបចំសូលុយស្យុងកំហាប់ម៉ូលជាក់លាក់ និងវិភាគសុវត្ថិភាព',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 15,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
        pisaCompetency: 'វាយតម្លៃ និងរចនាការស៊ើបអង្កេតវិទ្យាសាស្ត្រ',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'អ្នកបច្ចេកទេសមន្ទីរពិសោធន៍សាលារៀនត្រូវការរៀបចំសូលុយស្យុងសូដ្យូមអ៊ីដ្រុកស៊ីត ($\\mathrm{NaOH}$) មាឌ $V = 500\\text{ mL}$ ដែលមានកំហាប់ម៉ូល $C_M = 0.2\\text{ mol/L}$ សម្រាប់ពិសោធន៍អត្រាកម្មអាស៊ីត-បាស ។ (គេឱ្យ $\\mathrm{Na}=23, \\mathrm{O}=16, \\mathrm{H}=1$)',
        prompt: 'ចូរជួយអ្នកបច្ចេកទេសគណនា និងរៀបចំដំណើរការពិសោធន៍៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាចំនួនម៉ូល និងម៉ាស $\\mathrm{NaOH}$ រឹងដែលត្រូវថ្លឹងយកមករំលាយ ។',
            points: 9,
            solutionSteps: [
              'បំប្លែងមាឌ៖ $V = 500\\text{ mL} = 0.5\\text{ L}$ (ពិន្ទុ ២)',
              'ចំនួនម៉ូល៖ $n = C_M \\cdot V = 0.2 \\times 0.5 = 0.1\\text{ mol}$ (ពិន្ទុ ៣)',
              'ម៉ាសម៉ូល៖ $M(\\mathrm{NaOH}) = 23 + 16 + 1 = 40\\text{ g/mol} \\implies m = n \\cdot M = 0.1 \\times 40 = 4\\text{ g}$ (ពិន្ទុ ៤)',
            ],
            finalAnswer: '$m = 4\\text{ g}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'ប្រសិនបើគេបន្ថែមទឹកបិតរហូតដល់មាឌសរុប $1\\text{ L}$ តើកំហាប់ម៉ូលថ្មី $C_2$ ស្មើប៉ុន្មាន?',
            points: 6,
            solutionSteps: [
              'តាមច្បាប់ពង្រាវ៖ $C_1 V_1 = C_2 V_2 \\implies C_2 = \\frac{0.2 \\times 0.5}{1} = 0.1\\text{ mol/L}$ (ពិន្ទុ ៦)',
            ],
            finalAnswer: '$C_2 = 0.1\\text{ mol/L}$',
          },
        ],
        solutionSteps: [
          'ក. $n = 0.2 \\times 0.5 = 0.1\\text{ mol}$; $m = 0.1 \\times 40 = 4\\text{ g}$ (ពិន្ទុ ៩)',
          'ខ. $C_2 = \\frac{0.2 \\times 0.5}{1} = 0.1\\text{ mol/L}$ (ពិន្ទុ ៦)',
        ],
        finalAnswer: 'ដូចនេះ ត្រូវថ្លឹង $\\mathrm{NaOH}$ ចំនួន $4\\text{ g}$ និងក្រោយពង្រាវមានកំហាប់ $0.1\\text{ mol/L}$ ។',
        questionPurpose: 'វាស់ស្ទង់ជំនាញរៀបចំសូលុយស្យុង និងពង្រាវតាមស្តង់ដាតេស្ត PISA។',
        rubricTiers: [
          { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនា $m = 4\\text{ g}$ និង $C_2 = 0.1\\text{ mol/L}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 9, label: 'ពិន្ទុមធ្យម (៩)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    // Grade 11 Chemistry PISA
    return applyScaling({
      domain: 'តេស្ត PISA ៖ ការវាយតម្លៃគុណភាពទឹកភ្លៀងអាស៊ីត (pH)',
      chapterLesson: 'ជ.២ ម.៣',
      learningOutcome: 'គណនាតម្លៃ pH និងវាយតម្លៃកម្រិតអាស៊ីតនៃទឹកភ្លៀងដោយភ្ជាប់ការបន្សាប',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វាយតម្លៃ',
      difficulty: isSocial ? 'មធ្យម' : 'លំបាក',
      durationMinutes: 15,
      points: 15,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'សង្គម (Societal)',
      pisaCompetency: 'បកស្រាយទិន្នន័យ និងភស្តុតាងវិទ្យាសាស្ត្រ',
      pisaLevel: isSocial ? 'កម្រិត ៣ (មធ្យម)' : 'កម្រិត ៤ (ខ្ពស់)',
      contextPassage:
        'ក្រុមសិស្សបរិស្ថានប្រមូលសំណាកទឹកភ្លៀងនៅតំបន់ឧស្សាហកម្មមួយ និងវាស់ឃើញកំហាប់អ៊ីយ៉ុងអ៊ីដ្រូញ៉ូម $[\\mathrm{H_3O^+}] = 10^{-4}\\text{ mol/L}$ ។ តាមស្តង់ដាអន្តរជាតិ ទឹកភ្លៀងធម្មតាមាន $\\mathrm{pH} \\approx 5.6$ ហើយបើ $\\mathrm{pH} < 5.6$ ចាត់ទុកជាភ្លៀងអាស៊ីត ។',
      prompt: 'ផ្អែកលើទិន្នន័យសំណាកទឹកភ្លៀងខាងលើ ចូរដោះស្រាយ៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'គណនាតម្លៃ $\\mathrm{pH}$ នៃសំណាកទឹកភ្លៀងនេះ រួចសន្និដ្ឋានថាជាភ្លៀងធម្មតា ឬភ្លៀងអាស៊ីត ។',
          points: 7,
          solutionSteps: [
            'រូបមន្ត៖ $\\mathrm{pH} = -\\log[\\mathrm{H_3O^+}] = -\\log(10^{-4}) = 4$ (ពិន្ទុ ៤)',
            'សន្និដ្ឋាន៖ ដោយ $\\mathrm{pH} = 4 < 5.6$ ដូច្នេះសំណាកនេះជា **ភ្លៀងអាស៊ីត** (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$\\mathrm{pH} = 4$ (ភ្លៀងអាស៊ីត)',
        },
        {
          subLabel: 'ខ.',
          prompt: 'ដើម្បីបន្សាបសំណាកអាស៊ីតខ្លាំង $\\mathrm{HCl}$ មាឌ $100\\text{ mL}$ កំហាប់ $0.1\\text{ mol/L}$ តើត្រូវប្រើម៉ាស $\\mathrm{NaOH}$ ($M = 40\\text{ g/mol}$) ប៉ុន្មានក្រាម?',
          points: 8,
          solutionSteps: [
            'សមីការបន្សាប៖ $\\mathrm{HCl + NaOH \\longrightarrow NaCl + H_2O}$ (ពិន្ទុ ២)',
            'ចំនួនម៉ូល៖ $n(\\mathrm{NaOH}) = n(\\mathrm{HCl}) = 0.1 \\times 0.1 = 0.01\\text{ mol}$ (ពិន្ទុ ៣)',
            'ម៉ាស $\\mathrm{NaOH}$៖ $m = 0.01 \\times 40 = 0.4\\text{ g}$ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$m = 0.4\\text{ g}$',
        },
      ],
      solutionSteps: [
        'ក. $\\mathrm{pH} = -\\log(10^{-4}) = 4 < 5.6 \\implies$ ភ្លៀងអាស៊ីត (ពិន្ទុ ៧)',
        'ខ. $n(\\mathrm{NaOH}) = 0.01\\text{ mol} \\implies m = 0.01 \\times 40 = 0.4\\text{ g}$ (ពិន្ទុ ៨)',
      ],
      finalAnswer: 'ដូចនេះ ទឹកភ្លៀងមាន $\\mathrm{pH} = 4$ (ភ្លៀងអាស៊ីត) និងត្រូវការ $\\mathrm{NaOH}$ ចំនួន $0.4\\text{ g}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការវិភាគតម្លៃ pH និងបញ្ហាបរិស្ថានភ្លៀងអាស៊ីតតាមស្តង់ដាតេស្ត PISA។',
      rubricTiers: [
        { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនា $\\mathrm{pH} = 4$ សន្និដ្ឋានភ្លៀងអាស៊ីត និងគណនា $0.4\\text{ g}$ ត្រឹមត្រូវទាំងអស់។' },
        { scoreValue: 7, label: 'ពិន្ទុមធ្យម (៧)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  // =========================================================================
  // 3. គណិតវិទ្យា (MATHEMATICS PISA ITEMS — Grades 7 to 11, Science & Social)
  // =========================================================================
  if (gNum <= 7) {
    if (isSocial || variant === 1) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ថវិកាដំណើរទស្សនកិច្ចសិក្សា និងភាគរយ',
        chapterLesson: 'ជ.២ ម.៣',
        learningOutcome: 'បង្កើតគំរូគណិតវិទ្យាដោះស្រាយបញ្ហាការបញ្ចុះតម្លៃជាភាគរយ និងការចែករំលែកចំណាយ',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 10,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'សង្គម (Societal)',
        pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងបកស្រាយលទ្ធផល',
        pisaLevel: 'កម្រិត ២ (មូលដ្ឋាន)',
        contextPassage:
          'ថ្នាក់ទី៧ មានសិស្ស $40$ នាក់គ្រោងទៅទស្សនកិច្ចសិក្សានៅសារមន្ទីរ ។ តម្លៃសំបុត្រចូលទស្សនាធម្មតា $5\\,000\\text{ រៀល/នាក់}$ ប៉ុន្តែក្រុមសិស្សទទួលបានការបញ្ចុះតម្លៃ $20\\%$ ។ លើសពីនេះ ត្រូវជួលរថយន្តក្រុងអស់ $240\\,000\\text{ រៀល}$ ។',
        prompt: 'ចូរគណនាគម្រោងថវិកាដំណើរទស្សនកិច្ចនេះ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាប្រាក់ទិញសំបុត្រសរុបក្រោយការបញ្ចុះតម្លៃ $20\\%$ ។',
            points: 5,
            solutionSteps: [
              'តម្លៃសំបុត្រសរុបមុនបញ្ចុះតម្លៃ៖ $40 \\times 5\\,000 = 200\\,000\\text{ រៀល}$ (ពិន្ទុ ២)',
              'ក្រោយបញ្ចុះ $20\\%$ (បង់ $80\\%$)៖ $200\\,000 \\times 0.8 = 160\\,000\\text{ រៀល}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$160\\,000\\text{ រៀល}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាចំណាយសរុបទាំងសំបុត្រ និងរថយន្ត រួចរកចំនួនប្រាក់ដែលសិស្សម្នាក់ត្រូវបង់ស្មើៗគ្នា ។',
            points: 5,
            solutionSteps: [
              'ចំណាយសរុប៖ $160\\,000 + 240\\,000 = 400\\,000\\text{ រៀល}$ (ពិន្ទុ ២)',
              'សិស្សម្នាក់ត្រូវបង់៖ $400\\,000 \\div 40 = 10\\,000\\text{ រៀល}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$10\\,000\\text{ រៀល/នាក់}$',
          },
        ],
        solutionSteps: [
          'ក. $40 \\times 5\\,000 \\times (1 - 0.2) = 160\\,000\\text{ រៀល}$ (ពិន្ទុ ៥)',
          'ខ. សរុប $160\\,000 + 240\\,000 = 400\\,000\\text{ រៀល} \\implies$ ម្នាក់បង់ $10\\,000\\text{ រៀល}$ (ពិន្ទុ ៥)',
        ],
        finalAnswer: 'ដូចនេះ ថ្លៃសំបុត្រសរុប $160\\,000\\text{ រៀល}$ និងសិស្សម្នាក់បង់ $10\\,000\\text{ រៀល}$ ។',
        questionPurpose: 'វាស់ស្ទង់អក្ខរកម្មគណិតវិទ្យា PISA លើភាគរយ និងការរៀបចំថវិកាក្នុងជីវភាព។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនា $160\\,000\\text{ រៀល}$ និង $10\\,000\\text{ រៀល/នាក់}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    return applyScaling({
      domain: 'តេស្ត PISA ៖ មាឌអាងស្តុកទឹកស្អាត និងប្រភាគ',
      chapterLesson: 'ជ.៤ ម.២',
      learningOutcome: 'គណនាមាឌប្រលេពីប៉ែតកែង អនុវត្តប្រភាគ និងគណនាថ្លៃទឹកស្អាតសហគមន៍',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'មធ្យម',
      durationMinutes: 15,
      points: 10,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'សង្គម (Societal)',
      pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងអនុវត្ត (Employ)',
      pisaLevel: 'កម្រិត ២ (មូលដ្ឋាន)',
      contextPassage:
        'សាលារៀនមួយសាងសង់អាងស្តុកទឹកស្អាតរាងប្រលេពីប៉ែតកែងដែលមានបណ្តោយ $4\\text{ m}$ ទទឹង $3\\text{ m}$ និងជម្រៅ $2\\text{ m}$ ។ គេបូមទឹកចូលត្រឹម $\\frac{3}{4}$ នៃមាឌអាងសរុប ដោយតម្លៃទឹកស្អាត $1\\,200\\text{ រៀល/m}^3$ ។',
      prompt: 'ផ្អែកលើព័ត៌មានខាងលើ ចូរដោះស្រាយ៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'គណនាមាឌអាងសរុប និងមាឌទឹកដែលបានបូមចូលអាង (គិតជា $\\mathrm{m}^3$) ។',
          points: 5,
          solutionSteps: [
            'មាឌអាងសរុប៖ $V = 4 \\times 3 \\times 2 = 24\\text{ m}^3$ (ពិន្ទុ ២)',
            'មាឌទឹកក្នុងអាង៖ $V_{\\text{ទឹក}} = \\frac{3}{4} \\times 24 = 18\\text{ m}^3$ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$V = 24\\text{ m}^3,\\; V_{\\text{ទឹក}} = 18\\text{ m}^3$',
        },
        {
          subLabel: 'ខ.',
          prompt: 'គណនាថ្លៃទឹកស្អាតសរុបដែលសាលារៀនត្រូវបង់សម្រាប់ទឹក $18\\text{ m}^3$ នេះ ។',
          points: 5,
          solutionSteps: [
            'ប្រាក់ត្រូវបង់៖ $18 \\times 1\\,200 = 21\\,600\\text{ រៀល}$ (ពិន្ទុ ៥)',
          ],
          finalAnswer: '$21\\,600\\text{ រៀល}$',
        },
      ],
      solutionSteps: [
        'ក. $V = 4 \\times 3 \\times 2 = 24\\text{ m}^3$, មាឌទឹក $= \\frac{3}{4}(24) = 18\\text{ m}^3$ (ពិន្ទុ ៥)',
        'ខ. ថ្លៃទឹក $= 18 \\times 1\\,200 = 21\\,600\\text{ រៀល}$ (ពិន្ទុ ៥)',
      ],
      finalAnswer: 'ដូចនេះ មាឌទឹកគឺ $18\\text{ m}^3$ និងត្រូវបង់ប្រាក់ $21\\,600\\text{ រៀល}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការអនុវត្តមាឌធរណីមាត្រ និងប្រភាគក្នុងជីវភាពសាលារៀនតាមស្តង់ដាតេស្ត PISA។',
      rubricTiers: [
        { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'គណនា $24\\text{ m}^3$, $18\\text{ m}^3$ និង $21\\,600\\text{ រៀល}$ ត្រឹមត្រូវទាំងអស់។' },
        { scoreValue: 5, label: 'ពិន្ទុមធ្យម (៥)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  if (gNum === 8) {
    if (isSocial || variant === 1) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ការប្រៀបធៀបកញ្ចប់អ៊ីនធឺណិតដោយសមីការលីនេអ៊ែរ',
        chapterLesson: 'ជ.៣ ម.២',
        learningOutcome: 'បង្កើតកន្សោមលីនេអ៊ែរ ដោះស្រាយសមីការ និងសម្រេចចិត្តជ្រើសរើសកញ្ចប់សេវាសមស្រប',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វាយតម្លៃ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 12,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'ផ្ទាល់ខ្លួន (Personal)',
        pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងបកស្រាយវាយតម្លៃ (Interpret & Evaluate)',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'បណ្ណាល័យសាលារៀនពិចារណាកញ្ចប់អ៊ីនធឺណិត $2$ ៖ កញ្ចប់ A គិតថ្លៃថេរ $80\\,000\\text{ រៀល/ខែ}$ បូក $2\\,000\\text{ រៀល}$ ក្នុង $1\\text{ GB}$ បន្ថែម ។ កញ្ចប់ B គិតថ្លៃថេរ $50\\,000\\text{ រៀល/ខែ}$ បូក $3\\,500\\text{ រៀល}$ ក្នុង $1\\text{ GB}$ បន្ថែម ។',
        prompt: 'តាង $x$ ជាចំនួន $\\text{GB}$ បន្ថែមក្នុងមួយខែ ចូរវិភាគ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'រកតម្លៃ $x$ ដែលធ្វើឱ្យកញ្ចប់ A និងកញ្ចប់ B មានថ្លៃចំណាយស្មើគ្នា ។',
            points: 6,
            solutionSteps: [
              'សមីការ៖ $80\\,000 + 2\\,000x = 50\\,000 + 3\\,500x$ (ពិន្ទុ ៣)',
              'ដោះស្រាយ៖ $30\\,000 = 1\\,500x \\implies x = 20\\text{ GB}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$x = 20\\text{ GB}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'ប្រសិនបើបណ្ណាល័យប្រើ $x = 30\\text{ GB}$ ក្នុងមួយខែ តើគួរជ្រើសរើសកញ្ចប់ណា ហើយសន្សំបានប៉ុន្មានរៀល?',
            points: 6,
            solutionSteps: [
              'កញ្ចប់ A៖ $80\\,000 + 2\\,000(30) = 140\\,000\\text{ រៀល}$ (ពិន្ទុ ២)',
              'កញ្ចប់ B៖ $50\\,000 + 3\\,500(30) = 155\\,000\\text{ រៀល}$ (ពិន្ទុ ២)',
              'គួរជ្រើសកញ្ចប់ A ព្រោះសន្សំបាន $155\\,000 - 140\\,000 = 15\\,000\\text{ រៀល/ខែ}$ (ពិន្ទុ ២)',
            ],
            finalAnswer: 'ជ្រើសកញ្ចប់ A សន្សំបាន $15\\,000\\text{ រៀល}$',
          },
        ],
        solutionSteps: [
          'ក. $80\\,000 + 2\\,000x = 50\\,000 + 3\\,500x \\iff x = 20\\text{ GB}$ (ពិន្ទុ ៦)',
          'ខ. ត្រង់ $30\\text{ GB}$៖ A $= 140\\,000\\text{ រៀល}$, B $= 155\\,000\\text{ រៀល} \\implies$ ជ្រើស A សន្សំ $15\\,000\\text{ រៀល}$ (ពិន្ទុ ៦)',
        ],
        finalAnswer: 'ដូចនេះ តម្លៃស្មើគ្នាត្រង់ $x = 20\\text{ GB}$ ហើយសម្រាប់ $30\\text{ GB}$ គួរជ្រើសកញ្ចប់ A (សន្សំ $15\\,000\\text{ រៀល}$) ។',
        questionPurpose: 'វាស់ស្ទង់ការប្រើសមីការដឺក្រេទី១ ដើម្បីប្រៀបធៀបតម្លៃ និងសម្រេចចិត្តតាមស្តង់ដាតេស្ត PISA។',
        rubricTiers: [
          { scoreValue: 12, label: 'ពិន្ទុពេញ (១២)', criteria: 'រក $x = 20\\text{ GB}$ ប្រៀបធៀប និងសន្និដ្ឋានសន្សំ $15\\,000\\text{ រៀល}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 6, label: 'ពិន្ទុមធ្យម (៦)', criteria: 'ដោះស្រាយត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    return applyScaling({
      domain: 'តេស្ត PISA ៖ ទ្រឹស្តីបទពីតាគ័រ និងការដំឡើងបន្ទះសូឡាលើដំបូល',
      chapterLesson: 'ជ.៥ ម.១',
      learningOutcome: 'អនុវត្តទ្រឹស្តីបទពីតាគ័រគណនាផ្ទៃដំបូល និងវិភាគរយៈពេលរួចដើមនៃបន្ទះសូឡា',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'មធ្យម',
      durationMinutes: 15,
      points: 12,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'វិជ្ជាជីវៈ (Occupational)',
      pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងអនុវត្ត (Employ)',
      pisaLevel: 'កម្រិត ៣ (មធ្យម)',
      contextPassage:
        'អគារសិក្សាមួយមានដំបូលរាងត្រីកោណសមបាត ដែលមានកម្ពស់ $h = 3\\text{ m}$ ពាក់កណ្តាលទទឹងបាត $b = 4\\text{ m}$ និងប្រវែងដំបូល $L = 10\\text{ m}$ ។ សាលាគ្រោងដំឡើងបន្ទះសូឡាលើផ្ទៃដំបូលមួយចំហៀង ដោយចំណាយដើមទុន $5\\,400\\,000\\text{ រៀល}$ និងអាចសន្សំថ្លៃភ្លើងបាន $180\\,000\\text{ រៀល/ខែ}$ ។',
      prompt: 'ចូរដោះស្រាយបញ្ហាដំឡើងសូឡាខាងក្រោម៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'ប្រើទ្រឹស្តីបទពីតាគ័ររកប្រវែងជម្រាលដំបូល $c$ និងគណនាក្រឡាផ្ទៃដំបូលមួយចំហៀង ។',
          points: 6,
          solutionSteps: [
            'តាមទ្រឹស្តីបទពីតាគ័រ៖ $c = \\sqrt{3^2 + 4^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5\\text{ m}$ (ពិន្ទុ ៣)',
            'ក្រឡាផ្ទៃមួយចំហៀង៖ $S = c \\times L = 5 \\times 10 = 50\\text{ m}^2$ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$c = 5\\text{ m},\\; S = 50\\text{ m}^2$',
        },
        {
          subLabel: 'ខ.',
          prompt: 'គណនារយៈពេលរួចដើមទុន (គិតជា ខែ និងឆ្នាំ) នៃការដំឡើងបន្ទះសូឡានេះ ។',
          points: 6,
          solutionSteps: [
            'ចំនួនខែរួចដើម៖ $N = \\frac{5\\,400\\,000}{180\\,000} = 30\\text{ ខែ}$ (ពិន្ទុ ៤)',
            'បំប្លែងជាឆ្នាំ៖ $\\frac{30}{12} = 2.5\\text{ ឆ្នាំ}$ (២ ឆ្នាំ ៦ ខែ) (ពិន្ទុ ២)',
          ],
          finalAnswer: '$30\\text{ ខែ}$ ($2.5\\text{ ឆ្នាំ}$)',
        },
      ],
      solutionSteps: [
        'ក. $c = \\sqrt{3^2 + 4^2} = 5\\text{ m}$, $S = 5 \\times 10 = 50\\text{ m}^2$ (ពិន្ទុ ៦)',
        'ខ. $N = \\frac{5\\,400\\,000}{180\\,000} = 30\\text{ ខែ} = 2.5\\text{ ឆ្នាំ}$ (ពិន្ទុ ៦)',
      ],
      finalAnswer: 'ដូចនេះ ផ្ទៃដំបូលមួយចំហៀងមាន $50\\text{ m}^2$ និងរួចដើមក្នុងរយៈពេល $2.5\\text{ ឆ្នាំ}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការអនុវត្តទ្រឹស្តីបទពីតាគ័រ និងការវិភាគហិរញ្ញវត្ថុថាមពលស្អាត (PISA)។',
      rubricTiers: [
        { scoreValue: 12, label: 'ពិន្ទុពេញ (១២)', criteria: 'គណនា $c = 5\\text{ m}$, $S = 50\\text{ m}^2$ និង $30\\text{ ខែ}$ ត្រឹមត្រូវទាំងអស់។' },
        { scoreValue: 6, label: 'ពិន្ទុមធ្យម (៦)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  if (gNum === 9) {
    if (isSocial || variant === 1) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ស្ថិតិទិន្នផលស្រូវសហគមន៍ និងប្រាក់ចំណេញ',
        chapterLesson: 'ជ.៦ ម.១',
        learningOutcome: 'គណនាមធ្យម មេដ្យាន និងវិភាគប្រាក់ចំណេញកសិករពីទិន្នន័យស្ថិតិជាក់ស្តែង',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 15,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'សង្គម (Societal)',
        pisaCompetency: 'បកស្រាយ និងវាយតម្លៃទិន្នន័យស្ថិតិ (Interpret & Evaluate)',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'សហគមន៍កសិកម្មមួយកត់ត្រាទិន្នផលស្រូវក្នុង $1\\text{ ហិកតា}$ របស់កសិករ $5$ គ្រួសារ (គិតជាតោន)៖ $3.2,\\; 3.8,\\; 4.0,\\; 4.4,\\; 4.6$ ។ តម្លៃលក់ស្រូវគឺ $1\\,100\\,000\\text{ រៀល/តោន}$ ហើយចំណាយដើមទុនផលិតជាមធ្យមគឺ $2\\,600\\,000\\text{ រៀល/ហិកតា}$ ។',
        prompt: 'ផ្អែកលើទិន្នន័យសហគមន៍កសិកម្មនេះ ចូរវិភាគ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាទិន្នផលមធ្យម ($\\bar{x}$) និងមេដ្យាន ($M_e$) នៃទិន្នន័យទាំង $5$ គ្រួសារ ។',
            points: 8,
            solutionSteps: [
              'ទិន្នផលមធ្យម៖ $\\bar{x} = \\frac{3.2 + 3.8 + 4.0 + 4.4 + 4.6}{5} = \\frac{20.0}{5} = 4.0\\text{ តោន/ហិកតា}$ (ពិន្ទុ ៥)',
              'ដោយទិន្នន័យរៀបតាមលំដាប់កើនរួច មេដ្យានគឺតម្លៃទី៣៖ $M_e = 4.0\\text{ តោន/ហិកតា}$ (ពិន្ទុ ៣)',
            ],
            finalAnswer: '$\\bar{x} = 4.0\\text{ តោន},\\; M_e = 4.0\\text{ តោន}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាប្រាក់ចំណេញសុទ្ធជាមធ្យមក្នុង $1\\text{ ហិកតា}$ របស់កសិករសហគមន៍នេះ ។',
            points: 7,
            solutionSteps: [
              'ចំណូលមធ្យម៖ $4.0 \\times 1\\,100\\,000 = 4\\,400\\,000\\text{ រៀល/ហិកតា}$ (ពិន្ទុ ៣)',
              'ប្រាក់ចំណេញសុទ្ធ៖ $4\\,400\\,000 - 2\\,600\\,000 = 1\\,800\\,000\\text{ រៀល/ហិកតា}$ (ពិន្ទុ ៤)',
            ],
            finalAnswer: '$1\\,800\\,000\\text{ រៀល/ហិកតា}$',
          },
        ],
        solutionSteps: [
          'ក. $\\bar{x} = \\frac{20}{5} = 4.0\\text{ តោន}$, $M_e = 4.0\\text{ តោន}$ (ពិន្ទុ ៨)',
          'ខ. ចំណេញសុទ្ធ $= 4\\,400\\,000 - 2\\,600\\,000 = 1\\,800\\,000\\text{ រៀល/ហិកតា}$ (ពិន្ទុ ៧)',
        ],
        finalAnswer: 'ដូចនេះ ទិន្នផលមធ្យម និងមេដ្យានស្មើ $4.0\\text{ តោន/ហិកតា}$ និងចំណេញសុទ្ធ $1\\,800\\,000\\text{ រៀល/ហិកតា}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការវិភាគស្ថិតិ និងសេដ្ឋកិច្ចកសិកម្មក្នុងជីវភាពកម្ពុជាតាមស្តង់ដាតេស្ត PISA។',
        rubricTiers: [
          { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនាមធ្យម មេដ្យាន និងប្រាក់ចំណេញសុទ្ធត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 8, label: 'ពិន្ទុមធ្យម (៨)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    return applyScaling({
      domain: 'តេស្ត PISA ៖ ត្រីកោណមាត្រវាស់កម្ពស់ប្រាសាទ និងបរិមាត្រសួន',
      chapterLesson: 'ជ.៥ ម.១',
      learningOutcome: 'ប្រើអនុគមន៍ត្រីកោណមាត្រវាស់កម្ពស់វត្ថុខ្ពស់ និងរកផ្ទៃអតិបរមាដោយកន្សោមដឺក្រេទី២',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'លំបាក',
      durationMinutes: 15,
      points: 15,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
      pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងអនុវត្ត (Employ)',
      pisaLevel: 'កម្រិត ៤ (ខ្ពស់)',
      contextPassage:
        'សិស្សម្នាក់ឈរចម្ងាយ $20\\text{ m}$ ពីជើងប៉មបុរាណមួយ ហើយវាស់មុំងើយឡើងទៅកំពូលប៉មបាន $45^\\circ$ (កម្ពស់ភ្នែកសិស្សពីដីគឺ $1.5\\text{ m}$) ។ នៅជុំវិញប៉ម គេចង់ព័ទ្ធសួនរាងចតុកោណកែងដោយប្រើរបងប្រវែងសរុប $40\\text{ m}$ ។',
      prompt: 'ចូរដោះស្រាយបញ្ហាវាស់វែង និងរចនាខាងក្រោម៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'គណនាកម្ពស់សរុបនៃប៉មបុរាណនេះ (យក $\\tan 45^\\circ = 1$) ។',
          points: 7,
          solutionSteps: [
            'កម្ពស់ផ្នែកលើភ្នែក៖ $h_1 = 20 \\times \\tan 45^\\circ = 20 \\times 1 = 20\\text{ m}$ (ពិន្ទុ ៤)',
            'កម្ពស់ប៉មសរុប៖ $H = 20 + 1.5 = 21.5\\text{ m}$ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$H = 21.5\\text{ m}$',
        },
        {
          subLabel: 'ខ.',
          prompt: 'តាងទទឹងសួនជា $x\\text{ (m)}$ ចូរសរសេរក្រឡាផ្ទៃ $S(x)$ និងរកវិមាត្រសួនដែលផ្តល់ក្រឡាផ្ទៃអតិបរមា ។',
          points: 8,
          solutionSteps: [
            'បណ្តោយសួនគឺ $20 - x \\implies S(x) = x(20 - x) = -x^2 + 20x = -(x - 10)^2 + 100$ (ពិន្ទុ ៥)',
            'ក្រឡាផ្ទៃអតិបរមា $S_{\\max} = 100\\text{ m}^2$ នៅពេល $x = 10\\text{ m}$ (សួនរាងការ៉េ $10\\text{ m} \\times 10\\text{ m}$) (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$10\\text{ m} \\times 10\\text{ m},\\; S_{\\max} = 100\\text{ m}^2$',
        },
      ],
      solutionSteps: [
        'ក. $H = 20\\tan 45^\\circ + 1.5 = 21.5\\text{ m}$ (ពិន្ទុ ៧)',
        'ខ. $S(x) = -(x - 10)^2 + 100 \\le 100 \\implies$ អតិបរមា $100\\text{ m}^2$ ត្រង់ $10\\text{ m} \\times 10\\text{ m}$ (ពិន្ទុ ៨)',
      ],
      finalAnswer: 'ដូចនេះ កម្ពស់ប៉មគឺ $21.5\\text{ m}$ និងសួនមានផ្ទៃអតិបរមា $100\\text{ m}^2$ ត្រង់វិមាត្រ $10\\text{ m} \\times 10\\text{ m}$ ។',
      questionPurpose: 'វាស់ស្ទង់ការផ្សារភ្ជាប់ត្រីកោណមាត្រ និងអតិបរមាដឺក្រេទី២ ក្នុងជីវិតពិត (PISA)។',
      rubricTiers: [
        { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'រក $H = 21.5\\text{ m}$ និង $S_{\\max} = 100\\text{ m}^2$ ត្រឹមត្រូវទាំងអស់។' },
        { scoreValue: 7, label: 'ពិន្ទុមធ្យម (៧)', criteria: 'គណនាត្រូវតែកម្ពស់ប៉ម $21.5\\text{ m}$ ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  if (gNum === 10) {
    if (isSocial || variant === 1) {
      return applyScaling({
        domain: 'តេស្ត PISA ៖ ប្រាក់សន្សំសហគមន៍ និងប្រូបាប៊ីលីតេជម្រើសជំនាញ',
        chapterLesson: 'ជ.៧ ម.១',
        learningOutcome: 'គណនាប្រាក់សន្សំមានការប្រាក់ និងវិភាគប្រូបាប៊ីលីតេទិន្នន័យសង្គម',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'វិភាគ',
        difficulty: 'មធ្យម',
        durationMinutes: 15,
        points: 15,
        source: 'អ្នកនិពន្ធ',
        pisaContext: 'សង្គម (Societal)',
        pisaCompetency: 'បកស្រាយ និងវាយតម្លៃទិន្នន័យសេដ្ឋកិច្ច-សង្គម (Interpret & Evaluate)',
        pisaLevel: 'កម្រិត ៣ (មធ្យម)',
        contextPassage:
          'គ្រួសារមួយដាក់ប្រាក់សន្សំ $2\\,000\\,000\\text{ រៀល}$ ក្នុងធនាគារដែលផ្តល់អត្រាការប្រាក់សមាស $5\\%$ ក្នុង $1$ ឆ្នាំ ។ ក្នុងការស្ទង់មតិយុវជន $120$ នាក់ក្នុងឃុំ មាន $72$ នាក់ជ្រើសរើសជំនាញបច្ចេកវិទ្យាព័ត៌មាន (IT) និង $48$ នាក់ជ្រើសជំនាញកសិកម្មទំនើប ។',
        prompt: 'ចូរវិភាគទិន្នន័យហិរញ្ញវត្ថុ និងស្ទង់មតិខាងលើ៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនាប្រាក់សរុប (ដើម + ការប្រាក់) ដែលគ្រួសារទទួលបានក្រោយរយៈពេល $2$ ឆ្នាំ ។',
            points: 8,
            solutionSteps: [
              'ក្រោយឆ្នាំទី១៖ $A_1 = 2\\,000\\,000 \\times 1.05 = 2\\,100\\,000\\text{ រៀល}$ (ពិន្ទុ ៣)',
              'ក្រោយឆ្នាំទី២៖ $A_2 = 2\\,000\\,000 \\times (1.05)^2 = 2\\,205\\,000\\text{ រៀល}$ (ពិន្ទុ ៥)',
            ],
            finalAnswer: '$2\\,205\\,000\\text{ រៀល}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'បើជ្រើសយកយុវជនម្នាក់ដោយចៃដន្យ ចូរគណនាប្រូបាប៊ីលីតេដែលយុវជននោះជ្រើសជំនាញ IT និងបកស្រាយជាភាគរយ ។',
            points: 7,
            solutionSteps: [
              'ប្រូបាប៊ីលីតេ៖ $P(\\text{IT}) = \\frac{72}{120} = \\frac{3}{5} = 0.6$ (ពិន្ទុ ៥)',
              'បកស្រាយ៖ ស្មើនឹង $60\\%$ នៃយុវជនក្នុងឃុំចាប់អារម្មណ៍ជំនាញ IT (ពិន្ទុ ២)',
            ],
            finalAnswer: '$P(\\text{IT}) = 0.6 = 60\\%$',
          },
        ],
        solutionSteps: [
          'ក. $A_2 = 2\\,000\\,000(1.05)^2 = 2\\,205\\,000\\text{ រៀល}$ (ពិន្ទុ ៨)',
          'ខ. $P(\\text{IT}) = \\frac{72}{120} = 0.6 = 60\\%$ (ពិន្ទុ ៧)',
        ],
        finalAnswer: 'ដូចនេះ ក្រោយ $2$ ឆ្នាំទទួលបាន $2\\,205\\,000\\text{ រៀល}$ និង $P(\\text{IT}) = 60\\%$ ។',
        questionPurpose: 'វាស់ស្ទង់អក្ខរកម្មហិរញ្ញវត្ថុ និងប្រូបាប៊ីលីតេក្នុងបរិបទសង្គមតាមស្តង់ដាតេស្ត PISA។',
        rubricTiers: [
          { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនា $2\\,205\\,000\\text{ រៀល}$ និង $P(\\text{IT}) = 60\\%$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 8, label: 'ពិន្ទុមធ្យម (៨)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      });
    }

    return applyScaling({
      domain: 'តេស្ត PISA ៖ អនុគមន៍ដឺក្រេទី២ និងប្រាក់ចំណេញអតិបរមាសហគ្រាស',
      chapterLesson: 'ជ.៣ ម.២',
      learningOutcome: 'អនុវត្តអនុគមន៍ប៉ារ៉ាបូលរកតម្លៃអតិបរមា និងកម្រិតរួចដើមក្នុងអាជីវកម្ម',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វាយតម្លៃ',
      difficulty: 'លំបាក',
      durationMinutes: 20,
      points: 15,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'វិជ្ជាជីវៈ (Occupational)',
      pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងវាយតម្លៃលទ្ធផល',
      pisaLevel: 'កម្រិត ៤ (ខ្ពស់)',
      contextPassage:
        'សហគ្រាសខ្នាតតូចមួយផលិតដបទឹកបរិស្ថាន ដោយប្រាក់ចំណេញប្រចាំថ្ងៃ (គិតជាពាន់រៀល) កំណត់ដោយអនុគមន៍ $P(x) = -2x^2 + 120x - 1\\,000$ ដែល $x$ ជាចំនួនឈុតផលិត (១ ឈុត = ១០ ដប) ។',
      prompt: 'ផ្អែកលើគំរូប្រាក់ចំណេញខាងលើ ចូរវិភាគ៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'តើសហគ្រាសត្រូវផលិតប៉ុន្មានឈុត ($x$) ដើម្បីទទួលបានប្រាក់ចំណេញអតិបរមា ហើយប្រាក់ចំណេញអតិបរមាស្មើប៉ុន្មានរៀល?',
          points: 8,
          solutionSteps: [
            'អាប់ស៊ីសកំពូលប៉ារ៉ាបូល៖ $x_0 = -\\frac{b}{2a} = -\\frac{120}{2(-2)} = 30$ ឈុត ($300$ ដប) (ពិន្ទុ ៤)',
            'ប្រាក់ចំណេញអតិបរមា៖ $P(30) = -2(30)^2 + 120(30) - 1\\,000 = 800$ ពាន់រៀល $= 800\\,000\\text{ រៀល}$ (ពិន្ទុ ៤)',
          ],
          finalAnswer: '$x = 30$ ឈុត, $P_{\\max} = 800\\,000\\text{ រៀល}$',
        },
        {
          subLabel: 'ខ.',
          prompt: 'រកចន្លោះចំនួនឈុត $x$ ដែលធ្វើឱ្យសហគ្រាសមិនខាត ($P(x) \\ge 0$) ។',
          points: 7,
          solutionSteps: [
            'ដោះស្រាយ $P(x) = 0 \\iff -2(x^2 - 60x + 500) = 0 \\iff (x - 10)(x - 50) = 0$ (ពិន្ទុ ៤)',
            'ដោយ $a = -2 < 0$ នោះ $P(x) \\ge 0 \\iff 10 \\le x \\le 50$ ឈុត (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$10 \\le x \\le 50$ ឈុត',
        },
      ],
      solutionSteps: [
        'ក. $x_0 = 30$ ឈុត, $P(30) = 800$ ពាន់រៀល $= 800\\,000\\text{ រៀល}$ (ពិន្ទុ ៨)',
        'ខ. $(x-10)(x-50) \\le 0 \\iff 10 \\le x \\le 50$ ឈុត (ពិន្ទុ ៧)',
      ],
      finalAnswer: 'ដូចនេះ ផលិត $30$ ឈុតចំណេញអតិបរមា $800\\,000\\text{ រៀល}$ និងមិនខាតពេល $10 \\le x \\le 50$ ឈុត ។',
      questionPurpose: 'វាស់ស្ទង់ការប្រើអនុគមន៍ដឺក្រេទី២ វិភាគផលិតកម្ម និងប្រាក់ចំណេញតាមស្តង់ដាតេស្ត PISA។',
      rubricTiers: [
        { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'រកកំពូលប៉ារ៉ាបូល ចំណេញអតិបរមា និងចន្លោះ $10 \\le x \\le 50$ ត្រឹមត្រូវទាំងអស់។' },
        { scoreValue: 8, label: 'ពិន្ទុមធ្យម (៨)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  // Grade 11 Mathematics PISA (Science vs Social)
  if (isSocial || variant === 1) {
    return applyScaling({
      domain: 'តេស្ត PISA ៖ ស្វ៊ីតនព្វន្តនៃកំណើនភ្ញៀវទេសចរសហគមន៍',
      chapterLesson: 'ជ.២ ម.២',
      learningOutcome: 'បង្កើតគំរូស្វ៊ីតនព្វន្តព្យាករណ៍ចំនួនភ្ញៀវទេសចរ និងចំណូលសហគមន៍',
      curriculumAlignment: 'standard',
      format: 'essay',
      cognitiveLevel: 'វិភាគ',
      difficulty: 'មធ្យម',
      durationMinutes: 15,
      points: 15,
      source: 'អ្នកនិពន្ធ',
      pisaContext: 'សង្គម (Societal)',
      pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) និងបកស្រាយលទ្ធផលសេដ្ឋកិច្ច',
      pisaLevel: 'កម្រិត ៣ (មធ្យម)',
      contextPassage:
        'តំបន់អេកូទេសចរណ៍សហគមន៍មួយទទួលបានភ្ញៀវទេសចរ $u_1 = 200$ នាក់ក្នុងខែទី១ ។ ដោយសារការផ្សព្វផ្សាយល្អ ចំនួនភ្ញៀវកើនឡើងថេរ $d = 50$ នាក់រៀងរាល់ខែជាស្វ៊ីតនព្វន្ត $(u_n)$ ។',
      prompt: 'ផ្អែកលើគំរូស្វ៊ីតនព្វន្តខាងលើ ចូរដោះស្រាយ៖',
      subItems: [
        {
          subLabel: 'ក.',
          prompt: 'សរសេរតួទូទៅ $u_n$ និងគណនាចំនួនភ្ញៀវទេសចរនៅខែទី៦ ($u_6$) ។',
          points: 7,
          solutionSteps: [
            'តួទូទៅស្វ៊ីតនព្វន្ត៖ $u_n = u_1 + (n-1)d = 200 + 50(n-1) = 50n + 150$ (ពិន្ទុ ៤)',
            'នៅខែទី៦៖ $u_6 = 50(6) + 150 = 450$ នាក់ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$u_n = 50n + 150,\\; u_6 = 450$ នាក់',
        },
        {
          subLabel: 'ខ.',
          prompt: 'គណនាចំនួនភ្ញៀវទេសចរសរុបក្នុងឆមាសទី១ ($6$ ខែដំបូង) និងចំណូលសរុប បើភ្ញៀវម្នាក់ចំណាយជាមធ្យម $20\\,000\\text{ រៀល}$ ។',
          points: 8,
          solutionSteps: [
            'ភ្ញៀវសរុប $6$ ខែ៖ $S_6 = \\frac{6(u_1 + u_6)}{2} = 3(200 + 450) = 1\\,950$ នាក់ (ពិន្ទុ ៥)',
            'ចំណូលសហគមន៍៖ $1\\,950 \\times 20\\,000 = 39\\,000\\,000\\text{ រៀល}$ (ពិន្ទុ ៣)',
          ],
          finalAnswer: '$S_6 = 1\\,950$ នាក់, ចំណូល $39\\,000\\,000\\text{ រៀល}$',
        },
      ],
      solutionSteps: [
        'ក. $u_n = 50n + 150 \\implies u_6 = 450$ នាក់ (ពិន្ទុ ៧)',
        'ខ. $S_6 = \\frac{6(200+450)}{2} = 1\\,950$ នាក់ $\\implies$ ចំណូល $39\\,000\\,000\\text{ រៀល}$ (ពិន្ទុ ៨)',
      ],
      finalAnswer: 'ដូចនេះ ខែទី៦ មានភ្ញៀវ $450$ នាក់ និងសរុប $6$ ខែមាន $1\\,950$ នាក់ (ចំណូល $39\\,000\\,000\\text{ រៀល}$) ។',
      questionPurpose: 'វាស់ស្ទង់ការអនុវត្តស្វ៊ីតនព្វន្តក្នុងការព្យាករណ៍សេដ្ឋកិច្ច-សង្គម (PISA)។',
      rubricTiers: [
        { scoreValue: 15, label: 'ពិន្ទុពេញ (១៥)', criteria: 'គណនា $u_6 = 450$, $S_6 = 1\\,950$ និងចំណូល $39\\,000\\,000\\text{ រៀល}$ ត្រឹមត្រូវទាំងអស់។' },
        { scoreValue: 7, label: 'ពិន្ទុមធ្យម (៧)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
        { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
      ],
    });
  }

  // Grade 11 Science Mathematics PISA
  return applyScaling({
    domain: 'តេស្ត PISA ៖ ស្វ៊ីតធរណីមាត្រនៃកំណើនថាមពលសូឡាជាតិ',
    chapterLesson: 'ជ.២ ម.៣',
    learningOutcome: 'បង្កើតគំរូស្វ៊ីតធរណីមាត្រព្យាករណ៍ផលិតកម្មថាមពលកកើតឡើងវិញ និងផលបូកតួ',
    curriculumAlignment: 'standard',
    format: 'essay',
    cognitiveLevel: 'វាយតម្លៃ',
    difficulty: 'លំបាក',
    durationMinutes: 20,
    points: 20,
    source: 'អ្នកនិពន្ធ',
    pisaContext: 'វិទ្យាសាស្ត្រ (Scientific)',
    pisaCompetency: 'បង្កើតទម្រង់គណិតវិទ្យា (Formulate) អនុវត្ត និងវាយតម្លៃ',
    pisaLevel: 'កម្រិត ៤ (ខ្ពស់)',
    contextPassage:
      'ស្ថានីយថាមពលពន្លឺព្រះអាទិត្យមួយផលិតអគ្គិសនីបាន $u_1 = 500\\text{ MWh}$ នៅឆ្នាំទី១ ។ តាមផែនការពង្រីកបន្ទះសូឡា ផលិតកម្មថាមពលកើនឡើង $20\\%$ រៀងរាល់ឆ្នាំបង្កើតបានជាស្វ៊ីតធរណីមាត្រ $(u_n)$ ដែលមានផលធៀប $q = 1.2$ ។',
    prompt: 'ផ្អែកលើគំរូកំណើនថាមពលស្អាតនេះ ចូរដោះស្រាយ៖',
    subItems: [
      {
        subLabel: 'ក.',
        prompt: 'សរសេរតួទូទៅ $u_n$ និងគណនាថាមពលដែលផលិតបាននៅឆ្នាំទី៣ ($u_3$) ។',
        points: 10,
        solutionSteps: [
          'តួទូទៅស្វ៊ីតធរណីមាត្រ៖ $u_n = u_1 \\cdot q^{n-1} = 500 \\times (1.2)^{n-1}$ (ពិន្ទុ ៥)',
          'នៅឆ្នាំទី៣៖ $u_3 = 500 \\times (1.2)^2 = 500 \\times 1.44 = 720\\text{ MWh}$ (ពិន្ទុ ៥)',
        ],
        finalAnswer: '$u_3 = 720\\text{ MWh}$',
      },
      {
        subLabel: 'ខ.',
        prompt: 'គណនាថាមពលអគ្គិសនីសរុប $S_3$ ដែលស្ថានីយផលិតបានក្នុងរយៈពេល $3$ ឆ្នាំដំបូង ។',
        points: 10,
        solutionSteps: [
          'រូបមន្តផលបូកស្វ៊ីតធរណីមាត្រ៖ $S_3 = u_1 \\cdot \\frac{q^3 - 1}{q - 1} = 500 \\cdot \\frac{(1.2)^3 - 1}{1.2 - 1}$ (ពិន្ទុ ៥)',
          'គណនា៖ $S_3 = 500 \\cdot \\frac{1.728 - 1}{0.2} = 500 \\times 3.64 = 1\\,820\\text{ MWh}$ (ពិន្ទុ ៥)',
        ],
        finalAnswer: '$S_3 = 1\\,820\\text{ MWh}$',
      },
    ],
    solutionSteps: [
      'ក. $u_n = 500(1.2)^{n-1} \\implies u_3 = 500(1.44) = 720\\text{ MWh}$ (ពិន្ទុ ១០)',
      'ខ. $S_3 = 500 \\cdot \\frac{1.728 - 1}{0.2} = 1\\,820\\text{ MWh}$ (ពិន្ទុ ១០)',
    ],
    finalAnswer: 'ដូចនេះ ឆ្នាំទី៣ ផលិតបាន $720\\text{ MWh}$ និងសរុប $3$ ឆ្នាំគឺ $1\\,820\\text{ MWh}$ ។',
    questionPurpose: 'វាស់ស្ទង់ការប្រើស្វ៊ីតធរណីមាត្រព្យាករណ៍ថាមពលកកើតឡើងវិញតាមស្តង់ដាតេស្ត PISA។',
    rubricTiers: [
      { scoreValue: 20, label: 'ពិន្ទុពេញ (២០)', criteria: 'សរសេរតួទូទៅ គណនា $u_3 = 720\\text{ MWh}$ និង $S_3 = 1\\,820\\text{ MWh}$ ត្រឹមត្រូវទាំងអស់។' },
      { scoreValue: 10, label: 'ពិន្ទុមធ្យម (១០)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
      { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
    ],
  });
}

/**
 * Ensures any exam package for Grades 7–11 (Science, Social, or General) has a linked PISA test item.
 * Rebalances the last non-PISA essay item if needed so totalScore and durationMinutes stay exact.
 */
export function attachPisaIfMissing(pkg: ExamPackage): ExamPackage {
  if (!isPisaTargetGrade(pkg.metadata.grade)) return pkg;
  if (pkg.items.some((it) => it.isPisa)) return pkg;

  const pisaItem = buildPisaTestItem(
    pkg.metadata.grade,
    pkg.metadata.subject,
    pkg.metadata.track,
    {
      orderLabel: `${toKhmerDigits(pkg.items.length + 1)}.`,
      points: Math.min(15, Math.max(10, Math.round(pkg.metadata.totalScore * 0.2))),
      durationMinutes: Math.min(20, Math.max(10, Math.round(pkg.metadata.durationMinutes * 0.2))),
    }
  );

  const nextItems = [...pkg.items, pisaItem];
  const nextTotalScore = nextItems.reduce((s, it) => s + it.points, 0);
  const nextDuration = nextItems.reduce((s, it) => s + it.durationMinutes, 0);

  return {
    ...pkg,
    metadata: {
      ...pkg.metadata,
      totalScore: nextTotalScore,
      durationMinutes: nextDuration,
    },
    items: nextItems,
  };
}

// =========================================================================
// BUILT-IN OFFICIAL EXAM SUITES WITH PISA TEST (Grades 8, 9, 10, 11 Social)
// Completing full Grade 7–11 (Science & Social) coverage alongside exam-samples.ts
// =========================================================================
export const PISA_GRADE_EXAM_SAMPLES: ExamPackage[] = [
  // 1. ថ្នាក់ទី១១ វិទ្យាសាស្ត្រសង្គម — គណិតវិទ្យា (ប្រឡងឆមាសទី១ + តេស្ត PISA) — 75 pts / 90 min
  {
    id: 'skun-g11-soc-math-sem1-pisa-2026',
    title: 'ប្រឡងឆមាសលើកទី១ — គណិតវិទ្យា ថ្នាក់ទី១១ វិទ្យាសាស្ត្រសង្គម (ភ្ជាប់តេស្ត PISA)',
    createdAt: '2026-03-16',
    metadata: {
      schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
      provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា ខេត្តកំពង់ចាម',
      examType: 'semester1',
      examTitle: 'ប្រឡងឆមាសលើកទី១',
      monthLabel: 'ឆមាសលើកទី១',
      academicYear: '២០២៥-២០២៦',
      examSessionDate: '១៦ មីនា ២០២៦',
      grade: 'ថ្នាក់ទី១១',
      track: 'វិទ្យាសាស្ត្រសង្គម',
      subject: 'គណិតវិទ្យា',
      durationMinutes: 90,
      totalScore: 75,
      authorName: 'សៀក ម៉ៅ',
      authorPhone: '096 86 24 009',
      lunarDate: 'ថ្ងៃចន្ទ ១៣រោច ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩',
      solarDate: 'ស្គន់ ថ្ងៃទី១៦ ខែមីនា ឆ្នាំ២០២៦',
      locationName: 'ស្គន់',
    },
    instructions: [
      'ផ្នែកទី១៖ ជ្រើសរើសចម្លើយត្រឹមត្រូវតែមួយគត់ (ក ខ គ ឬ ឃ) ។',
      'ផ្នែកទី២ និងផ្នែកទី៣ (តេស្ត PISA)៖ សរសេរដំណោះស្រាយ និងការបកស្រាយឱ្យបានច្បាស់លាស់ ។',
    ],
    items: [
      {
        id: 'g11-soc-mcq-1',
        code: 'M11S-1-1-1',
        orderLabel: '១.',
        sectionGroup: 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស',
        domain: 'ស្វ៊ីតនព្វន្ត',
        chapterLesson: 'ជ.២ ម.២',
        learningOutcome: 'គណនាតួនៃស្វ៊ីតនព្វន្តដោយស្គាល់តួទី១ និងផលសងរួម',
        curriculumAlignment: 'program',
        format: 'mcq',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'ងាយ',
        durationMinutes: 10,
        points: 10,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'ស្វ៊ីតនព្វន្ត $(u_n)$ មាន $u_1 = 4$ និងផលសងរួម $d = 3$ ។ តើតម្លៃ $u_5$ ស្មើនឹងប៉ុន្មាន?',
        mcqOptions: [
          { label: 'ក', text: '$13$', isCorrect: false, analysis: 'ខុស ៖ សិស្សគណនា $u_4 = 4 + 3(3) = 13$ ។' },
          { label: 'ខ', text: '$16$', isCorrect: true, analysis: 'ត្រឹមត្រូវ ៖ $u_5 = u_1 + 4d = 4 + 4(3) = 16$ ។' },
          { label: 'គ', text: '$19$', isCorrect: false, analysis: 'ខុស ៖ សិស្សប្រើ $n$ ជំនួស $n-1$ ($4 + 5(3) = 19$) ។' },
          { label: 'ឃ', text: '$12$', isCorrect: false, analysis: 'ខុស ៖ សិស្សគុណ $4 \\times 3 = 12$ ។' },
        ],
        solutionSteps: ['តាមរូបមន្ត $u_n = u_1 + (n-1)d \\implies u_5 = 4 + 4(3) = 16$ (ពិន្ទុ ១០)'],
        finalAnswer: 'ចម្លើយត្រឹមត្រូវគឺ ខ. $16$ ។',
        questionPurpose: 'វាស់ស្ទង់ការអនុវត្តរូបមន្តតួទូទៅស្វ៊ីតនព្វន្តសម្រាប់ថ្នាក់សង្គម។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ ខ. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬរំលង ។' },
        ],
      },
      {
        id: 'g11-soc-essay-1',
        code: 'M11S-3-1-I',
        orderLabel: 'I.',
        sectionGroup: 'ផ្នែកទី២៖ សំណួរសរសេរ',
        domain: 'អនុគមន៍អិចស្ប៉ូណង់ស្យែល និងលោការីត',
        chapterLesson: 'ជ.៣ ម.២',
        learningOutcome: 'ដោះស្រាយសមីការអិចស្ប៉ូណង់ស្យែល និងលោការីតមូលដ្ឋាន',
        curriculumAlignment: 'program',
        format: 'essay',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'មធ្យម',
        durationMinutes: 30,
        points: 25,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'ដោះស្រាយសមីការខាងក្រោម៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: '$2^{x+1} = 16$',
            points: 12,
            solutionSteps: [
              'សរសេរ $16 = 2^4 \\implies 2^{x+1} = 2^4$ (ពិន្ទុ ៦)',
              '$x + 1 = 4 \\implies x = 3$ (ពិន្ទុ ៦)',
            ],
            finalAnswer: '$x = 3$',
          },
          {
            subLabel: 'ខ.',
            prompt: '$\\log_3(2x - 1) = 2$',
            points: 13,
            solutionSteps: [
              'លក្ខខណ្ឌ៖ $2x - 1 > 0 \\iff x > \\frac{1}{2}$ (ពិន្ទុ ៣)',
              'តាមនិយមន័យលោការីត៖ $2x - 1 = 3^2 = 9$ (ពិន្ទុ ៥)',
              '$2x = 10 \\implies x = 5$ (ផ្ទៀងផ្ទាត់លក្ខខណ្ឌ) (ពិន្ទុ ៥)',
            ],
            finalAnswer: '$x = 5$',
          },
        ],
        solutionSteps: [
          'ក. $2^{x+1} = 2^4 \\implies x = 3$ (ពិន្ទុ ១២)',
          'ខ. $2x - 1 = 9 \\implies x = 5$ (ពិន្ទុ ១៣)',
        ],
        finalAnswer: 'ដូចនេះ ក. $x = 3$ និង ខ. $x = 5$ ។',
        questionPurpose: 'វាស់ស្ទង់ការដោះស្រាយសមីការអិចស្ប៉ូណង់ស្យែល និងលោការីតសម្រាប់ថ្នាក់សង្គម។',
        rubricTiers: [
          { scoreValue: 25, label: 'ពិន្ទុពេញ (២៥)', criteria: 'ដោះស្រាយត្រូវទាំង ក. និង ខ. ព្រមទាំងដាក់លក្ខខណ្ឌ។' },
          { scoreValue: 12, label: 'ពិន្ទុមធ្យម (១២)', criteria: 'ដោះស្រាយត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      },
      {
        id: 'g11-soc-essay-2',
        code: 'M11S-4-1-II',
        orderLabel: 'II.',
        sectionGroup: 'ផ្នែកទី២៖ សំណួរសរសេរ',
        domain: 'ដេរីវេនៃអនុគមន៍ពហុធា',
        chapterLesson: 'ជ.៤ ម.១',
        learningOutcome: 'គណនាដេរីវេ និងសរសេរសមីការបន្ទាត់ប៉ះនឹងក្រាបអនុគមន៍ពហុធា',
        curriculumAlignment: 'standard',
        format: 'essay',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'មធ្យម',
        durationMinutes: 30,
        points: 25,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'គេឱ្យអនុគមន៍ $f(x) = x^3 - 3x^2 + 2$ ។',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: "គណនាដេរីវេ $f'(x)$ និងដោះស្រាយសមីការ $f'(x) = 0$ ។",
            points: 13,
            solutionSteps: [
              "$f'(x) = 3x^2 - 6x$ (ពិន្ទុ ៦)",
              "$3x^2 - 6x = 0 \\iff 3x(x - 2) = 0 \\implies x = 0$ ឬ $x = 2$ (ពិន្ទុ ៧)",
            ],
            finalAnswer: '$x = 0$ ឬ $x = 2$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'សរសេរសមីការបន្ទាត់ប៉ះនឹងក្រាបត្រង់ចំណុចមានអាប់ស៊ីស $x_0 = 1$ ។',
            points: 12,
            solutionSteps: [
              "គណនា $f(1) = 1 - 3 + 2 = 0$ និង $f'(1) = 3 - 6 = -3$ (ពិន្ទុ ៦)",
              'សមីការបន្ទាត់ប៉ះ៖ $y = -3(x - 1) + 0 = -3x + 3$ (ពិន្ទុ ៦)',
            ],
            finalAnswer: '$y = -3x + 3$',
          },
        ],
        solutionSteps: [
          "ក. $f'(x) = 3x^2 - 6x = 0 \\implies x = 0, x = 2$ (ពិន្ទុ ១៣)",
          'ខ. $y = -3(x - 1) = -3x + 3$ (ពិន្ទុ ១២)',
        ],
        finalAnswer: "ដូចនេះ $f'(x) = 3x^2 - 6x$ ($x=0, 2$) និងបន្ទាត់ប៉ះគឺ $y = -3x + 3$ ។",
        questionPurpose: 'វាស់ស្ទង់ការគណនាដេរីវេ និងបន្ទាត់ប៉ះតាមកម្មវិធីថ្នាក់ទី១១ សង្គម។',
        rubricTiers: [
          { scoreValue: 25, label: 'ពិន្ទុពេញ (២៥)', criteria: 'គណនាដេរីវេ រកឫស និងសរសេរសមីការបន្ទាត់ប៉ះត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 13, label: 'ពិន្ទុមធ្យម (១៣)', criteria: 'ដោះស្រាយត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      },
      buildPisaTestItem('ថ្នាក់ទី១១', 'គណិតវិទ្យា', 'វិទ្យាសាស្ត្រសង្គម', {
        id: 'pisa-sample-g11-soc-math',
        orderLabel: 'III.',
        points: 15,
        durationMinutes: 20,
      }),
    ],
  },

  // 2. ថ្នាក់ទី១០ វិទ្យាសាស្ត្រ — រូបវិទ្យា (ប្រឡងប្រចាំខែ + តេស្ត PISA) — 50 pts / 60 min
  {
    id: 'skun-g10-sci-phy-month-pisa-2026',
    title: 'ប្រឡងប្រចាំខែ មករា — រូបវិទ្យា ថ្នាក់ទី១០ វិទ្យាសាស្ត្រ (ភ្ជាប់តេស្ត PISA)',
    createdAt: '2026-01-25',
    metadata: {
      schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
      provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា ខេត្តកំពង់ចាម',
      examType: 'monthly',
      examTitle: 'ប្រឡងប្រចាំខែ មករា',
      monthLabel: 'មករា',
      academicYear: '២០២៥-២០២៦',
      examSessionDate: '២៥ មករា ២០២៦',
      grade: 'ថ្នាក់ទី១០',
      track: 'វិទ្យាសាស្ត្រ',
      subject: 'រូបវិទ្យា',
      durationMinutes: 60,
      totalScore: 50,
      authorName: 'សៀក ម៉ៅ',
      authorPhone: '096 86 24 009',
      lunarDate: 'ថ្ងៃអាទិត្យ ៧កើត ខែមាឃ ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩',
      solarDate: 'ស្គន់ ថ្ងៃទី២៥ ខែមករា ឆ្នាំ២០២៦',
      locationName: 'ស្គន់',
    },
    instructions: [
      'ផ្នែកទី១៖ ជ្រើសរើសចម្លើយត្រឹមត្រូវតែមួយគត់ (ក ខ គ ឬ ឃ) ។',
      'ផ្នែកទី២ និងផ្នែកទី៣ (តេស្ត PISA)៖ បង្ហាញទិន្នន័យ រូបមន្ត និងខ្នាត SI ឱ្យបានច្បាស់លាស់ ។',
    ],
    items: [
      {
        id: 'g10-phy-mcq-1',
        code: 'P10N-1-1-1',
        orderLabel: '១.',
        sectionGroup: 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស',
        domain: 'ស៊ីនេម៉ាទិច',
        chapterLesson: 'ជ.១ ម.២',
        learningOutcome: 'កំណត់ខ្នាត SI នៃសំទុះ និងអត្ថន័យរូបវិទ្យា',
        curriculumAlignment: 'program',
        format: 'mcq',
        cognitiveLevel: 'ចងចាំ',
        difficulty: 'ងាយ',
        durationMinutes: 10,
        points: 10,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'ក្នុងប្រព័ន្ធខ្នាតអន្តរជាតិ (SI) តើសំទុះមានខ្នាតជាអ្វី?',
        mcqOptions: [
          { label: 'ក', text: '$\\mathrm{m/s}$', isCorrect: false, analysis: 'ខុស ៖ នេះជាខ្នាតល្បឿន ។' },
          { label: 'ខ', text: '$\\mathrm{m/s^2}$', isCorrect: true, analysis: 'ត្រឹមត្រូវ ៖ $a = \\frac{\\Delta v}{\\Delta t}$ មានខ្នាត $\\mathrm{m/s^2}$ ។' },
          { label: 'គ', text: '$\\mathrm{N}$', isCorrect: false, analysis: 'ខុស ៖ ញូតុនជាខ្នាតកម្លាំង ។' },
          { label: 'ឃ', text: '$\\mathrm{J}$', isCorrect: false, analysis: 'ខុស ៖ ស៊ូលជាខ្នាតថាមពល ។' },
        ],
        solutionSteps: ['សំទុះ $a = \\frac{\\Delta v}{\\Delta t}$ មានខ្នាត $\\mathrm{m/s^2}$ (ពិន្ទុ ១០)'],
        finalAnswer: 'ចម្លើយត្រឹមត្រូវគឺ ខ. $\\mathrm{m/s^2}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការយល់ដឹងខ្នាត SI នៃសំទុះ។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ ខ. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬរំលង ។' },
        ],
      },
      {
        id: 'g10-phy-essay-1',
        code: 'P10N-1-3-I',
        orderLabel: 'I.',
        sectionGroup: 'ផ្នែកទី២៖ សំណួរសរសេរ',
        domain: 'ទម្លាក់សេរី',
        chapterLesson: 'ជ.១ ម.៣',
        learningOutcome: 'គណនាល្បឿន និងកម្ពស់ក្នុងចលនាទម្លាក់សេរី',
        curriculumAlignment: 'program',
        format: 'essay',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'មធ្យម',
        durationMinutes: 30,
        points: 25,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'គេទម្លាក់ដុំថ្មមួយដោយគ្មានល្បឿនដើមពីកំពូលអគារកម្ពស់ $h = 45\\text{ m}$ (យក $g = 10\\text{ m/s}^2$ មិនគិតកម្លាំងទប់ខ្យល់) ។',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'គណនារយៈពេល $t$ ដែលដុំថ្មធ្លាក់ដល់ដី ។',
            points: 13,
            solutionSteps: [
              'រូបមន្តកម្ពស់ទម្លាក់សេរី៖ $h = \\frac{1}{2}gt^2$ (ពិន្ទុ ៥)',
              '$t = \\sqrt{\\frac{2h}{g}} = \\sqrt{\\frac{2 \\times 45}{10}} = \\sqrt{9} = 3\\text{ s}$ (ពិន្ទុ ៨)',
            ],
            finalAnswer: '$t = 3\\text{ s}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាល្បឿនរបស់ដុំថ្មនៅខណៈធ្លាក់ប៉ះដី ។',
            points: 12,
            solutionSteps: [
              'រូបមន្តល្បឿន៖ $v = gt = 10 \\times 3 = 30\\text{ m/s}$ (ពិន្ទុ ១២)',
            ],
            finalAnswer: '$v = 30\\text{ m/s}$',
          },
        ],
        solutionSteps: [
          'ក. $t = \\sqrt{\\frac{2(45)}{10}} = 3\\text{ s}$ (ពិន្ទុ ១៣)',
          'ខ. $v = 10 \\times 3 = 30\\text{ m/s}$ (ពិន្ទុ ១២)',
        ],
        finalAnswer: 'ដូចនេះ រយៈពេលធ្លាក់ $t = 3\\text{ s}$ និងល្បឿនប៉ះដី $v = 30\\text{ m/s}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការអនុវត្តរូបមន្តទម្លាក់សេរី។',
        rubricTiers: [
          { scoreValue: 25, label: 'ពិន្ទុពេញ (២៥)', criteria: 'គណនា $t = 3\\text{ s}$ និង $v = 30\\text{ m/s}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 13, label: 'ពិន្ទុមធ្យម (១៣)', criteria: 'គណនាត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      },
      buildPisaTestItem('ថ្នាក់ទី១០', 'រូបវិទ្យា', 'វិទ្យាសាស្ត្រ', {
        id: 'pisa-sample-g10-sci-phy',
        orderLabel: 'II.',
        points: 15,
        durationMinutes: 20,
      }),
    ],
  },

  // 3. ថ្នាក់ទី៩ វិទ្យាសាស្ត្រ — គីមីវិទ្យា (ប្រឡងឆមាសទី១ + តេស្ត PISA) — 50 pts / 60 min
  {
    id: 'skun-g9-sci-chem-sem1-pisa-2026',
    title: 'ប្រឡងឆមាសលើកទី១ — គីមីវិទ្យា ថ្នាក់ទី៩ (ភ្ជាប់តេស្ត PISA)',
    createdAt: '2026-03-14',
    metadata: {
      schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
      provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា ខេត្តកំពង់ចាម',
      examType: 'semester1',
      examTitle: 'ប្រឡងឆមាសលើកទី១',
      monthLabel: 'ឆមាសលើកទី១',
      academicYear: '២០២៥-២០២៦',
      examSessionDate: '១៤ មីនា ២០២៦',
      grade: 'ថ្នាក់ទី៩',
      track: 'វិទ្យាសាស្ត្រ',
      subject: 'គីមីវិទ្យា',
      durationMinutes: 60,
      totalScore: 50,
      authorName: 'សៀក ម៉ៅ',
      authorPhone: '096 86 24 009',
      lunarDate: 'ថ្ងៃសៅរ៍ ១១រោច ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩',
      solarDate: 'ស្គន់ ថ្ងៃទី១៤ ខែមីនា ឆ្នាំ២០២៦',
      locationName: 'ស្គន់',
    },
    instructions: [
      'ផ្នែកទី១៖ ជ្រើសរើសចម្លើយត្រឹមត្រូវតែមួយគត់ (ក ខ គ ឬ ឃ) ។',
      'ផ្នែកទី២ និងផ្នែកទី៣ (តេស្ត PISA)៖ ថ្លឹងសមីការគីមី និងបង្ហាញការគណនាម៉ូលឱ្យបានច្បាស់លាស់ ។',
    ],
    items: [
      {
        id: 'g9-chem-mcq-1',
        code: 'C9N-1-1-1',
        orderLabel: '១.',
        sectionGroup: 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស',
        domain: 'អាស៊ីត-បាស និង pH',
        chapterLesson: 'ជ.២ ម.១',
        learningOutcome: 'កំណត់លក្ខណៈអាស៊ីត ណឺត និងបាសតាមមាត្រដ្ឋាន pH',
        curriculumAlignment: 'program',
        format: 'mcq',
        cognitiveLevel: 'យល់',
        difficulty: 'ងាយ',
        durationMinutes: 10,
        points: 10,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'សូលុយស្យុងមួយមានតម្លៃ $\\mathrm{pH} = 3$ ។ តើសូលុយស្យុងនេះមានលក្ខណៈជាអ្វី?',
        mcqOptions: [
          { label: 'ក', text: 'អាស៊ីត', isCorrect: true, analysis: 'ត្រឹមត្រូវ ៖ សូលុយស្យុងដែលមាន $\\mathrm{pH} < 7$ ជាអាស៊ីត ។' },
          { label: 'ខ', text: 'ណឺត', isCorrect: false, analysis: 'ខុស ៖ សូលុយស្យុងណឺតមាន $\\mathrm{pH} = 7$ ។' },
          { label: 'គ', text: 'បាសខ្សោយ', isCorrect: false, analysis: 'ខុស ៖ បាសមាន $\\mathrm{pH} > 7$ ។' },
          { label: 'ឃ', text: 'បាសខ្លាំង', isCorrect: false, analysis: 'ខុស ៖ បាសខ្លាំងមាន $\\mathrm{pH}$ ខិតជិត $14$ ។' },
        ],
        solutionSteps: ['ដោយ $\\mathrm{pH} = 3 < 7 \\implies$ សូលុយស្យុងមានលក្ខណៈអាស៊ីត (ពិន្ទុ ១០)'],
        finalAnswer: 'ចម្លើយត្រឹមត្រូវគឺ ក. អាស៊ីត ។',
        questionPurpose: 'វាស់ស្ទង់ការយល់ដឹងមាត្រដ្ឋាន pH ថ្នាក់ទី៩។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬរំលង ។' },
        ],
      },
      {
        id: 'g9-chem-essay-1',
        code: 'C9N-2-2-I',
        orderLabel: 'I.',
        sectionGroup: 'ផ្នែកទី២៖ សំណួរសរសេរ',
        domain: 'ប្រតិកម្មលោហៈជាមួយអាស៊ីត',
        chapterLesson: 'ជ.២ ម.២',
        learningOutcome: 'សរសេរសមីការ និងគណនាមាឌអ៊ីដ្រូសែនពីប្រតិកម្មស័ង្កសីជាមួយអាស៊ីតក្លរីឌ្រិច',
        curriculumAlignment: 'program',
        format: 'essay',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'មធ្យម',
        durationMinutes: 30,
        points: 25,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'គេឱ្យស័ង្កសី ($\\mathrm{Zn}$) $6.5\\text{ g}$ មានប្រតិកម្មសព្វជាមួយសូលុយស្យុង $\\mathrm{HCl}$ លើស ។ (គេឱ្យ $\\mathrm{Zn}=65, \\mathrm{H}=1, V_m = 22.4\\text{ L/mol}$)',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: 'សរសេរសមីការគីមីមានលំនឹង និងគណនាចំនួនម៉ូល $\\mathrm{Zn}$ ។',
            points: 12,
            solutionSteps: [
              'សមីការ៖ $\\mathrm{Zn + 2HCl \\longrightarrow ZnCl_2 + H_2\\uparrow}$ (ពិន្ទុ ៦)',
              'ចំនួនម៉ូល៖ $n(\\mathrm{Zn}) = \\frac{6.5}{65} = 0.1\\text{ mol}$ (ពិន្ទុ ៦)',
            ],
            finalAnswer: '$n(\\mathrm{Zn}) = 0.1\\text{ mol}$',
          },
          {
            subLabel: 'ខ.',
            prompt: 'គណនាមាឌឧស្ម័ន $\\mathrm{H_2}$ ដែលភាយឡើងនៅលក្ខខណ្ឌធម្មតា ។',
            points: 13,
            solutionSteps: [
              'តាមសមីការ៖ $n(\\mathrm{H_2}) = n(\\mathrm{Zn}) = 0.1\\text{ mol}$ (ពិន្ទុ ៦)',
              'មាឌឧស្ម័ន៖ $V(\\mathrm{H_2}) = 0.1 \\times 22.4 = 2.24\\text{ L}$ (ពិន្ទុ ៧)',
            ],
            finalAnswer: '$V(\\mathrm{H_2}) = 2.24\\text{ L}$',
          },
        ],
        solutionSteps: [
          'ក. $\\mathrm{Zn + 2HCl \\longrightarrow ZnCl_2 + H_2\\uparrow}$, $n(\\mathrm{Zn}) = 0.1\\text{ mol}$ (ពិន្ទុ ១២)',
          'ខ. $V(\\mathrm{H_2}) = 0.1 \\times 22.4 = 2.24\\text{ L}$ (ពិន្ទុ ១៣)',
        ],
        finalAnswer: 'ដូចនេះ $n(\\mathrm{Zn}) = 0.1\\text{ mol}$ និង $V(\\mathrm{H_2}) = 2.24\\text{ L}$ ។',
        questionPurpose: 'វាស់ស្ទង់ការគណនាស្តូគ្យូម៉ែត្រីប្រតិកម្មលោហៈជាមួយអាស៊ីត។',
        rubricTiers: [
          { scoreValue: 25, label: 'ពិន្ទុពេញ (២៥)', criteria: 'សរសេរសមីការ និងគណនា $0.1\\text{ mol}, 2.24\\text{ L}$ ត្រឹមត្រូវទាំងអស់។' },
          { scoreValue: 12, label: 'ពិន្ទុមធ្យម (១២)', criteria: 'ដោះស្រាយត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      },
      buildPisaTestItem('ថ្នាក់ទី៩', 'គីមីវិទ្យា', 'វិទ្យាសាស្ត្រ', {
        id: 'pisa-sample-g9-sci-chem',
        orderLabel: 'II.',
        points: 15,
        durationMinutes: 20,
      }),
    ],
  },

  // 4. ថ្នាក់ទី៨ វិទ្យាសាស្ត្រសង្គម — គណិតវិទ្យា (ប្រឡងប្រចាំខែ + តេស្ត PISA) — 50 pts / 60 min
  {
    id: 'skun-g8-soc-math-month-pisa-2026',
    title: 'ប្រឡងប្រចាំខែ កុម្ភៈ — គណិតវិទ្យា ថ្នាក់ទី៨ វិទ្យាសាស្ត្រសង្គម (ភ្ជាប់តេស្ត PISA)',
    createdAt: '2026-02-26',
    metadata: {
      schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
      provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា ខេត្តកំពង់ចាម',
      examType: 'monthly',
      examTitle: 'ប្រឡងប្រចាំខែ កុម្ភៈ',
      monthLabel: 'កុម្ភៈ',
      academicYear: '២០២៥-២០២៦',
      examSessionDate: '២៦ កុម្ភៈ ២០២៦',
      grade: 'ថ្នាក់ទី៨',
      track: 'វិទ្យាសាស្ត្រសង្គម',
      subject: 'គណិតវិទ្យា',
      durationMinutes: 60,
      totalScore: 50,
      authorName: 'សៀក ម៉ៅ',
      authorPhone: '096 86 24 009',
      lunarDate: 'ថ្ងៃព្រហស្បតិ៍ ១០កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩',
      solarDate: 'ស្គន់ ថ្ងៃទី២៦ ខែកុម្ភៈ ឆ្នាំ២០២៦',
      locationName: 'ស្គន់',
    },
    instructions: [
      'ផ្នែកទី១៖ ជ្រើសរើសចម្លើយត្រឹមត្រូវតែមួយគត់ (ក ខ គ ឬ ឃ) ។',
      'ផ្នែកទី២ និងផ្នែកទី៣ (តេស្ត PISA)៖ សរសេរដំណោះស្រាយ និងការបកស្រាយឱ្យបានច្បាស់លាស់ ។',
    ],
    items: [
      {
        id: 'g8-soc-mcq-1',
        code: 'M8S-2-1-1',
        orderLabel: '១.',
        sectionGroup: 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស',
        domain: 'អត្តសញ្ញាណភាពគួរចងចាំ',
        chapterLesson: 'ជ.២ ម.១',
        learningOutcome: 'ពន្លាតកន្សោមដោយប្រើអត្តសញ្ញាណភាព $(a+b)^2$',
        curriculumAlignment: 'program',
        format: 'mcq',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'ងាយ',
        durationMinutes: 10,
        points: 10,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'តើការពន្លាតកន្សោម $(x + 3)^2$ ស្មើនឹងកន្សោមណាមួយ?',
        mcqOptions: [
          { label: 'ក', text: '$x^2 + 9$', isCorrect: false, analysis: 'ខុស ៖ សិស្សភ្លេចតួកណ្តាល $2ab = 6x$ ។' },
          { label: 'ខ', text: '$x^2 + 3x + 9$', isCorrect: false, analysis: 'ខុស ៖ សិស្សភ្លេចគុណ $2$ លើតួកណ្តាល ។' },
          { label: 'គ', text: '$x^2 + 6x + 9$', isCorrect: true, analysis: 'ត្រឹមត្រូវ ៖ $(x + 3)^2 = x^2 + 2(x)(3) + 3^2 = x^2 + 6x + 9$ ។' },
          { label: 'ឃ', text: '$x^2 - 6x + 9$', isCorrect: false, analysis: 'ខុស ៖ សិស្សច្រឡំសញ្ញាដក ។' },
        ],
        solutionSteps: ['$(x + 3)^2 = x^2 + 2(x)(3) + 3^2 = x^2 + 6x + 9$ (ពិន្ទុ ១០)'],
        finalAnswer: 'ចម្លើយត្រឹមត្រូវគឺ គ. $x^2 + 6x + 9$ ។',
        questionPurpose: 'វាស់ស្ទង់ការប្រើរូបមន្ត $(a+b)^2$ ថ្នាក់ទី៨។',
        rubricTiers: [
          { scoreValue: 10, label: 'ពិន្ទុពេញ (១០)', criteria: 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ គ. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ជ្រើសរើសចម្លើយផ្សេង ឬរំលង ។' },
        ],
      },
      {
        id: 'g8-soc-essay-1',
        code: 'M8S-3-1-I',
        orderLabel: 'I.',
        sectionGroup: 'ផ្នែកទី២៖ សំណួរសរសេរ',
        domain: 'សមីការ និងវិសមីការដឺក្រេទី១',
        chapterLesson: 'ជ.៣ ម.១',
        learningOutcome: 'ដោះស្រាយសមីការ និងវិសមីការដឺក្រេទី១ មួយអញ្ញាត',
        curriculumAlignment: 'program',
        format: 'essay',
        cognitiveLevel: 'អនុវត្ត',
        difficulty: 'មធ្យម',
        durationMinutes: 30,
        points: 25,
        source: 'សៀវភៅសិក្សាគោល',
        prompt: 'ដោះស្រាយសមីការ និងវិសមីការខាងក្រោម៖',
        subItems: [
          {
            subLabel: 'ក.',
            prompt: '$4(x - 2) = 2x + 6$',
            points: 12,
            solutionSteps: [
              'ពន្លាត៖ $4x - 8 = 2x + 6$ (ពិន្ទុ ៤)',
              'ប្តូរអង្គ៖ $4x - 2x = 6 + 8 \\implies 2x = 14 \\implies x = 7$ (ពិន្ទុ ៨)',
            ],
            finalAnswer: '$x = 7$',
          },
          {
            subLabel: 'ខ.',
            prompt: '$5x - 3 > 2x + 9$',
            points: 13,
            solutionSteps: [
              'ប្តូរអង្គ៖ $5x - 2x > 9 + 3 \\implies 3x > 12$ (ពិន្ទុ ៧)',
              'ចែកនឹង $3 > 0$៖ $x > 4$ (ពិន្ទុ ៦)',
            ],
            finalAnswer: '$x > 4$',
          },
        ],
        solutionSteps: [
          'ក. $4x - 8 = 2x + 6 \\implies 2x = 14 \\implies x = 7$ (ពិន្ទុ ១២)',
          'ខ. $3x > 12 \\implies x > 4$ (ពិន្ទុ ១៣)',
        ],
        finalAnswer: 'ដូចនេះ ក. $x = 7$ និង ខ. $x > 4$ ។',
        questionPurpose: 'វាស់ស្ទង់ជំនាញដោះស្រាយសមីការ និងវិសមីការដឺក្រេទី១ ថ្នាក់ទី៨។',
        rubricTiers: [
          { scoreValue: 25, label: 'ពិន្ទុពេញ (២៥)', criteria: 'ដោះស្រាយត្រូវទាំង $x = 7$ និង $x > 4$ ។' },
          { scoreValue: 12, label: 'ពិន្ទុមធ្យម (១២)', criteria: 'ដោះស្រាយត្រូវតែសំណួរ ក. ។' },
          { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ],
      },
      buildPisaTestItem('ថ្នាក់ទី៨', 'គណិតវិទ្យា', 'វិទ្យាសាស្ត្រសង្គម', {
        id: 'pisa-sample-g8-soc-math',
        orderLabel: 'II.',
        points: 15,
        durationMinutes: 20,
      }),
    ],
  },
];

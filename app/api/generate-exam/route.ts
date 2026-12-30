import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import {
  ExamPackage,
  ExamQuestionItem,
  ExamType,
  ExamTrack,
  EXAM_TYPE_LABELS,
  CognitiveLevel,
  DifficultyKhmer,
  QuestionSource,
  isPisaTargetGrade,
} from '@/types/exam';
import { normalizeStudentMistakeSolutions, resolveMcqOptions } from '@/lib/exam-mcq-helper';
import { repairBrokenMultilineMath } from '@/lib/exam-math-verifier';

export const dynamic = 'force-dynamic';

const CANDIDATE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

interface GenerateExamRequest {
  grade: string;
  track: ExamTrack;
  subject: string;
  examType: ExamType;
  monthLabel: string;
  academicYear: string;
  examSessionDate: string;
  schoolName: string;
  authorName: string;
  authorPhone: string;
  totalScore: number;
  durationMinutes: number;
  fillBlankCount?: number;
  mcqCount: number;
  essayCount: number;
  chapters: string[];
  difficultyProfile: 'standard' | 'easy' | 'medium' | 'hard' | 'advanced';
  includePisa?: boolean;
  pisaCount?: number;
  customInstructions?: string;
  modelBlueprintId?: string;
}


function sanitizeText(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\\n(?![a-zA-Z])/g, '\n')
    .replace(/\^\{\s*\\circ\s*\}\s*\\(?:text|mathrm|rm)\{([CFK])\}/g, '°$1')
    .replace(/\^\\circ\s*\\(?:text|mathrm|rm)\{([CFK])\}/g, '°$1')
    .replace(/\^\{\s*\\circ\s*\}\s*([CF])(?![a-zA-Z])/g, '°$1')
    .replace(/\^\\circ\s*([CF])(?![a-zA-Z])/g, '°$1')
    .replace(/\^\{\s*\\circ\s*\}/g, '°')
    .replace(/\^\\circ(?![a-zA-Z])/g, '°')
    .replace(/\\circ(?=[CF](?![a-zA-Z]))/g, '°')
    .replace(/ផ្ចិតផ្ចង់\s*\(\s*focus\s*\)/gi, 'កំណុំ')
    .replace(/ផ្ចិតផ្ចង់/g, 'កំណុំ')
    .replace(/កំណុំ\s*\(\s*focus\s*\)/gi, 'កំណុំ');
  return repairBrokenMultilineMath(cleaned);
}

function deepSanitize<T>(val: T): T {
  if (typeof val === 'string') return sanitizeText(val) as unknown as T;
  if (Array.isArray(val)) return val.map((v) => deepSanitize(v)) as unknown as T;
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = deepSanitize(v);
    }
    return out as T;
  }
  return val;
}

const EXAM_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    instructions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    lunarDate: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          code: { type: Type.STRING },
          orderLabel: { type: Type.STRING },
          sectionGroup: { type: Type.STRING },
          domain: { type: Type.STRING },
          chapterLesson: { type: Type.STRING },
          learningOutcome: { type: Type.STRING },
          curriculumAlignment: { type: Type.STRING },
          format: { type: Type.STRING },
          cognitiveLevel: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          durationMinutes: { type: Type.INTEGER },
          points: { type: Type.NUMBER },
          source: { type: Type.STRING },
          contextPassage: { type: Type.STRING },
          prompt: { type: Type.STRING },
          subItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subLabel: { type: Type.STRING },
                prompt: { type: Type.STRING },
                points: { type: Type.NUMBER },
                solutionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                finalAnswer: { type: Type.STRING },
              },
              required: ['subLabel', 'prompt', 'points', 'solutionSteps', 'finalAnswer'],
            },
          },
          mcqOptions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                text: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
                analysis: { type: Type.STRING },
              },
              required: ['label', 'text', 'isCorrect', 'analysis'],
            },
          },
          studentMistakeSolutions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                wrongAnswer: { type: Type.STRING },
                wrongSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                misconception: { type: Type.STRING },
              },
              required: ['wrongAnswer', 'wrongSteps', 'misconception'],
            },
          },
          solutionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          alternativeSolutionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          finalAnswer: { type: Type.STRING },
          questionPurpose: { type: Type.STRING },
          rubricTiers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                scoreValue: { type: Type.NUMBER },
                label: { type: Type.STRING },
                criteria: { type: Type.STRING },
              },
              required: ['scoreValue', 'label', 'criteria'],
            },
          },
          isPisa: { type: Type.BOOLEAN },
          pisaContext: { type: Type.STRING },
          pisaCompetency: { type: Type.STRING },
          pisaLevel: { type: Type.STRING },
        },
        required: [
          'code',
          'orderLabel',
          'sectionGroup',
          'domain',
          'chapterLesson',
          'learningOutcome',
          'format',
          'cognitiveLevel',
          'difficulty',
          'durationMinutes',
          'points',
          'prompt',
          'solutionSteps',
          'finalAnswer',
          'questionPurpose',
          'rubricTiers',
        ],
      },
    },
  },
  required: ['items'],
};

const VALID_COGNITIVE: CognitiveLevel[] = ['ចងចាំ', 'យល់', 'អនុវត្ត', 'វិភាគ', 'វាយតម្លៃ', 'បង្កើត'];
const VALID_DIFFICULTY: DifficultyKhmer[] = ['ងាយ', 'មធ្យម', 'លំបាក'];
const VALID_SOURCE: QuestionSource[] = ['សៀវភៅសិក្សាគោល', 'សៀវភៅគ្រូ', 'អ្នកនិពន្ធ'];

function normalizeItems(
  rawItems: any[],
  targetTotalScore: number,
  targetDuration: number,
  subjectCode: string,
  gradeNum: string,
  includePisa: boolean,
  pisaCount: number,
  subject: string
): ExamQuestionItem[] {
  const items: ExamQuestionItem[] = rawItems.map((it, idx) => {
    const isFillBlank = it.format === 'fill_blank';
    const isMcq = !isFillBlank && (it.format === 'mcq' || (Array.isArray(it.mcqOptions) && it.mcqOptions.length >= 2));
    const resolvedFormat = isFillBlank ? 'fill_blank' : isMcq ? 'mcq' : 'essay';
    const cognitive: CognitiveLevel = VALID_COGNITIVE.includes(it.cognitiveLevel)
      ? it.cognitiveLevel
      : isFillBlank
      ? 'ចងចាំ'
      : isMcq
      ? 'យល់'
      : 'អនុវត្ត';
    const difficulty: DifficultyKhmer = VALID_DIFFICULTY.includes(it.difficulty)
      ? it.difficulty
      : idx === rawItems.length - 1
      ? 'លំបាក'
      : 'មធ្យម';
    const source: QuestionSource = VALID_SOURCE.includes(it.source) ? it.source : 'អ្នកនិពន្ធ';

    const rawPoints = Number(it.points) > 0 ? Math.round(Number(it.points)) : isFillBlank ? 3 : isMcq ? 5 : 15;
    const rawDuration = Number(it.durationMinutes) > 0 ? Math.round(Number(it.durationMinutes)) : isFillBlank ? 3 : isMcq ? 5 : 15;

    const mcqLabels: ('ក' | 'ខ' | 'គ' | 'ឃ')[] = ['ក', 'ខ', 'គ', 'ឃ'];
    const mcqOptions = isMcq
      ? (Array.isArray(it.mcqOptions) ? it.mcqOptions.slice(0, 4) : []).map((opt: any, oi: number) => ({
          label: mcqLabels[oi] || 'ក',
          text: String(opt?.text || ''),
          isCorrect: Boolean(opt?.isCorrect),
          analysis: String(opt?.analysis || ''),
        }))
      : undefined;

    if (mcqOptions && mcqOptions.length > 0 && !mcqOptions.some((o: any) => o.isCorrect)) {
      mcqOptions[0].isCorrect = true;
    }

    const rubricTiers =
      Array.isArray(it.rubricTiers) && it.rubricTiers.length > 0
        ? it.rubricTiers.map((t: any) => ({
            scoreValue: Number(t?.scoreValue ?? 0),
            label: String(t?.label || `ពិន្ទុ ${t?.scoreValue ?? 0}`),
            criteria: String(t?.criteria || ''),
          }))
        : [
            { scoreValue: rawPoints, label: `ពិន្ទុពេញ (${rawPoints})`, criteria: 'ឆ្លើយ និងបង្ហាញដំណោះស្រាយបានត្រឹមត្រូវពេញលេញ។' },
            { scoreValue: 0, label: 'ពិន្ទុ ០', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
          ];

    const builtItem: ExamQuestionItem = {
      id: `exam-q-${Date.now()}-${idx + 1}`,
      code: String(it.code || `${subjectCode}${gradeNum}-${isFillBlank ? 'FB' : isMcq ? 'MCQ' : '1'}-${idx + 1}`),
      orderLabel: String(it.orderLabel || `${idx + 1}.`),
      sectionGroup: String(
        it.sectionGroup ||
          (isFillBlank
            ? 'ផ្នែកទី១៖ សំណួរបំពេញចន្លោះ'
            : isMcq
            ? 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស'
            : 'ផ្នែកទី២៖ សំណួរសរសេរ')
      ),
      domain: String(it.domain || 'ខ្លឹមសារគោល'),
      chapterLesson: String(it.chapterLesson || `ជ.១ ម.${idx + 1}`),
      learningOutcome: String(it.learningOutcome || 'អនុវត្តចំណេះដឹង និងដោះស្រាយលំហាត់តាមកម្មវិធីសិក្សា'),
      curriculumAlignment: it.curriculumAlignment === 'standard' ? 'standard' : 'program',
      format: resolvedFormat,
      cognitiveLevel: cognitive,
      difficulty,
      durationMinutes: rawDuration,
      points: rawPoints,
      source,
      contextPassage: it.contextPassage ? String(it.contextPassage) : undefined,
      prompt: String(it.prompt || ''),
      subItems:
        !isMcq && !isFillBlank && Array.isArray(it.subItems) && it.subItems.length > 0
          ? it.subItems.map((s: any, si: number) => ({
              subLabel: String(s?.subLabel || ['ក.', 'ខ.', 'គ.', 'ឃ.'][si] || `${si + 1}.`),
              prompt: String(s?.prompt || ''),
              points: Number(s?.points) > 0 ? Math.round(Number(s.points)) : 5,
              solutionSteps: Array.isArray(s?.solutionSteps) ? s.solutionSteps.map(String) : [],
              finalAnswer: s?.finalAnswer ? String(s.finalAnswer) : undefined,
            }))
          : undefined,
      mcqOptions: mcqOptions && mcqOptions.length > 0 ? mcqOptions : undefined,
      studentMistakeSolutions: normalizeStudentMistakeSolutions(it.studentMistakeSolutions),
      solutionSteps: Array.isArray(it.solutionSteps) && it.solutionSteps.length > 0 ? it.solutionSteps.map(String) : ['បង្ហាញដំណោះស្រាយលម្អិតតាមជំហាន។'],
      alternativeSolutionSteps:
        Array.isArray(it.alternativeSolutionSteps) && it.alternativeSolutionSteps.length > 0
          ? it.alternativeSolutionSteps.map(String)
          : undefined,
      finalAnswer: String(it.finalAnswer || 'ដូចនេះ ទទួលបានចម្លើយត្រឹមត្រូវ ។'),
      questionPurpose: String(it.questionPurpose || 'វាស់ស្ទង់ការយល់ដឹង និងការអនុវត្តចំណេះដឹងរបស់សិស្ស។'),
      rubricTiers,
      isPisa: Boolean(it.isPisa) || String(it.code || '').toUpperCase().includes('PISA') || String(it.sectionGroup || '').toUpperCase().includes('PISA'),
      pisaContext: it.pisaContext ? String(it.pisaContext) : undefined,
      pisaCompetency: it.pisaCompetency ? String(it.pisaCompetency) : undefined,
      pisaLevel: it.pisaLevel ? String(it.pisaLevel) : undefined,
    };

    if (builtItem.mcqOptions && builtItem.mcqOptions.length > 0) {
      builtItem.mcqOptions = resolveMcqOptions(builtItem);
    }

    return builtItem;
  });

  // Guarantee PISA tagging when includePisa is active (mandatory for Grades 7-11 Science & Social)
  if (includePisa && items.length > 0) {
    const defaultCompetency = subject.includes('គណិត')
      ? 'បង្កើតទម្រង់គណិតវិទ្យា អនុវត្ត និងបកស្រាយលទ្ធផលក្នុងជីវភាព'
      : 'ពន្យល់បាតុភូតវិទ្យាសាស្ត្រ និងបកស្រាយទិន្នន័យជាក់ស្តែង';
    const existingPisa = items.filter((it) => it.isPisa);
    if (existingPisa.length === 0) {
      const toMark = Math.min(Math.max(1, pisaCount), items.length);
      for (let k = items.length - toMark; k < items.length; k++) {
        items[k].isPisa = true;
        items[k].sectionGroup = 'ផ្នែកទី៣៖ សំណួរតេស្ត PISA (ការអនុវត្តក្នុងជីវភាពជាក់ស្តែង)';
        if (!items[k].code.toUpperCase().includes('PISA')) {
          items[k].code = `PISA-${items[k].code}`;
        }
      }
    }
    for (const it of items) {
      if (it.isPisa) {
        it.pisaContext = it.pisaContext || 'សង្គម (Societal)';
        it.pisaCompetency = it.pisaCompetency || defaultCompetency;
        it.pisaLevel = it.pisaLevel || 'កម្រិត ៣ (មធ្យម)';
      }
    }
  }

  // Balance exact totalScore on the last essay item (or last item) so Blueprint sums match 100%
  if (items.length > 0) {
    const sumPoints = items.reduce((acc, it) => acc + it.points, 0);
    const pointDiff = targetTotalScore - sumPoints;
    if (pointDiff !== 0) {
      const targetIdx =
        [...items].reverse().findIndex((it) => it.format === 'essay') !== -1
          ? items.length - 1 - [...items].reverse().findIndex((it) => it.format === 'essay')
          : items.length - 1;
      const adjusted = Math.max(1, items[targetIdx].points + pointDiff);
      items[targetIdx].points = adjusted;
      if (items[targetIdx].rubricTiers.length > 0) {
        items[targetIdx].rubricTiers[0].scoreValue = adjusted;
        items[targetIdx].rubricTiers[0].label = `ពិន្ទុពេញ (${adjusted})`;
      }
    }

    const sumDuration = items.reduce((acc, it) => acc + it.durationMinutes, 0);
    const durDiff = targetDuration - sumDuration;
    if (durDiff !== 0) {
      const targetIdx = items.length - 1;
      items[targetIdx].durationMinutes = Math.max(5, items[targetIdx].durationMinutes + durDiff);
    }
  }

  return items;
}

export async function POST(req: NextRequest) {
  let body: Partial<GenerateExamRequest> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'ទិន្នន័យសំណើមិនត្រឹមត្រូវ' }, { status: 400 });
  }

  const grade = body.grade || 'ថ្នាក់ទី១២';
  const track: ExamTrack = body.track || 'វិទ្យាសាស្ត្រ';
  const subject = body.subject || 'គណិតវិទ្យា';
  const examType: ExamType = body.examType || 'monthly';
  const monthLabel = body.monthLabel || (examType === 'monthly' ? 'វិច្ឆិកា' : EXAM_TYPE_LABELS[examType]);
  const academicYear = body.academicYear || '២០២៥-២០២៦';
  const examSessionDate = body.examSessionDate || 'ថ្ងៃទី ... ខែ ... ឆ្នាំ២០២៦';
  const schoolName = body.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់';
  const authorName = body.authorName || 'សៀក ម៉ៅ';
  const authorPhone = body.authorPhone || '096 86 24 009';
  const totalScore = Math.max(10, Math.min(200, Number(body.totalScore) || 75));
  const durationMinutes = Math.max(30, Math.min(240, Number(body.durationMinutes) || 90));
  const fillBlankCount = Math.max(0, Math.min(10, Number(body.fillBlankCount ?? 0)));
  const mcqCount = Math.max(0, Math.min(10, Number(body.mcqCount ?? 0)));
  const rawEssayCount = Math.max(0, Math.min(8, Number(body.essayCount ?? 5)));
  const essayCount = fillBlankCount + mcqCount + rawEssayCount === 0 ? 3 : rawEssayCount;
  const chapters = Array.isArray(body.chapters) && body.chapters.length > 0 ? body.chapters : [];
  const difficultyProfile = body.difficultyProfile || 'standard';
  const defaultPisaForGrade = isPisaTargetGrade(grade);
  const includePisa =
    typeof body.includePisa === 'boolean' ? body.includePisa : defaultPisaForGrade;
  const pisaCount = includePisa
    ? Math.max(1, Math.min(4, Number(body.pisaCount ?? 2)))
    : 0;
  const customInstructions = body.customInstructions || '';
  const modelBlueprintId = typeof body.modelBlueprintId === 'string' ? body.modelBlueprintId : '';

  const examTitle =
    examType === 'monthly'
      ? `ប្រឡងប្រចាំខែ${monthLabel}`
      : EXAM_TYPE_LABELS[examType];

  const subjectCode = subject.includes('គណិត')
    ? 'M'
    : subject.includes('រូប')
    ? 'P'
    : subject.includes('គីមី')
    ? 'C'
    : subject.includes('ជីវ')
    ? 'B'
    : subject.includes('ខ្មែរ')
    ? 'K'
    : subject.includes('ផែនដី')
    ? 'E'
    : subject.includes('ភូមិ')
    ? 'G'
    : subject.includes('ប្រវត្តិ')
    ? 'H'
    : subject.includes('សីលធម៌') || subject.includes('ពលរដ្ឋ')
    ? 'CV'
    : subject.includes('អង់គ្លេស') || subject.toLowerCase().includes('english')
    ? 'EN'
    : subject.includes('ព័ត៌មាន') || subject.toLowerCase().includes('ict')
    ? 'IT'
    : subject.includes('គេហ')
    ? 'HE'
    : subject.includes('វិទ្យាសាស្ត្រ')
    ? 'SC'
    : 'SS';
  const trackCode =
    track === 'វិទ្យាសាស្ត្រសង្គម' ? 'S' : track === 'វិទ្យាសាស្ត្រ' ? 'N' : 'G';
  const khmerToAsciiMap: Record<string, string> = {
    '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
    '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9',
  };
  const gradeNum =
    (grade.replace(/[^0-9០-៩]/g, '') || '12')
      .split('')
      .map((ch) => khmerToAsciiMap[ch] ?? ch)
      .join('') + trackCode;

  const isPrimary = ['ថ្នាក់ទី១', 'ថ្នាក់ទី២', 'ថ្នាក់ទី៣', 'ថ្នាក់ទី៤', 'ថ្នាក់ទី៥', 'ថ្នាក់ទី៦'].includes(grade);
  const isLowerSec = ['ថ្នាក់ទី៧', 'ថ្នាក់ទី៨', 'ថ្នាក់ទី៩'].includes(grade);
  const subjectGuidance = subject.includes('រូប')
    ? `
គោលការណ៍ពិសេសសម្រាប់មុខវិជ្ជារូបវិទ្យា (${grade} • ${track})៖
- ប្រើប្រាស់ខ្នាតអន្តរជាតិ SI ត្រឹមត្រូវ ($\\mathrm{m/s}$, $\\mathrm{m/s^2}$, $\\mathrm{N}$, $\\mathrm{J}$, $\\mathrm{W}$, $\\Omega$, $\\mathrm{A}$, $\\mathrm{V}$, $\\mathrm{K}$, $^{\\circ}\\mathrm{C}$) និងនិមិត្តសញ្ញា MathType ដូចជា $\\vec{F}$, $\\vec{v}$, $\\Delta t$, $\\lambda$, $\\rho$, $\\Omega$, $\\mu$ ។
- គ្រប់លំហាត់គណនាក្នុង "solutionSteps" ត្រូវបង្ហាញតាមលំដាប់៖ ១) ប្រាប់ទិន្នន័យបំប្លែងខ្នាត SI -> ២) សរសេររូបមន្ត -> ៣) ជំនួសលេខគណនា -> ៤) ឆ្លើយលទ្ធផលភ្ជាប់ខ្នាតត្រឹមត្រូវ និងដាក់ "(ពិន្ទុ ...)" ។
- ${
        track === 'វិទ្យាសាស្ត្រសង្គម'
          ? 'ថ្នាក់វិទ្យាសាស្ត្រសង្គម៖ ផ្តោតលើសំណួរទ្រឹស្តី ការយល់ដឹងបាតុភូតរូបវិទ្យាក្នុងជីវភាព និងលំហាត់អនុវត្តរូបមន្តផ្ទាល់ ១-២ ជំហាន ស្របតាមកម្មវិធីសង្គម។'
          : isLowerSec
          ? 'កម្រិតអនុវិទ្យាល័យ៖ ផ្តោតលើមេកានិចមូលដ្ឋាន កម្លាំង ចលនា កម្តៅ អុបទិក និងអគ្គិសនីមូលដ្ឋានតាមសៀវភៅពុម្ព MoEYS។'
          : 'ថ្នាក់វិទ្យាសាស្ត្រ៖ រួមបញ្ចូលការវិភាគស៊ីជម្រៅ លំហាត់គណនាច្រើនជំហាន ទែម៉ូឌីណាមិច រលក-លំយោល និងអេឡិចត្រូម៉ាញេទិច ស្របតាមស្តង់ដាប្រឡងបាក់ឌុប។'
      }`
    : subject.includes('គីមី')
    ? `
គោលការណ៍ពិសេសសម្រាប់មុខវិជ្ជាគីមីវិទ្យា (${grade} • ${track})៖
- រាល់រូបមន្តគីមី និងសមីការគីមីត្រូវសរសេរដោយប្រើ $\\mathrm{...}$ និងព្រួញប្រតិកម្មត្រឹមត្រូវ ($\\longrightarrow$, $\\rightleftharpoons$, $\\xrightarrow{\\text{កម្តៅ}}$, $\\uparrow$, $\\downarrow$) ព្រមទាំងថ្លឹងមេគុណសមីការឱ្យត្រឹមត្រូវ ១០០% ។
- ប្រសិនបើមានលំហាត់គណនាម៉ាស ឬម៉ូល ត្រូវផ្តល់ម៉ាសអាតូមនៅចុងប្រធាន ឧ. "(គេឱ្យ $\\mathrm{H}=1, \\mathrm{C}=12, \\mathrm{O}=16, \\mathrm{Na}=23, \\mathrm{S}=32, \\mathrm{Ca}=40$)" ។
- គ្រប់លំហាត់គណនាក្នុង "solutionSteps" ត្រូវបង្ហាញ៖ ១) សមីការគីមីមានលំនឹង -> ២) គណនាចំនួនម៉ូល $n = \\frac{m}{M}$ ឬ $n = C_M \\cdot V$ -> ៣) សមាមាត្រម៉ូល -> ៤) លទ្ធផលចុងក្រោយភ្ជាប់ខ្នាត ($\\mathrm{g}$, $\\mathrm{mol}$, $\\mathrm{L}$, $\\mathrm{mol/L}$, $\\mathrm{pH}$) ។`
    : subject.includes('គណិត')
    ? `
គោលការណ៍ពិសេសសម្រាប់មុខវិជ្ជាគណិតវិទ្យា (${grade} • ${track})៖
- ${
        isPrimary
          ? 'កម្រិតបឋមសិក្សា (' + grade + ')៖ ប្រើភាសាងាយយល់ លេខសមស្របតាមអាយុសិស្ស (រាប់ បូក ដក គុណ ចែក ប្រភាគ ទសភាគ រង្វាស់រង្វាល់ និងធរណីមាត្រសាមញ្ញ) ហាមយកមេរៀនអនុវិទ្យាល័យ ឬវិទ្យាល័យមកដាក់ ។'
          : track === 'វិទ្យាសាស្ត្រសង្គម'
          ? modelBlueprintId === 'bacii-g12-social'
            ? 'ថ្នាក់វិទ្យាសាស្ត្រសង្គម (គំរូបាក់ឌុប MoEYS ២០១២–២០២៥)៖ ប្រើលីមីត (ពហុធា រ៉ាឌីកាល់ $e^x$, $\\ln$ មូលដ្ឋាន), អាំងតេក្រាលងាយៗ, សមីការឌីផេរ៉ង់ស្យែលលំដាប់ទី១ មូលដ្ឋាន (បើជ្រើស), ប្រូបាប៊ីលីតេ $C(n,k)$, កោនិក (ប៉ារ៉ាបូល/អេលីប) និងសិក្សាអថេរភាព/សង់ក្រាបអនុគមន៍សនិទាន។ ហាមដាក់ចំនួនកុំផ្លិច ឬធរណីមាត្រលំហ 3D។'
            : 'ថ្នាក់វិទ្យាសាស្ត្រសង្គម៖ ត្រូវប្រកាន់ខ្ជាប់កម្មវិធីសង្គម MoEYS (លីមីត ដេរីវេ សិក្សាអនុគមន៍ពហុធា/សនិទាន អាំងតេក្រាលមូលដ្ឋាន កោនិក និងប្រូបាប៊ីលីតេ/ស្ថិតិ — ហាមដាក់ចំនួនកុំផ្លិច ឬធរណីមាត្រលំហ 3D របស់ថ្នាក់វិទ្យាសាស្ត្រ) ។'
          : isLowerSec
          ? 'កម្រិតអនុវិទ្យាល័យ (' + grade + ')៖ ត្រូវគោរពតាមកម្មវិធីសៀវភៅពុម្ព MoEYS ថ្នាក់នេះជាក់លាក់ (ចំនួនគត់ ប្រភាគ កន្សោមពិជគណិត សមីការ/វិសមីការ អនុគមន៍ដឺក្រេទី១-២ ធរណីមាត្រប្លង់ និងស្ថិតិ — ហាមយកមេរៀនថ្នាក់លើមកដាក់) ។'
          : 'ថ្នាក់វិទ្យាសាស្ត្រ (' + grade + ')៖ រួមបញ្ចូលភាពស៊ីជម្រៅតាមស្តង់ដាថ្នាក់វិទ្យាសាស្ត្រ MoEYS (ចំនួនកុំផ្លិច លីមីត-ដេរីវេ អាំងតេក្រាល សមីការឌីផេរ៉ង់ស្យែល ប្រូបាប៊ីលីតេ កោនិក និងធរណីមាត្រក្នុងលំហ) ។'
      }
${
  isPrimary
    ? `- **ទម្រង់លំហាត់បឋមសិក្សា (${grade})**៖ ប្រើលេខ និងភាសាងាយយល់ សមស្របតាមវ័យកុមារ (ឧ. បម្លែងខ្នាត kg/g ឬ m/cm, ប្រមាណវិធីបូក-ដក-គុណ-ចែកតាមជួរឈរ, សង់រូបធរណីមាត្រសាមញ្ញ ការេ ចតុកោណកែង ត្រីកោណ, និងតារាងផលបូក/ផលដកតាមជួរដេក-ជួរឈរ) ។ ហាមដាក់មេរៀនអនុវិទ្យាល័យ ឬវិទ្យាល័យ (ដូចជា អាំងតេក្រាល លីមីត ប៉ារ៉ាបូល អេលីប) ជាដាច់ខាត។`
    : `- **ទម្រង់បំបែកសំណួររង ក. ខ. គ. ជាកាតព្វកិច្ចតាមស្តង់ដា MoEYS (ហាមចេញតែ ១ សំណួរខ្លីគ្មាន ក. ខ. គ. ជាដាច់ខាត!)**៖
  * **លំហាត់អាំងតេក្រាល (Integral)**៖ ត្រូវតែបំបែកជា **៣ សំណួររង ក. ខ. គ.** ក្នុង "subItems" ដែលផលបូកពិន្ទុស្មើពិន្ទុសំណួរសរុប (ឧ. ១០ព. = ៣+៣+៤ ឬ ១២ព. = ៤+៤+៤ ឬ ១៥ព. = ៥+៥+៥)៖
    - **ក.** គណនាអាំងតេក្រាលមិនកំណត់នៃពហុធា ឬលាយត្រីកោណមាត្រមូលដ្ឋាន (ឧ. $I = \\int (3x^2 - 2x + \\cos x)\\,dx$)
    - **ខ.** គណនាអាំងតេក្រាលកំណត់លើចន្លោះ $[a, b]$ នៃពហុធា ឬអនុគមន៍សនិទានងាយ (ឧ. $J = \\int_1^2 (2x + \\frac{1}{x^2})\\,dx$)
    - **គ.** គណនាអាំងតេក្រាលកំណត់ ឬមិនកំណត់នៃអនុគមន៍ $e^x$, $\\frac{u'(x)}{u(x)}$, ឬបំបែកជាប្រភាគងាយរួចអាំងតេក្រាល (ឧ. $K = \\int_0^1 \\frac{e^x}{1+e^x}\\,dx$)
  * **លំហាត់ប៉ារ៉ាបូល (Parabola)**៖ ត្រូវតែបំបែកជា **៣ សំណួររង ក. ខ. គ.** ក្នុង "subItems" ដែលផលបូកពិន្ទុស្មើពិន្ទុសំណួរសរុប (ឧ. ១០ព. = ៤+៣+៣ ឬ ១៥ព. = ៦+៥+៤)៖
    - **ក.** កំណត់សមីការស្តង់ដារបស់ប៉ារ៉ាបូល ឬរកកូអរដោនេកំពូល $V(h,k)$ និង **កំណុំ $F$** (**ហាមប្រើពាក្យ «ផ្ចិតផ្ចង់» — ត្រូវប្រើពាក្យផ្លូវការ MoEYS «កំណុំ» ជានិច្ច**)
    - **ខ.** រកសមីការបន្ទាត់ប្រាប់ទិស អ័ក្សឆ្លុះ និង/ឬចំណុចប្រសព្វជាមួយបន្ទាត់ ឬអ័ក្សកូអរដោនេ
    - **គ.** សង់ក្រាបនៃប៉ារ៉ាបូល (ព្រមទាំងកំណុំ និងបន្ទាត់ប្រាប់ទិស) ក្នុងតម្រុយអរតូណរម៉ាល់ $(O, \\vec{i}, \\vec{j})$
  * **លំហាត់អេលីប / អ៊ីពែបូល (Ellipse / Hyperbola)**៖ ត្រូវមាន **ក. ខ. គ.** (ក. សរសេរជាទម្រង់ស្តង់ដា/បង្ហាញប្រភេទកោនិក, ខ. រកផ្ចិត កំពូល កំណុំ និងប្រវែងអ័ក្ស ឬអាស៊ីមតូត, គ. សង់ក្រាបក្នុងតម្រុយអរតូណរម៉ាល់) ។
  * **លំហាត់ប្រូបាប៊ីលីតេ (Probability)**៖ ត្រូវមាន **២–៣ សំណួររង ក. ខ. (គ.)** សម្រាប់ព្រឹត្តិការណ៍ $A, B$ (និង $C$) ។
  * **លំហាត់សិក្សាអនុគមន៍សនិទាន (Function Study)**៖ ត្រូវមាន **៣–៤ សំណួររង ក. ខ. គ. ឃ.** (ក. ដែនកំណត់ លីមីត និងអាស៊ីមតូតឈរ, ខ. បង្ហាញទម្រង់ $ax+b+\\frac{c}{x-d}$ និងអាស៊ីមតូតទ្រេត, គ. ដេរីវេ សញ្ញា និងតារាងអថេរភាព, ឃ. សង់ក្រាប) ។`
}`
    : subject.includes('ខ្មែរ')
    ? `
គោលការណ៍ពិសេសសម្រាប់មុខវិជ្ជាភាសាខ្មែរ (${grade})៖
- ${isPrimary ? 'កម្រិតបឋមសិក្សា៖ ផ្តោតលើអំណានអត្ថបទខ្លី ពាក្យវេវចនសព្ទ/ផ្ទុយន័យ ការសរសេរតាមអាន ល្បះងាយៗ និងការបំពេញពាក្យ ។' : 'កម្រិតមធ្យមសិក្សា៖ រួមបញ្ចូលអត្ថបទអំណានយល់ន័យ សំណួរវេយ្យាករណ៍/វាក្យសព្ទ អក្សរសិល្ប៍ខ្មែរ និងប្រធានតែងសេចក្តី (មានគម្រោងដាក់ពិន្ទុ សេចក្តីផ្តើម តួសេចក្តី សេចក្តីបញ្ចប់ ក្នុង solutionSteps) ។'}
- ប្រើអក្ខរាវិរុទ្ធខ្មែរផ្លូវការ MoEYS ឱ្យត្រឹមត្រូវ ១០០% (មិនចាំបាច់ប្រើ LaTeX ទេ) ។`
    : subject.includes('អង់គ្លេស') || subject.toLowerCase().includes('english')
    ? `
Special guidance for English (${grade}):
- Write the exam questions, reading passage, and MCQ options in clear, age-appropriate English (matching Cambodian MoEYS curriculum for ${grade}).
- Keep explanations, questionPurpose, and rubricTiers clear (Khmer or bilingual Khmer/English so teachers can grade easily).
- Cover Vocabulary/Grammar, Reading Comprehension, and Writing.`
    : `
គោលការណ៍ពិសេសសម្រាប់មុខវិជ្ជា ${subject} (${grade} • ${track})៖
- ${isPrimary ? 'កម្រិតបឋមសិក្សា៖ ប្រើភាសាខ្មែរសាមញ្ញ ច្បាស់លាស់ ផ្សារភ្ជាប់ជីវភាពប្រចាំថ្ងៃ និងងាយយល់សម្រាប់កុមារ ។' : 'គោរពតាមកម្មវិធីសិក្សាផ្លូវការរបស់ក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS) សម្រាប់ ' + subject + ' ' + grade + ' ។'}
- គ្រប់សំណួរត្រូវមានចម្លើយគំរូ និងលក្ខណៈវិនិច្ឆ័យដាក់ពិន្ទុលម្អិតជាជំហានៗ (មាន "(ពិន្ទុ ...)" ច្បាស់លាស់) ព្រមទាំងកំហុសយល់ច្រឡំញឹកញាប់របស់សិស្ស ។`;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'មិនទាន់មាន GEMINI_API_KEY នៅលើ Server ទេ' },
      { status: 500 }
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = `
អ្នកគឺជាអ្នកជំនាញបង្កើតវិញ្ញាសាប្រឡងស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS / NGS — គំរូវិទ្យាល័យ ហ៊ុន សែន ស្គន់) នៃព្រះរាជាណាចក្រកម្ពុជា សម្រាប់ **គ្រប់កម្រិតថ្នាក់ទាំងអស់ (បឋមសិក្សា ថ្នាក់ទី១–៦, អនុវិទ្យាល័យ ថ្នាក់ទី៧–៩, និងវិទ្យាល័យ ថ្នាក់ទី១០–១២ ទាំងថ្នាក់វិទ្យាសាស្ត្រ និងថ្នាក់វិទ្យាសាស្ត្រសង្គម)** និង **គ្រប់មុខវិជ្ជាទាំងអស់** (គណិតវិទ្យា, រូបវិទ្យា, គីមីវិទ្យា, ជីវវិទ្យា, ផែនដីវិទ្យា, ភាសាខ្មែរ, ភូមិវិទ្យា, ប្រវត្តិវិទ្យា, សីលធម៌-ពលរដ្ឋ, អង់គ្លេស, ព័ត៌មានវិទ្យា, គេហវិទ្យា, វិទ្យាសាស្ត្រ និងសិក្សាសង្គម) ។

ភារកិច្ចរបស់អ្នកគឺបង្កើត **ឈុតឯកសារប្រឡងពេញលេញទាំង ៤** ក្នុង JSON តែមួយដែលស៊ីសង្វាក់គ្នា ១០០% និងរៀបចំលម្អិតដូចគម្រូផ្លូវការ NGS ១០០%៖
1. **វិញ្ញាសាប្រឡង (Exam Paper — គំរូផ្លូវការ NGS ១០០%)**៖
   - ត្រូវរៀបចំផ្នែកជាលេខរ៉ូម៉ាំងផ្លូវការ **I., II., III.** តាមលំដាប់៖
     * **I. ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស** (សម្រាប់សំណួរ \`format="mcq"\` និង \`isPisa=false\`) — លេខរៀង \`orderLabel: "១.", "២.", "៣.", "៤."\` មាន **៤ ជម្រើសខ្លីៗច្បាស់លាស់ (ក, ខ, គ, ឃ)** សមស្របនឹងប្លង់ ៤ ជួរឈរ (១ ជួរដេក) ឬ ២ ជួរឈរ ។
     * **ផ្នែក៖ សំណួរបំពេញចន្លោះ** (បើមាន \`format="fill_blank"\` និង \`isPisa=false\`) — ដាក់សញ្ញាចន្លោះ \`..................\` ច្បាស់លាស់ ។
     * **II. ផ្នែកទី២៖ សំណួរសរសេរ** (សម្រាប់សំណួរ \`format="essay"\` និង \`isPisa=false\`) — លេខរៀង \`orderLabel: "១.", "២.", "៣."\` ។ **រាល់សំណួរសរសេរត្រូវតែសរសេរបានលម្អិត និងបំបែកជា \`subItems\` (\`ក., ខ., គ.\` សម្រាប់សំណួរពិពណ៌នា/វិភាគ/ដំណាក់កាល ឬ \`$A = ...$, $B = ...$, $C = ...$, $D = ...$\` សម្រាប់លំហាត់គណនាកន្សោមជាបញ្ជី)** លើគ្រប់មុខវិជ្ជា និងគ្រប់កម្រិតថ្នាក់ទាំងអស់!
     * **III. ផ្នែកទី៣៖ PISA** (បើបើកតេស្ត PISA — \`isPisa=true\`) — ត្រូវមាន \`contextPassage\` ជាស្ថានភាពជីវភាពពិត (ច្បាស់លាស់ មានតួលេខ/ទិន្នន័យ) និងបំបែកសំណួររង \`subItems\` ជា **ក., ខ., គ.** ឱ្យងាយយល់ និងវាស់ស្ទង់ការគិតវិភាគជាក់ស្តែង ។
2. **អត្រាកំណែ និងចម្លើយលម្អិតគ្រប់ជ្រុងជ្រោយ** (Step-by-step solutions + inline "(ពិន្ទុ ...)" លើគ្រប់ជំហាន + conclusion "ដូចនេះ ...")
3. **តារាងកំណត់គម្រោងលម្អិតវិញ្ញាសា** (11-column MoEYS Blueprint: domain, chapterLesson, learningOutcome, curriculumAlignment, format, cognitiveLevel, difficulty, durationMinutes, points, code, orderLabel)
4. **ប័ណ្ណសំណួរផ្លូវការ (Question Cards)**៖
   - **សម្រាប់គ្រប់សំណួរទាំងអស់ (ទាំង format="essay", format="mcq" និង format="fill_blank")**៖ ត្រូវបំពេញ "studentMistakeSolutions" ចំនួន **៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស** (មិនមែនជា QCM ទេ — រួមជាមួយរបៀបដោះស្រាយត្រឹមត្រូវ ១ ក្នុង solutionSteps សរុបជា ៤ របៀប) ដោយរបៀបច្រឡំនីមួយៗមាន "wrongAnswer", "wrongSteps", និង "misconception" ។
   - សម្រាប់សំណួរ \`format="fill_blank"\`: ដាក់សញ្ញាចុចចន្លោះ "..................." ក្នុង "prompt" និងបង្ហាញចម្លើយបំពេញត្រឹមត្រូវក្នុង "finalAnswer" និង "solutionSteps" ។
   - សម្រាប់សំណួរ \`format="mcq"\`: បំពេញ \`mcqOptions\` ៤ ជម្រើស (ក, ខ, គ, ឃ) ដែលមានចម្លើយខ្លីៗច្បាស់លាស់ និងត្រឹមត្រូវតែ ១ ។
   - សម្រាប់សំណួរ \`format="essay"\`: ត្រូវមាន \`solutionSteps\` លម្អិតជាជំហានៗជាមួយ "(ពិន្ទុ ...)", \`questionPurpose\`, \`rubricTiers\` (ពីពិន្ទុពេញដល់ ០), និង \`studentMistakeSolutions\` ចំនួន ៣ ។
${subjectGuidance}
${
  includePisa
    ? `
គោលការណ៍កាតព្វកិច្ចសម្រាប់សំណួរ **តេស្ត PISA ផ្លូវការតាមសេចក្តីណែនាំលេខ ០៥ អយក.សណន (២០២៥) របស់នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID • MoEYS)** (ភ្ជាប់ចូលក្នុងវិញ្ញាសា ${grade} • ${track})៖
- ត្រូវបញ្ចូលសំណួរតេស្ត PISA ចំនួន **${pisaCount} សំណួរ** (ដាក់ជាផ្នែកពិសេស "ផ្នែកទី៣៖ សំណួរតេស្ត PISA (ការអនុវត្តក្នុងជីវភាពជាក់ស្តែង)") ដោយកំណត់ "isPisa": true និងដាក់ពាក្យ "PISA" ក្នុងលេខកូដសំណួរ (ឧ. "PISA-${subjectCode}${gradeNum}-1") ។
- គ្រប់សំណួរ PISA ត្រូវតែមាន "contextPassage" (ស្ថានភាពជាក់ស្តែង ឬទិន្នន័យតារាងក្នុងជីវភាពប្រចាំថ្ងៃ សង្គម បរិស្ថាន សេដ្ឋកិច្ច ឬវិទ្យាសាស្ត្រ ដូចលំនាំគំរូផ្លូវការ EQID៖ អត្រាប្តូរប្រាក់ ការដើរ មាឌគូប វិក្កយបត្រអគ្គិសនី ថាមពលសូឡា ភ្លៀងអាស៊ីត អាចម៍ផ្កាយ កសិកម្ម គុណភាពទឹក) ។
- ត្រូវបំពេញតាមក្របខណ្ឌផ្លូវការ PISA ២០២២–២០២៥ របស់ MoEYS EQID៖
  * "pisaContext": ជ្រើសមួយពី "ផ្ទាល់ខ្លួន (Personal)", "សង្គម (Societal)", "វិជ្ជាជីវៈ (Occupational)", ឬ "វិទ្យាសាស្ត្រ (Scientific)"
  * "pisaCompetency": ${
    subject.includes('គណិត')
      ? '"បង្កើតជាលំនាំបញ្ហាគណិតវិទ្យា (Formulate)", "អនុវត្តក្នុងជីវភាពរស់នៅ (Employ)", ឬ "បកស្រាយ/វាយតម្លៃ (Interpret & Evaluate)" — ហើយផ្សារភ្ជាប់ទៅខ្លឹមសារគណិតវិទ្យា PISA ទាំង ៤៖ បរិមាណ (Quantity), ភាពមិនច្បាស់ និងទិន្នន័យ (Uncertainty and Data), បម្រែបម្រួល និងទំនាក់ទំនង (Change and Relationships), លំហ និងទ្រង់ទ្រាយ (Space and Shape)'
      : '"ពន្យល់បាតុភូតតាមបែបវិទ្យាសាស្ត្រ", "បកស្រាយទិន្នន័យ និងភស្តុតាងតាមបែបវិទ្យាសាស្ត្រ", ឬ "វាយតម្លៃ និងច្នៃប្រឌិតគំនិតរិះរកតាមបែបវិទ្យាសាស្ត្រ"'
  }
  * "pisaLevel": ជ្រើសសមស្របតាមតារាងកម្រិតសមត្ថភាព MoEYS EQID ("កម្រិត ១ក", "កម្រិត ២ (មូលដ្ឋាន)", "កម្រិត ៣ (មធ្យម)", "កម្រិត ៤ (ខ្ពស់)", "កម្រិត ៥ (ស៊ីជម្រៅ)", ឬ "កម្រិត ៦") ។
- សំណួរ PISA ត្រូវសរសេរឱ្យវាស់ស្ទង់ការគិតវិភាគ ការអនុវត្តចំណេះដឹងដោះស្រាយបញ្ហាជីវិតពិត និងមានអត្រាកំណែ OECD/MoEYS លម្អិតគ្រប់ជំហាន (ពិន្ទុពេញ · ពិន្ទុខ្លះ · គ្មានពិន្ទុ) ដូចសំណួរផ្លូវការផ្សេងទៀត ។`
    : ''
}

ច្បាប់ម៉ឺងម៉ាត់សម្រាប់ទម្រង់សរសេរ និងសុក្រឹតភាពគណិតវិទ្យា៖
- រាល់រូបមន្តគណិតវិទ្យា រូបវិទ្យា គីមីវិទ្យា ជីវវិទ្យា អថេរ ប្រភាគ ឬសការ៉េ ដេរីវេ អាំងតេក្រាល លីមីត វ៉ិចទ័រ សមីការគីមី ត្រូវតែដាក់ក្នុង '$...$' (LaTeX ត្រឹមត្រូវ) ឧទាហរណ៍៖ '$\\frac{x^2-4}{x-2}$', '$\\lim_{x \\to 2}$', '$\\vec{F}=m\\vec{a}$', '$\\mathrm{H_2SO_4}$', '$25^{\\circ}\\mathrm{C}$' ។
- **ហាមដាក់ចុះបន្ទាត់ (newline) នៅខាងក្នុង '$...$' ជាដាច់ខាត** — រាល់កន្សោមក្នុង '$...$' ត្រូវសរសេរលើបន្ទាត់តែមួយ និងសរសេរសញ្ញា '=', '\\ge', '\\le', '<', '>' ឱ្យច្បាស់លាស់ ហាមលុបសញ្ញាប្រៀបធៀបឡើយ ។
- **ផ្ទៀងផ្ទាត់សុក្រឹតភាពគណិតវិទ្យា ១០០%**៖ សម្រាប់សមីការ/វិសមីការដឺក្រេទី២ ($ax^2+bx+c=0$ ឬ $\\ge 0$) ត្រូវគណនា $\\Delta = b^2-4ac$ ជាមុនជានិច្ច ហាមបំបែកជាកត្តា $(n+p)(n+q)$ ដោយស្មានលុះត្រាតែពន្លាតផ្ទៀងផ្ទាត់ $p+q=b$ និង $pq=c$ ពិតប្រាកដ ។ បើ $\\Delta$ មិនមែនការ៉េប្រាកដ ត្រូវប្រើរូបមន្តឬស $n = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$ និងផ្ទៀងផ្ទាត់តម្លៃ $S_{n-1}, S_n$ ឱ្យច្បាស់លាស់ ។
- សម្រាប់សំណួរមានចំណុចរង ឬលំហាត់ច្រើន (ដូចជា ក, ខ, គ, ឃ ឬ A, B, C, D)៖ **ហាមដាក់លំហាត់ច្រើនបញ្ចូលគ្នាក្នុង "prompt" តែមួយជួរឡើយ!** ត្រូវដាក់ចូល "subItems" ដោយមាន "subLabel", "prompt", "points", "solutionSteps", និង "finalAnswer" ផ្ទាល់ខ្លួនសម្រាប់ subItem នីមួយៗជានិច្ចតាមគោលការណ៍ «ធ្វើហើយមួយ ឆ្លើយមួយ» (ឧ. "ដូចនេះ $A = \\frac{3}{2}$ ។") ដើម្បីឱ្យប័ណ្ណសំណួរញែក ១ លំហាត់ ១ ប័ណ្ណបានត្រឹមត្រូវ ។
- ផលបូក "points" នៃសំណួរទាំងអស់ត្រូវស្មើនឹង ${totalScore} ពិន្ទុគត់ ។
- ផលបូក "durationMinutes" នៃសំណួរទាំងអស់ត្រូវស្មើនឹង ${durationMinutes} នាទីគត់ ។
- cognitiveLevel ត្រូវប្រើតែពាក្យ៖ "ចងចាំ", "យល់", "អនុវត្ត", "វិភាគ", "វាយតម្លៃ", "បង្កើត" ។
- difficulty ត្រូវប្រើតែពាក្យ៖ "ងាយ", "មធ្យម", "លំបាក" ។
- source ត្រូវប្រើតែពាក្យ៖ "សៀវភៅសិក្សាគោល", "សៀវភៅគ្រូ", "អ្នកនិពន្ធ" ។
- curriculumAlignment ត្រូវប្រើ "standard" ឬ "program" ។
- សរសេរជាភាសាខ្មែរត្រឹមត្រូវតាមអក្ខរាវិរុទ្ធផ្លូវការ MoEYS ។
`;

  const modelBlueprintGuidance =
    modelBlueprintId === 'primary-g4-math-homework'
      ? `
- គំរូផ្លូវការបឋមសិក្សាដែលបានជ្រើស៖ **កិច្ចការផ្ទះ / វិញ្ញាសាគណិតវិទ្យា (ថ្នាក់ទី៤ • ៥០ ពិន្ទុ • ៤៥ នាទី)**
  * រៀបចំជា **៤ ផ្នែកងាយយល់តាមគម្រូសន្លឹកកិច្ចការថ្នាក់ទី៤**៖
    1) **I. គូសវង់ជុំវិញអក្សរជាចម្លើយត្រឹមត្រូវ (១០ ពិន្ទុ)** — ២ សំណួរ MCQ × ៥ ពិន្ទុ (៣ ជម្រើស ក, ខ, គ លើបម្លែងខ្នាតទម្ងន់ $kg \\leftrightarrow g$ ឧ. $5\\text{ kg} = 5\\,000\\text{ g}$, $2\\,500\\text{ g} = 2\\text{ kg } 500\\text{ g}$) ។
    2) **II. ធ្វើប្រមាណវិធី (១៥ ពិន្ទុ)** — ១ លំហាត់មាន **៥ ចំណុចរង A., B., C., D., E.** (× ៣ ពិន្ទុ) ជាប្រមាណវិធីបូក និងដកចំនួនមាន ៤–៥ ខ្ទង់តាមជួរឈរ ។
    3) **III. សង់រូបធរណីមាត្រ (១០ ពិន្ទុ)** — ១ លំហាត់មាន **៣ ចំណុចរង ក. ខ. គ.** (ក. រូបការេ ៤ព., ខ. ចតុកោណកែង ៣ព., គ. ត្រីកោណ ៣ព.) ។
    4) **IV. បំពេញតារាងផលដក (១៥ ពិន្ទុ)** — ១ លំហាត់មាន **២ ចំណុចរង ក. ខ.** (តារាង ២×២ គណនាផលដកតាមជួរដេក និងជួរឈរ ព្រមទាំងក្រឡាចុងក្រោយផ្ទៀងផ្ទាត់ស្មើគ្នា និងតំបន់ «ប្រមាណវិធី» ពីក្រោម) ។`
      : modelBlueprintId === 'ngs-g6-g7-placement'
      ? `
- គំរូផ្លូវការ MoEYS/NGS ដែលបានជ្រើស៖ **វិទ្យាល័យព្រះយុគន្ធរ (NGS) — តេស្តសាកល្បងលើកទី១ (ថ្នាក់ទី៦ ឡើងទៅទី៧)**
  * គ្រប់សំណួរទាំងអស់ជា format="mcq" មាន ៤ ជម្រើសខ្លីៗច្បាស់ (ក, ខ, គ, ឃ) សមស្របនឹងប្លង់ ២ ជួរឈរ (២×២) ។
  * បែងចែកលំហាត់ឱ្យគ្របដណ្តប់៖ ខ្ទង់លេខ/ប្រភាគ/ទសភាគ, កត្តាបឋម/ត.ធ.ប/ព.ត.ប, សមីការងាយៗ, ធរណីមាត្រ (បរិមាត្រ ផ្ទៃក្រឡា មាឌ បម្លែងខ្នាត), និងចំណោទជីវភាពប្រចាំថ្ងៃ ។
  * កម្រិតសំណួរឆ្លាស់ពីងាយ -> មធ្យម -> លំបាក ដូចតេស្តជ្រើសរើសសិស្ស NGS ។`
      : modelBlueprintId === 'ngs-skun-g7-sem2'
      ? `
- គំរូផ្លូវការ MoEYS/NGS ដែលបានជ្រើស៖ **វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (NGS) — ប្រឡងឆមាសលើកទី២ (ថ្នាក់ទី៧ • ៨០ ពិន្ទុ • ១២០ នាទី)**
  * រៀបចំជា **៣ ផ្នែកផ្លូវការ**៖
    1) **ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស (២០ពិន្ទុ)** — ៤ សំណួរ × ៥ ពិន្ទុ (លំដាប់ប្រមាណវិធី, ឬសការ៉េ/គូប, ចំនួនគូ/សេស) ។
    2) **ផ្នែកទី២៖ សំណួរសរសេរ (៤០ពិន្ទុ)** — ៣ លំហាត់៖
       - លំហាត់ទី១ (១០ពិន្ទុ): ក) គណនាកន្សោមលេខ, ខ) សរសេរចំនួនគត់គូ/សេសក្នុងចន្លោះ ។
       - លំហាត់ទី២ (១០ពិន្ទុ): ក-ខ) បង្គត់ចំនួនត្រឹមខ្ទង់រយ/ពាន់/ម៉ឺន ។
       - លំហាត់ទី៣ (២០ពិន្ទុ): គណនាកន្សោម ៤ subItems (A, B, C, D) មានវង់ក្រចក សង្គៀត និងរ៉ាឌីកាល់ ។
    3) **ផ្នែកទី៣៖ PISA (២០ពិន្ទុ)** — ១ ស្ថានភាពជីវភាពពិត (ឧ. ទិញទំនិញនៅផ្សារ/ប៉ាន់ស្មានតម្លៃបង្គត់ខ្ទង់ពាន់/គណនាសរុប/ពិនិត្យលុយគ្រប់ឬខ្វះ និងលុយអាប់) កំណត់ isPisa=true ។`
      : modelBlueprintId === 'skun-g11-sci-nov-full'
      ? `
- គំរូផ្លូវការ MoEYS ដែលបានជ្រើស៖ **វិទ្យាល័យ ហ៊ុន សែន ស្គន់ — ប្រឡងប្រចាំខែវិច្ឆិកា ឈុតពេញ (ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ • ១២៥ ពិន្ទុ • ១៥០ នាទី)**
  * រៀបចំជា **១០ សំណួរ (២ ផ្នែក)** តាមបំណែងចែកពិន្ទុផ្លូវការ **MCQ ២៥ព. + សរសេរ ១០០ព. = ១២៥ព.**៖
    - **I. ពហុជ្រើសរើស (២៥ ពិន្ទុ)**៖ ៣ សំណួរ = **៨ + ៧ + ១០ ពិន្ទុ** (ស្វ៊ីតកើន, ស្វ៊ីតធរណីមាត្រ, ស្វ៊ីតនព្វន្ត) ដោយបំពេញការវិភាគជម្រើសចម្លើយ (ក–ឃ) ឱ្យច្បាស់លាស់ ។
    - **II. សំណួរ និងលំហាត់ (១០០ ពិន្ទុ)**៖ ៧ លំហាត់ = **៧ + ១០ + ២១ + ១០ + ១០ + ២១ + ២១ ពិន្ទុ** (និយមន័យស្វ៊ីត, បង្ហាញភាពកើន-ចុះ, ស្វ៊ីតធរណីមាត្រតួទី n, វ៉ិចទ័រស្មើគ្នាក្នុងលំហ, វ៉ិចទ័រផ្ទុយគ្នាក្នុងលំហ, ចំណោទស្វ៊ីតនព្វន្ត ២ លំហាត់) ។
  * គ្រប់ប័ណ្ណសំណួរត្រូវមាន **លេខកូដផ្លូវការ** (ដូចជា M11-1-1-4, M11-8-1-2), **rubricTiers ជាថ្នាក់** (ឧ. 0,2,6,7 / 0,2,5,10 / 0,2,10,15,21), **questionPurpose**, និង **alternativeSolutionSteps** (របៀបទី២) សម្រាប់លំហាត់ដែលអាចដោះស្រាយបាន ២ របៀប ។`
      : modelBlueprintId === 'skun-g12-social-dec'
      ? `
- គំរូផ្លូវការ MoEYS ដែលបានជ្រើស៖ **វិទ្យាល័យ ហ៊ុន សែន ស្គន់ — ប្រឡងប្រចាំខែធ្នូ ទម្រង់ចម្រុះ (ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម • ៧៥ ពិន្ទុ • ៩០ នាទី)**
  * រៀបចំជា **៤ ផ្នែកផ្លូវការចម្រុះ ៣ ទម្រង់**៖
    - **I. ពហុជ្រើសរើស (១៥ ពិន្ទុ)**៖ ៣ សំណួរ × ៥ ពិន្ទុ (លីមីត 0/0, $e^x$, $\\sin 2x / (-x)$) ។
    - **II. បំពេញចន្លោះ (២៥ ពិន្ទុ)**៖ ៥ សំណួរ × ៥ ពិន្ទុ (format="fill_blank"៖ រូបមន្ត $(a-b)^2$, $(x-b)^3$, $a^3-b^3$, ទម្រង់សមីការប៉ារ៉ាបូល និងទិសប៉ារ៉ាបូល) ។
    - **III. លីមីត (២០ ពិន្ទុ)**៖ ១ លំហាត់មាន ៤ subItems (A, B, C, D: សនិទាន, រ៉ាឌីកាល់, $e^{4x}$, $e^x$ ត្រង់ $+\\infty$) ។
    - **IV. ប៉ារ៉ាបូល (១៥ ពិន្ទុ)**៖ ១ លំហាត់មាន **៣ subItems (ក. ខ. គ.)** (ក. ៦ពិន្ទុ សមីការស្តង់ដា កំពូល និងកំណុំ; ខ. ៥ពិន្ទុ បន្ទាត់ប្រាប់ទិស និងចំណុចប្រសព្វ/អ័ក្សឆ្លុះ; គ. ៤ពិន្ទុ សង់ប៉ារ៉ាបូល) ។`
      : modelBlueprintId === 'skun-g12-social-sem1'
      ? `
- គំរូផ្លូវការ MoEYS ដែលបានជ្រើស៖ **វិទ្យាល័យ ហ៊ុន សែន ស្គន់ — ប្រឡងឆមាសលើកទី០១ (ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម • ៧៥ ពិន្ទុ • ៩០ នាទី)**
  * រៀបចំជា **៥ លំហាត់សរសេរ** តាមបំណែងចែកពិន្ទុផ្លូវការ **២០ / ៧ / ៨ / ១៥ / ២៥**៖
    1) (២០ ពិន្ទុ) គណនាលីមីត ៤ subItems (A, B, C, D: សនិទាន 0/0, $e^x$, រ៉ាឌីកាល់, ត្រីកោណមាត្រ) ។
    2) (៧ ពិន្ទុ) រកប៉ារ៉ាម៉ែត្រ $a$ ដើម្បីឱ្យអនុគមន៍បែកមែកជាប់ត្រង់ $x = x_0$ ។
    3) (៨ ពិន្ទុ) គណនាដេរីវេត្រង់ចំណុច $x_0$ នៃអនុគមន៍ពហុធា ។
    4) (១៥ ពិន្ទុ) សមីការអេលីប **៣ subItems (ក. ខ. គ.)** (ក. ទម្រង់ស្តង់ដា, ខ. ផ្ចិត កំពូល កំណុំ, គ. សង់អេលីប) ។
    5) (២៥ ពិន្ទុ) សិក្សាអនុគមន៍សនិទាន $f(x) = \\frac{ax^2+bx+c}{x+d}$ (ក. ដែនកំណត់ លីមីត និងអាស៊ីមតូតឈរ, ខ. បង្ហាញទម្រង់ $mx+n+\\frac{r}{x+d}$, គ. អាស៊ីមតូតទ្រេត, ឃ. សិក្សាអថេរភាព និងសង់ក្រាប) ។
  * គ្រប់ចម្លើយចុងក្រោយសរសេរសង្ខេបច្បាស់បែប «ដូចនេះ៖ ...» ។`
      : modelBlueprintId === 'skun-g12-social-march'
      ? `
- គំរូផ្លូវការ MoEYS ដែលបានជ្រើស៖ **វិទ្យាល័យ ហ៊ុន សែន ស្គន់ — ប្រឡងប្រចាំខែមីនា (ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម • ៧៥ ពិន្ទុ • ៩០ នាទី)**
  * រៀបចំជា **៥ លំហាត់សរសេរ** តាមបំណែងចែកពិន្ទុផ្លូវការ **២០ / ៧ / ៨ / ១៥ / ២៥**៖
    1) (២០ ពិន្ទុ) គណនាលីមីត ៤ subItems (A, B, C, D: សនិទាន 0/0, $e^x$ ត្រង់ $+\\infty$, រ៉ាឌីកាល់ 0/0, ត្រីកោណមាត្រ) ។
    2) (៧ ពិន្ទុ) រកព្រីមីទីវ $F(x)$ នៃអនុគមន៍ពហុធា និងរកតម្លៃថេរ $C$ ដោយដឹង $F(0)=k$ ។
    3) (៨ ពិន្ទុ) គណនាអាំងតេក្រាល **៣ subItems (ក. ខ. គ.)** (ក. ពហុធាមិនកំណត់, ខ. លាយ $\\sin x$ ឬ $\\cos x$, គ. លាយ $e^x$ ឬអាំងតេក្រាលកំណត់ងាយ) ។
    4) (១៥ ពិន្ទុ) សមីការអេលីប **៣ subItems (ក. ខ. គ.)** (ក. ទម្រង់ស្តង់ដា, ខ. ផ្ចិត កំពូល កំណុំ, គ. សង់អេលីប) ។
    5) (២៥ ពិន្ទុ) សិក្សាអនុគមន៍សនិទាន (ក. ដែនកំណត់ លីមីត និងអាស៊ីមតូតឈរ, ខ. បំបែក $ax+b+\\frac{c}{x-d}$, គ. អាស៊ីមតូតទ្រេត, ឃ. អថេរភាព និងសង់ក្រាប) ។`
      : modelBlueprintId === 'skun-g12-social-sem2'
      ? `
- គំរូផ្លូវការ MoEYS ដែលបានជ្រើស៖ **វិទ្យាល័យ ហ៊ុន សែន ស្គន់ — ប្រឡងឆមាសលើកទី២ (ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម • ៧៥ ពិន្ទុ • ៩០ នាទី)**
  * រៀបចំជា **៥ លំហាត់សរសេរ** (I–V) តាមបំណែងចែកពិន្ទុផ្លូវការ **១២ / ១២ / ១០ / ១១ / ៣០**៖
    I. (១២ ពិន្ទុ) គណនាលីមីត **៣ subItems (ក. ខ. គ.)** (ក. សនិទាន 0/0, ខ. ត្រីកោណមាត្រ, គ. $\\ln x$) ។
    II. (១២ ពិន្ទុ) គណនាអាំងតេក្រាល **៣ subItems (ក. ខ. គ.)** (ក. ៤ព. មិនកំណត់, ខ. ៤ព. កំណត់សនិទាន, គ. ៤ព. កំណត់ $\\frac{e^x}{1+e^x}$) ។
    III. (១០ ពិន្ទុ) ប្រូបាប៊ីលីតេ **២–៣ subItems (ក. ខ. គ.)** (ជ្រើសរើសសិស្សពីក្រុមស្រី/ប្រុស) ។
    IV. (១១ ពិន្ទុ) **អ៊ីពែបូល ៣ subItems (ក. ខ. គ.)** (ក. បង្ហាញថាជាសមីការអ៊ីពែបូល រកកំពូល កំណុំ, ខ. រកសមីការអាស៊ីមតូតទាំងពីរ, គ. សង់អ៊ីពែបូល) ។
    V. (៣០ ពិន្ទុ) សិក្សាអនុគមន៍សនិទាន **៣–៤ subItems (ក. ខ. គ. ឃ.)** (ដែនកំណត់ បង្ហាញ $ax+b+\\frac{c}{x+d}$, លីមីត អាស៊ីមតូតទ្រេត តារាងអថេរភាព និងសង់ក្រាប) ។`
      : modelBlueprintId === 'bacii-g12-social'
      ? `
- គំរូផ្លូវការ MoEYS ដែលបានជ្រើស៖ **វិញ្ញាសាប្រឡងបាក់ឌុប (ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម ២០១២–២០២៥ • ៧៥ ពិន្ទុ • ១៥០ នាទី)**
  * រៀបចំជា **៥ លំហាត់សរសេរ** (I–V) តាមបំណែងចែកពិន្ទុបាក់ឌុបផ្លូវការ **១៥ / ១០ / ១០ / ១០ / ៣០**៖
    I. (១៥ ពិន្ទុ) គណនាលីមីត **៣ subItems (ក. ខ. គ.)** (សនិទាន, រ៉ាឌីកាល់, $e^x$/$\\ln$) ។
    II. (១០ ពិន្ទុ) អាំងតេក្រាល **៣ subItems (ក. ខ. គ.)** (ក. ៣ព. អាំងតេក្រាលមិនកំណត់ពហុធា/ត្រីកោណមាត្រ, ខ. ៣ព. អាំងតេក្រាលកំណត់, គ. ៤ព. អាំងតេក្រាល $e^x$/$\\frac{u'}{u}$ ឬបំបែកប្រភាគងាយ) ។
    III. (១០ ពិន្ទុ) ប្រូបាប៊ីលីតេ **២–៣ subItems (ក. ខ. គ.)** (ប្រើ $n(S), n(A)$ និងបន្សំ $C(n,k)$) ។
    IV. (១០ ពិន្ទុ) កោនិក (ប៉ារ៉ាបូល ឬអេលីប) **៣ subItems (ក. ខ. គ.)** (ក. ៤ព. សមីការស្តង់ដា កំពូល និងកំណុំ — ហាមប្រើ «ផ្ចិតផ្ចង់», ខ. ៣ព. បន្ទាត់ប្រាប់ទិស/អ័ក្សឆ្លុះ ឬប្រវែងអ័ក្ស, គ. ៣ព. សង់ក្រាបក្នុងតម្រុយអរតូណរម៉ាល់) ។
    V. (៣០ ពិន្ទុ) សិក្សាអនុគមន៍សនិទាន **៤ subItems (ក. ខ. គ. ឃ.)** (ដែនកំណត់ លីមីត អាស៊ីមតូតឈរ/ដេក/ទ្រេត ដេរីវេ តារាងសញ្ញា និងតារាងអថេរភាព និងសង់ក្រាប) ។
  * អត្រាកំណែ (solutionSteps) ត្រូវសរសេរតាមរបៀប **«សម្រាយបញ្ជាក់»** ច្បាស់គ្រប់ជំហាន ហើយបញ្ចប់ដោយ **finalAnswer** ទម្រង់ «ដូចនេះ៖ ...» ដើម្បីបង្ហាញក្នុងប្រអប់ផ្លូវការ ។`
      : '';

  const userPrompt = `
សូមបង្កើតឈុតវិញ្ញាសាប្រឡងពេញលេញ៖
- ប្រភេទប្រឡង៖ ${examTitle} (ឆ្នាំសិក្សា ${academicYear})
- សាលារៀន៖ ${schoolName}
- កម្រិតថ្នាក់៖ ${grade} (${track})
- មុខវិជ្ជា៖ ${subject}
- ពិន្ទុសរុប៖ ${totalScore} ពិន្ទុ
- រយៈពេលប្រឡង៖ ${durationMinutes} នាទី
- ចំនួនសំណួរបំពេញចន្លោះ (format: "fill_blank")៖ ${fillBlankCount} សំណួរ
- ចំនួនសំណួរពហុជ្រើសរើស (format: "mcq")៖ ${mcqCount} សំណួរ
- ចំនួនសំណួរសរសេរ (format: "essay")៖ ${essayCount} សំណួរ
- កម្រិតលំបាកទូទៅ៖ ${
    difficultyProfile === 'easy'
      ? 'កម្រិត ងាយ (ផ្តោតលើសំណួរងាយ ៧០–៨០% និងមធ្យម ២០–៣០% · កំណត់ difficulty="ងាយ" ភាគច្រើន)'
      : difficultyProfile === 'medium'
      ? 'កម្រិត មធ្យម (ផ្តោតលើសំណួរមធ្យម ៧០–៨០% · កំណត់ difficulty="មធ្យម" ភាគច្រើន)'
      : difficultyProfile === 'hard'
      ? 'កម្រិត លំបាក (ផ្តោតលើសំណួរលំបាក ៧០–៨០% និងវិភាគស៊ីជម្រៅ · កំណត់ difficulty="លំបាក" ភាគច្រើន)'
      : difficultyProfile === 'advanced'
      ? 'ស៊ីជម្រៅ / NGS (ងាយ ២០%, មធ្យម ៤៥%, លំបាក ៣៥%)'
      : 'ស្តង់ដា MoEYS (ងាយ ៣០%, មធ្យម ៥០%, លំបាក ២០%)'
  }
${modelBlueprintGuidance}
${
  chapters.length > 0
    ? `- ជំពូក មេរៀន និងវិសាលភាពចំណងជើងរងដែលត្រូវចេញប្រឡង (ត្រូវគោរពយ៉ាងម៉ឺងម៉ាត់តាមចំណុច «ពី ... ដល់ ...» និងបែងចែកសំណួរឱ្យគ្របដណ្តប់ទាំងផ្នែកពិជគណិត និងផ្នែកធរណីមាត្រ ប្រសិនបើគ្រូបានជ្រើសទាំងពីរ ព្រមទាំងសរសេរ domain និង chapterLesson ក្នុងតារាងគម្រោងឱ្យត្រូវតាមជំពូក/មេរៀនទាំងនេះ)៖\n${chapters.map((c, i) => `  ${i + 1}. ${c}`).join('\n')}`
    : '- ជំពូក / មេរៀន៖ ជ្រើសរើសតាមកម្មវិធីសិក្សាផ្លូវការរបស់ក្រសួងអប់រំសម្រាប់ថ្នាក់ ក្រុមជំនាញ និងមុខវិជ្ជានេះ ។'
}
${customInstructions ? `- ការណែនាំបន្ថែមពីគ្រូ៖ ${customInstructions}` : ''}

${
  includePisa
    ? `- តេស្ត PISA ៖ ត្រូវភ្ជាប់សំណួរតេស្ត PISA ចំនួន ${pisaCount} សំណួរ (ដាក់ក្នុង sectionGroup "ផ្នែកទី៣៖ PISA", កំណត់ "isPisa": true, មាន "contextPassage" ជាស្ថានភាពពិត, "pisaContext", "pisaCompetency", "pisaLevel", និងបំបែកសំណួររង "subItems" ជា ក., ខ., គ.) ។`
    : ''
}
រៀបចំរចនាសម្ព័ន្ធវិញ្ញាសាឱ្យដូចគម្រូផ្លូវការ NGS ១០០% គ្រប់មុខវិជ្ជា និងគ្រប់កម្រិតថ្នាក់ទាំងអស់៖
- **ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស** (\`format: "mcq"\`, \`isPisa: false\`, \`orderLabel: "១.", "២.", "៣.", "៤." ...\`) — ដាក់ \`mcqOptions\` ៤ ជម្រើស (ក, ខ, គ, ឃ) ខ្លីៗច្បាស់លាស់សមស្របនឹងប្លង់ ៤ ជួរឈរ ១ ជួរដេក ។
- **ផ្នែកសំណួរបំពេញចន្លោះ** (បើមាន \`fillBlankCount > 0\`: \`format: "fill_blank"\`, \`isPisa: false\`, \`orderLabel: "១.", "២." ...\`) ។
- **ផ្នែកទី២៖ សំណួរសរសេរ** (\`format: "essay"\`, \`isPisa: false\`, \`orderLabel: "១.", "២.", "៣." ...\`) — **គ្រប់សំណួរត្រូវសរសេរលម្អិត និងបំបែកជា \`subItems\`** ដោយប្រើ **ក., ខ., គ.** សម្រាប់សំណួរតាមដំណាក់កាល/វិភាគ/ពិពណ៌នា (គ្រប់មុខវិជ្ជា) ឬ **$A = ...$, $B = ...$, $C = ...$, $D = ...$** សម្រាប់លំហាត់គណនាកន្សោមជាបញ្ជី (**ហាមសរសេរពាក្យ «គណនា» ស្ទួនក្នុង subItems នីមួយៗ**) ។
- **ផ្នែកទី៣៖ PISA** (បើបើកតេស្ត PISA: \`isPisa: true\`) — ចាប់ផ្តើមដោយ \`contextPassage\` (ស្ថានភាព ៖ ...) ហើយបំបែកសំណួររងជា **ក., ខ., គ.** ។
- គ្រប់សំណួរទាំងអស់ (ទាំង MCQ, បំពេញចន្លោះ, សរសេរ, និង PISA) ត្រូវបំពេញ \`solutionSteps\` លម្អិតជាជំហានៗភ្ជាប់ "(ពិន្ទុ ...)", \`finalAnswer\`, \`questionPurpose\`, \`rubricTiers\`, និង \`studentMistakeSolutions\` ចំនួន ៣ ឱ្យពេញលេញ ។
សូមធានាថាគ្រប់សំណួរមានដំណោះស្រាយត្រឹមត្រូវ ១០០% ផ្ទៀងផ្ទាត់លេខគណនា និងសមីការឱ្យច្បាស់លាស់ និងមានអត្រាកំណែគ្រប់ជ្រុងជ្រោយ ។
`;

  let lastError = 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីន AI បានទេ';

  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: EXAM_RESPONSE_SCHEMA,
        },
      });

      const rawText = response.text;
      if (!rawText) continue;

      const parsed = deepSanitize(JSON.parse(rawText));
      if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
        continue;
      }

      const normalizedItems = normalizeItems(
        parsed.items,
        totalScore,
        durationMinutes,
        subjectCode,
        gradeNum,
        includePisa,
        pisaCount,
        subject
      );

      const examPackage: ExamPackage = {
        id: `exam-${Date.now()}`,
        title: `${examTitle} — ${subject} ${grade} ${track !== 'ទូទៅ' ? track : ''}`.trim(),
        createdAt: new Date().toISOString().split('T')[0],
        metadata: {
          schoolName,
          provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា',
          examType,
          examTitle,
          monthLabel,
          academicYear,
          examSessionDate,
          grade,
          track,
          subject,
          durationMinutes,
          totalScore,
          authorName,
          authorPhone,
          lunarDate:
            parsed.lunarDate ||
            'ថ្ងៃ.......... ........កើត/រោច ខែ.......... ឆ្នាំ.......... ពុទ្ធសករាជ ២៥៦៩',
          solarDate: `ថ្ងៃទី..... ខែ.......... ឆ្នាំ២០២៦`,
          locationName: schoolName.includes('ស្គន់') ? 'ស្គន់' : '.............',
        },
        instructions:
          Array.isArray(parsed.instructions) && parsed.instructions.length > 0
            ? parsed.instructions
            : [
                'បេក្ខជនមិនត្រូវធ្វើសញ្ញាសម្គាល់អ្វីមួយនៅលើសន្លឹកប្រឡងឡើយ ។ សន្លឹកប្រឡងណាដែលមានសញ្ញាសម្គាល់នឹងត្រូវបានពិន្ទុសូន្យ ។',
                'សរសេរដំណោះស្រាយឱ្យបានច្បាស់លាស់ និងត្រឹមត្រូវតាមលំដាប់លំដោយ ។',
              ],
        items: normalizedItems,
      };

      return NextResponse.json({
        success: true,
        modelUsed: model,
        examPackage,
      });
    } catch (err: any) {
      lastError = err?.message || String(err);
      console.warn(`[generate-exam] Model ${model} failed:`, lastError);
    }
  }

  return NextResponse.json(
    {
      success: false,
      error: `ម៉ាស៊ីន AI កំពុងមមាញឹកបណ្តោះអាសន្ន សូមសាកល្បងម្តងទៀត (${lastError.slice(0, 120)})`,
    },
    { status: 503 }
  );
}

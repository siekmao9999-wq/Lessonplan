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

export const dynamic = 'force-dynamic';

const CANDIDATE_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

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
  mcqCount: number;
  essayCount: number;
  chapters: string[];
  difficultyProfile: 'standard' | 'easy' | 'medium' | 'hard' | 'advanced';
  includePisa?: boolean;
  pisaCount?: number;
  customInstructions?: string;
}

function repairBrokenMultilineMath(text: string): string {
  if (!text || !text.includes('$') || !text.includes('\n')) return text;
  return text.replace(/(?<!\$)\$(?!\$)([^$\u1780-\u17FF]+?)\$(?!\$)/g, (full, inner: string) => {
    if (!inner.includes('\n')) return full;
    const fixed = inner
      .replace(
        /([0-9a-zA-Z\)\]\}\|])[\t ]*\n+[\t ]*(?=(?:[0-9a-zA-Z\(\[\-\+]|\\(?:frac|dfrac|sqrt|sin|cos|tan|ln|log|lim|int|sum|vec|left|pi|Delta)))/g,
        '$1 = '
      )
      .replace(/\s*\n+\s*/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return `$${fixed}$`;
  });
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
    .replace(/\\circ(?=[CF](?![a-zA-Z]))/g, '°');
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
    const isMcq = it.format === 'mcq' || (Array.isArray(it.mcqOptions) && it.mcqOptions.length >= 2);
    const cognitive: CognitiveLevel = VALID_COGNITIVE.includes(it.cognitiveLevel)
      ? it.cognitiveLevel
      : isMcq
      ? 'យល់'
      : 'អនុវត្ត';
    const difficulty: DifficultyKhmer = VALID_DIFFICULTY.includes(it.difficulty)
      ? it.difficulty
      : idx === rawItems.length - 1
      ? 'លំបាក'
      : 'មធ្យម';
    const source: QuestionSource = VALID_SOURCE.includes(it.source) ? it.source : 'អ្នកនិពន្ធ';

    const rawPoints = Number(it.points) > 0 ? Math.round(Number(it.points)) : isMcq ? 5 : 15;
    const rawDuration = Number(it.durationMinutes) > 0 ? Math.round(Number(it.durationMinutes)) : isMcq ? 5 : 15;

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
      code: String(it.code || `${subjectCode}${gradeNum}-1-${idx + 1}`),
      orderLabel: String(it.orderLabel || `${idx + 1}.`),
      sectionGroup: String(it.sectionGroup || (isMcq ? 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស' : 'ផ្នែកទី២៖ សំណួរសរសេរ')),
      domain: String(it.domain || 'ខ្លឹមសារគោល'),
      chapterLesson: String(it.chapterLesson || `ជ.១ ម.${idx + 1}`),
      learningOutcome: String(it.learningOutcome || 'អនុវត្តចំណេះដឹង និងដោះស្រាយលំហាត់តាមកម្មវិធីសិក្សា'),
      curriculumAlignment: it.curriculumAlignment === 'standard' ? 'standard' : 'program',
      format: isMcq ? 'mcq' : 'essay',
      cognitiveLevel: cognitive,
      difficulty,
      durationMinutes: rawDuration,
      points: rawPoints,
      source,
      contextPassage: it.contextPassage ? String(it.contextPassage) : undefined,
      prompt: String(it.prompt || ''),
      subItems:
        !isMcq && Array.isArray(it.subItems) && it.subItems.length > 0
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
  const mcqCount = Math.max(0, Math.min(10, Number(body.mcqCount ?? 0)));
  const essayCount = Math.max(1, Math.min(8, Number(body.essayCount ?? 5)));
  const chapters = Array.isArray(body.chapters) && body.chapters.length > 0 ? body.chapters : [];
  const difficultyProfile = body.difficultyProfile || 'standard';
  const defaultPisaForGrade = isPisaTargetGrade(grade);
  const includePisa =
    typeof body.includePisa === 'boolean' ? body.includePisa : defaultPisaForGrade;
  const pisaCount = includePisa
    ? Math.max(1, Math.min(4, Number(body.pisaCount ?? 2)))
    : 0;
  const customInstructions = body.customInstructions || '';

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
    : 'S';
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
- គ្រប់លំហាត់គណនាក្នុង "solutionSteps" ត្រូវបង្ហាញ៖ ១) សមីការគីមីមានលំនឹង -> ២) គណនាចំនួនម៉ូល $n = \\frac{m}{M}$ ឬ $n = C_M \\cdot V$ -> ៣) សមាមាត្រម៉ូល -> ៤) លទ្ធផលចុងក្រោយភ្ជាប់ខ្នាត ($\\mathrm{g}$, $\\mathrm{mol}$, $\\mathrm{L}$, $\\mathrm{mol/L}$, $\\mathrm{pH}$) ។
- ${
        track === 'វិទ្យាសាស្ត្រសង្គម'
          ? 'ថ្នាក់វិទ្យាសាស្ត្រសង្គម៖ ផ្តោតលើសំណួរទ្រឹស្តី ការសរសេរ និងថ្លឹងសមីការគីមី ការគណនាម៉ូល/ម៉ាសកម្រិតមូលដ្ឋាន និងគីមីក្នុងជីវភាពប្រចាំថ្ងៃ។'
          : isLowerSec
          ? 'កម្រិតអនុវិទ្យាល័យ៖ ផ្តោតលើរូបធាតុ អាតូម-ម៉ូលេគុល វ៉ាឡង់ ការថ្លឹងសមីការ អាស៊ីត-បាស-អំបិល និងគណនាម៉ូលមូលដ្ឋានតាមសៀវភៅពុម្ព MoEYS។'
          : 'ថ្នាក់វិទ្យាសាស្ត្រ៖ រួមបញ្ចូលស៊ីនេទិចគីមី លំនឹងគីមី អាស៊ីត-បាស និង $\\mathrm{pH}$ អុកស៊ីតកម្ម-រេដុកម្ម និងគីមីសរីរាង្គ ស្របតាមស្តង់ដាប្រឡងបាក់ឌុប។'
      }`
    : `
គោលការណ៍ពិសេសសម្រាប់មុខវិជ្ជាគណិតវិទ្យា (${grade} • ${track})៖
- ${
        track === 'វិទ្យាសាស្ត្រសង្គម'
          ? 'ថ្នាក់វិទ្យាសាស្ត្រសង្គម៖ ត្រូវប្រកាន់ខ្ជាប់កម្មវិធីសង្គម MoEYS (លីមីត ដេរីវេ សិក្សាអនុគមន៍ពហុធា/សនិទាន អាំងតេក្រាលមូលដ្ឋាន កោនិក និងប្រូបាប៊ីលីតេ/ស្ថិតិ — ហាមដាក់ចំនួនកុំផ្លិច សមីការឌីផេរ៉ង់ស្យែល ឬធរណីមាត្រលំហ 3D របស់ថ្នាក់វិទ្យាសាស្ត្រ) ។'
          : isLowerSec
          ? 'កម្រិតអនុវិទ្យាល័យ (' + grade + ')៖ ត្រូវគោរពតាមកម្មវិធីសៀវភៅពុម្ព MoEYS ថ្នាក់នេះជាក់លាក់ (ចំនួនគត់ ប្រភាគ កន្សោមពិជគណិត សមីការ/វិសមីការ អនុគមន៍ដឺក្រេទី១-២ ធរណីមាត្រប្លង់ និងស្ថិតិ — ហាមយកមេរៀនថ្នាក់លើមកដាក់) ។'
          : 'ថ្នាក់វិទ្យាសាស្ត្រ (' + grade + ')៖ រួមបញ្ចូលភាពស៊ីជម្រៅតាមស្តង់ដាថ្នាក់វិទ្យាសាស្ត្រ MoEYS (ចំនួនកុំផ្លិច លីមីត-ដេរីវេ អាំងតេក្រាល សមីការឌីផេរ៉ង់ស្យែល ប្រូបាប៊ីលីតេ កោនិក និងធរណីមាត្រក្នុងលំហ) ។'
      }`;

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
អ្នកគឺជាអ្នកជំនាញបង្កើតវិញ្ញាសាប្រឡងស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS / NGS) នៃព្រះរាជាណាចក្រកម្ពុជា សម្រាប់គ្រប់កម្រិតថ្នាក់ពីទី៧ ដល់ទី១២ ទាំងថ្នាក់វិទ្យាសាស្ត្រ និងថ្នាក់វិទ្យាសាស្ត្រសង្គម លើមុខវិជ្ជាគណិតវិទ្យា រូបវិទ្យា និងគីមីវិទ្យា ។
ភារកិច្ចរបស់អ្នកគឺបង្កើត **ឈុតឯកសារប្រឡងពេញលេញទាំង ៤** ក្នុង JSON តែមួយដែលស៊ីសង្វាក់គ្នា ១០០%៖
1. វិញ្ញាសាប្រឡង (Exam Paper)
2. អត្រាកំណែ និងចម្លើយលម្អិតគ្រប់ជ្រុងជ្រោយ (Step-by-step solutions + inline "(ពិន្ទុ ...)" + boxed conclusion "ដូចនេះ ...")
3. តារាងកំណត់គម្រោងលម្អិតវិញ្ញាសា (11-column MoEYS Blueprint: domain, chapterLesson, learningOutcome, curriculumAlignment, format, cognitiveLevel, difficulty, durationMinutes, points, code, orderLabel)
4. ប័ណ្ណសំណួរផ្លូវការ (Question Cards):
   - **សម្រាប់គ្រប់សំណួរទាំងអស់ (ទាំង format="essay" ប័ណ្ណសំណួរសរសេរ និង format="mcq")**៖ ត្រូវបំពេញ "studentMistakeSolutions" ចំនួន **៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស** (មិនមែនជា QCM ទេ — រួមជាមួយរបៀបដោះស្រាយត្រឹមត្រូវ ១ ក្នុង solutionSteps សរុបជា ៤ របៀប) ដោយរបៀបច្រឡំនីមួយៗមាន "wrongAnswer" (ចម្លើយច្រឡំ), "wrongSteps" (ជំហានគណនាច្រឡំជាក់ស្តែងជា LaTeX), និង "misconception" (មូលហេតុដែលសិស្សតែងច្រឡំ) ។
   - សម្រាប់សំណួរ format="mcq": បំពេញ mcqOptions ៤ ជម្រើស (ក, ខ, គ, ឃ) ប្រសិនបើជាសំណួរពហុជ្រើសរើស ។
   - សម្រាប់សំណួរ format="essay": ត្រូវមាន solutionSteps លម្អិតជាជំហានៗជាមួយ "(ពិន្ទុ ...)", "questionPurpose" (គោលបំណងនៃសំណួរ), "rubricTiers" (កម្រិតដាក់ពិន្ទុបន្តបន្ទាប់ពីពិន្ទុពេញ ពិន្ទុមធ្យម ពិន្ទុតិច រហូតដល់ ០), និង "studentMistakeSolutions" ចំនួន ៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស ។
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
- សម្រាប់សំណួរមានចំណុចរង (subItems ដូចជា ក, ខ, គ, ឃ ឬ A, B, C, D)៖ ត្រូវបំពេញ "finalAnswer" ផ្ទាល់ខ្លួនសម្រាប់ subItem នីមួយៗជានិច្ចតាមគោលការណ៍ «ធ្វើហើយមួយ ឆ្លើយមួយ» (ឧ. "ដូចនេះ $A = \\frac{3}{2}$ ។") ។
- ផលបូក "points" នៃសំណួរទាំងអស់ត្រូវស្មើនឹង ${totalScore} ពិន្ទុគត់ ។
- ផលបូក "durationMinutes" នៃសំណួរទាំងអស់ត្រូវស្មើនឹង ${durationMinutes} នាទីគត់ ។
- cognitiveLevel ត្រូវប្រើតែពាក្យ៖ "ចងចាំ", "យល់", "អនុវត្ត", "វិភាគ", "វាយតម្លៃ", "បង្កើត" ។
- difficulty ត្រូវប្រើតែពាក្យ៖ "ងាយ", "មធ្យម", "លំបាក" ។
- source ត្រូវប្រើតែពាក្យ៖ "សៀវភៅសិក្សាគោល", "សៀវភៅគ្រូ", "អ្នកនិពន្ធ" ។
- curriculumAlignment ត្រូវប្រើ "standard" ឬ "program" ។
- សរសេរជាភាសាខ្មែរត្រឹមត្រូវតាមអក្ខរាវិរុទ្ធផ្លូវការ MoEYS ។
`;

  const userPrompt = `
សូមបង្កើតឈុតវិញ្ញាសាប្រឡងពេញលេញ៖
- ប្រភេទប្រឡង៖ ${examTitle} (ឆ្នាំសិក្សា ${academicYear})
- សាលារៀន៖ ${schoolName}
- កម្រិតថ្នាក់៖ ${grade} (${track})
- មុខវិជ្ជា៖ ${subject}
- ពិន្ទុសរុប៖ ${totalScore} ពិន្ទុ
- រយៈពេលប្រឡង៖ ${durationMinutes} នាទី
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
${
  chapters.length > 0
    ? `- ជំពូក មេរៀន និងវិសាលភាពចំណងជើងរងដែលត្រូវចេញប្រឡង (ត្រូវគោរពយ៉ាងម៉ឺងម៉ាត់តាមចំណុច «ពី ... ដល់ ...» និងបែងចែកសំណួរឱ្យគ្របដណ្តប់ទាំងផ្នែកពិជគណិត និងផ្នែកធរណីមាត្រ ប្រសិនបើគ្រូបានជ្រើសទាំងពីរ ព្រមទាំងសរសេរ domain និង chapterLesson ក្នុងតារាងគម្រោងឱ្យត្រូវតាមជំពូក/មេរៀនទាំងនេះ)៖\n${chapters.map((c, i) => `  ${i + 1}. ${c}`).join('\n')}`
    : '- ជំពូក / មេរៀន៖ ជ្រើសរើសតាមកម្មវិធីសិក្សាផ្លូវការរបស់ក្រសួងអប់រំសម្រាប់ថ្នាក់ ក្រុមជំនាញ និងមុខវិជ្ជានេះ ។'
}
${customInstructions ? `- ការណែនាំបន្ថែមពីគ្រូ៖ ${customInstructions}` : ''}

${
  includePisa
    ? `- តេស្ត PISA ៖ ត្រូវភ្ជាប់សំណួរតេស្ត PISA ចំនួន ${pisaCount} សំណួរ (ដាក់ក្នុង sectionGroup "ផ្នែកទី៣៖ សំណួរតេស្ត PISA (ការអនុវត្តក្នុងជីវភាពជាក់ស្តែង)" និងកំណត់ "isPisa": true ព្រមទាំងមាន "contextPassage", "pisaContext", "pisaCompetency", "pisaLevel") ។`
    : ''
}
${
  mcqCount === 0
    ? 'ប្រើលេខរៀងផ្នែករ៉ូម៉ាំង I., II., III., IV., V. សម្រាប់សំណួរសរសេរនីមួយៗ ដូចគម្រូវិញ្ញាសាប្រឡងឆមាស/បាក់ឌុប។'
    : 'ដាក់សំណួរពហុជ្រើសរើសមុនក្នុង sectionGroup "ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស" (លេខរៀង ១., ២., ...) និងសំណួរសរសេរក្នុង sectionGroup "ផ្នែកទី២៖ សំណួរសរសេរ" ។'
}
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

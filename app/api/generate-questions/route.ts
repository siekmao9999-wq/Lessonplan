import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import {
  BloomTaxonomyLevel,
  QuestionType,
  DifficultyLevel,
  BLOOM_TAXONOMY_LEVELS,
} from '@/types/question-bank';

export const dynamic = 'force-dynamic';

const CANDIDATE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

const VALID_BLOOM_LEVELS: BloomTaxonomyLevel[] = [
  'remembering',
  'understanding',
  'applying',
  'analyzing',
  'evaluating',
  'creating',
];

const VALID_QUESTION_TYPES: QuestionType[] = [
  'multiple_choice',
  'fill_blank',
  'practical_task',
];

const VALID_DIFFICULTIES: DifficultyLevel[] = ['easy', 'medium', 'hard'];

interface GenerateQuestionsRequest {
  grade: string;
  subject: string;
  chapter?: string;
  lessonTitle: string;
  subTopic: string;
  keyConcepts?: string[];
  questionTypes?: QuestionType[];
  bloomLevels?: BloomTaxonomyLevel[];
  difficulty?: DifficultyLevel | 'mixed';
  count?: number;
  focusStyle?: 'mixed' | 'exercises' | 'questions';
  customPrompt?: string;
}

const QUESTION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      description: 'បញ្ជីសំណួរ និងលំហាត់ស្របតាមកម្មវិធីសិក្សាក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS)',
      items: {
        type: Type.OBJECT,
        properties: {
          bloomLevel: {
            type: Type.STRING,
            enum: ['remembering', 'understanding', 'applying', 'analyzing', 'evaluating', 'creating'],
          },
          questionType: {
            type: Type.STRING,
            enum: ['multiple_choice', 'fill_blank', 'practical_task'],
          },
          difficulty: {
            type: Type.STRING,
            enum: ['easy', 'medium', 'hard'],
          },
          points: {
            type: Type.INTEGER,
            description: 'ពិន្ទុសម្រាប់សំណួរ ឬលំហាត់ (ឧ. 2 សម្រាប់ MCQ/Fill blank, 4-10 សម្រាប់លំហាត់អនុវត្ត)',
          },
          questionText: {
            type: Type.STRING,
            description: 'ខ្លឹមសារសំណួរ ឬប្រធានលំហាត់ជាភាសាខ្មែរ។ ចំពោះរូបមន្តគណិត ឬវិទ្យាសាស្ត្រ ត្រូវដាក់ក្នុងសញ្ញា $...$។',
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'ជម្រើសចម្លើយ ៤ សម្រាប់ពហុជ្រើសរើស ផ្តើមដោយ ក. , ខ. , គ. , ឃ. (ទុកទទេ [] បើមិនមែន MCQ)',
          },
          correctOptionIndex: {
            type: Type.INTEGER,
            description: 'លេខសន្ទស្សន៍ចម្លើយត្រឹមត្រូវ (0 ដល់ 3) សម្រាប់ MCQ',
          },
          blanks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'ពាក្យ ឬតម្លៃដែលត្រូវបំពេញក្នុងចន្លោះ [___] សម្រាប់ fill_blank',
          },
          solutionSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'ដំណោះស្រាយលម្អិតជាជំហានៗសម្រាប់លំហាត់អនុវត្ត ឬសំណួរត្រិះរិះ',
          },
          markingRubric: {
            type: Type.STRING,
            description: 'បំណែងចែកពិន្ទុលម្អិត (Rubric) សម្រាប់លំហាត់ ឬសំណួរត្រិះរិះ',
          },
          expectedAnswer: {
            type: Type.STRING,
            description: 'ចម្លើយត្រឹមត្រូវសង្ខេប',
          },
          explanation: {
            type: Type.STRING,
            description: 'ការពន្យល់គរុកោសល្យ និងគោលបំណងវាយតម្លៃ',
          },
        },
        required: [
          'bloomLevel',
          'questionType',
          'difficulty',
          'points',
          'questionText',
          'expectedAnswer',
          'explanation',
        ],
      },
    },
  },
  required: ['questions'],
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'មិនទាន់បានកំណត់ GEMINI_API_KEY នៅលើ Server ទេ។',
        },
        { status: 500 }
      );
    }

    const body = (await req.json()) as GenerateQuestionsRequest;
    const {
      grade,
      subject,
      chapter = '',
      lessonTitle,
      subTopic,
      keyConcepts = [],
      questionTypes = ['multiple_choice', 'fill_blank', 'practical_task'],
      bloomLevels = VALID_BLOOM_LEVELS,
      difficulty = 'mixed',
      count = 5,
      focusStyle = 'mixed',
      customPrompt = '',
    } = body;

    if (!grade || !subject || (!lessonTitle && !subTopic)) {
      return NextResponse.json(
        {
          success: false,
          error: 'សូមជ្រើសរើសថ្នាក់ មុខវិជ្ជា មេរៀន ឬចំណងជើងរងឱ្យបានពេញលេញ។',
        },
        { status: 400 }
      );
    }

    const safeCount = Math.min(Math.max(Number(count) || 5, 1), 12);
    const allowedTypes = questionTypes.filter((t) => VALID_QUESTION_TYPES.includes(t));
    const finalTypes = allowedTypes.length > 0 ? allowedTypes : VALID_QUESTION_TYPES;
    const allowedBlooms = bloomLevels.filter((b) => VALID_BLOOM_LEVELS.includes(b));
    const finalBlooms = allowedBlooms.length > 0 ? allowedBlooms : VALID_BLOOM_LEVELS;

    const bloomGuide = finalBlooms
      .map((lvl) => {
        const info = BLOOM_TAXONOMY_LEVELS[lvl];
        return `- ${lvl} (${info.khmerName}): ${info.description}. កិរិយាសព្ទសកម្ម៖ ${info.actionVerbs.join(', ')}`;
      })
      .join('\n');

    const focusInstruction =
      focusStyle === 'exercises'
        ? 'ផ្តោតជាពិសេសលើ «លំហាត់គណនា និងលំហាត់អនុវត្តជាក់ស្តែង» ដែលមានទិន្នន័យច្បាស់លាស់ តួលេខត្រឹមត្រូវ និងដំណោះស្រាយលម្អិតជាជំហានៗ។'
        : focusStyle === 'questions'
        ? 'ផ្តោតលើ «សំណួរទ្រឹស្តី សំណួរយល់ដឹង និងសំណួរត្រិះរិះវិភាគ» ដែលវាស់ស្ទង់ការចងចាំ ការបកស្រាយ និងការវិនិច្ឆ័យ។'
        : 'បង្កើតទាំង «សំណួរវាយតម្លៃ» និង «លំហាត់អនុវត្ត» ចម្រុះគ្នាប្រកបដោយតុល្យភាពគរុកោសល្យ។';

    const difficultyInstruction =
      difficulty === 'mixed'
        ? 'កម្រិតលំបាកចម្រុះពីងាយ (easy) មធ្យម (medium) ដល់លំបាក (hard)'
        : `កម្រិតលំបាក៖ ${difficulty}`;

    const prompt = `
អ្នកគឺជាអ្នកជំនាញគរុកោសល្យ និងរៀបចំវិញ្ញាសាប្រឡងស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS) នៃព្រះរាជាណាចក្រកម្ពុជា។

សូមបង្កើតសំណួរ និងលំហាត់ចំនួន ${safeCount} ផ្អែកលើកម្មវិធីសិក្សាដូចខាងក្រោម៖
- កម្រិតថ្នាក់៖ ${grade}
- មុខវិជ្ជា៖ ${subject}
- ជំពូក៖ ${chapter || 'ទូទៅ'}
- មេរៀន៖ ${lessonTitle || subTopic}
- ចំណងជើងរង (Sub-topic ត្រូវផ្តោត)៖ ${subTopic || lessonTitle}
${keyConcepts.length > 0 ? `- គំនិតស្នូល/ពាក្យគន្លឹះ៖ ${keyConcepts.join(', ')}` : ''}
${customPrompt.trim() ? `- សំណូមពរបន្ថែមពីគ្រូ៖ ${customPrompt.trim()}` : ''}

លក្ខខណ្ឌតម្រូវក្នុងការបង្កើត៖
1. ទម្រង់សំណួរ/លំហាត់ដែលត្រូវប្រើ (បែងចែកឱ្យស្មើគ្នា ឬសមស្របតាមចំណងជើងរង)៖ ${finalTypes.join(', ')}
   - សម្រាប់ "multiple_choice": ត្រូវមាន 4 ជម្រើសក្នុង options ផ្តើមដោយ "ក. ", "ខ. ", "គ. ", "ឃ. " និង correctOptionIndex (0 ដល់ 3) ត្រឹមត្រូវពិតប្រាកដ ព្រមទាំងចម្លើយបញ្ឆោតសមហេតុផល។
   - សម្រាប់ "fill_blank": ក្នុង questionText ត្រូវដាក់សញ្ញា [___] ត្រង់ចន្លោះដែលត្រូវបំពេញ (១ ឬ ២ ចន្លោះ) និងបំពេញពាក្យ/តម្លៃត្រូវក្នុង blanks array តាមលំដាប់។
   - សម្រាប់ "practical_task": ជាលំហាត់គណនា អនុវត្តជាក់ស្តែង ឬសំណួរសរសេរត្រិះរិះ ដែលត្រូវមាន solutionSteps ជាជំហានៗច្បាស់លាស់ និង markingRubric បែងចែកពិន្ទុជាក់លាក់។
2. កម្រិត Bloom's Taxonomy ដែលត្រូវគ្របដណ្តប់៖
${bloomGuide}
3. ${focusInstruction}
4. ${difficultyInstruction}
5. រូបមន្តគណិតវិទ្យា រូបវិទ្យា គីមីវិទ្យា លេខស្វ័យគុណ ប្រភាគ ឬសមីការទាំងអស់ (ឧ. $x^2 + 2x - 3 = 0$, $\\frac{a}{b}$, $\\sqrt{x}$, $H_2SO_4$) ត្រូវតែសរសេរជា LaTeX នៅក្នុងសញ្ញា $...$ ឱ្យបានត្រឹមត្រូវ ដើម្បីអាចបង្ហាញលើ KaTeX និងនាំចេញទៅ Word MathType បាន។
6. ខ្លឹមសារទាំងអស់ត្រូវសរសេរជាភាសាខ្មែរត្រឹមត្រូវតាមអក្ខរាវិរុទ្ធ និងវេយ្យាករណ៍គរុកោសល្យ MoEYS (លើកលែងតែមុខវិជ្ជា ភាសាអង់គ្លេស ដែលប្រធានសំណួរ និងជម្រើសអាចជាភាសាអង់គ្លេសអមដោយការណែនាំច្បាស់លាស់)។
7. ផ្ទៀងផ្ទាត់ចម្លើយ និងការគណនាឱ្យត្រឹមត្រូវ ១០០% មុនពេលបង្ហាញលទ្ធផល។
`;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let lastError: unknown = null;

    for (const model of CANDIDATE_MODELS) {
      try {
        const config: Record<string, unknown> = {
          responseMimeType: 'application/json',
          responseSchema: QUESTION_RESPONSE_SCHEMA,
          systemInstruction:
            'អ្នកគឺជាអ្នកជំនាញបង្កើតធនាគារសំណួរ និងលំហាត់គរុកោសល្យ MoEYS កម្ពុជា។ ត្រូវឆ្លើយតបជា JSON ត្រឹមត្រូវតាម schema ជានិច្ច និងប្រើ $...$ សម្រាប់រូបមន្តគណិត/វិទ្យាសាស្ត្រ។',
        };

        if (model === 'gemini-4-hydrogen') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config,
        });

        const rawText = response.text;
        if (!rawText) {
          throw new Error(`Model ${model} returned empty text.`);
        }

        const parsed = JSON.parse(rawText) as { questions?: Array<Record<string, unknown>> };
        const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];

        if (rawList.length === 0) {
          throw new Error(`Model ${model} returned zero questions.`);
        }

        const now = new Date().toISOString();
        const ts = Date.now();

        const normalizedQuestions = rawList.map((item, idx) => {
          const rawBloom = String(item.bloomLevel || 'understanding') as BloomTaxonomyLevel;
          const bloomLevel: BloomTaxonomyLevel = VALID_BLOOM_LEVELS.includes(rawBloom)
            ? rawBloom
            : 'understanding';

          const rawType = String(item.questionType || 'multiple_choice') as QuestionType;
          const questionType: QuestionType = VALID_QUESTION_TYPES.includes(rawType)
            ? rawType
            : 'multiple_choice';

          const rawDiff = String(item.difficulty || 'medium') as DifficultyLevel;
          const itemDiff: DifficultyLevel = VALID_DIFFICULTIES.includes(rawDiff)
            ? rawDiff
            : 'medium';

          const rawOptions = Array.isArray(item.options)
            ? item.options.map((o) => String(o)).filter(Boolean)
            : [];

          const correctIdxRaw = Number(item.correctOptionIndex);
          const correctOptionIndex =
            questionType === 'multiple_choice'
              ? Number.isFinite(correctIdxRaw) && correctIdxRaw >= 0 && correctIdxRaw < rawOptions.length
                ? correctIdxRaw
                : 0
              : undefined;

          const blanks =
            questionType === 'fill_blank' && Array.isArray(item.blanks)
              ? item.blanks.map((b) => String(b)).filter(Boolean)
              : undefined;

          const solutionSteps =
            Array.isArray(item.solutionSteps) && item.solutionSteps.length > 0
              ? item.solutionSteps.map((s) => String(s)).filter(Boolean)
              : undefined;

          const rawPoints = Number(item.points);
          const points =
            Number.isFinite(rawPoints) && rawPoints > 0
              ? Math.min(Math.round(rawPoints), 25)
              : questionType === 'practical_task'
              ? 5
              : 2;

          return {
            id: `ai-q-${ts}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            subject,
            grade,
            chapter,
            lessonTitle: lessonTitle ? `${lessonTitle}${subTopic && subTopic !== lessonTitle ? ` — ${subTopic}` : ''}` : subTopic,
            bloomLevel,
            questionType,
            difficulty: itemDiff,
            points,
            questionText: String(item.questionText || '').trim(),
            options: questionType === 'multiple_choice' ? rawOptions : undefined,
            correctOptionIndex,
            blanks,
            solutionSteps: questionType === 'practical_task' ? solutionSteps : undefined,
            markingRubric:
              questionType === 'practical_task' && item.markingRubric
                ? String(item.markingRubric)
                : undefined,
            expectedAnswer: String(item.expectedAnswer || '').trim(),
            explanation: String(item.explanation || '').trim(),
            createdAt: now,
            isCustom: true,
          };
        });

        return NextResponse.json({
          success: true,
          modelUsed: model,
          questions: normalizedQuestions,
        });
      } catch (err) {
        lastError = err;
        console.warn(`[generate-questions] Model ${model} failed:`, err);
      }
    }

    const message =
      lastError instanceof Error ? lastError.message : 'មិនអាចបង្កើតសំណួរដោយ AI បានទេនៅពេលនេះ។';
    return NextResponse.json(
      {
        success: false,
        error: `ការបង្កើតសំណួរដោយ AI មានបញ្ហា៖ ${message}`,
      },
      { status: 500 }
    );
  } catch (error) {
    console.error('[generate-questions] Unexpected error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'កំហុសមិនរំពឹងទុកលើ Server',
      },
      { status: 500 }
    );
  }
}

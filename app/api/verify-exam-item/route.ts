import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { ExamQuestionItem } from '@/types/exam';
import { normalizeStudentMistakeSolutions } from '@/lib/exam-mcq-helper';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CANDIDATE_MODELS: Array<{ name: string; thinkingLevel?: ThinkingLevel }> = [
  { name: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.HIGH },
  { name: 'gemini-3.1-flash-lite' },
];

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

function parseJsonWithLatexRepair(raw: string): any {
  let text = raw.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  try {
    return JSON.parse(text);
  } catch {
    const repaired = text.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
    return JSON.parse(repaired);
  }
}

const VERIFIED_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    solutionSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    subItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          subLabel: { type: Type.STRING },
          solutionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          finalAnswer: { type: Type.STRING },
        },
        required: ['subLabel', 'solutionSteps', 'finalAnswer'],
      },
    },
    finalAnswer: { type: Type.STRING },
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
    correctionSummary: { type: Type.STRING },
  },
  required: ['solutionSteps', 'finalAnswer', 'studentMistakeSolutions'],
};

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'មិនទាន់មាន GEMINI_API_KEY នៅលើ Server ទេ' },
      { status: 500 }
    );
  }

  let body: {
    item?: ExamQuestionItem;
    subject?: string;
    grade?: string;
    track?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'ទិន្នន័យសំណើមិនត្រឹមត្រូវ' },
      { status: 400 }
    );
  }

  const item = body.item;
  if (!item || !item.prompt) {
    return NextResponse.json(
      { success: false, error: 'មិនមានទិន្នន័យសំណួរសម្រាប់ផ្ទៀងផ្ទាត់ទេ' },
      { status: 400 }
    );
  }

  const subject = body.subject || 'គណិតវិទ្យា';
  const grade = body.grade || 'ថ្នាក់ទី១២';
  const track = body.track || 'វិទ្យាសាស្ត្រ';

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = `
អ្នកគឺជាសាស្ត្រាចារ្យជំនាញត្រួតពិនិត្យសុក្រឹតភាពគណិតវិទ្យា និងវិទ្យាសាស្ត្រ (MoEYS កម្ពុជា)។
ភារកិច្ចរបស់អ្នកគឺ **ដោះស្រាយសំណួរនេះឡើងវិញពីដំបូងដោយផ្ទាល់ដៃ (re-derive from scratch)** ដោយមិនពឹងផ្អែកលើចម្លើយចាស់ឡើយ ដើម្បីធានាថាគ្រប់ជំហានគណនា សញ្ញាប្រៀបធៀប និងចម្លើយចុងក្រោយ **ត្រឹមត្រូវ ១០០% តាមគណិតវិទ្យាពិតប្រាកដ**។

ច្បាប់ម៉ឺងម៉ាត់ដែលត្រូវគោរព ១០០%៖
១. **សុក្រឹតភាពគណិតវិទ្យា (ZERO HALLUCINATED ALGEBRA)**៖
   - សម្រាប់សមីការ ឬវិសមីការដឺក្រេទី២ ($ax^2 + bx + c = 0$ ឬ $\\ge 0$ / $\\le 0$)៖
     * ត្រូវគណនាឌីស្គ្រីមីណង់ $\\Delta = b^2 - 4ac$ ជាមុនជានិច្ច!
     * **ហាមដាក់ជាផលគុណកត្តា $(n + p)(n + q)$ ដោយស្មានជាដាច់ខាត** លុះត្រាតែអ្នកបានពន្លាតផ្ទៀងផ្ទាត់ថា $p + q = b$ និង $pq = c$ ពិតប្រាកដ ១០០%។
     * ប្រសិនបើ $\\Delta$ មិនមែនជាការ៉េប្រាកដ (ឧ. $n^2 + 13n - 360 \\ge 0$ មាន $\\Delta = 169 + 1440 = 1609$ មិនមែនការ៉េប្រាកដទេ) ត្រូវប្រើរូបមន្តឬស $n = \\frac{-b + \\sqrt{\\Delta}}{2a}$ (ឧ. $n \\ge \\frac{-13 + \\sqrt{1609}}{2} \\approx 13.56$) ហើយសម្រាប់ចំនួនគត់ធម្មជាតិ $n \\in \\mathbb{N}^*$ ត្រូវផ្ទៀងផ្ទាត់តម្លៃជាក់ស្តែង $S_{n-1}$ និង $S_n$ (ឧ. $S_{13} = 845 < 900$ និង $S_{14} = 945 \\ge 900 \\Rightarrow n = 14$) ។
   - ពិនិត្យលក្ខខណ្ឌប្រធានលំហាត់យ៉ាងម៉ត់ចត់៖ តើប្រធានសួរ «យ៉ាងតិច» / «គ្រប់ចំនួន» ($\\ge$), «មិនលើស» ($\\le$), ឬ «ស្មើ» ($=$)? ត្រូវសរសេរសញ្ញាប្រៀបធៀបឱ្យត្រូវតាមន័យប្រធាន។
   - ផ្ទៀងផ្ទាត់រាល់ផលគុណ ផលចែក ប្រភាគ លីមីត ដេរីវេ អាំងតេក្រាល កោនិក និងចម្លើយចុងក្រោយឡើងវិញ។

២. **ទម្រង់ LaTeX ស្អាត ១០០% (NO BROKEN MULTILINE MATH)**៖
   - **ហាមដាច់ខាតដាក់ចុះបន្ទាត់ (newline) នៅខាងក្នុង \`$...$\`!** រាល់រូបមន្តក្នុង \`$...$\` ត្រូវសរសេរលើបន្ទាត់តែមួយជានិច្ច។
   - ត្រូវសរសេរសញ្ញា \`=\`, \`\\ge\`, \`\\le\`, \`<\`, \`>\`, \`\\Rightarrow\` ឱ្យពេញលេញច្បាស់លាស់ ហាមបាត់សញ្ញាប្រៀបធៀប។
   - បញ្ចូល "(ពិន្ទុ ...)" នៅចុងជំហានសំខាន់ៗ ឱ្យផលបូកស្មើនឹងពិន្ទុសរុបនៃសំណួរ (${item.points} ពិន្ទុ)។
   - ប្រសិនបើមាន subItems ត្រូវបំពេញ "subItems" តាមលំដាប់ subLabel ដើម ដោយមាន "solutionSteps" និង "finalAnswer" ផ្ទាល់ខ្លួនសម្រាប់ subItem នីមួយៗ (ធ្វើហើយមួយ ឆ្លើយមួយ)។

៣. **ប័ណ្ណសំណួរ — របៀបដោះស្រាយច្រឡំរបស់សិស្ស ៣ ផ្សេងគ្នា**៖
   - បំពេញ "studentMistakeSolutions" ចំនួន **៣ របៀបដោះស្រាយច្រឡំជាក់ស្តែងរបស់សិស្ស** (មិនមែន QCM) ដោយរបៀបនីមួយៗមាន "wrongAnswer", "wrongSteps" (១–២ ជំហានគណនាខុសជា LaTeX), និង "misconception" ។
   - សរសេរជាភាសាខ្មែរផ្លូវការ MoEYS ។
`;

  const subItemsText =
    item.subItems && item.subItems.length > 0
      ? `\nសំណួររង (subItems):\n${item.subItems
          .map((s) => `- ${s.subLabel} (${s.points} ពិន្ទុ): ${s.prompt}`)
          .join('\n')}`
      : '';

  const userPrompt = `
សូមផ្ទៀងផ្ទាត់ និងដោះស្រាយសំណួរខាងក្រោមឡើងវិញឱ្យត្រឹមត្រូវ ១០០%៖
- មុខវិជ្ជា៖ ${subject} (${grade} • ${track})
- លេខរៀង និងមេរៀន៖ ${item.orderLabel} ${item.domain} (${item.chapterLesson})
- ពិន្ទុសរុបនៃសំណួរ៖ ${item.points} ពិន្ទុ
${item.contextPassage ? `- បរិបទ៖ ${item.contextPassage}\n` : ''}- ប្រធានសំណួរ៖ ${item.prompt}${subItemsText}

ចម្លើយចាស់ដែលត្រូវពិនិត្យកែតម្រូវ (អាចមានកំហុសគណនា ឬដាច់បន្ទាត់ LaTeX)៖
- ជំហានចាស់៖ ${JSON.stringify(item.solutionSteps)}
- ចម្លើយចុងក្រោយចាស់៖ ${item.finalAnswer}

សូមដោះស្រាយឡើងវិញពីដំបូងឱ្យត្រឹមត្រូវឥតខ្ចោះ ព្រមទាំងកែ LaTeX ឱ្យស្អាតលើបន្ទាត់តែមួយ និងសរសេរ "correctionSummary" សង្ខេប ១ ប្រយោគពីចំណុចដែលបានផ្ទៀងផ្ទាត់កែតម្រូវ។
`.trim();

  let lastError = 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីន AI បានទេ';

  for (const candidate of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model: candidate.name,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: VERIFIED_ITEM_SCHEMA,
          ...(candidate.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
            : {}),
        },
      });

      const rawText = response.text;
      if (!rawText) {
        lastError = `Model ${candidate.name} returned empty output`;
        continue;
      }

      const parsed = deepSanitize(parseJsonWithLatexRepair(rawText));
      if (!parsed || !Array.isArray(parsed.solutionSteps) || parsed.solutionSteps.length === 0) {
        lastError = `Model ${candidate.name} returned incomplete solution`;
        continue;
      }

      const verifiedSubItems =
        item.subItems && item.subItems.length > 0
          ? item.subItems.map((origSub, idx) => {
              const matched = Array.isArray(parsed.subItems)
                ? parsed.subItems.find(
                    (s: any) =>
                      String(s?.subLabel || '').trim() === origSub.subLabel.trim()
                  ) || parsed.subItems[idx]
                : undefined;
              return {
                ...origSub,
                solutionSteps:
                  matched && Array.isArray(matched.solutionSteps) && matched.solutionSteps.length > 0
                    ? matched.solutionSteps.map(String)
                    : origSub.solutionSteps,
                finalAnswer: matched?.finalAnswer
                  ? String(matched.finalAnswer)
                  : origSub.finalAnswer,
              };
            })
          : item.subItems;

      const verifiedMistakes = normalizeStudentMistakeSolutions(parsed.studentMistakeSolutions);

      return NextResponse.json({
        success: true,
        modelUsed: candidate.name,
        verified: {
          solutionSteps: parsed.solutionSteps.map(String),
          subItems: verifiedSubItems,
          finalAnswer: String(parsed.finalAnswer || item.finalAnswer),
          studentMistakeSolutions:
            verifiedMistakes && verifiedMistakes.length > 0
              ? verifiedMistakes
              : item.studentMistakeSolutions,
          correctionSummary: parsed.correctionSummary ? String(parsed.correctionSummary) : '',
        },
      });
    } catch (err: any) {
      lastError = err?.message || String(err);
      console.warn(`[verify-exam-item] Model ${candidate.name} failed:`, lastError);
    }
  }

  return NextResponse.json(
    {
      success: false,
      error: `មិនអាចផ្ទៀងផ្ទាត់ចម្លើយបានទេ សូមសាកល្បងម្តងទៀត (${lastError.slice(0, 120)})`,
    },
    { status: 503 }
  );
}

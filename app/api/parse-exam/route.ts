import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import JSZip from 'jszip';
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
} from '@/types/exam';
import { normalizeStudentMistakeSolutions, resolveMcqOptions } from '@/lib/exam-mcq-helper';
import { repairBrokenMultilineMath } from '@/lib/exam-math-verifier';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const CANDIDATE_MODELS: Array<{ name: string; thinkingLevel?: ThinkingLevel }> = [
  { name: 'gemini-3.1-flash-lite' },
  { name: 'gemini-3.5-flash-lite' },
  { name: 'gemini-3.8-flash' },
];

const MAX_TOTAL_BYTES = 20 * 1024 * 1024; // 20 MB total upload limit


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

/**
 * Safely parses JSON returned by Gemini, repairing common unescaped LaTeX
 * backslashes (e.g. \sqrt, \times, \frac, \cdot) if strict JSON.parse throws.
 */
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
    // Repair invalid JSON escape sequences commonly produced by math LaTeX commands
    const repaired = text.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
    return JSON.parse(repaired);
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractXmlTextPreserveStructure(xml: string): string {
  // Preserve table cell boundaries and paragraph breaks
  const withCellSep = xml.replace(/<\/w:tc>\s*<w:tc[^>]*>/gi, '<w:t> | </w:t>');
  const paragraphs = withCellSep.split(/<\/w:p>/i);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const tokens: string[] = [];
    const regex =
      /<(?:w:t|m:t)(?:\s[^>]*)?>([\s\S]*?)<\/(?:w:t|m:t)>|<w:tab\s*\/>|<w:br(?:\s[^>]*)?\/>/gi;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(para)) !== null) {
      if (match[0].toLowerCase().startsWith('<w:tab')) {
        tokens.push('  ');
      } else if (match[0].toLowerCase().startsWith('<w:br')) {
        tokens.push('\n');
      } else if (match[1] !== undefined) {
        tokens.push(decodeXmlEntities(match[1]));
      }
    }
    const line = tokens.join('').trim();
    if (line) lines.push(line);
  }

  return lines.join('\n');
}

/**
 * Extracts readable text (headers, body, tables, OMML Word math <m:t>, footers)
 * plus embedded raster images (e.g. MathType equation PNG/JPG, diagrams) from a .docx buffer.
 */
async function extractDocxContent(buffer: Buffer): Promise<{
  text: string;
  embeddedImages: { mimeType: string; data: string; name: string }[];
}> {
  const zip = await JSZip.loadAsync(buffer);
  const textParts: string[] = [];

  // 1. Headers (often contain school name, exam title, total score, duration)
  const headerNames = Object.keys(zip.files)
    .filter((name) => /^word\/header\d*\.xml$/i.test(name))
    .sort();
  for (const hName of headerNames) {
    const f = zip.file(hName);
    if (!f) continue;
    const hText = extractXmlTextPreserveStructure(await f.async('string'));
    if (hText.trim()) textParts.push(`[ក្បាលទំព័រ]\n${hText}`);
  }

  // 2. Main document body (all paragraphs, tables, textboxes, OMML equations)
  const docFile = zip.file('word/document.xml');
  if (docFile) {
    const bodyText = extractXmlTextPreserveStructure(await docFile.async('string'));
    if (bodyText.trim()) textParts.push(bodyText);
  }

  // 3. Footers
  const footerNames = Object.keys(zip.files)
    .filter((name) => /^word\/footer\d*\.xml$/i.test(name))
    .sort();
  for (const fName of footerNames) {
    const f = zip.file(fName);
    if (!f) continue;
    const fText = extractXmlTextPreserveStructure(await f.async('string'));
    if (fText.trim()) textParts.push(`[ជើងទំព័រ]\n${fText}`);
  }

  const extractedText = textParts.join('\n\n');

  // 4. Embedded raster images (up to 16 images / 12 MB total so multi-page equations/diagrams are not cut off)
  const embeddedImages: { mimeType: string; data: string; name: string }[] = [];
  const mediaEntries = Object.keys(zip.files)
    .filter((name) => /^word\/media\/.+\.(png|jpe?g|webp)$/i.test(name))
    .sort()
    .slice(0, 16);

  let totalImgBytes = 0;
  for (const name of mediaEntries) {
    const entry = zip.file(name);
    if (!entry) continue;
    const imgBuf = await entry.async('nodebuffer');
    if (imgBuf.length > 4 * 1024 * 1024 || totalImgBytes + imgBuf.length > 12 * 1024 * 1024) continue;
    totalImgBytes += imgBuf.length;
    const ext = name.split('.').pop()?.toLowerCase() || 'png';
    const mimeType =
      ext === 'jpg' || ext === 'jpeg'
        ? 'image/jpeg'
        : ext === 'webp'
        ? 'image/webp'
        : 'image/png';
    embeddedImages.push({
      mimeType,
      data: imgBuf.toString('base64'),
      name,
    });
  }

  return { text: extractedText, embeddedImages };
}

const PARSED_EXAM_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedTitle: { type: Type.STRING },
    detectedGrade: { type: Type.STRING },
    detectedSubject: { type: Type.STRING },
    detectedTrack: { type: Type.STRING },
    detectedSchoolName: { type: Type.STRING },
    detectedSessionDate: { type: Type.STRING },
    detectedTotalScore: { type: Type.NUMBER },
    detectedDurationMinutes: { type: Type.INTEGER },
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

function normalizeGrade(raw?: string, fallback?: string): string {
  const s = (raw || '').trim();
  const validGrades = ['ថ្នាក់ទី៧', 'ថ្នាក់ទី៨', 'ថ្នាក់ទី៩', 'ថ្នាក់ទី១០', 'ថ្នាក់ទី១១', 'ថ្នាក់ទី១២'];
  for (const g of validGrades) {
    if (s.includes(g)) return g;
  }
  if (/12|១២/.test(s)) return 'ថ្នាក់ទី១២';
  if (/11|១១/.test(s)) return 'ថ្នាក់ទី១១';
  if (/10|១០/.test(s)) return 'ថ្នាក់ទី១០';
  if (/9|៩/.test(s)) return 'ថ្នាក់ទី៩';
  if (/8|៨/.test(s)) return 'ថ្នាក់ទី៨';
  if (/7|៧/.test(s)) return 'ថ្នាក់ទី៧';
  return fallback || 'ថ្នាក់ទី១២';
}

function normalizeTrack(raw?: string, fallback?: ExamTrack): ExamTrack {
  const s = (raw || '').trim();
  if (s.includes('សង្គម')) return 'វិទ្យាសាស្ត្រសង្គម';
  if (s.includes('វិទ្យាសាស្ត្រ')) return 'វិទ្យាសាស្ត្រ';
  if (s.includes('ទូទៅ')) return 'ទូទៅ';
  return fallback || 'វិទ្យាសាស្ត្រ';
}

function normalizeParsedItems(
  rawItems: any[],
  subjectCode: string,
  gradeNum: string
): ExamQuestionItem[] {
  return rawItems.map((it, idx) => {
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

    const rawPoints = Number(it.points) > 0 ? Math.round(Number(it.points) * 10) / 10 : isMcq ? 5 : 15;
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
            {
              scoreValue: rawPoints,
              label: `ពិន្ទុពេញ (${rawPoints})`,
              criteria: 'ឆ្លើយ និងបង្ហាញដំណោះស្រាយបានត្រឹមត្រូវពេញលេញគ្រប់ជំហាន។',
            },
            {
              scoreValue: Math.max(1, Math.floor(rawPoints / 2)),
              label: `ពិន្ទុមធ្យម (${Math.max(1, Math.floor(rawPoints / 2))})`,
              criteria: 'សរសេររូបមន្ត ឬវិធីសាស្ត្រត្រឹមត្រូវ ប៉ុន្តែគណនាខុសចំណុចចុងក្រោយ។',
            },
            {
              scoreValue: 0,
              label: 'ពិន្ទុ ០',
              criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។',
            },
          ];

    const builtItem: ExamQuestionItem = {
      id: `upload-q-${Date.now()}-${idx + 1}`,
      code: String(it.code || `${subjectCode}${gradeNum}-1-${idx + 1}`),
      orderLabel: String(it.orderLabel || `${idx + 1}.`),
      sectionGroup: String(
        it.sectionGroup || (isMcq ? 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស' : 'ផ្នែកទី២៖ សំណួរសរសេរ')
      ),
      domain: String(it.domain || 'ខ្លឹមសារគោល'),
      chapterLesson: String(it.chapterLesson || `ជ.១ ម.${idx + 1}`),
      learningOutcome: String(
        it.learningOutcome || 'អនុវត្តចំណេះដឹង និងដោះស្រាយលំហាត់តាមកម្មវិធីសិក្សា'
      ),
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
              points: Number(s?.points) > 0 ? Math.round(Number(s.points) * 10) / 10 : 5,
              solutionSteps: Array.isArray(s?.solutionSteps) ? s.solutionSteps.map(String) : [],
              finalAnswer: s?.finalAnswer ? String(s.finalAnswer) : undefined,
            }))
          : undefined,
      mcqOptions: mcqOptions && mcqOptions.length > 0 ? mcqOptions : undefined,
      studentMistakeSolutions: normalizeStudentMistakeSolutions(it.studentMistakeSolutions),
      solutionSteps:
        Array.isArray(it.solutionSteps) && it.solutionSteps.length > 0
          ? it.solutionSteps.map(String)
          : ['បង្ហាញដំណោះស្រាយលម្អិតតាមជំហាន។'],
      alternativeSolutionSteps:
        Array.isArray(it.alternativeSolutionSteps) && it.alternativeSolutionSteps.length > 0
          ? it.alternativeSolutionSteps.map(String)
          : undefined,
      finalAnswer: String(it.finalAnswer || 'ដូចនេះ ទទួលបានចម្លើយត្រឹមត្រូវ ។'),
      questionPurpose: String(
        it.questionPurpose || 'វាស់ស្ទង់ការយល់ដឹង និងការអនុវត្តចំណេះដឹងរបស់សិស្ស។'
      ),
      rubricTiers,
      isPisa:
        Boolean(it.isPisa) ||
        String(it.code || '').toUpperCase().includes('PISA') ||
        String(it.sectionGroup || '').toUpperCase().includes('PISA'),
      pisaContext: it.pisaContext ? String(it.pisaContext) : undefined,
      pisaCompetency: it.pisaCompetency ? String(it.pisaCompetency) : undefined,
      pisaLevel: it.pisaLevel ? String(it.pisaLevel) : undefined,
    };

    if (builtItem.mcqOptions && builtItem.mcqOptions.length > 0) {
      builtItem.mcqOptions = resolveMcqOptions(builtItem);
    }

    return builtItem;
  });
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'មិនទាន់មាន GEMINI_API_KEY នៅលើ Server ទេ' },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: 'ទម្រង់ទិន្នន័យ Upload មិនត្រឹមត្រូវ' },
      { status: 400 }
    );
  }

  const uploadedFiles = formData
    .getAll('files')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const pastedText = String(formData.get('pastedText') || '').trim();

  if (uploadedFiles.length === 0 && !pastedText) {
    return NextResponse.json(
      { success: false, error: 'សូមជ្រើសរើសឯកសារវិញ្ញាសា ឬបិទភ្ជាប់អត្ថបទវិញ្ញាសាជាមុនសិន' },
      { status: 400 }
    );
  }

  const totalBytes = uploadedFiles.reduce((acc, f) => acc + f.size, 0);
  if (totalBytes > MAX_TOTAL_BYTES) {
    return NextResponse.json(
      { success: false, error: 'ទំហំឯកសារសរុបធំពេក (កំណត់ត្រឹម 20 MB)' },
      { status: 400 }
    );
  }

  const fallbackGrade = String(formData.get('grade') || 'ថ្នាក់ទី១២');
  const fallbackTrack = (String(formData.get('track') || 'វិទ្យាសាស្ត្រ') as ExamTrack) || 'វិទ្យាសាស្ត្រ';
  const fallbackSubject = String(formData.get('subject') || 'គណិតវិទ្យា');
  const examType = (String(formData.get('examType') || 'monthly') as ExamType) || 'monthly';
  const monthLabel = String(
    formData.get('monthLabel') || (examType === 'monthly' ? 'វិច្ឆិកា' : EXAM_TYPE_LABELS[examType])
  );
  const academicYear = String(formData.get('academicYear') || '២០២៥-២០២៦');
  const fallbackSessionDate = String(formData.get('examSessionDate') || 'ថ្ងៃទី ... ខែ ... ឆ្នាំ២០២៦');
  const fallbackSchoolName = String(formData.get('schoolName') || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់');
  const authorName = String(formData.get('authorName') || 'សៀក ម៉ៅ');
  const authorPhone = String(formData.get('authorPhone') || '096 86 24 009');
  const fallbackTotalScore = Math.max(10, Math.min(200, Number(formData.get('totalScore')) || 75));
  const fallbackDuration = Math.max(30, Math.min(240, Number(formData.get('durationMinutes')) || 90));
  const autoDetectMeta = String(formData.get('autoDetectMeta') ?? 'true') !== 'false';
  const extraInstructions = String(formData.get('extraInstructions') || '').trim();

  const responseMode = (
    req.nextUrl.searchParams.get('mode') ||
    String(formData.get('responseMode') || 'stream')
  ).toLowerCase();
  const isJsonMode = responseMode === 'json';

  let originalNames: string[] = [];
  const rawOriginalNames = formData.get('originalNames');
  if (typeof rawOriginalNames === 'string' && rawOriginalNames.trim()) {
    try {
      const parsedNames = JSON.parse(rawOriginalNames);
      if (Array.isArray(parsedNames)) {
        originalNames = parsedNames.map((n) => String(n || '').trim());
      }
    } catch {
      originalNames = [];
    }
  }

  // Build multimodal parts for Gemini
  const contentParts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];
  const extractedTexts: string[] = [];
  const fileNames: string[] = [];

  const filesToProcess = uploadedFiles.slice(0, 10);
  for (let idx = 0; idx < filesToProcess.length; idx++) {
    const file = filesToProcess[idx];
    const displayName = originalNames[idx] || file.name || `exam_file_${idx + 1}`;
    fileNames.push(displayName);
    const extSource = displayName.includes('.') ? displayName : file.name;
    const ext = extSource.split('.').pop()?.toLowerCase() || '';
    const mime = (file.type || '').toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (
      mime === 'application/pdf' ||
      ext === 'pdf' ||
      mime.startsWith('image/') ||
      ['png', 'jpg', 'jpeg', 'webp'].includes(ext)
    ) {
      const normalizedMime =
        ext === 'pdf' || mime === 'application/pdf'
          ? 'application/pdf'
          : ext === 'jpg' || ext === 'jpeg' || mime === 'image/jpeg'
          ? 'image/jpeg'
          : ext === 'webp' || mime === 'image/webp'
          ? 'image/webp'
          : 'image/png';
      contentParts.push({
        inlineData: {
          mimeType: normalizedMime,
          data: buffer.toString('base64'),
        },
      });
    } else if (
      ext === 'docx' ||
      mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      try {
        const { text, embeddedImages } = await extractDocxContent(buffer);
        if (text.trim()) {
          extractedTexts.push(`--- ខ្លឹមសារពីឯកសារ Word (${displayName}) ---\n${text}`);
        }
        for (const img of embeddedImages) {
          contentParts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.data,
            },
          });
        }
      } catch (err) {
        console.warn('[parse-exam] Failed to unzip .docx:', err);
        return NextResponse.json(
          {
            success: false,
            error: `មិនអាចអានឯកសារ Word «${displayName}» បានទេ សូមពិនិត្យថាជាឯកសារ .docx ត្រឹមត្រូវ ឬរក្សាទុកជា PDF`,
          },
          { status: 400 }
        );
      }
    } else if (ext === 'doc') {
      return NextResponse.json(
        {
          success: false,
          error:
            'ឯកសារ .doc ចាស់មិនទាន់គាំទ្រផ្ទាល់ទេ សូម Save As ជា .docx ឬ .pdf ឬថតរូបវិញ្ញាសាដើម្បី Upload ។',
        },
        { status: 400 }
      );
    } else if (['txt', 'md', 'csv'].includes(ext) || mime.startsWith('text/')) {
      const txt = buffer.toString('utf-8').trim();
      if (txt) {
        extractedTexts.push(`--- ខ្លឹមសារពីឯកសារអត្ថបទ (${displayName}) ---\n${txt}`);
      }
    } else {
      return NextResponse.json(
        {
          success: false,
          error: `ប្រភេទឯកសារ «${displayName}» មិនទាន់គាំទ្រទេ (គាំទ្រ PDF, Word .docx, រូបភាព PNG/JPG/WEBP, និង .txt)`,
        },
        { status: 400 }
      );
    }
  }

  if (pastedText) {
    extractedTexts.push(`--- អត្ថបទវិញ្ញាសាដែលគ្រូបិទភ្ជាប់ ---\n${pastedText}`);
  }

  if (contentParts.length === 0 && extractedTexts.length === 0) {
    return NextResponse.json(
      { success: false, error: 'មិនឃើញខ្លឹមសារសំណួរនៅក្នុងឯកសារដែលបាន Upload ទេ' },
      { status: 400 }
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
អ្នកគឺជាអ្នកជំនាញវិភាគវិញ្ញាសា និងរៀបចំឯកសារប្រឡងផ្លូវការក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS / NGS) នៃព្រះរាជាណាចក្រកម្ពុជា។
គ្រូបង្រៀនបាន Upload វិញ្ញាសាប្រឡងដែលមានស្រាប់ (ជា PDF, រូបភាព, Word .docx ឬអត្ថបទ) ហើយត្រូវការឱ្យអ្នកវិភាគវិញ្ញាសានោះ ដើម្បីបង្កើត **ឈុតឯកសារប្រឡងពេញលេញទាំង ៤ ដោយស្វ័យប្រវត្តិ** ក្នុង JSON តែមួយដែលស៊ីសង្វាក់គ្នា ១០០%៖

១. **វិញ្ញាសាប្រឡង (Exam Paper) — គោលការណ៍អានគ្រប់ជ្រុងជ្រោយ និងក្បោះក្បាយ (EXHAUSTIVE SCAN)**:
   - **សំខាន់បំផុត ៖ ហាមរំលងសំណួរ ឬលំហាត់ណាមួយជាដាច់ខាត!** ត្រូវអានពិនិត្យ **គ្រប់ទំព័រទាំងអស់ ពីទំព័រទី១ រហូតដល់ទំព័រចុងក្រោយ ពីលើដល់ក្រោម ទាំងជួរឆ្វេង និងជួរស្តាំ (បើមាន ២ ជួរឈរ) ទាំងក្នុងតារាង និងប្រអប់អត្ថបទ** ។
   - ស្រង់លំហាត់ **ទាំងអស់** តាមលំដាប់លេខរៀងដើម (ឧ. I., II., III., IV., V., VI., VII. ឬ ១., ២., ៣., ៤., ៥., ៦., ៧., ៨.) និងគ្រប់សំណួររងទាំងអស់ (ក., ខ., គ., ឃ., A, B, C, D, ១., ២., ៣.) ឱ្យបានពេញលេញ ១០០% ។
   - **ត្រួតពិនិត្យមុនបញ្ចប់ JSON ៖** បូកផលបូក "points" នៃសំណួរទាំងអស់ដែលអ្នកបានស្រង់ ត្រូវតែស្មើ ឬជិតស្មើនឹងពិន្ទុសរុបនៅលើក្បាលវិញ្ញាសា (ឧ. ៥០, ៧៥, ១០០, ១២៥ ពិន្ទុ) ។ ប្រសិនបើវិញ្ញាសាមានរយៈពេល ៩០–១៥០ នាទី ឬ ៧៥–១២៥ ពិន្ទុ ជាធម្មតាមាន ៥ ដល់ ១០ លំហាត់ — បើអ្នកទើបស្រង់បានតែ ២ ឬ ៣ លំហាត់ មានន័យថាអ្នកបានរំលងទំព័រ ឬលំហាត់ហើយ ត្រូវត្រឡប់ទៅអានឯកសារឡើងវិញឱ្យអស់ ១០០%!
   - កុំបង្កើតសំណួរថ្មីក្រៅពីវិញ្ញាសាដើម និងកុំរំលងសំណួរណាមួយនៅក្នុងឯកសារឡើយ។
   - បម្លែងរាល់រូបមន្តគណិតវិទ្យា រូបវិទ្យា គីមីវិទ្យា ប្រភាគ ឬសការ៉េ ស្វ័យគុណ លីមីត ដេរីវេ អាំងតេក្រាល វ៉ិចទ័រ សមីការគីមី ទៅជា LaTeX ស្អាតក្នុង '$...$' (ចងចាំ៖ ក្នុង JSON string ត្រូវសរសេរ backslash ពីរដង ឧ. "\\\\frac{a}{b}", "\\\\sqrt{x}")។
   - សម្រាប់សំណួរបំពេញចន្លោះ (ដូចជា ចូរបំពេញចន្លោះ) ត្រូវប្រើសញ្ញាចុចជាប់គ្នាផ្ទាល់ (ឧ. "...............") តាមប្រធានដើម ហាមសរសេរ "\\dots" ឬ "\\dotfill" ក្នុងអត្ថបទខ្មែរឡើយ។
   - ប្រសិនបើវិញ្ញាសាដើមមានដាក់ពិន្ទុសម្រាប់សំណួរនីមួយៗ ត្រូវរក្សាពិន្ទុដើមនោះឱ្យត្រឹមត្រូវ។ ប្រសិនបើវិញ្ញាសាដើមមិនបានបញ្ជាក់ពិន្ទុទេ សូមបែងចែកពិន្ទុសមស្របឱ្យផលបូកស្មើនឹងពិន្ទុសរុបលើក្បាលវិញ្ញាសា (ឬ ${fallbackTotalScore} ពិន្ទុ)។

២. **អត្រាកំណែ និងចម្លើយលម្អិត (Answer Key) — គោលការណ៍សុក្រឹតភាពគណិតវិទ្យា ១០០% (STRICT MATH VERIFICATION)**:
   - ដោះស្រាយគ្រប់សំណួរ និងគ្រប់សំណួររង (subItems) ទាំងអស់ឱ្យត្រឹមត្រូវ ១០០% ដោយផ្ទៀងផ្ទាត់រាល់ជំហានគណនាដោយប្រុងប្រយ័ត្នបំផុត៖
     * **សមីការ / វិសមីការដឺក្រេទី២ ($ax^2+bx+c=0$ ឬ $\\ge 0$)**៖ ត្រូវគណនាឌីស្គ្រីមីណង់ $\\Delta = b^2 - 4ac$ ជាមុនជានិច្ច! **ហាមដាក់ជាផលគុណកត្តា $(n+p)(n+q)$ ដោយស្មានជាដាច់ខាត** លុះត្រាតែអ្នកបានពន្លាតផ្ទៀងផ្ទាត់ថា $p+q = b$ និង $pq = c$ ពិតប្រាកដ ១០០% ។ បើ $\\Delta$ មិនមែនជាការ៉េប្រាកដ (ឧ. $\\Delta = 1609$) ត្រូវប្រើរូបមន្តឬស $n = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$ ហើយសម្រាប់លំហាត់ស្វ៊ីតរកចំនួនគត់អប្បបរមា ($S_n \\ge M$) ត្រូវផ្ទៀងផ្ទាត់តម្លៃជាក់ស្តែង $S_{n-1} < M$ និង $S_n \\ge M$ ឱ្យច្បាស់លាស់។
     * **ហាមដាច់ខាតដាក់ចុះបន្ទាត់ (newline '\\n') នៅខាងក្នុង '$...$'**! រាល់កន្សោមក្នុង '$...$' ត្រូវសរសេរលើបន្ទាត់តែមួយជានិច្ច និងត្រូវសរសេរសញ្ញាប្រៀបធៀប '=', '\\ge', '\\le', '<', '>' ឱ្យច្បាស់លាស់ ហាមលុបឬរំលងសញ្ញា '=' ឬ '\\ge' ឡើយ។
     * ផ្ទៀងផ្ទាត់ចម្លើយចុងក្រោយឡើងវិញដោយជំនួសចូលសមីការ/លក្ខខណ្ឌដើមគ្រប់សំណួរ (លីមីត ដេរីវេ អាំងតេក្រាល ស្វ៊ីត កោនិក ប្រូបាប៊ីលីតេ ផ្នែករូប/គីមី)។
   - ក្នុង "solutionSteps" ត្រូវបង្ហាញដំណោះស្រាយលម្អិតជាជំហានៗ ហើយដាក់ "(ពិន្ទុ ...)" នៅចុងជំហានសំខាន់ៗ ដើម្បីឱ្យផលបូកពិន្ទុគ្រប់ជំហានស្មើនឹងពិន្ទុនៃសំណួរនោះ។
   - សម្រាប់សំណួរមានចំណុចរង ឬលំហាត់ច្រើន (ដូចជា $A=..., B=..., C=..., D=...$ ឬ ក., ខ., គ., ឃ.)៖ **ហាមដាក់លំហាត់ទាំងអស់ចូលតែក្នុង "prompt" តែមួយជួរឡើយ!** ត្រូវបំបែកដាក់ចូល "subItems" ដោយបំពេញ "subLabel", "prompt", "points", "solutionSteps", និង "finalAnswer" ដាច់ដោយឡែកសម្រាប់លំហាត់រងនីមួយៗ ដើម្បីឱ្យប្រព័ន្ធញែកចេញជា **១ លំហាត់ = ១ ប័ណ្ណសំណួរ** បានច្បាស់លាស់។
   - **សំខាន់សម្រាប់សំណួរមានចំណុចរង (subItems ដូចជា A, B, C, D ឬ ក, ខ, គ, ឃ — ឧ. គណនាលីមីត ដេរីវេ អាំងតេក្រាល)**៖ ត្រូវធ្វើតាមគោលការណ៍ **«ធ្វើហើយមួយ ឆ្លើយមួយ»** ដោយត្រូវបំពេញ "finalAnswer" ផ្ទាល់ខ្លួនសម្រាប់ subItem នីមួយៗជានិច្ច (ឧ. "ដូចនេះ $A = -\\\\frac{1}{24}$ ។", "ដូចនេះ $B = \\\\frac{3}{2}$ ។") កុំទុកទទេ ។
   - ដាក់សន្និដ្ឋានចម្លើយចុងក្រោយច្បាស់លាស់ក្នុង "finalAnswer" (ឧ. "ដូចនេះ $x = 3$ ។")។

៣. **ប័ណ្ណសំណួរផ្លូវការ (Question Cards — ទាំងប័ណ្ណសំណួរសរសេរ និងពហុជ្រើសរើស)**:
   - **គោលការណ៍ ១ លំហាត់ = ១ ប័ណ្ណសំណួរ**៖ លំហាត់នីមួយៗ (ឬ subItem នីមួយៗ) ត្រូវមានដំណោះស្រាយត្រឹមត្រូវ ១ និងជម្រើសប្រហែល/គិតច្រឡំរបស់សិស្ស ៣ ផ្ទាល់ខ្លួន។
   - **សម្រាប់គ្រប់សំណួរទាំងអស់ (ទាំង format="essay" ប័ណ្ណសំណួរសរសេរ និង format="mcq")** ៖
     * ត្រូវបំពេញ "studentMistakeSolutions" ចំនួន **៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស** (មិនមែនជា QCM ទេ — គឺជារបៀបគណនាច្រឡំជាក់ស្តែងរបស់សិស្ស ៣ ផ្សេងគ្នា រួមជាមួយរបៀបដោះស្រាយត្រឹមត្រូវ ១ ក្នុង solutionSteps សរុបជា ៤ របៀប) ដោយរបៀបច្រឡំនីមួយៗត្រូវមាន៖
       - "wrongAnswer": ចម្លើយច្រឡំដែលសិស្សគណនាបាន (LaTeX ក្នុង $...$)
       - "wrongSteps": ជំហានគណនាច្រឡំជាក់ស្តែង ១–២ ជំហានដែលបង្ហាញពីរបៀបសិស្សគិតខុស
       - "misconception": មូលហេតុដែលសិស្សតែងច្រឡំ (ឧ. ច្រឡំសញ្ញា ភ្លេចចែកភាគបែង ប្រើរូបមន្តខុស ឬភ្លេចតួ)
   - សម្រាប់សំណួរ format="mcq": បំពេញ "mcqOptions" តែក្នុងករណីវិញ្ញាសាដើមពិតជាមានជម្រើស ក, ខ, គ, ឃ មកស្រាប់ប៉ុណ្ណោះ។
   - សម្រាប់សំណួរ format="essay": ត្រូវមាន "questionPurpose" (គោលបំណងនៃសំណួរ) និង "rubricTiers" (កម្រិតដាក់ពិន្ទុបន្តបន្ទាប់ពីពិន្ទុពេញ ពិន្ទុមធ្យម ពិន្ទុតិច រហូតដល់ ០) ព្រមទាំង "studentMistakeSolutions" ចំនួន ៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស។

៤. **តារាងកំណត់គម្រោងលម្អិតវិញ្ញាសា (11-column MoEYS Blueprint)**:
   - វិភាគ និងបំពេញគ្រប់ជួរឈរសម្រាប់សំណួរនីមួយៗ៖
     * domain (សមត្ថភាព / មុខវិជ្ជារង ឬមេរៀន)
     * chapterLesson (ជំពូក-មេរៀន សង្ខេប ឧ. "ជ.២ ម.១")
     * learningOutcome (លទ្ធផលសិក្សាដែលសំណួរវាស់ស្ទង់)
     * curriculumAlignment: "standard" ឬ "program"
     * format: "mcq" ឬ "essay"
     * cognitiveLevel: ប្រើតែពាក្យ "ចងចាំ", "យល់", "អនុវត្ត", "វិភាគ", "វាយតម្លៃ", "បង្កើត"
     * difficulty: ប្រើតែពាក្យ "ងាយ", "មធ្យម", "លំបាក"
     * durationMinutes: រយៈពេលសមស្របគិតជានាទីសម្រាប់សំណួរនីមួយៗ
     * points: ពិន្ទុនៃសំណួរនីមួយៗ
     * code: លេខកូដសំណួរស្តង់ដា (ឧ. M12N-1-1)
     * source: ប្រើតែពាក្យ "សៀវភៅសិក្សាគោល", "សៀវភៅគ្រូ", "អ្នកនិពន្ធ"
   - ប្រសិនបើមានសំណួរណាមួយជាលក្ខណៈតេស្ត PISA (ស្ថានភាពជីវិតពិត) សូមកំណត់ "isPisa": true និងបំពេញ "pisaContext", "pisaCompetency", "pisaLevel"។

៥. **ព័ត៌មានក្បាលវិញ្ញាសា**:
   - ស្រង់ចេញពីក្បាលវិញ្ញាសាដែលបាន Upload (ប្រសិនបើមានសរសេរ)៖ detectedTitle, detectedGrade, detectedSubject, detectedTrack, detectedSchoolName, detectedSessionDate, detectedTotalScore, detectedDurationMinutes, instructions ។
   - សរសេរជាភាសាខ្មែរត្រឹមត្រូវតាមអក្ខរាវិរុទ្ធផ្លូវការ MoEYS ។
`;

  const promptText = `
សូមអាន និងវិភាគវិញ្ញាសាដែលគ្រូបាន Upload នេះ (${fileNames.length > 0 ? fileNames.join(', ') : 'អត្ថបទបិទភ្ជាប់'}) រួចបង្កើត JSON ឈុតឯកសារទាំង ៤ (វិញ្ញាសា + អត្រាកំណែ/ចម្លើយលម្អិត + ប័ណ្ណសំណួរ + តារាងគម្រោងលម្អិត) ឱ្យពេញលេញ។

ព័ត៌មានយោងពីការកំណត់បច្ចុប្បន្នរបស់គ្រូ (ប្រើជាតម្លៃដើមប្រសិនបើឯកសារ Upload មិនបានបញ្ជាក់)៖
- កម្រិតថ្នាក់៖ ${fallbackGrade} (${fallbackTrack})
- មុខវិជ្ជា៖ ${fallbackSubject}
- សាលារៀន៖ ${fallbackSchoolName}
- ពិន្ទុសរុបយោង៖ ${fallbackTotalScore} ពិន្ទុ
- រយៈពេលយោង៖ ${fallbackDuration} នាទី
${extraInstructions ? `- ការណែនាំបន្ថែមពីគ្រូ៖ ${extraInstructions}` : ''}

${extractedTexts.length > 0 ? extractedTexts.join('\n\n') : ''}
`.trim();

  contentParts.push({ text: promptText });

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`timeout:${label}:${ms}ms`)), ms);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  };

  const isRetryableError = (msg: string): boolean => {
    const lower = msg.toLowerCase();
    return (
      lower.includes('503') ||
      lower.includes('unavailable') ||
      lower.includes('high demand') ||
      lower.includes('overloaded') ||
      lower.includes('429') ||
      lower.includes('resource_exhausted') ||
      lower.includes('500') ||
      lower.includes('502') ||
      lower.includes('504') ||
      lower.includes('deadline') ||
      lower.includes('timeout') ||
      lower.includes('fetch failed') ||
      lower.includes('econnreset')
    );
  };

  const formatFriendlyError = (msg: string): string => {
    const lower = msg.toLowerCase();
    if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
      return 'ម៉ាស៊ីន AI កំពុងមានអ្នកប្រើប្រាស់ច្រើនបណ្តោះអាសន្ន (503 High Demand) — សូមរង់ចាំ ១០–២០ វិនាទី រួចចុច «វិភាគវិញ្ញាសា» ម្តងទៀត ។';
    }
    if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
      return 'ដែនកំណត់ការប្រើប្រាស់ AI បណ្តោះអាសន្នត្រូវបានពេញ (429) — សូមរង់ចាំបន្តិច រួចសាកល្បងម្តងទៀត ឬពិនិត្យ API key ក្នុង Settings > Secrets ។';
    }
    if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
      return 'មានបញ្ហាជាមួយ GEMINI_API_KEY — សូមពិនិត្យឡើងវិញនៅក្នុង Settings > Secrets ។';
    }
    if (lower.includes('timeout')) {
      return 'ម៉ាស៊ីន AI ចំណាយពេលឆ្លើយតបយូរពេក — សូមសាកល្បងម្តងទៀត ឬបំបែកឯកសារ PDF/រូបភាពឱ្យតូចជាងមុន ។';
    }
    return `មិនអាចវិភាគឯកសារវិញ្ញាសាបានទេ សូមសាកល្បងម្តងទៀត (${msg.slice(0, 140)})`;
  };

  type ParseRunResult =
    | {
        ok: true;
        modelUsed: string;
        examPackage: ExamPackage;
        detectedSummary: {
          questionCount: number;
          mcqCount: number;
          essayCount: number;
          totalScore: number;
          durationMinutes: number;
          detectedSubject: string;
          detectedGrade: string;
        };
      }
    | {
        ok: false;
        error: string;
      };

  const runExamParse = async (
    startedAt: number,
    onProgress?: (message: string, elapsedSec: number) => void,
    isAborted?: () => boolean
  ): Promise<ParseRunResult> => {
    let lastError = 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីន AI បានទេ';
    const MAX_RETRY_ROUNDS = 2;
    const BACKOFF_MS = [1500, 3000];
    const PRIMARY_TIMEOUT_MS = 40000;
    const CONTINUATION_TIMEOUT_MS = 30000;

    for (let round = 0; round < MAX_RETRY_ROUNDS; round++) {
      if (isAborted?.()) {
        return { ok: false, error: 'ការភ្ជាប់ត្រូវបានបញ្ឈប់ដោយអ្នកប្រើប្រាស់' };
      }

      let sawRetryableThisRound = false;

      for (const candidate of CANDIDATE_MODELS) {
        if (isAborted?.()) {
          return { ok: false, error: 'ការភ្ជាប់ត្រូវបានបញ្ឈប់ដោយអ្នកប្រើប្រាស់' };
        }

        try {
          if (round > 0) {
            const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
            onProgress?.(
              `ម៉ាស៊ីន AI កំពុងមមាញឹក កំពុងព្យាយាមភ្ជាប់ឡើងវិញដោយស្វ័យប្រវត្តិ (ជុំទី ${round + 1}/${MAX_RETRY_ROUNDS})...`,
              elapsedSec
            );
          }

          const response = await withTimeout(
            ai.models.generateContent({
              model: candidate.name,
              contents: { parts: contentParts },
              config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: PARSED_EXAM_RESPONSE_SCHEMA,
                maxOutputTokens: 65536,
                ...(candidate.thinkingLevel
                  ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
                  : {}),
              },
            }),
            PRIMARY_TIMEOUT_MS,
            candidate.name
          );

          const rawText = response.text;
          if (!rawText) {
            lastError = `Model ${candidate.name} returned empty output`;
            sawRetryableThisRound = true;
            continue;
          }

          const parsed = deepSanitize(parseJsonWithLatexRepair(rawText));
          if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
            lastError = `Model ${candidate.name} returned no exam items`;
            continue;
          }

          // Bounded single continuation pass if clearly incomplete and time budget allows
          const detectedTotal = Number(parsed.detectedTotalScore) || 0;
          const detectedDur = Number(parsed.detectedDurationMinutes) || 0;
          for (let contPass = 0; contPass < 1; contPass++) {
            if (isAborted?.()) break;
            if (Date.now() - startedAt > 38000) break;

            const currentSumPts = parsed.items.reduce(
              (acc: number, it: any) => acc + (Number(it?.points) || 0),
              0
            );
            const finishReason = response.candidates?.[0]?.finishReason;
            const likelyIncomplete =
              (detectedTotal >= 30 && currentSumPts < detectedTotal * 0.85) ||
              (detectedDur >= 90 && parsed.items.length < 4 && (detectedTotal === 0 || currentSumPts < detectedTotal * 0.9)) ||
              finishReason === 'MAX_TOKENS';

            if (!likelyIncomplete) break;

            const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
            onProgress?.(
              `កំពុងអានផ្ទៀងផ្ទាត់ទំព័របន្តដើម្បីស្រង់សំណួរដែលនៅសល់ឱ្យអស់ (បច្ចុប្បន្នបាន ${parsed.items.length} សំណួរ / ${Math.round(currentSumPts)} ពិន្ទុ)...`,
              elapsedSec
            );

            const alreadyList = parsed.items
              .map(
                (it: any, i: number) =>
                  `${i + 1}. [${String(it?.orderLabel || '')}] (${Number(it?.points) || 0} ពិន្ទុ) ${String(
                    it?.prompt || ''
                  ).slice(0, 120)}`
              )
              .join('\n');

            const continuationPrompt = `
អ្នកទើបតែស្រង់បានសំណួរចំនួន ${parsed.items.length} សំណួរ (សរុប ${Math.round(
              currentSumPts
            )} ពិន្ទុ) ខណៈដែលវិញ្ញាសាដើមអាចមានពិន្ទុសរុប ${
              detectedTotal > 0 ? detectedTotal : fallbackTotalScore
            } ពិន្ទុ និងរយៈពេល ${detectedDur > 0 ? detectedDur : fallbackDuration} នាទី។

សំណួរដែលអ្នកបានស្រង់រួចហើយ៖
${alreadyList}

ភារកិច្ចបន្ត (សំខាន់បំផុត)៖
1. សូមត្រឡប់ទៅអានឯកសារវិញ្ញាសាដើម **គ្រប់ទំព័រទាំងអស់ ពីទំព័រទី១ ដល់ទំព័រចុងក្រោយ ទាំងជួរឆ្វេង និងជួរស្តាំ** ឱ្យបានល្អិតល្អន់ ។
2. ស្រង់ **តែសំណួរ និងលំហាត់ដែលនៅសល់ (មិនទាន់មានក្នុងបញ្ជីខាងលើ)** ឱ្យបានពេញលេញ ១០០% ព្រមទាំងដំណោះស្រាយលម្អិត (solutionSteps), អត្រាកំណែ (rubricTiers), និង ៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស (studentMistakeSolutions) ។
3. ហាមស្រង់សំណួរដែលមានក្នុងបញ្ជីខាងលើឡើងវិញ ។ ប្រសិនបើពិនិត្យច្បាស់ថាពិតជាអស់សំណួរហើយ សូមត្រឡប់ items: [] ។
`.trim();

            try {
              const contParts = [
                ...contentParts.slice(0, -1),
                { text: `${promptText}\n\n${continuationPrompt}` },
              ];
              const contRes = await withTimeout(
                ai.models.generateContent({
                  model: candidate.name,
                  contents: { parts: contParts },
                  config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: PARSED_EXAM_RESPONSE_SCHEMA,
                    maxOutputTokens: 65536,
                    ...(candidate.thinkingLevel
                      ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
                      : {}),
                  },
                }),
                CONTINUATION_TIMEOUT_MS,
                `${candidate.name}-continuation`
              );

              const contText = contRes.text;
              if (!contText) break;
              const contParsed = deepSanitize(parseJsonWithLatexRepair(contText));
              if (!contParsed || !Array.isArray(contParsed.items) || contParsed.items.length === 0) {
                break;
              }

              const existingKeys = new Set(
                parsed.items.map((it: any) =>
                  `${String(it?.orderLabel || '').trim().toLowerCase()}::${String(it?.prompt || '')
                    .replace(/\s+/g, '')
                    .slice(0, 45)
                    .toLowerCase()}`
                )
              );

              let addedCount = 0;
              for (const newItem of contParsed.items) {
                const key = `${String(newItem?.orderLabel || '').trim().toLowerCase()}::${String(
                  newItem?.prompt || ''
                )
                  .replace(/\s+/g, '')
                  .slice(0, 45)
                  .toLowerCase()}`;
                if (!existingKeys.has(key) && String(newItem?.prompt || '').trim().length > 0) {
                  existingKeys.add(key);
                  parsed.items.push(newItem);
                  addedCount++;
                }
              }
              if (addedCount === 0) break;
            } catch (contErr) {
              console.warn('[parse-exam] Continuation pass skipped due to error:', contErr);
              break;
            }
          }

          const finalGrade = autoDetectMeta
            ? normalizeGrade(parsed.detectedGrade, fallbackGrade)
            : fallbackGrade;
          const finalSubject =
            autoDetectMeta &&
            parsed.detectedSubject &&
            String(parsed.detectedSubject).trim().length > 1
              ? String(parsed.detectedSubject).trim()
              : fallbackSubject;
          const finalTrack = autoDetectMeta
            ? normalizeTrack(parsed.detectedTrack, fallbackTrack)
            : fallbackTrack;
          const finalSchoolName =
            autoDetectMeta &&
            parsed.detectedSchoolName &&
            String(parsed.detectedSchoolName).trim().length > 2
              ? String(parsed.detectedSchoolName).trim()
              : fallbackSchoolName;
          const finalSessionDate =
            autoDetectMeta &&
            parsed.detectedSessionDate &&
            String(parsed.detectedSessionDate).trim().length > 2
              ? String(parsed.detectedSessionDate).trim()
              : fallbackSessionDate;

          const subjectCode = finalSubject.includes('គណិត')
            ? 'M'
            : finalSubject.includes('រូប')
            ? 'P'
            : finalSubject.includes('គីមី')
            ? 'C'
            : finalSubject.includes('ជីវ')
            ? 'B'
            : finalSubject.includes('ខ្មែរ')
            ? 'K'
            : 'S';
          const trackCode =
            finalTrack === 'វិទ្យាសាស្ត្រសង្គម'
              ? 'S'
              : finalTrack === 'វិទ្យាសាស្ត្រ'
              ? 'N'
              : 'G';
          const khmerToAsciiMap: Record<string, string> = {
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
          const gradeNum =
            (finalGrade.replace(/[^0-9០-៩]/g, '') || '12')
              .split('')
              .map((ch) => khmerToAsciiMap[ch] ?? ch)
              .join('') + trackCode;

          const normalizedItems = normalizeParsedItems(parsed.items, subjectCode, gradeNum);

          const sumItemPoints =
            Math.round(normalizedItems.reduce((s, it) => s + it.points, 0) * 10) / 10;
          const sumItemDuration = normalizedItems.reduce(
            (s, it) => s + it.durationMinutes,
            0
          );

          const finalTotalScore = sumItemPoints > 0 ? sumItemPoints : fallbackTotalScore;
          let finalDuration =
            autoDetectMeta && Number(parsed.detectedDurationMinutes) >= 15
              ? Math.round(Number(parsed.detectedDurationMinutes))
              : sumItemDuration >= 15
              ? sumItemDuration
              : fallbackDuration;

          if (normalizedItems.length > 0 && sumItemDuration !== finalDuration) {
            const diff = finalDuration - sumItemDuration;
            const lastIdx = normalizedItems.length - 1;
            if (normalizedItems[lastIdx].durationMinutes + diff >= 5) {
              normalizedItems[lastIdx].durationMinutes += diff;
            } else {
              finalDuration = sumItemDuration;
            }
          }

          const defaultExamTitle =
            examType === 'monthly'
              ? `ប្រឡងប្រចាំខែ${monthLabel}`
              : EXAM_TYPE_LABELS[examType];
          const finalExamTitle =
            autoDetectMeta &&
            parsed.detectedTitle &&
            String(parsed.detectedTitle).trim().length > 2
              ? String(parsed.detectedTitle).trim()
              : defaultExamTitle;

          const trackSuffix = finalTrack !== 'ទូទៅ' ? ` ${finalTrack}` : '';
          const examPackage: ExamPackage = {
            id: `exam-upload-${Date.now()}`,
            title: `${finalExamTitle} — ${finalSubject} ${finalGrade}${trackSuffix} (Upload)`,
            createdAt: new Date().toISOString().split('T')[0],
            metadata: {
              schoolName: finalSchoolName,
              provinceOrDistrict: 'មន្ទីរអប់រំ យុវជន និងកីឡា',
              examType,
              examTitle: finalExamTitle,
              monthLabel,
              academicYear,
              examSessionDate: finalSessionDate,
              grade: finalGrade,
              track: finalTrack,
              subject: finalSubject,
              durationMinutes: finalDuration,
              totalScore: finalTotalScore,
              authorName,
              authorPhone,
              lunarDate:
                parsed.lunarDate ||
                'ថ្ងៃ.......... ........កើត/រោច ខែ.......... ឆ្នាំ.......... ពុទ្ធសករាជ ២៥៦៩',
              solarDate: 'ថ្ងៃទី..... ខែ.......... ឆ្នាំ២០២៦',
              locationName: finalSchoolName.includes('ស្គន់') ? 'ស្គន់' : '.............',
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

          return {
            ok: true,
            modelUsed: candidate.name,
            examPackage,
            detectedSummary: {
              questionCount: normalizedItems.length,
              mcqCount: normalizedItems.filter((i) => i.format === 'mcq').length,
              essayCount: normalizedItems.filter((i) => i.format === 'essay').length,
              totalScore: finalTotalScore,
              durationMinutes: finalDuration,
              detectedSubject: finalSubject,
              detectedGrade: finalGrade,
            },
          };
        } catch (err: any) {
          lastError = err?.message || String(err);
          console.warn(`[parse-exam] Round ${round + 1} model ${candidate.name} failed:`, lastError);
          if (isRetryableError(lastError)) {
            sawRetryableThisRound = true;
          }
        }
      }

      if (!sawRetryableThisRound || round === MAX_RETRY_ROUNDS - 1 || isAborted?.()) {
        break;
      }

      const delayMs = BACKOFF_MS[round] ?? 3000;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      onProgress?.(
        `ម៉ាស៊ីន AI កំពុងមមាញឹកបណ្តោះអាសន្ន កំពុងរង់ចាំ ${Math.round(delayMs / 1000)} វិនាទី ដើម្បីព្យាយាមម្តងទៀត...`,
        elapsedSec
      );
      await sleep(delayMs);
    }

    return {
      ok: false,
      error: formatFriendlyError(lastError),
    };
  };

  // Single-shot JSON fallback mode for proxies/browsers that terminate streaming NDJSON responses
  if (isJsonMode) {
    const result = await runExamParse(Date.now(), undefined, () => req.signal?.aborted);
    if (result.ok) {
      return NextResponse.json(
        {
          success: true,
          modelUsed: result.modelUsed,
          examPackage: result.examPackage,
          detectedSummary: result.detectedSummary,
        },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }
    return NextResponse.json(
      { success: false, error: result.error },
      {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  // Stream NDJSON with keep-alive progress heartbeats so Cloud Run / proxy NEVER times out
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const sendEvent = (payload: Record<string, unknown>) => {
        if (closed || req.signal?.aborted) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(payload) + '\n'));
        } catch {
          closed = true;
        }
      };

      const startedAt = Date.now();
      sendEvent({
        type: 'progress',
        elapsedSec: 0,
        message: 'កំពុងអានឯកសារវិញ្ញាសា និងបញ្ជូនទៅម៉ាស៊ីន AI...',
      });

      let currentStatusOverride: string | null = null;
      const heartbeat = setInterval(() => {
        if (closed || req.signal?.aborted) {
          clearInterval(heartbeat);
          return;
        }
        const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const stageMsg =
          currentStatusOverride ||
          (elapsedSec < 8
            ? 'AI កំពុងអានខ្លឹមសារសំណួរ និងរូបមន្តពីឯកសារវិញ្ញាសា...'
            : elapsedSec < 18
            ? 'AI កំពុងដោះស្រាយចម្លើយលម្អិត និងបង្កើតអត្រាកំណែតាមជំហាន...'
            : 'AI កំពុងបង្ហើយប័ណ្ណសំណួរ និងតារាងគម្រោងលម្អិត (Blueprint)...');
        sendEvent({
          type: 'progress',
          elapsedSec,
          message: stageMsg,
        });
      }, 2500);

      const onAbort = () => {
        closed = true;
        clearInterval(heartbeat);
      };
      req.signal?.addEventListener('abort', onAbort, { once: true });

      try {
        const result = await runExamParse(
          startedAt,
          (message, elapsedSec) => {
            currentStatusOverride = message;
            sendEvent({ type: 'progress', elapsedSec, message });
          },
          () => closed || req.signal?.aborted
        );

        currentStatusOverride = null;
        if (result.ok) {
          sendEvent({
            type: 'result',
            success: true,
            modelUsed: result.modelUsed,
            examPackage: result.examPackage,
            detectedSummary: result.detectedSummary,
          });
        } else {
          sendEvent({
            type: 'error',
            success: false,
            error: result.error,
          });
        }
      } finally {
        clearInterval(heartbeat);
        req.signal?.removeEventListener('abort', onAbort);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // already closed
          }
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}

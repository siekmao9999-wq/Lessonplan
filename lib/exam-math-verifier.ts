import { ExamPackage, ExamQuestionItem } from '@/types/exam';
import { LessonPlanData } from '@/types/lesson-plan';

/**
 * Strips accidental single quotes `'` wrapped by AI around `$...$` / `$$...$$`
 * or around standalone plain numbers/numeric expressions in Khmer prose,
 * without touching mathematical prime notation inside `$...$` (e.g. `$f'(x)$`)
 * or English apostrophes (e.g. `Teacher's`).
 */
export function cleanStrayMathQuotes(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';

  return raw
    // '$$...$$' -> $$...$$ and '$...$' -> $...$
    .replace(/'(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)'/g, '$1')
    // Leading stray single quote before $...$ (e.g. "នឹង '$3$ និង '$9$" -> "នឹង $3$ និង $9$")
    .replace(/(^|[\s៖(«,\-\u1780-\u17FF])'(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)(?=[\s.,;៖)»។,\u1780-\u17FF]|$)/g, '$1$2')
    // Trailing stray single quote right after $...$
    .replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)'(?=[\s.,;៖)»។,\u1780-\u17FF]|$)/g, '$1')
    // Single quotes wrapping plain numbers, comma lists of numbers, or simple numeric equations in Khmer prose
    // (e.g. "'123'" -> "123", "'27, 45, 111'" -> "27, 45, 111", "'1 + 2 + 3 = 6'" -> "1 + 2 + 3 = 6")
    .replace(
      /(^|[\s៖(«\u1780-\u17FF])'([+\-]?\d+(?:[.,]\d+)?(?:\s*(?:[,+=\-×÷*/<>≤≥]|\\times|\\div|\\pm)\s*[+\-]?\d+(?:[.,]\d+)?)*)'(?=[\s.,;៖)»។\u1780-\u17FF]|$)/g,
      '$1$2'
    );
}

/**
 * Unwraps standalone plain positive numbers or comma-separated number lists wrapped in `$...$`
 * (e.g. `$3$` -> `3`, `$9$` -> `9`, `$27, 45, 111$` -> `27, 45, 111`),
 * while preserving genuine formulas, negative/signed values, fractions, powers, and variables.
 */
export function stripPlainNumberDollars(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(
    /(?<!\$)\$\s*(\d+(?:[.,]\d+)?(?:\s*,\s*\d+(?:[.,]\d+)?)*)\s*\$(?!\$)/g,
    '$1'
  );
}

/**
 * Full sanitizer for lesson plan strings: repairs broken multiline math,
 * strips stray `'` around math/numbers, and removes redundant `$...$` around plain numbers.
 */
export function sanitizeLessonPlanText(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return stripPlainNumberDollars(cleanStrayMathQuotes(repairBrokenMultilineMath(raw)));
}

/**
 * Repairs control characters accidentally introduced when JSON unescapes
 * single-backslash LaTeX commands (\f -> \frac, \b -> \beta/\begin, \t -> \times/\text),
 * normalizes line breaks, and collapses broken multiline inline `$...$` expressions
 * where an operator (`=` or `\ge`) was dropped across newlines.
 */
export function repairBrokenMultilineMath(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';

  let text = cleanStrayMathQuotes(
    raw
      // Repair accidental JSON control-char unescapes before LaTeX letters
      .replace(/\u000c(?=[a-zA-Z])/g, '\\f')
      .replace(/\u0008(?=(?:eta|egin|inom|ar|ig|oxed)\b)/g, '\\b')
      .replace(/\t(?=(?:imes|ext|an|heta|frac|o\b|riangle|au)\b)/g, '\\t')
      .replace(/\\r\\n/g, '\n')
      .replace(/\r\n|\r|\u2028|\u2029/g, '\n')
      .replace(/\\n(?![a-zA-Z])/g, '\n')
  );

  if (!text.includes('$') || !text.includes('\n')) {
    return text;
  }

  // Match inline $...$ (not $$...$$) across newlines as long as it doesn't span across long Khmer prose sentences.
  // Allow \text{...} with Khmer inside a single formula, while still preventing two separate formulas separated by Khmer prose from merging.
  text = text.replace(/(?<!\$)\$(?!\$)([^$]+?)\$(?!\$)/g, (full, inner: string) => {
    if (!inner.includes('\n')) return full;

    const withoutTextCmd = inner.replace(/\\text\{[^}]*\}/g, '');
    if (/[\u1780-\u17FF]/.test(withoutTextCmd)) {
      return full;
    }

    const fixed = inner
      .replace(
        /([0-9a-zA-Z\)\]\}\|])[\t ]*\n+[\t ]*(?=(?:[0-9a-zA-Z\(\[\-\+]|\\(?:frac|dfrac|sqrt|sin|cos|tan|ln|log|lim|int|sum|vec|left|pi|Delta|infty)))/g,
        '$1 = '
      )
      .replace(/\s*\n+\s*/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    return `$${fixed}$`;
  });

  return text;
}

/**
 * Checks whether an exam text has broken multiline `$...$` delimiters,
 * unmatched inline `$` delimiters, or leaked raw `\Rightarrow` outside math mode.
 */
export function hasBrokenMathFormatting(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const normalized = raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\r\n|\r|\u2028|\u2029/g, '\n')
    .replace(/\\n(?![a-zA-Z])/g, '\n');

  if (/(?<!\$)\$(?!\$)[^$\n]+\n[^$]+\$(?!\$)/.test(normalized)) {
    return true;
  }

  // Count non-escaped, non-block dollar signs
  const withoutBlock = normalized.replace(/\$\$[\s\S]*?\$\$/g, '');
  const singleDollars = withoutBlock.match(/(?<!\\)\$/g) || [];
  if (singleDollars.length % 2 === 1) {
    return true;
  }

  return false;
}

/**
 * Detects hallucinated monic quadratic factorizations such as:
 *   n^2 + 13n - 360 = 0  followed by  (n + 25)(n - 14) = 0
 * where (25 + (-14)) = 11 !== 13 and 25 * (-14) = -350 !== -360.
 */
export function hasWrongQuadraticFactorization(text: string): boolean {
  if (!text) return false;
  const compact = text
    .replace(/\$+/g, ' ')
    .replace(/\s+/g, '');

  const quadRegex = /([a-zA-Z])\^2([+\-]\d+)\1([+\-]\d+)/g;
  let qMatch: RegExpExecArray | null;

  while ((qMatch = quadRegex.exec(compact)) !== null) {
    const v = qMatch[1];
    const b = Number(qMatch[2]);
    const c = Number(qMatch[3]);
    if (!Number.isFinite(b) || !Number.isFinite(c)) continue;

    // Look ahead up to 160 chars for a monic factorization (v + p)(v + q)
    const slice = compact.slice(qMatch.index, qMatch.index + 160);
    const factorRegex = new RegExp(`\\(${v}([+\\-]\\d+)\\)\\(${v}([+\\-]\\d+)\\)`);
    const fMatch = factorRegex.exec(slice);
    if (fMatch) {
      const p = Number(fMatch[1]);
      const q = Number(fMatch[2]);
      if (Number.isFinite(p) && Number.isFinite(q)) {
        if (p + q !== b || p * q !== c) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Returns true if an exam item contains broken LaTeX formatting or detectably invalid math
 * that should be re-derived via `/api/verify-exam-item`.
 */
export function needsMathVerification(item: ExamQuestionItem): boolean {
  const stringsToCheck: string[] = [
    ...(item.solutionSteps || []),
    item.finalAnswer || '',
    ...(item.subItems || []).flatMap((s) => [...(s.solutionSteps || []), s.finalAnswer || '']),
  ];

  if (stringsToCheck.some((s) => hasBrokenMathFormatting(s))) {
    return true;
  }

  const combinedMath = [
    item.prompt || '',
    ...(item.solutionSteps || []),
    item.finalAnswer || '',
    ...(item.subItems || []).flatMap((s) => [s.prompt || '', ...(s.solutionSteps || []), s.finalAnswer || '']),
  ].join('\n');

  if (hasWrongQuadraticFactorization(combinedMath)) {
    return true;
  }

  return false;
}

function deepRepairStrings<T>(val: T): T {
  if (typeof val === 'string') return repairBrokenMultilineMath(val) as unknown as T;
  if (Array.isArray(val)) return val.map((v) => deepRepairStrings(v)) as unknown as T;
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = deepRepairStrings(v);
    }
    return out as T;
  }
  return val;
}

/**
 * Repairs broken multiline `$...$` strings inside an ExamPackage loaded from storage
 * without altering any other structure or metadata.
 */
export function sanitizeExamPackageMath(pkg: ExamPackage): ExamPackage {
  return {
    ...pkg,
    items: pkg.items.map((item) => deepRepairStrings(item)),
  };
}

const SKIP_LESSON_KEYS = new Set([
  'id',
  'imageUrl',
  'schoolLogoUrl',
  'step3ImageUrl',
  'updatedAt',
  'fileUrl',
  'mimeType',
  'fileType',
]);

function deepSanitizeLessonStrings<T>(val: T, keyName?: string): T {
  if (keyName && SKIP_LESSON_KEYS.has(keyName)) return val;
  if (typeof val === 'string') {
    if (val.startsWith('data:image/') || val.startsWith('http://') || val.startsWith('https://')) {
      return val;
    }
    return sanitizeLessonPlanText(val) as unknown as T;
  }
  if (Array.isArray(val)) return val.map((v) => deepSanitizeLessonStrings(v)) as unknown as T;
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = deepSanitizeLessonStrings(v, k);
    }
    return out as T;
  }
  return val;
}

/**
 * Sanitizes a LessonPlanData object so stray quotes (`'$3$'`, `'123'`) and
 * redundant `$...$` around standalone plain numbers are cleaned across all sections
 * without altering embedded image URLs or metadata IDs.
 */
export function sanitizeLessonPlanData(plan: LessonPlanData): LessonPlanData {
  return deepSanitizeLessonStrings(plan);
}

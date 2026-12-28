import { ExamQuestionItem, McqOption, StudentMistakeSolution } from '@/types/exam';

export interface WorkedSolutionPath {
  index: number; // 1 (correct), 2, 3, 4 (3 student mistakes)
  isCorrect: boolean;
  title: string;
  answer: string;
  steps: string[];
  explanation: string;
}

const MCQ_LABELS: ('ក' | 'ខ' | 'គ' | 'ឃ')[] = ['ក', 'ខ', 'គ', 'ឃ'];

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFractionLatex(num: number, den: number): string {
  if (den === 0) return `$${num}$`;
  let n = Math.round(num);
  let d = Math.round(den);
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) return '$0$';
  const g = gcd(n, d);
  n /= g;
  d /= g;
  if (d === 1) return `$${n}$`;
  return n < 0 ? `$-\\frac{${Math.abs(n)}}{${d}}$` : `$\\frac{${n}}{${d}}$`;
}

function stripDollars(s: string): string {
  return s.replace(/^\$+|\$+$/g, '').trim();
}

function hasKhmerChars(s: string): boolean {
  return /[\u1780-\u17FF]/.test(s);
}

function hasBalancedDollars(s: string): boolean {
  const count = (s.match(/(?<!\\)\$/g) || []).length;
  return count % 2 === 0;
}

function isPureSingleMathExpr(s: string): boolean {
  const trimmed = s.trim();
  if (!trimmed || hasKhmerChars(trimmed)) return false;
  const inner = stripDollars(trimmed);
  return !inner.includes('$');
}

function formatMistakeStepResult(ans: string): string {
  if (isPureSingleMathExpr(ans)) {
    return `លទ្ធផលគណនាច្រឡំ $= ${stripDollars(ans)}$`;
  }
  return `លទ្ធផលគណនាច្រឡំ ៖ ${ans}`;
}

function formatReducedFractionInner(num: number, den: number): string {
  if (den === 0) return `${num}`;
  let n = Math.round(num);
  let d = Math.round(den);
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) return '0';
  const g = gcd(n, d);
  n /= g;
  d /= g;
  if (d === 1) return `${n}`;
  return n < 0 ? `-\\frac{${Math.abs(n)}}{${d}}` : `\\frac{${n}}{${d}}`;
}

function replaceLatexFractionInSpans(
  source: string,
  targetNum: string,
  targetDen: string,
  replacementInner: string
): string {
  const pat = new RegExp(`\\\\d?frac\\{\\s*${targetNum}\\s*\\}\\{\\s*${targetDen}\\s*\\}`, 'g');
  return source.replace(/\$([^$\n]+)\$/g, (_, mathBody: string) => {
    const updated = mathBody.replace(pat, replacementInner);
    return `$${updated}$`;
  });
}

function flipFirstSignInMathSpans(source: string): string | null {
  let changed = false;
  const result = source.replace(/\$([^$\n]+)\$/g, (full, mathBody: string) => {
    if (changed) return full;
    // Flip "= -..." -> "= ..." cleanly (never "= +...")
    if (/=\s*-\s*(?=\S)/.test(mathBody)) {
      changed = true;
      return `$${mathBody.replace(/=\s*-\s*/, '= ')}$`;
    }
    if (/=\s*\+\s*(?=\S)/.test(mathBody)) {
      changed = true;
      return `$${mathBody.replace(/=\s*\+\s*/, '= -')}$`;
    }
    if (mathBody.includes('+')) {
      changed = true;
      return `$${mathBody.replace('+', '-')}$`;
    }
    if (/^-/.test(mathBody.trim())) {
      changed = true;
      return `$${mathBody.trim().replace(/^-\s*/, '')}$`;
    }
    if (mathBody.includes('-')) {
      changed = true;
      return `$${mathBody.replace('-', '+')}$`;
    }
    return full;
  });
  return changed ? result : null;
}

function mutateFirstNumberInMathSpans(
  source: string,
  transform: (orig: number) => number | null
): string | null {
  let changed = false;
  const result = source.replace(/\$([^$\n]+)\$/g, (full, mathBody: string) => {
    if (changed) return full;
    const match = mathBody.match(/\d+/);
    if (!match) return full;
    const orig = Number(match[0]);
    const next = transform(orig);
    if (next === null || next === orig) return full;
    changed = true;
    return `$${mathBody.replace(/\d+/, String(next))}$`;
  });
  return changed ? result : null;
}

function normalizeTextKey(s: string): string {
  return s
    .replace(/\$/g, '')
    .replace(/\\dfrac/g, '\\frac')
    .replace(/\s+/g, '')
    .replace(/។$/, '')
    .trim()
    .toLowerCase();
}

/**
 * Extracts a concise core answer expression from a verbose finalAnswer string,
 * e.g. "តម្លៃពិតគឺ $\frac{5}{2}$ (ជម្រើសជិតបំផុតតាមប្រធានគឺ ខ. 3) ។" -> "$\frac{5}{2}$"
 */
export function extractCoreAnswerValue(item: ExamQuestionItem): string {
  const raw = (item.finalAnswer || '').trim();
  if (!raw) return '$1$';

  // Count $...$ math spans and non-math Khmer text length
  const mathSpans = Array.from(raw.matchAll(/\$([^$\n]+)\$/g)).map((m) => m[1].trim()).filter(Boolean);
  const nonMathText = raw
    .replace(/\$[^$\n]+\$/g, '')
    .replace(/^(?:ដូចនេះ|ចម្លើយត្រឹមត្រូវគឺ|ចម្លើយគឺ|តម្លៃពិតគឺ)\s*/i, '')
    .replace(/[។\.,\s]+/g, ' ')
    .trim();

  // 1. Single concise math expression (e.g. "ដូចនេះ $A = 2$ ។" or "តម្លៃពិតគឺ $\frac{5}{2}$")
  if (mathSpans.length === 1 && nonMathText.length <= 28) {
    const inner = mathSpans[0];
    const eqIdx = inner.lastIndexOf('=');
    if (eqIdx >= 0 && eqIdx < inner.length - 1) {
      const rhs = inner.slice(eqIdx + 1).trim();
      if (rhs) return `$${rhs}$`;
    }
    return `$${inner}$`;
  }

  // Multi math spans with minimal prose (e.g. "$x = 1$ ឬ $x = 2$")
  if (mathSpans.length >= 1 && nonMathText.length <= 12) {
    const lastInner = mathSpans[mathSpans.length - 1];
    const eqIdx = lastInner.lastIndexOf('=');
    if (eqIdx >= 0 && eqIdx < lastInner.length - 1) {
      const rhs = lastInner.slice(eqIdx + 1).trim();
      if (rhs) return `$${rhs}$`;
    }
    return `$${lastInner}$`;
  }

  // 2. Check for bare LaTeX fraction outside $...$
  if (mathSpans.length === 0) {
    const bareFrac = raw.match(/(-?\\d?frac\{[^}]+\}\{[^}]+\})/);
    if (bareFrac) {
      return `$${bareFrac[1]}$`;
    }

    // 3. Check for plain fraction like -5/2 or 3/4
    const plainFrac = raw.match(/(?<![\d/])(-?\d+)\s*\/\s*(\d+)(?![\d/])/);
    if (plainFrac) {
      return formatFractionLatex(Number(plainFrac[1]), Number(plainFrac[2]));
    }
  }

  // 4. Strip common Khmer prefixes/suffixes to get clean answer phrase
  const stripped = raw
    .replace(/^(?:ដូចនេះ|ចម្លើយត្រឹមត្រូវគឺ|ចម្លើយគឺ|តម្លៃពិតគឺ)\s*/i, '')
    .replace(/\([^)]*ជម្រើស[^)]*\)/g, '')
    .replace(/[។\.]+$/, '')
    .trim();

  if (stripped && stripped.length <= 95) {
    return stripped;
  }

  // 5. Fallback: extract first number if present
  const numMatch = raw.match(/-?\d+(?:\.\d+)?/);
  if (numMatch) return `$${numMatch[0]}$`;

  return stripped.slice(0, 60) || '$1$';
}

interface MistakeCandidate {
  wrongAnswer: string;
  wrongSteps: string[];
  misconception: string;
}

/**
 * Pattern-specific mistake generator for special exponential limits such as:
 * A = \lim_{x \to 0} \frac{4x + e^x - 1}{2x}
 */
function tryGenerateExpLimitMistakes(prompt: string): MistakeCandidate[] | null {
  const clean = prompt.replace(/\\dfrac/g, '\\frac').replace(/\\,/g, '').replace(/\s+/g, '');
  // Match \frac{ax + e^{kx} - 1}{bx} or \frac{ax - e^{kx} + 1}{bx}
  const m = clean.match(
    /\\frac\{([+-]?\d*)x([+-])(?:(\d*))?e\^\{?([+-]?\d*)x\}?([+-])1\}\{([+-]?\d*)x\}/
  );
  if (!m) return null;

  const parseCoeff = (s: string | undefined, def = 1) => {
    if (!s || s === '+') return def;
    if (s === '-') return -def;
    const n = Number(s);
    return Number.isFinite(n) ? n : def;
  };

  const a = parseCoeff(m[1], 1);
  const op = m[2] === '-' ? -1 : 1;
  const eMul = parseCoeff(m[3], 1);
  const k = parseCoeff(m[4], 1);
  const b = parseCoeff(m[6], 1);
  if (b === 0) return null;

  const kLabel = k === 1 ? 'x' : `${k}x`;
  const eTerm = eMul === 1 ? `e^{${kLabel}} - 1` : `${eMul}(e^{${kLabel}} - 1)`;
  const opStr = op > 0 ? '+' : '-';
  const axStr = a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`;
  const bxStr = b === 1 ? 'x' : b === -1 ? '-x' : `${b}x`;

  const w1Ans = formatFractionLatex(a, b);
  const w1Clean = stripDollars(w1Ans);

  // Mistake 2: Forgot to divide the e^{kx}-1 term by denominator b
  const w2Ans = formatFractionLatex(a + op * eMul * k * b, b);
  const w2Clean = stripDollars(w2Ans);
  const firstPartClean = stripDollars(formatFractionLatex(a, b));
  const secondUnDivided = eMul * k;

  // Mistake 3: Forgot to divide the entire numerator by denominator b
  const w3Num = a + op * eMul * k;
  const w3Ans = `$${w3Num}$`;

  // Mistake 4: Sign flip on the exponential term
  const w4Ans = formatFractionLatex(a - op * eMul * k, b);
  const w4Clean = stripDollars(w4Ans);
  const flippedOpStr = op > 0 ? '-' : '+';

  return [
    {
      wrongAnswer: w1Ans,
      wrongSteps: [
        `ជំនួស $x = 0$ ដោយផ្ទាល់ចូលក្នុងតួ $${eTerm}$ ដោយគិតថា $e^0 - 1 = 0$ ៖`,
        `$\\lim_{x \\to 0}\\frac{${axStr} ${opStr} 0}{${bxStr}} = \\frac{${a}}{${b}} = ${w1Clean}$`,
      ],
      misconception: `សិស្សភ្លេចប្រើរូបមន្តលីមីតពិសេស $\\lim_{x \\to 0}\\frac{e^{${kLabel}} - 1}{x} = ${k}$ ដោយជំនួស $x = 0$ ចូលតែតួអិចស្ប៉ូណង់ស្យែលឱ្យបាត់ទៅជា $0$ ។`,
    },
    {
      wrongAnswer: w2Ans,
      wrongSteps: [
        `បំបែកប្រភាគជាពីរតួ ប៉ុន្តែភ្លេចចែកតួទី២ នឹងមេគុណភាគបែង $${b}$ ៖`,
        `$\\lim_{x \\to 0}\\frac{${axStr}}{${bxStr}} ${opStr} \\lim_{x \\to 0}\\frac{${eTerm}}{x} = ${firstPartClean} ${opStr} ${secondUnDivided} = ${w2Clean}$`,
      ],
      misconception: `សិស្សចែកតែតួទី១ នឹងភាគបែង $${b}$ ហើយភ្លេចរក្សាមេគុណ $${b}$ នៅភាគបែងនៃតួ $\\frac{${eTerm}}{${bxStr}}$ ។`,
    },
    {
      wrongAnswer: w3Ans,
      wrongSteps: [
        `អនុវត្តលីមីតពិសេសលើភាគយក ប៉ុន្តែភ្លេចចែកលទ្ធផលនឹងមេគុណភាគបែង $${b}$ ៖`,
        `$${a} ${opStr} ${secondUnDivided} = ${w3Num}$ (ភ្លេចចែកនឹង $${b}$)`,
      ],
      misconception: `សិស្សប្រើរូបមន្តលីមីតពិសេសត្រឹមត្រូវ ប៉ុន្តែភ្លេចចែកលទ្ធផលចុងក្រោយនឹងមេគុណភាគបែង $${b}$ ។`,
    },
    {
      wrongAnswer: w4Ans,
      wrongSteps: [
        `បំបែកប្រភាគ ប៉ុន្តែច្រឡំសញ្ញា (${opStr}) ទៅជា (${flippedOpStr}) នៅមុខតួលីមីតពិសេស ៖`,
        `$\\frac{${a}}{${b}} ${flippedOpStr} \\frac{${secondUnDivided}}{${b}} = ${w4Clean}$`,
      ],
      misconception: `សិស្សច្រឡំសញ្ញា (+) និង (-) នៅពេលបូកបញ្ចូលតួលីមីតទាំងពីរ ។`,
    },
  ];
}

function generateFractionMistakes(num: number, den: number): MistakeCandidate[] {
  const candidates: MistakeCandidate[] = [];
  const sign = num < 0 ? -1 : 1;
  const absN = Math.abs(num);
  const origClean = stripDollars(formatFractionLatex(num, den));

  // Mistake 1: Off by -1 in numerator (dropped a term / mis-simplified)
  if (absN > 1) {
    const m1 = formatFractionLatex(sign * (absN - 1), den);
    const m1Clean = stripDollars(m1);
    candidates.push({
      wrongAnswer: m1,
      wrongSteps: [
        `គណនាភាគយកខ្វះ ១ ឯកតា (បាត់តួបន្ថែមក្នុងពេលបម្លែង) ៖`,
        `$\\frac{${sign * (absN - 1)}}{${den}} = ${m1Clean}$`,
      ],
      misconception: 'សិស្សភ្លេចបញ្ចូលតួបន្ថែម ឬកាត់បន្ថយភាគយកខ្វះ ១ ឯកតាក្នុងពេលសម្រួលប្រភាគ ។',
    });
  } else {
    const m1 = formatFractionLatex(sign * (absN + 1), den);
    const m1Clean = stripDollars(m1);
    candidates.push({
      wrongAnswer: m1,
      wrongSteps: [
        `បូកមេគុណភាគយកលើស ១ ឯកតា ៖`,
        `$\\frac{${sign * (absN + 1)}}{${den}} = ${m1Clean}$`,
      ],
      misconception: 'សិស្សគណនាភាគយកលើស ១ ឯកតា ដោយសារបូកមេគុណមិនត្រឹមត្រូវ ។',
    });
  }

  // Mistake 2: Forgot to divide by denominator
  if (den !== 1) {
    candidates.push({
      wrongAnswer: `$${num}$`,
      wrongSteps: [
        `គណនាភាគយកបាន $${num}$ ប៉ុន្តែភ្លេចចែកនឹងមេគុណភាគបែង $${den}$ ៖`,
        `លទ្ធផលគណនាច្រឡំ $= ${num}$ (ជំនួសឱ្យ $${origClean}$)`,
      ],
      misconception: `សិស្សភ្លេចចែកលទ្ធផលនឹងភាគបែង $${den}$ ក្នុងដំណាក់កាលគណនាចុងក្រោយ ។`,
    });
  }

  // Mistake 3: Added 1 in numerator (or mis-split fraction)
  const m3 = formatFractionLatex(sign * (absN + 1), den);
  const m3Clean = stripDollars(m3);
  candidates.push({
    wrongAnswer: m3,
    wrongSteps: [
      `បំបែកប្រភាគមិនត្រឹមត្រូវ ធ្វើឱ្យភាគយកកើនលើស ១ ឯកតា ៖`,
      `$\\frac{${sign * (absN + 1)}}{${den}} = ${m3Clean}$`,
    ],
    misconception: 'សិស្សបំបែកប្រភាគ ឬបូកបន្ថែមមេគុណភាគយកលើសពីតម្លៃពិត ។',
  });

  // Mistake 4: Sign flip
  const m4 = formatFractionLatex(-num, den);
  const m4Clean = stripDollars(m4);
  candidates.push({
    wrongAnswer: m4,
    wrongSteps: [
      `គណនាតម្លៃលេខបានត្រឹមត្រូវ ប៉ុន្តែដាក់សញ្ញាផ្ទុយនៅខាងមុខ ៖`,
      `$-\\left(${origClean}\\right) = ${m4Clean}$`,
    ],
    misconception: 'សិស្សច្រឡំសញ្ញាវិជ្ជមាន (+) និងអវិជ្ជមាន (-) នៅពេលបម្លែងតួ ឬជំនួសតម្លៃ ។',
  });

  // Mistake 5: Inverted fraction
  if (absN !== den && absN !== 0) {
    const m5 = formatFractionLatex(sign * den, absN);
    const m5Clean = stripDollars(m5);
    candidates.push({
      wrongAnswer: m5,
      wrongSteps: [
        `ដាក់ភាគយក និងភាគបែងបញ្ច្រាសគ្នាក្នុងពេលគណនា ៖`,
        `$\\frac{${sign * den}}{${absN}} = ${m5Clean}$`,
      ],
      misconception: 'សិស្សដាក់ភាគយក និងភាគបែងច្រឡាស់គ្នាក្នុងពេលអនុវត្តរូបមន្ត ។',
    });
  }

  return candidates;
}

function generateIntegerOrDecimalMistakes(val: number): MistakeCandidate[] {
  const isInt = Number.isInteger(val);
  const fmt = (n: number) => (isInt ? `${Math.round(n)}` : `${Number(n.toFixed(2))}`);

  if (val !== 0) {
    return [
      {
        wrongAnswer: `$${fmt(-val)}$`,
        wrongSteps: [
          `គណនាជំហានដំបូងត្រឹមត្រូវ ប៉ុន្តែច្រឡំសញ្ញា (+) និង (-) នៅពេលប្តូរអង្គ ៖`,
          `លទ្ធផលគណនាច្រឡំ $= ${fmt(-val)}$`,
        ],
        misconception: 'សិស្សច្រឡំសញ្ញាវិជ្ជមាន (+) និងអវិជ្ជមាន (-) ក្នុងពេលគណនា ។',
      },
      {
        wrongAnswer: `$${fmt(val + 1)}$`,
        wrongSteps: [
          `បូកបន្ថែមតួថេរលើស ១ ឯកតាក្នុងពេលសម្រួលកន្សោម ៖`,
          `$${fmt(val)} + 1 = ${fmt(val + 1)}$`,
        ],
        misconception: 'សិស្សគណនាបូកលើស ១ ឯកតា ឬភ្លេចដកតួថេរចេញ ។',
      },
      {
        wrongAnswer: `$${fmt(val * 2)}$`,
        wrongSteps: [
          `ភ្លេចចែកនឹងមេគុណ $2$ (ឬគុណលើសនឹង $2$) ក្នុងរូបមន្ត ៖`,
          `$2 \\times (${fmt(val)}) = ${fmt(val * 2)}$`,
        ],
        misconception: 'សិស្សភ្លេចចែក ឬគុណលើសនឹងមេគុណ $2$ នៅក្នុងដំណាក់កាលចុងក្រោយ ។',
      },
      {
        wrongAnswer: `$${fmt(val - 1)}$`,
        wrongSteps: [
          `ភ្លេចបូកតួថេរ ១ ឯកតាក្នុងពេលគណនា ៖`,
          `$${fmt(val)} - 1 = ${fmt(val - 1)}$`,
        ],
        misconception: 'សិស្សគណនាខ្វះ ១ ឯកតា ដោយសារបាត់តួណាមួយពេលបម្លែង ។',
      },
    ];
  }

  return [
    {
      wrongAnswer: '$1$',
      wrongSteps: [
        'សម្រួលកន្សោមមិនត្រឹមត្រូវ ដោយគិតថាផលចែក ឬលីមីតស្មើ $1$ ៖',
        'លទ្ធផលគណនាច្រឡំ $= 1$',
      ],
      misconception: 'សិស្សច្រឡំរូបមន្តមូលដ្ឋានដោយគិតថាផលចែក ឬលីមីតស្មើ $1$ ។',
    },
    {
      wrongAnswer: '$-1$',
      wrongSteps: [
        'ច្រឡំសញ្ញាដកនៅពេលជំនួសតម្លៃ ៖',
        'លទ្ធផលគណនាច្រឡំ $= -1$',
      ],
      misconception: 'សិស្សច្រឡំសញ្ញាដក និងគិតខុសពីតម្លៃសូន្យ ។',
    },
    {
      wrongAnswer: '$2$',
      wrongSteps: [
        'ទាញយកមេគុណតួខាងមុខមកធ្វើជាចម្លើយដោយមិនបានជំនួសតម្លៃ ៖',
        'លទ្ធផលគណនាច្រឡំ $= 2$',
      ],
      misconception: 'សិស្សយកមេគុណតួខាងមុខមកធ្វើជាចម្លើយដោយមិនបានជំនួសតម្លៃ ។',
    },
  ];
}

function generateSymbolicMistakes(prompt: string, correctText: string): MistakeCandidate[] {
  // 1. Try specialized exponential limit solver first
  const expLimit = tryGenerateExpLimitMistakes(prompt);
  if (expLimit && expLimit.length >= 3) {
    return expLimit;
  }

  const clean = correctText.trim();
  const candidates: MistakeCandidate[] = [];

  // 2. Parabola / conic directional Khmer phrases
  const dirSet = ['បើកមាត់ទៅស្តាំ', 'បើកមាត់ទៅឆ្វេង', 'បើកមាត់ឡើងលើ', 'បើកមាត់ចុះក្រោម'];
  if (dirSet.some((d) => clean.includes(d))) {
    for (const d of dirSet) {
      if (!clean.includes(d)) {
        candidates.push({
          wrongAnswer: d,
          wrongSteps: [
            `សិស្សច្រឡំទម្រង់សមីការស្តង់ដា ($y^2 = 4px$ និង $x^2 = 4py$) ឬច្រឡំសញ្ញារបស់ $p$ ៖`,
            `សន្និដ្ឋានច្រឡំថាប៉ារ៉ាបូល «${d}» ។`,
          ],
          misconception: 'សិស្សច្រឡំសញ្ញារបស់ប៉ារ៉ាម៉ែត្រ $p$ ឬច្រឡំអ័ក្សឆ្លុះ ($Ox$ និង $Oy$) ។',
        });
      }
    }
    return candidates;
  }

  const inner = stripDollars(clean);

  // 3. Exact LaTeX fraction \frac{a}{b}
  const exactFrac = inner.match(/^([+-])?\s*\\d?frac\{\s*([+-]?\d+)\s*\}\{\s*(\d+)\s*\}$/);
  if (exactFrac) {
    const signMul = exactFrac[1] === '-' ? -1 : 1;
    const num = signMul * Number(exactFrac[2]);
    const den = Number(exactFrac[3]);
    if (den !== 0) {
      return generateFractionMistakes(num, den);
    }
  }

  // 4. Plain fraction a/b
  const plainFrac = inner.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
  if (plainFrac) {
    return generateFractionMistakes(Number(plainFrac[1]), Number(plainFrac[2]));
  }

  // 5. Plain integer or decimal
  const exactNum = inner.match(/^([+-]?\d+(?:\.\d+)?)$/);
  if (exactNum) {
    return generateIntegerOrDecimalMistakes(Number(exactNum[1]));
  }

  // 6. Infinity (+∞ / -∞)
  if (/\\infty|∞/.test(inner)) {
    const isNeg = inner.includes('-');
    return [
      {
        wrongAnswer: isNeg ? '$+\\infty$' : '$-\\infty$',
        wrongSteps: [
          `កំណត់សញ្ញាមេគុណដឺក្រេខ្ពស់បំផុតខុស ៖`,
          `សន្និដ្ឋានច្រឡំថាលីមីតស្មើ ${isNeg ? '$+\\infty$' : '$-\\infty$'}`,
        ],
        misconception: 'សិស្សច្រឡំសញ្ញាអនន្ត ($+\\infty$ និង $-\\infty$) ពេលគណនាលីមីត ។',
      },
      {
        wrongAnswer: '$0$',
        wrongSteps: [
          'ចែកភាគយក និងភាគបែងនឹងអថេរមិនត្រឹមត្រូវ ហើយគិតថាលីមីតខិតទៅរក $0$ ៖',
          'លទ្ធផលគណនាច្រឡំ $= 0$',
        ],
        misconception: 'សិស្សគិតខុសថាអនុគមន៍ខិតទៅរក $0$ នៅពេលអថេរខិតទៅអនន្ត ។',
      },
      {
        wrongAnswer: '$1$',
        wrongSteps: [
          'សម្រួលអថេរដឺក្រេខ្ពស់បំផុតមិនត្រឹមត្រូវ ៖',
          'លទ្ធផលគណនាច្រឡំ $= 1$',
        ],
        misconception: 'សិស្សសម្រួលមេគុណមិនត្រឹមត្រូវ ហើយគិតថាលទ្ធផលស្មើ $1$ ។',
      },
    ];
  }

  // 7. General math expression (handles BOTH pure math AND mixed Khmer + multiple $...$ spans safely)
  const mathSpanMatches = Array.from(clean.matchAll(/\$([^$\n]+)\$/g)).map((m) => m[1]);
  const isMixedWithDelimiters =
    (hasKhmerChars(clean) && mathSpanMatches.length > 0) || mathSpanMatches.length >= 2;

  if (isMixedWithDelimiters) {
    // 7a. If math spans contain a fraction \frac{a}{b} (e.g. asymptotes y = \pm \frac{4}{3}x),
    // generate mathematically accurate, consistently updated, simplified fraction distractors.
    const fracMatch = mathSpanMatches.join(' ').match(/\\d?frac\{\s*(\d+)\s*\}\{\s*(\d+)\s*\}/);
    if (fracMatch) {
      const fNumStr = fracMatch[1];
      const fDenStr = fracMatch[2];
      const fNum = Number(fNumStr);
      const fDen = Number(fDenStr);
      const isAsymptoteOrConic = /អាស៊ីមតូត|អ៊ីពែបូល|អេលីប|ប៉ារ៉ាបូល/.test(`${prompt} ${clean}`);

      if (fNum > 0 && fDen > 0) {
        // Inverted ratio (b/a <-> a/b) — classic asymptote & slope mistake
        if (fNum !== fDen) {
          const invInner = formatReducedFractionInner(fDen, fNum);
          const invAns = replaceLatexFractionInSpans(clean, fNumStr, fDenStr, invInner);
          if (invAns !== clean && hasBalancedDollars(invAns)) {
            candidates.push({
              wrongAnswer: invAns,
              wrongSteps: [
                isAsymptoteOrConic
                  ? 'ដាក់រូបមន្តសមីការអាស៊ីមតូតបញ្ច្រាសភាគយក និងភាគបែង ($y = \\pm \\frac{a}{b}x$ ជំនួសឱ្យ $\\pm \\frac{b}{a}x$) ៖'
                  : 'ដាក់ភាគយក និងភាគបែងបញ្ច្រាសគ្នាក្នុងពេលគណនា ៖',
                formatMistakeStepResult(invAns),
              ],
              misconception: isAsymptoteOrConic
                ? 'សិស្សច្រឡំរូបមន្តអាស៊ីមតូតនៃអ៊ីពែបូល ដោយដាក់ភាគយក និងភាគបែងបញ្ច្រាសគ្នា ($\\frac{a}{b}$ ជំនួសឱ្យ $\\frac{b}{a}$) ។'
                : 'សិស្សដាក់ភាគយក និងភាគបែងច្រឡាស់គ្នាក្នុងពេលអនុវត្តរូបមន្ត ។',
            });
          }
        }

        // Forgot to take square root (a^2 / b^2) — classic conic mistake
        if (isAsymptoteOrConic && fNum !== fDen && fNum <= 9 && fDen <= 9) {
          const sqInner = formatReducedFractionInner(fNum * fNum, fDen * fDen);
          const sqAns = replaceLatexFractionInSpans(clean, fNumStr, fDenStr, sqInner);
          if (sqAns !== clean && hasBalancedDollars(sqAns)) {
            candidates.push({
              wrongAnswer: sqAns,
              wrongSteps: [
                `យកតម្លៃ $a^2 = ${fDen * fDen}$ និង $b^2 = ${fNum * fNum}$ មកជំនួសផ្ទាល់ដោយភ្លេចបញ្ចេញឫសការេ ៖`,
                formatMistakeStepResult(sqAns),
              ],
              misconception:
                'សិស្សភ្លេចបញ្ចេញឫសការេដើម្បីរក $a$ និង $b$ ដោយយក $a^2, b^2$ មកជំនួសផ្ទាល់ក្នុងរូបមន្ត ។',
            });
          }
        }

        // Numerator +1 (simplified, skip unreduced/trivial n===d)
        if (fNum + 1 !== fDen) {
          const p1Inner = formatReducedFractionInner(fNum + 1, fDen);
          const p1Ans = replaceLatexFractionInSpans(clean, fNumStr, fDenStr, p1Inner);
          if (p1Ans !== clean && hasBalancedDollars(p1Ans)) {
            candidates.push({
              wrongAnswer: p1Ans,
              wrongSteps: [
                'គណនាភាគយកលើស ១ ឯកតា ពេលបំពេញរូបមន្ត ៖',
                formatMistakeStepResult(p1Ans),
              ],
              misconception: 'សិស្សគណនាភាគយកលើស ១ ឯកតា ធ្វើឱ្យមេគុណខុសពីតម្លៃពិត ។',
            });
          }
        }

        // Denominator +1 (simplified, skip n===d)
        if (fNum !== fDen + 1) {
          const d1Inner = formatReducedFractionInner(fNum, fDen + 1);
          const d1Ans = replaceLatexFractionInSpans(clean, fNumStr, fDenStr, d1Inner);
          if (d1Ans !== clean && hasBalancedDollars(d1Ans)) {
            candidates.push({
              wrongAnswer: d1Ans,
              wrongSteps: [
                'គណនាភាគបែងលើស ១ ឯកតា ពេលរកមេគុណប្រភាគ ៖',
                formatMistakeStepResult(d1Ans),
              ],
              misconception: 'សិស្សគណនាភាគបែងខុស ១ ឯកតា ធ្វើឱ្យប្រភាគខុសពីតម្លៃពិត ។',
            });
          }
        }
      }
    }

    // 7b. General sign-flip inside math span (never corrupts $ delimiters or writes "= +...")
    const flippedMixed = flipFirstSignInMathSpans(clean);
    if (flippedMixed && flippedMixed !== clean && hasBalancedDollars(flippedMixed)) {
      candidates.push({
        wrongAnswer: flippedMixed,
        wrongSteps: [
          'បម្លែងកន្សោមដោយច្រឡំសញ្ញា (+) និង (-) នៅក្នុងសមីការ ៖',
          formatMistakeStepResult(flippedMixed),
        ],
        misconception: 'សិស្សច្រឡំសញ្ញាវិជ្ជមាន (+) និងអវិជ្ជមាន (-) នៅពេលគណនា ។',
      });
    }

    // 7c. Numeric coefficient shifts inside math spans (if still needing more distinct distractors)
    const mixedPlus1 = mutateFirstNumberInMathSpans(clean, (n) => n + 1);
    if (mixedPlus1 && hasBalancedDollars(mixedPlus1)) {
      candidates.push({
        wrongAnswer: mixedPlus1,
        wrongSteps: [
          'គណនាមេគុណ ឬតួថេរលើស ១ ឯកតា ៖',
          formatMistakeStepResult(mixedPlus1),
        ],
        misconception: 'សិស្សគណនាមេគុណ ឬតួលេខលើស ១ ឯកតា ។',
      });
    }
    const mixedTimes2 = mutateFirstNumberInMathSpans(clean, (n) => (n > 0 ? n * 2 : 2));
    if (mixedTimes2 && hasBalancedDollars(mixedTimes2)) {
      candidates.push({
        wrongAnswer: mixedTimes2,
        wrongSteps: [
          'ភ្លេចចែកនឹង $2$ (ឬគុណមេគុណលើសនឹង $2$) ៖',
          formatMistakeStepResult(mixedTimes2),
        ],
        misconception: 'សិស្សគុណមេគុណលើសនឹង $2$ ដោយភ័ន្តច្រឡំ ។',
      });
    }
  } else {
    const hasMath = /\$/.test(clean) || /[a-zA-Z\\^_=+\-*/()]/.test(clean);
    if (hasMath) {
      if (inner.includes('+')) {
        const flipped = inner.replace(/\s*=\s*\+\s*/, '= -').replace('+', '-');
        const ans = `$${flipped}$`;
        candidates.push({
          wrongAnswer: ans,
          wrongSteps: [
            'បម្លែងកន្សោមដោយច្រឡំសញ្ញាបូក (+) ទៅជាសញ្ញាដក (-) ៖',
            formatMistakeStepResult(ans),
          ],
          misconception: 'សិស្សច្រឡំសញ្ញាបូក (+) ទៅជាសញ្ញាដក (-) ពេលបម្លែងកន្សោម ។',
        });
      } else if (/=\s*-\s*/.test(inner)) {
        const flipped = inner.replace(/=\s*-\s*/, '= ');
        const ans = `$${flipped}$`;
        candidates.push({
          wrongAnswer: ans,
          wrongSteps: [
            'គណនាតម្លៃលេខត្រឹមត្រូវ ប៉ុន្តែភ្លេចសញ្ញាដក (-) ៖',
            formatMistakeStepResult(ans),
          ],
          misconception: 'សិស្សភ្លេចសញ្ញាដក (-) ពេលគណនា ។',
        });
      } else if (/^-/.test(inner)) {
        const flipped = inner.replace(/^-/, '');
        const ans = `$${flipped}$`;
        candidates.push({
          wrongAnswer: ans,
          wrongSteps: [
            'គណនាតម្លៃលេខត្រឹមត្រូវ ប៉ុន្តែភ្លេចសញ្ញាដក (-) នៅខាងមុខ ៖',
            formatMistakeStepResult(ans),
          ],
          misconception: 'សិស្សភ្លេចសញ្ញាដក (-) នៅខាងមុខលទ្ធផល ។',
        });
      } else if (inner.includes('-')) {
        const flipped = inner.replace('-', '+');
        const ans = `$${flipped}$`;
        candidates.push({
          wrongAnswer: ans,
          wrongSteps: [
            'បម្លែងកន្សោមដោយច្រឡំសញ្ញាដក (-) ទៅជាសញ្ញាបូក (+) ៖',
            formatMistakeStepResult(ans),
          ],
          misconception: 'សិស្សច្រឡំសញ្ញាដក (-) ទៅជាសញ្ញាបូក (+) ពេលគណនា ។',
        });
      } else {
        const ans = `$-${inner}$`;
        candidates.push({
          wrongAnswer: ans,
          wrongSteps: [
            'ដាក់សញ្ញាអវិជ្ជមាន (-) ច្រឡំនៅខាងមុខលទ្ធផល ៖',
            formatMistakeStepResult(ans),
          ],
          misconception: 'សិស្សច្រឡំសញ្ញា (-) នៅខាងមុខលទ្ធផល ។',
        });
      }

      const numMatch = inner.match(/\d+/);
      if (numMatch) {
        const orig = Number(numMatch[0]);
        const plus1 = `$${inner.replace(/\d+/, String(orig + 1))}$`;
        const minus1 = `$${inner.replace(/\d+/, String(orig > 1 ? orig - 1 : orig + 2))}$`;
        const times2 = `$${inner.replace(/\d+/, String(orig * 2 || 2))}$`;
        candidates.push(
          {
            wrongAnswer: plus1,
            wrongSteps: [
              'គណនាមេគុណ ឬតួថេរលើស ១ ឯកតា ៖',
              formatMistakeStepResult(plus1),
            ],
            misconception: 'សិស្សគណនាមេគុណ ឬតួលេខលើស ១ ឯកតា ។',
          },
          {
            wrongAnswer: minus1,
            wrongSteps: [
              'ភ្លេចតួណាមួយក្នុងរូបមន្ត ធ្វើឱ្យមេគុណខុសពីតម្លៃពិត ៖',
              formatMistakeStepResult(minus1),
            ],
            misconception: 'សិស្សគណនាមេគុណខុស ឬភ្លេចតួណាមួយក្នុងរូបមន្ត ។',
          },
          {
            wrongAnswer: times2,
            wrongSteps: [
              'ភ្លេចចែកនឹង $2$ (ឬគុណមេគុណលើសនឹង $2$) ៖',
              formatMistakeStepResult(times2),
            ],
            misconception: 'សិស្សគុណមេគុណលើសនឹង $2$ ដោយភ័ន្តច្រឡំ ។',
          }
        );
      }
    }
  }

  // 8. Universal fallback mistakes (guaranteed 3 distinct alternatives)
  candidates.push(
    {
      wrongAnswer: '$0$',
      wrongSteps: ['ជំនួសតម្លៃដោយផ្ទាល់មិនត្រឹមត្រូវ ធ្វើឱ្យលទ្ធផលស្មើ $0$ ។'],
      misconception: 'សិស្សគិតច្រឡំថាលទ្ធផលសម្រួលទៅស្មើ $0$ ។',
    },
    {
      wrongAnswer: '$1$',
      wrongSteps: ['ប្រើរូបមន្តមិនពេញលេញ ហើយសន្និដ្ឋានថាលទ្ធផលស្មើ $1$ ។'],
      misconception: 'សិស្សប្រើរូបមន្តមិនពេញលេញ ហើយគិតថាលទ្ធផលស្មើ $1$ ។',
    },
    {
      wrongAnswer: '$-1$',
      wrongSteps: ['ច្រឡំសញ្ញាអវិជ្ជមានក្នុងដំណាក់កាលសម្រួល ហើយបានលទ្ធផល $-1$ ។'],
      misconception: 'សិស្សច្រឡំសញ្ញាអវិជ្ជមានក្នុងពេលគណនា ។',
    },
    {
      wrongAnswer: '$2$',
      wrongSteps: ['សម្រួលមេគុណមិនគ្រប់គ្រាន់ ហើយសន្និដ្ឋានថាលទ្ធផលស្មើ $2$ ។'],
      misconception: 'សិស្សគណនាមេគុណខុស ហើយបានលទ្ធផល $2$ ។',
    },
    {
      wrongAnswer: '$-2$',
      wrongSteps: ['ច្រឡំសញ្ញាដកនៅជំហានចុងក្រោយ ហើយបានលទ្ធផល $-2$ ។'],
      misconception: 'សិស្សច្រឡំសញ្ញាដក និងគិតខុសពីតម្លៃពិត ។',
    },
    {
      wrongAnswer: '$\\frac{1}{2}$',
      wrongSteps: ['គណនាសមាមាត្រប្រភាគខុស ធ្វើឱ្យបានលទ្ធផល $\\frac{1}{2}$ ។'],
      misconception: 'សិស្សសម្រួលប្រភាគខុស ឬភ្លេចមេគុណក្នុងរូបមន្ត ។',
    }
  );

  return candidates;
}

/**
 * Returns exactly 4 worked-out solution paths for Question Card analysis box (NOT QCM checkboxes):
 * - Path 1: Correct worked solution (with real solutionSteps + exact answer)
 * - Paths 2, 3, 4: 3 realistic student-mistake worked solutions (with mistaken steps, wrong answer, and misconception)
 */
export function resolveFourSolutionPaths(item: ExamQuestionItem): WorkedSolutionPath[] {
  const existingCorrectOpt = Array.isArray(item.mcqOptions)
    ? item.mcqOptions.find((o) => o && o.isCorrect && String(o.text || '').trim().length > 0)
    : undefined;

  const hasSubItems = Array.isArray(item.subItems) && item.subItems.length > 0;
  const subCombinedSteps: string[] = hasSubItems
    ? item.subItems!.flatMap((sub) => {
        const subLines: string[] = [];
        const header = `${sub.subLabel} ${sub.prompt}`.trim();
        if (header) subLines.push(header);
        for (const st of sub.solutionSteps || []) {
          const cleanSt = String(st || '').trim();
          if (cleanSt) subLines.push(cleanSt);
        }
        if (sub.finalAnswer && sub.finalAnswer.trim()) {
          subLines.push(`⇒ ${sub.finalAnswer.trim()}`);
        }
        return subLines;
      })
    : [];

  const firstSubAnswer = hasSubItems
    ? item.subItems!.map((s) => String(s.finalAnswer || '').trim()).find(Boolean)
    : undefined;

  const coreCorrectAnswer =
    existingCorrectOpt?.text?.trim() ||
    extractCoreAnswerValue(
      item.finalAnswer?.trim()
        ? item
        : { ...item, finalAnswer: firstSubAnswer || item.finalAnswer }
    );

  const cleanSolutionSteps = (item.solutionSteps || [])
    .map((s) => String(s || '').trim())
    .filter((s) => s.length > 0 && s !== 'បង្ហាញដំណោះស្រាយលម្អិតតាមជំហាន។');

  const resolvedCorrectSteps =
    subCombinedSteps.length > 0
      ? subCombinedSteps
      : cleanSolutionSteps.length > 0
      ? cleanSolutionSteps
      : [`អនុវត្តរូបមន្តត្រឹមត្រូវ ទទួលបានចម្លើយ ${coreCorrectAnswer} ។`];

  const correctPath: WorkedSolutionPath = {
    index: 1,
    isCorrect: true,
    title: 'របៀបដោះស្រាយត្រឹមត្រូវ',
    answer: coreCorrectAnswer,
    steps: resolvedCorrectSteps,
    explanation:
      existingCorrectOpt?.analysis?.trim() ||
      item.finalAnswer?.trim() ||
      `ដូចនេះ ចម្លើយត្រឹមត្រូវគឺ ${coreCorrectAnswer} ។`,
  };

  const seenKeys = new Set<string>([normalizeTextKey(coreCorrectAnswer)]);
  const mistakes: MistakeCandidate[] = [];

  // 1. Use AI-generated structured studentMistakeSolutions if present
  if (Array.isArray(item.studentMistakeSolutions)) {
    for (const m of item.studentMistakeSolutions) {
      if (mistakes.length >= 3) break;
      const ans = String(m?.wrongAnswer || '').trim();
      const key = normalizeTextKey(ans);
      if (!ans || !key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      const steps = Array.isArray(m.wrongSteps)
        ? m.wrongSteps.map((s) => String(s || '').trim()).filter(Boolean)
        : [];
      mistakes.push({
        wrongAnswer: ans,
        wrongSteps:
          steps.length > 0
            ? steps
            : [`គណនាច្រឡំតាមវិធីមិនត្រឹមត្រូវ រួចទទួលបានលទ្ធផល ${ans} ។`],
        misconception:
          String(m?.misconception || '').trim() ||
          'សិស្សប្រើរូបមន្ត ឬគណនាជំហានមិនត្រឹមត្រូវ ។',
      });
    }
  }

  // 2. Next, if item already has real wrong mcqOptions (from an actual MCQ exam), convert them into mistaken solution paths
  if (mistakes.length < 3 && Array.isArray(item.mcqOptions)) {
    for (const opt of item.mcqOptions) {
      if (mistakes.length >= 3) break;
      if (!opt || opt.isCorrect) continue;
      const ans = String(opt.text || '').trim();
      const key = normalizeTextKey(ans);
      if (!ans || !key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      const analysisText = String(opt.analysis || '').trim();
      mistakes.push({
        wrongAnswer: ans,
        wrongSteps: analysisText
          ? [analysisText, formatMistakeStepResult(ans)]
          : [`សិស្សគណនាច្រឡំជំហាន ឬសញ្ញា រួចទទួលបានលទ្ធផល ${ans} ។`],
        misconception:
          analysisText || 'សិស្សគិតច្រឡំសញ្ញា មេគុណ ឬភ្លេចតួក្នុងពេលគណនា ។',
      });
    }
  }

  // 3. Top up to 3 distinct worked student mistakes using the mathematical pattern solver
  if (mistakes.length < 3) {
    const generated = generateSymbolicMistakes(item.prompt || '', coreCorrectAnswer);
    for (const cand of generated) {
      if (mistakes.length >= 3) break;
      const key = normalizeTextKey(cand.wrongAnswer);
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      mistakes.push(cand);
    }
  }

  // Ensure exactly 3 mistaken paths
  const khmerOrder = ['ទី១', 'ទី២', 'ទី៣'];
  const mistakePaths: WorkedSolutionPath[] = mistakes.slice(0, 3).map((m, idx) => ({
    index: idx + 2,
    isCorrect: false,
    title: `របៀបដោះស្រាយច្រឡំរបស់សិស្ស ${khmerOrder[idx]}`,
    answer: m.wrongAnswer,
    steps: m.wrongSteps,
    explanation: m.misconception,
  }));

  return [correctPath, ...mistakePaths];
}

/**
 * Normalizes existing studentMistakeSolutions returned by AI APIs.
 */
export function normalizeStudentMistakeSolutions(raw: unknown): StudentMistakeSolution[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const cleaned = raw
    .map((m: any) => ({
      wrongAnswer: String(m?.wrongAnswer || '').trim(),
      wrongSteps: Array.isArray(m?.wrongSteps)
        ? m.wrongSteps.map((s: any) => String(s || '').trim()).filter(Boolean)
        : [],
      misconception: String(m?.misconception || '').trim(),
    }))
    .filter((m) => m.wrongAnswer.length > 0 && (m.wrongSteps.length > 0 || m.misconception.length > 0))
    .slice(0, 3);
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Helper kept for genuine QCM items that already have choices (normalizes labels only, never fabricates QCM on non-QCM items).
 */
export function resolveMcqOptions(item: ExamQuestionItem): McqOption[] {
  if (!Array.isArray(item.mcqOptions) || item.mcqOptions.length === 0) return [];
  const existing = item.mcqOptions
    .filter((o) => o && String(o.text || '').trim().length > 0)
    .slice(0, 4);
  if (existing.length === 0) return [];
  const hasCorrect = existing.some((o) => o.isCorrect);
  return existing.map((o, idx) => ({
    label: MCQ_LABELS[idx] || 'ក',
    text: String(o.text).trim(),
    isCorrect: hasCorrect ? Boolean(o.isCorrect) : idx === 0,
    analysis: String(o.analysis || '').trim(),
  }));
}

export const EXAM_ROMAN_NUMERALS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
];

export const KHMER_SUB_ITEM_LABELS = [
  'ក',
  'ខ',
  'គ',
  'ឃ',
  'ង',
  'ច',
  'ឆ',
  'ជ',
  'ឈ',
  'ញ',
  'ដ',
  'ឋ',
  'ឌ',
  'ឍ',
  'ណ',
];

export const LATIN_OPTION_LABELS = ['A', 'B', 'C', 'D'];

export type ExamDisplayBlock =
  | {
      kind: 'mcq_group';
      romanLabel: string;
      totalPoints: number;
      items: { item: ExamQuestionItem; subLabel: string }[];
    }
  | {
      kind: 'single';
      romanLabel: string;
      item: ExamQuestionItem;
    };

/**
 * Groups consecutive MCQ questions (2+) under a single boxed Roman numeral (e.g. I)
 * with Khmer sub-labels (ក, ខ, គ, ឃ, ...). Non-MCQ items continue sequentially (II, III, ...).
 */
export function buildExamDisplayBlocks(
  items: ExamQuestionItem[],
  startRomanIndex = 0
): ExamDisplayBlock[] {
  const blocks: ExamDisplayBlock[] = [];
  let romanIdx = startRomanIndex;
  let i = 0;

  while (i < items.length) {
    const current = items[i];
    if (current.format === 'mcq') {
      const run: ExamQuestionItem[] = [current];
      let j = i + 1;
      while (j < items.length && items[j].format === 'mcq') {
        run.push(items[j]);
        j += 1;
      }
      if (run.length >= 2) {
        blocks.push({
          kind: 'mcq_group',
          romanLabel: EXAM_ROMAN_NUMERALS[romanIdx] || String(romanIdx + 1),
          totalPoints: run.reduce((sum, x) => sum + (x.points || 0), 0),
          items: run.map((it, idx) => ({
            item: it,
            subLabel: KHMER_SUB_ITEM_LABELS[idx] || String(idx + 1),
          })),
        });
        romanIdx += 1;
        i = j;
        continue;
      }
    }

    blocks.push({
      kind: 'single',
      romanLabel: EXAM_ROMAN_NUMERALS[romanIdx] || String(romanIdx + 1),
      item: current,
    });
    romanIdx += 1;
    i += 1;
  }

  return blocks;
}

export type OfficialNgsSectionKind = 'mcq' | 'fill_blank' | 'essay' | 'pisa';

export interface OfficialNgsSectionItem {
  item: ExamQuestionItem;
  khmerNum: string; // '១', '២', '៣', ...
  index: number;
}

export interface OfficialNgsSection {
  kind: OfficialNgsSectionKind;
  romanLabel: string; // 'I', 'II', 'III', 'IV'
  partNumberKhmer: string; // '១', '២', '៣', '៤'
  title: string; // e.g. 'ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស'
  totalPoints: number;
  items: OfficialNgsSectionItem[];
}

const KHMER_DIGIT_MAP = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
function toKhmerNum(n: number): string {
  return String(Math.max(0, Math.round(n)))
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? KHMER_DIGIT_MAP[Number(ch)] : ch))
    .join('');
}

const OFFICIAL_SECTION_TITLES: Record<OfficialNgsSectionKind, string> = {
  mcq: 'សំណួរពហុជ្រើសរើស',
  fill_blank: 'សំណួរបំពេញចន្លោះ',
  essay: 'សំណួរសរសេរ',
  pisa: 'PISA',
};

/**
 * Organizes all exam items into the exact official Hun Sen Skun (NGS) PDF structure:
 *   I.   ផ្នែកទី១៖ សំណួរពហុជ្រើសរើស (<total>ពិន្ទុ)
 *   II.  ផ្នែកទី២៖ សំណួរសរសេរ (<total>ពិន្ទុ)   (or សំណួរបំពេញចន្លោះ if present)
 *   III. ផ្នែកទី៣៖ PISA (<total>ពិន្ទុ)          (when PISA items exist)
 * Only non-empty sections are emitted, numbered sequentially with Roman numerals & Khmer part numbers.
 */
export function buildOfficialNgsSections(items: ExamQuestionItem[]): OfficialNgsSection[] {
  const buckets: { kind: OfficialNgsSectionKind; list: ExamQuestionItem[] }[] = [
    { kind: 'mcq', list: items.filter((it) => !it.isPisa && it.format === 'mcq') },
    { kind: 'fill_blank', list: items.filter((it) => !it.isPisa && it.format === 'fill_blank') },
    { kind: 'essay', list: items.filter((it) => !it.isPisa && it.format !== 'mcq' && it.format !== 'fill_blank') },
    { kind: 'pisa', list: items.filter((it) => Boolean(it.isPisa)) },
  ];

  const nonEmpty = buckets.filter((b) => b.list.length > 0);
  return nonEmpty.map((bucket, idx) => {
    const partNumberKhmer = toKhmerNum(idx + 1);
    const totalPoints = bucket.list.reduce((sum, it) => sum + (Number(it.points) || 0), 0);
    return {
      kind: bucket.kind,
      romanLabel: EXAM_ROMAN_NUMERALS[idx] || String(idx + 1),
      partNumberKhmer,
      title: `ផ្នែកទី${partNumberKhmer}៖ ${OFFICIAL_SECTION_TITLES[bucket.kind]}`,
      totalPoints,
      items: bucket.list.map((item, itemIdx) => ({
        item,
        khmerNum: toKhmerNum(itemIdx + 1),
        index: itemIdx,
      })),
    };
  });
}

function stripLatexForWidthCheck(text: string): string {
  return (text || '')
    .replace(/\$/g, '')
    .replace(/\\(?:d?frac|sqrt|lim|int|sum|prod|mathrm|text|left|right|vec|overline|underline)\b/g, '')
    .replace(/[{}^_\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns true when 4 MCQ options are short enough to fit cleanly on a single 4-column row
 * matching the official NGS PDF layout (☐ ក.  ☐ ខ.  ☐ គ.  ☐ ឃ.).
 */
export function shouldUseFourColMcq(options: McqOption[]): boolean {
  if (!Array.isArray(options) || options.length !== 4) return false;
  return options.every((opt) => stripLatexForWidthCheck(opt.text).length <= 20);
}

/**
 * Returns true when sub-items are formula/equation lists (e.g. A = ..., B = ..., C = ..., D = ...)
 * to be rendered in a clean 2-column equation grid without redundant "គណនា" prefixes.
 */
export function isFormulaSubItemGrid(
  subItems?: { prompt?: string }[]
): boolean {
  if (!Array.isArray(subItems) || subItems.length < 2) return false;
  return subItems.every((s) => {
    const stripped = (s.prompt || '').replace(/^(?:ចូរ\s*)?គណនា\s*/, '').trim();
    return (
      (stripped.includes('$') && stripped.length <= 90) ||
      /^[A-D]\s*=/.test(stripped.replace(/\$/g, '').trim())
    );
  });
}

/**
 * Returns true when exactly 2 prose sub-items (ក. / ខ.) are short enough to render
 * cleanly side-by-side on one row, matching question ២ in the NGS PDF template.
 */
export function shouldUseTwoColProseSubs(
  subItems?: { prompt?: string }[]
): boolean {
  if (!Array.isArray(subItems) || subItems.length !== 2) return false;
  if (isFormulaSubItemGrid(subItems)) return false;
  return subItems.every((s) => stripLatexForWidthCheck(s.prompt || '').length <= 58);
}

/**
 * Normalizes a sub-item's label and prompt for official NGS rendering (handles ក., ខ., គ.
 * for prose/PISA and A = / B = / C = / D = for formula grids, stripping duplicate prefixes).
 */
export function formatNgsSubDisplay(
  rawLabel: string | undefined,
  rawPrompt: string,
  si: number,
  isFormulaItem: boolean
): { badge: string; isFormulaAssign: boolean; prompt: string } {
  const khmerSubLabels = ['ក.', 'ខ.', 'គ.', 'ឃ.', 'ង.', 'ច.', 'ឆ.', 'ជ.'];
  const latinAssignLabels = ['A =', 'B =', 'C =', 'D =', 'E =', 'F =', 'G =', 'H ='];
  let trimmedPrompt = (rawPrompt || '').trim();
  const baseLabel = (rawLabel || khmerSubLabels[si] || `${si + 1}.`).trim();
  const normLabel = /[.։):]$/.test(baseLabel) ? baseLabel : `${baseLabel}.`;

  if (isFormulaItem) {
    const withoutVerb = trimmedPrompt.replace(/^(?:ចូរ\s*)?គណនា\s*/, '').trim();
    if (withoutVerb) trimmedPrompt = withoutVerb;
  }

  const dollarCount = (trimmedPrompt.match(/\$/g) || []).length;
  const latexAssignMatch =
    dollarCount === 2 ? trimmedPrompt.match(/^\$\s*([A-H])\s*=\s*(.+)\$$/) : null;
  if (latexAssignMatch) {
    return {
      badge: `${latexAssignMatch[1]} =`,
      isFormulaAssign: true,
      prompt: `$${latexAssignMatch[2].trim()}$`,
    };
  }

  const plainAssignMatch = trimmedPrompt.match(/^([A-H])\s*=\s*(.+)$/);
  if (plainAssignMatch) {
    return {
      badge: `${plainAssignMatch[1]} =`,
      isFormulaAssign: true,
      prompt: plainAssignMatch[2].trim(),
    };
  }

  const escaped = baseLabel
    .replace(/[.)։:]+$/, '')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cleanedPrompt = escaped
    ? trimmedPrompt.replace(new RegExp(`^${escaped}[.)։:]\\s*`), '')
    : trimmedPrompt;

  return {
    badge: isFormulaItem
      ? latinAssignLabels[si] || `${String.fromCharCode(65 + si)}.`
      : normLabel,
    isFormulaAssign: isFormulaItem,
    prompt: cleanedPrompt || trimmedPrompt,
  };
}

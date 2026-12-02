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

  // 1. Prefer the first math expression in $...$ if present
  const firstMath = raw.match(/\$([^$\n]+)\$/);
  if (firstMath && firstMath[1].trim()) {
    const inner = firstMath[1].trim();
    const eqIdx = inner.lastIndexOf('=');
    if (eqIdx >= 0 && eqIdx < inner.length - 1) {
      const rhs = inner.slice(eqIdx + 1).trim();
      if (rhs) return `$${rhs}$`;
    }
    return `$${inner}$`;
  }

  // 2. Check for bare LaTeX fraction outside $...$
  const bareFrac = raw.match(/(-?\\d?frac\{[^}]+\}\{[^}]+\})/);
  if (bareFrac) {
    return `$${bareFrac[1]}$`;
  }

  // 3. Check for plain fraction like -5/2 or 3/4
  const plainFrac = raw.match(/(?<![\d/])(-?\d+)\s*\/\s*(\d+)(?![\d/])/);
  if (plainFrac) {
    return formatFractionLatex(Number(plainFrac[1]), Number(plainFrac[2]));
  }

  // 4. Strip common Khmer prefixes/suffixes to get clean answer phrase
  const stripped = raw
    .replace(/^(?:ដូចនេះ|ចម្លើយត្រឹមត្រូវគឺ|ចម្លើយគឺ|តម្លៃពិតគឺ)\s*/i, '')
    .replace(/\([^)]*ជម្រើស[^)]*\)/g, '')
    .replace(/[។\.]+$/, '')
    .trim();

  if (stripped && stripped.length <= 70) {
    return stripped;
  }

  // 5. Fallback: extract first number if present
  const numMatch = raw.match(/-?\d+(?:\.\d+)?/);
  if (numMatch) return `$${numMatch[0]}$`;

  return stripped.slice(0, 50) || '$1$';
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

  // 7. General math expression with numbers/operators
  const hasMath = /\$/.test(clean) || /[a-zA-Z\\^_=+\-*/()]/.test(clean);
  if (hasMath) {
    if (inner.includes('+')) {
      const flipped = inner.replace('+', '-');
      candidates.push({
        wrongAnswer: `$${flipped}$`,
        wrongSteps: [
          'បម្លែងកន្សោមដោយច្រឡំសញ្ញាបូក (+) ទៅជាសញ្ញាដក (-) ៖',
          `លទ្ធផលគណនាច្រឡំ $= ${flipped}$`,
        ],
        misconception: 'សិស្សច្រឡំសញ្ញាបូក (+) ទៅជាសញ្ញាដក (-) ពេលបម្លែងកន្សោម ។',
      });
    } else if (/^-/.test(inner)) {
      const flipped = inner.replace(/^-/, '');
      candidates.push({
        wrongAnswer: `$${flipped}$`,
        wrongSteps: [
          'គណនាតម្លៃលេខត្រឹមត្រូវ ប៉ុន្តែភ្លេចសញ្ញាដក (-) នៅខាងមុខ ៖',
          `លទ្ធផលគណនាច្រឡំ $= ${flipped}$`,
        ],
        misconception: 'សិស្សភ្លេចសញ្ញាដក (-) នៅខាងមុខលទ្ធផល ។',
      });
    } else if (inner.includes('-')) {
      const flipped = inner.replace('-', '+');
      candidates.push({
        wrongAnswer: `$${flipped}$`,
        wrongSteps: [
          'បម្លែងកន្សោមដោយច្រឡំសញ្ញាដក (-) ទៅជាសញ្ញាបូក (+) ៖',
          `លទ្ធផលគណនាច្រឡំ $= ${flipped}$`,
        ],
        misconception: 'សិស្សច្រឡំសញ្ញាដក (-) ទៅជាសញ្ញាបូក (+) ពេលគណនា ។',
      });
    } else {
      candidates.push({
        wrongAnswer: `$-${inner}$`,
        wrongSteps: [
          'ដាក់សញ្ញាអវិជ្ជមាន (-) ច្រឡំនៅខាងមុខលទ្ធផល ៖',
          `លទ្ធផលគណនាច្រឡំ $= -${inner}$`,
        ],
        misconception: 'សិស្សច្រឡំសញ្ញា (-) នៅខាងមុខលទ្ធផល ។',
      });
    }

    const numMatch = inner.match(/\d+/);
    if (numMatch) {
      const orig = Number(numMatch[0]);
      const plus1 = inner.replace(/\d+/, String(orig + 1));
      const minus1 = inner.replace(/\d+/, String(orig > 1 ? orig - 1 : orig + 2));
      const times2 = inner.replace(/\d+/, String(orig * 2 || 2));
      candidates.push(
        {
          wrongAnswer: `$${plus1}$`,
          wrongSteps: [
            'គណនាមេគុណ ឬតួថេរលើស ១ ឯកតា ៖',
            `លទ្ធផលគណនាច្រឡំ $= ${plus1}$`,
          ],
          misconception: 'សិស្សគណនាមេគុណ ឬតួលេខលើស ១ ឯកតា ។',
        },
        {
          wrongAnswer: `$${minus1}$`,
          wrongSteps: [
            'ភ្លេចតួណាមួយក្នុងរូបមន្ត ធ្វើឱ្យមេគុណខុសពីតម្លៃពិត ៖',
            `លទ្ធផលគណនាច្រឡំ $= ${minus1}$`,
          ],
          misconception: 'សិស្សគណនាមេគុណខុស ឬភ្លេចតួណាមួយក្នុងរូបមន្ត ។',
        },
        {
          wrongAnswer: `$${times2}$`,
          wrongSteps: [
            'ភ្លេចចែកនឹង $2$ (ឬគុណមេគុណលើសនឹង $2$) ៖',
            `លទ្ធផលគណនាច្រឡំ $= ${times2}$`,
          ],
          misconception: 'សិស្សគុណមេគុណលើសនឹង $2$ ដោយភ័ន្តច្រឡំ ។',
        }
      );
    }
  }

  // 8. Universal fallback mistakes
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
          ? [analysisText, `លទ្ធផលដែលសិស្សគណនាច្រឡំ $= ${stripDollars(ans)}$`]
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

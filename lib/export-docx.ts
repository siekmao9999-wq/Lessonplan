import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
  ShadingType,
  ImageRun,
  Math as DocxMath,
  MathRun,
  MathSuperScript,
  MathSubScript,
  MathSubSuperScript,
  MathFraction,
  MathRadical,
} from 'docx';
import { LessonPlanData, Step3Activity, Step3Exercise } from '@/types/lesson-plan';

// Colors (Hex without '#')
const COLOR_PRIMARY = '0284C7'; // Sky-600
const COLOR_PRIMARY_DARK = '0369A1'; // Sky-700
const COLOR_TEXT = '0F172A'; // Slate-900
const COLOR_MUTED = '475569'; // Slate-600
const COLOR_BG_HEADER = 'F1F5F9'; // Slate-100
const COLOR_BG_ACCENT = 'E0F2FE'; // Sky-100
const COLOR_BORDER = '94A3B8'; // Slate-400
const COLOR_BORDER_LIGHT = 'CBD5E1'; // Slate-300
const COLOR_PISA = 'D97706'; // Amber-600
const COLOR_SUCCESS = '15803D'; // Emerald-700

// Helper to convert base64 Data URL or relative URL to Uint8Array for docx embedding
async function fetchImageData(url?: string): Promise<Uint8Array | null> {
  if (!url) return null;
  try {
    if (url.startsWith('data:image/svg+xml')) {
      // SVG is not natively supported as raster in standard docx ImageRun, skip safely
      return null;
    }
    if (url.startsWith('data:image/')) {
      const base64 = url.split(',')[1];
      if (!base64) return null;
      if (typeof window !== 'undefined') {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
      } else {
        return Buffer.from(base64, 'base64');
      }
    }
    // Remote or local asset path
    const res = await fetch(url);
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    return new Uint8Array(arrayBuf);
  } catch (err) {
    console.warn('Could not fetch image for docx export:', err);
    return null;
  }
}

// Normalize literal escaped \n (e.g. from AI JSON strings) without touching LaTeX commands like \neq, \nu, \nabla, \notin
function normalizeRawText(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\\n(?![a-zA-Z])/g, '\n')
    // Convert fill-in-the-blank LaTeX dot commands (\dots\dots..., \ldots, \cdots, \dotfill) into continuous dotted lines
    .replace(/(?:\\{1,2}(?:dots|ldots|cdots|hdots)\s*){2,}/g, (match) => {
      const count = (match.match(/\\{1,2}(?:dots|ldots|cdots|hdots)/g) || []).length;
      return '.'.repeat(Math.max(6, count * 3));
    })
    .replace(/\\{1,2}dotfill\b/g, '....................')
    .replace(/\\{1,2}underline\{\\hspace\{[^}]*\}\}/g, '....................')
    .replace(/\\{1,2}(?:dots|ldots|cdots|hdots)\b/g, '...')
    // Fix malformed degree commands like ^\circC or ^\circF (missing space/braces)
    .replace(/\^\{\s*\\circ\s*\}\s*\\(?:text|mathrm|rm)\{([CFK])\}/g, '°$1')
    .replace(/\^\\circ\s*\\(?:text|mathrm|rm)\{([CFK])\}/g, '°$1')
    .replace(/\^\{\s*\\circ\s*\}\s*([CF])(?![a-zA-Z])/g, '°$1')
    .replace(/\^\\circ\s*([CF])(?![a-zA-Z])/g, '°$1')
    .replace(/\^\{\s*\\circ\s*\}/g, '°')
    .replace(/\^\\circ(?![a-zA-Z])/g, '°')
    .replace(/\\circ(?=[CF](?![a-zA-Z]))/g, '°');
}

// Format LaTeX symbols to standard Unicode MathType characters (Math, Physics, Chemistry, Biology)
function formatMathSymbols(raw: string): string {
  return normalizeRawText(raw)
    // Unwrap text/roman/chemistry/bold macros
    .replace(/\\(?:text|mathrm|mathbf|mathit|mathsf|mathtt|operatorname|ce|rm|bf)\{([^}]*)\}/g, '$1')
    // Blackboard bold sets
    .replace(/\\mathbb\{N\}/g, '\u2115')
    .replace(/\\mathbb\{Z\}/g, '\u2124')
    .replace(/\\mathbb\{Q\}/g, '\u211A')
    .replace(/\\mathbb\{R\}/g, '\u211D')
    .replace(/\\mathbb\{C\}/g, '\u2102')
    .replace(/\\mathbb\{([^}]+)\}/g, '$1')
    // Vectors, bars, angles over letters
    .replace(/\\vec\{([^}]+)\}/g, '$1\u20D7')
    .replace(/\\overrightarrow\{([^}]+)\}/g, '$1\u20D7')
    .replace(/\\overline\{([^}]+)\}/g, '$1\u0304')
    .replace(/\\bar\{([^}]+)\}/g, '$1\u0304')
    .replace(/\\widehat\{([^}]+)\}/g, '\u2220$1')
    .replace(/\\hat\{([^}]+)\}/g, '$1\u0302')
    // Degrees
    .replace(/\\circ\b/g, '\u00B0')
    .replace(/\\degree\b/g, '\u00B0')
    // Arithmetic & algebraic operators
    .replace(/\\times\b/g, ' \u00D7 ')
    .replace(/\\div\b/g, ' \u00F7 ')
    .replace(/\\pm\b/g, ' \u00B1 ')
    .replace(/\\mp\b/g, ' \u2213 ')
    .replace(/\\cdot\b/g, '\u00B7')
    .replace(/\\ast\b/g, '\u2217')
    // Arrows (Math, Chemistry, Biology reactions)
    .replace(/\\rightleftharpoons\b/g, ' \u21CC ')
    .replace(/\\leftrightarrow\b/g, ' \u2194 ')
    .replace(/\\xrightarrow\{([^}]*)\}/g, ' \u2192 ')
    .replace(/\\xleftarrow\{([^}]*)\}/g, ' \u2190 ')
    .replace(/\\implies\b|\\Rightarrow\b/g, ' \u21D2 ')
    .replace(/\\iff\b|\\Leftrightarrow\b/g, ' \u21D4 ')
    .replace(/\\to\b|\\rightarrow\b/g, ' \u2192 ')
    .replace(/\\leftarrow\b/g, ' \u2190 ')
    .replace(/\\uparrow\b/g, '\u2191')
    .replace(/\\downarrow\b/g, '\u2193')
    // Relations & Geometry
    .replace(/\\leq?\b/g, ' \u2264 ')
    .replace(/\\geq?\b/g, ' \u2265 ')
    .replace(/\\neq?\b/g, ' \u2260 ')
    .replace(/\\approx\b/g, ' \u2248 ')
    .replace(/\\equiv\b/g, ' \u2261 ')
    .replace(/\\cong\b/g, ' \u2245 ')
    .replace(/\\sim\b/g, ' \u223C ')
    .replace(/\\propto\b/g, ' \u221D ')
    .replace(/\\angle\b/g, '\u2220')
    .replace(/\\measuredangle\b/g, '\u2221')
    .replace(/\\triangle\b/g, '\u25B3')
    .replace(/\\perp\b/g, ' \u22A5 ')
    .replace(/\\parallel\b/g, ' \u2225 ')
    // Set theory & logic
    .replace(/\\in\b/g, ' \u2208 ')
    .replace(/\\notin\b/g, ' \u2209 ')
    .replace(/\\subseteq\b/g, ' \u2286 ')
    .replace(/\\subset\b/g, ' \u2282 ')
    .replace(/\\cup\b/g, ' \u222A ')
    .replace(/\\cap\b/g, ' \u2229 ')
    .replace(/\\emptyset\b|\\varnothing\b/g, '\u2205')
    .replace(/\\forall\b/g, '\u2200')
    .replace(/\\exists\b/g, '\u2203')
    // Greek letters (Math, Physics, Chemistry, Biology)
    .replace(/\\Delta\b/g, '\u0394')
    .replace(/\\delta\b/g, '\u03B4')
    .replace(/\\alpha\b/g, '\u03B1')
    .replace(/\\beta\b/g, '\u03B2')
    .replace(/\\Gamma\b/g, '\u0393')
    .replace(/\\gamma\b/g, '\u03B3')
    .replace(/\\varepsilon\b|\\epsilon\b/g, '\u03B5')
    .replace(/\\zeta\b/g, '\u03B6')
    .replace(/\\eta\b/g, '\u03B7')
    .replace(/\\Theta\b/g, '\u0398')
    .replace(/\\theta\b/g, '\u03B8')
    .replace(/\\kappa\b/g, '\u03BA')
    .replace(/\\Lambda\b/g, '\u039B')
    .replace(/\\lambda\b/g, '\u03BB')
    .replace(/\\mu\b/g, '\u03BC')
    .replace(/\\nu\b/g, '\u03BD')
    .replace(/\\xi\b/g, '\u03BE')
    .replace(/\\Pi\b/g, '\u03A0')
    .replace(/\\pi\b/g, '\u03C0')
    .replace(/\\rho\b/g, '\u03C1')
    .replace(/\\Sigma\b/g, '\u03A3')
    .replace(/\\sigma\b/g, '\u03C3')
    .replace(/\\tau\b/g, '\u03C4')
    .replace(/\\Phi\b/g, '\u03A6')
    .replace(/\\varphi\b|\\phi\b/g, '\u03C6')
    .replace(/\\chi\b/g, '\u03C7')
    .replace(/\\Psi\b/g, '\u03A8')
    .replace(/\\psi\b/g, '\u03C8')
    .replace(/\\Omega\b/g, '\u03A9')
    .replace(/\\omega\b/g, '\u03C9')
    // Calculus & misc
    .replace(/\\infty\b/g, '\u221E')
    .replace(/\\partial\b/g, '\u2202')
    .replace(/\\nabla\b/g, '\u2207')
    .replace(/\\sum\b/g, '\u2211')
    .replace(/\\prod\b/g, '\u220F')
    .replace(/\\int\b/g, '\u222B')
    // Standard functions
    .replace(/\\(deg|sin|cos|tan|cot|sec|csc|lim|ln|log|exp|max|min)\b/g, '$1')
    // Delimiters
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\left\[/g, '[')
    .replace(/\\right\]/g, ']')
    .replace(/\\left\|/g, '|')
    .replace(/\\right\|/g, '|')
    .replace(/\\left\\\{/g, '{')
    .replace(/\\right\\\}/g, '}')
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}')
    .replace(/\\dots\b|\\ldots\b|\\cdots\b/g, '\u2026')
    // Spacing
    .replace(/\\quad\b/g, '  ')
    .replace(/\\qquad\b/g, '    ')
    .replace(/\\[,;! ]/g, ' ')
    .replace(/\\\\/g, ' ')
    // Clean excess spaces around operators
    .replace(/\s{2,}/g, ' ');
}

// Helper to recursively parse a math formula string into native Word Office Math (OMML) elements
function parseFormulaChildren(rawStr: string): any[] {
  // Pre-normalize degrees, fraction aliases (\dfrac, \tfrac), display/limits modifiers, and text wrappers so ^ and _ parsing stays clean
  let str = normalizeRawText(rawStr)
    .replace(/\\displaystyle\b/g, '')
    .replace(/\\limits\b/g, '')
    .replace(/\\d?frac\b|\\tfrac\b/g, '\\frac')
    .replace(/\\(?:text|mathrm|rm|ce)\{([^}]*)\}/g, '$1')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\left\[/g, '[')
    .replace(/\\right\]/g, ']')
    .replace(/\\left\|/g, '|')
    .replace(/\\right\|/g, '|')
    // Unicode superscript/subscript digits to ^/_ so Word renders them with native OMML scripts
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁰/g, '^0')
    .replace(/¹/g, '^1')
    .replace(/ⁿ/g, '^n')
    .replace(/₀/g, '_0')
    .replace(/₁/g, '_1')
    .replace(/₂/g, '_2')
    .replace(/₃/g, '_3')
    .replace(/₄/g, '_4')
    .replace(/₅/g, '_5')
    .replace(/₆/g, '_6')
    .replace(/₇/g, '_7')
    .replace(/₈/g, '_8')
    .replace(/₉/g, '_9')
    .replace(/ₙ/g, '_n');

  // Convert safe inline slash fractions into \frac{}{} so Word renders native MathType-style stacked fractions
  // while preserving physical/chemical units (m/s, km/h, kg/m^3, mol/L, g/mol, etc.)
  const isPureUnit =
    /^(?:m|km|cm|mm|kg|g|mg|mol|N|J|W|L|mL)\/(?:s|h|min|m|cm|L|mol|kg|g)(?:\^\{?[0-9]+\}?)?$/.test(
      str.trim()
    );
  if (!isPureUnit && str.includes('/')) {
    str = str
      .replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '\\frac{$1}{$2}')
      .replace(
        /\(([^()]+)\)\s*\/\s*([0-9]+|[a-zA-Z](?:\^(?:\{[^}]+\}|[0-9a-zA-Z+-]+))?)/g,
        '\\frac{$1}{$2}'
      )
      .replace(
        /(?<![a-zA-Z0-9_\\])([0-9]+|[a-zA-Z](?:\^(?:\{[^}]+\}|[0-9a-zA-Z+-]+))?)\s*\/\s*\(([^()]+)\)/g,
        '\\frac{$1}{$2}'
      )
      .replace(/(?<![a-zA-Z0-9_.\\\/])(\d{1,3})\s*\/\s*(\d{1,3})(?![a-zA-Z0-9_.\/])/g, '\\frac{$1}{$2}');
  }

  const elements: any[] = [];
  let i = 0;

  function readBraced(startIndex: number): { content: string; nextIndex: number } | null {
    if (str[startIndex] !== '{') return null;
    let depth = 1;
    let j = startIndex + 1;
    while (j < str.length && depth > 0) {
      if (str[j] === '{') depth++;
      else if (str[j] === '}') depth--;
      j++;
    }
    if (depth === 0) {
      return { content: str.substring(startIndex + 1, j - 1), nextIndex: j };
    }
    return null;
  }

  function readBracketed(startIndex: number): { content: string; nextIndex: number } | null {
    if (str[startIndex] !== '[') return null;
    let depth = 1;
    let j = startIndex + 1;
    while (j < str.length && depth > 0) {
      if (str[j] === '[') depth++;
      else if (str[j] === ']') depth--;
      j++;
    }
    if (depth === 0) {
      return { content: str.substring(startIndex + 1, j - 1), nextIndex: j };
    }
    return null;
  }

  while (i < str.length) {
    // 1. Fractions \frac{num}{den}
    if (str.startsWith('\\frac', i)) {
      let j = i + 5;
      while (j < str.length && (str[j] === ' ' || str[j] === '\t')) j++;
      const numRes = readBraced(j);
      if (numRes) {
        j = numRes.nextIndex;
        while (j < str.length && (str[j] === ' ' || str[j] === '\t')) j++;
        const denRes = readBraced(j);
        if (denRes) {
          elements.push(
            new MathFraction({
              numerator: parseFormulaChildren(numRes.content),
              denominator: parseFormulaChildren(denRes.content),
            })
          );
          i = denRes.nextIndex;
          continue;
        }
      }
    }

    // 2. Radicals \sqrt[n]{rad} or \sqrt{rad}
    if (str.startsWith('\\sqrt', i)) {
      let j = i + 5;
      while (j < str.length && (str[j] === ' ' || str[j] === '\t')) j++;
      let degRes: { content: string; nextIndex: number } | null = null;
      if (str[j] === '[') {
        degRes = readBracketed(j);
        if (degRes) {
          j = degRes.nextIndex;
          while (j < str.length && (str[j] === ' ' || str[j] === '\t')) j++;
        }
      }
      const radRes = readBraced(j);
      if (radRes) {
        elements.push(
          new MathRadical({
            children: parseFormulaChildren(radRes.content),
            ...(degRes ? { degree: parseFormulaChildren(degRes.content) } : {}),
          })
        );
        i = radRes.nextIndex;
        continue;
      }
    }

    // 3. Base token with potential superscript (^) and/or subscript (_)
    // Supports parenthesized groups (x+1)^2 / (OH)_2, numeric bases 10^3 / 2^5, and letters/symbols x^2, H_2O, Fe^{2+}, \pi^2
    let base: string | null = null;
    let tokenEnd = i;

    if (str[i] === '(') {
      let pDepth = 1;
      let k = i + 1;
      while (k < str.length && pDepth > 0) {
        if (str[k] === '(') pDepth++;
        else if (str[k] === ')') pDepth--;
        k++;
      }
      if (pDepth === 0) {
        base = str.substring(i, k);
        tokenEnd = k;
      }
    } else if (str[i] === '[') {
      const br = readBracketed(i);
      if (br) {
        base = str.substring(i, br.nextIndex);
        tokenEnd = br.nextIndex;
      }
    } else if (str[i] === '\\') {
      const cmdMatch = str.substring(i).match(/^(\\[a-zA-Z]+)/);
      if (cmdMatch && cmdMatch[1] !== '\\frac' && cmdMatch[1] !== '\\sqrt') {
        base = cmdMatch[1];
        tokenEnd = i + cmdMatch[1].length;
      }
    } else if (/[0-9]/.test(str[i])) {
      let k = i;
      while (k < str.length && /[0-9.]/.test(str[k])) k++;
      base = str.substring(i, k);
      tokenEnd = k;
    } else if (/[a-zA-Z]/.test(str[i])) {
      // Keep known trig/log functions together if followed by ^ or _, otherwise attach script to single letter (handles CO_2, H_2SO_4, x^2, v_0)
      const fnMatch = str.substring(i).match(/^(sin|cos|tan|cot|sec|csc|log|ln|lim|exp)(?=[\^_])/);
      if (fnMatch) {
        base = fnMatch[1];
        tokenEnd = i + fnMatch[1].length;
      } else {
        base = str[i];
        tokenEnd = i + 1;
      }
    }

    if (base !== null && tokenEnd < str.length && (str[tokenEnd] === '^' || str[tokenEnd] === '_')) {
      let sub: string | null = null;
      let sup: string | null = null;
      let cur = tokenEnd;

      for (let step = 0; step < 2; step++) {
        if (cur < str.length && str[cur] === '^' && sup === null) {
          cur++;
          if (str[cur] === '{') {
            const b = readBraced(cur);
            if (b) {
              sup = b.content;
              cur = b.nextIndex;
            }
          } else {
            const m = str.substring(cur).match(/^([+-]?[0-9]+[+-]?|[a-zA-Z][+-]?|[+-])/);
            if (m) {
              sup = m[1];
              cur += m[1].length;
            }
          }
        } else if (cur < str.length && str[cur] === '_' && sub === null) {
          cur++;
          if (str[cur] === '{') {
            const b = readBraced(cur);
            if (b) {
              sub = b.content;
              cur = b.nextIndex;
            }
          } else {
            const m = str.substring(cur).match(/^([0-9]+|[a-zA-Z])/);
            if (m) {
              sub = m[1];
              cur += m[1].length;
            }
          }
        }
      }

      const baseChildren =
        base.startsWith('(') && base.endsWith(')')
          ? [new MathRun('('), ...parseFormulaChildren(base.slice(1, -1)), new MathRun(')')]
          : base.startsWith('[') && base.endsWith(']')
            ? [new MathRun('['), ...parseFormulaChildren(base.slice(1, -1)), new MathRun(']')]
            : [new MathRun(formatMathSymbols(base))];

      if (sub && sup) {
        elements.push(
          new MathSubSuperScript({
            children: baseChildren,
            subScript: parseFormulaChildren(sub),
            superScript: parseFormulaChildren(sup),
          })
        );
        i = cur;
        continue;
      } else if (sup) {
        elements.push(
          new MathSuperScript({
            children: baseChildren,
            superScript: parseFormulaChildren(sup),
          })
        );
        i = cur;
        continue;
      } else if (sub) {
        elements.push(
          new MathSubScript({
            children: baseChildren,
            subScript: parseFormulaChildren(sub),
          })
        );
        i = cur;
        continue;
      }
    }

    // Normal text chunk: consume until next special structure (\frac, \sqrt, or token followed by ^ or _)
    let nextSpecial = str.length;
    for (let c = i + 1; c < str.length; c++) {
      if (
        str.startsWith('\\frac', c) ||
        str.startsWith('\\sqrt', c) ||
        ((str[c] === '^' || str[c] === '_') && c > i)
      ) {
        if (str[c] === '^' || str[c] === '_') {
          let bStart = c - 1;
          if (str[bStart] === ')') {
            let d = 1;
            while (bStart > i && d > 0) {
              bStart--;
              if (str[bStart] === ')') d++;
              else if (str[bStart] === '(') d--;
            }
          } else if (str[bStart] === ']') {
            let d = 1;
            while (bStart > i && d > 0) {
              bStart--;
              if (str[bStart] === ']') d++;
              else if (str[bStart] === '[') d--;
            }
          } else if (/[0-9.]/.test(str[bStart])) {
            while (bStart > i && /[0-9.]/.test(str[bStart - 1])) {
              bStart--;
            }
          } else if (/[a-zA-Z]/.test(str[bStart])) {
            // Check if preceded by a backslash command like \pi^2 or a trig fn like sin^2
            let cmdStart = bStart;
            while (cmdStart > i && /[a-zA-Z]/.test(str[cmdStart - 1])) cmdStart--;
            const word = str.substring(cmdStart, c);
            if (cmdStart > i && str[cmdStart - 1] === '\\') {
              bStart = cmdStart - 1;
            } else if (/^(sin|cos|tan|cot|sec|csc|log|ln|lim|exp)$/.test(word)) {
              bStart = cmdStart;
            }
          }
          nextSpecial = Math.max(i, bStart);
        } else {
          nextSpecial = c;
        }
        break;
      }
    }

    if (nextSpecial <= i) {
      const ch = str[i];
      if (ch !== '{' && ch !== '}') {
        elements.push(new MathRun(formatMathSymbols(ch)));
      }
      i++;
    } else {
      const slice = formatMathSymbols(str.substring(i, nextSpecial)).replace(/[{}]/g, '');
      if (slice) {
        elements.push(new MathRun(slice));
      }
      i = nextSpecial;
    }
  }

  return elements.length > 0 ? elements : [new MathRun(formatMathSymbols(str).replace(/[{}]/g, ''))];
}

// Convert a LaTeX or MathType formula into native Word Office Math (DocxMath)
export function parseLatexToDocxMath(formula: string): DocxMath {
  let raw = normalizeRawText(formula).trim();
  if (raw.startsWith('$$') && raw.endsWith('$$')) {
    raw = raw.slice(2, -2).trim();
  } else if (raw.startsWith('$') && raw.endsWith('$')) {
    raw = raw.slice(1, -1).trim();
  }

  const children = parseFormulaChildren(raw);
  return new DocxMath({ children });
}

export type ParagraphContentChild = TextRun | DocxMath;

// Convert common plain-text chemistry/biology formulas and reaction equations (H2O, CO2, H2SO4 + 2NaOH -> Na2SO4 + 2H2O) into OMML-ready form
function normalizePlainStemFormula(expr: string): string {
  let out = expr
    .replace(/<->|<=>/g, ' \\rightleftharpoons ')
    .replace(/->/g, ' \\rightarrow ');

  // Single chemical formula without underscores
  if (/^(?:[A-Z][a-z]?\d*|\([A-Z][a-z]?\d*\)\d*)+$/.test(out) && /\d/.test(out)) {
    return out.replace(/([A-Za-z\)])(\d+)/g, '$1_{$2}');
  }

  // Chemical formulas embedded inside a reaction equation (e.g. 6CO2 + 6H2O -> C6H12O6 + 6O2)
  out = out.replace(
    /\b(\d*)(H2O|CO2|H2SO4|HNO3|Na2SO4|HCl|NaOH|NaCl|CaCO3|C6H12O6|O2|N2|H2|Cl2|NH3|CH4|SO2|NO2|Fe2O3|Ca\(OH\)2|MgO|CuSO4)\b/g,
    (_m, coeff, chem) => `${coeff}${chem.replace(/([A-Za-z\)])(\d+)/g, '$1_{$2}')}`
  );

  return out;
}

// Helper to format non-$ text: identify standalone formulas, inequalities, temperatures, chemical formulas, powers, and variables
function processPlainSegment(
  rawText: string,
  defaultFont: string,
  defaultSize: number,
  defaultColor: string,
  options: { bold?: boolean; italics?: boolean }
): ParagraphContentChild[] {
  const text = normalizeRawText(rawText);
  if (!text) return [];

  const lines = text.split('\n');
  const results: ParagraphContentChild[] = [];

  // Unified STEM MathType regex covering:
  // 1. Equations & chained inequalities (including signed numbers & temperatures): -6°C < -2°C < +3°C < +28°C, +4 > +1, -5 < -2, 2x + 3 = 7
  // 2. Factored products & functions: (x + 1)(x - 1), A(-3), B(+2), f(x), 4(x - 5)
  // 3. Powers & subscripts: 2x^2, 10^{-3}, a_n, H_2O, Fe^{2+}, m/s^2, cm^2
  // 4. Arithmetic/algebraic expressions with operators: ab + a + b + 1, x + 3, 5 × 4
  // 5. Temperatures & signed numbers: -6°C, +28°C, -5, +4
  // 6. Common plain chemical formulas: H2O, CO2, H2SO4, O2, N2, NH3, CaCO3, C6H12O6, NaOH, HCl, CH4, Fe2O3, SO2, NO2
  // 7. Standalone math variables (strictly not preceded by backslash or English word chars): x, y, z, t, a, b, c, n, P, Q, R
  const standaloneMathRegex =
    /(?:[+\-]?[0-9a-zA-Z°\(\)]+(?:[0-9a-zA-Z\s°\(\)\[\]\{\}\+\-\*\/\^\_\.\,\×\÷\±\√\=\<\>\≤\≥\≠\≈]*(?:=|<|>|≤|≥|≠|≈)[0-9a-zA-Z\s°\(\)\[\]\{\}\+\-\*\/\^\_\.\,\×\÷\±\√\=\<\>\≤\≥\≠\≈]*)+[0-9a-zA-Z°CF\)\]\}]+|\([a-zA-Z0-9\s\+\-]+\)\([a-zA-Z0-9\s\+\-]+\)|[0-9]*[a-zA-Z]\([+\-]?[a-zA-Z0-9\s\+\-\.,]+\)|[+\-]?[0-9a-zA-Z\)]+\^(?:\{[^}]+\}|[+-]?[0-9a-zA-Z]+)|[a-zA-Z]+_(?:\{[^}]+\}|[0-9a-zA-Z]+)|\b(?:H2O|CO2|H2SO4|HNO3|HCl|NaOH|NaCl|CaCO3|C6H12O6|O2|N2|H2|Cl2|NH3|CH4|SO2|NO2|Fe2O3|Ca\(OH\)2|MgO|CuSO4)\b|[+\-]\d+(?:\.\d+)?(?:°[CF])?|\d+(?:\.\d+)?°[CF]|\b[0-9a-zA-Z\(\)]+(?:\s*[\+\-\*\/\×\÷\±]\s*[0-9a-zA-Z\(\)]+)+\b|(?<![\\a-zA-Z])[xyztabcnPQR](?![a-zA-Z]))/g;

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) {
      results.push(new TextRun({ break: 1 }));
    }

    let workingLine = line;

    // Separate bullet or exercise numbering prefix (e.g. "១. ", "4. ", "ក. ", "ខ. ")
    const bulletMatch = workingLine.match(/^(\s*(?:[\u17E0-\u17E90-9]+|[ក-អa-zA-Z])[\.\)]\s*)/);
    if (bulletMatch) {
      results.push(
        new TextRun({
          text: bulletMatch[1],
          font: defaultFont,
          size: defaultSize,
          bold: options.bold,
          italics: options.italics,
          color: defaultColor,
        })
      );
      workingLine = workingLine.slice(bulletMatch[1].length);
    }

    let lastIdx = 0;
    let mathMatch: RegExpExecArray | null;
    standaloneMathRegex.lastIndex = 0;

    while ((mathMatch = standaloneMathRegex.exec(workingLine)) !== null) {
      let tokenStart = mathMatch.index;
      let tokenEnd = standaloneMathRegex.lastIndex;
      let rawToken = mathMatch[0];

      // Trim leading/trailing whitespace and unbalanced outer parentheses so Khmer prose parens stay intact
      while (rawToken.startsWith(' ')) {
        rawToken = rawToken.slice(1);
        tokenStart++;
      }
      while (rawToken.endsWith(' ')) {
        rawToken = rawToken.slice(0, -1);
        tokenEnd--;
      }
      while (rawToken.startsWith('(')) {
        const opens = (rawToken.match(/\(/g) || []).length;
        const closes = (rawToken.match(/\)/g) || []).length;
        if (opens > closes) {
          rawToken = rawToken.slice(1);
          tokenStart++;
        } else {
          break;
        }
      }
      while (rawToken.endsWith(')')) {
        const opens = (rawToken.match(/\(/g) || []).length;
        const closes = (rawToken.match(/\)/g) || []).length;
        if (closes > opens) {
          rawToken = rawToken.slice(0, -1);
          tokenEnd--;
        } else {
          break;
        }
      }

      if (tokenStart > lastIdx) {
        results.push(
          new TextRun({
            text: workingLine.slice(lastIdx, tokenStart),
            font: defaultFont,
            size: defaultSize,
            bold: options.bold,
            italics: options.italics,
            color: defaultColor,
          })
        );
      }

      if (rawToken) {
        results.push(parseLatexToDocxMath(normalizePlainStemFormula(rawToken)));
      }
      lastIdx = tokenEnd;
    }

    if (lastIdx < workingLine.length) {
      results.push(
        new TextRun({
          text: workingLine.slice(lastIdx),
          font: defaultFont,
          size: defaultSize,
          bold: options.bold,
          italics: options.italics,
          color: defaultColor,
        })
      );
    }
  });

  return results;
}

// Convert mixed text (with optional $LaTeX$ delimiters or standalone math/science) to MathType-enhanced paragraph children
export function textToParagraphChildren(
  rawText: string,
  options: {
    bold?: boolean;
    italics?: boolean;
    color?: string;
    size?: number; // half-points (22 = 11pt)
    font?: string;
  } = {}
): ParagraphContentChild[] {
  const normalized = normalizeRawText(rawText);
  if (!normalized) return [];

  // Repair any broken multiline inline $...$ spans where an operator was replaced by newlines
  const text =
    normalized.includes('$') && normalized.includes('\n')
      ? normalized.replace(/(?<!\$)\$(?!\$)([^$\u1780-\u17FF]+?)\$(?!\$)/g, (full, inner: string) => {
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
        })
      : normalized;

  const defaultFont = options.font || 'Khmer OS Siemreap';
  const defaultSize = options.size || 22; // 11pt
  const defaultColor = options.color || COLOR_TEXT;

  // Split on inline $...$ or $$...$$
  const regex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;
  const children: ParagraphContentChild[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const nonMathText = text.slice(lastIndex, match.index);
      children.push(...processPlainSegment(nonMathText, defaultFont, defaultSize, defaultColor, options));
    }

    const rawMath = match[0];
    const mathDocx = parseLatexToDocxMath(rawMath);
    children.push(mathDocx);

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    const trailingText = text.slice(lastIndex);
    children.push(...processPlainSegment(trailingText, defaultFont, defaultSize, defaultColor, options));
  }

  return children;
}

// Retain textToRuns signature for full backward compatibility across all table cells and paragraphs
function textToRuns(
  text: string,
  options: {
    bold?: boolean;
    italics?: boolean;
    color?: string;
    size?: number;
    font?: string;
  } = {}
): any[] {
  return textToParagraphChildren(text, options);
}

// Helper to convert multiline text into paragraphs with bullet / line break handling
function multilineToParagraphs(
  rawText: string,
  options: {
    bold?: boolean;
    color?: string;
    size?: number;
    spacingBefore?: number;
    spacingAfter?: number;
  } = {}
): Paragraph[] {
  const text = normalizeRawText(rawText);
  if (!text) return [new Paragraph({ children: [new TextRun({ text: '' })] })];

  const lines = text.split('\n').filter((l, i, arr) => l.trim().length > 0 || arr.length === 1);
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith('•') || (trimmed.startsWith('- ') && !/^-\s*\d/.test(trimmed));
    const cleanLine = isBullet ? trimmed.replace(/^[•\-]\s*/, '').trim() : line;

    return new Paragraph({
      bullet: isBullet ? { level: 0 } : undefined,
      spacing: {
        before: idx === 0 ? (options.spacingBefore ?? 60) : 40,
        after: idx === lines.length - 1 ? (options.spacingAfter ?? 60) : 40,
      },
      children: [
        ...(isBullet ? [new TextRun({ text: '', font: 'Khmer OS Siemreap' })] : []),
        ...textToParagraphChildren(cleanLine, {
          bold: options.bold,
          color: options.color,
          size: options.size || 21, // 10.5pt
        }),
      ],
    });
  });
}

// Helper for section headings in Word
function createSectionTitle(title: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    border: {
      bottom: {
        color: COLOR_PRIMARY,
        size: 12,
        style: BorderStyle.SINGLE,
      },
    },
    children: [
      new TextRun({
        text: title,
        font: 'Khmer OS Muol Light',
        bold: true,
        size: 24, // 12pt
        color: COLOR_PRIMARY_DARK,
      }),
    ],
  });
}

export async function generateStructuredLessonPlanDocx(plan: LessonPlanData): Promise<Blob> {
  const { teacherInfo, generalInfo, objectives, materials, steps, assessment, selfReflection } = plan;

  // Try to load school logo
  const logoBytes = await fetchImageData(teacherInfo.schoolLogoUrl || '/assets/aistudio/skun_school_logo.png');

  // Try to load step images if available
  const step2ImgBytes = await fetchImageData(steps.step2.imageUrl);
  const step3ImgBytes = await fetchImageData(steps.step3ImageUrl);
  const step4ImgBytes = await fetchImageData(steps.step4.imageUrl);

  // 1. Top Header Table (School on left, Kingdom motto on right)
  const leftHeaderChildren: (Paragraph | Table)[] = [];

  if (logoBytes) {
    leftHeaderChildren.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new ImageRun({
            data: logoBytes,
            transformation: { width: 55, height: 55 },
            type: 'png',
          }),
        ],
      })
    );
  }

  leftHeaderChildren.push(
    new Paragraph({
      children: [
        new TextRun({
          text: teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (NGS)',
          font: 'Khmer OS Muol Light',
          bold: true,
          size: 22,
          color: COLOR_TEXT,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 40, after: 40 },
      children: [
        new TextRun({ text: 'ក្រុមបច្ចេកទេស ៖ ', font: 'Khmer OS Siemreap', size: 20, color: COLOR_MUTED }),
        new TextRun({ text: generalInfo.subject, font: 'Khmer OS Siemreap', bold: true, size: 20, color: COLOR_TEXT }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'គ្រូបង្រៀន ៖ ', font: 'Khmer OS Siemreap', size: 20, color: COLOR_MUTED }),
        new TextRun({ text: teacherInfo.teacherName, font: 'Khmer OS Siemreap', bold: true, size: 20, color: COLOR_TEXT }),
        ...(teacherInfo.phoneNumber
          ? [new TextRun({ text: ` (${teacherInfo.phoneNumber})`, font: 'Khmer OS Siemreap', size: 18, color: COLOR_MUTED })]
          : []),
      ],
    })
  );

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.SINGLE, size: 8, color: COLOR_BORDER_LIGHT },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 60, type: WidthType.PERCENTAGE },
            children: leftHeaderChildren,
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            },
          }),
          new TableCell({
            width: { size: 40, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'ព្រះរាជាណាចក្រកម្ពុជា',
                    font: 'Khmer OS Muol Light',
                    bold: true,
                    size: 22,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 40, after: 40 },
                children: [
                  new TextRun({
                    text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ',
                    font: 'Khmer OS Muol Light',
                    bold: true,
                    size: 19,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '៚ ៚ ៚',
                    font: 'Khmer OS Siemreap',
                    size: 20,
                    color: COLOR_PRIMARY,
                  }),
                ],
              }),
            ],
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            },
          }),
        ],
      }),
    ],
  });

  // 2. Title Block
  const titleParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 60 },
    children: [
      new TextRun({
        text: 'កិច្ចតែងការបង្រៀន',
        font: 'Khmer OS Muol Light',
        bold: true,
        size: 32, // 16pt
        color: COLOR_PRIMARY_DARK,
      }),
    ],
  });

  const subtitleParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
    children: [
      new TextRun({
        text: 'ស្តង់ដារ ៥ ជំហាន (ក្រសួងអប់រំ យុវជន និងកីឡា)',
        font: 'Khmer OS Siemreap',
        bold: true,
        size: 19,
        color: COLOR_MUTED,
      }),
    ],
  });

  // 3. Metadata Grid Table
  const metaRows: TableRow[] = [
    new TableRow({
      children: [
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_HEADER, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ឯកទេស ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.subject, font: 'Khmer OS Siemreap', size: 20 }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_HEADER, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'កម្រិតថ្នាក់ ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.grade, font: 'Khmer OS Siemreap', size: 20 }),
              ],
            }),
          ],
        }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ជំពូក ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.chapter, font: 'Khmer OS Muol Light', size: 20 }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'មេរៀន ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.lessonTitle, font: 'Khmer OS Muol Light', size: 20 }),
              ],
            }),
          ],
        }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({
          columnSpan: 2,
          width: { size: 100, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_ACCENT, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ចំណងជើងរង ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_PRIMARY_DARK }),
                new TextRun({ text: generalInfo.subTopic, bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_TEXT }),
              ],
            }),
          ],
        }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'រយៈពេល ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.duration, font: 'Khmer OS Siemreap', size: 20 }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'កាលបរិច្ឆេទ ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: teacherInfo.date, font: 'Khmer OS Siemreap', size: 20 }),
              ],
            }),
          ],
        }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({
          columnSpan: 2,
          width: { size: 100, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'វិធីសាស្ត្របង្រៀន ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.methodology, font: 'Khmer OS Siemreap', size: 20 }),
              ],
            }),
            new Paragraph({
              spacing: { before: 40 },
              children: [
                new TextRun({ text: 'យុទ្ធវិធីបង្រៀន ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
                new TextRun({ text: generalInfo.strategy, font: 'Khmer OS Siemreap', size: 20 }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  const metaTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER_LIGHT },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER_LIGHT },
      left: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER_LIGHT },
      right: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER_LIGHT },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER_LIGHT },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER_LIGHT },
    },
    rows: metaRows,
  });

  // 4. Section I: Objectives
  const objectivesParagraphs: Paragraph[] = [
    createSectionTitle('I. វត្ថុបំណងមេរៀន (Lesson Objectives)'),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [new TextRun({ text: '១. ចំណេះដឹង (Knowledge) ៖', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_PRIMARY_DARK })],
    }),
    ...objectives.knowledge.map(
      (k) =>
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: textToRuns(k, { size: 20 }),
        })
    ),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [new TextRun({ text: '២. បំណិន (Skills) ៖', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_PRIMARY_DARK })],
    }),
    ...objectives.skills.map(
      (s) =>
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: textToRuns(s, { size: 20 }),
        })
    ),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [new TextRun({ text: '៣. ឥរិយាបថ (Attitude) ៖', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_PRIMARY_DARK })],
    }),
    ...objectives.attitude.map(
      (a) =>
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: textToRuns(a, { size: 20 }),
        })
    ),
  ];

  // 5. Section II: Materials
  const materialsParagraphs: Paragraph[] = [
    createSectionTitle('II. សម្ភារៈឧបទេស (Teaching and Learning Materials)'),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [new TextRun({ text: '• សម្ភារៈគ្រូ ៖', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_PRIMARY_DARK })],
    }),
    ...materials.teacherMaterials.map(
      (m) =>
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: textToRuns(m, { size: 20 }),
        })
    ),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [new TextRun({ text: '• សម្ភារៈសិស្ស ៖', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_PRIMARY_DARK })],
    }),
    ...materials.studentMaterials.map(
      (s) =>
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: textToRuns(s, { size: 20 }),
        })
    ),
  ];

  // 6. Section III: 5 Steps Teaching Process Table
  const tableBorderConfig = {
    top: { style: BorderStyle.SINGLE, size: 8, color: COLOR_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 8, color: COLOR_BORDER },
    left: { style: BorderStyle.SINGLE, size: 8, color: COLOR_BORDER },
    right: { style: BorderStyle.SINGLE, size: 8, color: COLOR_BORDER },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER_LIGHT },
    insideVertical: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER_LIGHT },
  };

  const teachingRows: TableRow[] = [
    // Header Row
    new TableRow({
      tableHeader: true,
      children: [
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_HEADER, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'សកម្មភាពគ្រូ', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_TEXT })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 34, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_HEADER, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'ជំហានបង្រៀន និងខ្លឹមសារមេរៀន', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_TEXT })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_HEADER, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'សកម្មភាពសិស្ស', bold: true, font: 'Khmer OS Siemreap', size: 21, color: COLOR_TEXT })],
            }),
          ],
        }),
      ],
    }),

    // Step 1: Administration
    new TableRow({
      children: [
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: multilineToParagraphs(steps.step1.teacherActivity),
        }),
        new TableCell({
          width: { size: 34, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ជំហានទី១៖ រដ្ឋបាលថ្នាក់ ', bold: true, font: 'Khmer OS Muol Light', size: 20, color: COLOR_PRIMARY_DARK }),
                new TextRun({ text: `(${steps.step1.time})`, font: 'Khmer OS Siemreap', bold: true, size: 19, color: COLOR_MUTED }),
              ],
            }),
            ...multilineToParagraphs(steps.step1.content, { spacingBefore: 60 }),
          ],
        }),
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: multilineToParagraphs(steps.step1.studentActivity),
        }),
      ],
    }),

    // Step 2: Review Old Lesson
    new TableRow({
      children: [
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: [
            ...multilineToParagraphs(steps.step2.teacherActivity),
            ...(steps.step2.exercises && steps.step2.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 80, after: 30 },
                    children: [new TextRun({ text: '✏️ ប្រធានសំណួរ/លំហាត់រំឭក (គ្រូដាក់) ៖', bold: true, font: 'Khmer OS Siemreap', size: 19, color: COLOR_PRIMARY_DARK })],
                  }),
                  ...steps.step2.exercises.map(
                    (ex) =>
                      new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 20 },
                        children: textToRuns(ex.split('\n')[0] || ex, { size: 19 }),
                      })
                  ),
                ]
              : []),
          ],
        }),
        new TableCell({
          width: { size: 34, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ជំហានទី២៖ រំឭកមេរៀនចាស់ ', bold: true, font: 'Khmer OS Muol Light', size: 20, color: COLOR_PRIMARY_DARK }),
                new TextRun({ text: `(${steps.step2.time})`, font: 'Khmer OS Siemreap', bold: true, size: 19, color: COLOR_MUTED }),
              ],
            }),
            ...multilineToParagraphs(steps.step2.content, { spacingBefore: 60 }),
            ...(step2ImgBytes
              ? [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 80, after: 40 },
                    children: [
                      new ImageRun({
                        data: step2ImgBytes,
                        transformation: { width: 180, height: 100 },
                        type: 'png',
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: `🔍 ${steps.step2.imageCaption || 'ដ្យាក្រាមរំលឹកមេរៀនចាស់'}`,
                        font: 'Khmer OS Siemreap',
                        italics: true,
                        size: 18,
                        color: COLOR_MUTED,
                      }),
                    ],
                  }),
                ]
              : []),
            ...(steps.step2.exercises && steps.step2.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 100, after: 40 },
                    children: [new TextRun({ text: '📝 លំហាត់រំលឹកមេរៀន (ប្រធាន & ដំណោះស្រាយ) ៖', bold: true, font: 'Khmer OS Siemreap', size: 20, color: COLOR_PRIMARY_DARK })],
                  }),
                  ...steps.step2.exercises.map(
                    (ex, i) =>
                      new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 30 },
                        children: textToRuns(ex, { size: 19 }),
                      })
                  ),
                ]
              : []),
          ],
        }),
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: [
            ...multilineToParagraphs(steps.step2.studentActivity),
            ...(steps.step2.exercises && steps.step2.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 80, after: 30 },
                    children: [new TextRun({ text: '💡 គន្លឹះ និងចម្លើយរំឭក (សិស្សឆ្លើយ និងកត់ត្រា) ៖', bold: true, font: 'Khmer OS Siemreap', size: 19, color: COLOR_SUCCESS })],
                  }),
                  ...steps.step2.exercises.map(
                    (ex) => {
                      const lines = ex.split('\n');
                      const answerPart = lines.slice(1).join(' ') || lines[0];
                      return new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 20 },
                        children: textToRuns(answerPart, { size: 19, color: COLOR_SUCCESS }),
                      });
                    }
                  ),
                ]
              : []),
          ],
        }),
      ],
    }),

    // Step 3 Main Banner
    new TableRow({
      children: [
        new TableCell({
          columnSpan: 3,
          width: { size: 100, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_BG_ACCENT, type: ShadingType.CLEAR },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'ជំហានទី៣',
                  bold: true,
                  font: 'Khmer OS Muol Light',
                  size: 24,
                  color: COLOR_TEXT,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: `ខ្លឹមសារមេរៀនថ្មី (${steps.step3?.[0]?.time || '៦០នាទី'})`,
                  bold: true,
                  font: 'Khmer OS Muol Light',
                  size: 22,
                  color: COLOR_PRIMARY_DARK,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: generalInfo.chapter ? `${generalInfo.chapter}៖ ${generalInfo.lessonTitle}` : generalInfo.lessonTitle,
                  bold: true,
                  font: 'Khmer OS Muol Light',
                  size: 22,
                  color: COLOR_TEXT,
                }),
              ],
            }),
            ...(generalInfo.subTopic
              ? [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: generalInfo.subTopic,
                        bold: true,
                        font: 'Khmer OS Siemreap',
                        size: 20,
                        color: COLOR_PRIMARY_DARK,
                      }),
                    ],
                  }),
                ]
              : []),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 30, after: 50 },
              children: [
                new TextRun({
                  text: `(វិធីសាស្ត្រ ៖ ${generalInfo.methodology} | យុទ្ធវិធី ៖ ${generalInfo.strategy})`,
                  font: 'Khmer OS Siemreap',
                  size: 19,
                  color: COLOR_MUTED,
                }),
              ],
            }),
            ...(step3ImgBytes
              ? [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 80, after: 40 },
                    children: [
                      new ImageRun({
                        data: step3ImgBytes,
                        transformation: { width: 220, height: 110 },
                        type: 'png',
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: `🔍 ${steps.step3ImageCaption || 'ដ្យាក្រាមមេរៀនថ្មី'}`,
                        font: 'Khmer OS Siemreap',
                        italics: true,
                        size: 18,
                        color: COLOR_MUTED,
                      }),
                    ],
                  }),
                ]
              : []),
          ],
        }),
      ],
    }),

    // Step 3 Sub-Activities Rows
    ...steps.step3.map((act, idx) => {
      const actEx = act.exercise || steps.step3Exercises?.[idx];
      return new TableRow({
        children: [
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              ...multilineToParagraphs(act.teacherActivity),
              ...(actEx
                ? [
                    new Paragraph({
                      spacing: { before: 80, after: 30 },
                      children: [
                        new TextRun({
                          text: `✏️ ប្រធានលំហាត់ (គ្រូដាក់ - ${actEx.title}) ៖`,
                          bold: true,
                          font: 'Khmer OS Siemreap',
                          size: 19,
                          color: COLOR_PRIMARY_DARK,
                        }),
                        ...(actEx.isPisa
                          ? [new TextRun({ text: ' [⭐ PISA]', bold: true, font: 'Khmer OS Siemreap', size: 17, color: COLOR_PISA })]
                          : []),
                      ],
                    }),
                    ...multilineToParagraphs(actEx.question, { size: 19 }),
                  ]
                : []),
            ],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: `សកម្មភាពទី ${idx + 1} ៖ `, bold: true, font: 'Khmer OS Muol Light', size: 20, color: COLOR_PRIMARY_DARK }),
                  new TextRun({ text: `(${act.time})`, font: 'Khmer OS Siemreap', bold: true, size: 19, color: COLOR_MUTED }),
                ],
              }),
              new Paragraph({
                spacing: { before: 40, after: 40 },
                children: [new TextRun({ text: act.activityTitle, bold: true, font: 'Khmer OS Siemreap', size: 20, color: COLOR_TEXT })],
              }),
              ...multilineToParagraphs(act.content, { spacingBefore: 40 }),
              ...(actEx
                ? [
                    new Paragraph({
                      spacing: { before: 80, after: 30 },
                      children: [
                        new TextRun({ text: `✏️ ${actEx.title} `, bold: true, font: 'Khmer OS Siemreap', size: 20, color: COLOR_PRIMARY_DARK }),
                        ...(actEx.isPisa
                          ? [new TextRun({ text: ' [⭐ ស្តង់ដារ PISA]', bold: true, font: 'Khmer OS Siemreap', size: 18, color: COLOR_PISA })]
                          : []),
                      ],
                    }),
                    new Paragraph({
                      spacing: { after: 30 },
                      children: textToRuns(actEx.question, { size: 20 }),
                    }),
                    ...(actEx.solutionHint
                      ? [
                          new Paragraph({
                            spacing: { before: 40 },
                            children: [
                              new TextRun({ text: '💡 គន្លឹះ & ជំហានដោះស្រាយ ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 19, color: COLOR_SUCCESS }),
                              ...textToRuns(actEx.solutionHint, { size: 19, color: COLOR_SUCCESS }),
                            ],
                          }),
                        ]
                      : []),
                  ]
                : []),
            ],
          }),
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              ...multilineToParagraphs(act.studentActivity),
              ...(actEx && actEx.solutionHint
                ? [
                    new Paragraph({
                      spacing: { before: 80, after: 30 },
                      children: [
                        new TextRun({
                          text: `💡 គន្លឹះ & ជំហានដោះស្រាយ (សិស្សអនុវត្ត - ${actEx.title}) ៖`,
                          bold: true,
                          font: 'Khmer OS Siemreap',
                          size: 19,
                          color: COLOR_SUCCESS,
                        }),
                      ],
                    }),
                    ...multilineToParagraphs(actEx.solutionHint, { size: 19, color: COLOR_SUCCESS }),
                  ]
                : []),
            ],
          }),
        ],
      });
    }),

    // Step 4: Reinforcement & Knowledge Consolidation
    new TableRow({
      children: [
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: [
            ...multilineToParagraphs(steps.step4.teacherActivity),
            ...(steps.step4.exercises && steps.step4.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 80, after: 30 },
                    children: [new TextRun({ text: '✏️ ប្រធានលំហាត់ពង្រឹងចំណេះដឹង (គ្រូដាក់) ៖', bold: true, font: 'Khmer OS Siemreap', size: 19, color: COLOR_PRIMARY_DARK })],
                  }),
                  ...steps.step4.exercises.map(
                    (ex) => {
                      const firstLine = ex.split('\n')[0] || ex;
                      return new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 20 },
                        children: textToRuns(firstLine, { size: 19 }),
                      });
                    }
                  ),
                ]
              : []),
          ],
        }),
        new TableCell({
          width: { size: 34, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ជំហានទី៤៖ ពង្រឹងចំណេះដឹង ', bold: true, font: 'Khmer OS Muol Light', size: 20, color: COLOR_PRIMARY_DARK }),
                new TextRun({ text: `(${steps.step4.time})`, font: 'Khmer OS Siemreap', bold: true, size: 19, color: COLOR_MUTED }),
              ],
            }),
            ...multilineToParagraphs(steps.step4.content, { spacingBefore: 60 }),
            ...(step4ImgBytes
              ? [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 80, after: 40 },
                    children: [
                      new ImageRun({
                        data: step4ImgBytes,
                        transformation: { width: 180, height: 100 },
                        type: 'png',
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: `🔍 ${steps.step4.imageCaption || 'ដ្យាក្រាមពង្រឹងចំណេះដឹង'}`,
                        font: 'Khmer OS Siemreap',
                        italics: true,
                        size: 18,
                        color: COLOR_MUTED,
                      }),
                    ],
                  }),
                ]
              : []),
            ...(steps.step4.exercises && steps.step4.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 100, after: 40 },
                    children: [new TextRun({ text: '🎯 លំហាត់អនុវត្តន៍ពង្រឹងចំណេះដឹង (ប្រធាន & ដំណោះស្រាយ) ៖', bold: true, font: 'Khmer OS Siemreap', size: 20, color: COLOR_PRIMARY_DARK })],
                  }),
                  ...steps.step4.exercises.map(
                    (ex) =>
                      new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 30 },
                        children: textToRuns(ex, { size: 19 }),
                      })
                  ),
                ]
              : []),
          ],
        }),
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: [
            ...multilineToParagraphs(steps.step4.studentActivity),
            ...(steps.step4.exercises && steps.step4.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 80, after: 30 },
                    children: [new TextRun({ text: '💡 គន្លឹះ និងជំហានដោះស្រាយ (សិស្សអនុវត្ត) ៖', bold: true, font: 'Khmer OS Siemreap', size: 19, color: COLOR_SUCCESS })],
                  }),
                  ...steps.step4.exercises.map(
                    (ex) => {
                      const lines = ex.split('\n');
                      const solPart = lines.slice(1).join(' ') || lines[0];
                      return new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 20 },
                        children: textToRuns(solPart, { size: 19, color: COLOR_SUCCESS }),
                      });
                    }
                  ),
                ]
              : []),
          ],
        }),
      ],
    }),

    // Step 5: Homework & Instructions
    new TableRow({
      children: [
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: multilineToParagraphs(steps.step5.teacherActivity),
        }),
        new TableCell({
          width: { size: 34, type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'ជំហានទី៥៖ បណ្ដាំផ្ញើ & កិច្ចការផ្ទះ ', bold: true, font: 'Khmer OS Muol Light', size: 20, color: COLOR_PRIMARY_DARK }),
                new TextRun({ text: `(${steps.step5.time})`, font: 'Khmer OS Siemreap', bold: true, size: 19, color: COLOR_MUTED }),
              ],
            }),
            ...multilineToParagraphs(steps.step5.content, { spacingBefore: 60 }),
            ...(steps.step5.exercises && steps.step5.exercises.length > 0
              ? [
                  new Paragraph({
                    spacing: { before: 100, after: 40 },
                    children: [new TextRun({ text: '📋 ប្រធានកិច្ចការផ្ទះ ៖', bold: true, font: 'Khmer OS Siemreap', size: 20, color: COLOR_PRIMARY_DARK })],
                  }),
                  ...steps.step5.exercises.map(
                    (ex) =>
                      new Paragraph({
                        bullet: { level: 0 },
                        spacing: { after: 30 },
                        children: textToRuns(ex, { size: 19 }),
                      })
                  ),
                ]
              : []),
          ],
        }),
        new TableCell({
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: multilineToParagraphs(steps.step5.studentActivity),
        }),
      ],
    }),
  ];

  const teachingProcessTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorderConfig,
    rows: teachingRows,
  });

  // 7. Section IV: Assessment
  const assessmentParagraphs: Paragraph[] = [
    createSectionTitle('IV. ការវាយតម្លៃ (Assessment)'),
    new Paragraph({
      spacing: { before: 60, after: 40 },
      children: [
        new TextRun({ text: '១. ការវាយតម្លៃដើមទី (Diagnostic) ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
        ...textToParagraphChildren(assessment.diagnostic, { size: 20 }),
      ],
    }),
    new Paragraph({
      spacing: { before: 40, after: 40 },
      children: [
        new TextRun({ text: '២. ការវាយតម្លៃដំណើរការ (Formative) ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
        ...textToParagraphChildren(assessment.formative, { size: 20 }),
      ],
    }),
    new Paragraph({
      spacing: { before: 40, after: 60 },
      children: [
        new TextRun({ text: '៣. ការវាយតម្លៃចុងក្រោយ (Summative) ៖ ', bold: true, font: 'Khmer OS Siemreap', size: 20 }),
        ...textToParagraphChildren(assessment.summative, { size: 20 }),
      ],
    }),
  ];

  // 8. Section V: Reflection (Optional)
  const reflectionParagraphs: Paragraph[] = [];
  if (selfReflection) {
    reflectionParagraphs.push(
      createSectionTitle("V. ការឆ្លុះបញ្ចាំងរបស់គ្រូបង្រៀន (Teacher's Self-Reflection)"),
      new Paragraph({
        spacing: { before: 60, after: 80 },
        children: textToParagraphChildren(selfReflection, {
          italics: true,
          font: 'Khmer OS Siemreap',
          size: 20,
          color: COLOR_MUTED,
        }),
      })
    );
  }

  // 9. Section VI: Official 3-Column Signatures Block (Matching Original Cambodian Standard)
  const signaturesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        children: [
          // Column 1: Head of Technical Team (Left)
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: teacherInfo.date || 'ត្រូវនឹងថ្ងៃទី០៣ ខែវិច្ឆិកា ឆ្នាំ២០២៦',
                    font: 'Khmer OS Siemreap',
                    size: 19,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 40, after: 280 },
                children: [
                  new TextRun({
                    text: 'ប្រធានក្រុមបច្ចេកទេស',
                    font: 'Khmer OS Muol Light',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '....................................',
                    font: 'Arial',
                    size: 18,
                    color: COLOR_BORDER,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 60 },
                children: [
                  new TextRun({
                    text: `ឈ្មោះ ៖ ${teacherInfo.headOfTechnicalTeam || '....................................'}`,
                    font: 'Khmer OS Siemreap',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
            ],
          }),

          // Column 2: Principal Approval (Center)
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'បានឃើញ និងឯកភាព',
                    font: 'Khmer OS Muol Light',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 40, after: 280 },
                children: [
                  new TextRun({
                    text: 'នាយកវិទ្យាល័យ',
                    font: 'Khmer OS Siemreap',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '....................................',
                    font: 'Arial',
                    size: 18,
                    color: COLOR_BORDER,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 60 },
                children: [
                  new TextRun({
                    text: `ឈ្មោះ ៖ ${teacherInfo.principalName || 'ទូច ឃីម'}`,
                    font: 'Khmer OS Siemreap',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
            ],
          }),

          // Column 3: Teacher (Right)
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              ...(teacherInfo.lunarDateKhmer
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: teacherInfo.lunarDateKhmer,
                          font: 'Khmer OS Siemreap',
                          size: 18,
                          color: COLOR_MUTED,
                        }),
                      ],
                    }),
                  ]
                : [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: `ធ្វើនៅ ${teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់'}`,
                          font: 'Khmer OS Siemreap',
                          size: 19,
                          color: COLOR_MUTED,
                        }),
                      ],
                    }),
                  ]),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 20 },
                children: [
                  new TextRun({
                    text: teacherInfo.date || 'ត្រូវនឹងថ្ងៃទី០៤ ខែវិច្ឆិកា ឆ្នាំ២០២៦',
                    font: 'Khmer OS Siemreap',
                    size: 19,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 40, after: 280 },
                children: [
                  new TextRun({
                    text: 'គ្រូបង្រៀន',
                    font: 'Khmer OS Muol Light',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '....................................',
                    font: 'Arial',
                    size: 18,
                    color: COLOR_BORDER,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 60 },
                children: [
                  new TextRun({
                    text: `ឈ្មោះ ៖ ${teacherInfo.teacherName}`,
                    font: 'Khmer OS Siemreap',
                    bold: true,
                    size: 20,
                    color: COLOR_TEXT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // Build the complete docx document
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Khmer OS Siemreap',
            size: 22, // 11pt
            color: COLOR_TEXT,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 in
              bottom: 720,
              left: 900, // ~0.62 in
              right: 900,
            },
          },
        },
        children: [
          headerTable,
          titleParagraph,
          subtitleParagraph,
          metaTable,
          ...objectivesParagraphs,
          ...materialsParagraphs,
          createSectionTitle('III. ដំណើរការបង្រៀន និងរៀន (Teaching and Learning Process)'),
          teachingProcessTable,
          ...assessmentParagraphs,
          ...reflectionParagraphs,
          new Paragraph({ spacing: { before: 200 } }),
          signaturesTable,
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// Download trigger function for the browser
export async function downloadLessonPlanDocx(plan: LessonPlanData, customFilename?: string): Promise<void> {
  const blob = await generateStructuredLessonPlanDocx(plan);
  const cleanSubject = (plan.generalInfo.subject || 'មេរៀន').replace(/[/\\?%*:|"<>]/g, '_');
  const cleanGrade = (plan.generalInfo.grade || '').replace(/[/\\?%*:|"<>]/g, '_');
  const cleanTopic = (plan.generalInfo.subTopic || plan.generalInfo.lessonTitle || '').slice(0, 30).replace(/[/\\?%*:|"<>]/g, '_');

  const filename = customFilename || `កិច្ចតែងការ_${cleanSubject}_${cleanGrade}_${cleanTopic}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

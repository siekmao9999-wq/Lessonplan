import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

function readBraceGroup(str: string, startIdx: number): { content: string; endIdx: number } | null {
  if (str[startIdx] !== '{') return null
  let depth = 0
  for (let i = startIdx; i < str.length; i++) {
    if (str[i] === '{' && str[i - 1] !== '\\') depth++
    else if (str[i] === '}' && str[i - 1] !== '\\') {
      depth--
      if (depth === 0) {
        return { content: str.slice(startIdx + 1, i), endIdx: i + 1 }
      }
    }
  }
  return null
}

function replaceLatexFractions(input: string): string {
  let result = input
  const fracRegex = /\\(?:d|t)?frac\s*/g
  let match: RegExpExecArray | null
  let safety = 0
  while ((match = fracRegex.exec(result)) !== null && safety < 50) {
    safety++
    const start = match.index
    let cursor = start + match[0].length
    const num = readBraceGroup(result, cursor)
    if (!num) continue
    cursor = num.endIdx
    while (cursor < result.length && /\s/.test(result[cursor])) cursor++
    const den = readBraceGroup(result, cursor)
    if (!den) continue

    const cleanNum = replaceLatexFractions(num.content).trim()
    const cleanDen = replaceLatexFractions(den.content).trim()
    const isSimple = (s: string) => /^(?:\\infty|\\pi|[a-zA-Z0-9α-ωΑ-Ω∞π]+)$/.test(s)
    const formatted =
      isSimple(cleanNum) && isSimple(cleanDen)
        ? `${cleanNum}/${cleanDen}`
        : `(${cleanNum})/(${cleanDen})`

    result = result.slice(0, start) + formatted + result.slice(den.endIdx)
    fracRegex.lastIndex = start + formatted.length
  }
  return result
}

function replaceLatexSqrt(input: string): string {
  let result = input
  const sqrtRegex = /\\sqrt\s*/g
  let match: RegExpExecArray | null
  let safety = 0
  while ((match = sqrtRegex.exec(result)) !== null && safety < 50) {
    safety++
    const start = match.index
    let cursor = start + match[0].length
    let degree = ''
    if (result[cursor] === '[') {
      const closeBracket = result.indexOf(']', cursor + 1)
      if (closeBracket !== -1) {
        degree = result.slice(cursor + 1, closeBracket).trim()
        cursor = closeBracket + 1
        while (cursor < result.length && /\s/.test(result[cursor])) cursor++
      }
    }
    const radicand = readBraceGroup(result, cursor)
    if (!radicand) continue
    const cleanRad = radicand.content.trim()
    const prefix = degree === '3' ? '∛' : degree === '4' ? '∜' : degree ? `${toSuperscript(degree)}√` : '√'
    const formatted = /^[\w\d]+$/.test(cleanRad) ? `${prefix}${cleanRad}` : `${prefix}(${cleanRad})`
    result = result.slice(0, start) + formatted + result.slice(radicand.endIdx)
    sqrtRegex.lastIndex = start + formatted.length
  }
  return result
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  'n': 'ⁿ', 'i': 'ⁱ',
}

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ',
  'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ', 'o': 'ₒ',
  'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ',
  'v': 'ᵥ', 'x': 'ₓ',
}

function toSuperscript(text: string): string {
  if ([...text].every((ch) => ch in SUPERSCRIPT_MAP)) {
    return [...text].map((ch) => SUPERSCRIPT_MAP[ch]).join('')
  }
  return `^(${text})`
}

function toSubscript(text: string): string {
  if ([...text].every((ch) => ch in SUBSCRIPT_MAP)) {
    return [...text].map((ch) => SUBSCRIPT_MAP[ch]).join('')
  }
  return `_${text}`
}

type LatexReplacement = string | ((match: string, ...groups: string[]) => string)

const LATEX_SYMBOL_MAP: [RegExp, LatexReplacement][] = [
  [/\\displaystyle\b/g, ''],
  [/\\(?:left|right)\b/g, ''],
  [/\\(?:quad|qquad)\b/g, ' '],
  [/\\[,:;!]/g, ' '],
  [/\\mathbb\{([A-Z])\}/g, (_, ch: string) => ({ R: 'ℝ', Z: 'ℤ', Q: 'ℚ', N: 'ℕ', C: 'ℂ', P: 'ℙ', E: '𝔼' }[ch] || ch)],
  [/\\(?:text|mathrm|mathbf|mathit|operatorname|mathcal)\{([^{}]*)\}/g, '$1'],
  [/\\pmod\{([^{}]*)\}/g, ' (mod $1)'],
  [/\\bmod\b/g, ' mod '],
  [/\\vec\{([^{}]*)\}/g, '$1⃗'],
  [/\\(?:overline|bar)\{([^{}]*)\}/g, '$1\u0304'],
  [/\\hat\{([^{}]*)\}/g, '$1\u0302'],
  [/\\tilde\{([^{}]*)\}/g, '$1\u0303'],
  [/\\Delta\b/g, 'Δ'],
  [/\\delta\b/g, 'δ'],
  [/\\infty\b/g, '∞'],
  [/\\pi\b/g, 'π'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\gamma\b/g, 'γ'],
  [/\\theta\b/g, 'θ'],
  [/\\(?:varphi|phi)\b/g, 'φ'],
  [/\\sigma\b/g, 'σ'],
  [/\\mu\b/g, 'μ'],
  [/\\lambda\b/g, 'λ'],
  [/\\omega\b/g, 'ω'],
  [/\\Omega\b/g, 'Ω'],
  [/\\(?:leq|le)\b/g, '≤'],
  [/\\(?:geq|ge)\b/g, '≥'],
  [/\\(?:neq|ne)\b/g, '≠'],
  [/\\pm\b/g, '±'],
  [/\\mp\b/g, '∓'],
  [/\\times\b/g, '×'],
  [/\\div\b/g, '÷'],
  [/\\cdot\b/g, '·'],
  [/\\approx\b/g, '≈'],
  [/\\equiv\b/g, '≡'],
  [/\\sim\b/g, '~'],
  [/\\propto\b/g, '∝'],
  [/\\perp\b/g, '⊥'],
  [/\\parallel\b/g, '∥'],
  [/\\angle\b/g, '∠'],
  [/\\triangle\b/g, '△'],
  [/\\forall\b/g, '∀'],
  [/\\exists\b/g, '∃'],
  [/\\notin\b/g, '∉'],
  [/\\in\b/g, '∈'],
  [/\\subseteq\b/g, '⊆'],
  [/\\subset\b/g, '⊂'],
  [/\\cup\b/g, '∪'],
  [/\\cap\b/g, '∩'],
  [/\\setminus\b/g, '\\'],
  [/\\(?:emptyset|varnothing)\b/g, '∅'],
  [/\\land\b/g, '∧'],
  [/\\lor\b/g, '∨'],
  [/\\neg\b/g, '¬'],
  [/\\(?:Rightarrow|implies)\b/g, '⇒'],
  [/\\(?:Leftrightarrow|iff)\b/g, '⇔'],
  [/\\(?:rightarrow|to)\b/g, '→'],
  [/\\leftarrow\b/g, '←'],
  [/\\circ\b/g, '°'],
  [/\\(?:ldots|cdots|dots)\b/g, '...'],
  [/([a-zA-Z0-9)])\\(sin|cos|tan|cot|sec|csc|ln|log|exp|gcd|lcm|lim|min|max)\b/g, '$1 $2'],
  [/\\(?:sin|cos|tan|cot|sec|csc|ln|log|exp|gcd|lcm|lim|min|max)\b/g, (m: string) => m.slice(1)],
  [/\\int\b/g, '∫'],
  [/\\sum\b/g, 'Σ'],
  [/\\prod\b/g, 'Π'],
]

export function formatLatexForPlainText(input: string): string {
  if (!input) return ''
  let s = input

  // Strip math delimiters
  s = s.replace(/\$\$/g, '').replace(/\$/g, '')
  s = s.replace(/\\\(|\\\)|\\\[|\\\]/g, '')

  // Handle limits, integrals, sums with bounds before general symbol replacement
  s = s.replace(/\\lim_\{([^{}]*)\}/g, (_, cond: string) => `lim(${cond.replace(/\\to\b|\\rightarrow\b/g, '→')})`)
  s = s.replace(/\\int_\{?([^{}\s^]+)\}?\^\{?([^{}\s]+)\}?/g, '∫[$1→$2]')
  s = s.replace(/\\sum_\{([^{}]*)\}\^\{?([^{}\s]+)\}?/g, 'Σ($1..$2)')

  // Fractions and roots
  s = replaceLatexFractions(s)
  s = replaceLatexSqrt(s)

  // Symbols, Greek, text wrappers, trig/log functions
  for (const [pattern, replacement] of LATEX_SYMBOL_MAP) {
    if (typeof replacement === 'string') {
      s = s.replace(pattern, replacement)
    } else {
      s = s.replace(pattern, replacement)
    }
  }

  // Run text wrapper strip once more in case of nesting
  s = s.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, '$1')

  // Superscripts and subscripts
  s = s.replace(/\^\{([^{}]*)\}/g, (_, exp: string) => toSuperscript(exp.trim()))
  s = s.replace(/\^([0-9ni+-])/g, (_, exp: string) => toSuperscript(exp))
  s = s.replace(/_\{([^{}]*)\}/g, (_, sub: string) => toSubscript(sub.trim()))
  s = s.replace(/_([0-9a-zA-Z])/g, (_, sub: string) => toSubscript(sub))

  // Remove any leftover bare braces or stray LaTeX spacing escapes
  s = s.replace(/[{}]/g, '')
  s = s.replace(/\\(?=[a-zA-Z])/g, '')
  s = s.replace(/\s+/g, ' ').trim()
  return s
}


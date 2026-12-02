'use client';

import React, { useMemo, useState } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  displayMode?: boolean;
}

/**
 * Normalizes plain Cambodian curriculum math formulas into LaTeX so KaTeX can render them.
 * Converts common symbols: ×, ÷, ±, √, ², ³, Δ, π, etc.
 */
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

function normalizeEscapedNewlines(raw: string): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\\n(?![a-zA-Z])/g, '\n')
    // Convert fill-in-the-blank LaTeX dot commands (\dots\dots..., \ldots, \cdots, \dotfill, \underline{\hspace{...}}) into crisp literal dots
    .replace(/(?:\\{1,2}(?:dots|ldots|cdots|hdots)\s*){2,}/g, (match) => {
      const count = (match.match(/\\{1,2}(?:dots|ldots|cdots|hdots)/g) || []).length;
      return '.'.repeat(Math.max(6, count * 3));
    })
    .replace(/\\{1,2}dotfill\b/g, '....................')
    .replace(/\\{1,2}underline\{\\hspace\{[^}]*\}\}/g, '....................')
    .replace(/\^\{\s*\\circ\s*\}\s*\\(?:text|mathrm|rm)\{([CFK])\}/g, '°$1')
    .replace(/\^\\circ\s*\\(?:text|mathrm|rm)\{([CFK])\}/g, '°$1')
    .replace(/\^\{\s*\\circ\s*\}\s*([CF])(?![a-zA-Z])/g, '°$1')
    .replace(/\^\\circ\s*([CF])(?![a-zA-Z])/g, '°$1')
    .replace(/\^\{\s*\\circ\s*\}/g, '°')
    .replace(/\^\\circ(?![a-zA-Z])/g, '°')
    .replace(/\\circ(?=[CF](?![a-zA-Z]))/g, '°');
  return repairBrokenMultilineMath(cleaned);
}

const COMMON_CHEMICAL_FORMULAS =
  'H2O|CO2|H2SO4|HNO3|Na2SO4|Na2CO3|NaHCO3|HCl|NaOH|KOH|NaCl|KCl|CaCl2|MgCl2|FeCl2|FeCl3|AlCl3|CaCO3|MgCO3|C6H12O6|C12H22O11|CH3COOH|C2H5OH|CH3OH|C2H4|C2H2|C6H6|O2|O3|N2|H2|Cl2|Br2|I2|F2|NH3|NH4OH|NH4Cl|CH4|SO2|SO3|NO2|N2O5|P2O5|H3PO4|H2CO3|H2S|Fe2O3|Fe3O4|FeO|Al2O3|CaO|MgO|CuO|ZnO|Ca\\(OH\\)2|Mg\\(OH\\)2|Cu\\(OH\\)2|Fe\\(OH\\)2|Fe\\(OH\\)3|Al\\(OH\\)3|CuSO4|ZnSO4|FeSO4|Fe2\\(SO4\\)3|Al2\\(SO4\\)3|BaSO4|AgNO3|AgCl|KMnO4|K2Cr2O7|KClO3|H2O2';

const CHEMICAL_TOKEN_REGEX = new RegExp(`\\b(\\d*)(${COMMON_CHEMICAL_FORMULAS})\\b`, 'g');

function formatChemicalLatex(chem: string): string {
  return `\\mathrm{${chem.replace(/([A-Za-z\)])(\d+)/g, '$1_{$2}')}}`;
}

function normalizeFormulaToLatex(formula: string): string {
  let tex = normalizeEscapedNewlines(formula)
    .trim()
    // Repair accidental double-escaped LaTeX commands from AI/JSON output
    .replace(
      /\\\\(d?frac|tfrac|sqrt|lim|int|sum|prod|vec|overrightarrow|widehat|mathrm|text|times|div|pm|neq|le|ge|approx|infty|pi|Delta|Omega|alpha|beta|gamma|theta|varphi|lambda|mu|rho|omega|eta|sin|cos|tan|cot|ln|log|cdot|left|right|Rightarrow|Leftrightarrow|implies|iff|to|rightarrow|rightleftharpoons|longrightarrow|xrightarrow|uparrow|downarrow|in|notin|subset|cup|cap|emptyset|mathbb|angle|perp|parallel|triangle|begin|end)\b/g,
      '\\$1'
    )
    .replace(/<->|<=>/g, ' \\rightleftharpoons ')
    .replace(/->/g, ' \\rightarrow ')
    .replace(/<=/g, ' \\le ')
    .replace(/>=/g, ' \\ge ')
    .replace(/!=/g, ' \\neq ')
    .replace(/=>/g, ' \\implies ')
    .replace(/(?<!\\)\bsqrt\(([^()]+)\)/g, '\\sqrt{$1}');

  // Convert standalone plain chemical formulas (H2O, CO2, Fe2(SO4)3, CH3COOH, etc.) into upright roman with subscripts
  if (
    /^(?:[A-Z][a-z]?\d*|\([A-Z][a-z]?\d*\)\d*)+$/.test(tex) &&
    /\d/.test(tex) &&
    !/^[A-Z]\d+$/.test(tex) // keep F1/F2 genetics or R1/R2 physics as normal unless explicitly chemical
  ) {
    return formatChemicalLatex(tex);
  }

  // Convert explicit known chemical formulas inside mixed expressions (e.g. 2H2 + O2 -> 2H2O)
  tex = tex.replace(CHEMICAL_TOKEN_REGEX, (_m, coeff, chem) => `${coeff}${formatChemicalLatex(chem)}`);

  // Convert plain biological/genetics subscripts F1, F2
  tex = tex.replace(/\b(F)(1|2)\b/g, '$1_{$2}');

  tex = tex
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/ⁿ/g, '^n')
    .replace(/⁻/g, '^-')
    .replace(/⁺/g, '^+')
    .replace(/₀/g, '_0')
    .replace(/₁/g, '_1')
    .replace(/₂/g, '_2')
    .replace(/₃/g, '_3')
    .replace(/₄/g, '_4')
    .replace(/₅/g, '_5')
    .replace(/₆/g, '_6')
    .replace(/ₙ/g, '_n')
    .replace(/Δ/g, '\\Delta ')
    .replace(/Σ/g, '\\Sigma ')
    .replace(/π/g, '\\pi ')
    .replace(/Ω/g, '\\Omega ')
    .replace(/μ/g, '\\mu ')
    .replace(/ρ/g, '\\rho ')
    .replace(/θ/g, '\\theta ')
    .replace(/φ/g, '\\varphi ')
    .replace(/ε/g, '\\varepsilon ')
    .replace(/α/g, '\\alpha ')
    .replace(/β/g, '\\beta ')
    .replace(/γ/g, '\\gamma ')
    .replace(/λ/g, '\\lambda ')
    .replace(/ω/g, '\\omega ')
    .replace(/η/g, '\\eta ')
    .replace(/∞/g, '\\infty ')
    .replace(/×/g, ' \\times ')
    .replace(/÷/g, ' \\div ')
    .replace(/±/g, ' \\pm ')
    .replace(/≠/g, ' \\neq ')
    .replace(/≤/g, ' \\le ')
    .replace(/≥/g, ' \\ge ')
    .replace(/≈/g, ' \\approx ')
    .replace(/⇌/g, ' \\rightleftharpoons ')
    .replace(/→/g, ' \\rightarrow ')
    .replace(/↑/g, ' \\uparrow ')
    .replace(/↓/g, ' \\downarrow ')
    .replace(/⇒/g, ' \\implies ')
    .replace(/⇔/g, ' \\iff ')
    .replace(/∈/g, ' \\in ')
    .replace(/∉/g, ' \\notin ')
    .replace(/⊂/g, ' \\subset ')
    .replace(/∪/g, ' \\cup ')
    .replace(/∩/g, ' \\cap ')
    .replace(/∠/g, '\\angle ')
    .replace(/⊥/g, ' \\perp ')
    .replace(/∥/g, ' \\parallel ')
    .replace(/△/g, '\\triangle ')
    .replace(/°C/g, '^{\\circ}\\mathrm{C}')
    .replace(/°F/g, '^{\\circ}\\mathrm{F}')
    .replace(/°/g, '^{\\circ}')
    .replace(/√\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/√([a-zA-Z0-9\\Delta\\pi]+)/g, '\\sqrt{$1}');

  // Convert inline slash fractions into stacked MathType fractions (\dfrac),
  // strictly preserving physical/chemical units like m/s, km/h, kg/m^3, mol/L, g/mol, etc.
  const isPureUnitExpr =
    /^(?:\\mathrm\{[^}]+\}|(?:m|km|cm|mm|kg|g|mg|mol|N|J|W|L|mL)\/(?:s|h|min|m|cm|L|mol|kg|g)(?:\^\{?[0-9]+\}?)?)$/.test(
      tex
    );
  if (!isPureUnitExpr && tex.includes('/') && !/\\(?:mathrm|text)\{[^}]*\/[^}]*\}/.test(tex)) {
    tex = tex
      // (a+b)/(c+d) -> \dfrac{a+b}{c+d}
      .replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '\\dfrac{$1}{$2}')
      // (a+b)/2 or (a+b)/x^2 -> \dfrac{a+b}{2}
      .replace(
        /\(([^()]+)\)\s*\/\s*([0-9]+|[a-zA-Z](?:\^(?:\{[^}]+\}|[0-9a-zA-Z+-]+))?)/g,
        '\\dfrac{$1}{$2}'
      )
      // 1/(x+1) or x/(x-2) -> \dfrac{1}{x+1}
      .replace(
        /(?<![a-zA-Z0-9_\\])([0-9]+|[a-zA-Z](?:\^(?:\{[^}]+\}|[0-9a-zA-Z+-]+))?)\s*\/\s*\(([^()]+)\)/g,
        '\\dfrac{$1}{$2}'
      )
      // Standalone numeric fractions like 1/2, 3/4, 5/12 (skip dates like 01/05/2026 or 2025/2026)
      .replace(/(?<![a-zA-Z0-9_.\\\/])(\d{1,3})\s*\/\s*(\d{1,3})(?![a-zA-Z0-9_.\/])/g, '\\dfrac{$1}{$2}');
  }

  // Authentic MathType proportions: full-size stacked fractions (\dfrac) and centered limits underneath \lim, \sum, \prod
  tex = tex
    .replace(/\\(?:t?frac)\b/g, '\\dfrac')
    .replace(/\\lim\s*_(?!\\limits)/g, '\\lim\\limits_')
    .replace(/\\sum\s*_(?!\\limits)/g, '\\sum\\limits_')
    .replace(/\\prod\s*_(?!\\limits)/g, '\\prod\\limits_');

  return tex;
}

/**
 * Checks if a string contains mathematical equations, operators, or variables.
 */
function isMathExpression(str: string): boolean {
  const trimmed = str.trim();
  if (!trimmed || trimmed.length < 2) return false;

  // Has equal sign or inequality with Latin letters or numbers
  if (/[a-zA-Z0-9\)\^]\s*(=|<|>|≤|≥|≠|≈)\s*[a-zA-Z0-9\(\-]/.test(trimmed)) {
    return true;
  }

  // Has explicit math operator sequences like a × b, a / b, x² + y², etc.
  if (/[a-zA-Z0-9]\s*(×|÷|\+|\-|\*|\/|\^|±)\s*[a-zA-Z0-9]/.test(trimmed)) {
    return true;
  }

  // Has Greek math symbols like Delta, Pi or square root
  if (/[Δπ√]/.test(trimmed)) {
    return true;
  }

  // Has function notations like f(x), g(x), P(x), sin(x), cos(x)
  if (/^(f|g|h|P|Q|S|V|A|T|v|m|d)\s*\([a-zA-Z0-9,\s]+\)/.test(trimmed)) {
    return true;
  }

  // Physics temperature formulas
  if (/T\(K\)|t\(°C\)|t\(°F\)/.test(trimmed)) {
    return true;
  }

  return false;
}

/**
 * Formats a plain string token with MathType typography
 * Latin letters in serif italic, numbers and operators in serif upright.
 */
function renderMathTypePlain(token: string): React.ReactNode {
  // Split token by variables [a-zA-Z], numbers, operators, or Khmer chars
  const chunks = token.split(/([a-zA-Z]+|[0-9]+(?:\.[0-9]+)?|[=+\-×÷±*/<>≤≥≠≈^_√Δπ()[\],.:;])/g).filter(Boolean);

  return (
    <span className="mathtype-formula font-serif tracking-normal text-slate-900 inline-block px-0.5">
      {chunks.map((ch, idx) => {
        // Variable letter (single letter or short name)
        if (/^[a-zA-Z]$/.test(ch)) {
          return (
            <span key={idx} className="mathtype-var italic font-serif text-indigo-950 font-medium">
              {ch}
            </span>
          );
        }
        // Numbers
        if (/^[0-9]+(?:\.[0-9]+)?$/.test(ch)) {
          return (
            <span key={idx} className="mathtype-num font-serif not-italic text-slate-900">
              {ch}
            </span>
          );
        }
        // Operators
        if (/^[=+\-×÷±*\/<>≤≥≠≈^_√Δπ]$/.test(ch)) {
          return (
            <span key={idx} className="mathtype-op font-serif not-italic text-slate-800 px-0.5">
              {ch}
            </span>
          );
        }
        // Superscript exponents
        if (/^\^[0-9a-zA-Z]+$/.test(ch)) {
          return (
            <sup key={idx} className="text-[0.75em] font-serif italic text-indigo-900 font-bold">
              {ch.slice(1)}
            </sup>
          );
        }
        return <span key={idx}>{ch}</span>;
      })}
    </span>
  );
}

/**
 * Intelligent parser that extracts formulas from mixed Khmer + Math text
 */
/**
 * Intelligent parser that extracts formulas from mixed Khmer + Math text
 * Supports multi-step equations chained with '=', factored binomials,
 * arithmetic/algebraic expressions without '=', powers, and variables.
 */
function parseTextIntoTokens(rawText: string): Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> {
  const text = normalizeEscapedNewlines(rawText);
  if (!text) return [];

  // Unified STEM math regex for plain segments:
  // Supports bare LaTeX commands (\frac, \lim, \sqrt, \vec, \int, \sum, \mathrm, \xrightarrow),
  // chemical reactions/formulas, physics vectors/units/scientific notation, biology genetics, equations & inequalities.
  const unifiedMathRegex = new RegExp(
    `(?:\\\\(?:lim|int|sum|prod|frac|dfrac|sqrt|vec|overrightarrow|mathrm|text|xrightarrow|rightleftharpoons|rightarrow|Delta|Omega|lambda|mu|rho|theta|alpha|beta|gamma|pi|infty)[^\\u1780-\\u17FF\\n]*|[+\\-]?[0-9a-zA-Z°ΩμρλωθφΔπ\\(\\)\\^_]+(?:[0-9a-zA-Z\\s°ΩμρλωθφΔπ\\(\\)\\[\\]\\{\\}\\+\\-\\*\\/\\^\\_\\.\\,\\×\\÷\\±\\√\\=\\<\\>\\≤\\≥\\≠\\≈\\→\\⇌]*(?:=|<|>|≤|≥|≠|≈|→|⇌|->|<=>)[0-9a-zA-Z\\s°ΩμρλωθφΔπ\\(\\)\\[\\]\\{\\}\\+\\-\\*\\/\\^\\_\\.\\,\\×\\÷\\±\\√\\=\\<\\>\\≤\\≥\\≠\\≈\\→\\⇌\\↑\\↓]*)+[0-9a-zA-Z°CFΩ\\)\\]\\}↑↓]+|\\([a-zA-Z0-9\\s\\+\\-]+\\)\\([a-zA-Z0-9\\s\\+\\-]+\\)|[0-9]*[a-zA-Z]\\([+\\-]?[a-zA-Z0-9\\s\\+\\-\\.,]+\\)|[+\\-]?[0-9a-zA-Z\\)]+\\^(?:\\{[^}]+\\}|[+-]?[0-9a-zA-Z]+)|[a-zA-Z]+_(?:\\{[^}]+\\}|[0-9a-zA-Z]+)|\\b\\d*(?:${COMMON_CHEMICAL_FORMULAS})\\b|\\b(?:m\\/s[²2]?|km\\/h|kg\\/m[³3]?|N\\/m|J\\/kg|mol\\/L|g\\/mol)\\b|[+\\-]\\d+(?:\\.\\d+)?(?:°[CF])?|\\d+(?:\\.\\d+)?°[CF]|\\b[0-9a-zA-Z\\(\\)]+(?:\\s*[\\+\\-\\*\\/\\×\\÷\\±]\\s*[0-9a-zA-Z\\(\\)]+)+\\b|(?<![\\\\a-zA-Z])[xyztabcnPQR](?![a-zA-Z]))`,
    'g'
  );

  const tokenizePlainText = (plain: string): Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> => {
    const cleanedPlain = plain.replace(/\\{1,2}(?:dots|ldots|cdots|hdots)\b/g, '...');
    const out: Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> = [];
    const lines = cleanedPlain.split('\n');
    lines.forEach((line, lIdx) => {
      if (lIdx > 0) {
        out.push({ type: 'text', content: '\n' });
      }
      let workingLine = line;
      const bulletMatch = workingLine.match(/^(\s*(?:[\u17E0-\u17E90-9]+|[ក-អa-zA-Z])[\.\)]\s*)/);
      if (bulletMatch) {
        out.push({ type: 'text', content: bulletMatch[1] });
        workingLine = workingLine.slice(bulletMatch[1].length);
      }

      let cursor = 0;
      let match: RegExpExecArray | null;
      unifiedMathRegex.lastIndex = 0;
      let foundAny = false;

      while ((match = unifiedMathRegex.exec(workingLine)) !== null) {
        foundAny = true;
        let tokenStart = match.index;
        let tokenEnd = unifiedMathRegex.lastIndex;
        let rawToken = match[0];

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

        if (tokenStart > cursor) {
          out.push({ type: 'text', content: workingLine.slice(cursor, tokenStart) });
        }
        if (rawToken) {
          out.push({
            type: 'inline-math',
            content: normalizeFormulaToLatex(rawToken),
          });
        }
        cursor = tokenEnd;
      }

      if (foundAny && cursor < workingLine.length) {
        out.push({ type: 'text', content: workingLine.slice(cursor) });
      } else if (!foundAny) {
        out.push({ type: 'text', content: workingLine });
      }
    });
    return out;
  };

  // 1. Convert standard LaTeX delimiters \[...\] and \(...\) into $$...$$ and $...$ before scanning
  const normalizedDelims = text
    .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
    .replace(/\\\(([^\n]*?)\\\)/g, '$$$1$$');

  // If explicit $...$ or $$...$$ delimiters are present, honor them AND format plain segments between them
  const hasDelimiters = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/.test(normalizedDelims);
  if (hasDelimiters) {
    const regex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;
    const tokens: Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(normalizedDelims)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(...tokenizePlainText(normalizedDelims.slice(lastIndex, match.index)));
      }

      const matchStr = match[0];
      if (matchStr.startsWith('$$') && matchStr.endsWith('$$')) {
        tokens.push({
          type: 'block-math',
          content: normalizeFormulaToLatex(matchStr.slice(2, -2).trim()),
        });
      } else if (matchStr.startsWith('$') && matchStr.endsWith('$')) {
        tokens.push({
          type: 'inline-math',
          content: normalizeFormulaToLatex(matchStr.slice(1, -1).trim()),
        });
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < normalizedDelims.length) {
      tokens.push(...tokenizePlainText(normalizedDelims.slice(lastIndex)));
    }

    return tokens;
  }

  // 2. No $ delimiters: tokenize plain STEM formulas line by line
  return tokenizePlainText(normalizedDelims);
}

const DISPLAY_STYLE_TRIGGER = /\\(?:dfrac|frac|int|sum|prod|lim|sqrt|begin\{cases\}|begin\{[pv]?matrix\})/;

export const MathText: React.FC<MathTextProps> = ({ text, className = '', displayMode = false }) => {
  const parts = useMemo(() => {
    return parseTextIntoTokens(text);
  }, [text]);

  if (!text) return null;

  // Single plain text without math
  if (parts.length === 1 && parts[0].type === 'text') {
    return <span className={className}>{formatPlainLines(parts[0].content)}</span>;
  }

  return (
    <span className={`mathtype-container ${className}`}>
      {parts.map((part, index) => {
        if (part.type === 'inline-math') {
          try {
            const texToRender = DISPLAY_STYLE_TRIGGER.test(part.content)
              ? `\\displaystyle ${part.content}`
              : part.content;
            const html = katex.renderToString(texToRender, {
              displayMode: false,
              throwOnError: false,
              strict: false,
            });
            return (
              <span
                key={index}
                className="inline-block px-0.5 py-0.5 mathtype-inline align-baseline text-current"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch {
            return (
              <span key={index} className="inline-block px-0.5 py-0.5 mathtype-inline text-current">
                {renderMathTypePlain(part.content)}
              </span>
            );
          }
        }

        if (part.type === 'block-math' || displayMode) {
          try {
            const html = katex.renderToString(part.content, {
              displayMode: true,
              throwOnError: false,
              strict: false,
            });
            return (
              <div
                key={index}
                className="my-2 mathtype-block text-center text-current overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch {
            return (
              <div key={index} className="my-2 mathtype-block text-center text-current font-serif italic font-semibold">
                {renderMathTypePlain(part.content)}
              </div>
            );
          }
        }

        // Plain text token (can contain newlines or general Khmer descriptions)
        return (
          <React.Fragment key={index}>
            {formatPlainLines(part.content)}
          </React.Fragment>
        );
      })}
    </span>
  );
};

function formatPlainLines(text: string): React.ReactNode {
  if (!text) return null;
  const lines = text.split('\n');

  return lines.map((line, idx) => (
    <React.Fragment key={idx}>
      {idx > 0 && <br />}
      {renderLineWithFormattedSupSub(line)}
    </React.Fragment>
  ));
}

function renderLineWithFormattedSupSub(line: string): React.ReactNode {
  // Format ^2, ^3, _1, _2, degrees, and common math symbols with MathType serif typography
  const parts = line.split(/(\^[0-9a-zA-Z]+|_[0-9a-zA-Z]+|°C|°F|²|³|[Δπ√×÷±≤≥≠≈])/g);
  return parts.map((chunk, cIdx) => {
    if (chunk === '²') {
      return <sup key={cIdx} className="text-[0.75em] font-serif font-bold text-slate-900">2</sup>;
    }
    if (chunk === '³') {
      return <sup key={cIdx} className="text-[0.75em] font-serif font-bold text-slate-900">3</sup>;
    }
    if (chunk.startsWith('^')) {
      return <sup key={cIdx} className="text-[0.75em] font-serif font-bold text-slate-900">{chunk.slice(1)}</sup>;
    }
    if (chunk.startsWith('_')) {
      return <sub key={cIdx} className="text-[0.75em] font-serif text-slate-800">{chunk.slice(1)}</sub>;
    }
    if (chunk === '°C' || chunk === '°F') {
      return <span key={cIdx} className="font-serif font-semibold text-sky-800">{chunk}</span>;
    }
    if (chunk === '√') {
      return <span key={cIdx} className="font-serif font-bold text-slate-900">√</span>;
    }
    if (['Δ', 'π', '×', '÷', '±', '≤', '≥', '≠', '≈'].includes(chunk)) {
      return <span key={cIdx} className="font-serif not-italic text-slate-900 px-0.5">{chunk}</span>;
    }
    return chunk;
  });
}

// Comprehensive STEM MathType Quick Symbol Toolbar (គណិតវិទ្យា • វិភាគ & ធរណីមាត្រ • រូបវិទ្យា • គីមីវិទ្យា • ជីវវិទ្យា)
interface MathToolbarProps {
  onInsertSymbol: (symbol: string, mathliveTemplate?: string) => void;
  className?: string;
  compact?: boolean;
}

type StemToolbarSubject = 'math-basic' | 'math-calc' | 'physics' | 'chemistry' | 'biology';

interface StemFormulaItem {
  previewTex: string;
  latex: string;
  /** MathLive template with #0 / #? interactive placeholders */
  tpl: string;
  tip: string;
}

const STEM_MATHTYPE_PALETTES: Record<
  StemToolbarSubject,
  { label: string; items: StemFormulaItem[] }
> = {
  'math-basic': {
    label: 'គណិត · ពិជគណិត',
    items: [
      { previewTex: '\\frac{\\square}{\\square}', latex: '$\\frac{a}{b}$', tpl: '\\frac{#0}{#?}', tip: 'ប្រភាគ (Fraction)' },
      { previewTex: 'x^{\\square}', latex: '$x^2$', tpl: '#@^{#0}', tip: 'ស្វ័យគុណ (Power)' },
      { previewTex: 'x_{\\square}', latex: '$x_n$', tpl: '#@_{#0}', tip: 'សន្ទស្សន៍ (Subscript)' },
      { previewTex: 'x_{\\square}^{\\square}', latex: '$x_1^2$', tpl: '#@_{#0}^{#?}', tip: 'សន្ទស្សន៍ និងស្វ័យគុណ' },
      { previewTex: '\\sqrt{\\square}', latex: '$\\sqrt{x}$', tpl: '\\sqrt{#0}', tip: 'ឬសការ៉េ (Square Root)' },
      { previewTex: '\\sqrt[n]{\\square}', latex: '$\\sqrt[n]{x}$', tpl: '\\sqrt[#0]{#?}', tip: 'ឬសទី n (Nth Root)' },
      { previewTex: '|\\square|', latex: '$|x|$', tpl: '\\left|#0\\right|', tip: 'តម្លៃដាច់ខាត' },
      { previewTex: '\\left(\\frac{a}{b}\\right)', latex: '$\\left(\\frac{a}{b}\\right)$', tpl: '\\left(#0\\right)', tip: 'វង់ក្រចកធំស្វ័យប្រវត្តិ' },
      { previewTex: '\\begin{cases} a \\\\ b \\end{cases}', latex: '$\\begin{cases} x + y = 0 \\\\ x - y = 0 \\end{cases}$', tpl: '\\begin{cases} #0 \\\\ #? \\end{cases}', tip: 'ប្រព័ន្ធសមីការ ២ ជួរ' },
      { previewTex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', latex: '$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$', tpl: '\\begin{pmatrix} #0 & #? \\\\ #? & #? \\end{pmatrix}', tip: 'ម៉ាទ្រីស 2×2' },
      { previewTex: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}', latex: '$\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}$', tpl: '\\begin{vmatrix} #0 & #? \\\\ #? & #? \\end{vmatrix}', tip: 'ដេទែមីណង់ 2×2' },
      { previewTex: '\\Delta = b^2 - 4ac', latex: '$\\Delta = b^2 - 4ac$', tpl: '\\Delta = b^2 - 4ac', tip: 'ឌីសគ្រីមីណង់' },
      { previewTex: 'x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}', latex: '$x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$', tpl: 'x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}', tip: 'ឬសសមីការដឺក្រេទី២' },
      { previewTex: '\\pm', latex: '$\\pm$', tpl: '\\pm', tip: 'បូកដក (±)' },
      { previewTex: '\\times', latex: '$\\times$', tpl: '\\times', tip: 'គុណ (×)' },
      { previewTex: '\\div', latex: '$\\div$', tpl: '\\div', tip: 'ចែក (÷)' },
      { previewTex: '\\cdot', latex: '$\\cdot$', tpl: '\\cdot', tip: 'ចំណុចគុណ (·)' },
      { previewTex: '\\neq', latex: '$\\neq$', tpl: '\\neq', tip: 'មិនស្មើ (≠)' },
      { previewTex: '\\approx', latex: '$\\approx$', tpl: '\\approx', tip: 'ប្រហែល (≈)' },
      { previewTex: '\\le', latex: '$\\le$', tpl: '\\le', tip: 'តូចជាងឬស្មើ (≤)' },
      { previewTex: '\\ge', latex: '$\\ge$', tpl: '\\ge', tip: 'ធំជាងឬស្មើ (≥)' },
      { previewTex: '\\equiv', latex: '$\\equiv$', tpl: '\\equiv', tip: 'សមមូល / ម៉ូឌុយឡូ' },
      { previewTex: '\\infty', latex: '$\\infty$', tpl: '\\infty', tip: 'អនន្ត (∞)' },
      { previewTex: '\\in', latex: '$\\in$', tpl: '\\in', tip: 'ជារបស់ (∈)' },
      { previewTex: '\\notin', latex: '$\\notin$', tpl: '\\notin', tip: 'មិនមែនជារបស់ (∉)' },
      { previewTex: '\\subset', latex: '$\\subset$', tpl: '\\subset', tip: 'សំណុំរង (⊂)' },
      { previewTex: '\\cup', latex: '$\\cup$', tpl: '\\cup', tip: 'ប្រជុំសំណុំ (∪)' },
      { previewTex: '\\cap', latex: '$\\cap$', tpl: '\\cap', tip: 'ប្រសព្វសំណុំ (∩)' },
      { previewTex: '\\emptyset', latex: '$\\emptyset$', tpl: '\\emptyset', tip: 'សំណុំទទេ (∅)' },
      { previewTex: '\\mathbb{R}', latex: '$\\mathbb{R}$', tpl: '\\mathbb{R}', tip: 'សំណុំចំនួនពិត ℝ' },
      { previewTex: '\\mathbb{Z}', latex: '$\\mathbb{Z}$', tpl: '\\mathbb{Z}', tip: 'សំណុំចំនួនគត់រ៉ឺឡាទីប ℤ' },
      { previewTex: '\\mathbb{N}', latex: '$\\mathbb{N}$', tpl: '\\mathbb{N}', tip: 'សំណុំចំនួនគត់ធម្មជាតិ ℕ' },
      { previewTex: '\\mathbb{C}', latex: '$\\mathbb{C}$', tpl: '\\mathbb{C}', tip: 'សំណុំចំនួនកុំផ្លិច ℂ' },
      { previewTex: '\\implies', latex: '$\\implies$', tpl: '\\implies', tip: 'នាំឱ្យ (⇒)' },
      { previewTex: '\\iff', latex: '$\\iff$', tpl: '\\iff', tip: 'សមមូល (⇔)' },
      { previewTex: '\\forall', latex: '$\\forall$', tpl: '\\forall', tip: 'គ្រប់ (∀)' },
      { previewTex: '\\exists', latex: '$\\exists$', tpl: '\\exists', tip: 'មាន (∃)' },
    ],
  },
  'math-calc': {
    label: 'វិភាគ · ធរណីមាត្រ',
    items: [
      { previewTex: '\\lim_{x \\to a}', latex: '$\\lim_{x \\to a}$', tpl: '\\lim_{x \\to #0} #?', tip: 'លីមីត x ទៅរក a' },
      { previewTex: '\\lim_{x \\to +\\infty}', latex: '$\\lim_{x \\to +\\infty}$', tpl: '\\lim_{x \\to +\\infty} #0', tip: 'លីមីត x ទៅរក +∞' },
      { previewTex: '\\lim_{x \\to -\\infty}', latex: '$\\lim_{x \\to -\\infty}$', tpl: '\\lim_{x \\to -\\infty} #0', tip: 'លីមីត x ទៅរក -∞' },
      { previewTex: "f'(x)", latex: "$f'(x)$", tpl: "f'(#0)", tip: 'ដេរីវេទី១' },
      { previewTex: "f''(x)", latex: "$f''(x)$", tpl: "f''(#0)", tip: 'ដេរីវេទី២' },
      { previewTex: '\\frac{dy}{dx}', latex: '$\\frac{dy}{dx}$', tpl: '\\frac{d#0}{d#?}', tip: 'ដេរីវេ dy/dx' },
      { previewTex: '\\int \\square\\,dx', latex: '$\\int f(x)\\,dx$', tpl: '\\int #0\\,dx', tip: 'ព្រីមីទីវ / អាំងតេក្រាលមិនកំណត់' },
      { previewTex: '\\int_{a}^{b} \\square\\,dx', latex: '$\\int_{a}^{b} f(x)\\,dx$', tpl: '\\int_{#0}^{#?} #?\\,dx', tip: 'អាំងតេក្រាលកំណត់' },
      { previewTex: '\\sum_{i=1}^{n}', latex: '$\\sum_{i=1}^{n}$', tpl: '\\sum_{#0}^{#?} #?', tip: 'ផលបូកស៊ីកម៉ា (Σ)' },
      { previewTex: '\\prod_{i=1}^{n}', latex: '$\\prod_{i=1}^{n}$', tpl: '\\prod_{#0}^{#?} #?', tip: 'ផលគុណ (Π)' },
      { previewTex: 'C_n^k', latex: '$C_n^k$', tpl: 'C_{#0}^{#?}', tip: 'បន្សំ' },
      { previewTex: 'A_n^k', latex: '$A_n^k$', tpl: 'A_{#0}^{#?}', tip: 'ចម្លាស់' },
      { previewTex: '\\vec{u}', latex: '$\\vec{u}$', tpl: '\\vec{#0}', tip: 'វ៉ិចទ័រ' },
      { previewTex: '\\overrightarrow{AB}', latex: '$\\overrightarrow{AB}$', tpl: '\\overrightarrow{#0}', tip: 'វ៉ិចទ័រ AB' },
      { previewTex: '\\|\\vec{u}\\|', latex: '$\\|\\vec{u}\\|$', tpl: '\\left\\|\\vec{#0}\\right\\|', tip: 'ណមនៃវ៉ិចទ័រ' },
      { previewTex: '\\widehat{ABC}', latex: '$\\widehat{ABC}$', tpl: '\\widehat{#0}', tip: 'មុំធរណីមាត្រ' },
      { previewTex: '\\angle', latex: '$\\angle$', tpl: '\\angle', tip: 'សញ្ញាមុំ (∠)' },
      { previewTex: '\\triangle', latex: '$\\triangle$', tpl: '\\triangle', tip: 'ត្រីកោណ (△)' },
      { previewTex: '\\perp', latex: '$\\perp$', tpl: '\\perp', tip: 'កែង (⊥)' },
      { previewTex: '\\parallel', latex: '$\\parallel$', tpl: '\\parallel', tip: 'ស្រប (∥)' },
      { previewTex: '\\sin x', latex: '$\\sin x$', tpl: '\\sin(#0)', tip: 'ស៊ីនុស' },
      { previewTex: '\\cos x', latex: '$\\cos x$', tpl: '\\cos(#0)', tip: 'កូស៊ីនុស' },
      { previewTex: '\\tan x', latex: '$\\tan x$', tpl: '\\tan(#0)', tip: 'តង់សង់' },
      { previewTex: '\\ln x', latex: '$\\ln x$', tpl: '\\ln(#0)', tip: 'លោការីតនេពែរ' },
      { previewTex: '\\log_a x', latex: '$\\log_a x$', tpl: '\\log_{#0}(#?)', tip: 'លោការីតគោល a' },
      { previewTex: 'e^x', latex: '$e^x$', tpl: 'e^{#0}', tip: 'អ៊ិចស្ប៉ូណង់ស្យែល' },
      { previewTex: '\\pi', latex: '$\\pi$', tpl: '\\pi', tip: 'ផាយ (π)' },
      { previewTex: '\\alpha', latex: '$\\alpha$', tpl: '\\alpha', tip: 'អាល់ហ្វា (α)' },
      { previewTex: '\\beta', latex: '$\\beta$', tpl: '\\beta', tip: 'បេតា (β)' },
      { previewTex: '\\gamma', latex: '$\\gamma$', tpl: '\\gamma', tip: 'កាម៉ា (γ)' },
      { previewTex: '\\theta', latex: '$\\theta$', tpl: '\\theta', tip: 'តេតា (θ)' },
      { previewTex: '\\varphi', latex: '$\\varphi$', tpl: '\\varphi', tip: 'ហ្វី (φ)' },
      { previewTex: '^{\\circ}', latex: '$^{\\circ}$', tpl: '^{\\circ}', tip: 'អង្សា (°)' },
    ],
  },
  physics: {
    label: 'រូបវិទ្យា',
    items: [
      { previewTex: '\\vec{F} = m\\vec{a}', latex: '$\\vec{F} = m\\vec{a}$', tpl: '\\vec{F} = m\\vec{a}', tip: 'ច្បាប់ញូតុនទី២' },
      { previewTex: 'v = \\frac{\\Delta x}{\\Delta t}', latex: '$v = \\frac{\\Delta x}{\\Delta t}$', tpl: 'v = \\frac{\\Delta x}{\\Delta t}', tip: 'ល្បឿនមធ្យម' },
      { previewTex: 'a = \\frac{\\Delta v}{\\Delta t}', latex: '$a = \\frac{\\Delta v}{\\Delta t}$', tpl: 'a = \\frac{\\Delta v}{\\Delta t}', tip: 'សំទុះ' },
      { previewTex: 'E_c = \\frac{1}{2}mv^2', latex: '$E_c = \\frac{1}{2}mv^2$', tpl: 'E_c = \\frac{1}{2}mv^2', tip: 'ថាមពលស៊ីនេទិច' },
      { previewTex: 'E_p = mgh', latex: '$E_p = mgh$', tpl: 'E_p = mgh', tip: 'ថាមពលប៉ូតង់ស្យែល' },
      { previewTex: 'W = F\\cdot d\\cos\\alpha', latex: '$W = F\\cdot d\\cos\\alpha$', tpl: 'W = F \\cdot d \\cos\\alpha', tip: 'កម្មន្តនៃកម្លាំង' },
      { previewTex: 'P = \\frac{W}{t}', latex: '$P = \\frac{W}{t}$', tpl: 'P = \\frac{W}{t}', tip: 'អានុភាពមេកានិច' },
      { previewTex: 'U = R \\cdot I', latex: '$U = R \\cdot I$', tpl: 'U = R \\cdot I', tip: 'ច្បាប់អូម' },
      { previewTex: 'P = U \\cdot I', latex: '$P = U \\cdot I$', tpl: 'P = U \\cdot I', tip: 'អានុភាពអគ្គិសនី' },
      { previewTex: 'R = \\rho\\frac{l}{S}', latex: '$R = \\rho\\frac{l}{S}$', tpl: 'R = \\rho\\frac{l}{S}', tip: 'រេស៊ីស្តង់ខ្សែចម្លង' },
      { previewTex: 'Q = mc\\Delta t', latex: '$Q = mc\\Delta t$', tpl: 'Q = mc\\Delta t', tip: 'បរិមាណកម្តៅ' },
      { previewTex: '\\lambda = v \\cdot T', latex: '$\\lambda = v \\cdot T$', tpl: '\\lambda = v \\cdot T', tip: 'ជំហានរលក' },
      { previewTex: 'T = 2\\pi\\sqrt{\\frac{l}{g}}', latex: '$T = 2\\pi\\sqrt{\\frac{l}{g}}$', tpl: 'T = 2\\pi\\sqrt{\\frac{l}{g}}', tip: 'ខួបប៉ោលទោល' },
      { previewTex: '\\rho = \\frac{m}{V}', latex: '$\\rho = \\frac{m}{V}$', tpl: '\\rho = \\frac{m}{V}', tip: 'ម៉ាសមាឌ' },
      { previewTex: 'p = \\frac{F}{S}', latex: '$p = \\frac{F}{S}$', tpl: 'p = \\frac{F}{S}', tip: 'សម្ពាធ' },
      { previewTex: '\\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d\'}', latex: "$\\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d'}$", tpl: "\\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d'}", tip: 'រូបមន្តឡង់ទីស្តើង' },
      { previewTex: 'F = G\\frac{m_1 m_2}{r^2}', latex: '$F = G\\frac{m_1 m_2}{r^2}$', tpl: 'F = G\\frac{m_1 m_2}{r^2}', tip: 'ច្បាប់ទំនាញសកល' },
      { previewTex: 'F = k\\frac{|q_1 q_2|}{r^2}', latex: '$F = k\\frac{|q_1 q_2|}{r^2}$', tpl: 'F = k\\frac{|q_1 q_2|}{r^2}', tip: 'ច្បាប់គូឡុំ' },
      { previewTex: '\\vec{v}', latex: '$\\vec{v}$', tpl: '\\vec{v}', tip: 'វ៉ិចទ័រល្បឿន' },
      { previewTex: '\\vec{E}', latex: '$\\vec{E}$', tpl: '\\vec{E}', tip: 'ដែនអគ្គិសនី' },
      { previewTex: '\\vec{B}', latex: '$\\vec{B}$', tpl: '\\vec{B}', tip: 'ដែនម៉ាញេទិច' },
      { previewTex: '\\Omega', latex: '$\\Omega$', tpl: '\\Omega', tip: 'អូម (Ω)' },
      { previewTex: '\\mu', latex: '$\\mu$', tpl: '\\mu', tip: 'មីក្រូ / មេគុណកកិត (μ)' },
      { previewTex: '\\omega', latex: '$\\omega$', tpl: '\\omega', tip: 'ល្បឿនមុំ (ω)' },
      { previewTex: '\\eta', latex: '$\\eta$', tpl: '\\eta', tip: 'ទិន្នផល (η)' },
      { previewTex: '\\Delta', latex: '$\\Delta$', tpl: '\\Delta', tip: 'បម្រែបម្រួល (Δ)' },
      { previewTex: '\\times 10^{\\square}', latex: '$\\times 10^{n}$', tpl: '\\times 10^{#0}', tip: 'សញ្ញាណវិទ្យាសាស្ត្រ ×10ⁿ' },
      { previewTex: '\\mathrm{m/s}', latex: '$\\mathrm{m/s}$', tpl: '\\mathrm{m/s}', tip: 'ខ្នាតល្បឿន m/s' },
      { previewTex: '\\mathrm{m/s}^2', latex: '$\\mathrm{m/s}^2$', tpl: '\\mathrm{m/s}^2', tip: 'ខ្នាតសំទុះ m/s²' },
      { previewTex: '\\mathrm{kg/m}^3', latex: '$\\mathrm{kg/m}^3$', tpl: '\\mathrm{kg/m}^3', tip: 'ខ្នាតម៉ាសមាឌ' },
      { previewTex: '^{\\circ}\\mathrm{C}', latex: '$^{\\circ}\\mathrm{C}$', tpl: '^{\\circ}\\mathrm{C}', tip: 'អង្សាសេ (°C)' },
    ],
  },
  chemistry: {
    label: 'គីមីវិទ្យា',
    items: [
      { previewTex: '\\mathrm{X}_{\\square}', latex: '$\\mathrm{X_2}$', tpl: '\\mathrm{#0}_{#?}', tip: 'ធាតុគីមីមានសន្ទស្សន៍' },
      { previewTex: '\\mathrm{X}^{\\square+}', latex: '$\\mathrm{X^{2+}}$', tpl: '\\mathrm{#0}^{#?+}', tip: 'អ៊ីយ៉ុងវិជ្ជមាន (កាចុង)' },
      { previewTex: '\\mathrm{X}^{\\square-}', latex: '$\\mathrm{X^{2-}}$', tpl: '\\mathrm{#0}^{#?-}', tip: 'អ៊ីយ៉ុងអវិជ្ជមាន (អាញ៉ុង)' },
      { previewTex: '_{Z}^{A}\\mathrm{X}', latex: '$_{Z}^{A}\\mathrm{X}$', tpl: '_{#0}^{#?}\\mathrm{#?}', tip: 'និមិត្តសញ្ញានុយក្លេអ៊ែរ / អ៊ីសូតូប' },
      { previewTex: '\\longrightarrow', latex: '$\\longrightarrow$', tpl: '\\longrightarrow', tip: 'ព្រួញប្រតិកម្ម' },
      { previewTex: '\\rightleftharpoons', latex: '$\\rightleftharpoons$', tpl: '\\rightleftharpoons', tip: 'ប្រតិកម្មទៅវិញទៅមក (លំនឹង)' },
      { previewTex: '\\xrightarrow{\\text{កម្តៅ}}', latex: '$\\xrightarrow{\\text{កម្តៅ}}$', tpl: '\\xrightarrow{\\text{កម្តៅ}}', tip: 'ប្រតិកម្មក្រោមកម្តៅ' },
      { previewTex: '\\xrightarrow{\\square}', latex: '$\\xrightarrow{\\text{កាតាលីករ}}$', tpl: '\\xrightarrow{#0}', tip: 'ព្រួញមានលក្ខខណ្ឌលើ' },
      { previewTex: '\\uparrow', latex: '$\\uparrow$', tpl: '\\uparrow', tip: 'ឧស្ម័នភាយឡើង (↑)' },
      { previewTex: '\\downarrow', latex: '$\\downarrow$', tpl: '\\downarrow', tip: 'កករធ្លាក់ចុះ (↓)' },
      { previewTex: '\\mathrm{H_2O}', latex: '$\\mathrm{H_2O}$', tpl: '\\mathrm{H_2O}', tip: 'ទឹក' },
      { previewTex: '\\mathrm{CO_2}', latex: '$\\mathrm{CO_2}$', tpl: '\\mathrm{CO_2}', tip: 'កាបូនឌីអុកស៊ីត' },
      { previewTex: '\\mathrm{O_2}', latex: '$\\mathrm{O_2}$', tpl: '\\mathrm{O_2}', tip: 'អុកស៊ីសែន' },
      { previewTex: '\\mathrm{H_2}', latex: '$\\mathrm{H_2}$', tpl: '\\mathrm{H_2}', tip: 'អ៊ីដ្រូសែន' },
      { previewTex: '\\mathrm{HCl}', latex: '$\\mathrm{HCl}$', tpl: '\\mathrm{HCl}', tip: 'អាស៊ីតក្លរីឌ្រិច' },
      { previewTex: '\\mathrm{H_2SO_4}', latex: '$\\mathrm{H_2SO_4}$', tpl: '\\mathrm{H_2SO_4}', tip: 'អាស៊ីតស៊ុលផួរិច' },
      { previewTex: '\\mathrm{HNO_3}', latex: '$\\mathrm{HNO_3}$', tpl: '\\mathrm{HNO_3}', tip: 'អាស៊ីតនីទ្រិច' },
      { previewTex: '\\mathrm{NaOH}', latex: '$\\mathrm{NaOH}$', tpl: '\\mathrm{NaOH}', tip: 'សូដ្យូមអ៊ីដ្រុកស៊ីត' },
      { previewTex: '\\mathrm{CaCO_3}', latex: '$\\mathrm{CaCO_3}$', tpl: '\\mathrm{CaCO_3}', tip: 'កាល់ស្យូមកាបូណាត' },
      { previewTex: '\\mathrm{NH_3}', latex: '$\\mathrm{NH_3}$', tpl: '\\mathrm{NH_3}', tip: 'អាម៉ូញាក់' },
      { previewTex: '\\mathrm{CH_3COOH}', latex: '$\\mathrm{CH_3COOH}$', tpl: '\\mathrm{CH_3COOH}', tip: 'អាស៊ីតអាសេទិច' },
      { previewTex: '\\mathrm{C_2H_5OH}', latex: '$\\mathrm{C_2H_5OH}$', tpl: '\\mathrm{C_2H_5OH}', tip: 'អេតាណុល' },
      { previewTex: '\\mathrm{H^+}', latex: '$\\mathrm{H^+}$', tpl: '\\mathrm{H^+}', tip: 'អ៊ីយ៉ុង H+' },
      { previewTex: '\\mathrm{OH^-}', latex: '$\\mathrm{OH^-}$', tpl: '\\mathrm{OH^-}', tip: 'អ៊ីយ៉ុង OH-' },
      { previewTex: '\\mathrm{H_3O^+}', latex: '$\\mathrm{H_3O^+}$', tpl: '\\mathrm{H_3O^+}', tip: 'អ៊ីយ៉ុងអ៊ីដ្រូញ៉ូម' },
      { previewTex: '\\mathrm{Fe^{3+}}', latex: '$\\mathrm{Fe^{3+}}$', tpl: '\\mathrm{Fe^{3+}}', tip: 'អ៊ីយ៉ុងដែក III' },
      { previewTex: '\\mathrm{SO_4^{2-}}', latex: '$\\mathrm{SO_4^{2-}}$', tpl: '\\mathrm{SO_4^{2-}}', tip: 'អ៊ីយ៉ុងស៊ុលផាត' },
      { previewTex: 'n = \\frac{m}{M}', latex: '$n = \\frac{m}{M}$', tpl: 'n = \\frac{m}{M}', tip: 'ចំនួនម៉ូលតាមម៉ាស' },
      { previewTex: 'n = \\frac{V}{V_m}', latex: '$n = \\frac{V}{V_m}$', tpl: 'n = \\frac{V}{V_m}', tip: 'ចំនួនម៉ូលឧស្ម័ន' },
      { previewTex: 'C_M = \\frac{n}{V}', latex: '$C_M = \\frac{n}{V}$', tpl: 'C_M = \\frac{n}{V}', tip: 'កំហាប់ជាម៉ូល' },
      { previewTex: 'C\\% = \\frac{m_t}{m_{dd}}\\times 100\\%', latex: '$C\\% = \\frac{m_t}{m_{dd}} \\times 100\\%$', tpl: 'C\\% = \\frac{m_t}{m_{dd}} \\times 100\\%', tip: 'កំហាប់ភាគរយ' },
      { previewTex: '\\mathrm{pH} = -\\log[\\mathrm{H_3O^+}]', latex: '$\\mathrm{pH} = -\\log[\\mathrm{H_3O^+}]$', tpl: '\\mathrm{pH} = -\\log[\\mathrm{H_3O^+}]', tip: 'រូបមន្ត pH' },
      { previewTex: '\\Delta H', latex: '$\\Delta H$', tpl: '\\Delta H', tip: 'អង់តាល់ពីប្រតិកម្ម' },
    ],
  },
  biology: {
    label: 'ជីវវិទ្យា',
    items: [
      { previewTex: '6\\mathrm{CO_2}+6\\mathrm{H_2O}\\to\\mathrm{C_6H_{12}O_6}+6\\mathrm{O_2}', latex: '$6\\mathrm{CO_2} + 6\\mathrm{H_2O} \\xrightarrow{\\text{ពន្លឺ}} \\mathrm{C_6H_{12}O_6} + 6\\mathrm{O_2}$', tpl: '6\\mathrm{CO_2} + 6\\mathrm{H_2O} \\xrightarrow{\\text{ពន្លឺ}} \\mathrm{C_6H_{12}O_6} + 6\\mathrm{O_2}', tip: 'សមីការរស្មីសំយោគ' },
      { previewTex: '\\mathrm{C_6H_{12}O_6}+6\\mathrm{O_2}\\to 6\\mathrm{CO_2}+6\\mathrm{H_2O}+\\mathrm{ATP}', latex: '$\\mathrm{C_6H_{12}O_6} + 6\\mathrm{O_2} \\longrightarrow 6\\mathrm{CO_2} + 6\\mathrm{H_2O} + \\mathrm{ATP}$', tpl: '\\mathrm{C_6H_{12}O_6} + 6\\mathrm{O_2} \\longrightarrow 6\\mathrm{CO_2} + 6\\mathrm{H_2O} + \\mathrm{ATP}', tip: 'សមីការដង្ហើមកោសិកា' },
      { previewTex: '\\mathrm{ATP} \\to \\mathrm{ADP} + \\mathrm{P}_i', latex: '$\\mathrm{ATP} \\longrightarrow \\mathrm{ADP} + \\mathrm{P}_i$', tpl: '\\mathrm{ATP} \\longrightarrow \\mathrm{ADP} + \\mathrm{P}_i', tip: 'បំបែកថាមពល ATP' },
      { previewTex: '2n = 46', latex: '$2n = 46$', tpl: '2n = 46', tip: 'ក្រូម៉ូសូមឌីប្លូអ៊ីត' },
      { previewTex: 'n = 23', latex: '$n = 23$', tpl: 'n = 23', tip: 'ក្រូម៉ូសូមអាប្លូអ៊ីត' },
      { previewTex: 'P : Aa \\times Aa', latex: '$P : Aa \\times Aa$', tpl: 'P : Aa \\times Aa', tip: 'បង្កាត់ម៉ូណូអ៊ីប្រ៊ីត' },
      { previewTex: 'AaBb \\times AaBb', latex: '$AaBb \\times AaBb$', tpl: 'AaBb \\times AaBb', tip: 'បង្កាត់ឌីអ៊ីប្រ៊ីត' },
      { previewTex: 'F_1', latex: '$F_1$', tpl: 'F_1', tip: 'ជំនាន់កូនទី១' },
      { previewTex: 'F_2', latex: '$F_2$', tpl: 'F_2', tip: 'ជំនាន់កូនទី២' },
      { previewTex: 'X^H X^h', latex: '$X^H X^h$', tpl: 'X^H X^h', tip: 'សែនភ្ជាប់ក្រូម៉ូសូមភេទញី' },
      { previewTex: 'X^H Y', latex: '$X^H Y$', tpl: 'X^H Y', tip: 'សែនភ្ជាប់ក្រូម៉ូសូមភេទឈ្មោល' },
      { previewTex: 'I^A I^B', latex: '$I^A I^B$', tpl: 'I^A I^B', tip: 'ក្រុមឈាម AB' },
      { previewTex: 'I^A i', latex: '$I^A i$', tpl: 'I^A i', tip: 'ក្រុមឈាម A អេតេរ៉ូស៊ីកូត' },
      { previewTex: '3 : 1', latex: '$3 : 1$', tpl: '3 : 1', tip: 'សមាមាត្រផេណូទីប 3:1' },
      { previewTex: '1 : 2 : 1', latex: '$1 : 2 : 1$', tpl: '1 : 2 : 1', tip: 'សមាមាត្រសេណូទីប 1:2:1' },
      { previewTex: '9 : 3 : 3 : 1', latex: '$9 : 3 : 3 : 1$', tpl: '9 : 3 : 3 : 1', tip: 'សមាមាត្រឌីអ៊ីប្រ៊ីត 9:3:3:1' },
      { previewTex: "5' \\longrightarrow 3'", latex: "$5' \\longrightarrow 3'$", tpl: "5' \\longrightarrow 3'", tip: 'ទិសដៅសំយោគ ADN/ARN' },
      { previewTex: '\\mathrm{A} = \\mathrm{T}', latex: '$\\mathrm{A} = \\mathrm{T}$', tpl: '\\mathrm{A} = \\mathrm{T}', tip: 'គោលការណ៍បំពេញបាស A=T' },
      { previewTex: '\\mathrm{G} \\equiv \\mathrm{C}', latex: '$\\mathrm{G} \\equiv \\mathrm{C}$', tpl: '\\mathrm{G} \\equiv \\mathrm{C}', tip: 'គោលការណ៍បំពេញបាស G≡C' },
      { previewTex: 'G = \\frac{L\'}{L}', latex: "$G = \\frac{L'}{L}$", tpl: "G = \\frac{L'}{L}", tip: 'ភាពពង្រីកមីក្រូទស្សន៍' },
    ],
  },
};

function KatexMiniButton({ tex }: { tex: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, { displayMode: false, throwOnError: false });
    } catch {
      return tex;
    }
  }, [tex]);
  return <span className="pointer-events-none" dangerouslySetInnerHTML={{ __html: html }} />;
}

export const MathToolbar: React.FC<MathToolbarProps> = ({ onInsertSymbol, className = '', compact = false }) => {
  const [activeSubject, setActiveSubject] = useState<StemToolbarSubject>('math-basic');
  const currentPalette = STEM_MATHTYPE_PALETTES[activeSubject];

  return (
    <div
      className={`${
        compact ? 'p-2' : 'p-2.5'
      } bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-2 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
          របារបញ្ចូលរូបមន្ត MathType (គណិត • វិភាគ • រូប • គីមី • ជីវ)
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {(Object.keys(STEM_MATHTYPE_PALETTES) as StemToolbarSubject[]).map((subj) => (
            <button
              key={subj}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveSubject(subj)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                activeSubject === subj
                  ? 'bg-sky-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-sky-400'
              }`}
            >
              {STEM_MATHTYPE_PALETTES[subj].label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 max-h-40 overflow-y-auto pr-0.5">
        {currentPalette.items.map((sym, idx) => (
          <button
            key={idx}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertSymbol(sym.latex, sym.tpl)}
            title={sym.tip}
            className="px-2 py-1 bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-900/40 border border-slate-200 dark:border-slate-700 hover:border-sky-400 rounded-md text-[11px] text-slate-900 dark:text-slate-100 transition cursor-pointer active:scale-95"
          >
            <KatexMiniButton tex={sym.previewTex} />
          </button>
        ))}
      </div>
    </div>
  );
};

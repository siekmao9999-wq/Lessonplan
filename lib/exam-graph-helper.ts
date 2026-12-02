import { ExamQuestionItem, ExamSubItem, GraphCurveSpec } from '@/types/exam';

/**
 * Formats a clean numeric coordinate/fraction string for SVG labels (e.g. -4/3 instead of -1.333333).
 */
function formatCoordLabel(val: number): string {
  if (Math.abs(val) < 1e-6) return '0';
  const rounded = Math.round(val);
  if (Math.abs(val - rounded) < 1e-4) return String(rounded);
  // Check small exact fractions (denominators 2, 3, 4, 5, 6, 8)
  for (const den of [2, 3, 4, 5, 6, 8]) {
    const num = Math.round(val * den);
    if (Math.abs(val - num / den) < 1e-3) {
      return `${num}/${den}`;
    }
  }
  return val.toFixed(1).replace(/\.0$/, '');
}

/**
 * Parses a numeric/fraction token such as "-16/3", "-\frac{16}{3}", "-8", "+4", "2.5".
 */
function parseCoeff(raw: string | undefined): number | null {
  if (!raw) return null;
  const s = raw
    .replace(/\s+/g, '')
    .replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/[{}()]/g, '')
    .replace(/−/g, '-');

  if (s === '' || s === '+') return 1;
  if (s === '-') return -1;

  const fracMatch = s.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const num = parseFloat(fracMatch[1]);
    const den = parseFloat(fracMatch[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && Math.abs(den) > 1e-9) {
      return num / den;
    }
  }

  const val = parseFloat(s);
  return Number.isFinite(val) ? val : null;
}

/**
 * Cleans LaTeX formatting so regex parsers can reliably read conic equations.
 */
function flattenMathText(raw: string): string {
  return raw
    .replace(/\\displaystyle\b/g, '')
    .replace(/\\left\b|\\right\b/g, '')
    .replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\^\{2\}/g, '^2')
    .replace(/²/g, '^2')
    .replace(/−/g, '-')
    .replace(/\$/g, ' ');
}

function buildParabolaSpec(
  axis: 'horizontal' | 'vertical',
  p: number,
  h: number,
  k: number,
  eqTitle: string
): GraphCurveSpec {
  const absP = Math.max(0.25, Math.abs(p));
  const latusHalf = 2 * absP; // distance from focus to latus rectum endpoints = |2p|

  if (axis === 'horizontal') {
    // (y - k)^2 = 4p(x - h)
    const fx = h + p;
    const fy = k;
    const dirX = h - p;
    const pt1 = { x: fx, y: k + latusHalf };
    const pt2 = { x: fx, y: k - latusHalf };

    const spanX = Math.max(4, Math.ceil(absP * 2.8));
    const spanY = Math.max(4, Math.ceil(latusHalf * 1.45));
    const xMin = p < 0 ? Math.floor(h - spanX) : Math.floor(dirX - Math.max(2, absP * 0.8));
    const xMax = p > 0 ? Math.ceil(h + spanX) : Math.ceil(dirX + Math.max(2, absP * 0.8));
    const halfY = Math.max(spanY, Math.ceil((xMax - xMin) / 2));

    return {
      type: 'parabola',
      parabolaAxis: 'horizontal',
      title: eqTitle,
      h,
      k,
      p,
      directrix: {
        axis: 'x',
        value: dirX,
        label: `x = ${formatCoordLabel(dirX)}`,
      },
      helperGuides: [pt1, pt2],
      keyPoints: [
        { x: h, y: k, label: `V(${formatCoordLabel(h)}, ${formatCoordLabel(k)})`, color: '#0f172a' },
        { x: fx, y: fy, label: `F(${formatCoordLabel(fx)}, ${formatCoordLabel(fy)})`, color: '#dc2626' },
        { x: pt1.x, y: pt1.y, label: `(${formatCoordLabel(pt1.x)}, ${formatCoordLabel(pt1.y)})`, color: '#0369a1' },
        { x: pt2.x, y: pt2.y, label: `(${formatCoordLabel(pt2.x)}, ${formatCoordLabel(pt2.y)})`, color: '#0369a1' },
      ],
      xMin,
      xMax,
      yMin: Math.floor(k - halfY),
      yMax: Math.ceil(k + halfY),
    };
  }

  // Vertical parabola: (x - h)^2 = 4p(y - k)
  const fx = h;
  const fy = k + p;
  const dirY = k - p;
  const pt1 = { x: h + latusHalf, y: fy };
  const pt2 = { x: h - latusHalf, y: fy };

  const spanY = Math.max(4, Math.ceil(absP * 2.8));
  const spanX = Math.max(4, Math.ceil(latusHalf * 1.45));
  const yMin = p < 0 ? Math.floor(k - spanY) : Math.floor(dirY - Math.max(2, absP * 0.8));
  const yMax = p > 0 ? Math.ceil(k + spanY) : Math.ceil(dirY + Math.max(2, absP * 0.8));
  const halfX = Math.max(spanX, Math.ceil((yMax - yMin) / 2));

  return {
    type: 'parabola',
    parabolaAxis: 'vertical',
    title: eqTitle,
    h,
    k,
    p,
    directrix: {
      axis: 'y',
      value: dirY,
      label: `y = ${formatCoordLabel(dirY)}`,
    },
    helperGuides: [pt1, pt2],
    keyPoints: [
      { x: h, y: k, label: `V(${formatCoordLabel(h)}, ${formatCoordLabel(k)})`, color: '#0f172a' },
      { x: fx, y: fy, label: `F(${formatCoordLabel(fx)}, ${formatCoordLabel(fy)})`, color: '#dc2626' },
      { x: pt1.x, y: pt1.y, label: `(${formatCoordLabel(pt1.x)}, ${formatCoordLabel(pt1.y)})`, color: '#0369a1' },
      { x: pt2.x, y: pt2.y, label: `(${formatCoordLabel(pt2.x)}, ${formatCoordLabel(pt2.y)})`, color: '#0369a1' },
    ],
    xMin: Math.floor(h - halfX),
    xMax: Math.ceil(h + halfX),
    yMin,
    yMax,
  };
}

/**
 * Automatically infers a clean GraphCurveSpec from Cambodian math question/solution text
 * for conic sections (parabola, ellipse, hyperbola, circle) and coordinate graphing items.
 */
export function inferGraphSpecFromText(combinedRaw: string): GraphCurveSpec | null {
  if (!combinedRaw) return null;
  const flat = flattenMathText(combinedRaw);

  const isConicOrGraphContext =
    /កោនិក|ប៉ារ៉ាបូល|អេលីប|អ៊ីពែបូល|សង់ក្រាប|គូសក្រាប|គូសរូប|តម្រុយអរតូណរមេ|បន្ទាត់ប្រាប់ទិស|កំណុំ|parabola|ellipse|hyperbola/i.test(
      combinedRaw
    );
  if (!isConicOrGraphContext) return null;

  // 1. Shifted horizontal parabola: (y - k)^2 = coeff * (x - h)
  const shiftedHoriz = flat.match(
    /\(\s*y\s*([+-]\s*\d+(?:\.\d+)?)\s*\)\^2\s*=\s*([+-]?(?:\(\d+(?:\.\d+)?\)\/\(\d+(?:\.\d+)?\)|\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?))\s*\*?\s*\(\s*x\s*([+-]\s*\d+(?:\.\d+)?)\s*\)/
  );
  if (shiftedHoriz) {
    const k = -(parseCoeff(shiftedHoriz[1]) ?? 0);
    const fourP = parseCoeff(shiftedHoriz[2]);
    const h = -(parseCoeff(shiftedHoriz[3]) ?? 0);
    if (fourP !== null && Math.abs(fourP) > 1e-6) {
      return buildParabolaSpec(
        'horizontal',
        fourP / 4,
        h,
        k,
        `ក្រាបប៉ារ៉ាបូល (y ${k >= 0 ? '-' : '+'} ${Math.abs(k)})² = ${formatCoordLabel(fourP)}(x ${h >= 0 ? '-' : '+'} ${Math.abs(h)})`
      );
    }
  }

  // 2. Shifted vertical parabola: (x - h)^2 = coeff * (y - k)
  const shiftedVert = flat.match(
    /\(\s*x\s*([+-]\s*\d+(?:\.\d+)?)\s*\)\^2\s*=\s*([+-]?(?:\(\d+(?:\.\d+)?\)\/\(\d+(?:\.\d+)?\)|\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?))\s*\*?\s*\(\s*y\s*([+-]\s*\d+(?:\.\d+)?)\s*\)/
  );
  if (shiftedVert) {
    const h = -(parseCoeff(shiftedVert[1]) ?? 0);
    const fourP = parseCoeff(shiftedVert[2]);
    const k = -(parseCoeff(shiftedVert[3]) ?? 0);
    if (fourP !== null && Math.abs(fourP) > 1e-6) {
      return buildParabolaSpec(
        'vertical',
        fourP / 4,
        h,
        k,
        `ក្រាបប៉ារ៉ាបូល (x ${h >= 0 ? '-' : '+'} ${Math.abs(h)})² = ${formatCoordLabel(fourP)}(y ${k >= 0 ? '-' : '+'} ${Math.abs(k)})`
      );
    }
  }

  // 3. Standard horizontal parabola: [A] y^2 = B x  OR  [A] y^2 + B x = 0
  const horizStd = flat.match(
    /(?<![a-zA-Z0-9)])([+-]?\d*(?:\.\d+)?)?\s*\*?\s*y\^2\s*=\s*([+-]?(?:\(\d+(?:\.\d+)?\)\/\(\d+(?:\.\d+)?\)|\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?))\s*\*?\s*x(?![a-zA-Z0-9\^])/
  );
  if (horizStd) {
    const lhsCoeff = horizStd[1] ? parseCoeff(horizStd[1]) ?? 1 : 1;
    const rhsCoeff = parseCoeff(horizStd[2]);
    if (rhsCoeff !== null && Math.abs(lhsCoeff) > 1e-6 && Math.abs(rhsCoeff) > 1e-6) {
      const fourP = rhsCoeff / lhsCoeff;
      return buildParabolaSpec(
        'horizontal',
        fourP / 4,
        0,
        0,
        `ក្រាបប៉ារ៉ាបូល y² = ${formatCoordLabel(fourP)}x`
      );
    }
  }
  const horizZero = flat.match(
    /(?<![a-zA-Z0-9)])([+-]?\d*(?:\.\d+)?)?\s*\*?\s*y\^2\s*([+-]\s*\d*(?:\.\d+)?)\s*\*?\s*x\s*=\s*0/
  );
  if (horizZero) {
    const aCoeff = horizZero[1] ? parseCoeff(horizZero[1]) ?? 1 : 1;
    const bCoeff = parseCoeff(horizZero[2]);
    if (bCoeff !== null && Math.abs(aCoeff) > 1e-6 && Math.abs(bCoeff) > 1e-6) {
      const fourP = -bCoeff / aCoeff;
      return buildParabolaSpec(
        'horizontal',
        fourP / 4,
        0,
        0,
        `ក្រាបប៉ារ៉ាបូល y² = ${formatCoordLabel(fourP)}x`
      );
    }
  }

  // 4. Standard vertical parabola: [A] x^2 = B y  OR  [A] x^2 + B y = 0
  const vertStd = flat.match(
    /(?<![a-zA-Z0-9)])([+-]?\d*(?:\.\d+)?)?\s*\*?\s*x\^2\s*=\s*([+-]?(?:\(\d+(?:\.\d+)?\)\/\(\d+(?:\.\d+)?\)|\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?))\s*\*?\s*y(?![a-zA-Z0-9\^])/
  );
  if (vertStd) {
    const lhsCoeff = vertStd[1] ? parseCoeff(vertStd[1]) ?? 1 : 1;
    const rhsCoeff = parseCoeff(vertStd[2]);
    if (rhsCoeff !== null && Math.abs(lhsCoeff) > 1e-6 && Math.abs(rhsCoeff) > 1e-6) {
      const fourP = rhsCoeff / lhsCoeff;
      return buildParabolaSpec(
        'vertical',
        fourP / 4,
        0,
        0,
        `ក្រាបប៉ារ៉ាបូល x² = ${formatCoordLabel(fourP)}y`
      );
    }
  }
  const vertZero = flat.match(
    /(?<![a-zA-Z0-9)])([+-]?\d*(?:\.\d+)?)?\s*\*?\s*x\^2\s*([+-]\s*\d*(?:\.\d+)?)\s*\*?\s*y\s*=\s*0/
  );
  if (vertZero) {
    const aCoeff = vertZero[1] ? parseCoeff(vertZero[1]) ?? 1 : 1;
    const bCoeff = parseCoeff(vertZero[2]);
    if (bCoeff !== null && Math.abs(aCoeff) > 1e-6 && Math.abs(bCoeff) > 1e-6) {
      const fourP = -bCoeff / aCoeff;
      return buildParabolaSpec(
        'vertical',
        fourP / 4,
        0,
        0,
        `ក្រាបប៉ារ៉ាបូល x² = ${formatCoordLabel(fourP)}y`
      );
    }
  }

  // 5. Standard Ellipse: (x^2)/(a2) + (y^2)/(b2) = 1
  const ellipseFrac = flat.match(
    /\(?\s*x\^2\s*\)?\s*\/\s*\(?(\d+(?:\.\d+)?)\)?\s*\+\s*\(?\s*y\^2\s*\)?\s*\/\s*\(?(\d+(?:\.\d+)?)\)?\s*=\s*1/
  );
  if (ellipseFrac) {
    const a2 = parseFloat(ellipseFrac[1]);
    const b2 = parseFloat(ellipseFrac[2]);
    if (a2 > 0 && b2 > 0) {
      const rx = Math.sqrt(a2);
      const ry = Math.sqrt(b2);
      const c = Math.sqrt(Math.abs(a2 - b2));
      const maxR = Math.ceil(Math.max(rx, ry) + 2);
      const foci =
        rx >= ry
          ? [
              { x: c, y: 0, label: `F(${formatCoordLabel(c)}, 0)`, color: '#dc2626' },
              { x: -c, y: 0, label: `F'(${formatCoordLabel(-c)}, 0)`, color: '#dc2626' },
            ]
          : [
              { x: 0, y: c, label: `F(0, ${formatCoordLabel(c)})`, color: '#dc2626' },
              { x: 0, y: -c, label: `F'(0, ${formatCoordLabel(-c)})`, color: '#dc2626' },
            ];
      return {
        type: 'ellipse',
        title: `ក្រាបអេលីប x²/${a2} + y²/${b2} = 1`,
        h: 0,
        k: 0,
        rx,
        ry,
        keyPoints: [
          { x: rx, y: 0, label: `A(${formatCoordLabel(rx)}, 0)` },
          { x: -rx, y: 0, label: `A'(${formatCoordLabel(-rx)}, 0)` },
          { x: 0, y: ry, label: `B(0, ${formatCoordLabel(ry)})` },
          { x: 0, y: -ry, label: `B'(0, ${formatCoordLabel(-ry)})` },
          ...(c > 0.05 ? foci : []),
        ],
        xMin: -maxR,
        xMax: maxR,
        yMin: -maxR,
        yMax: maxR,
      };
    }
  }

  // 6. Standard Hyperbola (horizontal): x^2/a2 - y^2/b2 = 1
  const hypHoriz = flat.match(
    /\(?\s*x\^2\s*\)?\s*\/\s*\(?(\d+(?:\.\d+)?)\)?\s*-\s*\(?\s*y\^2\s*\)?\s*\/\s*\(?(\d+(?:\.\d+)?)\)?\s*=\s*1/
  );
  if (hypHoriz) {
    const a2 = parseFloat(hypHoriz[1]);
    const b2 = parseFloat(hypHoriz[2]);
    if (a2 > 0 && b2 > 0) {
      const rx = Math.sqrt(a2);
      const ry = Math.sqrt(b2);
      const c = Math.sqrt(a2 + b2);
      const maxR = Math.ceil(Math.max(c, rx, ry) + 2);
      return {
        type: 'hyperbola',
        title: `ក្រាបអ៊ីពែបូល x²/${a2} - y²/${b2} = 1`,
        h: 0,
        k: 0,
        rx,
        ry,
        verticalAxis: false,
        keyPoints: [
          { x: rx, y: 0, label: `A(${formatCoordLabel(rx)}, 0)` },
          { x: -rx, y: 0, label: `A'(${formatCoordLabel(-rx)}, 0)` },
          { x: c, y: 0, label: `F(${formatCoordLabel(c)}, 0)`, color: '#dc2626' },
          { x: -c, y: 0, label: `F'(${formatCoordLabel(-c)}, 0)`, color: '#dc2626' },
        ],
        xMin: -maxR,
        xMax: maxR,
        yMin: -maxR,
        yMax: maxR,
      };
    }
  }

  // 7. Standard Hyperbola (vertical): y^2/a2 - x^2/b2 = 1
  const hypVert = flat.match(
    /\(?\s*y\^2\s*\)?\s*\/\s*\(?(\d+(?:\.\d+)?)\)?\s*-\s*\(?\s*x\^2\s*\)?\s*\/\s*\(?(\d+(?:\.\d+)?)\)?\s*=\s*1/
  );
  if (hypVert) {
    const a2 = parseFloat(hypVert[1]);
    const b2 = parseFloat(hypVert[2]);
    if (a2 > 0 && b2 > 0) {
      const ry = Math.sqrt(a2);
      const rx = Math.sqrt(b2);
      const c = Math.sqrt(a2 + b2);
      const maxR = Math.ceil(Math.max(c, rx, ry) + 2);
      return {
        type: 'hyperbola',
        title: `ក្រាបអ៊ីពែបូល y²/${a2} - x²/${b2} = 1`,
        h: 0,
        k: 0,
        rx,
        ry,
        verticalAxis: true,
        keyPoints: [
          { x: 0, y: ry, label: `A(0, ${formatCoordLabel(ry)})` },
          { x: 0, y: -ry, label: `A'(0, ${formatCoordLabel(-ry)})` },
          { x: 0, y: c, label: `F(0, ${formatCoordLabel(c)})`, color: '#dc2626' },
          { x: 0, y: -c, label: `F'(0, ${formatCoordLabel(-c)})`, color: '#dc2626' },
        ],
        xMin: -maxR,
        xMax: maxR,
        yMin: -maxR,
        yMax: maxR,
      };
    }
  }

  // 8. Circle: (x-h)^2 + (y-k)^2 = r^2  OR  x^2 + y^2 = r^2
  const circleStd = flat.match(/x\^2\s*\+\s*y\^2\s*=\s*(\d+(?:\.\d+)?)/);
  if (circleStd) {
    const r2 = parseFloat(circleStd[1]);
    if (r2 > 0) {
      const r = Math.sqrt(r2);
      const maxR = Math.ceil(r + 2);
      return {
        type: 'circle',
        title: `រង្វង់ x² + y² = ${r2}`,
        h: 0,
        k: 0,
        rx: r,
        ry: r,
        keyPoints: [
          { x: 0, y: 0, label: 'O(0, 0)' },
          { x: r, y: 0, label: `R = ${formatCoordLabel(r)}`, color: '#0369a1' },
        ],
        xMin: -maxR,
        xMax: maxR,
        yMin: -maxR,
        yMax: maxR,
      };
    }
  }

  return null;
}

/**
 * Returns the explicit item.graphSpec if present, or automatically infers a conic/graph spec
 * from the item's domain, prompt, solution steps, and final answer.
 */
export function resolveExamItemGraphSpec(item: ExamQuestionItem): GraphCurveSpec | null {
  if (item.graphSpec) return item.graphSpec;
  const combined = [
    item.domain,
    item.prompt,
    ...(item.solutionSteps || []),
    item.finalAnswer,
  ]
    .filter(Boolean)
    .join('\n');
  return inferGraphSpecFromText(combined);
}

/**
 * Resolves a clear individual boxed answer for each sub-item ("ធ្វើហើយមួយឆ្លើយមួយ"):
 * 1) Uses sub.finalAnswer directly if already provided.
 * 2) Extracts the matching sub-item answer from parentFinalAnswer (e.g. "A = -1/24 , B = 3/2 , C = 2/3 , D = -2/3").
 * 3) Falls back to extracting the final conclusion from the last step of sub.solutionSteps.
 */
export function resolveSubItemFinalAnswer(
  sub: ExamSubItem,
  parentFinalAnswer?: string
): string | null {
  const explicit = (sub.finalAnswer || '').trim();
  if (explicit) {
    return explicit;
  }

  // Extract clean label key, e.g. "A." -> "A", "ក." -> "ក", "១." -> "១"
  const cleanLabel = (sub.subLabel || '').replace(/[\.\)\:\s]/g, '').trim();

  // Also check if prompt starts with an identifier like "A = \lim..." or "$A = ..."
  const promptVarMatch = (sub.prompt || '').match(/^\s*\$?\s*([A-Za-z])\s*=/);
  const targetKey = promptVarMatch?.[1] || cleanLabel;

  // Try extracting matching clause from parentFinalAnswer
  if (parentFinalAnswer && targetKey) {
    const cleanedParent = parentFinalAnswer
      .replace(/^ដូចនេះ\s*/u, '')
      .replace(/\s*។\s*$/u, '')
      .trim();

    // Split on commas/semicolons/newlines that sit outside LaTeX braces
    const segments: string[] = [];
    let current = '';
    let braceDepth = 0;
    for (let i = 0; i < cleanedParent.length; i++) {
      const ch = cleanedParent[i];
      if (ch === '{') braceDepth++;
      else if (ch === '}' && braceDepth > 0) braceDepth--;
      if (braceDepth === 0 && (ch === ',' || ch === ';' || ch === '\n')) {
        if (current.trim()) segments.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) segments.push(current.trim());

    const escapedKey = targetKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const keyRegex = new RegExp(`^\\$?\\s*(?:និង\\s*)?${escapedKey}\\s*(?:=|\\.|\\)|:)`, 'u');

    const matched = segments.find((seg) => keyRegex.test(seg));
    if (matched) {
      let ans = matched.replace(/^និង\s*/u, '').trim();
      // Ensure balanced $ delimiters if parent wrapped the entire list in a single $...$
      const dollarCount = (ans.match(/\$/g) || []).length;
      if (dollarCount === 1) {
        ans = ans.replace(/\$/g, '').trim();
      }
      if (!ans.includes('$') && /[=\\^_\/]/.test(ans)) {
        ans = `$${ans}$`;
      }
      return `ដូចនេះ ${ans} ។`;
    }
  }

  // Fallback: extract conclusion from the last step of sub.solutionSteps (e.g., "... នោះ $C = ... = \frac{2}{3}$ (ពិន្ទុ ២)")
  const steps = sub.solutionSteps || [];
  if (steps.length > 0) {
    const lastStep = steps[steps.length - 1]
      .replace(/\(\s*ពិន្ទុ[^)]*\)/g, '')
      .replace(/\(\s*\d+(?:\.\d+)?\s*(?:pt|pts|ពិន្ទុ)?\s*\)/gi, '')
      .trim();

    const conclMatch = lastStep.match(/(?:ដូចនេះ|នោះ|គេបាន|ទទួលបាន)\s*[:៖]?\s*(.+)$/);
    if (conclMatch && conclMatch[1]) {
      let expr = conclMatch[1].replace(/\s*។\s*$/, '').trim();
      // If expression chains multiple "=" like "C = \frac{2}{3}(1) = \frac{2}{3}", keep the clean variable = final value
      const strippedDollar = expr.replace(/^\$|\$$/g, '').trim();
      const eqParts = strippedDollar.split('=').map((p) => p.trim()).filter(Boolean);
      if (eqParts.length >= 3 && /^[A-Za-z][A-Za-z0-9_']*$/.test(eqParts[0])) {
        expr = `$${eqParts[0]} = ${eqParts[eqParts.length - 1]}$`;
      }
      return `ដូចនេះ ${expr} ។`;
    }
  }

  return null;
}

/**
 * Generates a standalone printable SVG string for a GraphCurveSpec.
 * Used both for crisp rendering and for rasterizing to PNG during Word (.docx) export.
 */
export function buildExamGraphSvgMarkup(spec: GraphCurveSpec, clipId = 'exam-graph-clip'): string {
  const width = 360;
  const height = 280;
  const pad = 32;

  const h = spec.h ?? 0;
  const k = spec.k ?? 0;

  let xMin = spec.xMin ?? -6;
  let xMax = spec.xMax ?? 6;
  let yMin = spec.yMin ?? -6;
  let yMax = spec.yMax ?? 6;

  // Enforce 1:1 orthonormal aspect ratio (តម្រុយអរតូណរមេ) for conics/circles so circles aren't squished and parabolas have true geometry
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;
  if (spec.type === 'parabola' || spec.type === 'circle' || spec.type === 'ellipse') {
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;
    const scaleX = plotW / spanX;
    const scaleY = plotH / spanY;
    const scale = Math.min(scaleX, scaleY);
    const neededSpanX = plotW / scale;
    const neededSpanY = plotH / scale;
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    xMin = cx - neededSpanX / 2;
    xMax = cx + neededSpanX / 2;
    yMin = cy - neededSpanY / 2;
    yMax = cy + neededSpanY / 2;
  }

  const toX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * plotW;
  const toY = (y: number) => height - pad - ((y - yMin) / (yMax - yMin)) * plotH;

  const originX = toX(0);
  const originY = toY(0);

  const xStep = xMax - xMin > 16 ? 2 : 1;
  const yStep = yMax - yMin > 16 ? 2 : 1;

  const xTicks: number[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
    if (x !== 0) xTicks.push(x);
  }
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
    if (y !== 0) yTicks.push(y);
  }

  const curvePaths: string[] = [];

  if (spec.type === 'rational') {
    const a = spec.a ?? 1;
    const b = spec.b ?? 0;
    const c = spec.c ?? 0;
    const p = spec.p ?? 0;
    const buildBranch = (start: number, end: number) => {
      const steps = 160;
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const x = start + ((end - start) * i) / steps;
        if (Math.abs(x - p) < 0.08) continue;
        const y = (a * x * x + b * x + c) / (x - p);
        if (y >= yMin - 1 && y <= yMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
      if (pts.length > 1) curvePaths.push(pts.join(' '));
    };
    buildBranch(xMin, p - 0.08);
    buildBranch(p + 0.08, xMax);
  } else if (spec.type === 'hyperbola') {
    const rx = spec.rx ?? 3;
    const ry = spec.ry ?? 5;
    const vertical = spec.verticalAxis ?? true;
    if (vertical) {
      for (const sign of [1, -1]) {
        const pts: string[] = [];
        for (let i = 0; i <= 140; i++) {
          const x = xMin + ((xMax - xMin) * i) / 140;
          const y = k + sign * ry * Math.sqrt(1 + ((x - h) * (x - h)) / (rx * rx));
          if (y >= yMin - 0.5 && y <= yMax + 0.5) {
            pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          }
        }
        if (pts.length > 1) curvePaths.push(pts.join(' '));
      }
    } else {
      for (const sign of [1, -1]) {
        const pts: string[] = [];
        for (let i = 0; i <= 140; i++) {
          const y = yMin + ((yMax - yMin) * i) / 140;
          const x = h + sign * rx * Math.sqrt(1 + ((y - k) * (y - k)) / (ry * ry));
          if (x >= xMin - 0.5 && x <= xMax + 0.5) {
            pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          }
        }
        if (pts.length > 1) curvePaths.push(pts.join(' '));
      }
    }
  } else if (spec.type === 'parabola') {
    const pts: string[] = [];
    if (spec.parabolaAxis === 'horizontal' && spec.p !== undefined && Math.abs(spec.p) > 1e-6) {
      // (y - k)^2 = 4p(x - h) => x = h + (y - k)^2 / (4p)
      for (let i = 0; i <= 180; i++) {
        const y = yMin + ((yMax - yMin) * i) / 180;
        const x = h + ((y - k) * (y - k)) / (4 * spec.p);
        if (x >= xMin - 1 && x <= xMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
    } else if (spec.p !== undefined && Math.abs(spec.p) > 1e-6 && spec.a === undefined) {
      // (x - h)^2 = 4p(y - k) => y = k + (x - h)^2 / (4p)
      for (let i = 0; i <= 180; i++) {
        const x = xMin + ((xMax - xMin) * i) / 180;
        const y = k + ((x - h) * (x - h)) / (4 * spec.p);
        if (y >= yMin - 1 && y <= yMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
    } else {
      const a = spec.a ?? 1;
      const b = spec.b ?? 0;
      const c = spec.c ?? 0;
      for (let i = 0; i <= 160; i++) {
        const x = xMin + ((xMax - xMin) * i) / 160;
        const y = a * x * x + b * x + c;
        if (y >= yMin - 1 && y <= yMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
    }
    if (pts.length > 1) curvePaths.push(pts.join(' '));
  }

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background:#ffffff;font-family:'Times New Roman',Georgia,serif;">`
  );
  parts.push(`<defs><clipPath id="${clipId}"><rect x="${pad}" y="${pad}" width="${plotW}" height="${plotH}" /></clipPath></defs>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" />`);

  // Grid
  for (const x of xTicks) {
    parts.push(`<line x1="${toX(x).toFixed(1)}" y1="${pad}" x2="${toX(x).toFixed(1)}" y2="${height - pad}" stroke="#e2e8f0" stroke-width="0.75" />`);
  }
  for (const y of yTicks) {
    parts.push(`<line x1="${pad}" y1="${toY(y).toFixed(1)}" x2="${width - pad}" y2="${toY(y).toFixed(1)}" stroke="#e2e8f0" stroke-width="0.75" />`);
  }

  // Axes
  const clampedOriginY = Math.max(pad, Math.min(height - pad, originY));
  const clampedOriginX = Math.max(pad, Math.min(width - pad, originX));

  parts.push(`<line x1="${pad}" y1="${clampedOriginY.toFixed(1)}" x2="${width - pad + 10}" y2="${clampedOriginY.toFixed(1)}" stroke="#0f172a" stroke-width="1.35" />`);
  parts.push(`<polygon points="${width - pad + 13},${clampedOriginY.toFixed(1)} ${width - pad + 6},${(clampedOriginY - 3.5).toFixed(1)} ${width - pad + 6},${(clampedOriginY + 3.5).toFixed(1)}" fill="#0f172a" />`);
  parts.push(`<text x="${width - pad + 16}" y="${(clampedOriginY + 4).toFixed(1)}" font-size="12" font-style="italic" font-weight="600" fill="#0f172a">x</text>`);

  parts.push(`<line x1="${clampedOriginX.toFixed(1)}" y1="${height - pad}" x2="${clampedOriginX.toFixed(1)}" y2="${pad - 10}" stroke="#0f172a" stroke-width="1.35" />`);
  parts.push(`<polygon points="${clampedOriginX.toFixed(1)},${pad - 13} ${(clampedOriginX - 3.5).toFixed(1)},${pad - 6} ${(clampedOriginX + 3.5).toFixed(1)},${pad - 6}" fill="#0f172a" />`);
  parts.push(`<text x="${(clampedOriginX + 7).toFixed(1)}" y="${pad - 5}" font-size="12" font-style="italic" font-weight="600" fill="#0f172a">y</text>`);

  parts.push(`<text x="${(clampedOriginX - 11).toFixed(1)}" y="${(clampedOriginY + 13).toFixed(1)}" font-size="10.5" font-style="italic" fill="#334155">O</text>`);

  // Tick marks & numbers
  for (const x of xTicks) {
    if (Math.abs(x) % (xStep === 1 && xTicks.length > 10 ? 2 : xStep) === 0) {
      parts.push(`<line x1="${toX(x).toFixed(1)}" y1="${(clampedOriginY - 2.5).toFixed(1)}" x2="${toX(x).toFixed(1)}" y2="${(clampedOriginY + 2.5).toFixed(1)}" stroke="#334155" stroke-width="0.9" />`);
      parts.push(`<text x="${toX(x).toFixed(1)}" y="${(clampedOriginY + 13).toFixed(1)}" text-anchor="middle" font-size="9" fill="#475569">${x}</text>`);
    }
  }
  for (const y of yTicks) {
    if (Math.abs(y) % (yStep === 1 && yTicks.length > 10 ? 2 : yStep) === 0) {
      parts.push(`<line x1="${(clampedOriginX - 2.5).toFixed(1)}" y1="${toY(y).toFixed(1)}" x2="${(clampedOriginX + 2.5).toFixed(1)}" y2="${toY(y).toFixed(1)}" stroke="#334155" stroke-width="0.9" />`);
      parts.push(`<text x="${(clampedOriginX - 6).toFixed(1)}" y="${(toY(y) + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#475569">${y}</text>`);
    }
  }

  parts.push(`<g clip-path="url(#${clipId})">`);

  // Directrix (for parabolas)
  if (spec.directrix) {
    if (spec.directrix.axis === 'x') {
      const dx = toX(spec.directrix.value);
      parts.push(`<line x1="${dx.toFixed(1)}" y1="${pad}" x2="${dx.toFixed(1)}" y2="${height - pad}" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="5 3" />`);
      parts.push(`<text x="${(dx + 4).toFixed(1)}" y="${pad + 14}" font-size="10.5" font-weight="700" font-style="italic" fill="#dc2626">${esc(spec.directrix.label)}</text>`);
    } else {
      const dy = toY(spec.directrix.value);
      parts.push(`<line x1="${pad}" y1="${dy.toFixed(1)}" x2="${width - pad}" y2="${dy.toFixed(1)}" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="5 3" />`);
      parts.push(`<text x="${width - pad - 54}" y="${(dy - 5).toFixed(1)}" font-size="10.5" font-weight="700" font-style="italic" fill="#dc2626">${esc(spec.directrix.label)}</text>`);
    }
  }

  // Helper dashed projection lines for auxiliary points (e.g. (-2, 4) and (-2, -4))
  if (spec.helperGuides) {
    for (const pt of spec.helperGuides) {
      const px = toX(pt.x);
      const py = toY(pt.y);
      parts.push(`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${clampedOriginY.toFixed(1)}" stroke="#64748b" stroke-width="0.95" stroke-dasharray="3 3" />`);
      parts.push(`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${clampedOriginX.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#64748b" stroke-width="0.95" stroke-dasharray="3 3" />`);
    }
  }

  // Rational asymptotes
  if (spec.type === 'rational' && spec.p !== undefined) {
    parts.push(`<line x1="${toX(spec.p).toFixed(1)}" y1="${pad}" x2="${toX(spec.p).toFixed(1)}" y2="${height - pad}" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3" />`);
  }
  if (spec.type === 'rational' && spec.obliqueM !== undefined) {
    parts.push(`<line x1="${toX(xMin).toFixed(1)}" y1="${toY((spec.obliqueM ?? 1) * xMin + (spec.obliqueK ?? 0)).toFixed(1)}" x2="${toX(xMax).toFixed(1)}" y2="${toY((spec.obliqueM ?? 1) * xMax + (spec.obliqueK ?? 0)).toFixed(1)}" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3" />`);
  }

  // Hyperbola asymptotes & helper box
  if (spec.type === 'hyperbola' && spec.rx && spec.ry) {
    parts.push(`<rect x="${toX(h - spec.rx).toFixed(1)}" y="${toY(k + spec.ry).toFixed(1)}" width="${(toX(h + spec.rx) - toX(h - spec.rx)).toFixed(1)}" height="${(toY(k - spec.ry) - toY(k + spec.ry)).toFixed(1)}" fill="none" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 3" />`);
    parts.push(`<line x1="${toX(xMin).toFixed(1)}" y1="${toY(k + (spec.ry / spec.rx) * (xMin - h)).toFixed(1)}" x2="${toX(xMax).toFixed(1)}" y2="${toY(k + (spec.ry / spec.rx) * (xMax - h)).toFixed(1)}" stroke="#dc2626" stroke-width="1.1" stroke-dasharray="4 3" />`);
    parts.push(`<line x1="${toX(xMin).toFixed(1)}" y1="${toY(k - (spec.ry / spec.rx) * (xMin - h)).toFixed(1)}" x2="${toX(xMax).toFixed(1)}" y2="${toY(k - (spec.ry / spec.rx) * (xMax - h)).toFixed(1)}" stroke="#dc2626" stroke-width="1.1" stroke-dasharray="4 3" />`);
  }

  // Ellipse or Circle
  if ((spec.type === 'ellipse' || spec.type === 'circle') && spec.rx && spec.ry) {
    parts.push(`<ellipse cx="${toX(h).toFixed(1)}" cy="${toY(k).toFixed(1)}" rx="${Math.abs(toX(h + spec.rx) - toX(h)).toFixed(1)}" ry="${Math.abs(toY(k + spec.ry) - toY(k)).toFixed(1)}" fill="none" stroke="#0369a1" stroke-width="2.2" />`);
  }

  // Curve paths
  for (const d of curvePaths) {
    parts.push(`<path d="${d}" fill="none" stroke="#0369a1" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />`);
  }

  // Key labeled points with smart offset so labels don't overlap axes or lines
  if (spec.keyPoints) {
    for (const pt of spec.keyPoints) {
      const px = toX(pt.x);
      const py = toY(pt.y);
      const fill = pt.color || '#0f172a';
      const labelDx = pt.x < h ? -6 : 6;
      const anchor = pt.x < h ? 'end' : 'start';
      const labelDy = pt.y < k ? 13 : -7;
      parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.4" fill="${fill}" stroke="#ffffff" stroke-width="1" />`);
      parts.push(`<text x="${(px + labelDx).toFixed(1)}" y="${(py + labelDy).toFixed(1)}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${fill}">${esc(pt.label)}</text>`);
    }
  }

  parts.push('</g></svg>');
  return parts.join('');
}

/**
 * Browser-only helper: renders a GraphCurveSpec into a crisp PNG Uint8Array for embedding in Word (.docx) exports.
 */
export async function renderExamGraphToPngBytes(spec: GraphCurveSpec): Promise<Uint8Array | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    const svgStr = buildExamGraphSvgMarkup(spec, `docx-clip-${Math.random().toString(36).slice(2, 8)}`);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = url;
      });

      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = 360 * scale;
      canvas.height = 280 * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, 360, 280);

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!pngBlob) return null;
      const buf = await pngBlob.arrayBuffer();
      return new Uint8Array(buf);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

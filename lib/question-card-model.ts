import { ExamPackage, ExamQuestionItem, ExamSubItem, RubricTier, toKhmerDigits } from '@/types/exam';
import { resolveFourSolutionPaths, resolveMcqOptions, WorkedSolutionPath } from '@/lib/exam-mcq-helper';
import { inferGraphSpecFromText, resolveSubItemFinalAnswer } from '@/lib/exam-graph-helper';

export interface MoeysMcqAnalysisEntry {
  label: 'ក' | 'ខ' | 'គ' | 'ឃ';
  isCorrect: boolean;
  analysisText: string;
}

export interface MoeysRubricColumn {
  heading: string; // e.g. 'ចម្លើយ ក' | 'ចម្លើយ ខ' | 'របៀបទី១' | 'របៀបទី២'
  lines: string[];
}

export interface MoeysEssayTierBlock {
  scoreValue: number;
  scoreLabel: string; // e.g. 'ពិន្ទុ ២១' or 'ពិន្ទុ ០'
  isZero: boolean;
  layout: 'two-column' | 'single';
  columns?: [MoeysRubricColumn, MoeysRubricColumn];
  extraSections?: MoeysRubricColumn[];
  lines?: string[];
  showGraphOnFull?: boolean;
}

export interface MoeysQuestionCardModel {
  gradeDisplay: string;
  questionTypeLabel: string;
  mcqOptions: ReturnType<typeof resolveMcqOptions>;
  correctOption?: { label: string; text: string };
  mcqAnalysisEntries: MoeysMcqAnalysisEntry[];
  purposeText: string;
  scoreScaleDisplay: string;
  essayTiers: MoeysEssayTierBlock[];
  fourSolutionPaths: WorkedSolutionPath[];
}

export interface ExpandedQuestionCardUnit {
  cardId: string;
  sourceItem: ExamQuestionItem;
  cardItem: ExamQuestionItem;
  subLabel?: string;
}

/**
 * Removes inline "(ពិន្ទុ ...)" markers inside a step so the rubric tier block
 * matches the clean MoEYS Question Card format where the tier header already states the score.
 */
function cleanStepForCard(raw: string): string {
  return String(raw || '')
    .replace(/\(\s*ពិន្ទុ\s*[០-៩0-9.,]+\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function normalizePurposeText(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'វាស់ស្ទង់ការយល់ដឹង និងសមត្ថភាពអនុវត្តរបស់សិស្ស។';
  return trimmed.replace(/^គោលបំណង(?:នៃសំណួរ)?\s*[៖:]\s*/i, '').trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function balanceMathDollars(raw: string): string {
  const s = raw.trim().replace(/^[,;\s]+|[,;\s]+$/g, '');
  if (!s) return s;

  const dollarCount = (s.match(/(?<!\\)\$/g) || []).length;
  if (dollarCount === 0) {
    if (/\\(?:lim|int|sum|frac|dfrac|sqrt|sin|cos|tan|ln|log)|[=^_]/.test(s)) {
      return `$${s}$`;
    }
    return s;
  }
  if (dollarCount % 2 === 1) {
    if (s.startsWith('$') && !s.endsWith('$')) {
      return `${s}$`;
    }
    if (!s.startsWith('$') && s.endsWith('$')) {
      return `$${s}`;
    }
    const stripped = s.replace(/\$/g, '').trim();
    return `$${stripped}$`;
  }
  return s;
}

function cleanInlineMathSegment(raw: string): string {
  let s = String(raw || '').trim();
  if (!s) return s;

  // Iteratively peel off trailing/leading separators, dangling $, LaTeX spacers, and Khmer conjunctions (និង/ឬ)
  // so `$C = ...$ និង $` becomes `C = ...` before deciding whether to wrap in `$...$`.
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s
      .replace(/^(?:\\quad|\\qquad|\\,|\\;|\\text\{[,\s;]*\}|[,;\s]|។|\$)+/g, '')
      .replace(/(?:\\quad|\\qquad|\\,|\\;|\\text\{[,\s;]*\}|[,;\s]|។|\$)+$/g, '')
      .replace(/(?:^|\s+)(?:និង|ឬ)\s*$/g, '')
      .replace(/([\s$}\])0-9a-zA-Z])(?:និង|ឬ)\s*$/g, '$1')
      .trim();
  }

  if (!s) return s;

  const hasKhmer = /[\u1780-\u17FF]/.test(s);
  if (!hasKhmer) {
    const inner = s.replace(/(?<!\\)\$/g, '').trim();
    if (/\\(?:lim|int|sum|frac|dfrac|sqrt|sin|cos|tan|ln|log)|[=^_]/.test(inner)) {
      return `$${inner}$`;
    }
    return inner;
  }

  return balanceMathDollars(s);
}

function extractFinalRhsFromSteps(steps: string[], label: string): string {
  for (let i = steps.length - 1; i >= 0; i--) {
    const st = cleanStepForCard(steps[i]).replace(/\$/g, '').trim();
    if (!st) continue;
    const eqIdx = st.lastIndexOf('=');
    if (eqIdx >= 0 && eqIdx < st.length - 1) {
      const rhs = st
        .slice(eqIdx + 1)
        .replace(/[។\.]+$/, '')
        .trim();
      if (rhs && rhs.length <= 60) {
        return `ដូចនេះ $${label} = ${rhs}$ ។`;
      }
    }
  }
  return '';
}

function scaleRubricTiersForSubItem(
  parentTiers: RubricTier[],
  parentPoints: number,
  subPoints: number
): RubricTier[] {
  const safeParent = Math.max(1, parentPoints);
  const safeSub = Math.max(1, Math.round(subPoints));

  const tierMap = new Map<number, RubricTier>();
  if (Array.isArray(parentTiers) && parentTiers.length > 0) {
    for (const t of parentTiers) {
      const rawVal = Number(t.scoreValue ?? 0);
      if (rawVal <= 0) {
        tierMap.set(0, {
          scoreValue: 0,
          label: 'ពិន្ទុ ០',
          criteria: t.criteria || 'ចម្លើយផ្សេងទៀត ឬរំលង ។',
        });
        continue;
      }
      const scaled = Math.max(1, Math.min(safeSub, Math.round((rawVal / safeParent) * safeSub)));
      if (!tierMap.has(scaled)) {
        const ratio = scaled / safeSub;
        const cleanCriteria =
          ratio >= 0.99
            ? 'គណនា និងបង្ហាញដំណោះស្រាយបានត្រឹមត្រូវពេញលេញ ។'
            : ratio >= 0.5
            ? 'ដោះស្រាយបានត្រូវមួយផ្នែកធំ ឬភ្លាត់សញ្ញានៅជំហានចុងក្រោយ ។'
            : 'សរសេររូបមន្ត ឬកំណត់បម្រាប់ដំបូងបានត្រឹមត្រូវ ។';
        tierMap.set(scaled, {
          scoreValue: scaled,
          label: `ពិន្ទុ ${toKhmerDigits(scaled)}`,
          criteria: cleanCriteria,
        });
      }
    }
  }

  if (!tierMap.has(safeSub)) {
    tierMap.set(safeSub, {
      scoreValue: safeSub,
      label: `ពិន្ទុ ${toKhmerDigits(safeSub)}`,
      criteria: 'គណនា និងបង្ហាញដំណោះស្រាយបានត្រឹមត្រូវពេញលេញ ។',
    });
  }
  if (!tierMap.has(0)) {
    tierMap.set(0, {
      scoreValue: 0,
      label: 'ពិន្ទុ ០',
      criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។',
    });
  }

  if (tierMap.size === 2 && safeSub >= 4) {
    const mid = Math.round(safeSub * 0.5);
    tierMap.set(mid, {
      scoreValue: mid,
      label: `ពិន្ទុ ${toKhmerDigits(mid)}`,
      criteria: 'ដោះស្រាយបានត្រូវមួយផ្នែក ឬសរសេររូបមន្តត្រឹមត្រូវ ។',
    });
  }

  return Array.from(tierMap.values()).sort((a, b) => b.scoreValue - a.scoreValue);
}

function buildSingleExercisePrompt(parentPrompt: string, subLabel: string, subPrompt: string): string {
  const lead = (parentPrompt || '').trim();
  const subTxt = `${subLabel ? `${subLabel} ` : ''}${subPrompt}`.trim();
  if (!lead) return subTxt;

  const isShortLead =
    lead.length <= 65 &&
    /(?:ខាងក្រោម|ដូចតទៅ)\s*[៖:]?\s*$/.test(lead);

  if (isShortLead) {
    const compactLead = lead.replace(/\s*(?:ខាងក្រោម|ដូចតទៅ)\s*[៖:]?\s*$/, '៖').trim();
    return `${compactLead} ${subTxt}`;
  }

  return `${lead}\n${subTxt}`;
}

interface InlineSubPart {
  label: string;
  promptExpr: string;
  steps: string[];
  finalAnswer: string;
}

/**
 * Detects inline multi-part exercises inside a single prompt when subItems was not populated,
 * e.g. "គណនាលីមីតខាងក្រោម៖ $A = \lim..., B = \lim..., C = \lim..., D = \lim...$"
 * or "១. ... ២. ... ៣. ..." or "ក. ... ខ. ... គ. ...".
 */
function tryExtractInlineSubExercises(item: ExamQuestionItem): {
  leadIn: string;
  parts: InlineSubPart[];
} | null {
  if (item.format === 'mcq') return null;
  const prompt = (item.prompt || '').trim();
  if (!prompt) return null;

  // Pattern A: Named uppercase math equations A = ..., B = ..., C = ..., D = ... (or I_1 = ..., I_2 = ...)
  const matches: { label: string; matchStart: number; eqEnd: number }[] = [];
  let braceDepth = 0;
  for (let i = 0; i < prompt.length; i++) {
    const ch = prompt[i];
    if (ch === '{') {
      braceDepth++;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      continue;
    }
    if (braceDepth !== 0) continue;

    const prev = i > 0 ? prompt[i - 1] : '';
    const isBoundary = i === 0 || /[\s,;។\n$]/.test(prev);
    if (!isBoundary) continue;

    const rest = prompt.slice(i);
    const m = rest.match(/^([A-Z](?:_\{?\d+\}?)?)\s*=\s*(?![=>])/);
    if (m) {
      matches.push({
        label: m[1].replace(/[{}]/g, ''),
        matchStart: i,
        eqEnd: i + m[0].length,
      });
      i += m[0].length - 1;
    }
  }

  if (matches.length >= 2) {
    const distinctLabels = new Set(matches.map((m) => m.label));
    if (distinctLabels.size >= 2) {
      const leadIn = prompt
        .slice(0, matches[0].matchStart)
        .replace(/[$\s,]+$/, '')
        .trim();

      const rawSegments = matches.map((m, idx) => {
        const end = idx + 1 < matches.length ? matches[idx + 1].matchStart : prompt.length;
        const slice = prompt.slice(m.matchStart, end);
        return {
          label: m.label,
          expr: cleanInlineMathSegment(slice),
        };
      });

      const mathSegments = rawSegments.filter((seg) =>
        /\\(?:lim|int|sum|frac|dfrac|sqrt|sin|cos|tan|ln|log)|[+\-*/^]/.test(seg.expr)
      );

      // Guard: if last segment contains a trailing combined question (e.g. "គេឱ្យ A=..., B=... ។ ចូរគណនា A+B"), keep as one item
      const lastSegExpr = rawSegments[rawSegments.length - 1]?.expr || '';
      const hasTrailingCombinedQuestion = /។\s*(?:ចូរ|គណនា|បង្ហាញ|កំណត់|រក|ផ្ទៀងផ្ទាត់)/.test(lastSegExpr);

      if (mathSegments.length >= 2 && !hasTrailingCombinedQuestion) {
        const stepsByLabel = new Map<string, string[]>();
        rawSegments.forEach((s) => stepsByLabel.set(s.label, []));

        let activeLabel = '';
        for (const step of item.solutionSteps || []) {
          const clean = String(step || '').trim();
          if (!clean) continue;

          let matchedLabel = '';
          for (const seg of rawSegments) {
            const pat = new RegExp(`^\\$?\\s*${escapeRegExp(seg.label)}\\s*(?:=|\\.|:|៖)`);
            if (pat.test(clean)) {
              matchedLabel = seg.label;
              break;
            }
          }

          if (matchedLabel) {
            activeLabel = matchedLabel;
            stepsByLabel.get(activeLabel)?.push(clean);
          } else if (activeLabel) {
            stepsByLabel.get(activeLabel)?.push(clean);
          }
        }

        const parts: InlineSubPart[] = rawSegments.map((seg, idx) => {
          let steps = stepsByLabel.get(seg.label) || [];
          if (steps.length === 0 && (item.solutionSteps || []).length === rawSegments.length) {
            steps = [item.solutionSteps[idx]];
          }
          const finalAns =
            extractFinalRhsFromSteps(steps, seg.label) ||
            `ដូចនេះ $${seg.label}$ ត្រូវបានគណនាតាមជំហានខាងលើ ។`;
          return {
            label: seg.label,
            promptExpr: seg.expr,
            steps,
            finalAnswer: finalAns,
          };
        });

        return { leadIn, parts };
      }
    }
  }

  // Pattern B: Sequential Khmer/Arabic numbered sub-exercises in prompt (e.g. "ក. ... ខ. ..." or "១. ... ២. ...")
  const seqGroups: string[][] = [
    ['ក.', 'ខ.', 'គ.', 'ឃ.', 'ង.'],
    ['១.', '២.', '៣.', '៤.', '៥.'],
    ['1.', '2.', '3.', '4.', '5.'],
    ['1)', '2)', '3)', '4)', '5)'],
  ];

  for (const seq of seqGroups) {
    const found: { label: string; start: number }[] = [];
    let searchFrom = 0;
    for (const marker of seq) {
      const re = new RegExp(`(?:^|[\\n\\s])${escapeRegExp(marker)}\\s+`);
      const slice = prompt.slice(searchFrom);
      const m = re.exec(slice);
      if (!m) break;
      const offset = m[0].startsWith(marker) ? 0 : 1;
      const pos = searchFrom + m.index + offset;
      found.push({ label: marker, start: pos });
      searchFrom = pos + marker.length;
    }

    if (found.length >= 2) {
      const leadIn = prompt.slice(0, found[0].start).trim();
      const rawSegments = found.map((f, idx) => {
        const end = idx + 1 < found.length ? found[idx + 1].start : prompt.length;
        const body = prompt.slice(f.start + f.label.length, end).trim();
        return { label: f.label, expr: body };
      });

      const stepsByLabel = new Map<string, string[]>();
      rawSegments.forEach((s) => stepsByLabel.set(s.label, []));
      let activeLabel = '';

      for (const step of item.solutionSteps || []) {
        const clean = String(step || '').trim();
        if (!clean) continue;
        const matched = rawSegments.find(
          (seg) => clean.startsWith(seg.label) || clean.startsWith(seg.label.replace(/\.$/, ''))
        );
        if (matched) {
          activeLabel = matched.label;
          stepsByLabel.get(activeLabel)?.push(clean);
        } else if (activeLabel) {
          stepsByLabel.get(activeLabel)?.push(clean);
        }
      }

      const parts: InlineSubPart[] = rawSegments.map((seg, idx) => {
        let steps = stepsByLabel.get(seg.label) || [];
        if (steps.length === 0 && (item.solutionSteps || []).length === rawSegments.length) {
          steps = [item.solutionSteps[idx]];
        }
        const cleanLbl = seg.label.replace(/[.)]+$/, '');
        const finalAns = extractFinalRhsFromSteps(steps, cleanLbl) || item.finalAnswer || '';
        return {
          label: cleanLbl,
          promptExpr: `${seg.label} ${seg.expr}`,
          steps,
          finalAnswer: finalAns,
        };
      });

      return { leadIn, parts };
    }
  }

  return null;
}

/**
 * Expands multi-exercise items (either `subItems.length >= 2` or inline `A = ..., B = ..., C = ..., D = ...`)
 * so that Question Cards display strictly ONE exercise per card (មួយលំហាត់ មួយប័ណ្ណ).
 */
export function expandItemsForQuestionCards(items: ExamQuestionItem[]): ExpandedQuestionCardUnit[] {
  const units: ExpandedQuestionCardUnit[] = [];

  for (const item of items) {
    // Case 1: Explicit subItems (>= 2 exercises)
    if (Array.isArray(item.subItems) && item.subItems.length >= 2) {
      const totalSubPts = item.subItems.reduce(
        (sum, s) => sum + (Number(s.points) > 0 ? Number(s.points) : 0),
        0
      );
      const safeParentPts = Math.max(1, item.points || totalSubPts || item.subItems.length);

      item.subItems.forEach((sub, si) => {
        const cleanSub = sub.subLabel.replace(/[.\s៖:()]+$/g, '').trim() || String(si + 1);
        const subPts =
          Number(sub.points) > 0
            ? Math.round(Number(sub.points))
            : Math.max(1, Math.round(safeParentPts / item.subItems!.length));
        const subDuration = Math.max(
          2,
          Math.round((item.durationMinutes || 10) * (subPts / Math.max(1, totalSubPts || safeParentPts)))
        );
        const subAns = resolveSubItemFinalAnswer(sub, item.finalAnswer) ?? undefined;
        const combinedPrompt = buildSingleExercisePrompt(item.prompt, sub.subLabel, sub.prompt);

        const inferredSubGraph = inferGraphSpecFromText(
          [item.domain, sub.prompt, ...(sub.solutionSteps || []), subAns || ''].join('\n')
        );
        const subMentionsGraph = /ក្រាប|សង់|ប៉ារ៉ាបូល|អេលីប|អ៊ីពែបូល|ប្លង់|គូប|ត្រីកោណ/.test(
          `${sub.prompt} ${(sub.solutionSteps || []).join(' ')}`
        );

        const splitItem: ExamQuestionItem = {
          ...item,
          code: `${item.code}-${cleanSub}`,
          orderLabel: `${item.orderLabel} (${cleanSub})`,
          points: subPts,
          durationMinutes: subDuration,
          prompt: combinedPrompt,
          subItems: undefined,
          alternativeSolutionSteps: undefined,
          studentMistakeSolutions: undefined,
          solutionSteps:
            sub.solutionSteps && sub.solutionSteps.length > 0 ? sub.solutionSteps : item.solutionSteps,
          finalAnswer: subAns || item.finalAnswer,
          rubricTiers: scaleRubricTiersForSubItem(item.rubricTiers, safeParentPts, subPts),
          graphSpec: inferredSubGraph || (subMentionsGraph ? item.graphSpec : undefined),
          variationTable: /តារាងអថេរភាព|អថេរភាព|សិក្សាអនុគមន៍/.test(sub.prompt)
            ? item.variationTable
            : undefined,
        };

        units.push({
          cardId: `${item.id}__sub_${si}`,
          sourceItem: item,
          cardItem: splitItem,
          subLabel: cleanSub,
        });
      });
      continue;
    }

    // Case 2: Inline multi-exercises inside prompt (e.g. A = ..., B = ..., C = ..., D = ...)
    const inlineSplit = tryExtractInlineSubExercises(item);
    if (inlineSplit && inlineSplit.parts.length >= 2) {
      const partCount = inlineSplit.parts.length;
      const safeParentPts = Math.max(1, item.points || partCount * 5);
      const basePts = Math.max(1, Math.floor(safeParentPts / partCount));
      let remainder = safeParentPts - basePts * partCount;

      inlineSplit.parts.forEach((part, pi) => {
        const subPts = basePts + (remainder > 0 ? (remainder--, 1) : 0);
        const subDuration = Math.max(2, Math.round((item.durationMinutes || 10) / partCount));
        const combinedPrompt = buildSingleExercisePrompt(inlineSplit.leadIn, '', part.promptExpr);

        const splitItem: ExamQuestionItem = {
          ...item,
          code: `${item.code}-${part.label}`,
          orderLabel: `${item.orderLabel} (${part.label})`,
          points: subPts,
          durationMinutes: subDuration,
          prompt: combinedPrompt,
          subItems: undefined,
          alternativeSolutionSteps: undefined,
          studentMistakeSolutions: undefined,
          solutionSteps:
            part.steps.length > 0 ? part.steps : [`គណនាកន្សោម ${part.promptExpr}`],
          finalAnswer: part.finalAnswer || item.finalAnswer,
          rubricTiers: scaleRubricTiersForSubItem(item.rubricTiers, safeParentPts, subPts),
        };

        units.push({
          cardId: `${item.id}__inline_${pi}`,
          sourceItem: item,
          cardItem: splitItem,
          subLabel: part.label,
        });
      });
      continue;
    }

    // Case 3: Single standalone exercise -> 1 card
    units.push({
      cardId: item.id,
      sourceItem: item,
      cardItem: item,
    });
  }

  return units;
}

function sliceProgressiveSteps(
  rawSteps: string[],
  finalLine: string | undefined,
  ratio: number
): string[] {
  const cleaned = rawSteps.map(cleanStepForCard).filter(Boolean);
  if (cleaned.length === 0) {
    return finalLine ? [cleanStepForCard(finalLine)] : [];
  }

  if (ratio >= 0.99) {
    const out = [...cleaned];
    if (finalLine) {
      const cleanFinal = cleanStepForCard(finalLine);
      const last = out[out.length - 1] || '';
      if (cleanFinal && !last.includes(cleanFinal.replace(/^ដូច្នេះ\s*[៖:]?\s*/, ''))) {
        out.push(cleanFinal.startsWith('ដូច្នេះ') ? cleanFinal : `ដូច្នេះ ${cleanFinal}`);
      }
    }
    return out;
  }

  if (ratio >= 0.65) {
    const count = cleaned.length <= 2 ? cleaned.length : Math.max(2, Math.ceil(cleaned.length * 0.78));
    return cleaned.slice(0, count);
  }

  if (ratio >= 0.3) {
    const count = cleaned.length === 1 ? 1 : Math.max(1, Math.ceil(cleaned.length * 0.5));
    return cleaned.slice(0, count);
  }

  return [cleaned[0]];
}

function buildSubItemLinesForTier(
  sub: ExamSubItem,
  fallbackFinal: string,
  ratio: number,
  colIndex: number
): string[] {
  const subAns = resolveSubItemFinalAnswer(sub, fallbackFinal) ?? undefined;
  const cleanedSteps = (sub.solutionSteps || []).map(cleanStepForCard).filter(Boolean);

  if (ratio >= 0.3 && ratio < 0.65) {
    if (colIndex === 0) {
      return sliceProgressiveSteps(cleanedSteps, subAns, 1);
    }
    return cleanedSteps.length > 0 ? [cleanedSteps[0]] : subAns ? [cleanStepForCard(subAns)] : [];
  }

  if (ratio >= 0.65 && ratio < 0.99) {
    if (colIndex === 0) {
      return sliceProgressiveSteps(cleanedSteps, subAns, 1);
    }
    return sliceProgressiveSteps(cleanedSteps, undefined, 0.68);
  }

  if (ratio < 0.3) {
    return cleanedSteps.length > 0 ? [cleanedSteps[0]] : [];
  }

  return sliceProgressiveSteps(cleanedSteps, subAns, 1);
}

export function buildMoeysQuestionCardModel(
  item: ExamQuestionItem,
  pkg: ExamPackage
): MoeysQuestionCardModel {
  const m = pkg.metadata;
  const gradeClean = (m.grade || '').replace(/^ថ្នាក់ទី\s*/, '').trim();
  const gradeDisplay =
    m.track && m.track !== 'ទូទៅ' && !gradeClean.includes(m.track)
      ? `${gradeClean} ${m.track}`.trim()
      : gradeClean || m.grade;

  const isMcq = item.format === 'mcq';
  const questionTypeLabel = isMcq ? 'ពហុជ្រើសរើស' : 'សរសេរ';
  const mcqOptions = isMcq ? resolveMcqOptions(item) : [];
  const correctOpt = mcqOptions.find((o) => o.isCorrect) || mcqOptions[0];
  const fourSolutionPaths = resolveFourSolutionPaths(item);

  // Build concise 4-line ការវិភាគជម្រើសចម្លើយ matching official MoEYS MCQ cards (PDF pp. 1-3)
  let mcqAnalysisEntries: MoeysMcqAnalysisEntry[] = [];
  if (isMcq) {
    const mistakePaths = fourSolutionPaths.filter((p) => !p.isCorrect);
    let mistakeCursor = 0;

    mcqAnalysisEntries = mcqOptions.map((opt) => {
      let analysis = String(opt.analysis || '').trim();
      if (opt.isCorrect) {
        if (!analysis || analysis === 'ជាចម្លើយត្រឹមត្រូវ។') {
          analysis = 'ជាចម្លើយត្រឹមត្រូវ';
        }
      } else {
        if (!analysis || analysis.length < 6) {
          const fallbackMistake = mistakePaths[mistakeCursor];
          mistakeCursor++;
          analysis =
            fallbackMistake?.explanation?.trim() ||
            'សិស្សគិតច្រឡំជំហាន ឬសញ្ញាក្នុងពេលគណនា';
        }
      }
      return {
        label: opt.label,
        isCorrect: opt.isCorrect,
        analysisText: analysis,
      };
    });
  }

  // Build Essay អត្រាកំណែ (matching official MoEYS Essay cards, PDF pp. 4-15)
  const rawTiers =
    Array.isArray(item.rubricTiers) && item.rubricTiers.length > 0
      ? [...item.rubricTiers]
      : [
          { scoreValue: item.points, label: `ពិន្ទុ ${item.points}`, criteria: 'ដោះស្រាយត្រឹមត្រូវពេញលេញ។' },
          { scoreValue: Math.max(1, Math.round(item.points * 0.5)), label: 'ពិន្ទុមធ្យម', criteria: 'ដោះស្រាយត្រូវមួយផ្នែក។' },
          { scoreValue: Math.min(2, Math.max(1, Math.floor(item.points * 0.2))), label: 'ពិន្ទុតិច', criteria: 'សរសេររូបមន្ត ឬបម្រាប់ត្រឹមត្រូវ។' },
          { scoreValue: 0, label: 'ពិន្ទុ 0', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' },
        ];

  const tierMap = new Map<number, (typeof rawTiers)[number]>();
  for (const t of rawTiers) {
    const val = Number.isFinite(Number(t.scoreValue)) ? Number(t.scoreValue) : 0;
    if (!tierMap.has(val)) {
      tierMap.set(val, { ...t, scoreValue: val });
    }
  }
  if (!tierMap.has(0)) {
    tierMap.set(0, { scoreValue: 0, label: 'ពិន្ទុ 0', criteria: 'ចម្លើយផ្សេងទៀត ឬរំលង ។' });
  }

  const tiersAsc = Array.from(tierMap.values()).sort((a, b) => a.scoreValue - b.scoreValue);
  const tiersDesc = [...tiersAsc].reverse();
  const maxScore = Math.max(1, item.points || tiersDesc[0]?.scoreValue || 1);

  const scoreScaleDisplay = tiersAsc.map((t) => toKhmerDigits(t.scoreValue)).join(' , ');

  const hasSubItems = Boolean(item.subItems && item.subItems.length >= 2);
  const hasAltMethod = Boolean(
    !hasSubItems && item.alternativeSolutionSteps && item.alternativeSolutionSteps.length > 0
  );

  const essayTiers: MoeysEssayTierBlock[] = tiersDesc.map((tier, tierIdx) => {
    const isZero = tier.scoreValue <= 0;
    const scoreLabel = `ពិន្ទុ ${toKhmerDigits(tier.scoreValue)}`;

    if (isZero) {
      return {
        scoreValue: 0,
        scoreLabel,
        isZero: true,
        layout: 'single',
        lines: [tier.criteria?.trim() || 'ចម្លើយផ្សេងទៀត ឬរំលង ។'],
      };
    }

    const ratio = tierIdx === 0 ? 1 : tier.scoreValue / maxScore;

    if (hasSubItems && item.subItems) {
      const subA = item.subItems[0];
      const subB = item.subItems[1];
      const leftHeading = `ចម្លើយ ${subA.subLabel.replace(/\.$/, '')}`;
      const rightHeading = `ចម្លើយ ${subB.subLabel.replace(/\.$/, '')}`;

      const leftLines = buildSubItemLinesForTier(subA, item.finalAnswer, ratio, 0);
      const rightLines = buildSubItemLinesForTier(subB, item.finalAnswer, ratio, 1);

      const extraSections: MoeysRubricColumn[] = [];
      for (let extraIdx = 2; extraIdx < item.subItems.length; extraIdx++) {
        const extraSub = item.subItems[extraIdx];
        const extraLines = buildSubItemLinesForTier(extraSub, item.finalAnswer, ratio, extraIdx);
        if (extraLines.length > 0) {
          extraSections.push({
            heading: `ចម្លើយ ${extraSub.subLabel.replace(/\.$/, '')}`,
            lines: extraLines,
          });
        }
      }

      return {
        scoreValue: tier.scoreValue,
        scoreLabel,
        isZero: false,
        layout: 'two-column',
        columns: [
          { heading: leftHeading, lines: leftLines.length > 0 ? leftLines : [tier.criteria] },
          { heading: rightHeading, lines: rightLines.length > 0 ? rightLines : ['—'] },
        ],
        extraSections: extraSections.length > 0 ? extraSections : undefined,
        showGraphOnFull: tierIdx === 0,
      };
    }

    if (hasAltMethod && item.alternativeSolutionSteps) {
      const leftLines = sliceProgressiveSteps(item.solutionSteps || [], item.finalAnswer, ratio);
      const rightLines = sliceProgressiveSteps(
        item.alternativeSolutionSteps || [],
        item.finalAnswer,
        ratio
      );

      return {
        scoreValue: tier.scoreValue,
        scoreLabel,
        isZero: false,
        layout: 'two-column',
        columns: [
          { heading: 'របៀបទី១', lines: leftLines.length > 0 ? leftLines : [tier.criteria] },
          { heading: 'របៀបទី២', lines: rightLines.length > 0 ? rightLines : [tier.criteria] },
        ],
        showGraphOnFull: tierIdx === 0,
      };
    }

    const cleanedMain = (item.solutionSteps || []).map(cleanStepForCard).filter(Boolean);
    let singleLines: string[];

    if (cleanedMain.length <= 1 && tierIdx > 0 && tier.criteria?.trim()) {
      singleLines = [tier.criteria.trim()];
    } else if (cleanedMain.length > 0) {
      singleLines = sliceProgressiveSteps(cleanedMain, item.finalAnswer, ratio);
    } else {
      singleLines = [tier.criteria?.trim() || cleanStepForCard(item.finalAnswer)];
    }

    return {
      scoreValue: tier.scoreValue,
      scoreLabel,
      isZero: false,
      layout: 'single',
      lines: singleLines,
      showGraphOnFull: tierIdx === 0,
    };
  });

  return {
    gradeDisplay,
    questionTypeLabel,
    mcqOptions,
    correctOption: correctOpt ? { label: correctOpt.label, text: correctOpt.text } : undefined,
    mcqAnalysisEntries,
    purposeText: normalizePurposeText(item.questionPurpose),
    scoreScaleDisplay,
    essayTiers,
    fourSolutionPaths,
  };
}

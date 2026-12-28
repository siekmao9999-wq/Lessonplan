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
  ShadingType,
  PageOrientation,
  VerticalAlign,
  ImageRun,
  ISectionOptions,
} from 'docx';
import { ExamPackage, ExamQuestionItem, toKhmerDigits } from '@/types/exam';
import { textToParagraphChildren } from '@/lib/export-docx';
import { applyNoProofToDocx, buildNoProofStyles } from '@/lib/docx-proofing';
import {
  inferGraphSpecFromText,
  renderExamGraphToPngBytes,
  resolveExamItemGraphSpec,
  resolveSubItemFinalAnswer,
} from '@/lib/exam-graph-helper';
import {
  buildOfficialNgsSections,
  shouldUseFourColMcq,
  isFormulaSubItemGrid,
  shouldUseTwoColProseSubs,
  formatNgsSubDisplay,
  resolveMcqOptions,
} from '@/lib/exam-mcq-helper';
import { buildMoeysQuestionCardModel, expandItemsForQuestionCards } from '@/lib/question-card-model';

const FONT_BODY = 'Khmer OS Siemreap';
const FONT_TITLE = 'Khmer OS Muol Light';
// Exact ISO A4 dimensions in twips (1 mm = 56.6929 twips): 210mm x 297mm
const A4_WIDTH_TWIPS = 11906;
const A4_HEIGHT_TWIPS = 16838;
const COLOR_INK = '0F172A';
const COLOR_MUTED = '475569';
const COLOR_ACCENT = '0369A1';
const COLOR_HEADER_BG = 'F1F5F9';
const COLOR_BOX_BG = 'F8FAFC';

const SOLID_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '334155',
};

const ALL_BORDERS = {
  top: SOLID_BORDER,
  bottom: SOLID_BORDER,
  left: SOLID_BORDER,
  right: SOLID_BORDER,
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

type CellBorders = {
  top?: (typeof SOLID_BORDER) | (typeof NO_BORDERS)['top'];
  bottom?: (typeof SOLID_BORDER) | (typeof NO_BORDERS)['bottom'];
  left?: (typeof SOLID_BORDER) | (typeof NO_BORDERS)['left'];
  right?: (typeof SOLID_BORDER) | (typeof NO_BORDERS)['right'];
};

function makeCell(
  children: (Paragraph | Table)[],
  opts: {
    widthPct?: number;
    columnSpan?: number;
    rowSpan?: number;
    shading?: string;
    borders?: CellBorders;
    vAlign?: 'top' | 'center' | 'bottom';
    margins?: { top?: number; bottom?: number; left?: number; right?: number };
  } = {}
): TableCell {
  return new TableCell({
    children,
    columnSpan: opts.columnSpan,
    rowSpan: opts.rowSpan,
    verticalAlign: opts.vAlign || VerticalAlign.CENTER,
    width: opts.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: opts.shading ? { type: ShadingType.CLEAR, fill: opts.shading } : undefined,
    borders: opts.borders || ALL_BORDERS,
    margins: opts.margins || { top: 70, bottom: 70, left: 100, right: 100 },
  });
}

function pRich(
  text: string,
  opts: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    font?: string;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    indentLeft?: number;
  } = {}
): Paragraph {
  return new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    spacing: {
      before: opts.spaceBefore ?? 30,
      after: opts.spaceAfter ?? 50,
      line: 300,
    },
    indent: opts.indentLeft ? { left: opts.indentLeft } : undefined,
    children: textToParagraphChildren(text, {
      bold: opts.bold,
      italics: opts.italics,
      size: opts.size ?? 21, // 10.5pt
      font: opts.font || FONT_BODY,
      color: opts.color || COLOR_INK,
    }),
  });
}

function pMoul(
  text: string,
  size = 24,
  align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.CENTER,
  spaceAfter = 60
): Paragraph {
  return new Paragraph({
    alignment: align,
    spacing: { before: 40, after: spaceAfter, line: 320 },
    children: [
      new TextRun({
        text,
        font: FONT_TITLE,
        size,
        color: COLOR_INK,
      }),
    ],
  });
}

function groupItemsBySection(items: ExamQuestionItem[]): { section: string; items: ExamQuestionItem[] }[] {
  const groups: { section: string; items: ExamQuestionItem[] }[] = [];
  for (const item of items) {
    const key = item.sectionGroup || item.orderLabel;
    const existing = groups.find((g) => g.section === key);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.push({ section: key, items: [item] });
    }
  }
  return groups;
}

// =========================================================================
// 1. EXAM PAPER SECTION (Portrait A4 — Official MoEYS / Hun Sen Skun NGS Template)
// =========================================================================
function buildExamPaperSection(pkg: ExamPackage): ISectionOptions {
  const m = pkg.metadata;
  const children: (Paragraph | Table)[] = [];
  const ngsSections = buildOfficialNgsSections(pkg.items);
  const noteSummary = ngsSections
    .map((sec) => `${sec.title} ${toKhmerDigits(sec.totalPoints)}ពិន្ទុ`)
    .join(', ');

  // Top Bordered Header Table (Official NGS 3-Column Layout)
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pMoul('ក្រសួងអប់រំ យុវជន និងកីឡា', 20, AlignmentType.LEFT, 15),
              pMoul(m.schoolName, 19, AlignmentType.LEFT, 15),
              pRich(m.examTitle, { bold: true, size: 19, spaceAfter: 25 }),
              pRich('ហត្ថលេខាអនុរក្ស:', { bold: true, size: 18, spaceAfter: 20 }),
              pRich('១. ..............................', { size: 18, spaceAfter: 20 }),
              pRich('២. ..............................', { size: 18, spaceAfter: 10 }),
            ],
            { widthPct: 33, borders: NO_BORDERS, margins: { top: 80, bottom: 40, left: 100, right: 50 } }
          ),
          makeCell(
            [
              pRich('', { size: 16, spaceAfter: 110 }),
              pRich(`សម័យប្រឡង: ${m.examSessionDate || '............................'}`, { bold: true, size: 18, spaceAfter: 25 }),
              pRich('នាមត្រកូល និងនាមខ្លួន: ........................', { bold: true, size: 18, spaceAfter: 25 }),
              pRich('ថ្ងៃខែឆ្នាំកំណើត: ..............................', { bold: true, size: 18, spaceAfter: 25 }),
              pRich('ហត្ថលេខា: ....................................', { bold: true, size: 18, spaceAfter: 10 }),
            ],
            { widthPct: 42, borders: NO_BORDERS, margins: { top: 80, bottom: 40, left: 40, right: 40 } }
          ),
          makeCell(
            [
              pRich('លេខបន្ទប់: ...............', { bold: true, size: 18, spaceAfter: 25 }),
              pRich('លេខតុ: ...................', { bold: true, size: 18, spaceAfter: 25 }),
              pRich('មណ្ឌលប្រឡង: .............', { bold: true, size: 18, spaceAfter: 70 }),
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                  new TableRow({
                    children: [
                      makeCell(
                        [pRich('អក្សរសម្ងាត់..................', { bold: true, size: 18, align: AlignmentType.CENTER })],
                        { widthPct: 100, margins: { top: 55, bottom: 55, left: 40, right: 40 } }
                      ),
                    ],
                  }),
                ],
              }),
            ],
            { widthPct: 25, borders: NO_BORDERS, margins: { top: 80, bottom: 40, left: 40, right: 100 } }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeCell(
            [
              pRich(
                '➢  បេក្ខជនមិនត្រូវធ្វើសញ្ញាសម្គាល់អ្វីមួយនៅលើសន្លឹកប្រឡងឡើយ ។ សន្លឹកប្រឡងណាដែលមានសញ្ញាសម្គាល់នឹងត្រូវបានពិន្ទុសូន្យ ។',
                { size: 17, spaceBefore: 30, spaceAfter: 30 }
              ),
            ],
            { widthPct: 100, columnSpan: 3, borders: NO_BORDERS, margins: { top: 30, bottom: 60, left: 100, right: 100 } }
          ),
        ],
      }),
    ],
  });
  children.push(headerTable);

  // Dotted Scissor Cut Line
  children.push(
    new Paragraph({
      spacing: { before: 40, after: 40 },
      border: {
        bottom: { color: '000000', space: 1, style: BorderStyle.DOTTED, size: 6 },
      },
      children: [new TextRun({ text: '✂', font: 'Segoe UI Symbol', size: 18, color: COLOR_INK })],
    })
  );

  // បញ្ជាក់៖ grading note line
  children.push(
    pRich(
      `បញ្ជាក់៖  ពិន្ទុ ត្រូវបានបែងចែកតាមផ្នែកនីមួយៗនៃវិញ្ញាសា (${noteSummary}) ពិន្ទុសរុប ${toKhmerDigits(m.totalScore)}ពិន្ទុ ។`,
      { size: 18, spaceBefore: 20, spaceAfter: 60 }
    )
  );

  // Lower Banner Table (Left: ពិន្ទុ stamp | Center: វិញ្ញាសា ៖ / Grade / Duration / Total / ប្រធាន | Right: អក្សរសម្ងាត់ Box)
  const bannerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pRich('ពិន្ទុ', { bold: true, size: 20, align: AlignmentType.CENTER, spaceAfter: 20 }),
              pRich('--------', { size: 18, align: AlignmentType.CENTER, spaceAfter: 20 }),
              pRich(toKhmerDigits(m.totalScore), { bold: true, size: 20, align: AlignmentType.CENTER }),
            ],
            { widthPct: 16, margins: { top: 90, bottom: 90, left: 40, right: 40 } }
          ),
          makeCell(
            [
              pMoul(
                `វិញ្ញាសា ៖ ${m.subject}${m.track !== 'ទូទៅ' ? ` (${m.track})` : ''}     ${m.grade}`,
                21,
                AlignmentType.CENTER,
                25
              ),
              pRich(
                `រយៈពេល ${toKhmerDigits(m.durationMinutes)} នាទី       ពិន្ទុសរុប ${toKhmerDigits(m.totalScore)}`,
                { bold: true, size: 21, align: AlignmentType.CENTER, spaceAfter: 25 }
              ),
              pMoul('ប្រធាន', 21, AlignmentType.CENTER, 10),
            ],
            { widthPct: 59, borders: NO_BORDERS, margins: { top: 40, bottom: 40, left: 60, right: 60 } }
          ),
          makeCell(
            [
              pRich('អក្សរសម្ងាត់..................', { bold: true, size: 18, align: AlignmentType.CENTER }),
            ],
            { widthPct: 25, margins: { top: 65, bottom: 65, left: 40, right: 40 } }
          ),
        ],
      }),
    ],
  });
  children.push(bannerTable);
  children.push(pRich('', { spaceBefore: 30, spaceAfter: 10 }));

  const buildBorderlessGrid = (cellsContent: (Paragraph[])[], cols: number): Table => {
    const rows: TableRow[] = [];
    const widthPct = Math.floor(100 / cols);
    for (let r = 0; r < cellsContent.length; r += cols) {
      const slice = cellsContent.slice(r, r + cols);
      while (slice.length < cols) slice.push([pRich('', { size: 18 })]);
      rows.push(
        new TableRow({
          children: slice.map((paras) =>
            makeCell(paras, {
              widthPct,
              borders: NO_BORDERS,
              margins: { top: 20, bottom: 20, left: 40, right: 40 },
            })
          ),
        })
      );
    }
    return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows });
  };

  // Official NGS Body Sections (I., II., III. ...)
  for (const sec of ngsSections) {
    children.push(
      pRich(`${sec.romanLabel}.  ${sec.title} (${toKhmerDigits(sec.totalPoints)}ពិន្ទុ)`, {
        bold: true,
        size: 22,
        color: COLOR_INK,
        spaceBefore: 100,
        spaceAfter: 45,
      })
    );

    if (sec.kind === 'mcq') {
      for (const { item, khmerNum } of sec.items) {
        if (item.contextPassage) {
          children.push(
            pRich(`អត្ថបទ ៖ ${item.contextPassage}`, {
              size: 20,
              color: COLOR_INK,
              indentLeft: 320,
              spaceBefore: 30,
              spaceAfter: 20,
            })
          );
        }
        children.push(
          pRich(`${khmerNum}.  (${toKhmerDigits(item.points)} ពិន្ទុ)  ${item.prompt}`, {
            size: 21,
            indentLeft: 260,
            spaceBefore: 45,
            spaceAfter: 25,
          })
        );
        const opts = resolveMcqOptions(item);
        if (opts.length > 0) {
          const cols = shouldUseFourColMcq(opts) ? 4 : 2;
          const optCells = opts.map((opt) => [
            pRich(`☐  ${opt.label}.  ${opt.text}`, { size: 20, spaceBefore: 10, spaceAfter: 10 }),
          ]);
          children.push(buildBorderlessGrid(optCells, cols));
        }
      }
      continue;
    }

    if (sec.kind === 'fill_blank' || sec.kind === 'essay') {
      for (const { item, khmerNum } of sec.items) {
        if (item.contextPassage) {
          children.push(
            pRich(`អត្ថបទ ៖ ${item.contextPassage}`, {
              size: 20,
              color: COLOR_INK,
              indentLeft: 320,
              spaceBefore: 30,
              spaceAfter: 20,
            })
          );
        }
        children.push(
          pRich(`${khmerNum}.  (${toKhmerDigits(item.points)} ពិន្ទុ)  ${item.prompt}`, {
            size: 21,
            indentLeft: 260,
            spaceBefore: 55,
            spaceAfter: 25,
          })
        );
        if (item.subItems && item.subItems.length > 0) {
          const formulaGrid = isFormulaSubItemGrid(item.subItems);
          const twoColProse = shouldUseTwoColProseSubs(item.subItems);
          if (formulaGrid || twoColProse) {
            const subCells = item.subItems.map((sub, si) => {
              const fmt = formatNgsSubDisplay(sub.subLabel, sub.prompt, si, formulaGrid);
              return [
                pRich(`${fmt.badge}  ${fmt.prompt}`, {
                  size: 20,
                  indentLeft: 240,
                  spaceBefore: 12,
                  spaceAfter: 12,
                }),
              ];
            });
            children.push(buildBorderlessGrid(subCells, 2));
          } else {
            item.subItems.forEach((sub, si) => {
              const fmt = formatNgsSubDisplay(sub.subLabel, sub.prompt, si, false);
              children.push(
                pRich(`${fmt.badge}  ${fmt.prompt}`, {
                  size: 21,
                  indentLeft: 500,
                  spaceBefore: 22,
                  spaceAfter: 22,
                })
              );
            });
          }
        }
      }
      continue;
    }

    if (sec.kind === 'pisa') {
      const showItemNumber = sec.items.length > 1;
      for (const { item, khmerNum } of sec.items) {
        if (item.contextPassage) {
          children.push(
            new Paragraph({
              spacing: { before: 40, after: 25, line: 320 },
              indent: { left: 260 },
              children: [
                new TextRun({ text: 'ស្ថានភាព ៖  ', bold: true, font: FONT_BODY, size: 21, color: COLOR_INK }),
                ...textToParagraphChildren(item.contextPassage, { font: FONT_BODY, size: 21, color: COLOR_INK }),
              ],
            })
          );
        }
        if (item.prompt) {
          const prefix = showItemNumber ? `${khmerNum}.  ` : '';
          const ptsPart = item.subItems && item.subItems.length > 0 ? '' : `(${toKhmerDigits(item.points)} ពិន្ទុ)  `;
          children.push(
            pRich(`${prefix}${ptsPart}${item.prompt}`, {
              size: 21,
              indentLeft: 260,
              spaceBefore: 30,
              spaceAfter: 25,
            })
          );
        }
        const opts = resolveMcqOptions(item);
        if (opts.length > 0) {
          const cols = shouldUseFourColMcq(opts) ? 4 : 2;
          const optCells = opts.map((opt) => [
            pRich(`☐  ${opt.label}.  ${opt.text}`, { size: 20, spaceBefore: 10, spaceAfter: 10 }),
          ]);
          children.push(buildBorderlessGrid(optCells, cols));
        }
        if (item.subItems && item.subItems.length > 0) {
          item.subItems.forEach((sub, si) => {
            const fmt = formatNgsSubDisplay(sub.subLabel, sub.prompt, si, false);
            children.push(
              pRich(`${fmt.badge}  ${fmt.prompt}`, {
                size: 21,
                indentLeft: 260,
                spaceBefore: 25,
                spaceAfter: 25,
              })
            );
          });
        }
      }
    }
  }

  return {
    properties: {
      page: {
        size: {
          width: A4_WIDTH_TWIPS,
          height: A4_HEIGHT_TWIPS,
          orientation: PageOrientation.PORTRAIT,
        },
        margin: { top: 720, bottom: 720, left: 850, right: 850 },
      },
    },
    children,
  };
}

// =========================================================================
// 2. COMPREHENSIVE ANSWER KEY SECTION (Portrait A4)
// =========================================================================
async function buildAnswerKeySection(pkg: ExamPackage): Promise<ISectionOptions> {
  const m = pkg.metadata;
  const children: (Paragraph | Table)[] = [];

  children.push(pMoul('ព្រះរាជាណាចក្រកម្ពុជា', 22, AlignmentType.CENTER, 10));
  children.push(pMoul('ជាតិ សាសនា ព្រះមហាក្សត្រ', 20, AlignmentType.CENTER, 60));
  children.push(pMoul(`អត្រាកំណែ និងចម្លើយលម្អិត — ${m.examTitle}`, 23, AlignmentType.CENTER, 30));
  children.push(
    pRich(
      `${m.schoolName}   •   មុខវិជ្ជា ៖ ${m.subject}   •   ${m.grade}${
        m.track !== 'ទូទៅ' ? ` (${m.track})` : ''
      }   •   ពិន្ទុសរុប ៖ ${toKhmerDigits(m.totalScore)} ពិន្ទុ`,
      { bold: true, size: 20, align: AlignmentType.CENTER, spaceAfter: 100 }
    )
  );

  const makeAnswerBoxTable = (answerText: string) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            makeCell(
              [
                pRich(answerText, {
                  bold: true,
                  size: 20,
                  color: COLOR_INK,
                  spaceBefore: 20,
                  spaceAfter: 20,
                }),
              ],
              { shading: COLOR_BOX_BG, margins: { top: 55, bottom: 55, left: 120, right: 120 } }
            ),
          ],
        }),
      ],
    });

  for (const item of pkg.items) {
    const pisaLabel = item.isPisa ? `[តេស្ត PISA${item.pisaLevel ? ` · ${item.pisaLevel}` : ''}] ` : '';
    children.push(
      pRich(`${item.orderLabel} ${pisaLabel}${item.domain} (${toKhmerDigits(item.points)} ពិន្ទុ) — កូដ៖ ${item.code}`, {
        bold: true,
        size: 22,
        color: COLOR_ACCENT,
        spaceBefore: 110,
        spaceAfter: 40,
      })
    );

    const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
    let allSubsHaveAnswers = false;

    if (hasSubItems && item.subItems) {
      const subAnswers = item.subItems.map((sub) => resolveSubItemFinalAnswer(sub, item.finalAnswer));
      allSubsHaveAnswers = subAnswers.length > 0 && subAnswers.every(Boolean);

      for (let si = 0; si < item.subItems.length; si++) {
        const sub = item.subItems[si];
        const subAns = subAnswers[si];
        children.push(
          pRich(`${sub.subLabel} ${sub.prompt} (${toKhmerDigits(sub.points)} ពិន្ទុ)`, {
            bold: true,
            size: 20,
            spaceBefore: 60,
            spaceAfter: 25,
          })
        );
        for (const step of sub.solutionSteps) {
          children.push(pRich(`•  ${step}`, { size: 20, indentLeft: 360, spaceBefore: 15, spaceAfter: 20 }));
        }
        const subGraph = inferGraphSpecFromText(
          [item.domain, sub.prompt, ...(sub.solutionSteps || []), subAns || ''].join('\n')
        );
        if (subGraph) {
          const pngBytes = await renderExamGraphToPngBytes(subGraph);
          if (pngBytes) {
            children.push(
              pRich(subGraph.title, { bold: true, size: 19, align: AlignmentType.CENTER, spaceBefore: 40, spaceAfter: 20 })
            );
            children.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 20, after: 60 },
                children: [
                  new ImageRun({
                    data: pngBytes,
                    type: 'png',
                    transformation: { width: 320, height: 249 },
                  }),
                ],
              })
            );
          }
        }
        if (subAns) {
          children.push(makeAnswerBoxTable(subAns));
          children.push(pRich('', { spaceBefore: 10, spaceAfter: 30 }));
        }
      }
    } else {
      for (const step of item.solutionSteps) {
        children.push(pRich(`•  ${step}`, { size: 20, indentLeft: 320, spaceBefore: 20, spaceAfter: 20 }));
      }
    }

    // Variation Table in Word if present
    if (item.variationTable) {
      const vt = item.variationTable;
      children.push(pRich('តារាងអថេរភាព ៖', { bold: true, size: 20, spaceBefore: 60, spaceAfter: 30 }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell([pRich('$x$', { bold: true, align: AlignmentType.CENTER })], { widthPct: 14, shading: COLOR_HEADER_BG }),
                makeCell([pRich(vt.xValues.join('     '), { align: AlignmentType.CENTER })], { widthPct: 86 }),
              ],
            }),
            new TableRow({
              children: [
                makeCell([pRich("$f'(x)$", { bold: true, align: AlignmentType.CENTER })], { widthPct: 14, shading: COLOR_HEADER_BG }),
                makeCell([pRich(vt.derivativeSigns.join('     '), { align: AlignmentType.CENTER })], { widthPct: 86 }),
              ],
            }),
            new TableRow({
              children: [
                makeCell([pRich('$f(x)$', { bold: true, align: AlignmentType.CENTER })], { widthPct: 14, shading: COLOR_HEADER_BG }),
                makeCell(
                  [
                    pRich(
                      vt.fxEntries
                        .map((e) => `${e.text}${e.arrowAfter === 'up' ? ' ↗ ' : e.arrowAfter === 'down' ? ' ↘ ' : ''}`)
                        .join('   '),
                      { align: AlignmentType.CENTER }
                    ),
                  ],
                  { widthPct: 86 }
                ),
              ],
            }),
          ],
        })
      );
    }

    // Conic / Coordinate Graph PNG in Word if present or auto-inferred
    if (!hasSubItems) {
      const resolvedGraph = resolveExamItemGraphSpec(item);
      if (resolvedGraph) {
        const pngBytes = await renderExamGraphToPngBytes(resolvedGraph);
        if (pngBytes) {
          children.push(
            pRich(resolvedGraph.title, { bold: true, size: 19, align: AlignmentType.CENTER, spaceBefore: 60, spaceAfter: 20 })
          );
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 20, after: 60 },
              children: [
                new ImageRun({
                  data: pngBytes,
                  type: 'png',
                  transformation: { width: 320, height: 249 },
                }),
              ],
            })
          );
        }
      }
    }

    // Boxed Final Answer (only when not already answered individually per sub-item)
    if (!allSubsHaveAnswers && item.finalAnswer) {
      children.push(makeAnswerBoxTable(item.finalAnswer));
    }
  }

  // Official Lunar + Solar Date & Author Signature Block
  children.push(pRich('', { spaceBefore: 120 }));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            makeCell(
              [
                pRich('បានឃើញ និងឯកភាព', { bold: true, size: 19, align: AlignmentType.CENTER }),
                pRich('នាយកសាលា / ប្រធានក្រុមបច្ចេកទេស', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 300 }),
              ],
              { widthPct: 48, borders: NO_BORDERS }
            ),
            makeCell(
              [
                pRich(m.lunarDate, { size: 18, align: AlignmentType.CENTER, spaceAfter: 10 }),
                pRich(m.solarDate, { size: 18, align: AlignmentType.CENTER, spaceAfter: 30 }),
                pRich('អ្នករៀបចំវិញ្ញាសា និងអត្រាកំណែ', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 240 }),
                pRich(m.authorName, { bold: true, size: 20, align: AlignmentType.CENTER }),
              ],
              { widthPct: 52, borders: NO_BORDERS }
            ),
          ],
        }),
      ],
    })
  );

  return {
    properties: {
      page: {
        size: {
          width: A4_WIDTH_TWIPS,
          height: A4_HEIGHT_TWIPS,
          orientation: PageOrientation.PORTRAIT,
        },
        margin: { top: 720, bottom: 720, left: 850, right: 850 },
      },
    },
    children,
  };
}

// =========================================================================
// 3. 11-COLUMN OFFICIAL MOEYS BLUEPRINT TABLE SECTION (Landscape A4)
// =========================================================================
function buildBlueprintSection(pkg: ExamPackage): ISectionOptions {
  const m = pkg.metadata;
  const totalPts = pkg.items.reduce((s, it) => s + it.points, 0);
  const totalDur = pkg.items.reduce((s, it) => s + it.durationMinutes, 0);

  const easyPts = pkg.items.filter((i) => i.difficulty === 'ងាយ').reduce((s, x) => s + x.points, 0);
  const medPts = pkg.items.filter((i) => i.difficulty === 'មធ្យម').reduce((s, x) => s + x.points, 0);
  const hardPts = pkg.items.filter((i) => i.difficulty === 'លំបាក').reduce((s, x) => s + x.points, 0);
  const mcqPts = pkg.items.filter((i) => i.format === 'mcq').reduce((s, x) => s + x.points, 0);
  const fillBlankPts = pkg.items.filter((i) => i.format === 'fill_blank').reduce((s, x) => s + x.points, 0);
  const essayPts = pkg.items.filter((i) => i.format === 'essay').reduce((s, x) => s + x.points, 0);
  const pisaItems = pkg.items.filter((i) => i.isPisa);
  const pisaPts = pisaItems.reduce((s, x) => s + x.points, 0);

  const pct = (n: number) => (totalPts ? Math.round((n / totalPts) * 100) : 0);

  // Exact A4 Landscape printable width = 16838 - (650 * 2) = 15538 twips
  const colWidths = [
    1860, // 1. សមត្ថភាព/មុខវិជ្ជារង/ខ្លឹមសាររង (12%)
    1080, // 2. ជំពូក មេរៀន (7%)
    3898, // 3. លទ្ធផលសិក្សា (25%)
    700,  // 4. ស្តង់ដា (4.5%)
    700,  // 5. កម្មវិធី (4.5%)
    1000, // 6. ទម្រង់សំណួរ (6.5%)
    1000, // 7. កម្រិតពុទ្ធិ (6.5%)
    940,  // 8. កម្រិតលំបាក (6%)
    1020, // 9. រយៈពេល (នាទី) (6.5%)
    940,  // 10. ពិន្ទុ (6%)
    1480, // 11. លេខកូដសំណួរ (9.5%)
    920,  // 12. លេខរៀងសំណួរ (6%)
  ];

  const headerRow1 = new TableRow({
    tableHeader: true,
    children: [
      makeCell([pRich('សមត្ថភាព/\nមុខវិជ្ជារង/\nខ្លឹមសាររង', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 12,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('ជំពូក\nមេរៀន', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 7,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('កម្មវិធីសិក្សា', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        columnSpan: 3,
        widthPct: 34,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('ទម្រង់\nសំណួរ', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 6.5,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('កម្រិត\nពុទ្ធិ', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 6.5,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('កម្រិត\nលំបាក', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 6,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('រយៈពេល\n(នាទី)', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 6.5,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('ពិន្ទុ', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 6,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('លេខកូដ\nសំណួរ', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 9.5,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('លេខរៀង\nសំណួរ', { bold: true, size: 18, align: AlignmentType.CENTER })], {
        rowSpan: 2,
        widthPct: 6,
        shading: COLOR_HEADER_BG,
      }),
    ],
  });

  const headerRow2 = new TableRow({
    tableHeader: true,
    children: [
      makeCell([pRich('លទ្ធផលសិក្សា', { bold: true, size: 17, align: AlignmentType.CENTER })], {
        widthPct: 25,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('ស្តង់ដា', { bold: true, size: 17, align: AlignmentType.CENTER })], {
        widthPct: 4.5,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich('កម្មវិធី', { bold: true, size: 17, align: AlignmentType.CENTER })], {
        widthPct: 4.5,
        shading: COLOR_HEADER_BG,
      }),
    ],
  });

  const dataRows = pkg.items.map(
    (it) =>
      new TableRow({
        children: [
          makeCell([pRich(`${it.isPisa ? '[PISA] ' : ''}${it.domain}`, { size: 18 })], {
            shading: it.isPisa ? 'FEF3C7' : undefined,
          }),
          makeCell([pRich(it.chapterLesson, { size: 18, align: AlignmentType.CENTER })]),
          makeCell([pRich(it.learningOutcome, { size: 18 })]),
          makeCell([pRich(it.curriculumAlignment === 'standard' ? '✓' : '', { bold: true, size: 19, align: AlignmentType.CENTER, color: COLOR_ACCENT })]),
          makeCell([pRich(it.curriculumAlignment === 'program' ? '✓' : '', { bold: true, size: 19, align: AlignmentType.CENTER, color: COLOR_ACCENT })]),
          makeCell([
            pRich(
              it.format === 'mcq' ? 'ពហុ.' : it.format === 'fill_blank' ? 'បំពេញ.' : 'សរសេរ',
              { size: 18, align: AlignmentType.CENTER }
            ),
          ]),
          makeCell([pRich(it.cognitiveLevel, { size: 18, align: AlignmentType.CENTER })]),
          makeCell([pRich(it.difficulty, { size: 18, align: AlignmentType.CENTER })]),
          makeCell([pRich(toKhmerDigits(it.durationMinutes), { size: 18, align: AlignmentType.CENTER })]),
          makeCell([pRich(toKhmerDigits(it.points), { bold: true, size: 18, align: AlignmentType.CENTER })]),
          makeCell([pRich(it.code, { size: 17, align: AlignmentType.CENTER })]),
          makeCell([pRich(it.orderLabel, { bold: true, size: 18, align: AlignmentType.CENTER })]),
        ],
      })
  );

  const totalRow = new TableRow({
    children: [
      makeCell([pRich('សរុបរួម', { bold: true, size: 19, align: AlignmentType.RIGHT })], {
        columnSpan: 8,
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich(`${toKhmerDigits(totalDur)} នាទី`, { bold: true, size: 19, align: AlignmentType.CENTER })], {
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich(`${toKhmerDigits(totalPts)} ពិន្ទុ`, { bold: true, size: 19, align: AlignmentType.CENTER, color: COLOR_ACCENT })], {
        shading: COLOR_HEADER_BG,
      }),
      makeCell([pRich(`${toKhmerDigits(pkg.items.length)} សំណួរ`, { bold: true, size: 18, align: AlignmentType.CENTER })], {
        columnSpan: 2,
        shading: COLOR_HEADER_BG,
      }),
    ],
  });

  const balanceLabel =
    totalPts === m.totalScore && totalDur === m.durationMinutes
      ? '✓ តុល្យភាពពិន្ទុ និងរយៈពេលត្រឹមត្រូវ ១០០%'
      : `▲ សរុប ${toKhmerDigits(totalPts)}/${toKhmerDigits(m.totalScore)} ពិន្ទុ`;

  const summaryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [7769, 7769],
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pRich('សមាមាត្រកម្រិតលំបាក (តាមពិន្ទុ)', { bold: true, size: 18, spaceAfter: 30 }),
              pRich(
                `ងាយ ៖ ${toKhmerDigits(easyPts)} ពិន្ទុ (${pct(easyPts)}%)    មធ្យម ៖ ${toKhmerDigits(medPts)} ពិន្ទុ (${pct(medPts)}%)    លំបាក ៖ ${toKhmerDigits(hardPts)} ពិន្ទុ (${pct(hardPts)}%)`,
                { size: 17 }
              ),
            ],
            { widthPct: 50, shading: COLOR_BOX_BG }
          ),
          makeCell(
            [
              pRich('សមាមាត្រទម្រង់សំណួរ', { bold: true, size: 18, spaceAfter: 30 }),
              pRich(
                `ពហុជ្រើសរើស ៖ ${toKhmerDigits(mcqPts)} ពិន្ទុ    បំពេញចន្លោះ ៖ ${toKhmerDigits(fillBlankPts)} ពិន្ទុ    សរសេរ ៖ ${toKhmerDigits(essayPts)} ពិន្ទុ${
                  pisaItems.length > 0
                    ? `    តេស្ត PISA ៖ ${toKhmerDigits(pisaPts)} ពិន្ទុ (${pct(pisaPts)}%)`
                    : ''
                }`,
                { size: 17, spaceAfter: 20 }
              ),
              pRich(balanceLabel, {
                bold: true,
                size: 17,
                color: totalPts === m.totalScore && totalDur === m.durationMinutes ? '15803D' : 'B45309',
              }),
            ],
            { widthPct: 50, shading: COLOR_BOX_BG }
          ),
        ],
      }),
    ],
  });

  const signatureTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [7769, 7769],
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pRich('បានឃើញ និងឯកភាព', { bold: true, size: 18, align: AlignmentType.CENTER, spaceAfter: 20 }),
              pRich('នាយកសាលា / ប្រធានក្រុមបច្ចេកទេស', { bold: true, size: 18, align: AlignmentType.CENTER }),
            ],
            { widthPct: 50, borders: NO_BORDERS }
          ),
          makeCell(
            [
              pRich(m.lunarDate, { size: 17, align: AlignmentType.CENTER, spaceAfter: 15 }),
              pRich(m.solarDate, { size: 17, align: AlignmentType.CENTER, spaceAfter: 25 }),
              pRich('អ្នករៀបចំតារាងគម្រោងលម្អិត', { bold: true, size: 18, align: AlignmentType.CENTER, spaceAfter: 360 }),
              pRich(m.authorName, { bold: true, size: 19, align: AlignmentType.CENTER }),
            ],
            { widthPct: 50, borders: NO_BORDERS }
          ),
        ],
      }),
    ],
  });

  return {
    properties: {
      page: {
        // NOTE: docx automatically swaps width/height when orientation is LANDSCAPE,
        // so pass A4_WIDTH_TWIPS (210mm) x A4_HEIGHT_TWIPS (297mm) to output true 297x210mm landscape!
        size: {
          width: A4_WIDTH_TWIPS,
          height: A4_HEIGHT_TWIPS,
          orientation: PageOrientation.LANDSCAPE,
        },
        margin: { top: 580, bottom: 580, left: 650, right: 650 },
      },
    },
    children: [
      pMoul(`តារាងកំណត់គម្រោងលម្អិតវិញ្ញាសា${m.examTitle} ឆ្នាំសិក្សា ${m.academicYear}`, 22, AlignmentType.CENTER, 30),
      pRich(
        `មុខវិជ្ជា ៖ ${m.subject}   •   ${m.grade}${m.track !== 'ទូទៅ' ? ` (${m.track})` : ''}   (ពិន្ទុសរុប ៖ ${toKhmerDigits(
          m.totalScore
        )} ពិន្ទុ   រយៈពេល ៖ ${toKhmerDigits(m.durationMinutes)} នាទី)`,
        { bold: true, size: 20, align: AlignmentType.CENTER, spaceAfter: 90 }
      ),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: colWidths,
        rows: [headerRow1, headerRow2, ...dataRows, totalRow],
      }),
      new Paragraph({ text: '', spacing: { before: 120, after: 40 } }),
      summaryTable,
      new Paragraph({ text: '', spacing: { before: 140, after: 40 } }),
      signatureTable,
    ],
  };
}

// =========================================================================
// 4. OFFICIAL QUESTION CARDS SECTION (Portrait A4 — 1 Card per Item)
// =========================================================================
async function buildQuestionCardTables(item: ExamQuestionItem, pkg: ExamPackage): Promise<(Paragraph | Table)[]> {
  const m = pkg.metadata;
  const isMcq = item.format === 'mcq';
  const card = buildMoeysQuestionCardModel(item, pkg);
  const chk = (cond: boolean) => (cond ? '☑' : '☐');
  const cellPad = { top: 55, bottom: 55, left: 100, right: 100 };

  const bodyRows: TableRow[] = [];

  // Row 1: លេខកូដលំហាត់ | {code} | ប្រភព
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('លេខកូដលំហាត់', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(item.code, { italics: true, size: 19, spaceAfter: 10 })], { widthPct: 42, margins: cellPad }),
        makeCell(
          [pRich('ប្រភព', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 10 })],
          { widthPct: 32, margins: cellPad }
        ),
      ],
    })
  );

  // Row 2: មុខវិជ្ជា | {subject} | [rowSpan=3 Source Checkboxes]
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('មុខវិជ្ជា', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(m.subject, { italics: true, size: 19, spaceAfter: 10 })], { widthPct: 42, margins: cellPad }),
        makeCell(
          [
            pRich(`${chk(item.source === 'សៀវភៅសិក្សាគោល')}  សៀវភៅសិក្សាគោល`, { size: 18, spaceAfter: 15 }),
            pRich(`${chk(item.source === 'សៀវភៅគ្រូ')}  សៀវភៅគ្រូ`, { size: 18, spaceAfter: 15 }),
            pRich(`${chk(item.source === 'អ្នកនិពន្ធ')}  អ្នកនិពន្ធ`, { size: 18, spaceAfter: 10 }),
          ],
          { widthPct: 32, rowSpan: 3, margins: cellPad }
        ),
      ],
    })
  );

  // Row 3: ថ្នាក់ទី | {gradeDisplay}
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('ថ្នាក់ទី', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(card.gradeDisplay, { italics: true, size: 19, spaceAfter: 10 })], {
          widthPct: 42,
          margins: cellPad,
        }),
      ],
    })
  );

  // Row 4: សមត្ថភាព/មុខវិជ្ជារង/ខ្លឹមសាររង | {domain}
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('សមត្ថភាព/មុខវិជ្ជារង/ខ្លឹមសាររង', { size: 18, spaceAfter: 10 })], {
          widthPct: 26,
          margins: cellPad,
        }),
        makeCell([pRich(item.domain, { italics: true, size: 19, spaceAfter: 10 })], { widthPct: 42, margins: cellPad }),
      ],
    })
  );

  // Row 5: លទ្ធផលសិក្សា | {learningOutcome} | Standard & Program Checkboxes
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('លទ្ធផលសិក្សា', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(item.learningOutcome, { italics: true, size: 19, spaceAfter: 10 })], {
          widthPct: 42,
          margins: cellPad,
        }),
        makeCell(
          [
            pRich(`${chk(item.curriculumAlignment === 'standard')}  ស្តង់ដាកម្មវិធីសិក្សា`, {
              size: 18,
              spaceAfter: 15,
            }),
            pRich(`${chk(item.curriculumAlignment === 'program')}  កម្មវិធីសិក្សា`, {
              size: 18,
              spaceAfter: 10,
            }),
          ],
          { widthPct: 32, margins: cellPad }
        ),
      ],
    })
  );

  // Row 6: កម្រិតពុទ្ធិ | {cognitiveLevel} | កម្រិតលំបាក
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('កម្រិតពុទ្ធិ', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(item.cognitiveLevel, { italics: true, size: 19, spaceAfter: 10 })], {
          widthPct: 42,
          margins: cellPad,
        }),
        makeCell(
          [pRich('កម្រិតលំបាក', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 10 })],
          { widthPct: 32, margins: cellPad }
        ),
      ],
    })
  );

  // Row 7: ទម្រង់សំណួរ | {questionTypeLabel} | [rowSpan=3 Difficulty Checkboxes]
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('ទម្រង់សំណួរ', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(card.questionTypeLabel, { italics: true, size: 19, spaceAfter: 10 })], {
          widthPct: 42,
          margins: cellPad,
        }),
        makeCell(
          [
            pRich(`${chk(item.difficulty === 'ងាយ')}  ងាយ`, { size: 18, spaceAfter: 15 }),
            pRich(`${chk(item.difficulty === 'មធ្យម')}  មធ្យម`, { size: 18, spaceAfter: 15 }),
            pRich(`${chk(item.difficulty === 'លំបាក')}  លំបាក`, { size: 18, spaceAfter: 10 }),
          ],
          { widthPct: 32, rowSpan: 3, margins: cellPad }
        ),
      ],
    })
  );

  // Row 8: រយៈពេល | {durationMinutes} នាទី
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('រយៈពេល', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(`${toKhmerDigits(item.durationMinutes)} នាទី`, { italics: true, size: 19, spaceAfter: 10 })], {
          widthPct: 42,
          margins: cellPad,
        }),
      ],
    })
  );

  // Row 9: ពិន្ទុ | {points} ពិន្ទុ
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich('ពិន្ទុ', { size: 19, spaceAfter: 10 })], { widthPct: 26, margins: cellPad }),
        makeCell([pRich(`${toKhmerDigits(item.points)} ពិន្ទុ`, { italics: true, size: 19, spaceAfter: 10 })], {
          widthPct: 42,
          margins: cellPad,
        }),
      ],
    })
  );

  // Optional Row 9b: PISA Specification Row (when item is a PISA test)
  if (item.isPisa) {
    bodyRows.push(
      new TableRow({
        children: [
          makeCell([pRich(`បរិបទ PISA ៖ ${item.pisaContext || 'សង្គម (Societal)'}`, { bold: true, size: 17 })], {
            widthPct: 26,
            shading: 'FEF3C7',
          }),
          makeCell(
            [pRich(`សមត្ថភាព PISA ៖ ${item.pisaCompetency || 'បង្កើតទម្រង់ និងបកស្រាយលទ្ធផល'}`, { size: 17 })],
            {
              widthPct: 42,
              shading: 'FEF3C7',
            }
          ),
          makeCell([pRich(`កម្រិត PISA ៖ ${item.pisaLevel || 'កម្រិត ៣ (មធ្យម)'}`, { bold: true, size: 17 })], {
            widthPct: 32,
            shading: 'FEF3C7',
          }),
        ],
      })
    );
  }

  // Row 10: Prompt Row (ប្រធាន៖)
  const promptParagraphs: Paragraph[] = [];
  if (item.contextPassage) {
    promptParagraphs.push(
      pRich(
        `${item.isPisa ? 'បរិបទតេស្ត PISA ៖ ' : 'អត្ថបទ ៖ '}${item.contextPassage}`,
        { italics: !item.isPisa, size: 19, spaceAfter: 30 }
      )
    );
  }

  const promptLines = (item.prompt || '')
    .split('\n')
    .map((ln) => ln.trim())
    .filter((ln) => ln.length > 0);

  promptParagraphs.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 30, after: promptLines.length > 1 ? 20 : 45, line: 300 },
      children: [
        ...textToParagraphChildren('ប្រធាន៖ ', { bold: true, size: 20, font: FONT_BODY, color: COLOR_INK }),
        ...textToParagraphChildren(promptLines[0] || item.prompt, { size: 20, font: FONT_BODY, color: COLOR_INK }),
      ],
    })
  );

  if (promptLines.length > 1) {
    promptLines.slice(1).forEach((ln, idx) => {
      promptParagraphs.push(
        pRich(ln, {
          size: 20,
          indentLeft: 260,
          spaceBefore: 10,
          spaceAfter: idx === promptLines.length - 2 ? 45 : 20,
        })
      );
    });
  }

  if (isMcq && card.mcqOptions.length > 0) {
    card.mcqOptions.forEach((opt) => {
      promptParagraphs.push(pRich(`☐  ${opt.label}.  ${opt.text}`, { size: 19, indentLeft: 520, spaceAfter: 25 }));
    });
  } else if (!isMcq && item.subItems && item.subItems.length > 0) {
    item.subItems.forEach((sub) => {
      promptParagraphs.push(
        pRich(`${sub.subLabel}  ${sub.prompt}`, {
          size: 19,
          indentLeft: 260,
          spaceAfter: 20,
        })
      );
    });
  }

  if (!isMcq) {
    const cardGraph = resolveExamItemGraphSpec(item);
    if (cardGraph) {
      const pngBytes = await renderExamGraphToPngBytes(cardGraph);
      if (pngBytes) {
        promptParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 30, after: 30 },
            children: [
              new ImageRun({
                data: pngBytes,
                type: 'png',
                transformation: { width: 250, height: 195 },
              }),
            ],
          })
        );
      }
    }
  }

  bodyRows.push(
    new TableRow({
      children: [
        makeCell(promptParagraphs, {
          columnSpan: 3,
          margins: { top: 100, bottom: 100, left: 130, right: 130 },
        }),
      ],
    })
  );

  // Row 11: MCQ Answer + ការវិភាគជម្រើសចម្លើយ OR Essay អត្រាកំណែ
  if (isMcq) {
    const analysisParas: Paragraph[] = [];
    if (card.correctOption) {
      analysisParas.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { before: 30, after: 50, line: 300 },
          children: [
            ...textToParagraphChildren('ចម្លើយត្រឹមត្រូវ៖  ', {
              bold: true,
              size: 19,
              font: FONT_BODY,
              color: COLOR_INK,
            }),
            ...textToParagraphChildren(`☑  ${card.correctOption.label}.  ${card.correctOption.text}`, {
              size: 19,
              font: FONT_BODY,
              color: COLOR_INK,
            }),
          ],
        })
      );
    }

    analysisParas.push(
      pRich('ការវិភាគជម្រើសចម្លើយ', {
        bold: true,
        size: 20,
        align: AlignmentType.CENTER,
        spaceBefore: 30,
        spaceAfter: 45,
      })
    );

    card.mcqAnalysisEntries.forEach((entry) => {
      analysisParas.push(
        pRich(`☐  ${entry.label}.  ${entry.analysisText}`, {
          size: 19,
          indentLeft: 420,
          spaceBefore: 15,
          spaceAfter: 30,
        })
      );
    });

    bodyRows.push(
      new TableRow({
        children: [
          makeCell(analysisParas, {
            columnSpan: 3,
            margins: { top: 100, bottom: 130, left: 130, right: 130 },
          }),
        ],
      })
    );
  } else {
    const rubricChildren: (Paragraph | Table)[] = [
      pRich('អត្រាកំណែ', { bold: true, size: 21, align: AlignmentType.CENTER, spaceAfter: 35 }),
      pRich(`គោលបំណងនៃសំណួរ ៖ ${card.purposeText}`, { size: 19, spaceAfter: 25 }),
      pRich(`ការដាក់ពិន្ទុ ៖ ${card.scoreScaleDisplay}`, { bold: true, size: 19, spaceAfter: 40 }),
    ];

    for (const tier of card.essayTiers) {
      rubricChildren.push(
        pRich(tier.scoreLabel, {
          bold: true,
          size: 19,
          spaceBefore: 55,
          spaceAfter: 18,
        })
      );

      if (tier.layout === 'two-column' && tier.columns) {
        const leftCol = tier.columns[0];
        const rightCol = tier.columns[1];

        const leftParas: Paragraph[] = [
          pRich(leftCol.heading, { bold: true, size: 18, spaceBefore: 10, spaceAfter: 20 }),
          ...leftCol.lines.map((ln) => pRich(ln, { size: 18, spaceBefore: 10, spaceAfter: 18 })),
        ];
        const rightParas: Paragraph[] = [
          pRich(rightCol.heading, { bold: true, size: 18, spaceBefore: 10, spaceAfter: 20 }),
          ...rightCol.lines.map((ln) => pRich(ln, { size: 18, spaceBefore: 10, spaceAfter: 18 })),
        ];

        rubricChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell(leftParas, {
                    widthPct: 50,
                    vAlign: 'top',
                    borders: { ...NO_BORDERS, right: SOLID_BORDER },
                    margins: { top: 20, bottom: 20, left: 20, right: 120 },
                  }),
                  makeCell(rightParas, {
                    widthPct: 50,
                    vAlign: 'top',
                    borders: NO_BORDERS,
                    margins: { top: 20, bottom: 20, left: 140, right: 20 },
                  }),
                ],
              }),
            ],
          })
        );

        if (tier.extraSections && tier.extraSections.length > 0) {
          for (const extra of tier.extraSections) {
            rubricChildren.push(pRich(extra.heading, { bold: true, size: 18, spaceBefore: 30, spaceAfter: 15 }));
            for (const ln of extra.lines) {
              rubricChildren.push(pRich(ln, { size: 18, spaceBefore: 10, spaceAfter: 15 }));
            }
          }
        }
      } else {
        for (const ln of tier.lines || []) {
          rubricChildren.push(pRich(ln, { size: 18, spaceBefore: 10, spaceAfter: 18 }));
        }
      }

      if (tier.showGraphOnFull && item.variationTable) {
        const vt = item.variationTable;
        rubricChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell([pRich('$x$', { bold: true, align: AlignmentType.CENTER })], {
                    widthPct: 14,
                    shading: COLOR_HEADER_BG,
                  }),
                  makeCell([pRich(vt.xValues.join('     '), { align: AlignmentType.CENTER })], { widthPct: 86 }),
                ],
              }),
              new TableRow({
                children: [
                  makeCell([pRich("$f'(x)$", { bold: true, align: AlignmentType.CENTER })], {
                    widthPct: 14,
                    shading: COLOR_HEADER_BG,
                  }),
                  makeCell([pRich(vt.derivativeSigns.join('     '), { align: AlignmentType.CENTER })], { widthPct: 86 }),
                ],
              }),
              new TableRow({
                children: [
                  makeCell([pRich('$f(x)$', { bold: true, align: AlignmentType.CENTER })], {
                    widthPct: 14,
                    shading: COLOR_HEADER_BG,
                  }),
                  makeCell(
                    [
                      pRich(
                        vt.fxEntries
                          .map((e) => `${e.text}${e.arrowAfter === 'up' ? ' ↗ ' : e.arrowAfter === 'down' ? ' ↘ ' : ''}`)
                          .join('   '),
                        { align: AlignmentType.CENTER }
                      ),
                    ],
                    { widthPct: 86 }
                  ),
                ],
              }),
            ],
          })
        );
      }
    }

    if (card.fourSolutionPaths && card.fourSolutionPaths.length > 0) {
      const choiceLabels: ('ក' | 'ខ' | 'គ' | 'ឃ')[] = ['ក', 'ខ', 'គ', 'ឃ'];
      rubricChildren.push(
        pRich('ចម្លើយ ៤ ជម្រើស (១ ចម្លើយត្រឹមត្រូវ និង ៣ ចម្លើយប្រហែល/គិតច្រឡំ)', {
          bold: true,
          size: 20,
          align: AlignmentType.CENTER,
          spaceBefore: 120,
          spaceAfter: 45,
        })
      );

      card.fourSolutionPaths.forEach((sol, sIdx) => {
        const optLabel = choiceLabels[sIdx] || `${sIdx + 1}`;
        const mark = sol.isCorrect ? '☑' : '☐';
        const tag = sol.isCorrect ? '(ចម្លើយត្រឹមត្រូវ)' : '(ចម្លើយប្រហែល / គិតច្រឡំ)';
        rubricChildren.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { before: 45, after: 18, line: 290 },
            children: [
              ...textToParagraphChildren(`${mark}  ជម្រើស ${optLabel}. ${tag} ៖  `, {
                bold: true,
                size: 19,
                font: FONT_BODY,
                color: sol.isCorrect ? '065F46' : COLOR_INK,
              }),
              ...textToParagraphChildren(sol.answer, {
                bold: true,
                size: 19,
                font: FONT_BODY,
                color: sol.isCorrect ? '065F46' : COLOR_INK,
              }),
            ],
          })
        );

        sol.steps.forEach((st) => {
          rubricChildren.push(
            pRich(`•  ${st}`, {
              size: 18,
              indentLeft: 320,
              spaceBefore: 5,
              spaceAfter: 12,
            })
          );
        });

        rubricChildren.push(
          pRich(
            `${sol.isCorrect ? 'សន្និដ្ឋាន ៖ ' : 'មូលហេតុដែលសិស្សច្រឡំ ៖ '}${sol.explanation}`,
            {
              italics: true,
              size: 17,
              color: COLOR_MUTED,
              indentLeft: 320,
              spaceBefore: 5,
              spaceAfter: 25,
            }
          )
        );
      });
    }

    bodyRows.push(
      new TableRow({
        children: [
          makeCell(rubricChildren, {
            columnSpan: 3,
            margins: { top: 100, bottom: 110, left: 130, right: 130 },
          }),
        ],
      })
    );
  }

  // Row 12: Footer Row (Author Name & Phone)
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich(`ឈ្មោះអ្នកនិពន្ធ ៖ ${m.authorName}`, { size: 19, spaceAfter: 10 })], {
          columnSpan: 2,
          margins: { top: 75, bottom: 75, left: 110, right: 110 },
        }),
        makeCell([pRich(`លេខទូរស័ព្ទ ៖ ${m.authorPhone}`, { size: 19, spaceAfter: 10 })], {
          margins: { top: 75, bottom: 75, left: 110, right: 110 },
        }),
      ],
    })
  );

  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: bodyRows,
    }),
  ];
}

async function buildQuestionCardsSections(pkg: ExamPackage): Promise<ISectionOptions[]> {
  const cardUnits = expandItemsForQuestionCards(pkg.items);
  return Promise.all(
    cardUnits.map(async (unit) => ({
      properties: {
        page: {
          size: {
            width: A4_WIDTH_TWIPS,
            height: A4_HEIGHT_TWIPS,
            orientation: PageOrientation.PORTRAIT,
          },
          margin: { top: 680, bottom: 680, left: 820, right: 820 },
        },
      },
      children: await buildQuestionCardTables(unit.cardItem, pkg),
    }))
  );
}

function sanitizeDocxNamePart(value: string): string {
  return (value || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.docx') ? filename : `${filename}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveDocx(doc: Document, filename: string) {
  applyNoProofToDocx(doc);
  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, filename);
}

function createNoProofExamDoc(sections: ISectionOptions[]): Document {
  return applyNoProofToDocx(
    new Document({
      styles: buildNoProofStyles({
        font: FONT_BODY,
        size: 21,
        color: COLOR_INK,
      }),
      sections,
    })
  );
}

export async function generateExamPaperDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const doc = createNoProofExamDoc([buildExamPaperSection(pkg)]);
  const blob = await Packer.toBlob(doc);
  const fileName = `វិញ្ញាសា_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function generateAnswerKeyDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const answerSection = await buildAnswerKeySection(pkg);
  const doc = createNoProofExamDoc([answerSection]);
  const blob = await Packer.toBlob(doc);
  const fileName = `ចម្លើយ_អត្រាកំណែ_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function generateQuestionCardsDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const cardSections = await buildQuestionCardsSections(pkg);
  const doc = createNoProofExamDoc(cardSections);
  const blob = await Packer.toBlob(doc);
  const fileName = `ប័ណ្ណសំណួរ_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function generateBlueprintDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const doc = createNoProofExamDoc([buildBlueprintSection(pkg)]);
  const blob = await Packer.toBlob(doc);
  const fileName = `គម្រោងលម្អិត_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function exportExamPaperDocx(pkg: ExamPackage) {
  const { blob, fileName } = await generateExamPaperDocxBlob(pkg);
  triggerBlobDownload(blob, fileName);
}

export async function exportAnswerKeyDocx(pkg: ExamPackage) {
  const { blob, fileName } = await generateAnswerKeyDocxBlob(pkg);
  triggerBlobDownload(blob, fileName);
}

export async function exportBlueprintDocx(pkg: ExamPackage) {
  const { blob, fileName } = await generateBlueprintDocxBlob(pkg);
  triggerBlobDownload(blob, fileName);
}

export async function exportQuestionCardsDocx(pkg: ExamPackage) {
  const { blob, fileName } = await generateQuestionCardsDocxBlob(pkg);
  triggerBlobDownload(blob, fileName);
}

export async function exportFullExamBundleDocx(pkg: ExamPackage) {
  const [answerSection, cardSections] = await Promise.all([
    buildAnswerKeySection(pkg),
    buildQuestionCardsSections(pkg),
  ]);
  const doc = createNoProofExamDoc([
    buildExamPaperSection(pkg),
    answerSection,
    buildBlueprintSection(pkg),
    ...cardSections,
  ]);
  await saveDocx(doc, `ឈុតវិញ្ញាសាពេញ_${pkg.metadata.examTitle}_${pkg.metadata.subject}_${pkg.metadata.grade}.docx`);
}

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
import {
  inferGraphSpecFromText,
  renderExamGraphToPngBytes,
  resolveExamItemGraphSpec,
  resolveSubItemFinalAnswer,
} from '@/lib/exam-graph-helper';
import { resolveFourSolutionPaths, resolveMcqOptions } from '@/lib/exam-mcq-helper';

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

function makeCell(
  paragraphs: Paragraph[],
  opts: {
    widthPct?: number;
    columnSpan?: number;
    rowSpan?: number;
    shading?: string;
    borders?: typeof ALL_BORDERS | typeof NO_BORDERS;
    vAlign?: 'top' | 'center' | 'bottom';
    margins?: { top?: number; bottom?: number; left?: number; right?: number };
  } = {}
): TableCell {
  return new TableCell({
    children: paragraphs,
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
// 1. EXAM PAPER SECTION (Portrait A4 — Official MoEYS / Hun Sen Skun Header)
// =========================================================================
function buildExamPaperSection(pkg: ExamPackage): ISectionOptions {
  const m = pkg.metadata;
  const children: (Paragraph | Table)[] = [];

  // Top Header Table: Left (School + Proctor + Candidate Info) | Right (Secret Code Box)
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pMoul(m.schoolName, 22, AlignmentType.CENTER, 20),
              pRich(`${m.examTitle}   ឆ្នាំសិក្សា ${m.academicYear}`, {
                bold: true,
                size: 21,
                align: AlignmentType.CENTER,
                spaceAfter: 20,
              }),
              pRich(`សម័យប្រឡង ៖ ${m.examSessionDate}   •   ${m.grade}${m.track !== 'ទូទៅ' ? ` (${m.track})` : ''}`, {
                size: 19,
                align: AlignmentType.CENTER,
                spaceAfter: 40,
              }),
              pRich(`លេខបន្ទប់ ៖ ....................   លេខតុ ៖ ....................`, { size: 19, spaceAfter: 30 }),
              pRich(`នាមត្រកូល និងនាមខ្លួន ៖ ....................................................................`, { size: 19, spaceAfter: 30 }),
              pRich(`ថ្ងៃខែឆ្នាំកំណើត ៖ .........................................   ហត្ថលេខា ៖ ......................`, { size: 19, spaceAfter: 30 }),
              pRich(`ហត្ថលេខាអនុរក្ស ១ ៖ .............................   ហត្ថលេខាអនុរក្ស ២ ៖ .............................`, { size: 19, spaceAfter: 20 }),
            ],
            { widthPct: 75, margins: { top: 80, bottom: 80, left: 120, right: 120 } }
          ),
          makeCell(
            [
              pRich('អក្សរសម្ងាត់', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 120 }),
              pRich('....................', { size: 19, align: AlignmentType.CENTER, spaceAfter: 160 }),
              pRich('លេខសម្ងាត់', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 120 }),
              pRich('....................', { size: 19, align: AlignmentType.CENTER, spaceAfter: 40 }),
            ],
            { widthPct: 25, shading: COLOR_BOX_BG }
          ),
        ],
      }),
    ],
  });
  children.push(headerTable);

  // Warning Note
  if (pkg.instructions && pkg.instructions.length > 0) {
    children.push(
      pRich(`សម្គាល់ ៖ ${pkg.instructions.join(' ')}`, {
        italics: true,
        size: 18,
        color: COLOR_MUTED,
        spaceBefore: 60,
        spaceAfter: 60,
      })
    );
  }

  // Scissor Cut Line
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 80 },
      children: [
        new TextRun({
          text: '✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -',
          font: FONT_BODY,
          size: 18,
          color: COLOR_MUTED,
        }),
      ],
    })
  );

  // Subject & Score Banner Table (Left: Score Circle/Box | Right: Subject, Track, Duration, Total Score)
  const bannerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          makeCell(
            [
              pRich('ពិន្ទុ', { bold: true, size: 19, align: AlignmentType.CENTER, spaceAfter: 20 }),
              pRich(`....... / ${toKhmerDigits(m.totalScore)}`, {
                bold: true,
                size: 22,
                align: AlignmentType.CENTER,
                color: COLOR_ACCENT,
              }),
            ],
            { widthPct: 22, shading: COLOR_BOX_BG }
          ),
          makeCell(
            [
              pMoul(`វិញ្ញាសា ៖ ${m.subject}`, 24, AlignmentType.CENTER, 20),
              pRich(
                `${m.grade}${m.track !== 'ទូទៅ' ? ` (${m.track})` : ''}   •   រយៈពេល ៖ ${toKhmerDigits(
                  m.durationMinutes
                )} នាទី   •   ពិន្ទុសរុប ៖ ${toKhmerDigits(m.totalScore)} ពិន្ទុ`,
                { bold: true, size: 20, align: AlignmentType.CENTER, spaceAfter: 10 }
              ),
            ],
            { widthPct: 78, borders: NO_BORDERS }
          ),
        ],
      }),
    ],
  });
  children.push(bannerTable);
  children.push(pRich('', { spaceBefore: 40, spaceAfter: 20 }));

  // Exam Questions grouped by section
  const groups = groupItemsBySection(pkg.items);
  for (const grp of groups) {
    const isMultiItemGroup = grp.items.length > 1 || grp.section.includes('ផ្នែក');
    if (isMultiItemGroup) {
      const grpPts = grp.items.reduce((s, x) => s + x.points, 0);
      children.push(
        pRich(`${grp.section} (${toKhmerDigits(grpPts)} ពិន្ទុ)`, {
          bold: true,
          size: 22,
          color: COLOR_ACCENT,
          spaceBefore: 100,
          spaceAfter: 50,
        })
      );
    }

    for (const item of grp.items) {
      if (item.contextPassage) {
        const ctxPrefix = item.isPisa
          ? `បរិបទតេស្ត PISA${item.pisaContext ? ` (${item.pisaContext})` : ''} ៖ `
          : 'អត្ថបទ ៖ ';
        children.push(
          pRich(`${ctxPrefix}${item.contextPassage}`, {
            italics: !item.isPisa,
            size: 20,
            color: item.isPisa ? COLOR_INK : COLOR_MUTED,
            spaceBefore: 50,
          })
        );
      }

      const pisaTag = item.isPisa ? '[តេស្ត PISA] ' : '';
      const itemHeader = `${item.orderLabel} ${pisaTag}(${toKhmerDigits(item.points)} ពិន្ទុ)  ${item.prompt}`;
      children.push(
        pRich(itemHeader, {
          bold: !item.subItems && item.format === 'essay' ? false : true,
          size: 21,
          spaceBefore: 80,
          spaceAfter: 40,
        })
      );

      // MCQ options (only render if the item actually has QCM choices)
      if (item.format === 'mcq') {
        const existingOpts = resolveMcqOptions(item);
        existingOpts.forEach((opt) => {
          children.push(
            pRich(`☐  ${opt.label}.  ${opt.text}`, {
              size: 20,
              indentLeft: 420,
              spaceBefore: 20,
              spaceAfter: 20,
            })
          );
        });
      }

      // Essay sub-items
      if (item.subItems && item.subItems.length > 0) {
        item.subItems.forEach((sub) => {
          children.push(
            pRich(`${sub.subLabel}  ${sub.prompt}  (${toKhmerDigits(sub.points)} ពិន្ទុ)`, {
              size: 21,
              indentLeft: 380,
              spaceBefore: 30,
              spaceAfter: 30,
            })
          );
        });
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
          makeCell([pRich(it.format === 'mcq' ? 'ពហុ.' : 'សរសេរ', { size: 18, align: AlignmentType.CENTER })]),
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
                `ពហុជ្រើសរើស ៖ ${toKhmerDigits(mcqPts)} ពិន្ទុ    សរសេរ ៖ ${toKhmerDigits(essayPts)} ពិន្ទុ${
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
            { widthPct: 50, noBorder: true }
          ),
          makeCell(
            [
              pRich(m.lunarDate, { size: 17, align: AlignmentType.CENTER, spaceAfter: 15 }),
              pRich(m.solarDate, { size: 17, align: AlignmentType.CENTER, spaceAfter: 25 }),
              pRich('អ្នករៀបចំតារាងគម្រោងលម្អិត', { bold: true, size: 18, align: AlignmentType.CENTER, spaceAfter: 360 }),
              pRich(m.authorName, { bold: true, size: 19, align: AlignmentType.CENTER }),
            ],
            { widthPct: 50, noBorder: true }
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
function buildQuestionCardTables(item: ExamQuestionItem, pkg: ExamPackage): (Paragraph | Table)[] {
  const m = pkg.metadata;
  const isMcq = item.format === 'mcq';
  const chk = (cond: boolean) => (cond ? '☑' : '☐');

  const bodyRows: TableRow[] = [];

  // Metadata Header Rows (3 columns: Label/Val1 | Label/Val2 | Checkboxes Right)
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich(`លេខកូដលំហាត់ ៖ ${item.code}`, { bold: true, size: 19 })], { widthPct: 34 }),
        makeCell([pRich(`មុខវិជ្ជា ៖ ${m.subject}  (${m.grade})`, { bold: true, size: 19 })], { widthPct: 34 }),
        makeCell(
          [
            pRich('ប្រភព ៖', { bold: true, size: 18, spaceAfter: 10 }),
            pRich(`${chk(item.source === 'សៀវភៅសិក្សាគោល')} សៀវភៅសិក្សាគោល`, { size: 17, spaceAfter: 10 }),
            pRich(`${chk(item.source === 'សៀវភៅគ្រូ')} សៀវភៅគ្រូ`, { size: 17, spaceAfter: 10 }),
            pRich(`${chk(item.source === 'អ្នកនិពន្ធ')} អ្នកនិពន្ធ`, { size: 17, spaceAfter: 10 }),
          ],
          { widthPct: 32, rowSpan: 2, shading: COLOR_BOX_BG }
        ),
      ],
    })
  );

  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich(`សមត្ថភាព/ខ្លឹមសាររង ៖ ${item.domain}`, { size: 18 })], { widthPct: 34 }),
        makeCell([pRich(`ជំពូក/មេរៀន ៖ ${item.chapterLesson}`, { size: 18 })], { widthPct: 34 }),
      ],
    })
  );

  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich(`លទ្ធផលសិក្សា ៖ ${item.learningOutcome}`, { size: 18 })], { columnSpan: 2, widthPct: 68 }),
        makeCell(
          [
            pRich(`${chk(item.curriculumAlignment === 'standard')} ស្តង់ដាកម្មវិធីសិក្សា`, { size: 17, spaceAfter: 10 }),
            pRich(`${chk(item.curriculumAlignment === 'program')} កម្មវិធីសិក្សា`, { size: 17, spaceAfter: 10 }),
          ],
          { widthPct: 32, shading: COLOR_BOX_BG }
        ),
      ],
    })
  );

  bodyRows.push(
    new TableRow({
      children: [
        makeCell(
          [
            pRich(`កម្រិតពុទ្ធិ ៖ ${item.cognitiveLevel}`, { size: 18, spaceAfter: 10 }),
            pRich(`ទម្រង់សំណួរ ៖ ${isMcq ? 'ពហុជ្រើសរើស' : 'សរសេរ'}`, { size: 18 }),
          ],
          { widthPct: 34 }
        ),
        makeCell(
          [
            pRich(`រយៈពេល ៖ ${toKhmerDigits(item.durationMinutes)} នាទី`, { size: 18, spaceAfter: 10 }),
            pRich(`ពិន្ទុ ៖ ${toKhmerDigits(item.points)} ពិន្ទុ`, { bold: true, size: 18, color: COLOR_ACCENT }),
          ],
          { widthPct: 34 }
        ),
        makeCell(
          [
            pRich('កម្រិតលំបាក ៖', { bold: true, size: 18, spaceAfter: 10 }),
            pRich(
              `${chk(item.difficulty === 'ងាយ')} ងាយ   ${chk(item.difficulty === 'មធ្យម')} មធ្យម   ${chk(
                item.difficulty === 'លំបាក'
              )} លំបាក`,
              { size: 17 }
            ),
          ],
          { widthPct: 32, shading: COLOR_BOX_BG }
        ),
      ],
    })
  );

  if (item.isPisa) {
    bodyRows.push(
      new TableRow({
        children: [
          makeCell([pRich(`បរិបទ PISA ៖ ${item.pisaContext || 'សង្គម (Societal)'}`, { bold: true, size: 17 })], {
            widthPct: 34,
            shading: 'FEF3C7',
          }),
          makeCell([pRich(`សមត្ថភាព PISA ៖ ${item.pisaCompetency || 'បង្កើតទម្រង់ និងបកស្រាយលទ្ធផល'}`, { size: 17 })], {
            widthPct: 34,
            shading: 'FEF3C7',
          }),
          makeCell([pRich(`កម្រិត PISA ៖ ${item.pisaLevel || 'កម្រិត ៣ (មធ្យម)'}`, { bold: true, size: 17 })], {
            widthPct: 32,
            shading: 'FEF3C7',
          }),
        ],
      })
    );
  }

  // Prompt Row (អត្ថបទ + ប្រធាន)
  const promptParagraphs: Paragraph[] = [];
  if (item.contextPassage) {
    promptParagraphs.push(
      pRich(
        `${item.isPisa ? 'បរិបទតេស្ត PISA ៖ ' : 'អត្ថបទ ៖ '}${item.contextPassage}`,
        { italics: !item.isPisa, size: 19, spaceAfter: 30 }
      )
    );
  }
  promptParagraphs.push(pRich(`ប្រធាន ៖ ${item.prompt}`, { bold: true, size: 20, spaceAfter: 30 }));

  const existingMcqOptions = isMcq ? resolveMcqOptions(item) : [];

  if (isMcq && existingMcqOptions.length > 0) {
    existingMcqOptions.forEach((opt) => {
      promptParagraphs.push(pRich(`☐  ${opt.label}.  ${opt.text}`, { size: 19, indentLeft: 320, spaceAfter: 15 }));
    });
  } else if (item.subItems && item.subItems.length > 0) {
    item.subItems.forEach((sub) => {
      promptParagraphs.push(
        pRich(`${sub.subLabel}  ${sub.prompt}  (${toKhmerDigits(sub.points)} ពិន្ទុ)`, {
          size: 19,
          indentLeft: 320,
          spaceAfter: 15,
        })
      );
    });
  }

  bodyRows.push(
    new TableRow({
      children: [makeCell(promptParagraphs, { columnSpan: 3 })],
    })
  );

  // Answer & 4 Worked Solution Paths (1 Correct Solution + 3 Student-Mistake Worked Solutions) OR Essay Scoring Rubric
  if (isMcq) {
    const fourSolutions = resolveFourSolutionPaths(item);
    const analysisParas: Paragraph[] = [
      pRich('ការវិភាគដំណោះស្រាយ និងចម្លើយ (១ របៀបត្រឹមត្រូវ + ៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស) ៖', {
        bold: true,
        size: 19,
        color: COLOR_ACCENT,
        spaceAfter: 45,
      }),
    ];

    fourSolutions.forEach((sol) => {
      const tag = sol.isCorrect ? 'ចម្លើយត្រឹមត្រូវ ៖ ' : 'ចម្លើយច្រឡំ ៖ ';
      analysisParas.push(
        pRich(`${toKhmerDigits(sol.index)}.  ${sol.title} — ${tag}${sol.answer}`, {
          bold: true,
          size: 19,
          color: sol.isCorrect ? COLOR_ACCENT : '991B1B',
          spaceBefore: 40,
          spaceAfter: 20,
        })
      );
      sol.steps.forEach((st) => {
        analysisParas.push(
          pRich(`•  ${st}`, {
            size: 18,
            indentLeft: 280,
            spaceBefore: 10,
            spaceAfter: 15,
          })
        );
      });
      analysisParas.push(
        pRich(`${sol.isCorrect ? 'សន្និដ្ឋាន ៖ ' : 'មូលហេតុដែលសិស្សច្រឡំ ៖ '}${sol.explanation}`, {
          italics: true,
          size: 17,
          color: COLOR_MUTED,
          indentLeft: 280,
          spaceBefore: 5,
          spaceAfter: 30,
        })
      );
    });

    bodyRows.push(
      new TableRow({
        children: [makeCell(analysisParas, { columnSpan: 3, shading: COLOR_BOX_BG })],
      })
    );
  } else {
    const scoreScale = item.rubricTiers
      .map((t) => toKhmerDigits(t.scoreValue))
      .reverse()
      .join(', ');
    const fourSolutions = resolveFourSolutionPaths(item);
    const correctSol = fourSolutions[0];
    const mistakeSols = fourSolutions.filter((s) => !s.isCorrect);

    const rubricParas: Paragraph[] = [
      pRich('អត្រាកំណែ', { bold: true, size: 20, color: COLOR_ACCENT, align: AlignmentType.CENTER, spaceAfter: 30 }),
      pRich(`គោលបំណងនៃសំណួរ ៖ ${item.questionPurpose}`, { size: 19, spaceAfter: 30 }),
      pRich(`ការដាក់ពិន្ទុ ៖ ${scoreScale}`, { bold: true, size: 19, spaceAfter: 30 }),
      ...item.rubricTiers.map((tier) =>
        pRich(`•  ${tier.label} ៖ ${tier.criteria}`, { size: 18, indentLeft: 260, spaceAfter: 20 })
      ),
      pRich(
        `១.  របៀបដោះស្រាយត្រឹមត្រូវ (ដំណោះស្រាយគំរូ) — ចម្លើយត្រឹមត្រូវ ៖ ${correctSol?.answer || item.finalAnswer}`,
        { bold: true, size: 19, color: COLOR_ACCENT, spaceBefore: 60, spaceAfter: 20 }
      ),
      ...(correctSol?.steps || item.solutionSteps).map((st) =>
        pRich(`•  ${st}`, { size: 18, indentLeft: 260, spaceAfter: 15 })
      ),
    ];
    if (item.alternativeSolutionSteps && item.alternativeSolutionSteps.length > 0) {
      rubricParas.push(pRich('ដំណោះស្រាយត្រឹមត្រូវ (របៀបទី២) ៖', { bold: true, size: 19, spaceBefore: 40, spaceAfter: 15 }));
      item.alternativeSolutionSteps.forEach((st) =>
        rubricParas.push(pRich(`  - ${st}`, { size: 18, indentLeft: 260, spaceAfter: 15 }))
      );
    }
    rubricParas.push(pRich(item.finalAnswer, { bold: true, size: 19, spaceBefore: 25, spaceAfter: 40 }));

    // Append 3 student-mistake worked solutions (total 4 worked paths with the 1 correct solution)
    rubricParas.push(
      pRich('របៀបដោះស្រាយច្រឡំរបស់សិស្ស (៣ របៀបប្រហែល — សរុប ៤ របៀបទាំងចម្លើយត្រឹមត្រូវ) ៖', {
        bold: true,
        size: 19,
        color: '991B1B',
        spaceBefore: 40,
        spaceAfter: 25,
      })
    );
    mistakeSols.forEach((sol) => {
      rubricParas.push(
        pRich(`${toKhmerDigits(sol.index)}.  ${sol.title} — ចម្លើយច្រឡំ ៖ ${sol.answer}`, {
          bold: true,
          size: 18,
          color: '991B1B',
          spaceBefore: 30,
          spaceAfter: 15,
        })
      );
      sol.steps.forEach((st) => {
        rubricParas.push(
          pRich(`•  ${st}`, {
            size: 18,
            indentLeft: 260,
            spaceBefore: 8,
            spaceAfter: 12,
          })
        );
      });
      rubricParas.push(
        pRich(`មូលហេតុដែលសិស្សច្រឡំ ៖ ${sol.explanation}`, {
          italics: true,
          size: 17,
          color: COLOR_MUTED,
          indentLeft: 260,
          spaceBefore: 5,
          spaceAfter: 25,
        })
      );
    });

    bodyRows.push(
      new TableRow({
        children: [makeCell(rubricParas, { columnSpan: 3, shading: COLOR_BOX_BG })],
      })
    );
  }

  // Footer Row: Author Name & Phone
  bodyRows.push(
    new TableRow({
      children: [
        makeCell([pRich(`ឈ្មោះអ្នកនិពន្ធ ៖ ${m.authorName}`, { bold: true, size: 18 })], { columnSpan: 2 }),
        makeCell([pRich(`លេខទូរស័ព្ទ ៖ ${m.authorPhone}`, { bold: true, size: 18 })]),
      ],
    })
  );

  return [
    pMoul(
      `ប័ណ្ណសំណួរ${isMcq ? 'ពហុជ្រើសរើស' : 'សរសេរ'}${item.isPisa ? ' (តេស្ត PISA)' : ''} — លេខរៀង ${item.orderLabel} (${item.code})`,
      21,
      AlignmentType.CENTER,
      50
    ),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: bodyRows,
    }),
  ];
}

function buildQuestionCardsSections(pkg: ExamPackage): ISectionOptions[] {
  return pkg.items.map((item) => ({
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
    children: buildQuestionCardTables(item, pkg),
  }));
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
  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, filename);
}

export async function generateExamPaperDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const doc = new Document({ sections: [buildExamPaperSection(pkg)] });
  const blob = await Packer.toBlob(doc);
  const fileName = `វិញ្ញាសា_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function generateAnswerKeyDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const answerSection = await buildAnswerKeySection(pkg);
  const doc = new Document({ sections: [answerSection] });
  const blob = await Packer.toBlob(doc);
  const fileName = `ចម្លើយ_អត្រាកំណែ_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function generateQuestionCardsDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const doc = new Document({ sections: buildQuestionCardsSections(pkg) });
  const blob = await Packer.toBlob(doc);
  const fileName = `ប័ណ្ណសំណួរ_${sanitizeDocxNamePart(pkg.metadata.examTitle)}_${sanitizeDocxNamePart(pkg.metadata.subject)}_${sanitizeDocxNamePart(pkg.metadata.grade)}.docx`;
  return { blob, fileName };
}

export async function generateBlueprintDocxBlob(
  pkg: ExamPackage
): Promise<{ blob: Blob; fileName: string }> {
  const doc = new Document({ sections: [buildBlueprintSection(pkg)] });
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
  const answerSection = await buildAnswerKeySection(pkg);
  const doc = new Document({
    sections: [
      buildExamPaperSection(pkg),
      answerSection,
      buildBlueprintSection(pkg),
      ...buildQuestionCardsSections(pkg),
    ],
  });
  await saveDocx(doc, `ឈុតវិញ្ញាសាពេញ_${pkg.metadata.examTitle}_${pkg.metadata.subject}_${pkg.metadata.grade}.docx`);
}

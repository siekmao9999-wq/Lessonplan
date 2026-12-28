'use client';

import React from 'react';
import {
  Scissors,
  CheckSquare,
  Square,
  Pencil,
  Trash2,
  ArrowUpRight,
  SlidersHorizontal,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  ExamPackage,
  ExamQuestionItem,
  COGNITIVE_LEVELS,
  DIFFICULTY_LEVELS,
  CognitiveLevel,
  DifficultyKhmer,
  QuestionSource,
  toKhmerDigits,
} from '@/types/exam';
import { MathText } from '@/components/MathText';
import { ExamGraphSvg, VariationTableBox } from '@/components/exam/ExamGraphSvg';
import { EditorFocusTab } from '@/components/exam/QuestionItemEditorModal';
import { MathEditableField } from '@/components/exam/MathEditableField';
import {
  inferGraphSpecFromText,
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

export type JumpTargetTab = 'paper' | 'answer' | 'blueprint' | 'cards';

interface CommonSheetProps {
  pkg: ExamPackage;
  isEditMode?: boolean;
  onEditItem?: (item: ExamQuestionItem, focusTab?: EditorFocusTab) => void;
  onDeleteItem?: (id: string) => void;
  onQuickUpdateItem?: (updated: ExamQuestionItem) => void;
  onEditHeader?: () => void;
  onJumpTo?: (tab: JumpTargetTab, itemId: string) => void;
  onVerifyItem?: (item: ExamQuestionItem) => void;
  verifyingItemId?: string | null;
  onVerifyAllItems?: () => void;
  isVerifyingAll?: boolean;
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
// 1. OFFICIAL MOEYS / HUN SEN SKUN EXAM PAPER SHEET (វិញ្ញាសាប្រឡង — A4 Portrait)
// =========================================================================
export function ExamPaperSheet({
  pkg,
  isEditMode = false,
  onEditItem,
  onDeleteItem,
  onEditHeader,
  onJumpTo,
}: CommonSheetProps) {
  const m = pkg.metadata;
  const ngsSections = buildOfficialNgsSections(pkg.items);
  const noteSummary = ngsSections
    .map((sec) => `${sec.title} ${toKhmerDigits(sec.totalPoints)}ពិន្ទុ`)
    .join(', ');

  const renderItemControls = (item: ExamQuestionItem) =>
    onEditItem || onDeleteItem || onJumpTo ? (
      <div
        className={`no-print ${
          isEditMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        } transition-opacity flex flex-wrap items-center justify-end gap-1 mb-1`}
      >
        {onJumpTo && (
          <>
            <button
              type="button"
              onClick={() => onJumpTo('answer', item.id)}
              className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold bg-white border border-slate-200 hover:border-sky-400 text-slate-700 hover:text-sky-700 rounded cursor-pointer"
            >
              <span>ចម្លើយ</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onJumpTo('cards', item.id)}
              className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold bg-white border border-slate-200 hover:border-sky-400 text-slate-700 hover:text-sky-700 rounded cursor-pointer"
            >
              <span>ប័ណ្ណសំណួរ</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </>
        )}
        {onEditItem && (
          <button
            type="button"
            onClick={() => onEditItem(item, 'paper')}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded cursor-pointer"
            title="កែសម្រួលសំណួរនេះ (ភ្ជាប់ទាំង ៤ ទម្រង់)"
          >
            <Pencil className="w-3 h-3" />
            <span>កែសំណួរ</span>
          </button>
        )}
        {onDeleteItem && (
          <button
            type="button"
            onClick={() => onDeleteItem(item.id)}
            className="p-1 text-slate-500 hover:text-rose-700 bg-white border border-slate-200 hover:border-rose-300 rounded cursor-pointer"
            title="លុបសំណួរនេះ"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
    ) : null;

  return (
    <div className="lesson-sheet a4-portrait-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[210mm] min-h-[297mm] mx-auto px-5 py-6 sm:px-[15mm] sm:py-[14mm] font-khmer flex flex-col">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
        <span>ទំហំក្រដាស ៖ A4 បញ្ឈរ (210 × 297 mm) • វិញ្ញាសាប្រឡង (គំរូផ្លូវការ NGS)</span>
        {onEditHeader && (
          <button
            type="button"
            onClick={onEditHeader}
            className="inline-flex items-center gap-1 text-sky-700 hover:underline font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>កែក្បាលវិញ្ញាសា</span>
          </button>
        )}
      </div>

      {/* Official Bordered Top Header Box */}
      <div className="border-[1.5px] border-slate-900 px-4 pt-3 pb-2.5 space-y-2 text-[12px] leading-relaxed">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-3 gap-y-2 items-start">
          {/* Left Column: Ministry, School, Exam Title & Proctor Signatures */}
          <div className="md:col-span-4 space-y-0.5">
            <div className="font-moul text-[12px] text-slate-950 leading-snug">
              ក្រសួងអប់រំ យុវជន និងកីឡា
            </div>
            <h2 className="font-moul text-[11.5px] text-slate-950 leading-snug">
              {m.schoolName}
            </h2>
            <p className="text-[12px] font-extrabold text-slate-950 leading-snug pt-0.5">
              {m.examTitle}
            </p>
            <div className="pt-1 space-y-1 text-slate-900">
              <div className="font-bold">ហត្ថលេខាអនុរក្ស:</div>
              <div className="flex items-end gap-1.5">
                <span className="shrink-0">១.</span>
                <span className="flex-1 border-b border-dotted border-slate-800 h-3.5" />
              </div>
              <div className="flex items-end gap-1.5">
                <span className="shrink-0">២.</span>
                <span className="flex-1 border-b border-dotted border-slate-800 h-3.5" />
              </div>
            </div>
          </div>

          {/* Center Column: Session & Candidate Info */}
          <div className="md:col-span-5 space-y-1.5 md:pt-10 text-slate-900">
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">សម័យប្រឡង:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 text-[11px] text-slate-700 leading-none pb-0.5 truncate">
                {m.examSessionDate || ''}
              </span>
            </div>
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">នាមត្រកូល និងនាមខ្លួន:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">ថ្ងៃខែឆ្នាំកំណើត:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">ហត្ថលេខា:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
            </div>
          </div>

          {/* Right Column: Room, Seat, Exam Center & Secret Code Box */}
          <div className="md:col-span-3 space-y-1.5 text-slate-900">
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">លេខបន្ទប់:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">លេខតុ:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="font-bold shrink-0">មណ្ឌលប្រឡង:</span>
              <span className="flex-1 border-b border-dotted border-slate-800 h-4" />
            </div>
            <div className="pt-2 flex justify-end">
              <div className="w-full border-[1.2px] border-slate-900 bg-white px-2.5 py-2 flex items-end gap-1">
                <span className="text-[11.5px] font-bold text-slate-950 shrink-0 leading-none">
                  អក្សរសម្ងាត់
                </span>
                <span className="flex-1 border-b border-dotted border-slate-800 h-3" />
              </div>
            </div>
          </div>
        </div>

        {/* Warning line inside header box */}
        <div className="text-[10.5px] sm:text-[11px] text-slate-900 pt-1">
          <span className="font-bold mr-1.5">➢</span>
          <span>
            បេក្ខជនមិនត្រូវធ្វើសញ្ញាសម្គាល់អ្វីមួយនៅលើសន្លឹកប្រឡងឡើយ ។ សន្លឹកប្រឡងណាដែលមានសញ្ញាសម្គាល់នឹងត្រូវបានពិន្ទុសូន្យ ។
          </span>
        </div>
      </div>

      {/* Dotted Scissor Cut Line */}
      <div className="flex items-center gap-1.5 my-2 text-slate-900">
        <Scissors className="w-3.5 h-3.5 shrink-0" />
        <div className="flex-1 border-t border-dotted border-slate-900" />
      </div>

      {/* Grading Breakdown Note Line */}
      <div className="text-[11px] text-slate-900 leading-relaxed mb-2">
        <span className="font-bold underline decoration-slate-900 mr-1.5">បញ្ជាក់៖</span>
        <span>
          ពិន្ទុ ត្រូវបានបែងចែកតាមផ្នែកនីមួយៗនៃវិញ្ញាសា ({noteSummary}) ពិន្ទុសរុប{' '}
          <span className="font-bold">{toKhmerDigits(m.totalScore)}ពិន្ទុ</span> ។
        </span>
      </div>

      {/* Lower Title Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start pb-3">
        <div className="sm:col-span-2 flex justify-center sm:justify-start">
          <div className="w-[82px] h-[82px] rounded-full border-[1.5px] border-slate-900 flex flex-col items-center justify-center px-2 shrink-0">
            <span className="text-[12px] font-bold text-slate-950 leading-none mb-1.5">ពិន្ទុ</span>
            <div className="w-12 border-t border-dashed border-slate-800 mb-1" />
            <span className="text-[13px] font-bold text-slate-950 tabular-nums leading-none">
              {toKhmerDigits(m.totalScore)}
            </span>
          </div>
        </div>

        <div className="sm:col-span-7 text-center space-y-1 sm:pt-1">
          <h1 className="flex flex-wrap items-baseline justify-center gap-x-5 gap-y-0.5 text-[14px] sm:text-[15px] text-slate-950 leading-snug font-normal">
            <span>
              <span className="font-moul text-[14px] sm:text-[15px]">វិញ្ញាសា ៖ </span>
              <span className="font-moul text-[14.5px] sm:text-[15.5px]">{m.subject}</span>
              {m.track !== 'ទូទៅ' && (
                <span className="font-bold text-[13px]"> ({m.track})</span>
              )}
            </span>
            <span className="font-moul text-[13.5px]">{m.grade}</span>
          </h1>
          <div className="flex flex-wrap items-baseline justify-center gap-x-6 text-[13.5px] font-bold text-slate-950">
            <span>រយៈពេល {toKhmerDigits(m.durationMinutes)} នាទី</span>
            <span>ពិន្ទុសរុប {toKhmerDigits(m.totalScore)}</span>
          </div>
          <div className="font-moul text-[13.5px] text-slate-950 pt-0.5">ប្រធាន</div>
        </div>

        <div className="sm:col-span-3 flex justify-center sm:justify-end sm:pt-1">
          <div className="w-full max-w-[165px] border-[1.2px] border-slate-900 bg-white px-2.5 py-2 flex items-end gap-1">
            <span className="text-[11.5px] font-bold text-slate-950 shrink-0 leading-none">
              អក្សរសម្ងាត់
            </span>
            <span className="flex-1 border-b border-dotted border-slate-800 h-3" />
          </div>
        </div>
      </div>

      {/* Official NGS Body Sections (I., II., III. ...) */}
      <div className="space-y-4 text-[13.5px] leading-relaxed">
        {ngsSections.map((sec) => (
          <section key={sec.kind} className="space-y-2.5">
            {/* Section Heading */}
            <div className="flex items-baseline gap-2.5 font-extrabold text-[14px] text-slate-950">
              <span className="font-bold min-w-[20px] shrink-0">{sec.romanLabel}.</span>
              <span>
                {sec.title} ({toKhmerDigits(sec.totalPoints)}ពិន្ទុ)
              </span>
            </div>

            {sec.kind === 'mcq' && (
              <div className="pl-5 sm:pl-7 space-y-2.5">
                {sec.items.map(({ item, khmerNum }) => {
                  const resolvedOpts = resolveMcqOptions(item);
                  const useFourCols = shouldUseFourColMcq(resolvedOpts);
                  return (
                    <div
                      key={item.id}
                      id={`paper-item-${item.id}`}
                      className={`group relative rounded-md p-1.5 -mx-1.5 transition-colors ${
                        isEditMode ? 'bg-sky-50/40 ring-1 ring-sky-200' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {renderItemControls(item)}
                      {item.contextPassage && (
                        <div className="text-[12.5px] text-slate-900 pl-5 pb-1 leading-relaxed">
                          <span className="font-bold mr-1">អត្ថបទ ៖</span>
                          <MathText text={item.contextPassage} />
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <span className="font-bold shrink-0 min-w-[20px]">{khmerNum}.</span>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="text-slate-950">
                            <span className="font-semibold mr-1.5">
                              ({toKhmerDigits(item.points)} ពិន្ទុ)
                            </span>
                            <MathText text={item.prompt} />
                          </div>
                          {resolvedOpts.length > 0 && (
                            <div
                              className={`grid gap-x-4 gap-y-1.5 pt-0.5 pl-1 ${
                                useFourCols
                                  ? 'grid-cols-2 sm:grid-cols-4'
                                  : 'grid-cols-1 sm:grid-cols-2'
                              }`}
                            >
                              {resolvedOpts.map((opt) => (
                                <div
                                  key={opt.label}
                                  className="flex items-start gap-1.5 text-[13px] text-slate-950"
                                >
                                  <Square className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-1" />
                                  <span className="font-semibold shrink-0">{opt.label}.</span>
                                  <div className="min-w-0">
                                    <MathText text={opt.text} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {(sec.kind === 'fill_blank' || sec.kind === 'essay') && (
              <div className="pl-5 sm:pl-7 space-y-2.5">
                {sec.items.map(({ item, khmerNum }) => {
                  const formulaGrid = isFormulaSubItemGrid(item.subItems);
                  const twoColProse = shouldUseTwoColProseSubs(item.subItems);
                  return (
                    <div
                      key={item.id}
                      id={`paper-item-${item.id}`}
                      className={`group relative rounded-md p-1.5 -mx-1.5 transition-colors ${
                        isEditMode ? 'bg-sky-50/40 ring-1 ring-sky-200' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {renderItemControls(item)}
                      {item.contextPassage && (
                        <div className="text-[12.5px] text-slate-900 pl-5 pb-1 leading-relaxed">
                          <span className="font-bold mr-1">អត្ថបទ ៖</span>
                          <MathText text={item.contextPassage} />
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <span className="font-bold shrink-0 min-w-[20px]">{khmerNum}.</span>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          {twoColProse && item.subItems && item.subItems.length === 2 ? (
                            <div className="space-y-1">
                              {item.prompt && item.prompt.trim().length > 0 && (
                                <div className="text-slate-950">
                                  <span className="font-semibold mr-1.5">
                                    ({toKhmerDigits(item.points)} ពិន្ទុ)
                                  </span>
                                  <MathText text={item.prompt} />
                                </div>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pl-1">
                                {item.subItems.map((sub, si) => {
                                  const fmt = formatNgsSubDisplay(sub.subLabel, sub.prompt, si, false);
                                  return (
                                    <div
                                      key={si}
                                      className="flex items-start gap-1.5 text-[13px] text-slate-950"
                                    >
                                      <span className="font-bold shrink-0">{fmt.badge}</span>
                                      <div className="min-w-0 flex-1">
                                        <MathText text={fmt.prompt} />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="text-slate-950">
                                <span className="font-semibold mr-1.5">
                                  ({toKhmerDigits(item.points)} ពិន្ទុ)
                                </span>
                                <MathText text={item.prompt} />
                              </div>
                              {item.subItems && item.subItems.length > 0 && (
                                formulaGrid ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 pl-2 pt-0.5">
                                    {item.subItems.map((sub, si) => {
                                      const fmt = formatNgsSubDisplay(
                                        sub.subLabel,
                                        sub.prompt,
                                        si,
                                        true
                                      );
                                      return (
                                        <div
                                          key={si}
                                          className="flex items-center gap-2 text-[13.5px] text-slate-950"
                                        >
                                          <span className="font-semibold italic shrink-0 whitespace-nowrap">
                                            {fmt.badge}
                                          </span>
                                          <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-1">
                                            <MathText text={fmt.prompt} />
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="space-y-1.5 pl-2 pt-0.5">
                                    {item.subItems.map((sub, si) => {
                                      const fmt = formatNgsSubDisplay(
                                        sub.subLabel,
                                        sub.prompt,
                                        si,
                                        false
                                      );
                                      return (
                                        <div
                                          key={si}
                                          className="flex items-start justify-between gap-3"
                                        >
                                          <div className="flex items-start gap-2 min-w-0 flex-1 text-[13px] text-slate-950">
                                            <span className="font-bold shrink-0">{fmt.badge}</span>
                                            <div className="min-w-0 flex-1">
                                              <MathText text={fmt.prompt} />
                                            </div>
                                          </div>
                                          <span className="no-print text-[11px] text-slate-500 shrink-0 whitespace-nowrap pt-0.5">
                                            ({toKhmerDigits(sub.points)} ពិន្ទុ)
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {sec.kind === 'pisa' && (
              <div className="pl-5 sm:pl-7 space-y-3">
                {sec.items.map(({ item, khmerNum }) => {
                  const resolvedOpts = resolveMcqOptions(item);
                  const useFourCols = shouldUseFourColMcq(resolvedOpts);
                  const showItemNumber = sec.items.length > 1;
                  return (
                    <div
                      key={item.id}
                      id={`paper-item-${item.id}`}
                      className={`group relative rounded-md p-1.5 -mx-1.5 transition-colors ${
                        isEditMode ? 'bg-sky-50/40 ring-1 ring-sky-200' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {renderItemControls(item)}
                      <div className="space-y-1.5">
                        {item.contextPassage && (
                          <div className="text-[13.5px] text-slate-950 leading-relaxed">
                            <span className="font-extrabold mr-1.5">ស្ថានភាព ៖</span>
                            <MathText text={item.contextPassage} />
                          </div>
                        )}
                        {item.prompt && (
                          <div className="text-[13.5px] text-slate-950 leading-relaxed">
                            {showItemNumber && (
                              <span className="font-bold mr-1.5">{khmerNum}.</span>
                            )}
                            {item.subItems && item.subItems.length > 0 ? null : (
                              <span className="font-semibold mr-1.5">
                                ({toKhmerDigits(item.points)} ពិន្ទុ)
                              </span>
                            )}
                            <MathText text={item.prompt} />
                          </div>
                        )}
                        {resolvedOpts.length > 0 && (
                          <div
                            className={`grid gap-x-4 gap-y-1.5 pt-0.5 pl-1 ${
                              useFourCols
                                ? 'grid-cols-2 sm:grid-cols-4'
                                : 'grid-cols-1 sm:grid-cols-2'
                            }`}
                          >
                            {resolvedOpts.map((opt) => (
                              <div
                                key={opt.label}
                                className="flex items-start gap-1.5 text-[13px] text-slate-950"
                              >
                                <Square className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-1" />
                                <span className="font-semibold shrink-0">{opt.label}.</span>
                                <div className="min-w-0">
                                  <MathText text={opt.text} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {item.subItems && item.subItems.length > 0 && (
                          <div className="space-y-1.5 pt-0.5">
                            {item.subItems.map((sub, si) => {
                              const fmt = formatNgsSubDisplay(sub.subLabel, sub.prompt, si, false);
                              return (
                                <div
                                  key={si}
                                  className="flex items-start justify-between gap-3 text-[13.5px] text-slate-950"
                                >
                                  <div className="flex items-start gap-2 min-w-0 flex-1">
                                    <span className="font-bold shrink-0">{fmt.badge}</span>
                                    <div className="min-w-0 flex-1">
                                      <MathText text={fmt.prompt} />
                                    </div>
                                  </div>
                                  <span className="no-print text-[11px] text-slate-500 shrink-0 whitespace-nowrap pt-0.5">
                                    ({toKhmerDigits(sub.points)} ពិន្ទុ)
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 2. COMPREHENSIVE STEP-BY-STEP ANSWER KEY SHEET (អត្រាកំណែ — A4 Portrait)
// =========================================================================
export function AnswerKeySheet({
  pkg,
  isEditMode = false,
  onEditItem,
  onEditHeader,
  onJumpTo,
  onVerifyItem,
  verifyingItemId,
  onVerifyAllItems,
  isVerifyingAll = false,
}: CommonSheetProps) {
  const m = pkg.metadata;

  return (
    <div className="lesson-sheet a4-portrait-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[210mm] min-h-[297mm] mx-auto px-5 py-6 sm:px-[15mm] sm:py-[14mm] font-khmer flex flex-col">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
        <span>ទំហំក្រដាស ៖ A4 បញ្ឈរ (210 × 297 mm) • អត្រាកំណែ និងចម្លើយលម្អិត</span>
        <div className="flex flex-wrap items-center gap-3">
          {onVerifyAllItems && (
            <button
              type="button"
              disabled={isVerifyingAll || Boolean(verifyingItemId)}
              onClick={onVerifyAllItems}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-300 font-semibold transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              title="ឱ្យ AI គណនាផ្ទៀងផ្ទាត់សុក្រឹតភាពចម្លើយទាំងអស់ក្នុងអត្រាកំណែនេះ"
            >
              {isVerifyingAll ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>កំពុងផ្ទៀងផ្ទាត់ទាំងអស់...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3 h-3" />
                  <span>ផ្ទៀងផ្ទាត់គណិតទាំងអស់ (AI)</span>
                </>
              )}
            </button>
          )}
          {onEditHeader && (
            <button
              type="button"
              onClick={onEditHeader}
              className="inline-flex items-center gap-1 text-sky-700 hover:underline font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>កែកាលបរិច្ឆេទ & អ្នកនិពន្ធ</span>
            </button>
          )}
        </div>
      </div>

      {/* National Header */}
      <div className="text-center space-y-1 pb-4 border-b-2 border-slate-900 mb-6">
        <div className="font-moul text-xs sm:text-sm text-slate-950">ព្រះរាជាណាចក្រកម្ពុជា</div>
        <div className="font-moul text-xs text-slate-900">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
        <h2 className="font-moul text-sm sm:text-base text-slate-950 pt-2">
          អត្រាកំណែ និងចម្លើយលម្អិត — {m.examTitle}
        </h2>
        <p className="text-xs sm:text-sm font-bold text-slate-800">
          {m.schoolName} • មុខវិជ្ជា ៖ {m.subject} • {m.grade}
          {m.track !== 'ទូទៅ' ? ` (${m.track})` : ''} • ពិន្ទុសរុប ៖ {toKhmerDigits(m.totalScore)} ពិន្ទុ
        </p>
      </div>

      {/* Item-by-Item Comprehensive Solutions */}
      <div className="space-y-6 text-[13.5px] leading-relaxed">
        {pkg.items.map((item) => (
          <div
            key={item.id}
            id={`answer-item-${item.id}`}
            className={`group pb-5 border-b border-slate-200 last:border-b-0 space-y-2.5 rounded-lg ${
              isEditMode ? 'p-2.5 -mx-2.5 bg-sky-50/35 ring-1 ring-sky-200' : ''
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border rounded-lg px-3.5 py-2 ${
                item.isPisa ? 'bg-amber-50/70 border-amber-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="font-bold text-slate-950">
                {item.isPisa && (
                  <span className="inline-block mr-1.5 px-1.5 py-0.5 text-[10px] font-bold bg-amber-200/80 text-amber-950 rounded-xs">
                    តេស្ត PISA
                  </span>
                )}
                {item.orderLabel} {item.domain}
                <span className="ml-2 text-xs font-normal text-slate-600">
                  ({item.chapterLesson} • កូដ៖ {item.code}
                  {item.isPisa && item.pisaLevel ? ` • ${item.pisaLevel}` : ''})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-sky-800 tabular-nums">
                  {toKhmerDigits(item.points)} ពិន្ទុ
                </span>
                {onJumpTo && (
                  <button
                    type="button"
                    onClick={() => onJumpTo('cards', item.id)}
                    className={`no-print ${
                      isEditMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    } transition-opacity inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold bg-white border border-slate-200 hover:border-sky-400 text-slate-700 hover:text-sky-700 rounded cursor-pointer`}
                  >
                    <span>ប័ណ្ណសំណួរ</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
                {onVerifyItem && (
                  <button
                    type="button"
                    disabled={Boolean(verifyingItemId)}
                    onClick={() => onVerifyItem(item)}
                    className={`no-print inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-semibold rounded border transition cursor-pointer ${
                      verifyingItemId === item.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border-emerald-300'
                    } disabled:opacity-60 disabled:cursor-wait`}
                    title="ឱ្យ AI គណនាផ្ទៀងផ្ទាត់ និងកែចម្លើយសំណួរនេះឡើងវិញឱ្យត្រឹមត្រូវ ១០០%"
                  >
                    {verifyingItemId === item.id ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>កំពុងផ្ទៀងផ្ទាត់...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3 h-3" />
                        <span>ផ្ទៀងផ្ទាត់គណិត AI</span>
                      </>
                    )}
                  </button>
                )}
                {onEditItem && (
                  <button
                    type="button"
                    onClick={() => onEditItem(item, 'answer')}
                    className={`no-print ${
                      isEditMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    } transition-opacity inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded cursor-pointer`}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>កែចម្លើយ</span>
                  </button>
                )}
              </div>
            </div>

            {(() => {
              const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
              const resolvedSubAnswers = hasSubItems
                ? item.subItems!.map((sub) => resolveSubItemFinalAnswer(sub, item.finalAnswer))
                : [];
              const allSubsHaveAnswers =
                hasSubItems && resolvedSubAnswers.length > 0 && resolvedSubAnswers.every(Boolean);
              const resolvedGraphSpec = resolveExamItemGraphSpec(item);

              return (
                <>
                  {hasSubItems ? (
                    <div className="space-y-4 pl-2">
                      {item.subItems!.map((sub, si) => {
                        const subAns = resolvedSubAnswers[si];
                        const subGraphSpec = inferGraphSpecFromText(
                          [item.domain, sub.prompt, ...(sub.solutionSteps || []), subAns || ''].join('\n')
                        );
                        return (
                          <div key={si} className="space-y-2 pb-2 border-b border-dashed border-slate-200 last:border-b-0 last:pb-0">
                            <div className="font-bold text-slate-900 flex items-center justify-between gap-2">
                              <div>
                                <span className="mr-1.5">{sub.subLabel}</span>
                                <MathText text={sub.prompt} />
                              </div>
                              <span className="text-xs font-semibold text-slate-600 shrink-0">
                                ({toKhmerDigits(sub.points)} ពិន្ទុ)
                              </span>
                            </div>
                            <div className="pl-5 space-y-1 text-slate-800">
                              {sub.solutionSteps.map((step, idx) => (
                                <div key={idx} className="flex items-start gap-2">
                                  <span className="text-slate-400 select-none">•</span>
                                  <div className="flex-1">
                                    <MathText text={step} />
                                  </div>
                                </div>
                              ))}
                            </div>
                            {subGraphSpec && (
                              <div className="pl-5 pt-1">
                                <ExamGraphSvg spec={subGraphSpec} />
                              </div>
                            )}
                            {subAns && (
                              <div className="pl-5 pt-1">
                                <div className="inline-block border-2 border-slate-900 bg-slate-50 px-3.5 py-1.5 rounded-md text-slate-950 font-semibold">
                                  <MathText text={subAns} />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="pl-4 space-y-1.5 text-slate-800">
                      {item.solutionSteps.map((step, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <span className="text-slate-400 select-none">•</span>
                          <div className="flex-1">
                            <MathText text={step} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {item.variationTable && (
                    <div className="pl-2 pt-1">
                      <VariationTableBox data={item.variationTable} />
                    </div>
                  )}
                  {resolvedGraphSpec && !hasSubItems && (
                    <div className="pl-2 pt-1">
                      <ExamGraphSvg spec={resolvedGraphSpec} />
                    </div>
                  )}

                  {!allSubsHaveAnswers && item.finalAnswer && (
                    <div className="mt-2 inline-block border-2 border-slate-900 bg-slate-50 px-4 py-2 rounded-md text-slate-950 font-semibold">
                      <MathText text={item.finalAnswer} />
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        ))}
      </div>

      {/* Cambodian Official Lunar & Solar Signature Footer */}
      <div className="mt-10 pt-6 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-8 text-center text-xs">
        <div className="space-y-1">
          <div className="font-bold text-slate-900">បានឃើញ និងឯកភាព</div>
          <div className="font-semibold text-slate-800">នាយកសាលា / ប្រធានក្រុមបច្ចេកទេស</div>
          <div className="h-16" />
        </div>
        <div className="space-y-1">
          <div className="text-slate-700">{m.lunarDate}</div>
          <div className="text-slate-700">{m.solarDate}</div>
          <div className="font-bold text-slate-900 pt-1">អ្នករៀបចំវិញ្ញាសា និងអត្រាកំណែ</div>
          <div className="h-12" />
          <div className="font-bold text-sm text-slate-950">{m.authorName}</div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 3. 11-COLUMN OFFICIAL MOEYS BLUEPRINT TABLE (គម្រោងវិញ្ញាសាលម្អិត — A4 Landscape)
// =========================================================================
export function BlueprintTableSheet({
  pkg,
  isEditMode = false,
  onEditItem,
  onDeleteItem,
  onQuickUpdateItem,
  onJumpTo,
}: CommonSheetProps) {
  const m = pkg.metadata;
  const totalPoints = pkg.items.reduce((s, x) => s + x.points, 0);
  const totalMinutes = pkg.items.reduce((s, x) => s + x.durationMinutes, 0);

  const difficultyCounts = {
    ងាយ: pkg.items.filter((i) => i.difficulty === 'ងាយ').reduce((s, x) => s + x.points, 0),
    មធ្យម: pkg.items.filter((i) => i.difficulty === 'មធ្យម').reduce((s, x) => s + x.points, 0),
    លំបាក: pkg.items.filter((i) => i.difficulty === 'លំបាក').reduce((s, x) => s + x.points, 0),
  };

  const mcqPoints = pkg.items.filter((i) => i.format === 'mcq').reduce((s, x) => s + x.points, 0);
  const essayPoints = pkg.items.filter((i) => i.format === 'essay').reduce((s, x) => s + x.points, 0);
  const pisaItems = pkg.items.filter((i) => i.isPisa);
  const pisaPoints = pisaItems.reduce((s, x) => s + x.points, 0);

  const hasActions = Boolean(onEditItem || onDeleteItem);

  return (
    <div className="lesson-sheet a4-landscape-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[297mm] min-h-[210mm] mx-auto px-3 py-4 sm:px-[9mm] sm:py-[9mm] font-khmer">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
        <span>ទំហំក្រដាស ៖ A4 ផ្តេក (297 × 210 mm) • តារាងកំណត់គម្រោងលម្អិតវិញ្ញាសា (១១ ជួរឈរស្តង់ដា MoEYS)</span>
        {isEditMode && (
          <span className="text-sky-700 font-semibold">
            កំពុងបើកមុខងារកែផ្ទាល់លើតារាង (រាល់ការកែនឹងភ្ជាប់ទៅវិញ្ញាសា ចម្លើយ និងប័ណ្ណសំណួរស្វ័យប្រវត្តិ)
          </span>
        )}
      </div>

      {/* Header */}
      <div className="text-center space-y-1 mb-4">
        <h2 className="font-moul text-sm sm:text-[15px] text-slate-950">
          តារាងកំណត់គម្រោងលម្អិតវិញ្ញាសា{m.examTitle} ឆ្នាំសិក្សា {m.academicYear}
        </h2>
        <p className="text-xs sm:text-[13px] font-bold text-slate-800">
          មុខវិជ្ជា ៖ {m.subject} • {m.grade}
          {m.track !== 'ទូទៅ' ? ` (${m.track})` : ''} (ពិន្ទុសរុប ៖ {toKhmerDigits(m.totalScore)} ពិន្ទុ •
          រយៈពេល ៖ {toKhmerDigits(m.durationMinutes)} នាទី)
        </p>
      </div>

      {/* Exact 11-Column Official MoEYS Blueprint Table — 100% fitted to A4 Landscape */}
      <div className="w-full overflow-x-auto">
        <table className="w-full table-fixed border-collapse border border-slate-900 text-[11px] xl:text-[11.5px] leading-snug text-slate-950">
          <colgroup>
            <col className="w-[12%]" />
            <col className="w-[6.5%]" />
            <col className={hasActions ? 'w-[22%] print:w-[27%]' : 'w-[27%]'} />
            <col className="w-[4.5%]" />
            <col className="w-[4.5%]" />
            <col className="w-[6%]" />
            <col className="w-[6.5%]" />
            <col className="w-[6%]" />
            <col className="w-[6.5%]" />
            <col className="w-[5.5%]" />
            <col className="w-[9.5%]" />
            <col className="w-[5.5%]" />
            {hasActions && <col className="no-print w-[5%]" />}
          </colgroup>
          <thead>
            <tr className="bg-slate-100 font-bold text-center">
              <th rowSpan={2} className="border border-slate-900 px-1.5 py-2 align-middle break-words">
                សមត្ថភាព/ មុខវិជ្ជារង/ ខ្លឹមសាររង
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                ជំពូក មេរៀន
              </th>
              <th colSpan={3} className="border border-slate-900 px-1.5 py-1.5 align-middle">
                កម្មវិធីសិក្សា
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                ទម្រង់ សំណួរ
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                កម្រិតពុទ្ធិ
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                កម្រិត លំបាក
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                រយៈពេល (នាទី)
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle">
                ពិន្ទុ
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                លេខកូដសំណួរ
              </th>
              <th rowSpan={2} className="border border-slate-900 px-1 py-2 align-middle break-words">
                លេខរៀង សំណួរ
              </th>
              {hasActions && (
                <th rowSpan={2} className="no-print border border-slate-900 px-1 py-2 align-middle">
                  កែ / លុប
                </th>
              )}
            </tr>
            <tr className="bg-slate-100 font-bold text-center text-[10.5px] xl:text-[11px]">
              <th className="border border-slate-900 px-1.5 py-1.5 align-middle">លទ្ធផលសិក្សា</th>
              <th className="border border-slate-900 px-0.5 py-1.5 align-middle">ស្តង់ដា</th>
              <th className="border border-slate-900 px-0.5 py-1.5 align-middle">កម្មវិធី</th>
            </tr>
          </thead>

          <tbody>
            {pkg.items.map((it) => (
              <tr key={it.id} className={it.isPisa ? 'bg-amber-50/40 hover:bg-amber-50/80' : 'hover:bg-slate-50/80'}>
                <td className="border border-slate-900 px-1.5 py-2 font-medium align-middle break-words">
                  {isEditMode && onQuickUpdateItem ? (
                    <input
                      type="text"
                      value={it.domain}
                      onChange={(e) => onQuickUpdateItem({ ...it, domain: e.target.value })}
                      className="w-full text-[11px] px-1 py-0.5 border border-sky-300 rounded bg-white"
                    />
                  ) : (
                    <div>
                      {it.isPisa && (
                        <span className="inline-block mr-1 px-1 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-400 rounded-xs">
                          PISA
                        </span>
                      )}
                      <span>{it.domain}</span>
                    </div>
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle break-words">
                  {isEditMode && onQuickUpdateItem ? (
                    <input
                      type="text"
                      value={it.chapterLesson}
                      onChange={(e) => onQuickUpdateItem({ ...it, chapterLesson: e.target.value })}
                      className="w-full text-[11px] px-1 py-0.5 border border-sky-300 rounded text-center bg-white"
                    />
                  ) : (
                    it.chapterLesson
                  )}
                </td>
                <td className="border border-slate-900 px-2 py-2 align-middle leading-relaxed break-words">
                  {isEditMode && onQuickUpdateItem ? (
                    <MathEditableField
                      compact
                      value={it.learningOutcome}
                      onChange={(val) => onQuickUpdateItem({ ...it, learningOutcome: val })}
                    />
                  ) : (
                    <MathText text={it.learningOutcome} />
                  )}
                </td>
                <td className="border border-slate-900 px-0.5 py-2 text-center align-middle font-bold text-sky-800">
                  {onQuickUpdateItem ? (
                    <button
                      type="button"
                      onClick={() => onQuickUpdateItem({ ...it, curriculumAlignment: 'standard' })}
                      className="w-full h-full cursor-pointer hover:bg-sky-50 rounded py-0.5"
                      title="ជ្រើសរើស ស្តង់ដា"
                    >
                      {it.curriculumAlignment === 'standard' ? '✓' : <span className="no-print text-slate-300">·</span>}
                    </button>
                  ) : it.curriculumAlignment === 'standard' ? (
                    '✓'
                  ) : (
                    ''
                  )}
                </td>
                <td className="border border-slate-900 px-0.5 py-2 text-center align-middle font-bold text-sky-800">
                  {onQuickUpdateItem ? (
                    <button
                      type="button"
                      onClick={() => onQuickUpdateItem({ ...it, curriculumAlignment: 'program' })}
                      className="w-full h-full cursor-pointer hover:bg-sky-50 rounded py-0.5"
                      title="ជ្រើសរើស កម្មវិធី"
                    >
                      {it.curriculumAlignment === 'program' ? '✓' : <span className="no-print text-slate-300">·</span>}
                    </button>
                  ) : it.curriculumAlignment === 'program' ? (
                    '✓'
                  ) : (
                    ''
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle">
                  {it.format === 'mcq' ? 'ពហុ.' : 'សរសេរ'}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle">
                  {isEditMode && onQuickUpdateItem ? (
                    <select
                      value={it.cognitiveLevel}
                      onChange={(e) =>
                        onQuickUpdateItem({ ...it, cognitiveLevel: e.target.value as CognitiveLevel })
                      }
                      className="w-full text-[10.5px] border border-sky-300 rounded px-0.5 py-0.5 bg-white"
                    >
                      {COGNITIVE_LEVELS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    it.cognitiveLevel
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle">
                  {isEditMode && onQuickUpdateItem ? (
                    <select
                      value={it.difficulty}
                      onChange={(e) =>
                        onQuickUpdateItem({ ...it, difficulty: e.target.value as DifficultyKhmer })
                      }
                      className="w-full text-[10.5px] border border-sky-300 rounded px-0.5 py-0.5 bg-white"
                    >
                      {DIFFICULTY_LEVELS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  ) : (
                    it.difficulty
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle tabular-nums">
                  {isEditMode && onQuickUpdateItem ? (
                    <input
                      type="number"
                      min={1}
                      value={it.durationMinutes}
                      onChange={(e) =>
                        onQuickUpdateItem({ ...it, durationMinutes: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full text-[11px] border border-sky-300 rounded px-0.5 py-0.5 text-center bg-white"
                    />
                  ) : (
                    toKhmerDigits(it.durationMinutes)
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle font-bold tabular-nums">
                  {isEditMode && onQuickUpdateItem ? (
                    <input
                      type="number"
                      min={1}
                      value={it.points}
                      onChange={(e) =>
                        onQuickUpdateItem({ ...it, points: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full text-[11px] border border-sky-300 rounded px-0.5 py-0.5 text-center font-bold bg-white"
                    />
                  ) : (
                    toKhmerDigits(it.points)
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle font-mono text-[10px] xl:text-[10.5px] break-all">
                  {isEditMode && onQuickUpdateItem ? (
                    <input
                      type="text"
                      value={it.code}
                      onChange={(e) => onQuickUpdateItem({ ...it, code: e.target.value })}
                      className="w-full text-[10px] border border-sky-300 rounded px-0.5 py-0.5 text-center font-mono bg-white"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJumpTo?.('cards', it.id)}
                      className="hover:text-sky-700 hover:underline cursor-pointer"
                      title="ចុចដើម្បីមើលប័ណ្ណសំណួរនេះ"
                    >
                      {it.code}
                    </button>
                  )}
                </td>
                <td className="border border-slate-900 px-1 py-2 text-center align-middle font-bold">
                  {it.orderLabel}
                </td>
                {hasActions && (
                  <td className="no-print border border-slate-900 px-0.5 py-1.5 text-center align-middle">
                    <div className="inline-flex items-center justify-center gap-0.5">
                      {onEditItem && (
                        <button
                          type="button"
                          onClick={() => onEditItem(it, 'blueprint')}
                          className="p-1 text-sky-700 hover:bg-sky-50 rounded cursor-pointer"
                          title="កែលម្អិតជួរនេះ"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteItem && (
                        <button
                          type="button"
                          onClick={() => onDeleteItem(it.id)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          title="លុបជួរនេះ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}

            {/* Totals Row */}
            <tr className="bg-slate-100 font-bold">
              <td colSpan={8} className="border border-slate-900 px-3 py-2 text-right">
                សរុបរួម
              </td>
              <td className="border border-slate-900 px-1 py-2 text-center tabular-nums">
                {toKhmerDigits(totalMinutes)} នាទី
              </td>
              <td className="border border-slate-900 px-1 py-2 text-center text-sky-900 tabular-nums">
                {toKhmerDigits(totalPoints)} ពិន្ទុ
              </td>
              <td colSpan={2} className="border border-slate-900 px-1 py-2 text-center">
                {toKhmerDigits(pkg.items.length)} សំណួរ
              </td>
              {hasActions && <td className="no-print border border-slate-900" />}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Distribution Summary Bar */}
      <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/70">
          <div className="font-bold text-slate-900 mb-1.5">សមាមាត្រកម្រិតលំបាក (តាមពិន្ទុ)</div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-700 tabular-nums">
            <span>
              ងាយ ៖ <strong>{toKhmerDigits(difficultyCounts['ងាយ'])} ពិន្ទុ</strong> (
              {totalPoints ? Math.round((difficultyCounts['ងាយ'] / totalPoints) * 100) : 0}%)
            </span>
            <span>
              មធ្យម ៖ <strong>{toKhmerDigits(difficultyCounts['មធ្យម'])} ពិន្ទុ</strong> (
              {totalPoints ? Math.round((difficultyCounts['មធ្យម'] / totalPoints) * 100) : 0}%)
            </span>
            <span>
              លំបាក ៖ <strong>{toKhmerDigits(difficultyCounts['លំបាក'])} ពិន្ទុ</strong> (
              {totalPoints ? Math.round((difficultyCounts['លំបាក'] / totalPoints) * 100) : 0}%)
            </span>
          </div>
        </div>
        <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/70">
          <div className="font-bold text-slate-900 mb-1.5">សមាមាត្រទម្រង់សំណួរ</div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-700 tabular-nums">
            <span>
              ពហុជ្រើសរើស ៖ <strong>{toKhmerDigits(mcqPoints)} ពិន្ទុ</strong>
            </span>
            <span>
              សរសេរ ៖ <strong>{toKhmerDigits(essayPoints)} ពិន្ទុ</strong>
            </span>
            {pisaItems.length > 0 && (
              <span className="text-amber-800">
                តេស្ត PISA ៖ <strong>{toKhmerDigits(pisaItems.length)} សំណួរ · {toKhmerDigits(pisaPoints)} ពិន្ទុ</strong> (
                {totalPoints ? Math.round((pisaPoints / totalPoints) * 100) : 0}%)
              </span>
            )}
            <span
              className={
                totalPoints === m.totalScore && totalMinutes === m.durationMinutes
                  ? 'text-emerald-700 font-semibold'
                  : 'text-amber-700 font-semibold'
              }
            >
              {totalPoints === m.totalScore && totalMinutes === m.durationMinutes
                ? '✓ តុល្យភាពពិន្ទុ និងរយៈពេលត្រឹមត្រូវ ១០០%'
                : `▲ សរុប ${toKhmerDigits(totalPoints)}/${toKhmerDigits(m.totalScore)} ពិន្ទុ`}
            </span>
          </div>
        </div>
      </div>

      {/* Official Cambodian Landscape Signature Footer */}
      <div className="mt-6 pt-3 grid grid-cols-2 gap-8 text-center text-xs">
        <div className="space-y-1">
          <div className="font-bold text-slate-900">បានឃើញ និងឯកភាព</div>
          <div className="font-semibold text-slate-800">នាយកសាលា / ប្រធានក្រុមបច្ចេកទេស</div>
          <div className="h-12" />
        </div>
        <div className="space-y-1">
          <div className="text-slate-700">{m.lunarDate}</div>
          <div className="text-slate-700">{m.solarDate}</div>
          <div className="font-bold text-slate-900 pt-0.5">អ្នករៀបចំតារាងគម្រោងលម្អិត</div>
          <div className="h-10" />
          <div className="font-bold text-[13px] text-slate-950">{m.authorName}</div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. OFFICIAL MOEYS QUESTION CARDS (ប័ណ្ណសំណួរ — A4 Portrait, 1 Card / Page)
// =========================================================================
export function QuestionCardsSheet({
  pkg,
  filterFormat,
  selectedCardId,
  isEditMode = false,
  onEditItem,
  onDeleteItem,
  onQuickUpdateItem,
  onJumpTo,
}: CommonSheetProps & {
  filterFormat: 'all' | 'mcq' | 'essay' | 'pisa';
  selectedCardId: string | 'all';
}) {
  const m = pkg.metadata;
  const allUnits = expandItemsForQuestionCards(pkg.items);
  const visibleUnits = allUnits.filter((unit) => {
    const it = unit.cardItem;
    if (filterFormat === 'pisa' && !it.isPisa) return false;
    if ((filterFormat === 'mcq' || filterFormat === 'essay') && it.format !== filterFormat) return false;
    if (selectedCardId !== 'all' && unit.cardId !== selectedCardId && unit.sourceItem.id !== selectedCardId) {
      return false;
    }
    return true;
  });

  if (visibleUnits.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500 max-w-[210mm] mx-auto">
        មិនមានប័ណ្ណសំណួរត្រូវនឹងតម្រងដែលបានជ្រើសរើសទេ ។
      </div>
    );
  }

  const choiceLabels: ('ក' | 'ខ' | 'គ' | 'ឃ')[] = ['ក', 'ខ', 'គ', 'ឃ'];

  return (
    <div className="space-y-8 w-full max-w-[210mm] mx-auto">
      {visibleUnits.map((unit, cardIdx) => {
        const item = unit.cardItem;
        const sourceItem = unit.sourceItem;
        const isMcq = item.format === 'mcq';
        const card = buildMoeysQuestionCardModel(item, pkg);
        const cardGraph = resolveExamItemGraphSpec(item);
        const promptLines = (item.prompt || '').split('\n').filter((ln) => ln.trim().length > 0);
        const anchorId =
          unit.cardId === sourceItem.id || unit.cardId.endsWith('_0')
            ? `card-item-${sourceItem.id}`
            : `card-item-${unit.cardId}`;

        return (
          <div
            key={unit.cardId}
            id={anchorId}
            className="lesson-sheet a4-portrait-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[210mm] min-h-[297mm] mx-auto px-5 py-6 sm:px-[14mm] sm:py-[13mm] font-khmer break-after-page flex flex-col"
          >
            {/* Screen-only Top Bar with A4 Portrait Label & Direct Card Edit Actions */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
              <span>
                A4 បញ្ឈរ (210 × 297 mm) • ប័ណ្ណសំណួរទី {toKhmerDigits(cardIdx + 1)} /{' '}
                {toKhmerDigits(visibleUnits.length)} • {item.orderLabel}
              </span>
              <div className="flex items-center gap-1.5">
                {onJumpTo && (
                  <>
                    <button
                      type="button"
                      onClick={() => onJumpTo('paper', sourceItem.id)}
                      className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold bg-slate-50 border border-slate-200 hover:border-sky-400 text-slate-700 hover:text-sky-700 rounded cursor-pointer"
                    >
                      <span>វិញ្ញាសា</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpTo('answer', sourceItem.id)}
                      className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold bg-slate-50 border border-slate-200 hover:border-sky-400 text-slate-700 hover:text-sky-700 rounded cursor-pointer"
                    >
                      <span>ចម្លើយ</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </>
                )}
                {onEditItem && (
                  <button
                    type="button"
                    onClick={() => onEditItem(sourceItem, 'card')}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10.5px] font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>កែប័ណ្ណសំណួរនេះ</span>
                  </button>
                )}
                {onDeleteItem && isEditMode && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(sourceItem.id)}
                    className="p-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded cursor-pointer"
                    title="លុបប័ណ្ណសំណួរនេះ"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Official MoEYS 3-Column Question Card Table (Rows 1–9 + Prompt + Analysis/Rubric + Author Footer) */}
            <table className="w-full border-collapse border border-slate-900 text-[12.5px] leading-snug text-slate-950">
              <colgroup>
                <col className="w-[26%]" />
                <col className="w-[42%]" />
                <col className="w-[32%]" />
              </colgroup>
              <tbody>
                {/* Row 1: លេខកូដលំហាត់ | {code} | ប្រភព */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">លេខកូដលំហាត់</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-mono italic text-[12px]">
                    {item.code}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-1.5 text-center font-bold">ប្រភព</td>
                </tr>

                {/* Row 2: មុខវិជ្ជា | {subject} | [rowSpan=3 Source Checkboxes] */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">មុខវិជ្ជា</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">{m.subject}</td>
                  <td rowSpan={3} className="border border-slate-900 px-2.5 py-1.5 align-middle">
                    <div className="space-y-1">
                      {(['សៀវភៅសិក្សាគោល', 'សៀវភៅគ្រូ', 'អ្នកនិពន្ធ'] as QuestionSource[]).map((src) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => onQuickUpdateItem?.({ ...sourceItem, source: src })}
                          className="flex items-center gap-2 leading-snug w-full text-left hover:text-sky-800 cursor-pointer"
                        >
                          {sourceItem.source === src ? (
                            <CheckSquare className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                          )}
                          <span>{src}</span>
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>

                {/* Row 3: ថ្នាក់ទី | {gradeDisplay} */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">ថ្នាក់ទី</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">{card.gradeDisplay}</td>
                </tr>

                {/* Row 4: សមត្ថភាព/មុខវិជ្ជារង/ខ្លឹមសាររង | {domain} */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium leading-tight">
                    សមត្ថភាព/មុខវិជ្ជារង/ខ្លឹមសាររង
                  </td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">{item.domain}</td>
                </tr>

                {/* Row 5: លទ្ធផលសិក្សា | {learningOutcome} | Standard & Program Checkboxes */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">លទ្ធផលសិក្សា</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">
                    <MathText text={item.learningOutcome} />
                  </td>
                  <td className="border border-slate-900 px-2.5 py-1.5 align-middle">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => onQuickUpdateItem?.({ ...sourceItem, curriculumAlignment: 'standard' })}
                        className="flex items-center gap-2 w-full text-left hover:text-sky-800 cursor-pointer"
                      >
                        {sourceItem.curriculumAlignment === 'standard' ? (
                          <CheckSquare className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                        )}
                        <span>ស្តង់ដាកម្មវិធីសិក្សា</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickUpdateItem?.({ ...sourceItem, curriculumAlignment: 'program' })}
                        className="flex items-center gap-2 w-full text-left hover:text-sky-800 cursor-pointer"
                      >
                        {sourceItem.curriculumAlignment === 'program' ? (
                          <CheckSquare className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                        )}
                        <span>កម្មវិធីសិក្សា</span>
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Row 6: កម្រិតពុទ្ធិ | {cognitiveLevel} | កម្រិតលំបាក */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">កម្រិតពុទ្ធិ</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">{item.cognitiveLevel}</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 text-center font-bold">កម្រិតលំបាក</td>
                </tr>

                {/* Row 7: ទម្រង់សំណួរ | {questionTypeLabel} | [rowSpan=3 Difficulty Checkboxes] */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">ទម្រង់សំណួរ</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">{card.questionTypeLabel}</td>
                  <td rowSpan={3} className="border border-slate-900 px-2.5 py-1.5 align-middle">
                    <div className="space-y-1">
                      {DIFFICULTY_LEVELS.map((diff) => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => onQuickUpdateItem?.({ ...sourceItem, difficulty: diff as DifficultyKhmer })}
                          className="flex items-center gap-2 w-full text-left hover:text-sky-800 cursor-pointer"
                        >
                          {sourceItem.difficulty === diff ? (
                            <CheckSquare className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                          )}
                          <span>{diff}</span>
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>

                {/* Row 8: រយៈពេល | {durationMinutes} នាទី */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">រយៈពេល</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">
                    {toKhmerDigits(item.durationMinutes)} នាទី
                  </td>
                </tr>

                {/* Row 9: ពិន្ទុ | {points} ពិន្ទុ */}
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-medium">ពិន្ទុ</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 italic">
                    {toKhmerDigits(item.points)} ពិន្ទុ
                  </td>
                </tr>

                {/* Optional Row 9b: PISA Specification Row (when item is a PISA test) */}
                {item.isPisa && (
                  <tr className="bg-amber-50/60">
                    <td className="border border-slate-900 px-2.5 py-1.5">
                      <span className="font-bold text-amber-950">បរិបទ PISA ៖ </span>
                      {item.pisaContext || 'សង្គម (Societal)'}
                    </td>
                    <td className="border border-slate-900 px-2.5 py-1.5">
                      <span className="font-bold text-amber-950">សមត្ថភាព PISA ៖ </span>
                      {item.pisaCompetency || 'បង្កើតទម្រង់ អនុវត្ត និងបកស្រាយលទ្ធផល'}
                    </td>
                    <td className="border border-slate-900 px-2.5 py-1.5">
                      <span className="font-bold text-amber-950">កម្រិត PISA ៖ </span>
                      {item.pisaLevel || 'កម្រិត ៣ (មធ្យម)'}
                    </td>
                  </tr>
                )}

                {/* Row 10: ប្រធាន៖ */}
                <tr>
                  <td colSpan={3} className="border border-slate-900 px-4 py-3.5 text-[13px] leading-relaxed space-y-2">
                    {item.contextPassage && (
                      <div className="italic text-slate-800">
                        <span className="font-bold not-italic text-slate-950">អត្ថបទ ៖ </span>
                        <MathText text={item.contextPassage} />
                      </div>
                    )}

                    <div className="space-y-1">
                      {promptLines.length <= 1 ? (
                        <div>
                          <span className="font-bold text-slate-950 mr-1.5">ប្រធាន៖</span>
                          <MathText text={item.prompt} />
                        </div>
                      ) : (
                        <>
                          <div>
                            <span className="font-bold text-slate-950 mr-1.5">ប្រធាន៖</span>
                            <MathText text={promptLines[0]} />
                          </div>
                          {promptLines.slice(1).map((ln, idx) => (
                            <div key={idx} className="pl-4">
                              <MathText text={ln} />
                            </div>
                          ))}
                        </>
                      )}
                    </div>

                    {isMcq && card.mcqOptions.length > 0 && (
                      <div className="space-y-1.5 pl-10 pt-1">
                        {card.mcqOptions.map((opt) => (
                          <div key={opt.label} className="flex items-start gap-2.5">
                            <Square className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-1" />
                            <div>
                              <span className="mr-1.5">{opt.label}.</span>
                              <MathText text={opt.text} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isMcq && item.subItems && item.subItems.length > 0 && (
                      <div className="space-y-1 pl-3 pt-0.5">
                        {item.subItems.map((sub, si) => (
                          <div key={si} className="leading-relaxed">
                            <span className="mr-1.5">{sub.subLabel}</span>
                            <MathText text={sub.prompt} />
                          </div>
                        ))}
                      </div>
                    )}

                    {!isMcq && cardGraph && (
                      <div className="pt-2 flex justify-center">
                        <ExamGraphSvg spec={cardGraph} />
                      </div>
                    )}
                  </td>
                </tr>

                {/* Row 11: MCQ Answer + ការវិភាគជម្រើសចម្លើយ OR Essay អត្រាកំណែ */}
                <tr>
                  <td colSpan={3} className="border border-slate-900 px-4 py-3.5 text-[12.5px] leading-relaxed">
                    {isMcq ? (
                      <div className="space-y-3">
                        {card.correctOption && (
                          <div className="flex items-start gap-2">
                            <span className="font-bold text-slate-950 shrink-0">ចម្លើយត្រឹមត្រូវ៖</span>
                            <div className="inline-flex items-start gap-2">
                              <CheckSquare className="w-3.5 h-3.5 text-slate-950 shrink-0 mt-1" />
                              <div>
                                <span className="mr-1">{card.correctOption.label}.</span>
                                <MathText text={card.correctOption.text} />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="text-center font-bold text-[13px] text-slate-950 pt-1">
                          ការវិភាគជម្រើសចម្លើយ
                        </div>

                        <div className="space-y-2 pl-6 pb-2">
                          {card.mcqAnalysisEntries.map((entry) => (
                            <div key={entry.label} className="flex items-start gap-2.5">
                              <Square className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-1" />
                              <div>
                                <span className="mr-1.5">{entry.label}.</span>
                                <MathText text={entry.analysisText} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Section A: Official MoEYS អត្រាកំណែ */}
                        <div className="space-y-2">
                          <div className="text-center font-bold text-[14px] text-slate-950">អត្រាកំណែ</div>

                          <div>
                            <span>គោលបំណងនៃសំណួរ ៖ </span>
                            <MathText text={card.purposeText} />
                          </div>

                          <div className="font-bold">ការដាក់ពិន្ទុ ៖ {card.scoreScaleDisplay}</div>

                          <div className="space-y-3 pt-1">
                            {card.essayTiers.map((tier, tIdx) => (
                              <div key={`${tier.scoreValue}-${tIdx}`} className="space-y-1">
                                <div className="font-bold text-slate-950">{tier.scoreLabel}</div>

                                {tier.layout === 'two-column' && tier.columns ? (
                                  <div className="space-y-2">
                                    <div className="grid grid-cols-1 md:grid-cols-2 border-collapse">
                                      <div className="md:border-r md:border-slate-900 md:pr-4 space-y-1">
                                        <div className="font-semibold text-slate-950">{tier.columns[0].heading}</div>
                                        {tier.columns[0].lines.map((ln, li) => (
                                          <div key={li} className="text-[12.5px]">
                                            <MathText text={ln} />
                                          </div>
                                        ))}
                                      </div>
                                      <div className="pt-2 md:pt-0 md:pl-4 space-y-1">
                                        <div className="font-semibold text-slate-950">{tier.columns[1].heading}</div>
                                        {tier.columns[1].lines.map((ln, li) => (
                                          <div key={li} className="text-[12.5px]">
                                            <MathText text={ln} />
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    {tier.extraSections &&
                                      tier.extraSections.map((extra, ei) => (
                                        <div key={ei} className="pt-1 border-t border-slate-200 space-y-0.5">
                                          <div className="font-semibold text-slate-950">{extra.heading}</div>
                                          {extra.lines.map((ln, li) => (
                                            <div key={li} className="text-[12.5px]">
                                              <MathText text={ln} />
                                            </div>
                                          ))}
                                        </div>
                                      ))}
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    {(tier.lines || []).map((ln, li) => (
                                      <div key={li} className="text-[12.5px]">
                                        <MathText text={ln} />
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {tier.showGraphOnFull && item.variationTable && (
                                  <div className="pt-1.5">
                                    <VariationTableBox data={item.variationTable} />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Section B: 4 Distinct Choices (1 Correct + 3 Approximate / Student Mistakes) */}
                        <div className="border-t border-slate-900 pt-3 mt-3 space-y-2">
                          <div className="text-center font-bold text-[13px] text-slate-950">
                            ចម្លើយ ៤ ជម្រើស (១ ចម្លើយត្រឹមត្រូវ និង ៣ ចម្លើយប្រហែល/គិតច្រឡំ)
                          </div>

                          <div className="space-y-2">
                            {card.fourSolutionPaths.map((sol, sIdx) => {
                              const optLabel = choiceLabels[sIdx] || `${sIdx + 1}`;
                              return (
                                <div
                                  key={sol.index}
                                  className={`p-2.5 rounded border ${
                                    sol.isCorrect
                                      ? 'border-emerald-700/60 bg-emerald-50/40'
                                      : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2 font-bold mb-1">
                                    <div className="flex items-start gap-1.5">
                                      {sol.isCorrect ? (
                                        <CheckSquare className="w-3.5 h-3.5 text-emerald-800 shrink-0 mt-0.5" />
                                      ) : (
                                        <Square className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-0.5" />
                                      )}
                                      <span className={sol.isCorrect ? 'text-emerald-950' : 'text-slate-900'}>
                                        ជម្រើស {optLabel}.{' '}
                                        {sol.isCorrect ? '(ចម្លើយត្រឹមត្រូវ)' : '(ចម្លើយប្រហែល / គិតច្រឡំ)'}
                                      </span>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded text-xs font-bold border ${
                                        sol.isCorrect
                                          ? 'bg-emerald-100 text-emerald-950 border-emerald-300'
                                          : 'bg-slate-50 text-slate-900 border-slate-300'
                                      }`}
                                    >
                                      <MathText text={sol.answer} />
                                    </span>
                                  </div>

                                  <div className="pl-5 space-y-0.5 text-[12px]">
                                    {sol.steps.map((st, lineIdx) => (
                                      <div key={lineIdx} className="flex items-start gap-1.5">
                                        <span className="text-slate-400 select-none">•</span>
                                        <div className="flex-1">
                                          <MathText text={st} />
                                        </div>
                                      </div>
                                    ))}
                                    <div className="pt-0.5 text-[11.5px] italic text-slate-700">
                                      <span className="font-semibold not-italic">
                                        {sol.isCorrect ? 'សន្និដ្ឋាន ៖ ' : 'មូលហេតុដែលសិស្សច្រឡំ ៖ '}
                                      </span>
                                      <MathText text={sol.explanation} />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>

                {/* Row 12: Footer Author & Phone */}
                <tr>
                  <td colSpan={2} className="border border-slate-900 px-2.5 py-2">
                    ឈ្មោះអ្នកនិពន្ធ ៖ {m.authorName}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2">
                    លេខទូរស័ព្ទ ៖ {m.authorPhone}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

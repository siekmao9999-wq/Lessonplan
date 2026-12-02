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
import { resolveFourSolutionPaths, resolveMcqOptions } from '@/lib/exam-mcq-helper';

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
  const groups = groupItemsBySection(pkg.items);

  return (
    <div className="lesson-sheet a4-portrait-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[210mm] min-h-[297mm] mx-auto px-5 py-6 sm:px-[15mm] sm:py-[14mm] font-khmer flex flex-col">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
        <span>ទំហំក្រដាស ៖ A4 បញ្ឈរ (210 × 297 mm) • វិញ្ញាសាប្រឡង</span>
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

      {/* Official MoEYS Top Candidate & Secret Code Header Box */}
      <div className="grid grid-cols-1 md:grid-cols-12 border border-slate-900">
        <div className="md:col-span-9 p-4 border-b md:border-b-0 md:border-r border-slate-900 space-y-2">
          <div className="text-center space-y-0.5 pb-1 border-b border-slate-300">
            <h2 className="font-moul text-sm sm:text-base text-slate-950">{m.schoolName}</h2>
            <p className="text-xs sm:text-sm font-bold text-slate-900">
              {m.examTitle} • ឆ្នាំសិក្សា {m.academicYear}
            </p>
            <p className="text-xs text-slate-700">
              សម័យប្រឡង ៖ {m.examSessionDate} • {m.grade}
              {m.track !== 'ទូទៅ' ? ` (${m.track})` : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div>លេខបន្ទប់ ៖ ................................</div>
            <div>លេខតុ ៖ ....................................</div>
          </div>
          <div className="text-xs">
            នាមត្រកូល និងនាមខ្លួន ៖ ..............................................................................................
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>ថ្ងៃខែឆ្នាំកំណើត ៖ ....................................</div>
            <div>ហត្ថលេខាបេក្ខជន ៖ ...............................</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div>ហត្ថលេខាអនុរក្ស ១ ៖ ...........................</div>
            <div>ហត្ថលេខាអនុរក្ស ២ ៖ ...........................</div>
          </div>
        </div>

        {/* Right 3 cols: Secret Code Box */}
        <div className="md:col-span-3 p-4 bg-slate-50/70 flex flex-col justify-between text-center">
          <div className="space-y-2 pb-3 border-b border-dashed border-slate-400">
            <div className="text-xs font-bold text-slate-900">អក្សរសម្ងាត់</div>
            <div className="h-7 border border-slate-400 bg-white rounded-xs" />
          </div>
          <div className="space-y-2 pt-3">
            <div className="text-xs font-bold text-slate-900">លេខសម្ងាត់</div>
            <div className="h-7 border border-slate-400 bg-white rounded-xs" />
          </div>
        </div>
      </div>

      {/* Candidate Official Warning */}
      {pkg.instructions.length > 0 && (
        <div className="mt-2.5 text-[11.5px] italic text-slate-700 leading-relaxed">
          <span className="font-bold not-italic text-slate-900">សម្គាល់ ៖ </span>
          {pkg.instructions.join(' ')}
        </div>
      )}

      {/* Scissor Cut Line */}
      <div className="my-4 flex items-center gap-2 text-slate-500">
        <Scissors className="w-4 h-4 shrink-0" />
        <div className="flex-1 border-t border-dashed border-slate-500" />
      </div>

      {/* Score Circle + Subject / Duration / Total Score Banner */}
      <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b-2 border-slate-900 mb-5">
        <div className="w-24 h-24 rounded-full border-2 border-slate-900 flex flex-col items-center justify-center shrink-0 bg-slate-50/60">
          <span className="text-[11px] font-bold text-slate-700">ពិន្ទុ</span>
          <div className="w-14 border-b border-slate-800 my-1" />
          <span className="text-sm font-bold text-slate-950 tabular-nums">
            {toKhmerDigits(m.totalScore)}
          </span>
        </div>

        <div className="flex-1 text-center space-y-1">
          <h1 className="font-moul text-base sm:text-lg text-slate-950">
            វិញ្ញាសា ៖ {m.subject}
          </h1>
          <p className="text-xs sm:text-sm font-bold text-slate-900">
            {m.grade}
            {m.track !== 'ទូទៅ' ? ` — ${m.track}` : ''} • រយៈពេល ៖ {toKhmerDigits(m.durationMinutes)} នាទី •
            ពិន្ទុសរុប ៖ {toKhmerDigits(m.totalScore)} ពិន្ទុ
            {pkg.items.some((i) => i.isPisa) && (
              <> • ភ្ជាប់តេស្ត PISA ({toKhmerDigits(pkg.items.filter((i) => i.isPisa).length)} សំណួរ)</>
            )}
          </p>
        </div>
      </div>

      {/* Exam Questions */}
      <div className="space-y-5 text-[13.5px] leading-relaxed">
        {groups.map((grp, gIdx) => {
          const showGroupHeader = grp.items.length > 1 || grp.section.includes('ផ្នែក');
          const grpPoints = grp.items.reduce((sum, x) => sum + x.points, 0);

          return (
            <div key={gIdx} className="space-y-3">
              {showGroupHeader && (
                <div className="font-bold text-sm text-slate-950 border-b border-slate-300 pb-1 flex items-center justify-between">
                  <span>{grp.section}</span>
                  <span className="text-xs font-semibold text-slate-700">
                    ({toKhmerDigits(grpPoints)} ពិន្ទុ)
                  </span>
                </div>
              )}

              {grp.items.map((item) => (
                <div
                  key={item.id}
                  id={`paper-item-${item.id}`}
                  className={`group relative rounded-lg p-2 -mx-2 transition-colors ${
                    isEditMode
                      ? 'bg-sky-50/40 ring-1 ring-sky-200'
                      : 'hover:bg-slate-50/90'
                  }`}
                >
                  {/* Synchronized Edit & Jump Controls (screen only) */}
                  {(onEditItem || onDeleteItem || onJumpTo) && (
                    <div
                      className={`no-print ${
                        isEditMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      } transition-opacity flex flex-wrap items-center justify-end gap-1 mb-1.5`}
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
                  )}

                  {item.contextPassage && (
                    <div
                      className={`mb-2 text-xs px-3 py-2 rounded border ${
                        item.isPisa
                          ? 'bg-amber-50/70 border-amber-300 text-slate-800'
                          : 'italic text-slate-700 bg-slate-50 border-slate-200'
                      }`}
                    >
                      <span className="font-bold not-italic text-slate-950">
                        {item.isPisa
                          ? `បរិបទតេស្ត PISA${item.pisaContext ? ` (${item.pisaContext})` : ''} ៖ `
                          : 'អត្ថបទ ៖ '}
                      </span>
                      <MathText text={item.contextPassage} />
                    </div>
                  )}

                  <div className="flex items-start gap-2">
                    <span className="font-bold text-slate-950 shrink-0">{item.orderLabel}</span>
                    <div className="flex-1 space-y-2">
                      <div>
                        {item.isPisa && (
                          <span className="inline-block mr-1.5 px-1.5 py-0.5 text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-400 rounded-xs align-middle">
                            តេស្ត PISA
                          </span>
                        )}
                        <span className="font-semibold text-slate-800 mr-1.5">
                          ({toKhmerDigits(item.points)} ពិន្ទុ)
                        </span>
                        <MathText text={item.prompt} />
                      </div>

                      {item.format === 'mcq' && (() => {
                        const resolvedOpts = resolveMcqOptions(item);
                        return resolvedOpts.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pl-4 pt-1">
                            {resolvedOpts.map((opt) => (
                              <div key={opt.label} className="flex items-start gap-2 text-[13px]">
                                <Square className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-1" />
                                <div>
                                  <span className="font-bold mr-1">{opt.label}.</span>
                                  <MathText text={opt.text} />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null;
                      })()}

                      {item.subItems && item.subItems.length > 0 && (
                        <div className="space-y-1.5 pl-4 pt-0.5">
                          {item.subItems.map((sub, si) => (
                            <div key={si} className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2">
                                <span className="font-bold text-slate-900 shrink-0">{sub.subLabel}</span>
                                <MathText text={sub.prompt} />
                              </div>
                              <span className="text-xs text-slate-600 shrink-0 whitespace-nowrap">
                                ({toKhmerDigits(sub.points)} ពិន្ទុ)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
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
}: CommonSheetProps) {
  const m = pkg.metadata;

  return (
    <div className="lesson-sheet a4-portrait-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[210mm] min-h-[297mm] mx-auto px-5 py-6 sm:px-[15mm] sm:py-[14mm] font-khmer flex flex-col">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
        <span>ទំហំក្រដាស ៖ A4 បញ្ឈរ (210 × 297 mm) • អត្រាកំណែ និងចម្លើយលម្អិត</span>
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
  const visibleItems = pkg.items.filter((it) => {
    if (filterFormat === 'pisa' && !it.isPisa) return false;
    if ((filterFormat === 'mcq' || filterFormat === 'essay') && it.format !== filterFormat) return false;
    if (selectedCardId !== 'all' && it.id !== selectedCardId) return false;
    return true;
  });

  if (visibleItems.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500 max-w-[210mm] mx-auto">
        មិនមានប័ណ្ណសំណួរត្រូវនឹងតម្រងដែលបានជ្រើសរើសទេ ។
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full max-w-[210mm] mx-auto">
      {visibleItems.map((item, cardIdx) => {
        const isMcq = item.format === 'mcq';
        const existingMcqOptions = isMcq ? resolveMcqOptions(item) : [];
        const fourSolutions = resolveFourSolutionPaths(item);
        const mistakeSolutions = fourSolutions.filter((s) => !s.isCorrect);
        const scoreScale = item.rubricTiers
          .map((t) => toKhmerDigits(t.scoreValue))
          .reverse()
          .join(', ');

        return (
          <div
            key={item.id}
            id={`card-item-${item.id}`}
            className="lesson-sheet a4-portrait-sheet bg-white text-slate-950 border border-slate-300 shadow-md rounded-sm w-full max-w-[210mm] min-h-[297mm] mx-auto px-5 py-6 sm:px-[15mm] sm:py-[14mm] font-khmer break-after-page flex flex-col"
          >
            {/* Screen-only Top Bar with A4 Portrait Label & Direct Card Edit Actions */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pb-2 mb-3 border-b border-slate-200">
              <span>
                A4 បញ្ឈរ (210 × 297 mm) • ប័ណ្ណសំណួរទី {toKhmerDigits(cardIdx + 1)} /{' '}
                {toKhmerDigits(visibleItems.length)}
              </span>
              <div className="flex items-center gap-1.5">
                {onJumpTo && (
                  <>
                    <button
                      type="button"
                      onClick={() => onJumpTo('paper', item.id)}
                      className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold bg-slate-50 border border-slate-200 hover:border-sky-400 text-slate-700 hover:text-sky-700 rounded cursor-pointer"
                    >
                      <span>វិញ្ញាសា</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpTo('answer', item.id)}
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
                    onClick={() => onEditItem(item, 'card')}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10.5px] font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>កែប័ណ្ណសំណួរនេះ</span>
                  </button>
                )}
                {onDeleteItem && isEditMode && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="p-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded cursor-pointer"
                    title="លុបប័ណ្ណសំណួរនេះ"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Card Title */}
            <div className="text-center mb-4">
              <h3 className="font-moul text-sm sm:text-base text-slate-950">
                ប័ណ្ណសំណួរ{isMcq ? 'ពហុជ្រើសរើស' : 'សរសេរ'}
                {item.isPisa ? ' (តេស្ត PISA)' : ''}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {m.schoolName} • {m.examTitle} • លេខរៀង {item.orderLabel}
              </p>
            </div>

            {/* Official MoEYS Card Grid Table */}
            <table className="w-full border-collapse border border-slate-900 text-xs text-slate-950">
              <tbody>
                {/* Row 1 */}
                <tr>
                  <td className="border border-slate-900 p-2.5 w-[34%]">
                    <span className="font-bold">លេខកូដលំហាត់ ៖ </span>
                    <span className="font-mono">{item.code}</span>
                  </td>
                  <td className="border border-slate-900 p-2.5 w-[34%]">
                    <span className="font-bold">មុខវិជ្ជា ៖ </span>
                    {m.subject} ({m.grade})
                  </td>
                  <td rowSpan={2} className="border border-slate-900 p-2.5 w-[32%] bg-slate-50/70 align-top">
                    <div className="font-bold mb-1">ប្រភព ៖</div>
                    {(['សៀវភៅសិក្សាគោល', 'សៀវភៅគ្រូ', 'អ្នកនិពន្ធ'] as QuestionSource[]).map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => onQuickUpdateItem?.({ ...item, source: src })}
                        className="flex items-center gap-1.5 leading-snug w-full text-left hover:text-sky-800 cursor-pointer"
                      >
                        {item.source === src ? (
                          <CheckSquare className="w-3.5 h-3.5 text-sky-800 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span>{src}</span>
                      </button>
                    ))}
                  </td>
                </tr>

                {/* Row 2 */}
                <tr>
                  <td className="border border-slate-900 p-2.5">
                    <span className="font-bold">សមត្ថភាព/ខ្លឹមសាររង ៖ </span>
                    {item.domain}
                  </td>
                  <td className="border border-slate-900 p-2.5">
                    <span className="font-bold">ជំពូក មេរៀន ៖ </span>
                    {item.chapterLesson}
                  </td>
                </tr>

                {/* Row 3 */}
                <tr>
                  <td colSpan={2} className="border border-slate-900 p-2.5">
                    <span className="font-bold">លទ្ធផលសិក្សា ៖ </span>
                    <MathText text={item.learningOutcome} />
                  </td>
                  <td className="border border-slate-900 p-2.5 bg-slate-50/70">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => onQuickUpdateItem?.({ ...item, curriculumAlignment: 'standard' })}
                        className="flex items-center gap-1.5 w-full text-left hover:text-sky-800 cursor-pointer"
                      >
                        {item.curriculumAlignment === 'standard' ? (
                          <CheckSquare className="w-3.5 h-3.5 text-sky-800 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span>ស្តង់ដាកម្មវិធីសិក្សា</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickUpdateItem?.({ ...item, curriculumAlignment: 'program' })}
                        className="flex items-center gap-1.5 w-full text-left hover:text-sky-800 cursor-pointer"
                      >
                        {item.curriculumAlignment === 'program' ? (
                          <CheckSquare className="w-3.5 h-3.5 text-sky-800 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span>កម្មវិធីសិក្សា</span>
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Row 4 */}
                <tr>
                  <td className="border border-slate-900 p-2.5 space-y-0.5">
                    <div>
                      <span className="font-bold">កម្រិតពុទ្ធិ ៖ </span>
                      {item.cognitiveLevel}
                    </div>
                    <div>
                      <span className="font-bold">ទម្រង់សំណួរ ៖ </span>
                      {isMcq ? 'ពហុជ្រើសរើស' : 'សរសេរ'}
                    </div>
                  </td>
                  <td className="border border-slate-900 p-2.5 space-y-0.5">
                    <div>
                      <span className="font-bold">រយៈពេល ៖ </span>
                      {toKhmerDigits(item.durationMinutes)} នាទី
                    </div>
                    <div>
                      <span className="font-bold">ពិន្ទុ ៖ </span>
                      <span className="font-bold text-sky-900">{toKhmerDigits(item.points)} ពិន្ទុ</span>
                    </div>
                  </td>
                  <td className="border border-slate-900 p-2.5 bg-slate-50/70">
                    <div className="font-bold mb-1">កម្រិតលំបាក ៖</div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {DIFFICULTY_LEVELS.map((diff) => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => onQuickUpdateItem?.({ ...item, difficulty: diff })}
                          className="inline-flex items-center gap-1 hover:text-sky-800 cursor-pointer"
                        >
                          {item.difficulty === diff ? (
                            <CheckSquare className="w-3.5 h-3.5 text-sky-800 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span>{diff}</span>
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>

                {/* Optional Row 4b: PISA Specification Row (when item is a PISA test) */}
                {item.isPisa && (
                  <tr className="bg-amber-50/70">
                    <td className="border border-slate-900 p-2">
                      <span className="font-bold text-amber-950">បរិបទតេស្ត PISA ៖ </span>
                      {item.pisaContext || 'សង្គម (Societal)'}
                    </td>
                    <td className="border border-slate-900 p-2">
                      <span className="font-bold text-amber-950">សមត្ថភាព PISA ៖ </span>
                      {item.pisaCompetency || 'បង្កើតទម្រង់ អនុវត្ត និងបកស្រាយលទ្ធផល'}
                    </td>
                    <td className="border border-slate-900 p-2">
                      <span className="font-bold text-amber-950">កម្រិត PISA ៖ </span>
                      {item.pisaLevel || 'កម្រិត ៣ (មធ្យម)'}
                    </td>
                  </tr>
                )}

                {/* Row 5: Prompt Body */}
                <tr>
                  <td colSpan={3} className="border border-slate-900 p-4 text-[13px] leading-relaxed space-y-2.5">
                    {item.contextPassage && (
                      <div className="italic text-slate-700">
                        <span className="font-bold not-italic text-slate-900">អត្ថបទ ៖ </span>
                        <MathText text={item.contextPassage} />
                      </div>
                    )}
                    <div>
                      <span className="font-bold text-slate-950 mr-1.5">ប្រធាន ៖ </span>
                      <MathText text={item.prompt} />
                    </div>

                    {isMcq && existingMcqOptions.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-4 pt-1">
                        {existingMcqOptions.map((opt) => (
                          <div key={opt.label} className="flex items-start gap-2">
                            <Square className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-1" />
                            <div>
                              <span className="font-bold mr-1">{opt.label}.</span>
                              <MathText text={opt.text} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isMcq && item.subItems && item.subItems.length > 0 && (
                      <div className="space-y-1.5 pl-4 pt-1">
                        {item.subItems.map((sub, si) => (
                          <div key={si} className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-bold mr-1.5">{sub.subLabel}</span>
                              <MathText text={sub.prompt} />
                            </div>
                            <span className="text-xs text-slate-600 shrink-0">
                              ({toKhmerDigits(sub.points)} ពិន្ទុ)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>

                {/* Row 6: MCQ Distractor Analysis OR Essay Scoring Rubric */}
                <tr>
                  <td colSpan={3} className="border border-slate-900 p-4 bg-slate-50/50 text-[12.5px] leading-relaxed">
                    {isMcq ? (
                      <div className="space-y-3">
                        <div className="font-bold text-slate-950 underline">
                          ការវិភាគដំណោះស្រាយ និងចម្លើយ (១ របៀបត្រឹមត្រូវ + ៣ របៀបដោះស្រាយច្រឡំរបស់សិស្ស)
                        </div>
                        <div className="space-y-2.5">
                          {fourSolutions.map((sol) => (
                            <div
                              key={sol.index}
                              className={`p-3 rounded border ${
                                sol.isCorrect
                                  ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 font-bold mb-1">
                                <span className={sol.isCorrect ? 'text-emerald-900' : 'text-rose-800'}>
                                  {toKhmerDigits(sol.index)}. {sol.title}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-xs font-bold ${
                                    sol.isCorrect
                                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                                  }`}
                                >
                                  {sol.isCorrect ? 'ចម្លើយត្រឹមត្រូវ ៖ ' : 'ចម្លើយច្រឡំ ៖ '}
                                  <MathText text={sol.answer} />
                                </span>
                              </div>
                              <div className="pl-3 space-y-1 text-[12px]">
                                {sol.steps.map((st, sIdx) => (
                                  <div key={sIdx} className="flex items-start gap-1.5">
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
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="text-center font-bold text-sm text-slate-950 underline">អត្រាកំណែ</div>
                        <div>
                          <span className="font-bold">គោលបំណងនៃសំណួរ ៖ </span>
                          <MathText text={item.questionPurpose} />
                        </div>
                        <div>
                          <span className="font-bold">ការដាក់ពិន្ទុ ៖ </span>
                          <span className="font-semibold text-sky-900">{scoreScale}</span>
                        </div>

                        <div className="space-y-1.5 pl-2">
                          {item.rubricTiers.map((tier, ti) => (
                            <div key={ti} className="flex items-start gap-2">
                              <span className="font-bold text-slate-900 shrink-0 min-w-[120px]">
                                • {tier.label} ៖
                              </span>
                              <div className="flex-1 text-slate-800">
                                <MathText text={tier.criteria} />
                              </div>
                            </div>
                          ))}
                        </div>

                        {item.alternativeSolutionSteps && item.alternativeSolutionSteps.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                            <div className="border border-slate-300 rounded bg-white p-3 space-y-1">
                              <div className="font-bold text-xs text-sky-900 border-b border-slate-200 pb-1">
                                ដំណោះស្រាយ (របៀបទី១)
                              </div>
                              {item.solutionSteps.map((st, idx) => (
                                <div key={idx} className="text-xs">
                                  <MathText text={st} />
                                </div>
                              ))}
                            </div>
                            <div className="border border-slate-300 rounded bg-white p-3 space-y-1">
                              <div className="font-bold text-xs text-sky-900 border-b border-slate-200 pb-1">
                                ដំណោះស្រាយ (របៀបទី២)
                              </div>
                              {item.alternativeSolutionSteps.map((st, idx) => (
                                <div key={idx} className="text-xs">
                                  <MathText text={st} />
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                            <div className="border border-emerald-300 rounded bg-emerald-50/70 p-3 space-y-2 mt-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-emerald-900 border-b border-emerald-200 pb-1">
                                <span>១. របៀបដោះស្រាយត្រឹមត្រូវ (ដំណោះស្រាយគំរូ)</span>
                                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">
                                  ចម្លើយត្រឹមត្រូវ ៖ <MathText text={fourSolutions[0]?.answer || item.finalAnswer} />
                                </span>
                              </div>
                              {item.subItems && item.subItems.length > 0 ? (
                                <div className="space-y-2.5">
                                  {item.subItems.map((sub, si) => {
                                    const subAns = resolveSubItemFinalAnswer(sub, item.finalAnswer);
                                    return (
                                      <div key={si} className="space-y-1">
                                        <div className="text-xs font-bold text-slate-900">
                                          {sub.subLabel} <MathText text={sub.prompt} />
                                        </div>
                                        {sub.solutionSteps.map((st, idx) => (
                                          <div key={idx} className="text-xs pl-3">
                                            <MathText text={st} />
                                          </div>
                                        ))}
                                        {subAns && (
                                          <div className="pl-3 pt-0.5">
                                            <span className="inline-block text-xs font-bold border border-slate-800 bg-white px-2.5 py-0.5 rounded">
                                              <MathText text={subAns} />
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <>
                                  {item.solutionSteps.map((st, idx) => (
                                    <div key={idx} className="text-xs">
                                      <MathText text={st} />
                                    </div>
                                  ))}
                                  {(() => {
                                    const cardGraph = resolveExamItemGraphSpec(item);
                                    return cardGraph ? (
                                      <div className="pt-1">
                                        <ExamGraphSvg spec={cardGraph} />
                                      </div>
                                    ) : null;
                                  })()}
                                </>
                              )}
                            </div>
                          )}

                        {/* 3 Student-Mistake Worked Solutions for Essay Question Card (សរុប ៤ របៀបជាមួយចម្លើយត្រឹមត្រូវ) */}
                        <div className="space-y-2 pt-2">
                          <div className="font-bold text-xs text-rose-900 underline">
                            របៀបដោះស្រាយច្រឡំរបស់សិស្ស (៣ របៀបប្រហែល — សរុប ៤ របៀបទាំងចម្លើយត្រឹមត្រូវ)
                          </div>
                          <div className="space-y-2">
                            {mistakeSolutions.map((sol) => (
                              <div
                                key={sol.index}
                                className="p-2.5 rounded border border-slate-200 bg-white text-slate-900"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs mb-1">
                                  <span className="text-rose-800">
                                    {toKhmerDigits(sol.index)}. {sol.title}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">
                                    ចម្លើយច្រឡំ ៖ <MathText text={sol.answer} />
                                  </span>
                                </div>
                                <div className="pl-3 space-y-1 text-[11.5px]">
                                  {sol.steps.map((st, sIdx) => (
                                    <div key={sIdx} className="flex items-start gap-1.5">
                                      <span className="text-slate-400 select-none">•</span>
                                      <div className="flex-1">
                                        <MathText text={st} />
                                      </div>
                                    </div>
                                  ))}
                                  <div className="pt-0.5 text-[11px] italic text-slate-700">
                                    <span className="font-semibold not-italic">មូលហេតុដែលសិស្សច្រឡំ ៖ </span>
                                    <MathText text={sol.explanation} />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>

                {/* Row 7: Footer Author & Phone */}
                <tr className="bg-slate-100/80 font-semibold">
                  <td colSpan={2} className="border border-slate-900 p-2.5">
                    ឈ្មោះអ្នកនិពន្ធ ៖ {m.authorName}
                  </td>
                  <td className="border border-slate-900 p-2.5">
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

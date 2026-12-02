'use client';

import React, { useState } from 'react';
import {
  Calendar,
  Users,
  FileText,
  ShieldCheck,
  Sparkles,
  Edit3,
  Plus,
  Trash2,
  Image as ImageIcon,
  Upload,
  Eye,
  CheckCircle2,
  Clock,
  MapPin,
  Target,
  MessageSquare,
  ListOrdered,
  Zap,
} from 'lucide-react';
import { ParentsMeetingData, ParentQuestionItem, ParentActionItem } from '@/lib/parents-meeting-types';
import { toKhmerNum } from './SchoolDashboardView';
import { calculateKhmerSolarDate } from '@/lib/khmer-calendar';
import { HunSenSkunLogo, KhmerHeaderDivider } from './MeetingMinutesModal';

interface ParentsMeetingViewProps {
  data: ParentsMeetingData;
  onChangeData: (data: ParentsMeetingData) => void;
  isEditingMode: boolean;
  setIsEditingMode: (isEditing: boolean) => void;
  onUploadPhotoSlot: (index: number) => void;
  onToast: (msg: string) => void;
  onResetToDefault: () => void;
}

export function ParentsMeetingView({
  data,
  onChangeData,
  isEditingMode,
  setIsEditingMode,
  onUploadPhotoSlot,
  onToast,
  onResetToDefault,
}: ParentsMeetingViewProps) {
  const [activePreviewPage, setActivePreviewPage] = useState<1 | 2 | 3 | 4>(1);

  // Auto fill today's date
  const handleAutoToday = () => {
    const today = new Date();
    const solar = calculateKhmerSolarDate(today);
    onChangeData({
      ...data,
      meetingDate: solar,
      closingDay: toKhmerNum(today.getDate()),
      closingMonth: [
        'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
        'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
      ][today.getMonth()],
      closingYear: toKhmerNum(today.getFullYear()),
    });
    onToast('⚡ បានដាក់កាលបរិច្ឆេទថ្ងៃនេះដោយស្វ័យប្រវត្តិ!');
  };

  // Add Parent Question
  const handleAddQuestion = () => {
    const newItem: ParentQuestionItem = {
      id: `pq-${Date.now()}`,
      parentName: 'លោក/លោកស្រី អាណាព្យាបាលសិស្ស',
      question: 'សំណួរ ឬសំណូមពរថ្មី...',
      schoolResponse: 'ការបកស្រាយរបស់សាលា...',
    };
    onChangeData({
      ...data,
      parentQuestions: [...data.parentQuestions, newItem],
    });
    onToast('បានបន្ថែមសំណួរ/សំណូមពរពីអាណាព្យាបាល');
  };

  // Remove Parent Question
  const handleRemoveQuestion = (idx: number) => {
    const list = data.parentQuestions.filter((_, i) => i !== idx);
    onChangeData({ ...data, parentQuestions: list });
    onToast('បានលុបសំណួរចេញ');
  };

  // Add Action Item
  const handleAddActionItem = () => {
    const newItem: ParentActionItem = {
      id: `act-${Date.now()}`,
      no: toKhmerNum(data.actionItems.length + 1),
      action: 'សកម្មភាពដែលត្រូវអនុវត្តថ្មី...',
      assignee: 'អាណាព្យាបាល / គ្រូបន្ទុកថ្នាក់',
      dueDate: 'ចាប់ពីថ្ងៃនេះតទៅ',
      status: 'កំពុងរៀបចំ',
    };
    onChangeData({
      ...data,
      actionItems: [...data.actionItems, newItem],
    });
    onToast('បានបន្ថែមសកម្មភាពអនុវត្តបន្ត');
  };

  // Remove Action Item
  const handleRemoveActionItem = (idx: number) => {
    const list = data.actionItems.filter((_, i) => i !== idx);
    onChangeData({ ...data, actionItems: list });
    onToast('បានលុបសកម្មភាពចេញ');
  };

  return (
    <div className="space-y-6">
      {isEditingMode ? (
        /* =========================================================
           INTERACTIVE FORM EDITOR (កែសម្រួលទិន្នន័យ)
           ========================================================= */
        <div className="max-w-4xl mx-auto space-y-6 pb-8">
          {/* Header Banner */}
          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800 rounded-2xl flex items-start justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-sm">
                  ទម្រង់កែសម្រួលកំណត់ហេតុនៃកិច្ចប្រជុំអាណាព្យាបាលសិស្ស (៤ ទំព័រតាមគំរូ PDF ផ្លូវការ)
                </p>
                <p className="text-amber-800 dark:text-amber-300 mt-0.5">
                  លោកគ្រូអាចកែសម្រួលព័ត៌មានទូទៅ របៀបវារៈទាំង ៤ ចំណុចសំណួរ-ចម្លើយរបស់មាតាបិតា តារាង Action Items និងរូបភាពសកម្មភាព ៦ សន្លឹក។ រាល់ការកែប្រែរក្សាទុកអូតូ។
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onResetToDefault}
                className="px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-600 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer transition font-medium"
                title="ស្ដារគំរូដើមតាម PDF"
              >
                ស្ដារគំរូដើម
              </button>
              <button
                type="button"
                onClick={() => setIsEditingMode(false)}
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-xs cursor-pointer transition"
              >
                មើលទម្រង់ A4
              </button>
            </div>
          </div>

          {/* Section 1: ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-2">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>១. ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ (General Meeting Info)</span>
              </h4>

              {/* Date Auto Actions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleAutoToday}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-lg text-[11px] font-bold transition shadow-2xs cursor-pointer"
                >
                  <Zap className="w-3 h-3 text-yellow-300" />
                  <span>⚡ ដាក់អូតូថ្ងៃនេះ</span>
                </button>

                <label className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer">
                  <Calendar className="w-3 h-3 text-amber-600" />
                  <span>រើសថ្ងៃអូតូ៖</span>
                  <input
                    type="date"
                    className="bg-transparent border-0 p-0 text-[11px] font-bold text-slate-900 dark:text-slate-100 cursor-pointer focus:outline-none"
                    onChange={(e) => {
                      if (e.target.value) {
                        const [y, m, d] = e.target.value.split('-').map(Number);
                        const sel = new Date(y, m - 1, d);
                        const solar = calculateKhmerSolarDate(sel);
                        onChangeData({
                          ...data,
                          meetingDate: solar,
                          closingDay: toKhmerNum(d),
                          closingMonth: [
                            'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
                            'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
                          ][m - 1],
                          closingYear: toKhmerNum(y),
                        });
                        onToast('បានបម្លែងកាលបរិច្ឆេទដោយស្វ័យប្រវត្តិ!');
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ចំណងជើងឯកសារ (Document Title)
                </label>
                <input
                  type="text"
                  value={data.docTitle}
                  onChange={(e) => onChangeData({ ...data, docTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  សាលារៀន (School Name)
                </label>
                <input
                  type="text"
                  value={data.schoolName}
                  onChange={(e) => onChangeData({ ...data, schoolName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  កាលបរិច្ឆេទប្រជុំ (Meeting Date)
                </label>
                <input
                  type="text"
                  value={data.meetingDate}
                  onChange={(e) => onChangeData({ ...data, meetingDate: e.target.value })}
                  placeholder="ឧទាហរណ៍៖ ថ្ងៃទី១៥ ខែវិច្ឆិកា ឆ្នាំ២០២៦"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ពេលវេលាចាប់ផ្តើម (Start Time)
                </label>
                <input
                  type="text"
                  value={data.startTime}
                  onChange={(e) => onChangeData({ ...data, startTime: e.target.value })}
                  placeholder="ឧ. ០៨:០០ ព្រឹក"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ពេលវេលាបញ្ចប់ (End Time)
                </label>
                <input
                  type="text"
                  value={data.endTime}
                  onChange={(e) => onChangeData({ ...data, endTime: e.target.value })}
                  placeholder="ឧ. ១១:០០ ព្រឹក"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ទីកន្លែង / បន្ទប់ប្រជុំ (Location / Room)
                </label>
                <input
                  type="text"
                  value={data.location}
                  onChange={(e) => onChangeData({ ...data, location: e.target.value })}
                  placeholder="បញ្ចូលទីតាំង ឬបន្ទប់ប្រជុំ"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ប្រធានអង្គប្រជុំ (Chairperson)
                </label>
                <input
                  type="text"
                  value={data.chairpersonName}
                  onChange={(e) => onChangeData({ ...data, chairpersonName: e.target.value })}
                  placeholder="ឈ្មោះប្រធានប្រជុំ"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  តួនាទីប្រធានប្រជុំ (Chairperson Role)
                </label>
                <input
                  type="text"
                  value={data.chairpersonRole}
                  onChange={(e) => onChangeData({ ...data, chairpersonRole: e.target.value })}
                  placeholder="ឧ. នាយកសាលា ឬ លោកគ្រូអ្នកគ្រូបន្ទុកថ្នាក់"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  អ្នកកត់ត្រា / លេខាធិការ (Recorder)
                </label>
                <input
                  type="text"
                  value={data.recorderName}
                  onChange={(e) => onChangeData({ ...data, recorderName: e.target.value })}
                  placeholder="ឈ្មោះអ្នកកត់ត្រា"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              {/* Attendee Counts */}
              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ចំនួនអ្នកចូលរួមសរុប (Total Attendees)
                </label>
                <input
                  type="text"
                  value={data.totalAttendees}
                  onChange={(e) => onChangeData({ ...data, totalAttendees: e.target.value })}
                  placeholder="ចំនួននាក់"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ក្នុងនោះស្រី (Female Attendees)
                </label>
                <input
                  type="text"
                  value={data.femaleAttendees}
                  onChange={(e) => onChangeData({ ...data, femaleAttendees: e.target.value })}
                  placeholder="ចំនួននាក់"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  តំណាងសាលា/គ្រូបង្រៀន (Teachers)
                </label>
                <input
                  type="text"
                  value={data.schoolRepsCount}
                  onChange={(e) => onChangeData({ ...data, schoolRepsCount: e.target.value })}
                  placeholder="ចំនួននាក់"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  អាណាព្យាបាលសិស្ស (Parents)
                </label>
                <input
                  type="text"
                  value={data.parentsCount}
                  onChange={(e) => onChangeData({ ...data, parentsCount: e.target.value })}
                  placeholder="ចំនួននាក់"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  គោលបំណងសំខាន់នៃកិច្ចប្រជុំ (Meeting Goal)
                </label>
                <textarea
                  rows={2}
                  value={data.meetingGoal}
                  onChange={(e) => onChangeData({ ...data, meetingGoal: e.target.value })}
                  placeholder="បញ្ចូលគោលបំណង..."
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>
            </div>
          </div>

          {/* Section 2: របៀបវារៈនៃកិច្ចប្រជុំ (ដំណើរការកិច្ចប្រជុំ) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b pb-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>២. របៀបវារៈនៃកិច្ចប្រជុំ (ដំណើរការកិច្ចប្រជុំ)</span>
            </h4>

            {/* Agenda 1 */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <label className="font-bold text-slate-900 dark:text-slate-100 block">
                {data.agenda1Title}
              </label>
              {data.agenda1Points.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-bold text-amber-600">•</span>
                  <input
                    type="text"
                    value={pt}
                    onChange={(e) => {
                      const list = [...data.agenda1Points];
                      list[idx] = e.target.value;
                      onChangeData({ ...data, agenda1Points: list });
                    }}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                  />
                </div>
              ))}
            </div>

            {/* Agenda 2 */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <label className="font-bold text-slate-900 dark:text-slate-100 block">
                {data.agenda2Title}
              </label>
              <div className="space-y-1 pt-1">
                <span className="font-bold text-sky-700 dark:text-sky-300">
                  • ផ្នែកចំណេះដឹង (ការសិក្សា)៖
                </span>
                {data.academicPoints.map((pt, idx) => (
                  <div key={idx} className="flex items-center gap-2 ml-3">
                    <span className="font-bold text-slate-400">-</span>
                    <input
                      type="text"
                      value={pt}
                      onChange={(e) => {
                        const list = [...data.academicPoints];
                        list[idx] = e.target.value;
                        onChangeData({ ...data, academicPoints: list });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-2">
                <span className="font-bold text-purple-700 dark:text-purple-300">
                  • ផ្នែកសីលធម៌ និងវិន័យ៖
                </span>
                {data.disciplinePoints.map((pt, idx) => (
                  <div key={idx} className="flex items-center gap-2 ml-3">
                    <span className="font-bold text-slate-400">-</span>
                    <input
                      type="text"
                      value={pt}
                      onChange={(e) => {
                        const list = [...data.disciplinePoints];
                        list[idx] = e.target.value;
                        onChangeData({ ...data, disciplinePoints: list });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Agenda 3 */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <label className="font-bold text-slate-900 dark:text-slate-100 block">
                {data.agenda3Title}
              </label>
              {data.schoolRulesPoints.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-bold text-emerald-600">•</span>
                  <input
                    type="text"
                    value={pt}
                    onChange={(e) => {
                      const list = [...data.schoolRulesPoints];
                      list[idx] = e.target.value;
                      onChangeData({ ...data, schoolRulesPoints: list });
                    }}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                  />
                </div>
              ))}
            </div>

            {/* Agenda 4: Parent Questions & Responses */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b pb-2">
                <label className="font-bold text-slate-900 dark:text-slate-100">
                  {data.agenda4Title} ({toKhmerNum(data.parentQuestions.length)} សំណួរ)
                </label>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold cursor-pointer transition shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>បន្ថែមសំណួរមាតាបិតា</span>
                </button>
              </div>

              {data.parentQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-700 dark:text-indigo-400">
                      សំណួរ/សំណូមពរពីអាណាព្យាបាលទី{toKhmerNum(idx + 1)}៖
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="លុបសំណួរនេះ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                      ឈ្មោះអាណាព្យាបាល៖
                    </label>
                    <input
                      type="text"
                      value={q.parentName}
                      onChange={(e) => {
                        const list = [...data.parentQuestions];
                        list[idx] = { ...list[idx], parentName: e.target.value };
                        onChangeData({ ...data, parentQuestions: list });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                      ខ្លឹមសារសំណួរ / សំណូមពរ៖
                    </label>
                    <textarea
                      rows={2}
                      value={q.question}
                      onChange={(e) => {
                        const list = [...data.parentQuestions];
                        list[idx] = { ...list[idx], question: e.target.value };
                        onChangeData({ ...data, parentQuestions: list });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                      ការបកស្រាយ និងដំណោះស្រាយរបស់សាលា៖
                    </label>
                    <textarea
                      rows={2}
                      value={q.schoolResponse}
                      onChange={(e) => {
                        const list = [...data.parentQuestions];
                        list[idx] = { ...list[idx], schoolResponse: e.target.value };
                        onChangeData({ ...data, parentQuestions: list });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>៣. សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items)</span>
              </h4>
              <button
                type="button"
                onClick={handleAddActionItem}
                className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>បន្ថែមសកម្មភាព</span>
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {data.actionItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700"
                >
                  <div className="sm:col-span-1 text-center font-bold text-slate-700 dark:text-slate-300">
                    {toKhmerNum(idx + 1)}.
                  </div>
                  <div className="sm:col-span-5">
                    <label className="text-[10px] text-slate-500 block mb-0.5">សកម្មភាពដែលត្រូវអនុវត្ត</label>
                    <input
                      type="text"
                      value={item.action}
                      onChange={(e) => {
                        const list = [...data.actionItems];
                        list[idx] = { ...list[idx], action: e.target.value };
                        onChangeData({ ...data, actionItems: list });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] text-slate-500 block mb-0.5">អ្នកទទួលខុសត្រូវ</label>
                    <input
                      type="text"
                      value={item.assignee}
                      onChange={(e) => {
                        const list = [...data.actionItems];
                        list[idx] = { ...list[idx], assignee: e.target.value };
                        onChangeData({ ...data, actionItems: list });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] text-slate-500 block mb-0.5">កាលបរិច្ឆេទ</label>
                    <input
                      type="text"
                      value={item.dueDate}
                      onChange={(e) => {
                        const list = [...data.actionItems];
                        list[idx] = { ...list[idx], dueDate: e.target.value };
                        onChangeData({ ...data, actionItems: list });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                    />
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveActionItem(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      title="លុបសកម្មភាព"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: ឯកសារភ្ជាប់ / រូបភាពសកម្មភាពនៃកិច្ចប្រជុំ (៦ សន្លឹក) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-sky-600" />
                  <span>៤. ឯកសារភ្ជាប់ / រូបភាពសកម្មភាពនៃកិច្ចប្រជុំ ({toKhmerNum(data.photos.length)} សន្លឹក)</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  (សូមភ្ជាប់រូបភាពសកម្មភាពជាក់ស្តែងយ៉ាងតិច ៥ សន្លឹកនៅទីនេះ — តាមគំរូទំព័រទី ៣ នៃ PDF)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800/60 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                      {photo.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUploadPhotoSlot(idx)}
                      className="px-2.5 py-1 text-[11px] font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 dark:bg-sky-950 dark:text-sky-300 rounded-lg flex items-center gap-1 cursor-pointer transition"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload រូបថត</span>
                    </button>
                  </div>

                  {/* Image Preview Box */}
                  <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden border-2 border-slate-300 dark:border-slate-700 bg-slate-900 group">
                    {photo.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                        <ImageIcon className="w-8 h-8 opacity-40 mb-1" />
                        <span className="text-xs">[ បិទភ្ជាប់រូបថតនៅទីនេះ ]</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onUploadPhotoSlot(idx)}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 text-white font-bold text-xs transition cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>ចុចដើម្បីផ្លាស់ប្តូររូបថត</span>
                    </button>
                  </div>

                  {/* Caption input */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                      ចំណងជើងពន្យល់រូបភាព (Caption)៖
                    </label>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) => {
                        const list = [...data.photos];
                        list[idx] = { ...list[idx], caption: e.target.value };
                        onChangeData({ ...data, photos: list });
                      }}
                      placeholder="ពន្យល់រូបភាព..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold placeholder:text-slate-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: ការបិទកិច្ចប្រជុំ & ហត្ថលេខា */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-indigo-200 dark:border-indigo-900 shadow-sm space-y-4">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b pb-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <span>៥. ការបិទកិច្ចប្រជុំ & ហត្ថលេខា ២ ភាគី (Closing & Signatures)</span>
            </h4>

            <div>
              <label className="font-bold text-xs text-slate-900 dark:text-slate-100 block mb-1">
                សេចក្តីបញ្ចប់នៃកិច្ចប្រជុំ (Closing Statement)
              </label>
              <textarea
                rows={2}
                value={data.closingText}
                onChange={(e) => onChangeData({ ...data, closingText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ធ្វើនៅ (Location)
                </label>
                <input
                  type="text"
                  value={data.closingLocation}
                  onChange={(e) => onChangeData({ ...data, closingLocation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ថ្ងៃទី (Day)
                </label>
                <input
                  type="text"
                  value={data.closingDay}
                  onChange={(e) => onChangeData({ ...data, closingDay: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ខែ (Month)
                </label>
                <input
                  type="text"
                  value={data.closingMonth}
                  onChange={(e) => onChangeData({ ...data, closingMonth: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block mb-1">
                  ឆ្នាំ (Year)
                </label>
                <input
                  type="text"
                  value={data.closingYear}
                  onChange={(e) => onChangeData({ ...data, closingYear: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
              {/* Chairperson */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-300 dark:border-slate-700 text-center space-y-2">
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {data.chairpersonSignTitle}
                </p>
                <p className="text-[11px] text-slate-500">(ហត្ថលេខា និងឈ្មោះ)</p>
                <div className="h-16 flex items-center justify-center text-slate-300 dark:text-slate-600 italic">
                  [ ហត្ថលេខា / ត្រា ]
                </div>
                <input
                  type="text"
                  value={data.chairpersonSignName}
                  onChange={(e) => onChangeData({ ...data, chairpersonSignName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                />
              </div>

              {/* Recorder */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-300 dark:border-slate-700 text-center space-y-2">
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {data.recorderSignTitle}
                </p>
                <p className="text-[11px] text-slate-500">(ហត្ថលេខា និងឈ្មោះ)</p>
                <div className="h-16 flex items-center justify-center text-slate-300 dark:text-slate-600 italic">
                  [ ហត្ថលេខា ]
                </div>
                <input
                  type="text"
                  value={data.recorderSignName}
                  onChange={(e) => onChangeData({ ...data, recorderSignName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-center border-2 border-slate-300 dark:border-slate-600 font-bold bg-white dark:bg-slate-900 text-slate-950 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              ទិន្នន័យត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិក្នុង Browser
            </span>
            <button
              type="button"
              onClick={() => setIsEditingMode(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>ពិនិត្យមើលទម្រង់ A4 ផ្លូវការ (៤ ទំព័រ)</span>
            </button>
          </div>
        </div>
      ) : (
        /* =========================================================
           OFFICIAL A4 SHEET PREVIEW (ទម្រង់ A4 ផ្លូវការ ដូចរូបថត/PDF ១០០%)
           ========================================================= */
        <div className="space-y-6 pb-8">
          {/* Quick Page Jump Navigation */}
          <div className="flex items-center justify-center gap-2 no-print flex-wrap">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mr-1">
              លោតទៅទំព័រ៖
            </span>
            {[1, 2, 3, 4].map((pg) => (
              <button
                key={pg}
                type="button"
                onClick={() => {
                  setActivePreviewPage(pg as 1 | 2 | 3 | 4);
                  document.getElementById(`a4-parents-page-${pg}`)?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                  activePreviewPage === pg
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                ទំព័រទី {toKhmerNum(pg)}
              </button>
            ))}
          </div>

          {/* PAGE 1 */}
          <div
            id="a4-parents-page-1"
            className="bg-white text-slate-950 p-8 sm:p-14 rounded-2xl shadow-xl max-w-4xl mx-auto border border-slate-300 font-sans text-xs sm:text-sm leading-relaxed space-y-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="text-left flex flex-col items-start">
                <HunSenSkunLogo className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
                <h4 className="font-moul text-xs sm:text-sm text-slate-900 mt-1">
                  {data.schoolName}
                </h4>
              </div>

              <div className="text-center space-y-1">
                <h3 className="font-moul text-sm sm:text-base text-slate-900">
                  ព្រះរាជាណាចក្រកម្ពុជា
                </h3>
                <h4 className="font-moul text-xs sm:text-sm text-slate-800">
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </h4>
                <KhmerHeaderDivider />
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center pt-2">
              <h2 className="font-moul text-base sm:text-lg text-slate-900 tracking-wide">
                {data.docTitle}
              </h2>
            </div>

            {/* Section 1: ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ */}
            <div className="space-y-2 pt-2">
              <h4 className="font-bold text-sm text-slate-900">
                ១. ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ
              </h4>
              <ul className="space-y-1.5 pl-4 sm:pl-6 list-disc marker:text-slate-600">
                <li>
                  <strong>កាលបរិច្ឆេទប្រជុំ៖</strong> {data.meetingDate}
                </li>
                <li>
                  <strong>ពេលវេលាចាប់ផ្តើម៖</strong> {data.startTime} <strong>ពេលវេលាបញ្ចប់៖</strong> {data.endTime}
                </li>
                <li>
                  <strong>ទីកន្លែង / បន្ទប់៖</strong> {data.location}
                </li>
                <li>
                  <strong>ប្រធានអង្គប្រជុំ៖</strong> {data.chairpersonName} ({data.chairpersonRole})
                </li>
                <li>
                  <strong>អ្នកកត់ត្រា (លេខាធិការ)៖</strong> {data.recorderName} ({data.recorderRole})
                </li>
                <li>
                  <strong>ចំនួនអ្នកចូលរួមសរុប៖</strong> {data.totalAttendees} នាក់ (ស្រី {data.femaleAttendees} នាក់)
                </li>
                <li>
                  <strong>តំណាងសាលា/គ្រូបង្រៀន៖</strong> {data.schoolRepsCount} នាក់
                </li>
                <li>
                  <strong>អាណាព្យាបាលសិស្ស៖</strong> {data.parentsCount} នាក់
                </li>
                <li>
                  <strong>គោលបំណងសំខាន់នៃកិច្ចប្រជុំ៖</strong> {data.meetingGoal}
                </li>
              </ul>
            </div>

            {/* Section 2: របៀបវារៈនៃកិច្ចប្រជុំ (Start on Page 1) */}
            <div className="space-y-3 pt-2">
              <h4 className="font-bold text-sm text-slate-900">
                ២. របៀបវារៈនៃកិច្ចប្រជុំ (ដំណើរការកិច្ចប្រជុំ)
              </h4>

              <div className="space-y-1.5 pl-2">
                <p className="font-bold text-slate-900">{data.agenda1Title}</p>
                <ul className="space-y-1 pl-4 sm:pl-6 list-disc marker:text-slate-600">
                  {data.agenda1Points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 pl-2 pt-2">
                <p className="font-bold text-slate-900">{data.agenda2Title}</p>
              </div>
            </div>

            <div className="text-right text-[10px] text-slate-400 pt-4 border-t border-slate-100">
              ទំព័រទី ១ / ៤
            </div>
          </div>

          {/* PAGE 2 */}
          <div
            id="a4-parents-page-2"
            className="bg-white text-slate-950 p-8 sm:p-14 rounded-2xl shadow-xl max-w-4xl mx-auto border border-slate-300 font-sans text-xs sm:text-sm leading-relaxed space-y-6"
          >
            {/* Continuation of Agenda 2 */}
            <div className="space-y-3">
              <div className="pl-4 space-y-1.5">
                <p className="font-bold text-slate-900">• ផ្នែកចំណេះដឹង (ការសិក្សា)៖</p>
                <ul className="space-y-1 pl-4 sm:pl-6 list-disc marker:text-slate-600">
                  {data.academicPoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>

                <p className="font-bold text-slate-900 pt-2">• ផ្នែកសីលធម៌ និងវិន័យ៖</p>
                <ul className="space-y-1 pl-4 sm:pl-6 list-disc marker:text-slate-600">
                  {data.disciplinePoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              {/* Agenda 3 */}
              <div className="pl-2 pt-3 space-y-1.5">
                <p className="font-bold text-slate-900">{data.agenda3Title}</p>
                <ul className="space-y-1 pl-4 sm:pl-6 list-disc marker:text-slate-600">
                  {data.schoolRulesPoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              {/* Agenda 4: Parent Discussion */}
              <div className="pl-2 pt-3 space-y-3">
                <p className="font-bold text-slate-900">{data.agenda4Title}</p>
                {data.parentQuestions.map((q, idx) => (
                  <div key={q.id} className="pl-4 space-y-1">
                    <p className="font-bold text-slate-900">
                      សំណួរ/សំណូមពរពីអាណាព្យាបាលទី{toKhmerNum(idx + 1)} (ឈ្មោះ៖ {q.parentName})៖
                    </p>
                    <ul className="space-y-1 pl-4 sm:pl-6 list-disc marker:text-slate-600">
                      <li>{q.question}</li>
                      <li>
                        <strong>ការបកស្រាយរបស់សាលា៖</strong> {q.schoolResponse}
                      </li>
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items Table) */}
            <div className="space-y-3 pt-3">
              <h4 className="font-bold text-sm text-slate-900">
                ៣. សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items)
              </h4>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-900 text-xs text-left">
                  <thead>
                    <tr className="bg-slate-100 font-bold text-slate-950 text-center">
                      <th className="border border-slate-900 p-2 w-12">ល.រ</th>
                      <th className="border border-slate-900 p-2">សកម្មភាពដែលត្រូវអនុវត្ត</th>
                      <th className="border border-slate-900 p-2 w-36">អ្នកទទួលខុសត្រូវ</th>
                      <th className="border border-slate-900 p-2 w-32">កាលបរិច្ឆេទកំណត់</th>
                      <th className="border border-slate-900 p-2 w-28">ស្ថានភាព</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.actionItems.map((act, idx) => (
                      <tr key={act.id} className="hover:bg-slate-50">
                        <td className="border border-slate-900 p-2 text-center font-bold">
                          {toKhmerNum(idx + 1)}
                        </td>
                        <td className="border border-slate-900 p-2 font-medium">
                          {act.action}
                        </td>
                        <td className="border border-slate-900 p-2 font-medium">
                          {act.assignee}
                        </td>
                        <td className="border border-slate-900 p-2 font-medium">
                          {act.dueDate}
                        </td>
                        <td className="border border-slate-900 p-2 text-center font-bold">
                          {act.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="text-right text-[10px] text-slate-400 pt-4 border-t border-slate-100">
              ទំព័រទី ២ / ៤
            </div>
          </div>

          {/* PAGE 3: ៤. ឯកសារភ្ជាប់ / រូបភាពសកម្មភាពនៃកិច្ចប្រជុំ (៦ ផ្ទាំង តាម PDF) */}
          <div
            id="a4-parents-page-3"
            className="bg-white text-slate-950 p-8 sm:p-14 rounded-2xl shadow-xl max-w-4xl mx-auto border border-slate-300 font-sans text-xs sm:text-sm leading-relaxed space-y-6"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">
                    ៤. ឯកសារភ្ជាប់ / រូបភាពសកម្មភាពនៃកិច្ចប្រជុំ
                  </h4>
                  <p className="text-xs text-slate-600 italic">
                    (សូមភ្ជាប់រូបភាពសកម្មភាពជាក់ស្តែងយ៉ាងតិច ៥ សន្លឹកនៅទីនេះ — គំរូទំព័រទី៣ នៃ PDF)
                  </p>
                </div>
                <div className="no-print flex items-center gap-2">
                  <span className="text-[11px] text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full font-bold flex items-center gap-1.5 shadow-2xs">
                    <Upload className="w-3.5 h-3.5 text-sky-600 animate-pulse" />
                    <span>ចុចលើប្រអប់នីមួយៗដើម្បី Upload រូបថត</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Upload Tip Banner for Screen */}
            <div className="no-print bg-gradient-to-r from-sky-50 via-indigo-50 to-amber-50 border-2 border-dashed border-sky-300 rounded-xl p-3 flex items-center justify-between text-xs text-slate-700">
              <div className="flex items-center gap-2.5 font-medium">
                <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-sky-950">
                    មុខងារ Upload រូបថតផ្ទាល់ក្នុងប្រអប់ (Direct Photo Upload)
                  </p>
                  <p className="text-[11px] text-slate-600">
                    លោកគ្រូអ្នកគ្រូអាចចុចលើប៊ូតុង <strong className="text-sky-700">« Upload រូបថត »</strong> លើក្បាលប្រអប់នីមួយៗ ឬចុចលើផ្ទៃរូបថតដោយផ្ទាល់ ដើម្បីជ្រើសរើសរូបពីទូរស័ព្ទ ឬកុំព្យូទ័រ
                  </p>
                </div>
              </div>
              <span className="text-[10px] bg-white border border-sky-200 text-sky-800 font-bold px-2 py-1 rounded-lg shrink-0">
                ៦ ផ្ទាំង
              </span>
            </div>

            {/* 6-Photo Grid Table matching PDF page 3 */}
            <div className="grid grid-cols-2 gap-4">
              {data.photos.map((ph, idx) => (
                <div
                  key={ph.id}
                  className="border-2 border-slate-900 rounded-xl overflow-hidden flex flex-col bg-white shadow-xs group transition hover:border-sky-600 hover:shadow-md"
                >
                  {/* Card Header with prominent Upload Button */}
                  <div className="p-2.5 bg-slate-100 border-b-2 border-slate-900 font-bold text-xs flex items-center justify-between text-slate-950">
                    <span className="truncate pr-1">{ph.title}</span>
                    <button
                      type="button"
                      onClick={() => onUploadPhotoSlot(idx)}
                      className="no-print inline-flex items-center gap-1.5 px-3 py-1 bg-sky-600 hover:bg-sky-700 active:scale-95 text-white rounded-lg text-[11px] font-bold shadow-xs cursor-pointer transition shrink-0"
                      title={`Upload រូបថតសម្រាប់ ${ph.title}`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload រូបថត</span>
                    </button>
                  </div>

                  {/* Clickable Photo Display Area */}
                  <div
                    onClick={() => onUploadPhotoSlot(idx)}
                    className="aspect-4/3 w-full relative flex items-center justify-center bg-slate-100 group/img cursor-pointer overflow-hidden"
                    title="ចុចទីនេះដើម្បី Upload ឬផ្លាស់ប្តូររូបថត"
                  >
                    {ph.url ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ph.url}
                          alt={ph.caption}
                          className="w-full h-full object-cover group-hover/img:scale-102 transition-transform duration-200"
                        />
                        {/* Hover Overlay */}
                        <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover/img:opacity-100 flex flex-col items-center justify-center gap-2 text-white font-bold text-xs transition-opacity duration-150 no-print">
                          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center border border-white/40 shadow-lg">
                            <Upload className="w-5 h-5 text-amber-300" />
                          </div>
                          <span className="bg-black/70 px-3 py-1 rounded-full text-[11px] shadow-sm">
                            ចុចដើម្បីប្តូររូបថតទី {toKhmerNum(idx + 1)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-slate-50 group-hover/img:bg-sky-50/50 transition">
                        <div className="no-print flex flex-col items-center justify-center gap-2 text-sky-700">
                          <div className="w-12 h-12 rounded-full bg-sky-100 group-hover/img:bg-sky-200 border-2 border-sky-300 flex items-center justify-center transition shadow-xs group-hover/img:scale-105">
                            <Upload className="w-6 h-6 text-sky-600" />
                          </div>
                          <div>
                            <p className="font-bold text-xs text-sky-900">
                              ចុចទីនេះដើម្បី Upload រូបថត
                            </p>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              (JPG, PNG ឬរូបថតពីទូរស័ព្ទ)
                            </p>
                          </div>
                        </div>
                        <span className="print-only hidden text-slate-500 font-medium text-xs">
                          [ បិទភ្ជាប់រូបថតនៅទីនេះ ]
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Caption & Quick Action */}
                  <div className="p-2 text-[11px] text-center text-slate-700 bg-white border-t border-slate-200 font-medium flex items-center justify-between gap-1.5">
                    <span className="flex-1 text-center truncate italic">
                      {ph.caption || 'គ្មានការពន្យល់'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUploadPhotoSlot(idx)}
                      className="no-print text-sky-600 hover:text-sky-800 hover:bg-sky-50 p-1 rounded-md transition cursor-pointer shrink-0"
                      title="Upload / ប្តូររូបថត"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-right text-[10px] text-slate-400 pt-4 border-t border-slate-100">
              ទំព័រទី ៣ / ៤
            </div>
          </div>

          {/* PAGE 4: ៥. ការបិទកិច្ចប្រជុំ & ហត្ថលេខា ២ ភាគី */}
          <div
            id="a4-parents-page-4"
            className="bg-white text-slate-950 p-8 sm:p-14 rounded-2xl shadow-xl max-w-4xl mx-auto border border-slate-300 font-sans text-xs sm:text-sm leading-relaxed space-y-6"
          >
            {/* Section 5: Closing Statement */}
            <div className="space-y-3 pt-4">
              <h4 className="font-bold text-sm text-slate-900">
                ៥. ការបិទកិច្ចប្រជុំ
              </h4>
              <p className="text-justify indent-8 leading-loose font-medium">
                {data.closingText}
              </p>
            </div>

            {/* Date & Location Line */}
            <div className="text-right pt-6 space-y-1 font-medium">
              <p>
                ធ្វើនៅ {data.closingLocation}, ថ្ងៃទី{data.closingDay} ខែ{data.closingMonth} ឆ្នាំ{data.closingYear}
              </p>
            </div>

            {/* 2-Party Signatures */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center">
              {/* Left: Chairperson */}
              <div className="space-y-2">
                <p className="font-bold text-sm text-slate-950">
                  {data.chairpersonSignTitle}
                </p>
                <p className="text-xs text-slate-500">(ហត្ថលេខា និងឈ្មោះ)</p>
                <div className="h-28 flex items-center justify-center text-slate-300 italic text-xs">
                  [ ហត្ថលេខា / ត្រា ]
                </div>
                <p className="font-bold text-sm text-slate-950 pt-2">
                  {data.chairpersonSignName}
                </p>
              </div>

              {/* Right: Recorder */}
              <div className="space-y-2">
                <p className="font-bold text-sm text-slate-950">
                  {data.recorderSignTitle}
                </p>
                <p className="text-xs text-slate-500">(ហត្ថលេខា និងឈ្មោះ)</p>
                <div className="h-28 flex items-center justify-center text-slate-300 italic text-xs">
                  [ ហត្ថលេខា ]
                </div>
                <p className="font-bold text-sm text-slate-950 pt-2">
                  {data.recorderSignName}
                </p>
              </div>
            </div>

            <div className="text-right text-[10px] text-slate-400 pt-8 border-t border-slate-100">
              ទំព័រទី ៤ / ៤
            </div>
          </div>

          {/* Floating Edit Content Button */}
          <div className="flex justify-center pt-2 no-print">
            <button
              type="button"
              onClick={() => setIsEditingMode(true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full shadow-lg transition cursor-pointer font-bold text-xs"
            >
              <Edit3 className="w-4 h-4" />
              <span>កែសម្រួលខ្លឹមសារ ឬបន្ថែមចំណុចផ្សេងៗ (Edit Content)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React from 'react';
import { Curriculum5StepSelector } from './Curriculum5StepSelector';

interface CurriculumStepWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentGrade: string;
  currentSubject: string;
  currentChapter?: string;
  currentLessonTitle?: string;
  currentSubTopic?: string;
  onApplyLesson: (params: {
    grade: string;
    subject: string;
    chapter: string;
    lessonTitle: string;
    subTopic: string;
    keyConcepts?: string[];
    suggestedMaterials?: string[];
    objectives?: { knowledge: string[]; skills: string[]; attitude: string[] };
    referenceFile?: { name: string; type: string; size: string; page?: string };
    autoGenerateAI?: boolean;
  }) => void;
}

export function CurriculumStepWizardModal({
  isOpen,
  onClose,
  currentGrade,
  currentSubject,
  currentChapter,
  currentLessonTitle,
  currentSubTopic,
  onApplyLesson,
}: CurriculumStepWizardModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl border border-sky-100">
        <Curriculum5StepSelector
          currentGrade={currentGrade}
          currentSubject={currentSubject}
          currentChapter={currentChapter}
          currentLessonTitle={currentLessonTitle}
          currentSubTopic={currentSubTopic}
          onApplyLesson={onApplyLesson}
          isModal={true}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

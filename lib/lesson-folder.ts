import { LessonDocumentFolder, LessonDocumentItem, LessonPlanData, LessonDocumentCategory } from '@/types/lesson-plan';

export const LESSON_DOCUMENT_CATEGORIES: {
  id: LessonDocumentCategory;
  nameKh: string;
  icon: string;
  color: string;
  badgeClass: string;
}[] = [
  {
    id: 'curriculum',
    nameKh: 'សៀវភៅពុម្ព & កម្មវិធីសិក្សា',
    icon: 'BookOpen',
    color: 'emerald',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
  {
    id: 'worksheet',
    nameKh: 'សន្លឹកកិច្ចការ & លំហាត់',
    icon: 'FileText',
    color: 'indigo',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
  },
  {
    id: 'slide',
    nameKh: 'ស្លាយ & បទបង្ហាញ',
    icon: 'Presentation',
    color: 'amber',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  {
    id: 'media',
    nameKh: 'វីដេអូ & តំណភ្ជាប់',
    icon: 'Video',
    color: 'rose',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
  {
    id: 'reference',
    nameKh: 'ឯកសារយោង & ការណែនាំគ្រូ',
    icon: 'Bookmark',
    color: 'sky',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
  },
  {
    id: 'other',
    nameKh: 'ឯកសារផ្សេងៗ & កំណត់សម្គាល់',
    icon: 'Folder',
    color: 'slate',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
];

/**
 * Generate default document folder with relevant sample files based on subject & grade
 */
export function generateDefaultDocumentFolder(plan: Partial<LessonPlanData>): LessonDocumentFolder {
  const subject = plan.generalInfo?.subject || 'រូបវិទ្យា';
  const grade = plan.generalInfo?.grade || 'ថ្នាក់ទី១០';
  const lessonTitle = plan.generalInfo?.lessonTitle || 'សីតុណ្ហភាព និងការបំប្លែងខ្នាត';

  const defaultDocs: LessonDocumentItem[] = [
    {
      id: 'doc-1',
      title: `សៀវភៅគោល ${subject} ${grade} - ជំពូកពាក់ព័ន្ធ`,
      category: 'curriculum',
      categoryLabel: 'សៀវភៅពុម្ព & កម្មវិធីសិក្សា',
      fileType: 'pdf',
      fileName: `Textbook_${subject}_${grade}.pdf`,
      fileSize: '4.8 MB',
      fileUrl: 'https://moeys.gov.kh',
      description: `សៀវភៅសិក្សាគោលក្រសួងអប់រំ យុវជន និងកីឡា សម្រាប់ប្រើប្រាស់ក្នុងមេរៀន «${lessonTitle}»`,
      createdAt: new Date().toISOString().split('T')[0],
    },
    {
      id: 'doc-2',
      title: `សន្លឹកកិច្ចការសិស្ស និងលំហាត់ពង្រឹង (Worksheet)`,
      category: 'worksheet',
      categoryLabel: 'សន្លឹកកិច្ចការ & លំហាត់',
      fileType: 'doc',
      fileName: `Worksheet_${lessonTitle}.docx`,
      fileSize: '620 KB',
      fileUrl: '#',
      description: 'សន្លឹកកិច្ចការអនុវត្តជាក្រុម Gallery Walk និងលំហាត់កម្រិតងាយ មធ្យម និង PISA',
      createdAt: new Date().toISOString().split('T')[0],
    },
    {
      id: 'doc-3',
      title: `ស្លាយបទបង្ហាញបង្រៀន (PowerPoint Slide Show)`,
      category: 'slide',
      categoryLabel: 'ស្លាយ & បទបង្ហាញ',
      fileType: 'slide',
      fileName: `Slides_${lessonTitle}.pptx`,
      fileSize: '12.4 MB',
      fileUrl: '#',
      description: 'ស្លាយរូបភាព ដ្យាក្រាមពន្យល់ និងចលនារូបមន្តសម្រាប់បញ្ចាំងលើ LCD Projector',
      createdAt: new Date().toISOString().split('T')[0],
    },
    {
      id: 'doc-4',
      title: `វីដេអូពិសោធន៍គំរូ និងតំណភ្ជាប់ MoEYS E-Learning`,
      category: 'media',
      categoryLabel: 'វីដេអូ & តំណភ្ជាប់',
      fileType: 'link',
      fileUrl: 'https://elearning.moeys.gov.kh',
      description: 'តំណភ្ជាប់ទៅកាន់បណ្ណាល័យឌីជីថលក្រសួងអប់រំ និងវីដេអូបង្ហាញពិសោធន៍ជាក់ស្តែង',
      createdAt: new Date().toISOString().split('T')[0],
    },
  ];

  return {
    id: `folder-${Date.now()}`,
    folderName: `ថតឯកសារមេរៀន៖ ${lessonTitle}`,
    description: `ប្រមូលផ្តុំឯកសារយោង សៀវភៅពុម្ព សន្លឹកកិច្ចការ និងសម្ភារឧបទេសសម្រាប់មុខវិជ្ជា ${subject} ${grade}`,
    documents: defaultDocs,
  };
}

/**
 * Return human-readable label for a document file type
 */
export function getFileTypeBadge(fileType: LessonDocumentItem['fileType']): {
  label: string;
  colorClass: string;
} {
  switch (fileType) {
    case 'pdf':
      return { label: 'PDF Document', colorClass: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-950/60 dark:text-red-300' };
    case 'doc':
      return { label: 'Word (.doc)', colorClass: 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300' };
    case 'sheet':
      return { label: 'Excel (.xls)', colorClass: 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300' };
    case 'slide':
      return { label: 'Slide (.ppt)', colorClass: 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300' };
    case 'image':
      return { label: 'រូបភាព (Image)', colorClass: 'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300' };
    case 'link':
      return { label: 'តំណភ្ជាប់ (Link)', colorClass: 'bg-cyan-100 text-cyan-700 border-cyan-300 dark:bg-cyan-950/60 dark:text-cyan-300' };
    case 'note':
      return { label: 'កំណត់សម្គាល់', colorClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300' };
    default:
      return { label: 'ឯកសារ', colorClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300' };
  }
}

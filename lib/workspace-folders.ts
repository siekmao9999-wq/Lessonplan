import {
  saveFileToIndexedDB,
  getFileFromIndexedDB,
  deleteFileFromIndexedDB,
} from '@/lib/document-storage';
import { ExamPackage, toKhmerDigits } from '@/types/exam';

export type FolderDomain = 'lesson_plan' | 'exam_prep';

export type ExamAutoDocTab = 'paper' | 'answer' | 'cards' | 'blueprint';

export const EXAM_AUTO_FOLDER_IDS: Record<ExamAutoDocTab, string> = {
  paper: 'folder-exam-auto-paper',
  answer: 'folder-exam-auto-answer',
  cards: 'folder-exam-auto-cards',
  blueprint: 'folder-exam-auto-blueprint',
};

export type WorkspaceFileType =
  | 'pdf'
  | 'doc'
  | 'slide'
  | 'sheet'
  | 'image'
  | 'link'
  | 'note';

export type FolderAccent = 'navy' | 'emerald' | 'amber' | 'sky' | 'indigo' | 'rose';

export interface WorkspaceFolderFile {
  id: string;
  title: string;
  fileType: WorkspaceFileType;
  fileName?: string;
  fileSize?: string;
  fileUrl?: string; // local /assets/... path or external https:// link
  hasIndexedDbFile?: boolean; // true when binary data URI is stored in IndexedDB
  grade?: string;
  subject?: string;
  notes?: string;
  createdAt: string;
  isOfficial?: boolean;
  examPackageId?: string;
  examDocTab?: ExamAutoDocTab;
  autoArchived?: boolean;
}

export interface WorkspaceFolder {
  id: string;
  name: string;
  domain: FolderDomain;
  description: string;
  grade: string;
  subject: string;
  accent: FolderAccent;
  isDefault?: boolean;
  createdAt: string;
  files: WorkspaceFolderFile[];
}

const FOLDERS_STORAGE_KEY = 'krouplan_workspace_folders_v1';

export const DEFAULT_WORKSPACE_FOLDERS: WorkspaceFolder[] = [
  // ==================== ក្រុមទី ១៖ ថតឯកសារសរសេរកិច្ចតែងការបង្រៀន ====================
  {
    id: 'folder-lp-textbooks-curriculum',
    name: 'សៀវភៅពុម្ព & កម្មវិធីសិក្សាលម្អិត (MoEYS / NGS)',
    domain: 'lesson_plan',
    description:
      'ផ្ទុកសៀវភៅពុម្ពផ្លូវការក្រសួងអប់រំ កម្មវិធីសិក្សាប្រចាំឆ្នាំ និងបំណែងចែកកម្មវិធីបង្រៀនប្រចាំខែសម្រាប់សរសេរកិច្ចតែងការ។',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'គណិតវិទ្យា & វិទ្យាសាស្ត្រ',
    accent: 'emerald',
    isDefault: true,
    createdAt: '២០២៥-០៦-០១',
    files: [
      {
        id: 'wf-official-math7-textbook',
        title: 'សៀវភៅពុម្ព គណិតវិទ្យា ថ្នាក់ទី៧ (MoEYS ២០២០ · ២២ មេរៀន)',
        fileType: 'pdf',
        fileName: 'សៀវភៅពុម្ពគណិតវិទ្យា_ថ្នាក់ទី៧_២០២០.pdf',
        fileSize: '២២៤ ទំព័រ (PDF)',
        fileUrl: '/assets/aistudio/___________________8f538e7d.pdf',
        grade: 'ថ្នាក់ទី៧',
        subject: 'គណិតវិទ្យា',
        notes: 'សៀវភៅពុម្ពផ្លូវការ MoEYS មានផ្នែកពិជគណិត (មេរៀនទី១–១១) និងផ្នែកធរណីមាត្រ ប្រូបាប ក្រាប (មេរៀនទី១២–២២)។',
        createdAt: '២០២៥-០៦-០១',
        isOfficial: true,
      },
      {
        id: 'wf-official-math7-ngs-syllabus',
        title: 'កម្មវិធីសិក្សាលម្អិត គណិតវិទ្យា ថ្នាក់ទី៧ (NGS) ២០២៦–២០២៧',
        fileType: 'pdf',
        fileName: 'កម្មវិធីសិក្សាទី៧_NGS_2026-2027.pdf',
        fileSize: '១៣ ទំព័រ (PDF)',
        fileUrl: '/assets/aistudio/___________________NGS______-_____ABC_d323b22d.pdf',
        grade: 'ថ្នាក់ទី៧',
        subject: 'គណិតវិទ្យា',
        notes: 'បំណែងចែកកម្មវិធីសិក្សាប្រចាំឆ្នាំ ១៩០ ម៉ោង (ពិជគណិត ៣ ម៉ោង + ធរណីមាត្រ ២ ម៉ោង/សប្ដាហ៍) វិទ្យាល័យ ហ៊ុន សែន ស្គន់។',
        createdAt: '២០២៥-០៦-០១',
        isOfficial: true,
      },
    ],
  },
  {
    id: 'folder-lp-5steps-plans',
    name: 'គំរូកិច្ចតែងការ ៥ ជំហាន & ស្លាយបង្រៀន',
    domain: 'lesson_plan',
    description:
      'សម្រាប់ផ្ទុកឯកសារកិច្ចតែងការបង្រៀន ៥ ជំហាន (.docx / .pdf) ស្លាយ PowerPoint និងឯកសារជំនួយបង្រៀនប្រចាំសប្ដាហ៍។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គ្រប់មុខវិជ្ជា',
    accent: 'sky',
    isDefault: true,
    createdAt: '២០២៥-០៦-០១',
    files: [
      {
        id: 'wf-note-5step-checklist',
        title: 'បញ្ជីផ្ទៀងផ្ទាត់រចនាសម្ព័ន្ធកិច្ចតែងការ ៥ ជំហានស្តង់ដា MoEYS',
        fileType: 'note',
        fileSize: 'កំណត់ត្រា',
        grade: 'គ្រប់កម្រិតថ្នាក់',
        subject: 'គរុកោសល្យស្តង់ដារ',
        notes:
          'ជំហានទី១៖ រដ្ឋបាលថ្នាក់ (២ នាទី)\nជំហានទី២៖ រំឭកមេរៀនចាស់ និងទំនាក់ទំនងមេរៀនថ្មី (៥ នាទី)\nជំហានទី៣៖ បង្រៀនមេរៀនថ្មី — សកម្មភាពគ្រូ និងសិស្ស (៣០ នាទី)\nជំហានទី៤៖ ពង្រឹងពុទ្ធិ និងលំហាត់អនុវត្ត (៨ នាទី)\nជំហានទី៥៖ បណ្តាំផ្ញើ និងកិច្ចការផ្ទះ (៥ នាទី)',
        createdAt: '២០២៥-០៦-០១',
        isOfficial: true,
      },
    ],
  },
  {
    id: 'folder-lp-worksheets-materials',
    name: 'សន្លឹកកិច្ចការសិស្ស & វិធីសាស្ត្របង្រៀន (IBL / Gallery Walk)',
    domain: 'lesson_plan',
    description:
      'ផ្ទុកសន្លឹកកិច្ចការសិស្ស (Worksheets) ឧបករណ៍ពិសោធន៍ រូបភាពបង្រៀន និងឯកសារយុទ្ធវិធីសិស្សមជ្ឈមណ្ឌល។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គ្រប់មុខវិជ្ជា',
    accent: 'indigo',
    isDefault: true,
    createdAt: '២០២៥-០៦-០១',
    files: [
      {
        id: 'wf-note-gallery-walk-guide',
        title: 'គន្លឹះប្រើប្រាស់យុទ្ធវិធី Gallery Walk និង Think-Pair-Share ក្នុងថ្នាក់',
        fileType: 'note',
        fileSize: 'កំណត់ត្រា',
        grade: 'គ្រប់កម្រិតថ្នាក់',
        subject: 'យុទ្ធវិធីបង្រៀន',
        notes:
          '១. បែងចែកសិស្សជាក្រុម ៤–៦ នាក់ ដោយចែកសន្លឹកកិច្ចការ និងក្រដាសផ្ទាំងធំ A1។\n២. សិស្សពិភាក្សាដោះស្រាយ ១០–១៥ នាទី រួចបិទលទ្ធផលលើជញ្ជាំង។\n៣. ក្រុមនីមួយៗដើរទស្សនា និងផ្តល់មតិកែលម្អតាមស្ថានីយ រួចគ្រូសំយោគចំណុចគន្លឹះ។',
        createdAt: '២០២៥-០៦-០១',
        isOfficial: true,
      },
    ],
  },

  // ==================== ក្រុមទី ២៖ ថតឯកសារធ្វើវិញ្ញាសាសម្រាប់ប្រឡង ====================
  {
    id: EXAM_AUTO_FOLDER_IDS.paper,
    name: '១. វិញ្ញាសាប្រឡង (រក្សាទុកអូតូ)',
    domain: 'exam_prep',
    description:
      'ថតរក្សាទុកឯកសារវិញ្ញាសាប្រឡង (.docx ទម្រង់ A4 បញ្ឈរ + រូបមន្ត MathType) ដោយស្វ័យប្រវត្តិក្រោយពេល Upload ឬបង្កើតវិញ្ញាសា។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គណិត · រូប · គីមី',
    accent: 'navy',
    isDefault: true,
    createdAt: '២០២៦-០១-០១',
    files: [],
  },
  {
    id: EXAM_AUTO_FOLDER_IDS.answer,
    name: '២. ចម្លើយ & អត្រាកំណែ (រក្សាទុកអូតូ)',
    domain: 'exam_prep',
    description:
      'ថតរក្សាទុកឯកសារអត្រាកំណែ និងចម្លើយលម្អិត (.docx មានដំណោះស្រាយជំហាន ប្រអប់ចម្លើយ និងក្រាបកោនិក) ដោយស្វ័យប្រវត្តិ។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គណិត · រូប · គីមី',
    accent: 'emerald',
    isDefault: true,
    createdAt: '២០២៦-០១-០១',
    files: [],
  },
  {
    id: EXAM_AUTO_FOLDER_IDS.cards,
    name: '៣. ប័ណ្ណសំណួរ (រក្សាទុកអូតូ)',
    domain: 'exam_prep',
    description:
      'ថតរក្សាទុកឯកសារប័ណ្ណសំណួរស្តង់ដា MoEYS (.docx ភ្ជាប់កម្រិត Bloom ពិន្ទុ និងអត្រាកំណែតាមលំហាត់នីមួយៗ) ដោយស្វ័យប្រវត្តិ។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គណិត · រូប · គីមី',
    accent: 'amber',
    isDefault: true,
    createdAt: '២០២៦-០១-០១',
    files: [],
  },
  {
    id: EXAM_AUTO_FOLDER_IDS.blueprint,
    name: '៤. គម្រោងលម្អិតវិញ្ញាសា (រក្សាទុកអូតូ)',
    domain: 'exam_prep',
    description:
      'ថតរក្សាទុកតារាងគម្រោងលម្អិតវិញ្ញាសា ១១ ជួរឈរ (.docx ទម្រង់ A4 ផ្តេក MoEYS) ដោយស្វ័យប្រវត្តិ។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គណិត · រូប · គីមី',
    accent: 'rose',
    isDefault: true,
    createdAt: '២០២៦-០១-០១',
    files: [],
  },
  {
    id: 'folder-exam-pisa-official',
    name: 'ឯកសារតេស្ត PISA ផ្លូវការ (MoEYS EQID / ADB / GEIP)',
    domain: 'exam_prep',
    description:
      'ប្រមូលផ្តុំឯកសារ PDF ផ្លូវការរបស់នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID) សេចក្តីណែនាំលេខ ០៥ និងសំណួរគំរូ PISA ២០២៥។',
    grade: 'ថ្នាក់ទី៧ – ទី១១',
    subject: 'គណិត · វិទ្យាសាស្ត្រ · អំណាន',
    accent: 'amber',
    isDefault: true,
    createdAt: '២០២៥-០៦-០៤',
    files: [
      {
        id: 'wf-official-pisa-eqid-2025',
        title: 'សំណួរតេស្ត PISA និងសេចក្តីណែនាំលេខ ០៥ អយក.សណន (MoEYS EQID ២០២៥)',
        fileType: 'pdf',
        fileName: 'MoEYS_EQID_PISA_Item_Development_2025.pdf',
        fileSize: '៤១ ទំព័រ (PDF)',
        fileUrl: '/assets/aistudio/1PISA_Item_development_69a1508e.pdf',
        grade: 'ថ្នាក់ទី៧ – ទី១១',
        subject: 'គណិត · វិទ្យាសាស្ត្រ · អំណាន',
        notes: 'ក្របខណ្ឌវាយតម្លៃ PISA ២០២២ តារាងកម្រិតពិន្ទុ ១គ–៦ និងសំណួរគំរូផ្លូវការ (អត្រាប្តូរប្រាក់ ការដើរ មាឌគូប អាចម៍ផ្កាយ ភ្លៀងអាស៊ីត)។',
        createdAt: '២០២៥-០៦-០៤',
        isOfficial: true,
      },
      {
        id: 'wf-official-pisa-adb-2025',
        title: 'ការអភិវឌ្ឍសំណួរតេស្ត PISA និងលទ្ធផលអប់រំកម្ពុជា ២០១៧–២០២២ (EQID / ADB)',
        fileType: 'pdf',
        fileName: 'MoEYS_ADB_PISA_Item_Development_2025.pdf',
        fileSize: '៤៥ ទំព័រ (PDF)',
        fileUrl: '/assets/aistudio/1PISA_Item_development_ADB_00d45e75.pdf',
        grade: 'ថ្នាក់ទី៧ – ទី១២',
        subject: 'វិទ្យាសាស្ត្រទូទៅ',
        notes: 'វិភាគលទ្ធផលប្រឡងបាក់ឌុប ២០១៤–២០២៤ ប្រៀបធៀប PISA-D ២០១៧ ធៀប PISA ២០២២ និងការតាក់តែងតារាងគម្រោងតេស្ត។',
        createdAt: '២០២៥-០៦-០៤',
        isOfficial: true,
      },
      {
        id: 'wf-official-pisa-reading-2025',
        title: 'ឯកសារជំនួយស្មារតី សំណួរតេស្តគំរូ PISA — អំណាន (MoEYS មិថុនា ២០២៥)',
        fileType: 'pdf',
        fileName: 'MoEYS_GEIP_Reading_PISA_Sample_Items_June_2025.pdf',
        fileSize: '៨២ ទំព័រ (PDF)',
        fileUrl: '/assets/aistudio/1Reading-PISA-Sample-Items_d76939ab.pdf',
        grade: 'ថ្នាក់ទី៧ – ទី១១',
        subject: 'អំណាន / ភាសាខ្មែរ',
        notes: 'សៀវភៅជំនួយស្មារតីផ្លូវការ ៨ អត្ថបទគំរូអំណាន PISA ពេញលេញ ជាមួយមគ្គុទ្ទេសក៍ដាក់ពិន្ទុ OECD។',
        createdAt: '២០២៥-០៦-០៤',
        isOfficial: true,
      },
    ],
  },
  {
    id: 'folder-exam-monthly-semester',
    name: 'វិញ្ញាសាប្រចាំខែ & ប្រឡងឆមាស (ថ្នាក់ទី៧–ទី១២)',
    domain: 'exam_prep',
    description:
      'សម្រាប់ដាក់ឯកសារវិញ្ញាសាប្រឡងប្រចាំខែ ប្រឡងឆមាសទី១ ឆមាសទី២ វិញ្ញាសាឌីប្លូម និងវិញ្ញាសាបាក់ឌុប (វិទ្យាសាស្ត្រ & សង្គម)។',
    grade: 'ថ្នាក់ទី៧ – ទី១២',
    subject: 'គណិត · រូប · គីមី',
    accent: 'navy',
    isDefault: true,
    createdAt: '២០២៥-០៦-០១',
    files: [
      {
        id: 'wf-note-exam-standards',
        title: 'ស្តង់ដាពិន្ទុ និងរយៈពេលប្រឡង MoEYS (ថ្នាក់ទី៧–ទី១២)',
        fileType: 'note',
        fileSize: 'កំណត់ត្រា',
        grade: 'ថ្នាក់ទី៧ – ទី១២',
        subject: 'គណិត · រូប · គីមី',
        notes:
          '• ថ្នាក់ទី១១–១២ (វិទ្យាសាស្ត្រ — គណិតវិទ្យា)៖ ឆមាស/បាក់ឌុប ១២៥ ពិន្ទុ (១៥០ នាទី) · ប្រចាំខែ ៧៥ ពិន្ទុ (៩០ នាទី)\n• ថ្នាក់ទី១១–១២ (សង្គម — គណិតវិទ្យា)៖ ៧៥ ពិន្ទុ (៩០ នាទី)\n• រូបវិទ្យា / គីមីវិទ្យា វិទ្យាសាស្ត្រ៖ ៧៥ ពិន្ទុ (៩០ នាទី) · សង្គម៖ ៥០ ពិន្ទុ (៦០ នាទី)\n• ថ្នាក់ទី៧–៩ (អនុវិទ្យាល័យ)៖ ប្រចាំខែ ៥០ ពិន្ទុ (៦០ នាទី) · ឆមាស ១០០ ពិន្ទុ (៩០–១២០ នាទី)',
        createdAt: '២០២៥-០៦-០១',
        isOfficial: true,
      },
    ],
  },
  {
    id: 'folder-exam-blueprint-rubrics',
    name: 'តារាងគម្រោងលម្អិត (Blueprint) អត្រាកំណែ & ប័ណ្ណសំណួរ',
    domain: 'exam_prep',
    description:
      'ផ្ទុកតារាងកំណត់គម្រោងវិញ្ញាសា ១១ ជួរឈរ ប័ណ្ណសំណួរ Bloom ៦ កម្រិត និងអត្រាកំណែលម្អិតសម្រាប់ក្រុមបច្ចេកទេស។',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'គ្រប់មុខវិជ្ជា',
    accent: 'rose',
    isDefault: true,
    createdAt: '២០២៥-០៦-០១',
    files: [
      {
        id: 'wf-note-blueprint-ratios',
        title: 'សមាមាត្រកម្រិតលំបាកស្តង់ដា MoEYS & ជម្រើសបែងចែកសំណួរ',
        fileType: 'note',
        fileSize: 'កំណត់ត្រា',
        grade: 'គ្រប់កម្រិតថ្នាក់',
        subject: 'គរុកោសល្យស្តង់ដារ',
        notes:
          '• ស្តង់ដា MoEYS ទូទៅ៖ ងាយ ៣០% · មធ្យម ៥០% · លំបាក ២០%\n• សាលារៀនជំនាន់ថ្មី (NGS)៖ ងាយ ២០% · មធ្យម ៤៥% · លំបាក ៣៥%\n• ឯកសារប្រឡងពេញលេញទាំង ៤៖ (១) វិញ្ញាសា (២) អត្រាកំណែ (៣) តារាងគម្រោងលម្អិត (៤) ប័ណ្ណសំណួរ។',
        createdAt: '២០២៥-០៦-០១',
        isOfficial: true,
      },
    ],
  },
];

/**
 * Loads saved workspace folders from localStorage, ensuring default folders exist.
 */
export function loadWorkspaceFolders(): WorkspaceFolder[] {
  if (typeof window === 'undefined') return DEFAULT_WORKSPACE_FOLDERS;
  try {
    const raw = localStorage.getItem(FOLDERS_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_FOLDERS;
    const parsed = JSON.parse(raw) as WorkspaceFolder[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_WORKSPACE_FOLDERS;
    }
    // Ensure any newly introduced default official folders exist without overwriting user edits
    const existingIds = new Set(parsed.map((f) => f.id));
    const missingAutoExam = DEFAULT_WORKSPACE_FOLDERS.filter(
      (def) =>
        Object.values(EXAM_AUTO_FOLDER_IDS).includes(def.id) &&
        !existingIds.has(def.id)
    );
    const missingOtherDefaults = DEFAULT_WORKSPACE_FOLDERS.filter(
      (def) =>
        !Object.values(EXAM_AUTO_FOLDER_IDS).includes(def.id) &&
        !existingIds.has(def.id)
    );
    if (missingAutoExam.length === 0 && missingOtherDefaults.length === 0) {
      return parsed;
    }
    // Insert the 4 auto-archive exam folders right before the first exam_prep folder so they appear at the top
    const firstExamIdx = parsed.findIndex((f) => f.domain === 'exam_prep');
    const merged = [...parsed];
    if (missingAutoExam.length > 0) {
      if (firstExamIdx >= 0) {
        merged.splice(firstExamIdx, 0, ...missingAutoExam);
      } else {
        merged.push(...missingAutoExam);
      }
    }
    if (missingOtherDefaults.length > 0) {
      merged.push(...missingOtherDefaults);
    }
    return merged;
  } catch {
    return DEFAULT_WORKSPACE_FOLDERS;
  }
}

export function saveWorkspaceFolders(folders: WorkspaceFolder[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders));
  } catch {
    // ignore quota error
  }
}

export async function saveWorkspaceFileBinary(
  fileId: string,
  dataUrl: string,
  fileName?: string
): Promise<boolean> {
  return saveFileToIndexedDB(`wf-bin-${fileId}`, dataUrl, fileName);
}

export async function loadWorkspaceFileBinary(fileId: string): Promise<string | null> {
  return getFileFromIndexedDB(`wf-bin-${fileId}`);
}

export async function deleteWorkspaceFileBinary(fileId: string): Promise<boolean> {
  return deleteFileFromIndexedDB(`wf-bin-${fileId}`);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function formatByteSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB (.docx)`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB (.docx)`;
}

/**
 * Automatically generates all 4 Word (.docx) documents for an ExamPackage
 * (វិញ្ញាសា, ចម្លើយ, ប័ណ្ណសំណួរ, គម្រោងលម្អិត) and saves each into its
 * own dedicated functional folder with binaries persisted in IndexedDB.
 */
export async function autoArchiveExamPackageToFolders(pkg: ExamPackage): Promise<{
  savedCount: number;
  folderIds: Record<ExamAutoDocTab, string>;
}> {
  if (typeof window === 'undefined') {
    return { savedCount: 0, folderIds: EXAM_AUTO_FOLDER_IDS };
  }

  const exporter = await import('@/lib/export-exam-docx');
  const [paperRes, answerRes, cardsRes, blueprintRes] = await Promise.all([
    exporter.generateExamPaperDocxBlob(pkg),
    exporter.generateAnswerKeyDocxBlob(pkg),
    exporter.generateQuestionCardsDocxBlob(pkg),
    exporter.generateBlueprintDocxBlob(pkg),
  ]);

  const dateStr = new Date().toISOString().slice(0, 10);
  const metaSummary = `${toKhmerDigits(pkg.items.length)} សំណួរ • ${toKhmerDigits(pkg.metadata.totalScore)} ពិន្ទុ • ${toKhmerDigits(pkg.metadata.durationMinutes)} នាទី`;

  const entries: {
    tab: ExamAutoDocTab;
    folderId: string;
    title: string;
    notes: string;
    blob: Blob;
    fileName: string;
  }[] = [
    {
      tab: 'paper',
      folderId: EXAM_AUTO_FOLDER_IDS.paper,
      title: `វិញ្ញាសា — ${pkg.title}`,
      notes: `ឯកសារវិញ្ញាសាប្រឡង (A4 បញ្ឈរ) រក្សាទុកអូតូ • ${metaSummary}`,
      blob: paperRes.blob,
      fileName: paperRes.fileName,
    },
    {
      tab: 'answer',
      folderId: EXAM_AUTO_FOLDER_IDS.answer,
      title: `ចម្លើយ & អត្រាកំណែ — ${pkg.title}`,
      notes: `ឯកសារអត្រាកំណែ និងចម្លើយលម្អិត (មានរូបមន្ត MathType ប្រអប់ចម្លើយ និងក្រាប) រក្សាទុកអូតូ • ${metaSummary}`,
      blob: answerRes.blob,
      fileName: answerRes.fileName,
    },
    {
      tab: 'cards',
      folderId: EXAM_AUTO_FOLDER_IDS.cards,
      title: `ប័ណ្ណសំណួរ — ${pkg.title}`,
      notes: `ឯកសារប័ណ្ណសំណួរ MoEYS ទាំង ${toKhmerDigits(pkg.items.length)} ប័ណ្ណ រក្សាទុកអូតូ • ${metaSummary}`,
      blob: cardsRes.blob,
      fileName: cardsRes.fileName,
    },
    {
      tab: 'blueprint',
      folderId: EXAM_AUTO_FOLDER_IDS.blueprint,
      title: `គម្រោងលម្អិត (១១ ជួរឈរ) — ${pkg.title}`,
      notes: `តារាងកំណត់គម្រោងវិញ្ញាសា A4 ផ្តេក (Bloom & សមាមាត្រពិន្ទុ) រក្សាទុកអូតូ • ${metaSummary}`,
      blob: blueprintRes.blob,
      fileName: blueprintRes.fileName,
    },
  ];

  // Store all 4 binary .docx files into IndexedDB
  const preparedFiles: { folderId: string; file: WorkspaceFolderFile }[] = [];
  for (const entry of entries) {
    const fileId = `wf-exam-${entry.tab}-${pkg.id}`;
    const dataUrl = await blobToDataUrl(entry.blob);
    const storedInDb = await saveWorkspaceFileBinary(fileId, dataUrl, entry.fileName);
    preparedFiles.push({
      folderId: entry.folderId,
      file: {
        id: fileId,
        title: entry.title,
        fileType: 'doc',
        fileName: entry.fileName,
        fileSize: formatByteSize(entry.blob.size),
        hasIndexedDbFile: storedInDb,
        grade: pkg.metadata.grade,
        subject: pkg.metadata.subject,
        notes: entry.notes,
        createdAt: dateStr,
        examPackageId: pkg.id,
        examDocTab: entry.tab,
        autoArchived: true,
      },
    });
  }

  // Upsert into the 4 respective folders in localStorage
  const currentFolders = loadWorkspaceFolders();
  const updatedFolders = currentFolders.map((folder) => {
    const match = preparedFiles.find((p) => p.folderId === folder.id);
    if (!match) return folder;
    const withoutDup = folder.files.filter((f) => f.id !== match.file.id);
    return {
      ...folder,
      files: [match.file, ...withoutDup],
    };
  });

  saveWorkspaceFolders(updatedFolders);
  return {
    savedCount: preparedFiles.length,
    folderIds: EXAM_AUTO_FOLDER_IDS,
  };
}

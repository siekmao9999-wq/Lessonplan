export interface TeacherInfo {
  teacherName: string;
  phoneNumber?: string;
  schoolName: string;
  schoolLogoUrl?: string; // LOGO សាលា (អាច Upload បាន ឬប្តូរបាន)
  academicYear?: string;
  headOfTechnicalTeam?: string;
  principalName?: string;
  date: string;
  lunarDateKhmer?: string; // ថ្ងៃខ្មែរបុរាណ ឧ. ធ្វើនៅថ្ងៃពុធ ៩រោច ខែអស្សុជ ឆ្នាំមមី ពុទ្ធស័ករាជ ២៥៧០
}

export type DifficultyLevel = 'easy' | 'medium' | 'advanced';

export interface LessonGeneralInfo {
  subject: string;
  grade: string;
  chapter: string;
  lessonTitle: string;
  subTopic: string;
  duration: string;
  methodology: string;
  strategy: string;
  difficultyLevel?: DifficultyLevel;
}

export interface LessonObjectives {
  knowledge: string[];
  skills: string[];
  attitude: string[];
}

export interface TeachingMaterials {
  teacherMaterials: string[];
  studentMaterials: string[];
}

export interface StepItem {
  time: string;
  content: string;
  teacherActivity: string;
  studentActivity: string;
  exercises?: string[]; // លំហាត់រំឭក (ជំហានទី២) ឬ លំហាត់ពង្រឹង (ជំហានទី៤)
  imageUrl?: string; // រូបភាពដ្យាក្រាម/ឧបទេសប្រចាំជំហាន
  imageCaption?: string;
}

export interface Step3Exercise {
  id?: string;
  title: string; // ឧ. "លំហាត់ទី១", "លំហាត់ទី២", "លំហាត់ទី៣ (បែប PISA)"
  question: string;
  isPisa?: boolean; // សម្គាល់លំហាត់ស្តង់ដារ PISA
  solutionHint?: string; // ការណែនាំដំណោះស្រាយ
}

export interface Step3Activity {
  activityTitle: string;
  time: string;
  content: string;
  teacherActivity: string;
  studentActivity: string;
  exercise?: Step3Exercise; // លំហាត់ភ្ជាប់ក្នុងសកម្មភាព
  imageUrl?: string; // រូបភាពប្រចាំសកម្មភាព
  imageCaption?: string;
}

export interface LessonSteps {
  step1: StepItem; // រដ្ឋបាលថ្នាក់
  step2: StepItem; // រំឭកមេរៀនចាស់ (មានលំហាត់ ១ ឬ ២)
  step3: Step3Activity[]; // មេរៀនថ្មី (មានសកម្មភាពលម្អិត)
  step3Exercises?: Step3Exercise[]; // លំហាត់ ១, ២, ៣ (រួមទាំង PISA) នៃជំហានទី៣
  step3ImageUrl?: string; // រូបភាពរួមនៃជំហានទី៣
  step3ImageCaption?: string;
  step4: StepItem; // ពង្រឹងចំណេះដឹង (មានលំហាត់ ១ ឬ ២)
  step5: StepItem; // កិច្ចការផ្ទះ និងបណ្តាំផ្ញើ
}

export interface LessonAssessment {
  diagnostic: string;
  formative: string;
  summative: string;
}

export type LessonDocumentCategory =
  | 'textbook'
  | 'worksheet'
  | 'slide'
  | 'media'
  | 'curriculum'
  | 'reference'
  | 'other';

export interface LessonDocumentItem {
  id: string;
  title: string; // ឈ្មោះឯកសារ
  category: LessonDocumentCategory;
  categoryLabel?: string;
  fileType: 'pdf' | 'doc' | 'sheet' | 'slide' | 'image' | 'link' | 'note';
  fileUrl?: string; // តំណភ្ជាប់ ឬ Data URL
  fileName?: string;
  fileSize?: string;
  description?: string;
  createdAt?: string;
  uploadedAt?: string;
}

export interface LessonDocumentFolder {
  id?: string;
  folderName: string; // ឈ្មោះ folder (ឧ. "ថតឯកសារមេរៀន៖ រង្វាស់មុំក្នុងរង្វង់")
  description?: string;
  documents: LessonDocumentItem[];
}

export interface LessonPlanData {
  id?: string;
  teacherInfo: TeacherInfo;
  generalInfo: LessonGeneralInfo;
  objectives: LessonObjectives;
  materials: TeachingMaterials;
  documentFolder?: LessonDocumentFolder; // ថតឯកសារមេរៀន និងធនធានភ្ជាប់
  steps: LessonSteps;
  assessment: LessonAssessment;
  selfReflection?: string;
  updatedAt?: string;
}

export interface PresetItem {
  id: string;
  name: string;
  category: 'skun_ngs' | 'primary' | 'lower_secondary' | 'upper_secondary';
  school: string;
  subject: string;
  grade: string;
  description: string;
  data: LessonPlanData;
}

export interface GenerateLessonRequest {
  teacherInfo: TeacherInfo;
  generalInfo: LessonGeneralInfo;
  additionalNotes?: string;
}

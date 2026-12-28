export interface LessonReferenceFile {
  name: string;
  type: 'pdf' | 'doc' | 'slide' | 'guide';
  size: string;
  page?: string;
  url?: string;
}

export interface CurriculumLesson {
  id: string;
  chapter: string;
  lessonTitle: string;
  subTopic: string;
  subTopicsList?: string[];
  keyConcepts?: string[];
  suggestedMaterials?: string[];
  gradeLevel?: string;
  subject?: string;
  semester?: 1 | 2;
  referenceFile?: LessonReferenceFile;
  objectives?: {
    knowledge: string[];
    skills: string[];
    attitude: string[];
  };
}


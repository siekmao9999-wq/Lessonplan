import { Step3Exercise } from '@/types/lesson-plan';

export interface Math7LessonBlueprint {
  id: string;
  lessonNumber: number;
  part: 'algebra' | 'geometry';
  chapter: string;
  lessonTitle: string;
  shortName: string;
  subTopic: string;
  pageRange: string;
  ngsSchedule: string;
  hoursInfo: string;
  methodology: string;
  strategy: string;
  description: string;
  objectives: {
    knowledge: string[];
    skills: string[];
    attitude: string[];
  };
  teacherMaterials: string[];
  studentMaterials: string[];
  step2: {
    content: string;
    teacherActivity: string;
    studentActivity: string;
    exercises: string[];
  };
  activities: {
    activityTitle: string;
    time: string;
    content: string;
    teacherActivity: string;
    studentActivity: string;
    exercise: Step3Exercise;
  }[];
  step4: {
    content: string;
    teacherActivity: string;
    studentActivity: string;
    exercises: string[];
  };
  step5: {
    content: string;
    teacherActivity: string;
    studentActivity: string;
    exercises: string[];
  };
}

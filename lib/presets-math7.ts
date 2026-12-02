import { LessonPlanData, LessonAssessment, PresetItem, LessonDocumentFolder } from '@/types/lesson-plan';
import { getStepIllustrations } from '@/lib/step-illustrations';
import { Math7LessonBlueprint } from './presets-math7-types';
import { MATH_7_ALGEBRA_BLUEPRINTS } from './presets-math7-algebra';
import { MATH_7_GEOMETRY_BLUEPRINTS } from './presets-math7-geometry';

const BASE_TEACHER = {
  teacherName: 'លោកគ្រូ សៀក ម៉ៅ',
  phoneNumber: '012 889 900',
  schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS)',
  academicYear: '២០២៦ - ២០២៧',
  headOfTechnicalTeam: 'ប៉ាង គឹមស្រ៊ុន',
  principalName: 'សេង ហុង',
  date: 'ឆ្នាំសិក្សា ២០២៦ - ២០២៧',
};

const BASE_ASSESSMENT: LessonAssessment = {
  diagnostic: 'ស្ទង់ចំណេះដឹងមូលដ្ឋានតាមរយៈសំណួររំឭកមេរៀនចាស់ (ជំហានទី២) និងការឆ្លើយលើក្តារឆ្នួនរហ័ស',
  formative: 'សង្កេតការចូលរួមពិភាក្សាជាក្រុម ការអនុវត្តលំហាត់ប្រតិបត្តិតាមសៀវភៅពុម្ព (ជំហានទី៣) និងការកែលំហាត់លើក្តារខៀន',
  summative: 'វាយតម្លៃលទ្ធផលសិក្សាតាមរយៈលំហាត់ពង្រឹងចំណេះដឹង ៤ កម្រិត (ជំហានទី៤) និងកិច្ចការផ្ទះប្រចាំមេរៀន (ជំហានទី៥)',
};

const BASE_REFLECTION =
  'សិស្សានុសិស្សភាគច្រើនយល់ច្បាស់ពីខ្លឹមសារមេរៀនតាមសៀវភៅពុម្ព MoEYS និងអាចដោះស្រាយលំហាត់ប្រតិបត្តិបានត្រឹមត្រូវ។ គ្រូបន្តតាមដាន និងជួយពង្រឹងសិស្សរៀនយឺតលើការគណនា និងការសង់រូបធរណីមាត្រ។';

export const GRADE7_TEXTBOOK_PDF_URL = '/assets/aistudio/___________________8f538e7d.pdf';
export const GRADE7_NGS_SYLLABUS_PDF_URL = '/assets/aistudio/___________________NGS______-_____ABC_d323b22d.pdf';

function buildDocumentFolder(bp: Math7LessonBlueprint): LessonDocumentFolder {
  return {
    id: `folder-${bp.id}`,
    folderName: `ឯកសារយោង៖ ${bp.lessonTitle} (${bp.pageRange})`,
    description: `សៀវភៅពុម្ពផ្លូវការ MoEYS ២០២០ (${bp.pageRange}) និងកម្មវិធីសិក្សាលម្អិត ថ្នាក់ទី៧ (NGS) វិទ្យាល័យ ហ៊ុន សែន ស្គន់ — ${bp.ngsSchedule}`,
    documents: [
      {
        id: `doc-textbook-${bp.id}`,
        title: `សៀវភៅពុម្ព គណិតវិទ្យា ថ្នាក់ទី៧ (MoEYS ២០២០) — ${bp.pageRange}`,
        category: 'curriculum',
        categoryLabel: 'សៀវភៅពុម្ពផ្លូវការ',
        fileType: 'pdf',
        fileName: 'សៀវភៅពុម្ពទី៧_២០២០.pdf',
        fileSize: '២២៤ ទំព័រ',
        fileUrl: GRADE7_TEXTBOOK_PDF_URL,
        description: `សៀវភៅសិក្សាគោល គណិតវិទ្យា ថ្នាក់ទី៧ បោះពុម្ពលើកទី ១៤ ឆ្នាំ ២០២០ (២២ មេរៀន) — មើល ${bp.pageRange}`,
        createdAt: '2026-11-27',
      },
      {
        id: `doc-ngs-syllabus-${bp.id}`,
        title: 'កម្មវិធីសិក្សាលម្អិត គណិតវិទ្យា ថ្នាក់ទី៧ (NGS) ២០២៦–២០២៧',
        category: 'curriculum',
        categoryLabel: 'កម្មវិធីសិក្សា NGS',
        fileType: 'pdf',
        fileName: 'កម្មវិធីសិក្សាទី៧_NGS_2026-2027_ABC.pdf',
        fileSize: '១៩០ ម៉ោង/ឆ្នាំ',
        fileUrl: GRADE7_NGS_SYLLABUS_PDF_URL,
        description: `កម្មវិធីសិក្សាលម្អិត វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (លោកគ្រូ សៀក ម៉ៅ · ៥ ម៉ោង/សប្ដាហ៍៖ ពិជគណិត ៣ ម៉ោង + ធរណីមាត្រ ២ ម៉ោង) — កាលវិភាគ៖ ${bp.ngsSchedule}`,
        createdAt: '2026-11-27',
      },
    ],
  };
}

function buildPresetFromBlueprint(bp: Math7LessonBlueprint): PresetItem {
  const illustrations = getStepIllustrations(
    'គណិតវិទ្យា',
    bp.subTopic,
    bp.lessonTitle,
    bp.chapter
  );

  const partLabel = bp.part === 'algebra' ? 'ពិជគណិត' : 'ធរណីមាត្រ';

  const planData: LessonPlanData = {
    id: bp.id,
    teacherInfo: BASE_TEACHER,
    generalInfo: {
      subject: 'គណិតវិទ្យា',
      grade: 'ថ្នាក់ទី៧',
      chapter: bp.chapter,
      lessonTitle: `${bp.lessonTitle} (${bp.pageRange})`,
      subTopic: `${bp.subTopic} · កាលវិភាគ NGS៖ ${bp.ngsSchedule}`,
      duration: bp.hoursInfo,
      methodology: bp.methodology,
      strategy: bp.strategy,
    },
    objectives: bp.objectives,
    materials: {
      teacherMaterials: bp.teacherMaterials,
      studentMaterials: bp.studentMaterials,
    },
    documentFolder: buildDocumentFolder(bp),
    steps: {
      step1: {
        time: '២ នាទី',
        content: `រដ្ឋបាលថ្នាក់៖ ពិនិត្យអវត្តមាន អនាម័យ សណ្ដាប់ធ្នាប់ និងត្រៀមសៀវភៅពុម្ពគណិតវិទ្យាថ្នាក់ទី៧ (${bp.pageRange})`,
        teacherActivity: `• ស្វាគមន៍សិស្ស ពិនិត្យវត្តមាន និងអនាម័យថ្នាក់រៀន\n• ណែនាំសិស្សបើកសៀវភៅពុម្ពគណិតវិទ្យាថ្នាក់ទី៧ ${bp.pageRange}`,
        studentActivity: '• ឈរគោរពលោកគ្រូ ប្រធានថ្នាក់រាយការណ៍វត្តមាន\n• បើកសៀវភៅពុម្ព និងត្រៀមសម្ភារសិក្សាលើតុ',
        imageUrl: illustrations.step1.url,
        imageCaption: illustrations.step1.caption,
      },
      step2: {
        time: '៥ នាទី',
        content: bp.step2.content,
        teacherActivity: bp.step2.teacherActivity,
        studentActivity: bp.step2.studentActivity,
        exercises: bp.step2.exercises,
        imageUrl: illustrations.step2.url,
        imageCaption: illustrations.step2.caption,
      },
      step3Exercises: bp.activities.map((act) => act.exercise),
      step3: bp.activities.map((act, idx) => ({
        activityTitle: act.activityTitle,
        time: act.time,
        content: act.content,
        teacherActivity: act.teacherActivity,
        studentActivity: act.studentActivity,
        exercise: act.exercise,
        ...(idx === 0
          ? {
              imageUrl: illustrations.step3.url,
              imageCaption: `${bp.lessonTitle} (${bp.pageRange})`,
            }
          : {}),
      })),
      step3ImageUrl: illustrations.step3.url,
      step3ImageCaption: `${bp.lessonTitle} — ${bp.pageRange}`,
      step4: {
        time: '១០ នាទី',
        content: bp.step4.content,
        teacherActivity: bp.step4.teacherActivity,
        studentActivity: bp.step4.studentActivity,
        exercises: bp.step4.exercises,
      },
      step5: {
        time: '៣ នាទី',
        content: bp.step5.content,
        teacherActivity: bp.step5.teacherActivity,
        studentActivity: bp.step5.studentActivity,
        exercises: bp.step5.exercises,
        imageUrl: illustrations.step5.url,
        imageCaption: illustrations.step5.caption,
      },
    },
    assessment: BASE_ASSESSMENT,
    selfReflection: BASE_REFLECTION,
  };

  return {
    id: bp.id,
    category: 'lower_secondary',
    school: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS)',
    name: `គណិតវិទ្យា ថ្នាក់ទី៧ (${partLabel}) — ${bp.shortName}`,
    subject: 'គណិតវិទ្យា',
    grade: 'ថ្នាក់ទី៧',
    description: bp.description,
    data: planData,
  };
}

const ALL_GRADE7_BLUEPRINTS: Math7LessonBlueprint[] = [
  ...MATH_7_ALGEBRA_BLUEPRINTS,
  ...MATH_7_GEOMETRY_BLUEPRINTS,
];

export const MATH_7_PRESETS: PresetItem[] = ALL_GRADE7_BLUEPRINTS.map(buildPresetFromBlueprint);

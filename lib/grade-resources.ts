export interface GradeResourceItem {
  id: string;
  grade: string; // 'ថ្នាក់ទី៧' | 'ថ្នាក់ទី៨' | 'ថ្នាក់ទី៩' | 'ថ្នាក់ទី១០' | 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ' | 'ថ្នាក់ទី១១ សង្គម' | 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ' | 'ថ្នាក់ទី១២ សង្គម' | 'បឋមសិក្សា' | 'គ្រប់កម្រិតថ្នាក់'
  subject: string;
  type: 'textbook' | 'sample_plan' | 'teacher_guide' | 'exercise_bank' | 'custom_upload';
  title: string;
  publisher: string;
  fileSize: string;
  fileType: 'pdf' | 'doc' | 'slide' | 'link' | 'image' | 'sheet';
  fileName?: string;
  fileData?: string; // Base64 data URI or blob URL for direct download/viewing
  fileUrl?: string;
  hasLocalFile?: boolean;
  uploadedAt?: string;
  teachingNotes?: string;
  description: string;
  pageCount?: number;
  year?: string;
  samplePlanId?: string; // links to preset if available
  sampleContent?: {
    chapters: string[];
    objectivesSummary: string[];
    sampleExercises: string[];
    pedagogicalTips: string[];
  };
}

export const MOEYS_GRADE_RESOURCES: GradeResourceItem[] = [
  // ==================== ថ្នាក់ទី ៧ (Grade 7) ====================
  {
    id: 'res-g7-math',
    grade: 'ថ្នាក់ទី៧',
    subject: 'គណិតវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅពុម្ព គណិតវិទ្យា ថ្នាក់ទី៧ (MoEYS ២០២០ · ២២ មេរៀន)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា (បោះពុម្ពលើកទី ១៤ · ISBN 9-789-995-000-806)',
    fileSize: 'PDF ពេញលេញ',
    fileType: 'pdf',
    fileName: 'សៀវភៅពុម្ពទី៧_២០២០.pdf',
    fileUrl: '/assets/aistudio/___________________8f538e7d.pdf',
    pageCount: 224,
    year: '២០២០',
    samplePlanId: 'lower-math-7-l01-whole-numbers',
    description: 'សៀវភៅពុម្ពផ្លូវការក្រសួងអប់រំ យុវជន និងកីឡា សម្រាប់គណិតវិទ្យាថ្នាក់ទី៧ មាន ២២ មេរៀន (ផ្នែកពិជគណិត មេរៀនទី១–១១ និងធរណីមាត្រ ប្រូបាប ក្រាប មេរៀនទី១២–២២)។',
    sampleContent: {
      chapters: [
        'មេរៀនទី ១៖ ចំនួនគត់ (ទំព័រ ១–១៤)',
        'មេរៀនទី ២៖ តួចែកនិងពហុគុណ (ទំព័រ ១៥–២៤)',
        'មេរៀនទី ៣៖ ចំនួនគត់រ៉ឺឡាទីប (ទំព័រ ២៥–៤០)',
        'មេរៀនទី ៤៖ ប្រភាគ (ទំព័រ ៤១–៥២)',
        'មេរៀនទី ៥៖ ចំនួនទសភាគ (ទំព័រ ៥៣–៦២)',
        'មេរៀនទី ៦៖ ភាគរយ (ទំព័រ ៦៣–៧២)',
        'មេរៀនទី ៧៖ រង្វាស់រង្វាល់ (ទំព័រ ៧៣–៨០)',
        'មេរៀនទី ៨៖ កន្សោមពីជគណិត (ទំព័រ ៨១–៩០)',
        'មេរៀនទី ៩៖ សមីការដឺក្រេទីមួយមានមួយអញ្ញាត (ទំព័រ ៩១–១០០)',
        'មេរៀនទី ១០៖ វិសមភាព (ទំព័រ ១០១–១០៦)',
        'មេរៀនទី ១១៖ ផលធៀបនិងសមាមាត្រ (ទំព័រ ១០៧–១១៦)',
        'មេរៀនទី ១២៖ សញ្ញាណដំបូងនៃរូបធរណីមាត្រ (ទំព័រ ១១៧–១២៦)',
        'មេរៀនទី ១៣៖ មុំ (ទំព័រ ១២៧–១៣៨)',
        'មេរៀនទី ១៤៖ បន្ទាត់ស្រប បន្ទាត់កែង (ទំព័រ ១៣៩–១៥០)',
        'មេរៀនទី ១៥៖ រូបធរណីមាត្រដែលមានវិមាត្រពីរ (ទំព័រ ១៥១–១៦៦)',
        'មេរៀនទី ១៦៖ បរិមាត្រនិងផ្ទៃក្រឡាពហុកោណ (ទំព័រ ១៦៧–១៧៦)',
        'មេរៀនទី ១៧៖ រង្វង់ (ទំព័រ ១៧៧–១៨៤)',
        'មេរៀនទី ១៨៖ មាឌនិងផ្ទៃក្រឡាខាងនៃសូលីត (ទំព័រ ១៨៥–១៩២)',
        'មេរៀនទី ១៩៖ ភាពឆ្លុះ (ទំព័រ ១៩៣–២០០)',
        'មេរៀនទី ២០៖ ប្រូបាប (ទំព័រ ២០១–២០៨)',
        'មេរៀនទី ២១៖ ក្រាបសសរ (ទំព័រ ២០៩–២១៦)',
        'មេរៀនទី ២២៖ ក្រាបផ្លិត (ទំព័រ ២១៧–២២០)',
      ],
      objectivesSummary: [
        'ធ្វើប្រមាណវិធីលើចំនួនគត់ តួចែក-ពហុគុណ (PGCD/PPCM) ចំនួនគត់រ៉ឺឡាទីប ប្រភាគ ទសភាគ ភាគរយ និងរង្វាស់រង្វាល់។',
        'គណនាកន្សោមពីជគណិត ដោះស្រាយសមីការដឺក្រេទី១ វិសមភាព ផលធៀប និងសមាមាត្រស្រប-ច្រាស។',
        'សង់និងគណនាអង្កត់ មុំ បន្ទាត់ស្រប-កែង ពហុកោណ រង្វង់ មាឌសូលីត ភាពឆ្លុះ ប្រូបាប ក្រាបសសរ និងក្រាបផ្លិត។',
      ],
      sampleExercises: [
        'មេរៀនទី ១៖ គណនា $7^2 + \\sqrt{81} - 2^3 = 50$ និង $\\sqrt[3]{64} \\times \\sqrt{25} = 20$',
        'មេរៀនទី ២៖ រក $\\text{PGCD}(48, 60) = 12$ និង $\\text{PPCM}(48, 60) = 240$',
        'មេរៀនទី ៦៖ ការប្រាក់សាមញ្ញ $I = \\frac{PRT}{100}$',
        'មេរៀនទី ១៨៖ មាឌស៊ីឡាំង $V = \\pi R^2 h$ និងផ្ទៃក្រឡាខាង $S_L = 2\\pi R h$',
      ],
      pedagogicalTips: [
        'បែងចែកម៉ោងបង្រៀន ៥ ម៉ោង/សប្ដាហ៍៖ ពិជគណិត ៣ ម៉ោង (មេរៀន ១–១១) និងធរណីមាត្រ ២ ម៉ោង (មេរៀន ១២–២២)។',
        'ប្រើបន្ទាត់ចំនួន រ៉ាប៉ទ័រ អេកែ ដែកឈាន និងម៉ូដែលសូលីតដើម្បីបង្រៀនតាមបែបជាក់ស្តែង។',
      ],
    },
  },
  {
    id: 'res-g7-math-ngs-syllabus',
    grade: 'ថ្នាក់ទី៧',
    subject: 'គណិតវិទ្យា',
    type: 'teacher_guide',
    title: 'កម្មវិធីសិក្សាលម្អិត គណិតវិទ្យា ថ្នាក់ទី៧ (NGS) ២០២៦–២០២៧',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS) — រៀបរៀងដោយ៖ លោកគ្រូ សៀក ម៉ៅ',
    fileSize: '១៩០ ម៉ោង/ឆ្នាំ',
    fileType: 'pdf',
    fileName: 'កម្មវិធីសិក្សាទី៧_NGS_2026-2027_ABC.pdf',
    fileUrl: '/assets/aistudio/___________________NGS______-_____ABC_d323b22d.pdf',
    pageCount: 13,
    year: '២០២៦–២០២៧',
    samplePlanId: 'lower-math-7-l01-whole-numbers',
    description: 'កម្មវិធីសិក្សាប្រចាំឆ្នាំលម្អិត (១៩០ ម៉ោង/ឆ្នាំ · ៥ ម៉ោង/សប្ដាហ៍៖ ពិជគណិត ៣ ម៉ោង + ធរណីមាត្រ ២ ម៉ោង) បែងចែកតាមខែវិច្ឆិកា ដល់ ខែសីហា គ្រប់ ២២ មេរៀន។',
    sampleContent: {
      chapters: [
        'ខែវិច្ឆិកា៖ មេរៀនទី ១ ចំនួនគត់ (ពិជ) · មេរៀនទី ១២ សញ្ញាណធរណីមាត្រ និង មេរៀនទី ១៣ មុំ (ធរ)',
        'ខែធ្នូ៖ មេរៀនទី ២ តួចែកនិងពហុគុណ (ពិជ) · មេរៀនទី ១៣ មុំ និង មេរៀនទី ១៤ បន្ទាត់ស្រប-កែង (ធរ)',
        'ខែមករា៖ មេរៀនទី ៣ ចំនួនគត់រ៉ឺឡាទីប (ពិជ) · មេរៀនទី ១៤ និង មេរៀនទី ១៥ រូបវិមាត្រពីរ (ធរ)',
        'ខែកុម្ភៈ៖ មេរៀនទី ៤ ប្រភាគ (ពិជ) · មេរៀនទី ១៥ រូបវិមាត្រពីរ (ធរ)',
        'ខែមីនា៖ មេរៀនទី ៥ ទសភាគ និង មេរៀនទី ៦ ភាគរយ (ពិជ) · មេរៀនទី ១៦ បរិមាត្រនិងផ្ទៃក្រឡា (ធរ)',
        'ខែមេសា៖ មេរៀនទី ៦ ភាគរយ និង មេរៀនទី ៧ រង្វាស់រង្វាល់ (ពិជ) · មេរៀនទី ១៧ រង្វង់ (ធរ)',
        'ខែឧសភា៖ មេរៀនទី ៧ រង្វាស់រង្វាល់ និង មេរៀនទី ៨ កន្សោមពីជគណិត (ពិជ) · មេរៀនទី ១៨ មាឌសូលីត និង មេរៀនទី ១៩ ភាពឆ្លុះ (ធរ)',
        'ខែមិថុនា៖ មេរៀនទី ៩ សមីការដឺក្រេទី១ និង មេរៀនទី ១០ វិសមភាព (ពិជ) · មេរៀនទី ១៩ ភាពឆ្លុះ និង មេរៀនទី ២០ ប្រូបាប (ធរ)',
        'ខែកក្កដា៖ មេរៀនទី ១០ វិសមភាព និង មេរៀនទី ១១ ផលធៀប-សមាមាត្រ (ពិជ) · មេរៀនទី ២១ ក្រាបសសរ និង មេរៀនទី ២២ ក្រាបផ្លិត (ធរ)',
        'ខែសីហា៖ រំលឹកមេរៀនពិជគណិត-ធរណីមាត្រ កែវិញ្ញាសាគំរូ និងប្រឡងឆមាសទី២',
      ],
      objectivesSummary: [
        'អនុវត្តកម្មវិធីបង្រៀនឱ្យត្រូវតាមកាលវិភាគ ១៩០ ម៉ោងក្នុងមួយឆ្នាំសិក្សា។',
        'ធានាការសម្រេចបាននូវលទ្ធផលរំពឹងទុកគ្រប់ទាំង ២២ មេរៀនមុនការប្រឡងឆមាសទី១ និងឆមាសទី២។',
      ],
      sampleExercises: [
        'កាលវិភាគប្រចាំសប្ដាហ៍៖ ពិជគណិត ៣ ម៉ោង/សប្ដាហ៍ + ធរណីមាត្រ ២ ម៉ោង/សប្ដាហ៍ = ៥ ម៉ោង/សប្ដាហ៍។',
      ],
      pedagogicalTips: [
        'ប្រើឯកសារនេះផ្គូផ្គងជាមួយសៀវភៅពុម្ពគណិតវិទ្យាថ្នាក់ទី៧ (២០២០) ដើម្បីរៀបចំកិច្ចតែងការប្រចាំសប្ដាហ៍។',
      ],
    },
  },
  {
    id: 'res-g7-physics',
    grade: 'ថ្នាក់ទី៧',
    subject: 'រូបវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល រូបវិទ្យា ថ្នាក់ទី៧',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS)',
    fileSize: '9.8 MB',
    fileType: 'pdf',
    pageCount: 164,
    year: '២០២៣',
    description: 'គ្រឹះរូបវិទ្យាដំបូងសម្រាប់អនុវិទ្យាល័យ៖ ការវាស់វែង ប្រព័ន្ធខ្នាត SI ម៉ាស និងកម្លាំង។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ ការវាស់វែង និងប្រព័ន្ធខ្នាតអន្តរជាតិ (SI)',
        'ជំពូកទី២៖ ម៉ាស មាឌ និងម៉ាសមាឌ (Density)',
        'ជំពូកទី៣៖ កម្លាំង និងទំនាញផែនដី',
        'ជំពូកទី៤៖ សម្ពាធក្នុងអង្គធាតុរាវ និងបរិយាកាស',
      ],
      objectivesSummary: [
        'ប្រើប្រាស់ឧបករណ៍វាស់វែង (បន្ទាត់ ស៊ីឡាំងវាស់ ជញ្ជីង) បានត្រឹមត្រូវ។',
        'គណនាម៉ាសមាឌ $\\rho = \\frac{m}{V}$ និងបំប្លែងខ្នាតគីឡូក្រាម/ម៉ែត្រគូប។',
      ],
      sampleExercises: [
        'ដុំដែកមួយមានម៉ាស $780\\text{ g}$ និងមាឌ $100\\text{ cm}^3$។ គណនាម៉ាសមាឌគិតជា $\\text{g/cm}^3$ និង $\\text{kg/m}^3$។',
      ],
      pedagogicalTips: [
        'ធ្វើពិសោធន៍ជាក់ស្តែងវាស់មាឌដុំថ្មមិនស្មើដោយជ្រមុជក្នុងទឹកស៊ីឡាំង។',
      ],
    },
  },
  {
    id: 'res-g7-plan-math',
    grade: 'ថ្នាក់ទី៧',
    subject: 'គណិតវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ មេរៀនទី ១ ចំនួនគត់ (ទំព័រ ១–១៤)',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS) — លោកគ្រូ សៀក ម៉ៅ',
    fileSize: '450 KB',
    fileType: 'doc',
    samplePlanId: 'lower-math-7-l01-whole-numbers',
    description: 'កិច្ចតែងការបង្រៀនស្តង់ដារ ៥ ជំហានពេញលេញតាមសៀវភៅពុម្ព MoEYS ២០២០ និងកម្មវិធីសិក្សា NGS (គ្រប់ ២២ មេរៀន)។',
  },

  // ==================== ថ្នាក់ទី ៨ (Grade 8) ====================
  {
    id: 'res-g8-math',
    grade: 'ថ្នាក់ទី៨',
    subject: 'គណិតវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល គណិតវិទ្យា ថ្នាក់ទី៨',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '15.6 MB',
    fileType: 'pdf',
    pageCount: 236,
    year: '២០២៤',
    description: 'មេរៀនសមីការ ផលធៀបត្រីកោណមាត្រ ធរណីមាត្រ និងទ្រឹស្តីបទពីតាក័រ។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ ចំនួនសនិទាន',
        'ជំពូកទី២៖ ស្វ័យគុណ និងរ៉ាឌីកាល់',
        'ជំពូកទី៣៖ ពហុធា និងសមីការដឺក្រេទី១',
        'ជំពូកទី៤៖ ធរណីមាត្រ ទ្រឹស្តីបទពីតាក័រ',
        'ជំពូកទី៥៖ ផលធៀបត្រីកោណមាត្រក្នុងត្រីកោណកែង (ស៊ីនុស កូស៊ីនុស តង់សង់)',
      ],
      objectivesSummary: [
        'អនុវត្តរូបមន្តទ្រឹស្តីបទពីតាក័រ $a^2 + b^2 = c^2$ រកប្រវែងជ្រុងត្រីកោណកែង។',
        'គណនា $\\sin, \\cos, \\tan$ នៃមុំស្រួចក្នុងត្រីកោណកែង។',
      ],
      sampleExercises: [
        'ត្រីកោណកែង $ABC$ កែងត្រង់ $A$ មាន $AB = 3\\text{ cm}, AC = 4\\text{ cm}$។ រកប្រវែង $BC$ និង $\\sin \\angle B$។',
      ],
      pedagogicalTips: [
        'ប្រើគំរូប្លង់ត្រីកោណជាក់ស្តែង និងកម្មវិធី GeoGebra បង្ហាញពីតាក័រ។',
      ],
    },
  },
  {
    id: 'res-g8-physics',
    grade: 'ថ្នាក់ទី៨',
    subject: 'រូបវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល រូបវិទ្យា ថ្នាក់ទី៨',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '11.1 MB',
    fileType: 'pdf',
    pageCount: 172,
    year: '២០២៣',
    description: 'ចលនាត្រង់ស្មើ ល្បឿន ការងារ និងថាមពលមេកានិច។',
  },
  {
    id: 'res-g8-plan-math',
    grade: 'ថ្នាក់ទី៨',
    subject: 'គណិតវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ ផលធៀបត្រីកោណមាត្រ និងពីតាក័រ',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    fileSize: '520 KB',
    fileType: 'doc',
    samplePlanId: 'lower-math-8',
    description: 'កិច្ចតែងការបង្រៀនគំរូថ្នាក់ទី៨ ជាមួយដ្យាក្រាមត្រីកោណមាត្រ SVG និងសន្លឹកកិច្ចការ។',
  },

  // ==================== ថ្នាក់ទី ៩ (Grade 9 - ត្រៀមឌីប្លូម) ====================
  {
    id: 'res-g9-math',
    grade: 'ថ្នាក់ទី៩',
    subject: 'គណិតវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល គណិតវិទ្យា ថ្នាក់ទី៩ (ត្រៀមប្រឡងឌីប្លូម)',
    publisher: 'នាយកដ្ឋានអភិវឌ្ឍកម្មវិធីសិក្សា MoEYS',
    fileSize: '18.4 MB',
    fileType: 'pdf',
    pageCount: 260,
    year: '២០២៤',
    description: 'កម្រិតថ្នាក់បញ្ចប់អនុវិទ្យាល័យ៖ ប្រព័ន្ធសមីការ សមីការដឺក្រេទី២ អនុគមន៍លីនេអ៊ែរ និងស្ថិតិវិទ្យា។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ ចំនួនអសនិទាន និងរ៉ាឌីកាល់',
        'ជំពូកទី២៖ ប្រព័ន្ធសមីការដឺក្រេទី១ មានពីរអញ្ញាត',
        'ជំពូកទី៣៖ សមីការដឺក្រេទី២ មានមួយអញ្ញាត',
        'ជំពូកទី៤៖ អនុគមន៍លីនេអ៊ែរ និងក្រាហ្វ',
        'ជំពូកទី៥៖ ធរណីមាត្រក្នុងលំហ (ស៊ីឡាំង កោណ ស៊្វែ)',
        'ជំពូកទី៦៖ ស្ថិតិ និងប្រូបាប',
      ],
      objectivesSummary: [
        'ដោះស្រាយប្រព័ន្ធសមីការតាមវិធីបូកបំបាត់ និងវិធីជំនួស។',
        'ដោះស្រាយចំណោទសេដ្ឋកិច្ច ឬរូបវិទ្យាដោយប្រើប្រព័ន្ធសមីការ។',
      ],
      sampleExercises: [
        'ដោះស្រាយប្រព័ន្ធសមីការ៖ $\\begin{cases} 2x + 3y = 12 \\\\ 3x - y = 7 \\end{cases}$',
        'គណនាមាឌស៊ីឡាំងដែលមានកាំបាត $r = 5\\text{ cm}$ និងកម្ពស់ $h = 10\\text{ cm}$។',
      ],
      pedagogicalTips: [
        'អនុវត្តការប្រឡងសាកល្បងឌីប្លូម (Mock Exam) ប្រចាំខែ។',
      ],
    },
  },
  {
    id: 'res-g9-diploma-bank',
    grade: 'ថ្នាក់ទី៩',
    subject: 'គណិតវិទ្យា',
    type: 'exercise_bank',
    title: 'កម្រងវិញ្ញាសាប្រឡងសញ្ញាបត្រមធ្យមសិក្សាបឋមភូមិ (ឌីប្លូម) ១០ ឆ្នាំចុងក្រោយ',
    publisher: 'នាយកដ្ឋានកិច្ចការប្រឡង MoEYS',
    fileSize: '6.5 MB',
    fileType: 'pdf',
    description: 'ប្រមូលផ្តុំវិញ្ញាសាគណិតវិទ្យា រូបវិទ្យា គីមីវិទ្យា និងភាសាខ្មែរ ឌីប្លូម ឆ្នាំ២០១៤-២០២៤ ជាមួយដំណោះស្រាយគំរូ។',
  },
  {
    id: 'res-g9-plan-math',
    grade: 'ថ្នាក់ទី៩',
    subject: 'គណិតវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ ប្រព័ន្ធសមីការដឺក្រេទី១ មានពីរអញ្ញាត',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី)',
    fileSize: '480 KB',
    fileType: 'doc',
    samplePlanId: 'lower-math-9',
    description: 'កិច្ចតែងការបង្រៀនគំរូស្តង់ដារ ៥ ជំហាន ជាមួយវិធីបូកបំបាត់ និងការបែងចែកក្រុម Gallery Walk។',
  },

  // ==================== ថ្នាក់ទី ១០ (Grade 10 - វិទ្យាល័យ NGS) ====================
  {
    id: 'res-g10-math',
    grade: 'ថ្នាក់ទី១០',
    subject: 'គណិតវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល គណិតវិទ្យា ថ្នាក់ទី១០',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '19.5 MB',
    fileType: 'pdf',
    pageCount: 284,
    year: '២០២៤',
    description: 'សៀវភៅសិក្សាគោលកម្រិតវិទ្យាល័យ៖ សមីការដឺក្រេទី២ ទំនាក់ទំនងវ្យែត ត្រីកោណមាត្រ និងវ៉ិចទ័រ។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ ធរណីមាត្រវិភាគក្នុងប្លង់ (វ៉ិចទ័រ កូអរដោនេ)',
        'ជំពូកទី២៖ ពីជគណិត (សមីការដឺក្រេទី២ ឌីសគ្រីមីណង់ ដេលតា)',
        'ជំពូកទី៣៖ ទំនាក់ទំនងវ្យែត (ផលបូក និងផលគុណឬស)',
        'ជំពូកទី៤៖ វិសមីការ និងប្រព័ន្ធវិសមីការដឺក្រេទី២',
        'ជំពូកទី៥៖ រង្វង់ត្រីកោណមាត្រ និងរូបមន្តបំប្លែង',
      ],
      objectivesSummary: [
        'គណនា $\\Delta = b^2 - 4ac$ និងកំណត់ឬសនៃសមីការដឺក្រេទី២។',
        'ប្រើប្រាស់ $S = -b/a, P = c/a$ ដើម្បីបង្កើតសមីការ ឬគណនាតម្លៃកន្សោមស៊ីមេទ្រី។',
      ],
      sampleExercises: [
        'ដោះស្រាយសមីការ៖ $2x^2 - 7x + 3 = 0$ ដោយប្រើដេលតា $\\Delta$។',
        'កំណត់តម្លៃ $m$ ដើម្បីឱ្យសមីការ $x^2 - 2(m-1)x + m^2 = 0$ មានឬសឌុប។',
      ],
      pedagogicalTips: [
        'ដឹកនាំសិស្សធ្វើ Gallery Walk ដោយបិទផ្ទាំងដោះស្រាយតាមក្រុមលើជញ្ជាំងថ្នាក់។',
      ],
    },
  },
  {
    id: 'res-g10-physics',
    grade: 'ថ្នាក់ទី១០',
    subject: 'រូបវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល រូបវិទ្យា ថ្នាក់ទី១០ (ទែម៉ូឌីណាមិច និងចលនា)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '16.8 MB',
    fileType: 'pdf',
    pageCount: 220,
    year: '២០២៤',
    description: 'រូបវិទ្យាថ្នាក់ទី១០៖ សីតុណ្ហភាព និងកម្តៅ ចលនាត្រង់ប្រែប្រួលស្មើ ច្បាប់ញូតុន និងច្បាប់រក្សាថាមពល។',
  },
  {
    id: 'res-g10-plan-physics',
    grade: 'ថ្នាក់ទី១០',
    subject: 'រូបវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ សីតុណ្ហភាព និងការបំប្លែងខ្នាត (C, F, K)',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS)',
    fileSize: '540 KB',
    fileType: 'doc',
    samplePlanId: 'skun-ngs-physics-10',
    description: 'កិច្ចតែងការបង្រៀនរូបវិទ្យាផ្លូវការរបស់វិទ្យាល័យ ហ៊ុន សែន ស្គន់ ប្រើវិធីសាស្ត្រសិស្សមជ្ឈមណ្ឌល និង Gallery Walk។',
  },
  {
    id: 'res-g10-plan-math',
    grade: 'ថ្នាក់ទី១០',
    subject: 'គណិតវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ សមីការដឺក្រេទី២ និងទំនាក់ទំនងវ្យែត',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS)',
    fileSize: '560 KB',
    fileType: 'doc',
    samplePlanId: 'skun-ngs-math-10',
    description: 'កិច្ចតែងការគណិតវិទ្យាថ្នាក់ទី១០ ជាមួយដ្យាក្រាមប៉ារ៉ាបូល កិច្ចការក្រុម និងលំហាត់ ៤ កម្រិត។',
  },

  // ==================== ថ្នាក់ទី ១១ វិទ្យាសាស្ត្រពិត (Grade 11 Science) ====================
  {
    id: 'res-g11-sci-math',
    grade: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ',
    subject: 'គណិតវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល គណិតវិទ្យា ថ្នាក់ទី១១ (កម្រិតខ្ពស់ - វិទ្យាសាស្ត្រពិត)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '22.3 MB',
    fileType: 'pdf',
    pageCount: 310,
    year: '២០២៤',
    description: 'អនុគមន៍អិចស្បូណង់ស្យែល លោការីត លីមីតនៃអនុគមន៍ ត្រីកោណមាត្រកម្រិតខ្ពស់ និងធរណីមាត្រក្នុងលំហ។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ ស្វ៊ីតចំនួនពិត (ស្វ៊ីតនព្វន្ត និងស្វ៊ីតធរណីមាត្រ)',
        'ជំពូកទី២៖ អនុគមន៍អិចស្បូណង់ស្យែល និងអនុគមន៍លោការីត',
        'ជំពូកទី៣៖ លីមីត និងភាពជាប់នៃអនុគមន៍',
        'ជំពូកទី៤៖ ដេរីវេដំបូង និងអនុវត្តដេរីវេ',
        'ជំពូកទី៥៖ បន្ទាត់ និងប្លង់ក្នុងលំហ (ធរណីមាត្រលំហ)',
      ],
      objectivesSummary: [
        'គណនាលីមីតរាងមិនកំណត់ $\\frac{0}{0}, \\frac{\\infty}{\\infty}, \\infty - \\infty$។',
        'ដោះស្រាយសមីការ និងវិសមីការអិចស្បូណង់ស្យែល និងលោការីត។',
      ],
      sampleExercises: [
        'គណនាលីមីត៖ $\\lim_{x \\to 2} \\frac{x^2 - 4}{x^2 - 3x + 2}$',
        'ដោះស្រាយសមីការ៖ $4^x - 3 \\cdot 2^x + 2 = 0$',
      ],
      pedagogicalTips: [
        'បង្រៀនគន្លឹះបំបែកកត្តា និងគុណកន្សោមឆ្លាស់ក្នុងការដោះស្រាយលីមីត។',
      ],
    },
  },
  {
    id: 'res-g11-sci-chem',
    grade: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ',
    subject: 'គីមីវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល គីមីវិទ្យា ថ្នាក់ទី១១ (វិទ្យាសាស្ត្រពិត)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '15.4 MB',
    fileType: 'pdf',
    pageCount: 228,
    year: '២០២៤',
    description: 'គីមីសរីរាង្គ អ៊ីដ្រូកាបួរ (អាល់កាន អាល់សែន អាល់ស៊ីន) និងសូលុយស្យុងទឹក។',
  },
  {
    id: 'res-g11-sci-bio',
    grade: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ',
    subject: 'ជីវវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល ជីវវិទ្យា ថ្នាក់ទី១១ (ហ្សែន និងកោសិកា)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '17.8 MB',
    fileType: 'pdf',
    pageCount: 240,
    year: '២០២៤',
    description: 'ជីវវិទ្យាកោសិកា ការបែងចែកកោសិកា (មីតូស មេយ៉ូស) និងសរីរវិទ្យារុក្ខជាតិ-សត្វ។',
  },

  // ==================== ថ្នាក់ទី ១១ វិទ្យាសាស្ត្រសង្គម (Grade 11 Social) ====================
  {
    id: 'res-g11-soc-khmer',
    grade: 'ថ្នាក់ទី១១ សង្គម',
    subject: 'ភាសាខ្មែរ',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល ភាសាខ្មែរ និងអក្សរសាស្ត្រ ថ្នាក់ទី១១',
    publisher: 'នាយកដ្ឋានអភិវឌ្ឍកម្មវិធីសិក្សា MoEYS',
    fileSize: '18.2 MB',
    fileType: 'pdf',
    pageCount: 252,
    year: '២០២៤',
    description: 'អក្សរសិល្ប៍បុរាណ ទុំទាវ កុលាបប៉ៃលិន ក្បួនតែងសេចក្តីពន្យល់ និងការវិភាគតួអង្គ។',
  },
  {
    id: 'res-g11-soc-history',
    grade: 'ថ្នាក់ទី១១ សង្គម',
    subject: 'ប្រវត្តិវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល ប្រវត្តិវិទ្យា ថ្នាក់ទី១១ (ប្រវត្តិសាស្ត្រកម្ពុជា និងពិភពលោក)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '14.6 MB',
    fileType: 'pdf',
    pageCount: 210,
    year: '២០២៣',
    description: 'សម័យកណ្តាលនៃប្រវត្តិសាស្ត្រខ្មែរ ចលនាអាណានិគមនិយម និងសង្គ្រាមលោកលើកទី១។',
  },
  {
    id: 'res-g11-soc-economics-plan',
    grade: 'ថ្នាក់ទី១១ សង្គម',
    subject: 'សេដ្ឋកិច្ចវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ ច្បាប់តម្រូវការ ការផ្គត់ផ្គង់ និងលំនឹងទីផ្សារ',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    fileSize: '490 KB',
    fileType: 'doc',
    samplePlanId: 'upper-economics-11',
    description: 'កិច្ចតែងការសេដ្ឋកិច្ចវិទ្យាថ្នាក់ទី១១ វិទ្យាសាស្ត្រសង្គម ជាមួយក្រាហ្វតម្រូវការ និងការអនុវត្តទីផ្សារសេរី។',
  },

  // ==================== ថ្នាក់ទី ១២ វិទ្យាសាស្ត្រពិត (Grade 12 Science - ត្រៀមបាក់ឌុប BacII) ====================
  {
    id: 'res-g12-sci-math',
    grade: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ',
    subject: 'គណិតវិទ្យា',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល គណិតវិទ្យា ថ្នាក់ទី១២ (វិទ្យាសាស្ត្រពិត - BacII)',
    publisher: 'នាយកដ្ឋានអភិវឌ្ឍកម្មវិធីសិក្សា MoEYS',
    fileSize: '24.8 MB',
    fileType: 'pdf',
    pageCount: 340,
    year: '២០២៤',
    description: 'សៀវភៅស្នូលត្រៀមបាក់ឌុប៖ លីមីត ដេរីវេ អាំងតេក្រាល ចំនួនកុំផ្លិច សមីការឌីផេរ៉ង់ស្យែល និងធរណីមាត្រក្នុងលំហ។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ វិភាគវិទ្យា (ដេរីវេ អនុវត្តដេរីវេ និងខ្សែរាងក្រាហ្វ)',
        'ជំពូកទី២៖ អាំងតេក្រាលមិនកំណត់ និងអាំងតេក្រាលកំណត់',
        'ជំពូកទី៣៖ ចំនួនកុំផ្លិច (ទម្រង់ពីជគណិត ទម្រង់ត្រីកោណមាត្រ និងអយល័រ)',
        'ជំពូកទី៤៖ សមីការឌីផេរ៉ង់ស្យែលដឺក្រេទី១ និងដឺក្រេទី២',
        'ជំពូកទី៥៖ ប្រូបាប និងបន្សំ',
        'ជំពូកទី៦៖ ធរណីមាត្រក្នុងលំហ (សមីការប្លង់ សមីការបន្ទាត់ និងចម្ងាយ)',
      ],
      objectivesSummary: [
        'សិក្សាអថេរភាព និងសង់ក្រាហ្វនៃអនុគមន៍សនិទាន អិចស្បូណង់ស្យែល និងលោការីត។',
        'គណនាអាំងតេក្រាលដោយប្រើរូបមន្តផ្ទាល់ និងអាំងតេក្រាលដោយផ្នែក $\\int u dv = uv - \\int v du$។',
        'សរសេរចំនួនកុំផ្លិចជាទម្រង់ត្រីកោណមាត្រ និងគណនាស្វ័យគុណដោយប្រើរូបមន្តដឺម័រ (De Moivre)។',
      ],
      sampleExercises: [
        'គណនាអាំងតេក្រាល៖ $I = \\int_0^1 (2x + 1) e^x dx$',
        'ដោះស្រាយសមីការក្នុង $\\mathbb{C}$៖ $z^2 - 2\\sqrt{3} z + 4 = 0$',
        'រកសមីការប្លង់កាត់តាមចំណុច $A(1,2,3)$ និងកែងនឹងវ៉ិចទ័រ $\\vec{n}(2,-1,4)$។',
      ],
      pedagogicalTips: [
        'អនុវត្តវិធីសាស្ត្រដោះស្រាយវិញ្ញាសាបាក់ឌុបថ្នាក់ជាតិ ៥ ឆ្នាំចុងក្រោយ។',
        'បែងចែកក្រុម Gallery Walk ពិភាក្សាលើចំណុចទាក់ទាញនៃក្រាហ្វអនុគមន៍។',
      ],
    },
  },
  {
    id: 'res-g12-sci-bacii-bank',
    grade: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ',
    subject: 'គណិតវិទ្យា',
    type: 'exercise_bank',
    title: 'កម្រងវិញ្ញាសាប្រឡងបាក់ឌុប (BacII) ថ្នាក់វិទ្យាសាស្ត្រពិត ១០ ឆ្នាំចុងក្រោយ',
    publisher: 'នាយកដ្ឋានកិច្ចការប្រឡង MoEYS',
    fileSize: '8.9 MB',
    fileType: 'pdf',
    description: 'កម្រងវិញ្ញាសា និងអត្រាកំណែផ្លូវការប្រឡងសញ្ញាបត្រមធ្យមសិក្សាទុតិយភូមិ (គណិត, រូប, គីមី, ជីវ) ២០១៤-២០២៤។',
  },
  {
    id: 'res-g12-plan-math',
    grade: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ',
    subject: 'គណិតវិទ្យា',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ ដេរីវេ និងអនុវត្ត (ខ្សែរាងក្រាហ្វ)',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (ជំនាន់ថ្មី NGS)',
    fileSize: '580 KB',
    fileType: 'doc',
    samplePlanId: 'upper-math-12',
    description: 'កិច្ចតែងការគណិតវិទ្យាថ្នាក់ទី១២ ស្តង់ដារ ៥ ជំហាន ត្រៀមប្រឡងបាក់ឌុប BacII ជាមួយដ្យាក្រាមអនុគមន៍ SVG។',
  },

  // ==================== ថ្នាក់ទី ១២ វិទ្យាសាស្ត្រសង្គម (Grade 12 Social - ត្រៀមបាក់ឌុប BacII) ====================
  {
    id: 'res-g12-soc-khmer',
    grade: 'ថ្នាក់ទី១២ សង្គម',
    subject: 'ភាសាខ្មែរ',
    type: 'textbook',
    title: 'សៀវភៅសិក្សាគោល ភាសាខ្មែរ និងអក្សរសាស្ត្រ ថ្នាក់ទី១២ (វិទ្យាសាស្ត្រសង្គម)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: '21.0 MB',
    fileType: 'pdf',
    pageCount: 290,
    year: '២០២៤',
    description: 'រឿងរាមកេរ្តិ៍ខ្មែរ រឿងស៊ឹមអ្នកបរឡាន កម្រងអក្សរសិល្ប៍ទំនើប និងបច្ចេកទេសសរសេរសេចក្តីអត្ថាធិប្បាយបាក់ឌុប។',
    sampleContent: {
      chapters: [
        'ជំពូកទី១៖ រឿងរាមកេរ្តិ៍ខ្មែរ (ខ្សែកទី១ ដល់ ខ្សែកទី១០)',
        'ជំពូកទី២៖ រឿងស៊ឹមអ្នកបរឡាន (អក្សរសិល្ប៍តថនិយមសង្គម)',
        'ជំពូកទី៣៖ កម្រងកាព្យបុរាណ និងច្បាប់ទូន្មានខ្មែរ',
        'ជំពូកទី៤៖ វិធីសាស្ត្រតែងសេចក្តីពន្យល់ ប្រៀបធៀប និងពិភាក្សា',
      ],
      objectivesSummary: [
        'វិភាគចរិតលក្ខណៈតួអង្គព្រះរាម នាងសិតា និងក្រុងរាពណ៍។',
        'រៀបចំប្លង់តែងសេចក្តី ៣ ផ្នែក (អារម្ភកថា តួសេចក្តី បញ្ចប់សេចក្តី) តាមទម្រង់ប្រឡងបាក់ឌុប។',
      ],
      sampleExercises: [
        'ប្រធាន៖ ចូរធ្វើការប្រៀបធៀបចរិតលក្ខណៈតួអង្គ «ព្រះរាម» និង «ក្រុងរាពណ៍» ក្នុងរឿងរាមកេរ្តិ៍។',
      ],
      pedagogicalTips: [
        'ប្រើគំនូរថែវព្រះបរមរាជវាំងធ្វើជាសម្ភារឧបទេសក្នុងជំហានទី៣។',
      ],
    },
  },
  {
    id: 'res-g12-soc-plan-khmer',
    grade: 'ថ្នាក់ទី១២ សង្គម',
    subject: 'ភាសាខ្មែរ',
    type: 'sample_plan',
    title: 'កិច្ចតែងការគំរូ ៥ ជំហាន៖ រឿងរាមកេរ្តិ៍ខ្មែរ និងតែងសេចក្តីបាក់ឌុប',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
    fileSize: '510 KB',
    fileType: 'doc',
    samplePlanId: 'upper-khmer-12',
    description: 'កិច្ចតែងការអក្សរសាស្ត្រខ្មែរថ្នាក់ទី១២ សង្គម ជាមួយការវិភាគតួអង្គ និងសន្លឹកកិច្ចការតែងសេចក្តីគំរូ។',
  },

  // ==================== សៀវភៅណែនាំគ្រូ និងវិធីសាស្ត្រគរុកោសល្យ (Teacher Guides) ====================
  {
    id: 'res-guide-student-centered',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'វិធីសាស្ត្របង្រៀន',
    type: 'teacher_guide',
    title: 'សៀវភៅណែនាំស្តីពី៖ វិធីសាស្ត្របង្រៀនតាមបែបសិស្សមជ្ឈមណ្ឌល (Student-Centered Learning)',
    publisher: 'នាយកដ្ឋានបណ្តុះបណ្តាល និងវិក្រឹតការ MoEYS',
    fileSize: '5.2 MB',
    fileType: 'pdf',
    description: 'គោលការណ៍គ្រឹះនៃវិធីសាស្ត្រសិស្សមជ្ឈមណ្ឌល៖ ការរៀបចំសកម្មភាពសិស្សធ្វើច្រើនជាងគ្រូនយាយ ការប្រើសំណួរគន្លឹះ និងការវាយតម្លៃអន្តរកម្ម។',
  },
  {
    id: 'res-guide-gallery-walk',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'យុទ្ធវិធីបង្រៀន',
    type: 'teacher_guide',
    title: 'ឯកសារជំនួយបច្ចេកទេស៖ យុទ្ធវិធីបង្រៀនតាមបែបពិព័រណ៍វិចិត្រសាល (Gallery Walk)',
    publisher: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (គណៈកម្មការបច្ចេកទេស NGS)',
    fileSize: '3.8 MB',
    fileType: 'pdf',
    description: 'បច្ចេកទេសដឹកនាំសិស្សធ្វើពិព័រណ៍វិចិត្រសាលក្នុងជំហានទី៣៖ ការបែងចែកក្រុម ការបិទស្នាដៃលើជញ្ជាំង ការដើរទស្សនកិច្ច និងការផ្តល់ពិន្ទុឆ្លុះបញ្ចាំង។',
  },
  {
    id: 'res-guide-moeys-5steps',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'គរុកោសល្យស្តង់ដារ',
    type: 'teacher_guide',
    title: 'សៀវភៅណែនាំការរៀបចំកិច្ចតែងការបង្រៀន ៥ ជំហានស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា',
    publisher: 'អគ្គនាយកដ្ឋានអប់រំ MoEYS',
    fileSize: '4.5 MB',
    fileType: 'pdf',
    description: 'សៀវភៅគោលណែនាំរចនាសម្ព័ន្ធកិច្ចតែងការ ៥ ជំហាន (ជំហានទី១៖ រដ្ឋបាលថ្នាក់, ជំហានទី២៖ រំឭកមេរៀនចាស់, ជំហានទី៣៖ មេរៀនថ្មី, ជំហានទី៤៖ ពង្រឹងចំណេះដឹង, ជំហានទី៥៖ កិច្ចការផ្ទះ)។',
  },
  // ==================== ឯកសារ PISA ផ្លូវការ (MoEYS EQID / ADB / GEIP) ====================
  {
    id: 'res-pisa-eqid-item-dev-2025',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'គណិតវិទ្យា',
    type: 'exercise_bank',
    title: 'ឯកសារ PISA ផ្លូវការ៖ សំណួរតេស្ត PISA និងសេចក្តីណែនាំលេខ ០៥ អយក.សណន (២០២៥)',
    publisher: 'នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID) • ក្រសួងអប់រំ យុវជន និងកីឡា',
    fileSize: 'PDF ពេញលេញ (៤១ ទំព័រ)',
    fileType: 'pdf',
    fileName: 'MoEYS_EQID_PISA_Item_Development_2025.pdf',
    fileUrl: '/assets/aistudio/1PISA_Item_development_69a1508e.pdf',
    pageCount: 41,
    year: '២០២៥',
    description: 'ឯកសារផ្លូវការស្តីពីការអភិវឌ្ឍសំណួរតេស្ត PISA សេចក្តីណែនាំលេខ ០៥ អយក.សណន (ឆ្នាំ២០២៥) ក្របខណ្ឌអំណាន គណិតវិទ្យា វិទ្យាសាស្ត្រ តារាងកម្រិតពិន្ទុ (ក្រោម ១គ–៦) និងសំណួរគំរូផ្លូវការ (អត្រាប្តូរប្រាក់ ការដើរ មាឌគូប អាចម៍ផ្កាយ ភ្លៀងអាស៊ីត)។',
    sampleContent: {
      chapters: [
        'សេចក្តីណែនាំលេខ ០៥ អយក.សណន (ឆ្នាំ២០២៥) ស្តីពីការតាក់តែងតេស្តស្តង់ដាសាលា',
        'ក្របខណ្ឌវាយតម្លៃ PISA ២០២២៖ អំណាន គណិតវិទ្យា និងវិទ្យាសាស្ត្រ',
        'តារាងកម្រិតសមត្ថភាព PISA (ក្រោម ១គ ដល់ កម្រិត ៦)',
        'សំណួរគំរូ និងអត្រាកំណែ៖ អត្រាប្តូរប្រាក់, ការដើរ, មាឌគូប, អាចម៍ផ្កាយ, ភ្លៀងអាស៊ីត, បណ្ណាល័យ ម័រលែន',
      ],
      objectivesSummary: [
        'តាក់តែងសំណួរតេស្តស្តង់ដាសាលាតាមលំនាំ PISA ដើម្បីវាស់ស្ទង់ការគិតវិភាគ និងការអនុវត្តក្នុងជីវិតពិត។',
        'អនុវត្តដំណើរការគណិតវិទ្យា PISA ទាំង ៣ (Formulate, Employ, Interpret & Evaluate) និងសមត្ថភាពវិទ្យាសាស្ត្រទាំង ៣។',
      ],
      sampleExercises: [
        'គណិតវិទ្យា PISA៖ អត្រាប្តូរប្រាក់ (1 SGD = 4.2 ZAR → 4.0 ZAR), រូបមន្តការដើរ n/P = 140, មាឌគូប 1 m³',
        'វិទ្យាសាស្ត្រ PISA៖ អាចម៍ផ្កាយ និងរណ្តៅអាចម៍ផ្កាយ, ភ្លៀងអាស៊ីតលើថ្មម៉ាប CaCO₃ (កម្រិត ២ និង កម្រិត ៦)',
      ],
      pedagogicalTips: [
        'ភ្ជាប់សំណួរតេស្ត PISA យ៉ាងតិច ១–២ សំណួរក្នុងវិញ្ញាសាប្រឡងប្រចាំខែ និងឆមាសសម្រាប់ថ្នាក់ទី៧–១១។',
      ],
    },
  },
  {
    id: 'res-pisa-eqid-adb-2025',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'វិទ្យាសាស្ត្រទូទៅ',
    type: 'teacher_guide',
    title: 'ឯកសារ PISA (EQID / ADB)៖ ការអភិវឌ្ឍសំណួរ PISA និងលទ្ធផលកម្ពុជា ២០១៧–២០២២',
    publisher: 'នាយកដ្ឋានអធិការកិច្ចគុណភាពអប់រំ (EQID) • សហការជាមួយ ADB',
    fileSize: 'PDF ពេញលេញ (៤៥ ទំព័រ)',
    fileType: 'pdf',
    fileName: 'MoEYS_ADB_PISA_Item_Development_2025.pdf',
    fileUrl: '/assets/aistudio/1PISA_Item_development_ADB_00d45e75.pdf',
    pageCount: 45,
    year: '២០២៥',
    description: 'ឯកសារវិភាគលទ្ធផលប្រឡងបាក់ឌុប (២០១៤–២០២៤) ការប្រៀបធៀប PISA-D ២០១៧ ធៀបនឹង PISA ២០២២ របស់កម្ពុជា អាស៊ាន និង OECD លទ្ធផលតេស្តអធិការកិច្ចថ្នាក់ទី១១ (២០២៣–២០២៤) និងដំណើរការតាក់តែងតារាងគម្រោងតេស្ត PISA។',
    sampleContent: {
      chapters: [
        'និន្នាការលទ្ធផលប្រឡងបាក់ឌុបកម្ពុជា ២០១៤–២០២៤ (៣៧.៨% → ៧៩.០%)',
        'ការវិភាគលទ្ធផល PISA-D ២០១៧ ធៀបនឹង PISA ២០២២ របស់កម្ពុជា (អំណាន ៣២៩ · គណិត ៣៣៦ · វិទ្យាសាស្ត្រ ៣៤៧)',
        'លទ្ធផលតេស្តអធិការកិច្ចថ្នាក់ទី១១ (២០២៣–២០២៤) និងការប្រៀបធៀប ASEAN / OECD',
        'ជំហានតាក់តែងសំណួរតេស្ត PISA និងការរៀបចំតារាងគម្រោងលម្អិត (Test Blueprint)',
      ],
      objectivesSummary: [
        'យល់ដឹងពីស្ថានភាពគុណភាពសិក្សា និងគោលដៅជំរុញសិស្សកម្ពុជាឱ្យសម្រេចបានកម្រិតមូលដ្ឋាន PISA (កម្រិត ២ ឡើងទៅ)។',
      ],
      sampleExercises: [
        'ប្រៀបធៀបពិន្ទុមធ្យមកម្ពុជា៖ អំណាន 321→329 (+8), គណិតវិទ្យា 325→336 (+11), វិទ្យាសាស្ត្រ 330→347 (+17)។',
      ],
      pedagogicalTips: [
        'ប្រើតារាងគម្រោងលម្អិត (Test Blueprint) ដើម្បីធានាតុល្យភាពកម្រិតពុទ្ធិ និងបរិបទជីវភាពជាក់ស្តែងក្នុងវិញ្ញាសា។',
      ],
    },
  },
  {
    id: 'res-pisa-reading-handbook-2025',
    grade: 'គ្រប់កម្រិតថ្នាក់',
    subject: 'ភាសាខ្មែរ',
    type: 'exercise_bank',
    title: 'ឯកសារជំនួយស្មារតី PISA អំណាន ៖ សំណួរតេស្តគំរូ ៨ មេរៀន (MoEYS មិថុនា ២០២៥)',
    publisher: 'ក្រសួងអប់រំ យុវជន និងកីឡា (EQID / GEIP) • បណ្ឌិតសភាចារ្យ ហង់ជួន ណារ៉ុន',
    fileSize: 'PDF ពេញលេញ (៨២ ទំព័រ)',
    fileType: 'pdf',
    fileName: 'MoEYS_GEIP_Reading_PISA_Sample_Items_June_2025.pdf',
    fileUrl: '/assets/aistudio/1Reading-PISA-Sample-Items_d76939ab.pdf',
    pageCount: 82,
    year: 'មិថុនា ២០២៥',
    description: 'ឯកសារជំនួយស្មារតីផ្លូវការចុះថ្ងៃទី០៤ មិថុនា ២០២៥ ប្រមូលផ្តុំ ៨ អត្ថបទគំរូអំណាន PISA ពេញលេញ (ជំងឺគ្រុនផ្តាសាយ ACOL, គំនូរលើជញ្ជាំងអគារ, ប៉ូលីស DNA, អំណោយ, អង្គការផ្លែនអន្តរជាតិ, ច្បាប់ថ្មី, អាម៉ាន់ដា និង ឌុច, ចៅក្រមយុត្តិធម៌) ជាមួយមគ្គុទ្ទេសក៍ដាក់ពិន្ទុ OECD។',
    sampleContent: {
      chapters: [
        'មេរៀនទី ១៖ ជំងឺគ្រុនផ្តាសាយ (ACOL)',
        'មេរៀនទី ២៖ គំនូរលើជញ្ជាំងអគារ (Graffiti)',
        'មេរៀនទី ៣៖ ប៉ូលីស (ការវិភាគ DNA)',
        'មេរៀនទី ៤៖ អំណោយ (The Gift)',
        'មេរៀនទី ៥៖ អង្គការផ្លែនអន្តរជាតិ (Plan International)',
        'មេរៀនទី ៦៖ ច្បាប់ថ្មី (New Rules)',
        'មេរៀនទី ៧៖ អាម៉ាន់ដា និង ឌុច (Amanda and the Duchess)',
        'មេរៀនទី ៨៖ ចៅក្រមយុត្តិធម៌ (A Just Judge)',
      ],
      objectivesSummary: [
        'អភិវឌ្ឍសមត្ថភាពអំណាន PISA ទាំង ៣ ដំណើរការ៖ ស្វែងរកព័ត៌មាន, យល់អត្ថន័យ, និងវាយតម្លៃ/ឆ្លុះបញ្ចាំង។',
      ],
      sampleExercises: [
        'ប្រើអត្ថបទគំរូ ACOL, ប៉ូលីស (DNA) និង ចៅក្រមយុត្តិធម៌ ជាលំហាត់វាយតម្លៃអំណានក្នុងថ្នាក់ទី៧–១១។',
      ],
      pedagogicalTips: [
        'ប្រើប្រាស់មគ្គុទ្ទេសក៍ដាក់ពិន្ទុ OECD (ពិន្ទុពេញ · ពិន្ទុខ្លះ · គ្មានពិន្ទុ) ដើម្បីផ្តល់មតិត្រឡប់ដល់សិស្ស។',
      ],
    },
  },
];

import { saveFileToIndexedDB, deleteFileFromIndexedDB } from '@/lib/document-storage';

/**
 * Extracts a web or Google Drive URL from a resource item
 */
export function extractResourceUrl(res: GradeResourceItem): string | null {
  if (res.fileUrl && (res.fileUrl.startsWith('http://') || res.fileUrl.startsWith('https://'))) {
    return res.fileUrl.trim();
  }
  if (res.title && (res.title.startsWith('http://') || res.title.startsWith('https://'))) {
    return res.title.trim();
  }
  if (res.description) {
    const match = res.description.match(/https?:\/\/[^\s]+/);
    if (match) return match[0].trim();
  }
  return null;
}

/**
 * Checks if a URL is a Google Drive or Google Docs link
 */
export function isGoogleDriveUrl(url: string): boolean {
  return url.includes('drive.google.com') || url.includes('docs.google.com');
}

/**
 * Formats a clean display title if the raw title was a long URL
 */
export function formatDisplayTitle(res: GradeResourceItem): { title: string; isUrlTitle: boolean; url: string | null } {
  const url = extractResourceUrl(res);
  const isUrl = res.title.startsWith('http://') || res.title.startsWith('https://') || res.title.includes('drive.google.com');

  if (isUrl) {
    if (url && isGoogleDriveUrl(url)) {
      return {
        title: `📁 ថតឯកសារ Google Drive (${res.grade} • ${res.subject})`,
        isUrlTitle: true,
        url,
      };
    }
    return {
      title: `🔗 តំណភ្ជាប់ឯកសារយោង (${res.grade} • ${res.subject})`,
      isUrlTitle: true,
      url,
    };
  }

  return {
    title: res.title,
    isUrlTitle: false,
    url,
  };
}

/**
 * Helper to get saved user-uploaded documents from localStorage
 */
export function getSavedCustomResources(): GradeResourceItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('krouplan_custom_grade_resources');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

/**
 * Save a new user-uploaded resource with IndexedDB support for large files
 */
export function saveCustomResource(item: GradeResourceItem): GradeResourceItem[] {
  if (typeof window === 'undefined') return [];
  const current = getSavedCustomResources();

  // If item has a large fileData, save to IndexedDB to avoid localStorage QuotaExceededError
  if (item.fileData && item.fileData.length > 200 * 1024) {
    saveFileToIndexedDB(item.id, item.fileData, item.fileName);
    // Strip large fileData from localStorage copy, set hasLocalFile
    const lightweightItem: GradeResourceItem = {
      ...item,
      fileData: undefined,
      hasLocalFile: true,
    };
    const updated = [lightweightItem, ...current];
    try {
      localStorage.setItem('krouplan_custom_grade_resources', JSON.stringify(updated));
    } catch {
      // ignore
    }
    return [item, ...current]; // keep in-memory full data
  }

  const updated = [item, ...current];
  try {
    localStorage.setItem('krouplan_custom_grade_resources', JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

/**
 * Delete a user-uploaded resource and its IndexedDB file
 */
export function deleteCustomResource(id: string): GradeResourceItem[] {
  if (typeof window === 'undefined') return [];
  deleteFileFromIndexedDB(id);
  const current = getSavedCustomResources();
  const updated = current.filter((r) => r.id !== id);
  try {
    localStorage.setItem('krouplan_custom_grade_resources', JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

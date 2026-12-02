export interface ParentQuestionItem {
  id: string;
  parentName: string;
  question: string;
  schoolResponse: string;
}

export interface ParentActionItem {
  id: string;
  no: string;
  action: string;
  assignee: string;
  dueDate: string;
  status: string;
}

export interface ParentMeetingPhoto {
  id: string;
  title: string;
  caption: string;
  url: string;
  objectPosition?: string;
}

export interface ParentsMeetingData {
  schoolName: string;
  schoolLocation: string;
  docTitle: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  location: string;
  chairpersonName: string;
  chairpersonRole: string;
  recorderName: string;
  recorderRole: string;
  totalAttendees: string;
  femaleAttendees: string;
  schoolRepsCount: string;
  parentsCount: string;
  meetingGoal: string;

  // របៀបវារៈទី១
  agenda1Title: string;
  agenda1Points: string[];

  // របៀបវារៈទី២
  agenda2Title: string;
  academicPoints: string[];
  disciplinePoints: string[];

  // របៀបវារៈទី៣
  agenda3Title: string;
  schoolRulesPoints: string[];

  // របៀបវារៈទី៤
  agenda4Title: string;
  parentQuestions: ParentQuestionItem[];

  // ផ្នែក ៣៖ សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items)
  actionItems: ParentActionItem[];

  // ផ្នែក ៤៖ ឯកសារភ្ជាប់ / រូបភាពសកម្មភាព ៦ សន្លឹក
  photos: ParentMeetingPhoto[];

  // ផ្នែក ៥៖ ការបិទកិច្ចប្រជុំ & ហត្ថលេខា
  closingText: string;
  closingLocation: string;
  closingDay: string;
  closingMonth: string;
  closingYear: string;
  chairpersonSignTitle: string;
  chairpersonSignName: string;
  recorderSignTitle: string;
  recorderSignName: string;
}

export const INITIAL_PARENTS_MEETING: ParentsMeetingData = {
  schoolName: 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់',
  schoolLocation: 'ស្គន់',
  docTitle: 'កំណត់ហេតុនៃកិច្ចប្រជុំអាណាព្យាបាលសិស្ស',
  meetingDate: 'ថ្ងៃទី១៥ ខែវិច្ឆិកា ឆ្នាំ២០២៦',
  startTime: '០៨:០០ ព្រឹក',
  endTime: '១១:០០ ព្រឹក',
  location: 'បន្ទប់ប្រជុំធំ នៃវិទ្យាល័យ ហ៊ុន សែន ស្គន់',
  chairpersonName: 'លោក នាយកសាលា / លោកគ្រូអ្នកគ្រូបន្ទុកថ្នាក់',
  chairpersonRole: 'ប្រធានអង្គប្រជុំ',
  recorderName: 'អ្នកគ្រូ លេខាធិការ / គ្រូបង្រៀន',
  recorderRole: 'លេខាធិការ / អ្នកកត់ត្រា',
  totalAttendees: '៤៥',
  femaleAttendees: '២៨',
  schoolRepsCount: '៥',
  parentsCount: '៤០',
  meetingGoal:
    'ពង្រឹងកិច្ចសហការរវាងអាណាព្យាបាលនិងសាលារៀន ដើម្បីលើកកម្ពស់លទ្ធផលសិក្សា និងវិន័យសីលធម៌របស់សិស្សានុសិស្ស',

  agenda1Title: 'របៀបវារៈទី១៖ មតិស្វាគមន៍ និងការបើកកិច្ចប្រជុំ (ដោយប្រធានអង្គប្រជុំ)',
  agenda1Points: [
    'ការថ្លែងអំណរគុណដល់អាណាព្យាបាលដែលបានចំណាយពេលចូលរួម។',
    'ការលើកឡើងពីសារៈសំខាន់នៃកិច្ចសហការរវាងសាលារៀន និងមាតាបិតា។',
    'សេចក្តីសង្ខេបពីចំណុចសំខាន់ៗដែលនឹងត្រូវពិភាក្សា។',
  ],

  agenda2Title:
    'របៀបវារៈទី២៖ របាយការណ៍វឌ្ឍនភាពនៃការសិក្សា និងអាកប្បកិរិយារបស់សិស្ស (ដោយគ្រូបន្ទុកថ្នាក់)',
  academicPoints: [
    'ការវាយតម្លៃជារួមលើលទ្ធផលសិក្សារបស់សិស្សក្នុងថ្នាក់។',
    'បញ្ហាប្រឈមក្នុងការរៀនសូត្រ (ឧទាហរណ៍៖ ការមិនសូវធ្វើកិច្ចការផ្ទះ, ការអវត្តមានច្រើន)។',
  ],
  disciplinePoints: [
    'អាកប្បកិរិយារបស់សិស្សនៅក្នុងសាលា ការគោរពវិន័យ និងការស្លៀកពាក់។',
  ],

  agenda3Title: 'របៀបវារៈទី៣៖ ការផ្សព្វផ្សាយព័ត៌មាន និងគោលការណ៍ថ្មីៗរបស់សាលា',
  schoolRulesPoints: [
    'បទបញ្ជាផ្ទៃក្នុងរបស់សាលាដែលត្រូវពង្រឹងបន្ថែម។',
    'គោលការណ៍នៃការទំនាក់ទំនងរវាងសាលា និងអាណាព្យាបាល។',
  ],

  agenda4Title: 'របៀបវារៈទី៤៖ ការបញ្ចេញមតិ សំណួរ និងការពិភាក្សារបស់អាណាព្យាបាល',
  parentQuestions: [
    {
      id: 'pq-1',
      parentName: 'លោក សុខ គឹមសាន (អាណាព្យាបាលសិស្ស)',
      question:
        'សំណូមពរឱ្យសាលាជួយរឹតបន្តឹងការប្រើប្រាស់ទូរស័ព្ទដៃក្នុងម៉ោងសិក្សា និងជូនដំណឹងទាន់ពេលពេលសិស្សអវត្តមាន។',
      schoolResponse:
        'សាលាបានដាក់បទបញ្ជាផ្ទៃក្នុងមិនអនុញ្ញាតឱ្យលេងទូរស័ព្ទក្នុងថ្នាក់ និងមានប្រព័ន្ធ Telegram ក្រុមថ្នាក់ផ្ញើដំណឹងអវត្តមានប្រចាំថ្ងៃជូនមាតាបិតា។',
    },
    {
      id: 'pq-2',
      parentName: 'លោកស្រី ម៉េង ស្រីពៅ (អាណាព្យាបាលសិស្ស)',
      question:
        'សួរអំពីការរៀបចំថ្នាក់បំប៉នបន្ថែមសម្រាប់មុខវិជ្ជាស្នូល (គណិត, រូប, ភាសាខ្មែរ) សម្រាប់សិស្សរៀនយឺត។',
      schoolResponse:
        'លោកគ្រូអ្នកគ្រូបានរៀបចំកាលវិភាគបំប៉នសិស្សរៀនយឺតរៀងរាល់រសៀលថ្ងៃព្រហស្បតិ៍ និងថ្ងៃសៅរ៍ដោយឥតគិតថ្លៃ។',
    },
  ],

  actionItems: [
    {
      id: 'act-1',
      no: '១',
      action: 'ពង្រឹងការតាមដានការធ្វើកិច្ចការផ្ទះរបស់សិស្សនៅផ្ទះ',
      assignee: 'អាណាព្យាបាលសិស្ស',
      dueDate: 'ចាប់ពីថ្ងៃនេះតទៅ',
      status: 'កំពុងអនុវត្ត',
    },
    {
      id: 'act-2',
      no: '២',
      action: 'ផ្តល់ព័ត៌មានអវត្តមានសិស្សប្រចាំសប្តាហ៍ទៅមាតាបិតា',
      assignee: 'គ្រូបន្ទុកថ្នាក់',
      dueDate: 'រៀងរាល់ចុងសប្តាហ៍',
      status: 'កំពុងរៀបចំ',
    },
  ],

  photos: [
    {
      id: 'pphoto-1',
      title: 'រូបថតទី១៖ ទិដ្ឋភាពទូទៅនៃអង្គប្រជុំ',
      caption: 'អាណាព្យាបាលសិស្សចូលរួមយ៉ាងច្រើនកុះករក្នុងសាលប្រជុំ',
      url: '/assets/aistudio/image_307608f5.png',
    },
    {
      id: 'pphoto-2',
      title: 'រូបថតទី២៖ ប្រធានអង្គប្រជុំកំពុងមានមតិ',
      caption: 'លោកនាយកសាលា/គ្រូបន្ទុកថ្នាក់ថ្លែងមតិបើកកិច្ចប្រជុំ',
      url: '/assets/aistudio/image_8315103e.png',
    },
    {
      id: 'pphoto-3',
      title: 'រូបថតទី៣៖ អាណាព្យាបាលកំពុងបញ្ចេញមតិ',
      caption: 'អាណាព្យាបាលសិស្សឡើងមានមតិយោបល់ និងសំណូមពរ',
      url: '/assets/aistudio/image_f13f2e4f.png',
    },
    {
      id: 'pphoto-4',
      title: 'រូបថតទី៤៖ សកម្មភាពចុះហត្ថលេខា/ឯកសារ',
      caption: 'អាណាព្យាបាលចុះហត្ថលេខាលើបញ្ជីវត្តមាន និងកិច្ចសន្យាអប់រំ',
      url: '',
    },
    {
      id: 'pphoto-5',
      title: 'រូបថតទី៥៖ រូបថតអនុស្សាវរីយ៍រួម (ប្រសិនបើមាន)',
      caption: 'ថតរូបអនុស្សាវរីយ៍រួមគ្នារវាងគណៈគ្រប់គ្រង លោកគ្រូអ្នកគ្រូ និងអាណាព្យាបាល',
      url: '',
    },
    {
      id: 'pphoto-6',
      title: 'រូបថតទី៦៖ ផ្សេងៗ...',
      caption: 'ទិដ្ឋភាពពិភាក្សាដាច់ដោយឡែករវាងមាតាបិតានិងគ្រូបន្ទុកថ្នាក់',
      url: '',
    },
  ],

  closingText:
    'កិច្ចប្រជុំបានបញ្ចប់នៅម៉ោង ១១:០០ ព្រឹក នាថ្ងៃខែឆ្នាំដដែល ក្នុងបរិយាកាសរីករាយ យោគយល់ និងមានការឯកភាពខ្ពស់ពីគ្រប់ភាគីពាក់ព័ន្ធ។',
  closingLocation: 'ស្គន់',
  closingDay: '១៥',
  closingMonth: 'វិច្ឆិកា',
  closingYear: '២០២៦',
  chairpersonSignTitle: 'ប្រធានអង្គប្រជុំ',
  chairpersonSignName: 'លោក នាយកសាលា',
  recorderSignTitle: 'លេខាធិការ / អ្នកកត់ត្រា',
  recorderSignName: 'អ្នកគ្រូ លេខាធិការ',
};

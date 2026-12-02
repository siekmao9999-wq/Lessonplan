import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { generateActivityTailoredSvg, getStepIllustrations } from '@/lib/step-illustrations';

export const dynamic = 'force-dynamic';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'dummy_api_key_for_build',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CANDIDATE_MODELS = ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-3.1-pro-preview'];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      subject = '',
      grade = '',
      chapter = '',
      lessonTitle = '',
      subTopic = '',
      stepKey = '',
      stepName = '',
      activityTitle = '',
      lessonContent = '',
      content = '',
      teacherActivity = '',
      studentActivity = '',
      exerciseQuestion = '',
      exerciseHint = '',
      materials = '',
      objectives = [],
      focusStyle = 'auto',
      customNote = '',
    } = body;

    const activeContent = (lessonContent || content || '').trim();
    const activeTeacherAct = (teacherActivity || '').trim();
    const activeStudentAct = (studentActivity || '').trim();
    const topicLabel = subTopic || lessonTitle || subject || 'មេរៀន';
    const stepLabel = activityTitle || stepName || stepKey || 'សកម្មភាពមេរៀន';

    const sLower = (subject || '').toLowerCase();
    const fullTopic = (subject + ' ' + chapter + ' ' + lessonTitle + ' ' + subTopic + ' ' + stepName + ' ' + activityTitle + ' ' + activeContent).toLowerCase();
    const isNumberLineLesson =
      fullTopic.includes('អ័ក្ស') ||
      fullTopic.includes('អក្ស') ||
      fullTopic.includes('បន្ទាត់ចំនួន') ||
      fullTopic.includes('បន្ទាត់ចំនួនពិត') ||
      fullTopic.includes('បន្ទាត់') ||
      fullTopic.includes('រ៉ឺឡាទីវ') ||
      fullTopic.includes('រ៉ឺឡាទីប') ||
      fullTopic.includes('រឺឡាទីវ') ||
      fullTopic.includes('រឺឡាទីប') ||
      fullTopic.includes('ចំនួនគត់') ||
      fullTopic.includes('ចំនួនពិត') ||
      fullTopic.includes('អវិជ្ជមាន') ||
      fullTopic.includes('វិជ្ជមាន') ||
      fullTopic.includes('តម្លៃដាច់ខាត') ||
      fullTopic.includes('គល់') ||
      fullTopic.includes('អាប់ស៊ីស') ||
      fullTopic.includes('number line') ||
      fullTopic.includes('real number') ||
      fullTopic.includes('integer') ||
      ((sLower.includes('គណិត') || sLower.includes('math')) &&
        (fullTopic.includes('បន្ទាត់') || fullTopic.includes('ចំនួន') || fullTopic.includes('លេខ') || fullTopic.includes('axis')));

    // Detailed subject-specific pedagogical guidelines
    let subjectRules = '';
    if (isNumberLineLesson) {
      subjectRules = `
⚠️ ការណែនាំពិសេសដាច់ខាតសម្រាប់ «អ័ក្សចំនួន / បន្ទាត់ចំនួនពិត / ចំនួនគត់រ៉ឺឡាទីវ»៖
- ដាច់ខាតមិនត្រូវបង្កើតប្រអប់អត្ថបទធម្មតាទេ! ត្រូវតែគូសរូបបន្ទាត់ចំនួនពិត (Real Number Line Axis) សុទ្ធសាធ ១០០% ស្របតាមកម្មវិធីសិក្សាគណិតវិទ្យាថ្នាក់ទី៧៖
  1. បន្ទាត់អ័ក្សផ្តេក x'Ox ជាមួយព្រួញសងខាង (marker-start/marker-end)
  2. ចំណុចគល់ O មានកូអរដោនេ ០ (Origin)
  3. គំនូសក្រឹត្យ (ticks) និងលេខ៖ ចំនួនគត់អវិជ្ជមាននៅខាងឆ្វេង (-5, -4, -3, -2, -1), ចំណុច ០ នៅកណ្តាល, ចំនួនគត់វិជ្ជមាននៅខាងស្តាំ (+1, +2, +3, +4, +5)
  4. សម្គាល់ចំណុចគំរូ A(-3) ពណ៌ក្រហម និង B(+4) ពណ៌បៃតង
  5. ធ្នូតភ្ជាប់បង្ហាញចំនួនផ្ទុយគ្នា (-3 និង +3) ដែលមានចម្ងាយស្មើគ្នាពីគល់ O
  6. ព្រួញបញ្ជាក់ទិសដៅ៖ «⟵ ចំនួនគត់អវិជ្ជមាន (ℤ⁻) < ០» និង «ចំនួនគត់វិជ្ជមាន (ℤ⁺) > ០ ⟶»
  7. ប្រអប់ ៣ សង្ខេបខាងក្រោម៖ «ចំនួនគត់អវិជ្ជមាន», «ចំណុចគល់ ០ & តម្លៃដាច់ខាត», «ចំនួនគត់វិជ្ជមាន» ព្រមទាំងសំណុំ ℤ = ℤ⁻ ∪ {0} ∪ ℤ⁺
`;
    } else if (sLower.includes('គណិត') || sLower.includes('math')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «គណិតវិទ្យា» (Mathematics)៖
- ដាច់ខាតមិនត្រូវបង្កើតដ្យាក្រាមមុខវិជ្ជាផ្សេង! ត្រូវតែជាដ្យាក្រាមគណិតវិទ្យាសុទ្ធសាធ ១០០% ស្របតាមប្រធានបទ «${topicLabel}»។
- ត្រូវបង្ហាញ៖ រូបមន្តគណិតវិទ្យា (Math formulas), សមីការ, គំរូធរណីមាត្រ (Geometric figures), អ័ក្សកូអរដោនេ, ដ្យាក្រាមជំហានដោះស្រាយលំហាត់ ឬតារាងតម្លៃពិត។
- ហាមដាក់ប្រអប់ «សកម្មភាពគ្រូ» ឬ «សកម្មភាពសិស្ស»! ត្រូវបង្ហាញតែរូបមន្ត និងគំរូគណិតវិទ្យាសុទ្ធសាធ។
`;
    } else if (sLower.includes('រូប') || sLower.includes('physic')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «រូបវិទ្យា» (Physics)៖
- ត្រូវតែជាដ្យាក្រាមរូបវិទ្យាពិតប្រាកដស្របតាម «${topicLabel}»៖ បង្ហាញវ៉ិចទ័រកម្លាំង/ចលនា, សៀគ្វីអគ្គិសនី, ផ្លូវកាំរស្មីពន្លឺ, កម្តៅ/ទែម៉ូឌីណាមិច, រលក/លំយោល ឬរូបមន្តរូបវិទ្យាពាក់ព័ន្ធ (ឧ. F=ma, v=s/t, P=UI, Q=mcΔT)។
- ឆ្លុះបញ្ចាំងឧបករណ៍ពិសោធន៍ និងបាតុភូតរូបវិទ្យាដែលគ្រូកំពុងបង្ហាញ ឬសិស្សកំពុងពិសោធន៍/គណនា។
`;
    } else if (sLower.includes('គីមី') || sLower.includes('chem')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «គីមីវិទ្យា» (Chemistry)៖
- ត្រូវតែជាដ្យាក្រាមគីមីវិទ្យាស្របតាម «${topicLabel}»៖ សមីការប្រតិកម្មគីមី (សមតុល្យ), គំរូម៉ូលេគុល/អាតូម, កម្រិត pH, ស្រទាប់អេឡិចត្រុង, ឧបករណ៍ពិសោធន៍កែវបំពង់/ចង្កៀងអាល់កុល ឬដំណើរការប្រតិកម្ម។
- ភ្ជាប់ជាមួយសកម្មភាពពិសោធន៍ ឬការសង្កេតប្រតិកម្មរបស់សិស្សក្នុងថ្នាក់។
`;
    } else if (sLower.includes('ជីវ') || sLower.includes('bio')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «ជីវវិទ្យា» (Biology)៖
- ត្រូវតែជាដ្យាក្រាមជីវវិទ្យាស្របតាម «${topicLabel}»៖ រចនាសម្ព័ន្ធកោសិកា (រុក្ខជាតិ/សត្វ), វដ្តមីតូស/មេយ៉ូស, ច្រវាក់អាហារ/ប្រព័ន្ធអេកូឡូស៊ី, ហ្សែន/DNA, ច្បាប់មែនដែល, ឬសរីរាង្គមនុស្ស។
- បង្ហាញលំហូរ ឬដំណាក់កាលដែលសិស្សកំពុងសិក្សា និងពិភាក្សាជាក្រុម។
`;
    } else if (sLower.includes('ផែនដី') || sLower.includes('ភូមិ') || sLower.includes('earth') || sLower.includes('geo')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «ផែនដីវិទ្យា / ភូមិវិទ្យា» (Earth & Geography)៖
- ត្រូវបង្ហាញ៖ ស្រទាប់ផែនដី, ប្លាកតិចតូនិច, វដ្តទឹក, បរិយាកាស, ផែនទីភូមិសាស្ត្រ, សណ្ឋានដី ឬខ្សែសង្វាក់សេដ្ឋកិច្ចស្របតាម «${topicLabel}»។
- ឆ្លុះបញ្ចាំងពីសកម្មភាពសង្កេតផែនទី ឬការវិភាគបាតុភូតធម្មជាតិរបស់សិស្ស។
`;
    } else if (sLower.includes('ខ្មែរ') || sLower.includes('អក្សរ') || sLower.includes('តែង')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «ភាសាខ្មែរ / អក្សរសិល្ប៍ខ្មែរ» (Khmer Literature)៖
- ត្រូវបង្ហាញ៖ ដ្យាក្រាមវិភាគដំណើររឿង (ផ្តើមរឿង ហេតុការណ៍ ជម្លោះ បញ្ចប់), ដ្យាក្រាមវិភាគតួអង្គ, រចនាសម្ព័ន្ធតែងសេចក្តី (អារម្ភកថា តួសេចក្តី បញ្ចប់សេចក្តី) ឬវេយ្យាករណ៍ខ្មែរស្របតាម «${topicLabel}»។
- ភ្ជាប់នឹងសកម្មភាពសិស្សដែលកំពុងអាន វិភាគ ឬសរសេរ។
`;
    } else if (sLower.includes('ប្រវត្តិ') || sLower.includes('history')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «ប្រវត្តិវិទ្យា» (History)៖
- ត្រូវបង្ហាញ៖ បន្ទាត់ពេលវេលាប្រវត្តិសាស្ត្រ (Timeline), មូលហេតុ ព្រឹត្តិការណ៍ និងផលវិបាក, រចនាសម្ព័ន្ធគ្រប់គ្រងរដ្ឋ ឬការប្រៀបធៀបសម័យកាលស្របតាម «${topicLabel}»។
`;
    } else if (sLower.includes('សីលធម៌') || sLower.includes('ពលរដ្ឋ')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «សីលធម៌-ពលរដ្ឋ» (Civics)៖
- ត្រូវបង្ហាញ៖ ដ្យាក្រាមសិទ្ធិ និងកាតព្វកិច្ច, ដើមឈើសិទ្ធិមនុស្ស, សសរទ្រូងនៃអំណាចរដ្ឋ, ឬការសម្រេចចិត្តបែបសីលធម៌។
`;
    } else if (sLower.includes('ព័ត៌មាន') || sLower.includes('ict') || sLower.includes('កុំព្យូទ័រ')) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មុខវិជ្ជា «ព័ត៌មានវិទ្យា» (ICT)៖
- ត្រូវបង្ហាញ៖ ដ្យាក្រាមលំហូរកូដ Flowchart (Start, Process, Decision, End), ស្ថាបត្យកម្មកុំព្យូទ័រ, បណ្តាញ Network, ឬកូដឡូជីខល។
`;
    }

    // Custom focus style guidelines
    let styleGuideline = '';
    if (focusStyle === 'formula') {
      styleGuideline = 'ផ្តោតខ្លាំងលើរូបមន្ត ទ្រឹស្តីបទ សមីការ និងឧទាហរណ៍ដោះស្រាយជាជំហានៗ។';
    } else if (focusStyle === 'flow') {
      styleGuideline = 'ផ្តោតលើលំហូរសកម្មភាព ដំណើរការពីជំហានទី១ ដល់ទី៣ ជាមួយព្រួញតភ្ជាប់ច្បាស់លាស់។';
    } else if (focusStyle === 'experiment') {
      styleGuideline = 'ផ្តោតលើការរៀបចំពិសោធន៍ ឧបករណ៍ពិសោធន៍ និងបាតុភូតដែលត្រូវសង្កេត។';
    } else if (focusStyle === 'compare') {
      styleGuideline = 'ផ្តោតលើតារាងប្រៀបធៀប ឬ ដ្យាក្រាម Venn ប្រៀបធៀបភាពដូចនិងខុសគ្នា។';
    }

    const prompt = `
អ្នកគឺជាអ្នកជំនាញបង្កើតដ្យាក្រាមអប់រំ និងគំនូរបច្ចេកទេសគរុកោសល្យកម្ពុជា (MoEYS Educational Diagram & Concept Map Specialist) សម្រាប់កម្រិតបឋម អនុវិទ្យាល័យ និងវិទ្យាល័យនៃក្រសួងអប់រំ យុវជន និងកីឡា។

គោលដៅសំខាន់បំផុត៖
សូមបង្កើតរូបភាពជាដ្យាក្រាម SVG (Scalable Vector Graphics) មួយដែល «ត្រូវឥតខ្ចោះទៅតាមខ្លឹមសារមេរៀន» និង «ត្រូវនឹងសកម្មភាពបង្រៀនជាក់ស្តែង» តែម្តង!

ព័ត៌មានមេរៀន និងសកម្មភាព៖
- មុខវិជ្ជា/ឯកទេស៖ ${subject || 'គណិតវិទ្យា'} (${grade || 'ថ្នាក់ទី១០'})
- ជំពូក៖ ${chapter || ''}
- មេរៀន៖ ${lessonTitle || ''}
- ចំណងជើងរង/ប្រធានបទជាក់លាក់៖ ${subTopic || lessonTitle || ''}
- ផ្នែក/សកម្មភាពដែលត្រូវបំពាក់ដ្យាក្រាម៖ ${stepLabel}
- ខ្លឹមសារមេរៀនជាក់ស្តែងក្នុងជំហាននេះ៖ ${activeContent || 'ខ្លឹមសារមេរៀន'}
- សកម្មភាពគ្រូ (Teacher Activity)៖ ${activeTeacherAct || 'គ្រូពន្យល់ ណែនាំ និងសម្របសម្រួល'}
- សកម្មភាពសិស្ស (Student Activity)៖ ${activeStudentAct || 'សិស្សពិភាក្សា អនុវត្ត និងដោះស្រាយលំហាត់'}
${exerciseQuestion ? `- លំហាត់/សំណួរអនុវត្តជាក់ស្តែង៖ ${exerciseQuestion}` : ''}
${exerciseHint ? `- ការណែនាំដំណោះស្រាយ៖ ${exerciseHint}` : ''}
${materials ? `- សម្ភារឧបទេស៖ ${materials}` : ''}
${Array.isArray(objectives) && objectives.length > 0 ? `- វត្ថុបំណងមេរៀន៖ ${objectives.join(', ')}` : ''}
${customNote ? `- ការណែនាំបន្ថែមរបស់គ្រូ៖ ${customNote}` : ''}
${styleGuideline ? `- ទម្រង់ដែលគ្រូចង់បាន៖ ${styleGuideline}` : ''}
${subjectRules}

⚠️ តម្រូវការខ្លឹមសារក្នុងដ្យាក្រាម (Core Subject Concept & Educational Diagram)៖
1. ហាមដាច់ខាតមិនត្រូវដាក់ប្រអប់ «សកម្មភាពគ្រូ» ឬ «សកម្មភាពសិស្ស» ឡើយ! ដ្យាក្រាមជាឧបករណ៍ឧបទេសបង្រៀន (Teaching Aid) សម្រាប់សិស្សមើលយល់ខ្លឹមសារមេរៀន។
2. ត្រូវតែជាគំនូសតំណាងវិទ្យាសាស្ត្រពិតប្រាកដ (ដូចជា បន្ទាត់ចំនួនពិត, អ័ក្សកូអរដោនេ, រូបធរណីមាត្រ, រូបមន្តគណិតវិទ្យា, សៀគ្វីអគ្គិសនី, ឧបករណ៍ពិសោធន៍, កោសិកាជីវវិទ្យា, ផែនទី ឬបន្ទាត់ពេលវេលា)។
3. ប្រសិនបើមានប្រអប់សង្ខេប ត្រូវដាក់ជា៖
   - Card ១ (គោលការណ៍គ្រឹះ/និយមន័យ)៖ បង្ហាញនិយមន័យ ទ្រឹស្តីបទ ឬសញ្ញាណគ្រឹះនៃមេរៀន «${topicLabel}»
   - Card ២ (រូបមន្ត/គំរូតំណាង)៖ បង្ហាញរូបមន្តគន្លឹះ ឬគំនូសបំព្រួញតំណាងវិទ្យាសាស្ត្រ
   - Card ៣ (ឧទាហរណ៍ជាក់ស្តែង & អនុវត្ត)៖ បង្ហាញឧទាហរណ៍ជាក់ស្តែង លំហាត់គំរូ ឬការផ្សារភ្ជាប់ PISA
4. បំពាក់ព្រួញតភ្ជាប់ ឬនិមិត្តសញ្ញាបង្ហាញលំហូរយល់ដឹងរវាងផ្នែកនានា។

តម្រូវការបច្ចេកទេស SVG៖
1. បង្កើតកូដ SVG សុទ្ធសាធ (valid SVG code) ដែលចាប់ផ្តើមដោយ <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 195"> និងបញ្ចប់ដោយ </svg>។
2. ទំហំ viewBox="0 0 580 195" សមស្របឥតខ្ចោះនឹងទម្រង់ក្រដាស A4 ក្នុងកិច្ចតែងការបង្រៀន។
3. ពណ៌បែបគរុកោសល្យខ្មែរទំនើប (Professional Educational Theme)៖ ផ្ទៃក្រោយស្រាល (#f8fafc), ស៊ុម Card ស្អាត, មាន gradient ឬពណ៌ស្រទន់តាមមុខវិជ្ជា។
4. អក្សរខ្មែរត្រូវប្រើ font-family="'Kantumruy Pro', 'Battambang', sans-serif"។
5. អក្សរខ្មែរត្រូវតែត្រឹមត្រូវតាមអក្ខរាវិរុទ្ធ មិនឱ្យកាត់ដាច់ ឬជាន់គ្នាឡើយ។
6. ហាមដាច់ខាតមិនត្រូវដាក់ការពន្យល់ជាអក្សរធម្មតា ឬ Markdown (គ្មាន \`\`\`xml ឬ \`\`\`svg ឡើយ)។ បញ្ចេញតែកូដ <svg>...</svg> សុទ្ធសាធ ១០០% ប៉ុណ្ណោះ។
`;

    let svgOutput: string | null = null;

    for (const model of CANDIDATE_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            temperature: 0.25,
          },
        });

        const text = response?.text?.trim();
        if (text) {
          // Extract SVG if wrapped in markdown
          const match = text.match(/<svg[\s\S]*?<\/svg>/i);
          if (match) {
            svgOutput = match[0];
            break;
          } else if (text.startsWith('<svg') && text.endsWith('</svg>')) {
            svgOutput = text;
            break;
          }
        }
      } catch (err: any) {
        console.warn(`[Generate Diagram] Model ${model} warning:`, err?.message || err);
      }
    }

    if (svgOutput) {
      const dataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svgOutput.trim());
      const caption = `ដ្យាក្រាមគរុកោសល្យ៖ ${stepLabel} — ${topicLabel}`;
      return NextResponse.json({
        success: true,
        svg: svgOutput,
        dataUri,
        caption,
        isAiGenerated: true,
      });
    }

    // 100% Reliable Fallback: Generate an SVG that strictly incorporates the exact lesson content & activity!
    const fallbackSvg = generateActivityTailoredSvg({
      subject,
      grade,
      chapter,
      lessonTitle,
      subTopic,
      stepKey,
      stepName,
      activityTitle: stepLabel,
      lessonContent: activeContent,
      teacherActivity: activeTeacherAct,
      studentActivity: activeStudentAct,
      exerciseQuestion,
      focusStyle,
    });

    const fallbackDataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(fallbackSvg.trim());
    const fallbackCaption = `ដ្យាក្រាមគរុកោសល្យ៖ ${stepLabel} — ${topicLabel}`;

    return NextResponse.json({
      success: true,
      svg: fallbackSvg,
      dataUri: fallbackDataUri,
      caption: fallbackCaption,
      isFallback: true,
    });
  } catch (error: any) {
    console.error('Error generating diagram:', error?.message || error);
    // Even on uncaught error, deliver a graceful tailored SVG response
    try {
      const safeFallbackSvg = generateActivityTailoredSvg({
        subject: 'មុខវិជ្ជា',
        lessonTitle: 'ខ្លឹមសារមេរៀន និងសកម្មភាពបង្រៀន',
      });
      return NextResponse.json({
        success: true,
        svg: safeFallbackSvg,
        dataUri: 'data:image/svg+xml;utf8,' + encodeURIComponent(safeFallbackSvg.trim()),
        caption: 'ដ្យាក្រាមខ្លឹមសារ និងសកម្មភាពបង្រៀន',
        isFallback: true,
      });
    } catch {
      return NextResponse.json(
        { success: false, error: 'មានបញ្ហាបច្ចេកទេសក្នុងការបង្កើតរូបភាព' },
        { status: 500 }
      );
    }
  }
}

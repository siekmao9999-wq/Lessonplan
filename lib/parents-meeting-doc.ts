import { ParentsMeetingData } from './parents-meeting-types';
import { toKhmerNum } from '@/components/SchoolDashboardView';
import { WORD_HTML_NO_PROOF_CSS, WORD_HTML_PROOFING_XML } from './docx-proofing';

export function generateParentsMeetingPlainText(data: ParentsMeetingData): string {
  let text = `ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ\n\n${data.schoolName}\n\n`;
  text += `${data.docTitle.toUpperCase()}\n\n`;

  text += `១. ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ\n`;
  text += `• កាលបរិច្ឆេទប្រជុំ៖ ${data.meetingDate}\n`;
  text += `• ពេលវេលាចាប់ផ្តើម៖ ${data.startTime} ពេលវេលាបញ្ចប់៖ ${data.endTime}\n`;
  text += `• ទីកន្លែង / បន្ទប់៖ ${data.location}\n`;
  text += `• ប្រធានអង្គប្រជុំ៖ ${data.chairpersonName} (${data.chairpersonRole})\n`;
  text += `• អ្នកកត់ត្រា (លេខាធិការ)៖ ${data.recorderName} (${data.recorderRole})\n`;
  text += `• ចំនួនអ្នកចូលរួមសរុប៖ ${data.totalAttendees} នាក់ (ស្រី ${data.femaleAttendees} នាក់)\n`;
  text += `• តំណាងសាលា/គ្រូបង្រៀន៖ ${data.schoolRepsCount} នាក់\n`;
  text += `• អាណាព្យាបាលសិស្ស៖ ${data.parentsCount} នាក់\n`;
  text += `• គោលបំណងសំខាន់នៃកិច្ចប្រជុំ៖ ${data.meetingGoal}\n\n`;

  text += `២. របៀបវារៈនៃកិច្ចប្រជុំ (ដំណើរការកិច្ចប្រជុំ)\n`;
  text += `${data.agenda1Title}\n`;
  data.agenda1Points.forEach((p) => {
    text += `• ${p}\n`;
  });

  text += `\n${data.agenda2Title}\n`;
  text += `• ផ្នែកចំណេះដឹង (ការសិក្សា)៖\n`;
  data.academicPoints.forEach((p) => {
    text += `  - ${p}\n`;
  });
  text += `• ផ្នែកសីលធម៌ និងវិន័យ៖\n`;
  data.disciplinePoints.forEach((p) => {
    text += `  - ${p}\n`;
  });

  text += `\n${data.agenda3Title}\n`;
  data.schoolRulesPoints.forEach((p) => {
    text += `• ${p}\n`;
  });

  text += `\n${data.agenda4Title}\n`;
  data.parentQuestions.forEach((q, idx) => {
    text += `សំណួរ/សំណូមពរពីអាណាព្យាបាលទី${toKhmerNum(idx + 1)} (ឈ្មោះ៖ ${q.parentName})៖\n`;
    text += `• ${q.question}\n`;
    text += `• ការបកស្រាយរបស់សាលា៖ ${q.schoolResponse}\n`;
  });

  text += `\n៣. សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items)\n`;
  text += `ល.រ\tសកម្មភាពដែលត្រូវអនុវត្ត\tអ្នកទទួលខុសត្រូវ\tកាលបរិច្ឆេទកំណត់\tស្ថានភាព\n`;
  data.actionItems.forEach((act, idx) => {
    text += `${toKhmerNum(idx + 1)}\t${act.action}\t${act.assignee}\t${act.dueDate}\t${act.status}\n`;
  });

  text += `\n៤. ឯកសារភ្ជាប់ / រូបភាពសកម្មភាពនៃកិច្ចប្រជុំ (ភ្ជាប់រូបភាពចំនួន ${toKhmerNum(data.photos.length)} សន្លឹក)\n`;
  data.photos.forEach((ph, idx) => {
    text += `រូបថតទី${toKhmerNum(idx + 1)}៖ ${ph.title} - ${ph.caption}\n`;
  });

  text += `\n៥. ការបិទកិច្ចប្រជុំ\n`;
  text += `${data.closingText}\n\n`;
  text += `ធ្វើនៅ ${data.closingLocation}, ថ្ងៃទី${data.closingDay} ខែ${data.closingMonth} ឆ្នាំ${data.closingYear}\n\n`;
  text += `ប្រធានអង្គប្រជុំ\t\t\t\tលេខាធិការ / អ្នកកត់ត្រា\n`;
  text += `(ហត្ថលេខា និងឈ្មោះ)\t\t\t\t(ហត្ថលេខា និងឈ្មោះ)\n\n\n`;
  text += `${data.chairpersonSignName}\t\t\t\t${data.recorderSignName}\n`;

  return text;
}

export function generateParentsMeetingWordHtml(data: ParentsMeetingData): string {
  return `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${data.docTitle} - ${data.schoolName}</title>
      ${WORD_HTML_PROOFING_XML}
      <style>
        ${WORD_HTML_NO_PROOF_CSS}
        body { font-family: 'Khmer OS Siemreap', 'Kantumruy Pro', sans-serif; font-size: 11pt; line-height: 1.6; }
        .header-moul { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-size: 12pt; text-align: center; }
        .title { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-size: 13pt; text-align: center; margin: 15px 0; }
        .subtitle { font-weight: bold; margin-top: 15px; margin-bottom: 5px; }
        .table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        .table th, .table td { border: 1px solid #333333; padding: 6px 8px; text-align: left; }
        .table th { background-color: #f1f5f9; font-weight: bold; text-align: center; }
        .signatures { width: 100%; text-align: center; margin-top: 40px; }
        .signatures td { vertical-align: top; width: 50%; }
        ul { margin-top: 4px; margin-bottom: 8px; padding-left: 20px; }
        li { margin-bottom: 3px; }
      </style>
    </head>
    <body>
      <div class="header-moul">ព្រះរាជាណាចក្រកម្ពុជា<br>ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
      <p style="text-align:center;">៚ ————— ៚</p>
      <p><strong>${data.schoolName}</strong></p>
      
      <div class="title">${data.docTitle}</div>

      <div class="subtitle">១. ព័ត៌មានទូទៅនៃកិច្ចប្រជុំ</div>
      <ul>
        <li><strong>កាលបរិច្ឆេទប្រជុំ៖</strong> ${data.meetingDate}</li>
        <li><strong>ពេលវេលាចាប់ផ្តើម៖</strong> ${data.startTime} <strong>ពេលវេលាបញ្ចប់៖</strong> ${data.endTime}</li>
        <li><strong>ទីកន្លែង / បន្ទប់៖</strong> ${data.location}</li>
        <li><strong>ប្រធានអង្គប្រជុំ៖</strong> ${data.chairpersonName} (${data.chairpersonRole})</li>
        <li><strong>អ្នកកត់ត្រា (លេខាធិការ)៖</strong> ${data.recorderName} (${data.recorderRole})</li>
        <li><strong>ចំនួនអ្នកចូលរួមសរុប៖</strong> ${data.totalAttendees} នាក់ (ស្រី ${data.femaleAttendees} នាក់)</li>
        <li><strong>តំណាងសាលា/គ្រូបង្រៀន៖</strong> ${data.schoolRepsCount} នាក់</li>
        <li><strong>អាណាព្យាបាលសិស្ស៖</strong> ${data.parentsCount} នាក់</li>
        <li><strong>គោលបំណងសំខាន់នៃកិច្ចប្រជុំ៖</strong> ${data.meetingGoal}</li>
      </ul>

      <div class="subtitle">២. របៀបវារៈនៃកិច្ចប្រជុំ (ដំណើរការកិច្ចប្រជុំ)</div>
      <p><strong>${data.agenda1Title}</strong></p>
      <ul>
        ${data.agenda1Points.map((p) => `<li>${p}</li>`).join('')}
      </ul>

      <p><strong>${data.agenda2Title}</strong></p>
      <p style="margin-left: 15px;"><strong>• ផ្នែកចំណេះដឹង (ការសិក្សា)៖</strong></p>
      <ul style="margin-left: 15px;">
        ${data.academicPoints.map((p) => `<li>${p}</li>`).join('')}
      </ul>
      <p style="margin-left: 15px;"><strong>• ផ្នែកសីលធម៌ និងវិន័យ៖</strong></p>
      <ul style="margin-left: 15px;">
        ${data.disciplinePoints.map((p) => `<li>${p}</li>`).join('')}
      </ul>

      <p><strong>${data.agenda3Title}</strong></p>
      <ul>
        ${data.schoolRulesPoints.map((p) => `<li>${p}</li>`).join('')}
      </ul>

      <p><strong>${data.agenda4Title}</strong></p>
      ${data.parentQuestions
        .map(
          (q, idx) => `
        <div style="margin-left: 15px; margin-bottom: 10px;">
          <p><strong>សំណួរ/សំណូមពរពីអាណាព្យាបាលទី${toKhmerNum(idx + 1)} (ឈ្មោះ៖ ${q.parentName})៖</strong></p>
          <ul>
            <li>${q.question}</li>
            <li><strong>ការបកស្រាយរបស់សាលា៖</strong> ${q.schoolResponse}</li>
          </ul>
        </div>
      `
        )
        .join('')}

      <div class="subtitle">៣. សេចក្តីសម្រេច និងចំណុចត្រូវអនុវត្តបន្ត (Action Items)</div>
      <table class="table">
        <thead>
          <tr>
            <th style="width: 8%;">ល.រ</th>
            <th style="width: 42%;">សកម្មភាពដែលត្រូវអនុវត្ត</th>
            <th style="width: 20%;">អ្នកទទួលខុសត្រូវ</th>
            <th style="width: 15%;">កាលបរិច្ឆេទកំណត់</th>
            <th style="width: 15%;">ស្ថានភាព</th>
          </tr>
        </thead>
        <tbody>
          ${data.actionItems
            .map(
              (act, idx) => `
            <tr>
              <td style="text-align: center;">${toKhmerNum(idx + 1)}</td>
              <td>${act.action}</td>
              <td>${act.assignee}</td>
              <td>${act.dueDate}</td>
              <td style="text-align: center;">${act.status}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <div class="subtitle">៤. ឯកសារភ្ជាប់ / រូបភាពសកម្មភាពនៃកិច្ចប្រជុំ</div>
      <p><em>(សូមភ្ជាប់រូបភាពសកម្មភាពជាក់ស្តែងយ៉ាងតិច ៥ សន្លឹកនៅទីនេះ)</em></p>
      <ul>
        ${data.photos.map((ph, idx) => `<li><strong>រូបថតទី${toKhmerNum(idx + 1)}៖</strong> ${ph.title} - ${ph.caption}</li>`).join('')}
      </ul>

      <div class="subtitle">៥. ការបិទកិច្ចប្រជុំ</div>
      <p style="text-indent: 30px;">${data.closingText}</p>
      
      <p style="text-align: right; margin-top: 20px;">
        ធ្វើនៅ ${data.closingLocation}, ថ្ងៃទី${data.closingDay} ខែ${data.closingMonth} ឆ្នាំ${data.closingYear}
      </p>

      <table class="signatures">
        <tr>
          <td>
            <strong>${data.chairpersonSignTitle}</strong><br>
            (ហត្ថលេខា និងឈ្មោះ)<br><br><br><br>
            <strong>${data.chairpersonSignName}</strong>
          </td>
          <td>
            <strong>${data.recorderSignTitle}</strong><br>
            (ហត្ថលេខា និងឈ្មោះ)<br><br><br><br>
            <strong>${data.recorderSignName}</strong>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

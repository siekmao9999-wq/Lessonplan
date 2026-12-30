import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { generateActivityTailoredSvg } from '@/lib/step-illustrations';

export const dynamic = 'force-dynamic';

const CANDIDATE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

function sanitizeSvg(rawSvg: string): string {
  let svg = rawSvg.trim();
  // Strip any script tags or foreignObject elements
  svg = svg.replace(/<script[\s\S]*?<\/script>/gi, '');
  svg = svg.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  // Strip inline event handlers like onclick="..."
  svg = svg.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Strip javascript: hrefs
  svg = svg.replace(/(xlink:href|href)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, '');

  // Ensure xmlns attribute exists on root <svg>
  if (!/xmlns\s*=/i.test(svg.slice(0, 200))) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

function escapeXml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildGroupWorkFallbackSvg(params: {
  subject: string;
  grade: string;
  topicLabel: string;
  stepLabel: string;
  customNote?: string;
}): string {
  const { subject, grade, topicLabel, stepLabel, customNote } = params;
  const title = escapeXml((topicLabel || subject || 'មេរៀន').slice(0, 42));
  const subtitle = escapeXml((customNote || stepLabel || 'ការពិភាក្សា និងដោះស្រាយលំហាត់ជាក្រុម').slice(0, 52));
  const badge = escapeXml(`${subject || 'គណិតវិទ្យា'}${grade ? ` • ${grade}` : ''}`.slice(0, 30));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280" width="100%" height="100%">
  <defs>
    <linearGradient id="gwHeader" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#4f46e5"/>
    </linearGradient>
    <linearGradient id="gwBg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f0f9ff"/>
      <stop offset="100%" stop-color="#f8fafc"/>
    </linearGradient>
    <filter id="gwShadow" x="-6%" y="-6%" width="112%" height="118%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.08"/>
    </filter>
  </defs>
  <rect width="640" height="280" rx="14" fill="url(#gwBg)" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="0" y="0" width="640" height="44" rx="14" fill="url(#gwHeader)"/>
  <rect x="0" y="30" width="640" height="14" fill="url(#gwHeader)"/>
  <text x="18" y="28" font-family="'Kantumruy Pro', 'Battambang', sans-serif" font-weight="bold" font-size="14" fill="#ffffff">
    👥 ការងារក្រុមសិស្ស៖ ${title}
  </text>
  <rect x="468" y="10" width="154" height="24" rx="12" fill="rgba(255,255,255,0.2)"/>
  <text x="545" y="26" font-family="'Kantumruy Pro', 'Battambang', sans-serif" font-weight="bold" font-size="11" fill="#f8fafc" text-anchor="middle">
    ${badge}
  </text>

  <!-- Round collaboration table scene -->
  <g filter="url(#gwShadow)">
    <ellipse cx="215" cy="182" rx="108" ry="42" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
    <ellipse cx="215" cy="176" rx="92" ry="32" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.5"/>
    <!-- Worksheets on table -->
    <rect x="164" y="160" width="44" height="30" rx="3" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.2" transform="rotate(-6 186 175)"/>
    <line x1="171" y1="168" x2="200" y2="168" stroke="#d97706" stroke-width="1.5"/>
    <line x1="171" y1="175" x2="196" y2="175" stroke="#f59e0b" stroke-width="1.2"/>
    <rect x="220" y="162" width="46" height="30" rx="3" fill="#dcfce7" stroke="#16a34a" stroke-width="1.2" transform="rotate(7 243 177)"/>
    <line x1="227" y1="170" x2="258" y2="170" stroke="#15803d" stroke-width="1.5"/>
    <line x1="227" y1="177" x2="252" y2="177" stroke="#22c55e" stroke-width="1.2"/>
  </g>

  <!-- 4 Students collaborating around the table -->
  <!-- Student 1 (Top-Left) -->
  <g transform="translate(132, 92)">
    <circle cx="0" cy="0" r="18" fill="#fcd34d" stroke="#b45309" stroke-width="1.5"/>
    <path d="M-16,-4 Q0,-22 16,-4 Q10,-10 -10,-10 Z" fill="#1e293b"/>
    <circle cx="-5" cy="2" r="2" fill="#1e293b"/>
    <circle cx="5" cy="2" r="2" fill="#1e293b"/>
    <path d="M-5,8 Q0,13 5,8" fill="none" stroke="#92400e" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M-24,42 Q-22,18 0,18 Q22,18 24,42 Z" fill="#0ea5e9"/>
    <text x="0" y="34" font-family="'Kantumruy Pro', sans-serif" font-size="9" font-weight="bold" fill="#ffffff" text-anchor="middle">ប្រធាន</text>
  </g>

  <!-- Student 2 (Top-Right) -->
  <g transform="translate(298, 92)">
    <circle cx="0" cy="0" r="18" fill="#fed7aa" stroke="#c2410c" stroke-width="1.5"/>
    <path d="M-17,-3 Q0,-23 17,-3 L14,-9 Q0,-16 -14,-9 Z" fill="#334155"/>
    <circle cx="-5" cy="2" r="2" fill="#1e293b"/>
    <circle cx="5" cy="2" r="2" fill="#1e293b"/>
    <path d="M-4,8 Q0,12 4,8" fill="none" stroke="#9a3412" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M-24,42 Q-22,18 0,18 Q22,18 24,42 Z" fill="#10b981"/>
    <text x="0" y="34" font-family="'Kantumruy Pro', sans-serif" font-size="9" font-weight="bold" fill="#ffffff" text-anchor="middle">លេខា</text>
  </g>

  <!-- Student 3 (Bottom-Left) -->
  <g transform="translate(115, 200)">
    <circle cx="0" cy="0" r="17" fill="#fde68a" stroke="#b45309" stroke-width="1.5"/>
    <path d="M-16,-4 Q0,-21 16,-4" fill="none" stroke="#0f172a" stroke-width="6" stroke-linecap="round"/>
    <circle cx="-5" cy="2" r="1.8" fill="#1e293b"/>
    <circle cx="5" cy="2" r="1.8" fill="#1e293b"/>
    <path d="M-4,8 Q0,12 4,8" fill="none" stroke="#92400e" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M-22,40 Q-20,18 0,18 Q20,18 22,40 Z" fill="#6366f1"/>
    <text x="0" y="33" font-family="'Kantumruy Pro', sans-serif" font-size="8.5" font-weight="bold" fill="#ffffff" text-anchor="middle">អ្នកគិត</text>
  </g>

  <!-- Student 4 (Bottom-Right) -->
  <g transform="translate(316, 200)">
    <circle cx="0" cy="0" r="17" fill="#fed7aa" stroke="#c2410c" stroke-width="1.5"/>
    <path d="M-16,-4 Q0,-21 16,-4" fill="none" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
    <circle cx="-5" cy="2" r="1.8" fill="#1e293b"/>
    <circle cx="5" cy="2" r="1.8" fill="#1e293b"/>
    <path d="M-4,8 Q0,12 4,8" fill="none" stroke="#9a3412" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M-22,40 Q-20,18 0,18 Q20,18 22,40 Z" fill="#f59e0b"/>
    <text x="0" y="33" font-family="'Kantumruy Pro', sans-serif" font-size="8.5" font-weight="bold" fill="#ffffff" text-anchor="middle">បទបង្ហាញ</text>
  </g>

  <!-- Right Panel: 3 Clear Collaboration Steps -->
  <g filter="url(#gwShadow)">
    <rect x="380" y="64" width="240" height="58" rx="10" fill="#ffffff" stroke="#bae6fd" stroke-width="1.5"/>
    <rect x="392" y="76" width="28" height="28" rx="8" fill="#0284c7"/>
    <text x="406" y="95" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="13" fill="#ffffff" text-anchor="middle">១</text>
    <text x="430" y="88" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="12" fill="#0c4a6e">អានប្រធាន &amp; ចែកតួនាទី</text>
    <text x="430" y="108" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" fill="#475569">ពិភាក្សាខ្លឹមសារ ${title.slice(0, 22)}</text>

    <rect x="380" y="132" width="240" height="58" rx="10" fill="#ffffff" stroke="#bbf7d0" stroke-width="1.5"/>
    <rect x="392" y="144" width="28" height="28" rx="8" fill="#16a34a"/>
    <text x="406" y="163" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="13" fill="#ffffff" text-anchor="middle">២</text>
    <text x="430" y="156" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="12" fill="#14532d">ដោះស្រាយ &amp; ផ្ទៀងផ្ទាត់</text>
    <text x="430" y="176" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" fill="#475569">សរសេរចម្លើយ និងគំនូសតាងរួម</text>

    <rect x="380" y="200" width="240" height="58" rx="10" fill="#ffffff" stroke="#ddd6fe" stroke-width="1.5"/>
    <rect x="392" y="212" width="28" height="28" rx="8" fill="#7c3aed"/>
    <text x="406" y="231" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="13" fill="#ffffff" text-anchor="middle">៣</text>
    <text x="430" y="224" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="12" fill="#4c1d95">ធ្វើបទបង្ហាញ &amp; សំយោគ</text>
    <text x="430" y="244" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" fill="#475569">ចែករំលែកលទ្ធផលទូទាំងថ្នាក់</text>
  </g>

  <text x="215" y="264" font-family="'Kantumruy Pro', sans-serif" font-size="11" font-weight="bold" fill="#334155" text-anchor="middle">
    ${subtitle}
  </text>
</svg>`;
}

function buildFactorsAndMultiplesSvg(topicLabel: string, grade: string): string {
  const safeTopic = escapeXml((topicLabel || 'តួចែក និងពហុគុណ').slice(0, 44));
  const safeGrade = escapeXml(grade || 'ថ្នាក់ទី៧');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280" width="100%" height="100%">
  <defs>
    <linearGradient id="fmHeader" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1d4ed8"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
    <filter id="fmCard" x="-5%" y="-5%" width="110%" height="115%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.07"/>
    </filter>
  </defs>
  <rect width="640" height="280" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="0" y="0" width="640" height="44" rx="14" fill="url(#fmHeader)"/>
  <rect x="0" y="30" width="640" height="14" fill="url(#fmHeader)"/>
  <text x="18" y="28" font-family="'Kantumruy Pro', 'Battambang', sans-serif" font-weight="bold" font-size="14" fill="#ffffff">
    🔢 គណិតវិទ្យា (${safeGrade})៖ ${safeTopic}
  </text>

  <!-- Left Card: តួចែក (Divisors of 12) -->
  <g filter="url(#fmCard)">
    <rect x="18" y="58" width="292" height="162" rx="12" fill="#ffffff" stroke="#93c5fd" stroke-width="1.8"/>
    <rect x="18" y="58" width="292" height="32" rx="12" fill="#dbeafe"/>
    <rect x="18" y="78" width="292" height="12" fill="#dbeafe"/>
    <text x="164" y="79" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="13" fill="#1e3a8a" text-anchor="middle">
      ១. តួចែក (Divisors) — ឧ. ចំនួន 12
    </text>
    <!-- Factor Tree / Center Node -->
    <circle cx="164" cy="116" r="19" fill="#2563eb"/>
    <text x="164" y="121" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="14" fill="#ffffff" text-anchor="middle">12</text>
    <line x1="146" y1="127" x2="72" y2="156" stroke="#3b82f6" stroke-width="1.8"/>
    <line x1="154" y1="133" x2="118" y2="156" stroke="#3b82f6" stroke-width="1.8"/>
    <line x1="164" y1="135" x2="164" y2="156" stroke="#3b82f6" stroke-width="1.8"/>
    <line x1="174" y1="133" x2="210" y2="156" stroke="#3b82f6" stroke-width="1.8"/>
    <line x1="182" y1="127" x2="256" y2="156" stroke="#3b82f6" stroke-width="1.8"/>

    <!-- Divisor Pills -->
    <g font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="12" text-anchor="middle">
      <circle cx="52" cy="168" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
      <text x="52" y="172" fill="#1e40af">1</text>
      <circle cx="96" cy="168" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
      <text x="96" y="172" fill="#1e40af">2</text>
      <circle cx="140" cy="168" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
      <text x="140" y="172" fill="#1e40af">3</text>
      <circle cx="184" cy="168" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
      <text x="184" y="172" fill="#1e40af">4</text>
      <circle cx="228" cy="168" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
      <text x="228" y="172" fill="#1e40af">6</text>
      <circle cx="272" cy="168" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
      <text x="272" y="172" fill="#1e40af">12</text>
    </g>
    <text x="164" y="206" font-family="'Kantumruy Pro', sans-serif" font-size="11" fill="#334155" text-anchor="middle">
      12 = 1×12 = 2×6 = 3×4  (ចែកដាច់សំណល់ 0)
    </text>
  </g>

  <!-- Right Card: ពហុគុណ (Multiples of 3) -->
  <g filter="url(#fmCard)">
    <rect x="330" y="58" width="292" height="162" rx="12" fill="#ffffff" stroke="#6ee7b7" stroke-width="1.8"/>
    <rect x="330" y="58" width="292" height="32" rx="12" fill="#d1fae5"/>
    <rect x="330" y="78" width="292" height="12" fill="#d1fae5"/>
    <text x="476" y="79" font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="13" fill="#065f46" text-anchor="middle">
      ២. ពហុគុណ (Multiples) — ឧ. ពហុគុណនៃ 3
    </text>

    <!-- Jump Arrows on Number Strip -->
    <path d="M362,136 Q390,104 418,136" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="390" y="113" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" font-weight="bold" fill="#047857" text-anchor="middle">+3</text>
    <path d="M418,136 Q446,104 474,136" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="446" y="113" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" font-weight="bold" fill="#047857" text-anchor="middle">+3</text>
    <path d="M474,136 Q502,104 530,136" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="502" y="113" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" font-weight="bold" fill="#047857" text-anchor="middle">+3</text>
    <path d="M530,136 Q558,104 586,136" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="558" y="113" font-family="'Kantumruy Pro', sans-serif" font-size="10.5" font-weight="bold" fill="#047857" text-anchor="middle">+3</text>

    <line x1="346" y1="154" x2="606" y2="154" stroke="#10b981" stroke-width="2"/>
    <g font-family="'Kantumruy Pro', sans-serif" font-weight="bold" font-size="12" text-anchor="middle">
      <rect x="346" y="140" width="32" height="28" rx="6" fill="#059669"/>
      <text x="362" y="159" fill="#ffffff">0</text>
      <rect x="402" y="140" width="32" height="28" rx="6" fill="#10b981"/>
      <text x="418" y="159" fill="#ffffff">3</text>
      <rect x="458" y="140" width="32" height="28" rx="6" fill="#10b981"/>
      <text x="474" y="159" fill="#ffffff">6</text>
      <rect x="514" y="140" width="32" height="28" rx="6" fill="#10b981"/>
      <text x="530" y="159" fill="#ffffff">9</text>
      <rect x="570" y="140" width="36" height="28" rx="6" fill="#047857"/>
      <text x="588" y="159" fill="#ffffff">12</text>
    </g>
    <text x="476" y="206" font-family="'Kantumruy Pro', sans-serif" font-size="11" fill="#334155" text-anchor="middle">
      M(3) = {0, 3, 6, 9, 12, 15, ...} (3 × k)
    </text>
  </g>

  <!-- Bottom Rule Banner -->
  <rect x="18" y="232" width="604" height="34" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.2"/>
  <text x="320" y="254" font-family="'Kantumruy Pro', 'Battambang', sans-serif" font-weight="bold" font-size="12" fill="#78350f" text-anchor="middle">
    💡 ទំនាក់ទំនង៖ បើ a = b × k (k ∈ ℕ) នោះ b ជា «តួចែក» នៃ a ហើយ a ជា «ពហុគុណ» នៃ b
  </text>
</svg>`;
}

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
    const topicLabel = (subTopic || lessonTitle || subject || 'មេរៀន').trim();
    const stepLabel = (activityTitle || stepName || stepKey || 'សកម្មភាពមេរៀន').trim();

    const sLower = (subject || '').toLowerCase();
    const fullTopic = (
      `${subject} ${chapter} ${lessonTitle} ${subTopic} ${stepName} ${activityTitle} ${activeContent} ${customNote}`
    ).toLowerCase();

    const isDivisorMultipleLesson =
      fullTopic.includes('តួចែក') ||
      fullTopic.includes('ពហុគុណ') ||
      fullTopic.includes('divisor') ||
      fullTopic.includes('multiple') ||
      fullTopic.includes('កត្តាបឋម') ||
      fullTopic.includes('ផគរ') ||
      fullTopic.includes('ផចរ');

    const isNumberLineLesson =
      !isDivisorMultipleLesson &&
      (fullTopic.includes('អ័ក្សចំនួន') ||
        fullTopic.includes('បន្ទាត់ចំនួន') ||
        fullTopic.includes('ចំនួនគត់រ៉ឺឡាទីវ') ||
        fullTopic.includes('number line'));

    let subjectRules = '';
    if (isDivisorMultipleLesson) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់មេរៀន «តួចែក និងពហុគុណ»៖
- បង្ហាញគំរូរូបភាពជាក់ស្តែង (ដូចជា មែកធាងតួចែក/factor pairs, ព្រួញលោតពហុគុណលើបន្ទាត់លេខ, ឬតារាងគុណ/ចែកដាច់)។
- បង្ហាញទំនាក់ទំនងច្បាស់រវាង តួចែក (Divisor) និងពហុគុណ (Multiple) ដូចជា 12 = 3 × 4។
`;
    } else if (isNumberLineLesson) {
      subjectRules = `
⚠️ ការណែនាំពិសេសសម្រាប់ «បន្ទាត់ចំនួនពិត / អ័ក្សចំនួន»៖
- គូសបន្ទាត់អ័ក្សផ្តេក x'Ox មានព្រួញសងខាង, ចំណុចគល់ O(0), គំនូសក្រឹត្យអវិជ្ជមាន (-5..-1) និងវិជ្ជមាន (+1..+5) ព្រមទាំងចំណុចគំរូ A, B និងចំនួនផ្ទុយ។
`;
    } else if (sLower.includes('គណិត') || sLower.includes('math')) {
      subjectRules = `
⚠️ ការណែនាំសម្រាប់ «គណិតវិទ្យា»៖
- គូសរូបធរណីមាត្រ, បន្ទាត់, មុំ, អ័ក្សកូអរដោនេ, ក្រាហ្វ, មែកធាងកត្តា, ឬរូបមន្តគណិតវិទ្យាឱ្យត្រូវឥតខ្ចោះនឹង «${topicLabel}»។
`;
    } else if (sLower.includes('រូប') || sLower.includes('physic')) {
      subjectRules = `
⚠️ ការណែនាំសម្រាប់ «រូបវិទ្យា»៖
- គូសវ៉ិចទ័រកម្លាំង, សៀគ្វីអគ្គិសនី, កាំរស្មីពន្លឺ, កម្តៅ ឬឧបករណ៍ពិសោធន៍រូបវិទ្យាស្របតាម «${topicLabel}»។
`;
    } else if (sLower.includes('គីមី') || sLower.includes('chem')) {
      subjectRules = `
⚠️ ការណែនាំសម្រាប់ «គីមីវិទ្យា»៖
- គូសកែវបំពង់ពិសោធន៍, ម៉ូលេគុល/អាតូម, មាត្រដ្ឋាន pH, ឬសមីការប្រតិកម្មគីមីស្របតាម «${topicLabel}»។
`;
    } else if (sLower.includes('ជីវ') || sLower.includes('bio')) {
      subjectRules = `
⚠️ ការណែនាំសម្រាប់ «ជីវវិទ្យា»៖
- គូសរចនាសម្ព័ន្ធកោសិកា, សរីរាង្គ, វដ្តជីវិត, DNA ឬច្រវាក់អាហារស្របតាម «${topicLabel}»។
`;
    } else if (sLower.includes('ផែនដី') || sLower.includes('ភូមិ')) {
      subjectRules = `
⚠️ ការណែនាំសម្រាប់ «ផែនដី/ភូមិវិទ្យា»៖
- គូសស្រទាប់ផែនដី, វដ្តទឹក, បរិយាកាស ឬផែនទីសាមញ្ញស្របតាម «${topicLabel}»។
`;
    }

    let styleGuideline = '';
    if (focusStyle === 'group_work') {
      styleGuideline =
        'សូមគូសរូបភាពគំនូរ vector បង្ហាញសិស្ស ៣-៤ នាក់កំពុងអង្គុយជុំតុពិភាក្សាការងារក្រុមជាមួយក្រដាសកិច្ចការ និងចំណាំជំហានពិភាក្សាទាក់ទងនឹងមេរៀន។';
    } else if (focusStyle === 'geometry') {
      styleGuideline =
        'ផ្តោតលើរូបធរណីមាត្រ បន្ទាត់ មុំ ត្រីកោណ រង្វង់ ឬអ័ក្សកូអរដោនេដែលមានស្លាកឈ្មោះចំណុច និងខ្នាតច្បាស់លាស់។';
    } else if (focusStyle === 'formula') {
      styleGuideline =
        'ផ្តោតលើរូបមន្ត ទ្រឹស្តីបទ សមីការ និងឧទាហរណ៍ដោះស្រាយជាជំហានៗយ៉ាងច្បាស់។';
    } else if (focusStyle === 'flow') {
      styleGuideline =
        'ផ្តោតលើលំហូរដំណើរការជាជំហានៗពីឆ្វេងទៅស្តាំ ជាមួយព្រួញតភ្ជាប់ច្បាស់លាស់។';
    } else if (focusStyle === 'experiment') {
      styleGuideline =
        'ផ្តោតលើឧបករណ៍ពិសោធន៍ ការដំឡើង និងបាតុភូតដែលសិស្សត្រូវសង្កេត។';
    } else if (focusStyle === 'compare') {
      styleGuideline =
        'ផ្តោតលើតារាងប្រៀបធៀប ឬដ្យាក្រាម Venn បង្ហាញភាពដូចគ្នា និងខុសគ្នា។';
    }

    const prompt = `អ្នកគឺជាអ្នករចនារូបភាពអប់រំ និងដ្យាក្រាមគរុកោសល្យកម្ពុជា (MoEYS Educational SVG Illustrator)។
សូមបង្កើតរូបភាព SVG (Scalable Vector Graphics) មួយដែលស្អាត ច្បាស់ និងត្រូវនឹងខ្លឹមសារមេរៀនខាងក្រោម៖

ព័ត៌មានមេរៀន៖
- មុខវិជ្ជា៖ ${subject || 'គណិតវិទ្យា'} (${grade || 'ថ្នាក់ទី៧'})
- ជំពូក៖ ${chapter || ''}
- មេរៀន៖ ${lessonTitle || ''}
- ចំណងជើងរង/ប្រធានបទ៖ ${subTopic || lessonTitle || ''}
- ជំហាន/ផ្នែក៖ ${stepLabel}
- ខ្លឹមសារមេរៀន៖ ${activeContent || topicLabel}
${activeTeacherAct ? `- សកម្មភាពគ្រូ៖ ${activeTeacherAct}` : ''}
${activeStudentAct ? `- សកម្មភាពសិស្ស៖ ${activeStudentAct}` : ''}
${exerciseQuestion ? `- លំហាត់គំរូ៖ ${exerciseQuestion}` : ''}
${exerciseHint ? `- ការណែនាំ៖ ${exerciseHint}` : ''}
${materials ? `- សម្ភារឧបទេស៖ ${materials}` : ''}
${Array.isArray(objectives) && objectives.length > 0 ? `- វត្ថុបំណង៖ ${objectives.join(', ')}` : ''}
${customNote ? `- សំណើរូបភាពជាក់លាក់ពីគ្រូ (សំខាន់បំផុត)៖ ${customNote}` : ''}
${styleGuideline ? `- រចនាប័ទ្មដែលចង់បាន៖ ${styleGuideline}` : ''}
${subjectRules}

លក្ខខណ្ឌបច្ចេកទេស SVG (សំខាន់)៖
1. ចាប់ផ្តើមដោយ <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280" width="100%" height="100%"> និងបញ្ចប់ដោយ </svg>។
2. គូសជារូបភាពឧបទេស/គំរូវិទ្យាសាស្ត្រ/គណិតវិទ្យា ឬគំនូរសិស្សជាក្រុមពិតប្រាកដ (កុំគូសតែប្រអប់អក្សរទទេ ៣ ប្រអប់!)។
3. ប្រើពណ៌អប់រំស្រទន់ មាន contrast ខ្ពស់ ច្បាស់ពេលបោះពុម្ពលើក្រដាស A4។
4. អក្សរខ្មែរប្រើ font-family="'Kantumruy Pro', 'Battambang', sans-serif" មិនឱ្យជាន់គ្នា ឬដាច់គែម។
5. ហាមដាក់ <script>, <foreignObject>, ឬ Markdown code fences (\`\`\`svg)។ បញ្ចេញតែកូដ <svg>...</svg> សុទ្ធប៉ុណ្ណោះ។`;

    let svgOutput: string | null = null;
    let usedModel: string | null = null;
    let aiErrorReason: string | null = null;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey && apiKey !== 'dummy_api_key_for_build') {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      for (const model of CANDIDATE_MODELS) {
        try {
          const interaction = await ai.interactions.create({
            model,
            input: prompt,
            store: false,
          });
          const text = interaction.output_text?.trim();
          if (text) {
            const match = text.match(/<svg[\s\S]*?<\/svg>/i);
            if (match) {
              svgOutput = sanitizeSvg(match[0]);
              usedModel = model;
              break;
            }
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn(`[Generate Diagram] Model ${model} warning:`, msg);
          aiErrorReason = msg;
        }
      }
    } else {
      aiErrorReason = 'GEMINI_API_KEY_NOT_CONFIGURED';
    }

    const captionSuffix = customNote ? `${customNote}` : topicLabel;
    const caption =
      focusStyle === 'group_work'
        ? `រូបភាពសិស្សធ្វើការងារជាក្រុម៖ ${captionSuffix}`
        : `រូបភាព និងដ្យាក្រាមមេរៀន៖ ${captionSuffix}`;

    if (svgOutput) {
      const dataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svgOutput);
      return NextResponse.json({
        success: true,
        svg: svgOutput,
        dataUri,
        caption,
        isAiGenerated: true,
        model: usedModel,
      });
    }

    // Reliable local lesson-matched SVG generator when AI service is unavailable
    let fallbackSvg: string;
    if (focusStyle === 'group_work') {
      fallbackSvg = buildGroupWorkFallbackSvg({
        subject,
        grade,
        topicLabel,
        stepLabel,
        customNote,
      });
    } else if (isDivisorMultipleLesson) {
      fallbackSvg = buildFactorsAndMultiplesSvg(topicLabel, grade);
    } else {
      fallbackSvg = generateActivityTailoredSvg({
        subject,
        grade,
        chapter,
        lessonTitle,
        subTopic,
        stepKey,
        stepName,
        activityTitle: stepLabel,
        lessonContent: customNote ? `${customNote}\n${activeContent}` : activeContent,
        teacherActivity: activeTeacherAct,
        studentActivity: activeStudentAct,
        exerciseQuestion,
        focusStyle,
      });
    }

    const cleanFallback = sanitizeSvg(fallbackSvg);
    const fallbackDataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(cleanFallback);

    return NextResponse.json({
      success: true,
      svg: cleanFallback,
      dataUri: fallbackDataUri,
      caption,
      isAiGenerated: false,
      isFallback: true,
      note:
        aiErrorReason === 'GEMINI_API_KEY_NOT_CONFIGURED'
          ? 'បានបង្កើតរូបភាពគរុកោសល្យស្វ័យប្រវត្តិតាមខ្លឹមសារមេរៀន (AI Key មិនទាន់បានកំណត់)'
          : 'បានបង្កើតរូបភាពគរុកោសល្យស្វ័យប្រវត្តិតាមខ្លឹមសារមេរៀន',
    });
  } catch (error: unknown) {
    console.error('Error generating diagram:', error);
    return NextResponse.json(
      { success: false, error: 'មានបញ្ហាបច្ចេកទេសក្នុងការបង្កើតរូបភាពតាមខ្លឹមសារមេរៀន' },
      { status: 500 }
    );
  }
}
